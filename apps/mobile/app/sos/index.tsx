import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { normalizeApiError } from "@/api/client";
import { sosApi } from "@/api/endpoints";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { isSignedInStatus, useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, radii, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer, shareTextNative, vibratePulse } from "@/utils/device";
import { captureLocation, googleMapsLink, type GeoFix } from "@/utils/geo";

const COUNTDOWN_SECONDS = 5;

export default function SosTriggerScreen() {
  const { t } = useTranslation(["sos", "common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();

  const status = useSession((s) => s.status);
  const user = useSession((s) => s.user);
  const offlineContacts = useSession((s) => s.offlineContacts);
  const setPendingSos = useOfflineQueue((s) => s.setPendingSos);

  const [phase, setPhase] = useState<"idle" | "countdown" | "sending">("idle");
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const [guestFix, setGuestFix] = useState<GeoFix | null>(null);
  const [locatingGuest, setLocatingGuest] = useState(false);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const gpsPromiseRef = useRef<Promise<GeoFix> | null>(null);
  const sentRef = useRef(false);

  const signedIn = isSignedInStatus(status);

  useEffect(() => {
    if (!signedIn && status !== "loading") {
      setLocatingGuest(true);
      captureLocation({ skipRationale: false, timeoutMs: 7000 })
        .then(setGuestFix)
        .finally(() => setLocatingGuest(false));
    }
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [signedIn, status]);

  const sendSos = async () => {
    if (sentRef.current) return;
    sentRef.current = true;
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("sending");

    const fix =
      (await gpsPromiseRef.current?.catch(() => null)) ??
      (await captureLocation({ skipRationale: true, timeoutMs: 4000 }));

    const payload =
      fix.source === "village"
        ? { source: "village" as const }
        : {
            lat: fix.lat,
            lng: fix.lng,
            accuracyM: fix.accuracyM ?? undefined,
            source: fix.source,
          };

    try {
      const sos = await sosApi.trigger({ ...payload, createdVia: "online" });
      setPendingSos(null);
      router.replace({
        pathname: "/sos/[id]",
        params: { id: sos.id, denied: fix.permissionDenied ? "1" : "0" },
      });
    } catch (err) {
      const e = normalizeApiError(err);
      if (e.network) {
        // Transport unreachable: explicitly queue offline retry + prepare user-controlled SMS intent
        const link = googleMapsLink({ lat: fix.lat, lng: fix.lng });
        const smsBody =
          fix.source === "village"
            ? t("offlineSmsNoLocation", { ns: "sos", name: user?.name ?? "" })
            : t("offlineSms", { ns: "sos", name: user?.name ?? "", link });

        setPendingSos({
          userId: user?.id ?? "offline",
          payload: {
            ...payload,
            triggeredAt: new Date().toISOString(),
            createdVia: "offline_retry",
          },
          smsRecipients: offlineContacts.map((c) => c.phone),
          smsBody,
          permissionDenied: fix.permissionDenied,
          startedAt: Date.now(),
        });
        router.replace({
          pathname: "/sos/[id]",
          params: { id: "offline", denied: fix.permissionDenied ? "1" : "0" },
        });
        return;
      }
      sentRef.current = false;
      setPhase("idle");
      showToast(e.message || t("states.serverError", { ns: "common" }), "error");
    }
  };

  const startCountdown = () => {
    sentRef.current = false;
    setPhase("countdown");
    setSecondsLeft(COUNTDOWN_SECONDS);
    gpsPromiseRef.current = captureLocation({ skipRationale: true, timeoutMs: 4500 });
    vibratePulse(220);

    let left = COUNTDOWN_SECONDS;
    timerRef.current = setInterval(() => {
      left -= 1;
      setSecondsLeft(left);
      if (left <= 0) {
        sendSos();
      } else {
        vibratePulse(220);
      }
    }, 1000);
  };

  const cancelCountdown = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    setPhase("idle");
    setSecondsLeft(COUNTDOWN_SECONDS);
    showToast(t("cancelled", { ns: "sos" }), "info");
  };

  // Guest SOS Screen: Call 112 + manual location share + login hint
  if (!signedIn && status !== "loading") {
    const shareText = guestFix
      ? t("guest.shareText", {
          ns: "sos",
          link: googleMapsLink({ lat: guestFix.lat, lng: guestFix.lng }),
        })
      : "";

    return (
      <SafeAreaView style={styles.redScreen}>
        <Pressable
          accessibilityLabel={t("idle.close", { ns: "sos" })}
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <MaterialIcons name="close" size={32} color={colors.white} />
        </Pressable>

        <View style={styles.body}>
          <Text style={[typo.h1, { color: colors.white, textAlign: "center" }]}>
            {t("guest.title", { ns: "sos" })}
          </Text>

          <Pressable
            accessibilityRole="button"
            onPress={() => openDialer("112")}
            style={styles.whiteBtnLarge}
          >
            <MaterialIcons name="call" size={28} color={colors.sos} />
            <Text style={[typo.h2, { color: colors.sos }]}>{t("call112", { ns: "sos" })}</Text>
          </Pressable>

          {locatingGuest ? (
            <Text style={[typo.body, { color: colors.white }]}>
              {t("guest.locating", { ns: "sos" })}
            </Text>
          ) : guestFix ? (
            <View style={{ alignItems: "center", gap: spacing.sm, width: "100%" }}>
              <Text style={[typo.bodySmall, { color: colors.white, textAlign: "center" }]}>
                {guestFix.source === "village"
                  ? t("gnss.villageFallback", { ns: "mobile" })
                  : t("guest.location", {
                      ns: "sos",
                      coords: `${guestFix.lat.toFixed(5)}, ${guestFix.lng.toFixed(5)}`,
                      accuracy: guestFix.accuracyM ?? 50,
                    })}
              </Text>
              <Pressable
                onPress={() => shareTextNative(shareText)}
                style={styles.outlineWhiteBtn}
              >
                <MaterialIcons name="share" size={22} color={colors.white} />
                <Text style={[typo.button, { color: colors.white }]}>
                  {t("guest.share", { ns: "sos" })}
                </Text>
              </Pressable>
            </View>
          ) : null}

          <Text style={[typo.bodySmall, { color: "rgba(255,255,255,0.92)", textAlign: "center" }]}>
            {t("guest.loginHint", { ns: "sos" })}
          </Text>
          <Pressable
            onPress={() => router.replace({ pathname: "/auth/login", params: { next: "/sos" } })}
            style={styles.outlineWhiteBtn}
          >
            <Text style={[typo.button, { color: colors.white }]}>
              {t("actions.logIn", { ns: "common" })}
            </Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.redScreen}>
      <StatusBar style="light" />
      {phase === "idle" ? (
        <Pressable
          accessibilityLabel={t("idle.close", { ns: "sos" })}
          onPress={() => router.back()}
          style={styles.closeBtn}
        >
          <MaterialIcons name="close" size={32} color={colors.white} />
        </Pressable>
      ) : (
        <View style={{ height: 56 }} />
      )}

      <View style={styles.body}>
        {phase === "idle" ? (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="SOS"
              onPress={startCountdown}
              style={({ pressed }) => [styles.bigSosBtn, pressed ? { transform: [{ scale: 0.96 }] } : null]}
            >
              <Text style={styles.bigSosText}>SOS</Text>
            </Pressable>

            <Text style={[typo.h3, { color: colors.white, textAlign: "center" }]}>
              {t("idle.caption", { ns: "sos" })}
            </Text>

            <Pressable onPress={() => openDialer("112")} style={styles.outlineWhiteBtn}>
              <MaterialIcons name="call" size={24} color={colors.white} />
              <Text style={[typo.button, { color: colors.white }]}>
                {t("call112", { ns: "sos" })}
              </Text>
            </Pressable>

            <Pressable onPress={() => router.push("/fake-call")} style={styles.linkBtn}>
              <Text style={[typo.body, { color: colors.white, textDecorationLine: "underline" }]}>
                {t("modules.fakeCall", { ns: "common" })}
              </Text>
            </Pressable>
          </>
        ) : phase === "countdown" ? (
          <>
            <Text style={[typo.h1, { color: colors.white }]}>
              {t("countdown.sending", { ns: "sos" })}
            </Text>
            <View style={styles.countdownRing}>
              <Text style={styles.countdownNum}>{secondsLeft}</Text>
            </View>
            <Text style={[typo.body, { color: colors.white }]}>
              {t("countdown.inSeconds", { ns: "sos", n: secondsLeft })}
            </Text>

            <Pressable onPress={cancelCountdown} style={styles.whiteBtnLarge}>
              <Text style={[typo.h2, { color: colors.sos }]}>
                {t("countdown.cancel", { ns: "sos" })}
              </Text>
            </Pressable>

            <Pressable onPress={sendSos} style={styles.outlineWhiteBtn}>
              <Text style={[typo.button, { color: colors.white }]}>
                {t("countdown.sendNow", { ns: "sos" })}
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator size="large" color={colors.white} />
            <Text style={[typo.h2, { color: colors.white }]}>
              {t("sendingNow", { ns: "sos" })}
            </Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  redScreen: {
    flex: 1,
    backgroundColor: colors.sos,
    padding: spacing.lg,
  },
  closeBtn: {
    width: 56,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
  },
  body: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.xl,
    paddingHorizontal: spacing.md,
  },
  bigSosBtn: {
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.white,
    borderWidth: 8,
    borderColor: "rgba(255,255,255,0.45)",
    alignItems: "center",
    justifyContent: "center",
    elevation: 8,
  },
  bigSosText: {
    fontSize: 56,
    fontWeight: "900",
    color: colors.sos,
  },
  countdownRing: {
    width: 150,
    height: 150,
    borderRadius: 75,
    borderWidth: 6,
    borderColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  countdownNum: {
    fontSize: 64,
    fontWeight: "800",
    color: colors.white,
  },
  whiteBtnLarge: {
    width: "100%",
    minHeight: 68,
    borderRadius: radii.md,
    backgroundColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  outlineWhiteBtn: {
    width: "100%",
    minHeight: 56,
    borderRadius: radii.md,
    borderWidth: 2,
    borderColor: colors.white,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
  },
  linkBtn: {
    minHeight: 48,
    justifyContent: "center",
    paddingHorizontal: spacing.lg,
  },
});
