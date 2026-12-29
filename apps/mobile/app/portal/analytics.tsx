import { useQuery } from "@tanstack/react-query";
import React from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { portalApi } from "@/api/endpoints";
import { Card, Notice } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { usePreferences } from "@/stores/preferences";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PortalAnalyticsScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const query = useQuery({
    queryKey: ["portal", "analytics"],
    queryFn: () => portalApi.analytics(),
  });

  const data = query.data;
  if (!data) {
    return (
      <Screen title={t("portalMobile.tabs.analytics", { ns: "mobile" })} showBack>
        <Notice kind="info" body={t("states.slow", { ns: "common" })} />
      </Screen>
    );
  }

  const maxCat = Math.max(1, ...data.byCategory.map((b) => b.count));

  return (
    <Screen title={t("portalMobile.tabs.analytics", { ns: "mobile" })} showBack>
      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "श्रेणी अनुसार शिकायतें" : "Complaints by category"}
        </Text>
        {data.byCategory.map((row) => (
          <View key={row.category} style={{ gap: 4 }}>
            <View style={styles.rowBetween}>
              <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
                {row.category.replace(/_/g, " ")}
              </Text>
              <Text style={[typo.bodySmall, { fontWeight: "700", color: tc.navy700 }]}>
                {row.count}
              </Text>
            </View>
            <View style={[styles.barBg, { backgroundColor: tc.navy100 }]}>
              <View
                style={[
                  styles.barFill,
                  { backgroundColor: tc.primaryBtnBg, width: `${(row.count / maxCat) * 100}%` },
                ]}
              />
            </View>
          </View>
        ))}
      </Card>

      <Card>
        <Text style={[typo.h3, { color: tc.navy900 }]}>
          {lang === "hi" ? "AI वर्गीकरण और SOS प्रतिक्रिया" : "AI classifier & SOS metrics"}
        </Text>
        <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
          • AI suggestions accepted: {data.ai.acceptedPct ?? "—"}% (n={data.ai.withSuggestion})
        </Text>
        <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
          • SOS avg acknowledgement time: {data.sosAvgAckMinutes ?? "—"} min
        </Text>
        <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
          • Scheme eligibility checks: {data.schemes.checks}
        </Text>
      </Card>

      {data.sahayak ? (
        <Card>
          <Text style={[typo.h3, { color: tc.navy900 }]}>Sahayak & Feedback (Admin)</Text>
          <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
            Messages: {data.sahayak.userMessages} · Letters: {data.sahayak.letters} · Emergency interceptions: {data.sahayak.emergencies}
          </Text>
          {data.feedback ? (
            <Text style={[typo.bodySmall, { color: tc.green700 }]}>
              Helpful votes: {data.feedback.helpful}/{data.feedback.total} ({data.feedback.helpfulPct ?? "—"}%)
            </Text>
          ) : null}
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  barBg: {
    height: 10,
        borderRadius: radii.pill,
    overflow: "hidden",
  },
  barFill: {
    height: 10,
        borderRadius: radii.pill,
  },
});
