import AsyncStorage from "@react-native-async-storage/async-storage";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { schemesApi } from "@/api/endpoints";
import type { SchemeCard } from "@/api/types";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import { CONSTANTS, type SchemeCategory, type SchemeLevel } from "@/config/constants";
import { pickLocalized } from "@/i18n";
import { usePreferences } from "@/stores/preferences";
import { useSession } from "@/stores/session";
import { colors, spacing } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

const CACHE_KEY = "ss_mobile_schemes_cache_v1";

export default function SchemesTabScreen() {
  const { t } = useTranslation(["schemes", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const lang = usePreferences((s) => s.language);
  const status = useSession((s) => s.status);

  const [q, setQ] = useState("");
  const [category, setCategory] = useState<SchemeCategory | "all">("all");
  const [level, setLevel] = useState<SchemeLevel | "all">("all");

  const query = useQuery({
    queryKey: ["schemes", "list", category, level, q],
    queryFn: async () => {
      try {
        const list = await schemesApi.list({
          category: category === "all" ? undefined : category,
          level: level === "all" ? undefined : level,
          q: q.trim() || undefined,
        });
        if (category === "all" && level === "all" && !q.trim()) {
          AsyncStorage.setItem(CACHE_KEY, JSON.stringify(list)).catch(() => {});
        }
        return list;
      } catch (err) {
        const cached = await AsyncStorage.getItem(CACHE_KEY).catch(() => null);
        if (cached) return JSON.parse(cached) as SchemeCard[];
        throw err;
      }
    },
  });

  const schemes = query.data ?? [];

  return (
    <Screen title={t("modules.schemes", { ns: "common" })}>
      <View style={styles.ctaRow}>
        <Button
          label={t("modules.check", { ns: "common" })}
          variant="secondary"
          compact
          onPress={() => router.push("/schemes/check")}
          style={{ flex: 1 }}
        />
        {status === "authed" ? (
          <Button
            label={t("saved.title", { ns: "schemes", defaultValue: "Saved" })}
            variant="outlined"
            compact
            onPress={() => router.push("/schemes/saved")}
            style={{ flex: 1 }}
          />
        ) : null}
      </View>

      <Card>
        <Input
          label={t("search", { ns: "schemes", defaultValue: "Search schemes" })}
          value={q}
          onChangeText={setQ}
          placeholder={lang === "hi" ? "योजना का नाम लिखें…" : "Type scheme name…"}
        />
        <ChipGroup
          value={level}
          onChange={setLevel}
          options={[
            { value: "all", label: lang === "hi" ? "सभी" : "All" },
            { value: "central", label: t("levels.central", { ns: "schemes", defaultValue: "Central" }) },
            { value: "state", label: t("levels.state", { ns: "schemes", defaultValue: "State (MP)" }) },
          ]}
        />
        <ChipGroup
          value={category}
          onChange={setCategory}
          options={[
            { value: "all", label: lang === "hi" ? "सभी वर्ग" : "All categories" },
            ...CONSTANTS.schemeCategories.slice(0, 6).map((c) => ({
              value: c,
              label: t(`categories.${c}`, { ns: "schemes", defaultValue: c.replace(/_/g, " ") }),
            })),
          ]}
        />
      </Card>

      {query.isError ? (
        <Notice kind="warning" body={t("states.networkError", { ns: "common" })} />
      ) : schemes.length === 0 && !query.isLoading ? (
        <Notice
          kind="info"
          body={t("empty", { ns: "schemes", defaultValue: "No matching schemes found." })}
        />
      ) : (
        schemes.map((s) => (
          <Pressable key={s.id} onPress={() => router.push(`/schemes/${s.slug}`)}>
            <Card>
              <View style={styles.rowBetween}>
                <StatusBadge
                  tone={s.level === "state" ? "saffron" : "navy"}
                  label={s.level === "state" ? (lang === "hi" ? "राज्य" : "State") : (lang === "hi" ? "केंद्र" : "Central")}
                />
              </View>
              <Text style={[typo.h3, { color: colors.navy900 }]}>
                {pickLocalized(s.name, lang)}
              </Text>
              <Text style={[typo.bodySmall, { color: colors.ink600 }]}>
                {pickLocalized(s.benefitShort, lang)}
              </Text>
            </Card>
          </Pressable>
        ))
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  ctaRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
