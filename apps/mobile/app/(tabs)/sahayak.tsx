import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { chatApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type LetterType } from "@/config/constants";
import { usePreferences } from "@/stores/preferences";
import { isSignedInStatus, useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function SahayakTabScreen() {
  const { t } = useTranslation(["sahayak", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const status = useSession((s) => s.status);
  const signedIn = isSignedInStatus(status);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (status === "authed") chatApi.warmup();
  }, [status]);

  const sessionsQuery = useQuery({
    queryKey: ["chat", "sessions"],
    queryFn: () => chatApi.sessions(),
    enabled: status === "authed",
  });

  if (!signedIn) {
    return (
      <Screen title={t("modules.sahayak", { ns: "common" })}>
        <Card>
          <Text style={[typo.body, { color: c.ink900 }]}>
            {lang === "hi"
              ? "सहायक से सरकारी योजनाओं के बारे में पूछने या पंचायत पत्र लिखवाने के लिए लॉग इन करें।"
              : "Log in to ask Sahayak about schemes or draft printable Panchayat letters."}
          </Text>
          <Button
            label={t("actions.logIn", { ns: "common" })}
            onPress={() => router.push({ pathname: "/auth/login", params: { next: "/(tabs)/sahayak" } })}
          />
        </Card>
      </Screen>
    );
  }

  const startSession = async (mode: "general" | "letter", letterType?: LetterType) => {
    setStarting(true);
    try {
      const s = await chatApi.start({ mode, letterType });
      router.push(`/sahayak/${s.id}`);
    } catch {
      showToast(t("states.networkError", { ns: "common" }), "error");
    } finally {
      setStarting(false);
    }
  };

  return (
    <Screen
      title={t("modules.sahayak", { ns: "common" })}
      subtitle={
        lang === "hi"
          ? "योजना जानकारी और पंचायत पत्र सहायक (हिंदी/अंग्रेज़ी)"
          : "Bilingual scheme Q&A and printable Panchayat letters"
      }
    >
      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {lang === "hi" ? "नई बातचीत शुरू करें" : "Start a new conversation"}
        </Text>
        <Button
          label={lang === "hi" ? "सरकारी योजनाओं के बारे में पूछें" : "Ask about government schemes"}
          loading={starting}
          onPress={() => startSession("general")}
        />
      </Card>

      <Card>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {lang === "hi" ? "पत्र / आवेदन लिखवाएँ" : "Draft an official letter"}
        </Text>
        <View style={{ gap: spacing.sm }}>
          {CONSTANTS.letterTypes.map((lt) => (
            <Button
              key={lt}
              label={t(`letterTypes.${lt}`, {
                ns: "sahayak",
                defaultValue: lt.replace(/_/g, " "),
              })}
              variant="outlined"
              compact
              disabled={starting}
              onPress={() => startSession("letter", lt)}
            />
          ))}
        </View>
      </Card>

      <View style={{ gap: spacing.sm }}>
        <Text style={[typo.h3, { color: c.navy900 }]}>
          {lang === "hi" ? "पिछली बातचीत" : "Recent conversations"}
        </Text>
        {(sessionsQuery.data ?? []).length === 0 ? (
          <Notice
            kind="info"
            body={lang === "hi" ? "अभी तक कोई बातचीत नहीं हुई।" : "No past sessions yet."}
          />
        ) : (
          (sessionsQuery.data ?? []).map((s) => (
            <Pressable key={s.id} onPress={() => router.push(`/sahayak/${s.id}`)}>
              <Card>
                <View style={styles.rowBetween}>
                  <Text style={[typo.bodyStrong, { color: c.navy900, flex: 1 }]}>
                    {s.title}
                  </Text>
                  <StatusBadge tone="navy" label={s.mode} />
                </View>
                <Text style={[typo.caption, { color: c.ink500 }]}>
                  {new Date(s.lastMessageAt).toLocaleString()}
                </Text>
              </Card>
            </Pressable>
          ))
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
});
