import { MaterialIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { schemesApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, Notice, StatusBadge } from "@/components/Card";
import { FeedbackBar } from "@/components/FeedbackBar";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { showToast } from "@/stores/toast";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import {
  openDialer,
  openExternalUrlManually,
  openWhatsAppShare,
  speakAloud,
  stopSpeaking,
} from "@/utils/device";

export default function SchemeDetailScreen() {
  const { t } = useTranslation(["schemes", "common"]);
  const router = useRouter();
  const qc = useQueryClient();
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);
  const status = useSession((s) => s.status);
  const { slug } = useLocalSearchParams<{ slug: string }>();

  const [speaking, setSpeaking] = useState(false);
  const [checkedDocs, setCheckedDocs] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);

  const query = useQuery({
    queryKey: ["schemes", "detail", slug],
    queryFn: () => schemesApi.get(slug!),
    enabled: Boolean(slug),
  });

  const scheme = query.data;

  useEffect(() => {
    if (scheme) {
      setSaved(Boolean(scheme.saved));
      setCheckedDocs(scheme.saved?.checkedDocuments ?? []);
    }
    return () => stopSpeaking();
  }, [scheme]);

  if (!scheme) {
    return (
      <Screen title={t("modules.schemes", { ns: "common" })} showBack>
        <Notice
          kind="info"
          body={query.isError ? t("states.networkError", { ns: "common" }) : t("states.slow", { ns: "common" })}
        />
      </Screen>
    );
  }

  const verifiedDate = scheme.lastVerifiedAt ? new Date(scheme.lastVerifiedAt) : null;
  const isStale = verifiedDate ? Date.now() - verifiedDate.getTime() > 90 * 24 * 3600 * 1000 : true;
  const nameText = pickLocalized(scheme.name, lang);
  const summaryText = pickLocalized(scheme.summary, lang);
  const benefitsText = pickLocalized(scheme.benefits, lang);

  const toggleSpeak = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speakAloud(`${nameText}. ${summaryText}. ${benefitsText}`, lang, () => setSpeaking(false));
    }
  };

  const toggleSave = async () => {
    if (status !== "authed") {
      router.push({ pathname: "/auth/login", params: { next: `/schemes/${slug}` } });
      return;
    }
    if (saved) {
      await schemesApi.unsave(scheme.id);
      setSaved(false);
      showToast(t("toast.deleted", { ns: "common" }), "info");
    } else {
      await schemesApi.save(scheme.id, { checkedDocuments: checkedDocs });
      setSaved(true);
      showToast(t("toast.saved", { ns: "common" }), "success");
    }
    qc.invalidateQueries({ queryKey: ["schemes"] });
  };

  const toggleDoc = async (docKey: string) => {
    const next = checkedDocs.includes(docKey)
      ? checkedDocs.filter((k) => k !== docKey)
      : [...checkedDocs, docKey];
    setCheckedDocs(next);
    if (status === "authed") {
      await schemesApi.save(scheme.id, { checkedDocuments: next }).catch(() => {});
      setSaved(true);
      qc.invalidateQueries({ queryKey: ["schemes", "saved"] });
    }
  };

  return (
    <Screen title={nameText} showBack>
      {/* Trust / Verification banner */}
      <Notice
        kind={isStale ? "warning" : "success"}
        title={
          verifiedDate
            ? `${lang === "hi" ? "सत्यापित तिथि" : "Last verified"}: ${verifiedDate.toLocaleDateString()}`
            : lang === "hi"
              ? "सत्यापन तिथि उपलब्ध नहीं"
              : "Verification date unavailable"
        }
        body={`${lang === "hi" ? "स्रोत" : "Source"}: ${pickLocalized(scheme.sourceName, lang)}`}
      />

      {/* Quick Actions: Listen, Save, WhatsApp Share */}
      <View style={styles.rowBtns}>
        <Button
          label={
            speaking
              ? t("speech.stop", { ns: "common" })
              : `🔊 ${t("speech.listen", { ns: "common" })}`
          }
          variant="outlined"
          compact
          onPress={toggleSpeak}
          style={{ flex: 1 }}
        />
        <Button
          label={saved ? (lang === "hi" ? "सेव है ✓" : "Saved ✓") : t("actions.save", { ns: "common" })}
          variant={saved ? "secondary" : "primary"}
          compact
          onPress={toggleSave}
          style={{ flex: 1 }}
        />
      </View>

      <Card>
        <StatusBadge
          tone={scheme.level === "state" ? "saffron" : "navy"}
          label={scheme.level === "state" ? (lang === "hi" ? "मध्य प्रदेश राज्य योजना" : "MP State Scheme") : (lang === "hi" ? "केंद्र सरकार योजना" : "Central Scheme")}
        />
        <Text style={[typo.body, { color: colors.ink900 }]}>{summaryText}</Text>

        <Text style={[typo.h3, { color: colors.navy900, marginTop: spacing.sm }]}>
          {lang === "hi" ? "मुख्य लाभ" : "Benefits"}
        </Text>
        <Text style={[typo.bodySmall, { color: colors.ink900 }]}>{benefitsText}</Text>

        <Text style={[typo.h3, { color: colors.navy900, marginTop: spacing.sm }]}>
          {lang === "hi" ? "पात्रता" : "Eligibility"}
        </Text>
        <Text style={[typo.bodySmall, { color: colors.ink900 }]}>
          {pickLocalized(scheme.eligibilityText, lang)}
        </Text>

        <Text style={[typo.h3, { color: colors.navy900, marginTop: spacing.sm }]}>
          {lang === "hi" ? "आवेदन कैसे व कहाँ करें" : "How & where to apply"}
        </Text>
        <Text style={[typo.bodySmall, { color: colors.ink900 }]}>
          {pickLocalized(scheme.howToApply, lang)} ({pickLocalized(scheme.whereToApply, lang)})
        </Text>
      </Card>

      {/* Interactive Document Checklist */}
      <Card>
        <Text style={[typo.h3, { color: colors.navy900 }]}>
          {lang === "hi" ? "ज़रूरी दस्तावेज़ (निशान लगाएँ)" : "Required documents checklist"}
        </Text>
        {scheme.documents.map((doc) => {
          const checked = checkedDocs.includes(doc.key);
          return (
            <Pressable key={doc.key} onPress={() => toggleDoc(doc.key)} style={styles.docRow}>
              <MaterialIcons
                name={checked ? "check-box" : "check-box-outline-blank"}
                size={24}
                color={checked ? colors.green700 : colors.navy700}
              />
              <Text style={[typo.body, { color: colors.ink900, flex: 1 }]}>
                {pickLocalized(doc.label, lang)}
              </Text>
            </Pressable>
          );
        })}
      </Card>

      <Card>
        {scheme.helpline ? (
          <Button
            label={t("actions.call", { ns: "common", number: scheme.helpline })}
            variant="outlined"
            compact
            onPress={() => openDialer(scheme.helpline!)}
          />
        ) : null}
        {scheme.officialUrl ? (
          <Button
            label={lang === "hi" ? "आधिकारिक वेबसाइट खोलें" : "Open official website"}
            variant="outlined"
            compact
            onPress={() => openExternalUrlManually(scheme.officialUrl)}
          />
        ) : null}
        <Button
          label={t("share.whatsapp", { ns: "common" })}
          variant="ghost"
          compact
          onPress={() =>
            openWhatsAppShare(`${nameText}\n${pickLocalized(scheme.benefitShort, lang)}\n${scheme.officialUrl}`)
          }
        />
        <FeedbackBar target="scheme" targetId={scheme.id} />
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBtns: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    minHeight: 44,
  },
});
