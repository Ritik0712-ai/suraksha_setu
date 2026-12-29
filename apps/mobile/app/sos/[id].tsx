import { MaterialIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, StyleSheet, Text, View } from "react-native";
import { sosApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { MAHODIYA_CENTROID } from "@/config/constants";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { showToast } from "@/stores/toast";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { copyToClipboard, openDialer, openSmsIntent, openWhatsAppShare } from "@/utils/device";
import { captureLocation } from "@/utils/geo";

export default function SosActiveScreen() {
  const { t } = useTranslation(["sos", "common", "mobile"]);
  const router = useRouter();
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const { id, denied } = useLocalSearchParams<{ id: string; denied?: string }>();

  const pendingSos = useOfflineQueue((s) => s.pendingSos);
  const setPendingSos = useOfflineQueue((s) => s.setPendingSos);

  const [smsOpened, setSmsOpened] = useState(false);
  const [resolving, setResolving] = useState(false);

  const isOfflineMode = id === "offline";

  const sosQuery = useQuery({
    queryKey: ["sos", id],
    queryFn: () => sosApi.get(id!),
    enabled: Boolean(id) && !isOfflineMode,
    refetchInterval: 15_000, // Fallback polling alongside Socket.IO sos:acknowledged
  });

  // Offline mode retry every 10 seconds to deliver queued SOS to server
  useEffect(() => {
    if (!isOfflineMode || !pendingSos) return;
    const retry = setInterval(async () => {
      try {
        const sent = await sosApi.trigger(pendingSos.payload);
        setPendingSos(null);
        router.replace(`/sos/${sent.id}`);
      } catch {
        // Keep queued state honestly visible
      }
    }, 10_000);
    return () => clearInterval(retry);
  }, [isOfflineMode, pendingSos, router, setPendingSos]);

  // Periodic foreground GPS location push while SOS is open on screen (every 30s)
  useEffect(() => {
    if (isOfflineMode || !id) return;
    const status = sosQuery.data?.status;
    if (status && status !== "ACTIVE" && status !== "ACKNOWLEDGED") return;

    const interval = setInterval(async () => {
      const fix = await captureLocation({ skipRationale: true, timeoutMs: 5000 });
      if (fix.source !== "village") {
        await sosApi
          .location(id, {
            lat: fix.lat,
            lng: fix.lng,
            accuracyM: fix.accuracyM ?? undefined,
            at: new Date().toISOString(),
          })
          .catch(() => {});
      }
    }, 30_000);
    return () => clearInterval(interval);
  }, [id, isOfflineMode, sosQuery.data?.status]);

  const sos = sosQuery.data;
  const smsRecipients = isOfflineMode ? pendingSos?.smsRecipients ?? [] : sos?.smsRecipients ?? [];
  const smsBody = isOfflineMode ? pendingSos?.smsBody ?? "" : sos?.smsBody ?? "";
  const locationPoint = isOfflineMode
    ? pendingSos?.payload.lat && pendingSos?.payload.lng
      ? { lat: pendingSos.payload.lat, lng: pendingSos.payload.lng }
      : MAHODIYA_CENTROID
    : sos?.lastLocation ?? MAHODIYA_CENTROID;
  const accuracyM = isOfflineMode
    ? pendingSos?.payload.accuracyM ?? null
    : sos?.lastAccuracyM ?? null;

  const triggerSmsApp = async () => {
    const opened = await openSmsIntent(smsRecipients, smsBody);
    if (opened) {
      setSmsOpened(true);
    } else {
      showToast(t("active.smsFailedStill", { ns: "sos" }), "warning");
    }
  };

  const confirmSafe = () => {
    Alert.alert(
      t("active.safeConfirmTitle", { ns: "sos" }),
      t("active.safeConfirmBody", { ns: "sos" }),
      [
        { text: t("active.safeNo", { ns: "sos" }), style: "cancel" },
        {
          text: t("active.safeYes", { ns: "sos" }),
          onPress: async () => {
            setResolving(true);
            try {
              if (!isOfflineMode && id) {
                await sosApi.resolve(id);
                qc.invalidateQueries({ queryKey: ["sos"] });
              }
              setPendingSos(null);
              router.replace({
                pathname: "/sos/done",
                params: { recipients: smsRecipients.join(",") },
              });
            } catch {
              showToast(t("states.networkError", { ns: "common" }), "error");
            } finally {
              setResolving(false);
            }
          },
        },
      ],
    );
  };

  return (
    <Screen title={t("active.title", { ns: "sos" })} showBack>
      {/* Explicit Delivery State — never falsely claims delivery when queued or failed */}
      <Card style={styles.alertCard}>
        <View style={styles.statusRow}>
          <StatusBadge
            tone={
              isOfflineMode
                ? "amber"
                : sos?.status === "ACKNOWLEDGED"
                  ? "green"
                  : "red"
            }
            label={
              isOfflineMode
                ? t("active.authorityPending", { ns: "sos" })
                : sos?.status === "ACKNOWLEDGED"
                  ? t("active.acknowledgedBy", {
                      ns: "sos",
                      name: sos.acknowledgedBy?.name ?? "Authority",
                    })
                  : t("active.authorityAlerted", { ns: "sos" })
            }
          />
          <StatusBadge
            tone={sos?.approximate || isOfflineMode ? "amber" : "green"}
            label={
              sos?.approximate || isOfflineMode
                ? t("active.locationApprox", { ns: "sos" })
                : t("active.locationShared", { ns: "sos" })
            }
          />
        </View>

        {denied === "1" ? (
          <Notice kind="warning" body={t("active.permissionOff", { ns: "sos" })} />
        ) : null}

        {/* User-initiated SMS intent button (never silent SMS) */}
        {smsRecipients.length > 0 ? (
          <View style={{ gap: spacing.xs }}>
            <Button
              label={
                smsOpened
                  ? t("active.openSms", { ns: "sos" })
                  : t("active.sendSmsNow", { ns: "sos" })
              }
              variant="danger"
              icon={<MaterialIcons name="sms" size={22} color={colors.white} />}
              onPress={triggerSmsApp}
            />
            <Text style={[typo.caption, { color: colors.ink600 }]}>
              {smsOpened
                ? t("active.smsOpened", { ns: "sos" })
                : t("active.smsStep", { ns: "sos" })}
            </Text>
          </View>
        ) : (
          <Notice
            kind="warning"
            body={t("active.noContacts", { ns: "sos" })}
            action={
              <Button
                label={t("active.addContacts", { ns: "sos" })}
                variant="outlined"
                compact
                onPress={() => router.replace("/contacts")}
              />
            }
          />
        )}

        <Button
          label={t("call112", { ns: "sos" })}
          variant="dangerOutlined"
          icon={<MaterialIcons name="call" size={22} color={colors.sos} />}
          onPress={() => openDialer("112")}
        />
      </Card>

      {/* Native OSM Map with Accuracy Circle */}
      <NativeOsmMap
        center={locationPoint}
        accuracyM={accuracyM}
        title={t("active.locationShared", { ns: "sos" })}
      />

      {/* Fallback Share & Copy Actions */}
      <Card>
        <Button
          label={t("active.whatsapp", { ns: "sos" })}
          variant="outlined"
          compact
          onPress={() => openWhatsAppShare(smsBody)}
        />
        <Button
          label={t("active.copy", { ns: "sos" })}
          variant="outlined"
          compact
          onPress={async () => {
            await copyToClipboard(smsBody);
            showToast(t("active.copied", { ns: "sos" }), "success");
          }}
        />
        {sos?.contacts.slice(0, 3).map((c) => (
          <Button
            key={c.phone}
            label={t("active.callContact", { ns: "sos", name: c.name })}
            variant="ghost"
            compact
            onPress={() => openDialer(c.phone)}
          />
        ))}
      </Card>

      {/* Mark Safe */}
      <Button
        label={t("active.safe", { ns: "sos" })}
        variant="primary"
        loading={resolving}
        onPress={confirmSafe}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  alertCard: {
    borderColor: colors.sos,
    borderWidth: 2,
  },
  statusRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
});
