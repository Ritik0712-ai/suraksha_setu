import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, Text, View } from "react-native";
import { schemesApi } from "@/api/endpoints";
import type { EligibilityResultItem } from "@/api/types";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { CONSTANTS } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function EligibilityCheckerScreen() {
  const { t } = useTranslation(["schemes", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const status = useSession((s) => s.status);

  const [answers, setAnswers] = useState<Record<string, string | undefined>>({
    forWhom: "self",
  });
  const [results, setResults] = useState<EligibilityResultItem[] | null>(null);
  const [loading, setLoading] = useState(false);

  const setField = (k: string, v: string) => setAnswers((prev) => ({ ...prev, [k]: v }));

  const runCheck = async () => {
    setLoading(true);
    try {
      const res = await schemesApi.check({ answers, save: status === "authed" });
      setResults(res.results);
    } finally {
      setLoading(false);
    }
  };

  if (results) {
    const groups = [
      { key: "likely" as const, tone: "green" as const, title: lang === "hi" ? "संभावित पात्र" : "Likely eligible" },
      { key: "maybe" as const, tone: "amber" as const, title: lang === "hi" ? "जाँच ज़रूरी (शायद)" : "Maybe — confirm at office" },
      { key: "no" as const, tone: "neutral" as const, title: lang === "hi" ? "मेल नहीं खाती" : "Unlikely match" },
    ];

    return (
      <Screen title={lang === "hi" ? "पात्रता परिणाम" : "Eligibility results"} showBack>
        <Notice
          kind="info"
          body={
            lang === "hi"
              ? "यह प्रारंभिक मार्गदर्शन है। अंतिम पात्रता ग्राम पंचायत या आधिकारिक पोर्टल पर सत्यापित करें।"
              : "Guidance only. Always verify final eligibility at the Gram Panchayat or official portal."
          }
        />
        {groups.map((grp) => {
          const items = results.filter((r) => r.result === grp.key);
          if (items.length === 0) return null;
          return (
            <View key={grp.key} style={{ gap: spacing.sm }}>
              <Text style={[typo.h3, { color: c.navy900 }]}>
                {grp.title} ({items.length})
              </Text>
              {items.map((item) => (
                <Pressable key={item.schemeId} onPress={() => router.push(`/schemes/${item.slug}`)}>
                  <Card>
                    <StatusBadge tone={grp.tone} label={grp.title} />
                    <Text style={[typo.bodyStrong, { color: c.navy900 }]}>
                      {pickLocalized(item.name, lang)}
                    </Text>
                    <Text style={[typo.bodySmall, { color: c.ink600 }]}>
                      {pickLocalized(item.benefitShort, lang)}
                    </Text>
                  </Card>
                </Pressable>
              ))}
            </View>
          );
        })}
        <Button
          label={lang === "hi" ? "फिर से जाँचें" : "Check again"}
          variant="outlined"
          onPress={() => setResults(null)}
        />
      </Screen>
    );
  }

  return (
    <Screen title={t("modules.check", { ns: "common" })} showBack>
      <Card>
        <ChipGroup
          label={t("check.q.gender", { ns: "schemes" })}
          value={answers.gender}
          onChange={(v) => setField("gender", v)}
          options={CONSTANTS.eligibilityAnswers.gender.map((v) => ({
            value: v,
            label: t(`check.a.gender.${v}`, { ns: "schemes" }),
          }))}
        />
        <ChipGroup
          label={t("check.q.ageBand", { ns: "schemes" })}
          value={answers.ageBand}
          onChange={(v) => setField("ageBand", v)}
          options={CONSTANTS.eligibilityAnswers.ageBand.map((v) => ({
            value: v,
            label: t(`check.a.ageBand.${v}`, { ns: "schemes" }),
          }))}
        />
        <ChipGroup
          label={t("check.q.occupation", { ns: "schemes" })}
          value={answers.occupation}
          onChange={(v) => setField("occupation", v)}
          options={CONSTANTS.eligibilityAnswers.occupation.map((v) => ({
            value: v,
            label: t(`check.a.occupation.${v}`, { ns: "schemes" }),
          }))}
        />
        <ChipGroup
          label={t("check.q.rationCard", { ns: "schemes" })}
          value={answers.rationCard}
          onChange={(v) => setField("rationCard", v)}
          options={CONSTANTS.eligibilityAnswers.rationCard.map((v) => ({
            value: v,
            label: t(`check.a.rationCard.${v}`, { ns: "schemes" }),
          }))}
        />
        <ChipGroup
          label={t("check.q.incomeBand", { ns: "schemes" })}
          value={answers.incomeBand}
          onChange={(v) => setField("incomeBand", v)}
          options={CONSTANTS.eligibilityAnswers.incomeBand.map((v) => ({
            value: v,
            label: t(`check.a.incomeBand.${v}`, { ns: "schemes" }),
          }))}
        />
        <Button
          label={t("check.see", { ns: "schemes" })}
          loading={loading}
          onPress={runCheck}
        />
      </Card>
    </Screen>
  );
}
