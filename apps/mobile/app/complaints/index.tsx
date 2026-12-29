import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { complaintsApi } from "@/api/endpoints";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Screen } from "@/components/Screen";
import { pickLocalized } from "@/i18n";
import { useOfflineQueue } from "@/stores/offlineQueue";
import { usePreferences } from "@/stores/preferences";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function MyComplaintsScreen() {
  const { t } = useTranslation(["complaints", "common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const drafts = useOfflineQueue((s) => s.drafts);

  const [filter, setFilter] = useState<"all" | "open" | "resolved" | "rejected">("all");

  const query = useQuery({
    queryKey: ["complaints", "mine", filter],
    queryFn: () => complaintsApi.mine(filter === "all" ? undefined : { status: filter }),
  });

  const items = query.data?.items ?? [];

  return (
    <Screen title={t("modules.myComplaints", { ns: "common" })} showBack>
      <Button
        label={t("modules.report", { ns: "common" })}
        onPress={() => router.push("/complaints/new")}
      />

      {/* Offline saved complaints waiting for connectivity */}
      {drafts.length > 0 ? (
        <Card style={{ borderColor: tc.amber700, borderWidth: 1.5 }}>
          <Text style={[typo.bodyStrong, { color: tc.amber700 }]}>
            {t("offlineQueue.title", { ns: "mobile" })} ({drafts.length})
          </Text>
          <Text style={[typo.caption, { color: tc.ink600 }]}>
            {t("offlineQueue.subtitle", { ns: "mobile" })}
          </Text>
          {drafts.map((d) => (
            <View key={d.localId} style={[styles.draftRow, { borderTopColor: tc.lineSoft }]}>
              <StatusBadge tone="amber" label={d.category.replace(/_/g, " ")} />
              <Text style={[typo.bodySmall, { color: tc.ink900 }]}>
                {d.landmark || d.description || new Date(d.createdAt).toLocaleString()}
              </Text>
            </View>
          ))}
        </Card>
      ) : null}

      <ChipGroup
        value={filter}
        onChange={setFilter}
        options={[
          { value: "all", label: lang === "hi" ? "सभी" : "All" },
          { value: "open", label: lang === "hi" ? "खुली" : "Open" },
          { value: "resolved", label: t("status.RESOLVED", { ns: "common" }) },
          { value: "rejected", label: t("status.REJECTED", { ns: "common" }) },
        ]}
      />

      {query.isError ? (
        <Notice kind="warning" body={t("states.networkError", { ns: "common" })} />
      ) : items.length === 0 && !query.isLoading ? (
        <Notice
          kind="info"
          body={lang === "hi" ? "अभी तक कोई शिकायत दर्ज नहीं की गई है।" : "No complaints filed yet."}
        />
      ) : (
        items.map((c) => (
          <Pressable key={c.id} onPress={() => router.push(`/complaints/${c.id}`)}>
            <Card>
              <View style={styles.rowBetween}>
                <Text style={[typo.caption, { color: tc.navy700, fontWeight: "700" }]}>
                  {c.complaintNo}
                </Text>
                <StatusBadge
                  tone={
                    c.status === "RESOLVED"
                      ? "green"
                      : c.status === "REJECTED"
                        ? "red"
                        : "saffron"
                  }
                  label={t(`status.${c.status}`, { ns: "common" })}
                />
              </View>
              <Text style={[typo.h3, { color: tc.navy900 }]}>
                {t(`categories.${c.category}`, {
                  ns: "complaints",
                  defaultValue: c.category.replace(/_/g, " "),
                })}
              </Text>
              {c.landmark ? (
                <Text style={[typo.bodySmall, { color: tc.ink600 }]}>{c.landmark}</Text>
              ) : null}
              <View style={styles.rowBetween}>
                <Text style={[typo.caption, { color: tc.ink500 }]}>
                  {pickLocalized(c.department, lang)}
                </Text>
                {c.supporterCount > 0 ? (
                  <Text style={[typo.caption, { color: tc.navy700, fontWeight: "700" }]}>
                    👥 +{c.supporterCount}
                  </Text>
                ) : null}
              </View>
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  draftRow: {
    gap: 4,
    paddingTop: spacing.xs,
    borderTopWidth: 1,
      },
});
