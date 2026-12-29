import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Image, StyleSheet, Text, View } from "react-native";
import { normalizeApiError } from "@/api/client";
import { complaintsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { NativeOsmMap } from "@/components/NativeOsmMap";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { showToast } from "@/stores/toast";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openWhatsAppShare, speakAloud, stopSpeaking } from "@/utils/device";

export default function ComplaintDetailScreen() {
  const { t } = useTranslation(["complaints", "common"]);
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const { id } = useLocalSearchParams<{ id: string }>();

  const [speaking, setSpeaking] = useState(false);
  const [reopenReason, setReopenReason] = useState("");
  const [reopening, setReopening] = useState(false);

  const query = useQuery({
    queryKey: ["complaints", "detail", id],
    queryFn: () => complaintsApi.get(id!),
    enabled: Boolean(id),
  });

  useEffect(() => () => stopSpeaking(), []);

  const c = query.data;
  if (!c) {
    return (
      <Screen title={t("modules.myComplaints", { ns: "common" })} showBack>
        <Notice
          kind="info"
          body={query.isError ? t("states.networkError", { ns: "common" }) : t("states.slow", { ns: "common" })}
        />
      </Screen>
    );
  }

  const statusLabel = t(`status.${c.status}`, { ns: "common" });

  const toggleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      const summary = `${c.complaintNo}. ${statusLabel}. ${c.description ?? ""}`;
      speakAloud(summary, lang, () => setSpeaking(false));
    }
  };

  const handleReopen = async () => {
    if (reopenReason.trim().length < 10) {
      showToast(lang === "hi" ? "कम से कम 10 अक्षर कारण लिखें" : "Please enter at least 10 characters.", "warning");
      return;
    }
    setReopening(true);
    try {
      await complaintsApi.reopen(c.id, { reason: reopenReason.trim() });
      setReopenReason("");
      qc.invalidateQueries({ queryKey: ["complaints"] });
      showToast(t("toast.saved", { ns: "common" }), "success");
    } catch (err) {
      showToast(normalizeApiError(err).message || t("states.serverError", { ns: "common" }), "error");
    } finally {
      setReopening(false);
    }
  };

  return (
    <Screen title={c.complaintNo} subtitle={pickLocalized(c.department?.name, lang)} showBack>
      <Card>
        <View style={styles.rowBetween}>
          <StatusBadge
            tone={c.status === "RESOLVED" ? "green" : c.status === "REJECTED" ? "red" : "saffron"}
            label={statusLabel}
          />
          <Text style={[typo.caption, { color: tc.ink500 }]}>
            {new Date(c.createdAt).toLocaleDateString()}
          </Text>
        </View>

        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {t(`categories.${c.category}`, { ns: "complaints", defaultValue: c.category })}
        </Text>
        {c.landmark ? <Text style={[typo.bodySmall, { color: tc.ink600 }]}>{c.landmark}</Text> : null}
        {c.description ? <Text style={[typo.body, { color: tc.ink900 }]}>{c.description}</Text> : null}
        {c.imageUrl ? <Image source={{ uri: c.imageUrl }} style={[styles.photo, { backgroundColor: tc.canvas }]} /> : null}
        {c.resolutionImageUrl ? (
          <View style={{ gap: 6 }}>
            <Text style={[typo.bodyStrong, { color: tc.green700 }]}>
              {lang === "hi" ? "समाधान फ़ोटो" : "Resolution photo"}
            </Text>
            <Image source={{ uri: c.resolutionImageUrl }} style={[styles.photo, { backgroundColor: tc.canvas }]} />
          </View>
        ) : null}

        <View style={styles.rowBtns}>
          <Button
            label={speaking ? t("speech.stop", { ns: "common" }) : `🔊 ${t("speech.listen", { ns: "common" })}`}
            variant="outlined"
            compact
            onPress={toggleListen}
            style={{ flex: 1 }}
          />
          <Button
            label={t("share.whatsapp", { ns: "common" })}
            variant="ghost"
            compact
            onPress={() =>
              openWhatsAppShare(
                `Suraksha Setu · ${c.complaintNo}\n${statusLabel}\n${c.landmark ?? ""}`,
              )
            }
            style={{ flex: 1 }}
          />
        </View>
      </Card>

      {c.location ? (
        <NativeOsmMap
          center={c.location}
          accuracyM={c.locationAccuracyM}
          title={c.landmark ?? c.complaintNo}
          height={180}
        />
      ) : null}

      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "स्थिति समयरेखा" : "Timeline"}
        </Text>
        {c.timeline.map((ev, i) => (
          <View key={`${ev.at}-${i}`} style={[styles.timelineItem, { borderLeftColor: tc.navy700 }]}>
            <Text style={[typo.bodySmall, { fontWeight: "700", color: tc.navy700 }]}>
              {ev.toStatus ? t(`status.${ev.toStatus}`, { ns: "common" }) : ev.type.replace(/_/g, " ")}
            </Text>
            {ev.text ? <Text style={[typo.bodySmall, { color: tc.ink900 }]}>{ev.text}</Text> : null}
            <Text style={[typo.caption, { color: tc.ink500 }]}>
              {new Date(ev.at).toLocaleString()}
            </Text>
          </View>
        ))}
      </Card>

      {c.canReopen ? (
        <Card>
          <Text style={[typo.h3, { color: tc.navy900 }]}>
            {lang === "hi" ? "शिकायत दोबारा खोलें" : "Reopen complaint"}
          </Text>
          <Input
            label={lang === "hi" ? "कारण (कम से कम 10 अक्षर)" : "Reason (min 10 characters)"}
            value={reopenReason}
            onChangeText={setReopenReason}
            multiline
          />
          <Button
            label={lang === "hi" ? "दोबारा खोलें" : "Reopen"}
            variant="secondary"
            loading={reopening}
            onPress={handleReopen}
          />
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  photo: {
    width: "100%",
    height: 200,
    borderRadius: radii.sm,
      },
  timelineItem: {
    borderLeftWidth: 3,
        paddingLeft: spacing.md,
    paddingVertical: spacing.xs,
    gap: 2,
  },
});
