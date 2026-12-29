import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { complaintsApi } from "@/api/endpoints";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type ComplaintStatus } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export default function PortalComplaintsScreen() {
  const { t } = useTranslation(["common", "mobile"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const tc = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | "all">("all");
  const [q, setQ] = useState("");

  const query = useQuery({
    queryKey: ["portal", "complaints", statusFilter, q],
    queryFn: () =>
      complaintsApi.staffList({
        status: statusFilter === "all" ? undefined : statusFilter,
        q: q.trim() || undefined,
      }),
  });

  const items = query.data?.items ?? [];

  return (
    <Screen title={t("portalMobile.tabs.complaints", { ns: "mobile" })} showBack>
      <Card>
        <Input
          label={lang === "hi" ? "शिकायत संख्या खोजें" : "Search complaint number"}
          value={q}
          onChangeText={setQ}
          placeholder="SS-2026-..."
        />
        <ChipGroup
          value={statusFilter}
          onChange={setStatusFilter}
          options={[
            { value: "all", label: lang === "hi" ? "सभी" : "All" },
            ...CONSTANTS.complaintStatus.map((s) => ({
              value: s,
              label: t(`status.${s}`, { ns: "common" }),
            })),
          ]}
        />
      </Card>

      {items.length === 0 && !query.isLoading ? (
        <Notice
          kind="info"
          body={lang === "hi" ? "कोई शिकायत नहीं मिली।" : "No scoped complaints match this filter."}
        />
      ) : (
        items.map((c) => (
          <Pressable key={c.id} onPress={() => router.push(`/portal/complaint/${c.id}`)}>
            <Card>
              <View style={styles.rowBetween}>
                <Text style={[typo.caption, { color: tc.navy700, fontWeight: "700" }]}>
                  {c.complaintNo}
                </Text>
                <StatusBadge tone="saffron" label={t(`status.${c.status}`, { ns: "common" })} />
              </View>
              <Text style={[typo.bodyStrong, { color: tc.ink900 }]}>
                {c.category.replace(/_/g, " ")} · {pickLocalized(c.village, lang)}
              </Text>
              {c.landmark ? (
                <Text style={[typo.caption, { color: tc.ink600 }]}>{c.landmark}</Text>
              ) : null}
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
});
