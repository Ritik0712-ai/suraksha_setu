import { MaterialIcons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Button } from "@/components/Button";
import { Card, ChipGroup, Notice, StatusBadge } from "@/components/Card";
import { Input } from "@/components/Input";
import { Screen } from "@/components/Screen";
import {
  filterSafetyGuides,
  SAFETY_GUIDE_CATEGORIES,
  SAFETY_GUIDES,
  type SafetyGuideCategory,
} from "@/data/safetyGuides";
import { usePreferences } from "@/stores/preferences";
import { useSafetyGuides } from "@/stores/safetyGuides";
import { spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer, openExternalUrlManually, speakAloud, stopSpeaking } from "@/utils/device";

export default function SafetyGuidesScreen() {
  const { t } = useTranslation(["mobile", "common"]);
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);

  const hydrated = useSafetyGuides((s) => s.hydrated);
  const bookmarkedIds = useSafetyGuides((s) => s.bookmarkedIds);
  const hydrate = useSafetyGuides((s) => s.hydrate);
  const toggleBookmark = useSafetyGuides((s) => s.toggleBookmark);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<SafetyGuideCategory | "all" | "saved">("all");
  const [expandedId, setExpandedId] = useState<string | null>(SAFETY_GUIDES[0]?.id ?? null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated) hydrate();
    return () => stopSpeaking();
  }, [hydrated, hydrate]);

  const filtered = useMemo(
    () =>
      filterSafetyGuides({
        guides: SAFETY_GUIDES,
        category,
        query,
        bookmarkedIds,
        lang,
      }),
    [category, query, bookmarkedIds, lang],
  );

  const categoryOptions: Array<{ value: SafetyGuideCategory | "all" | "saved"; label: string }> = [
    { value: "all", label: t("guides.categories.all", { ns: "mobile" }) },
    {
      value: "saved",
      label: `${t("guides.categories.saved", { ns: "mobile" })} (${bookmarkedIds.length})`,
    },
    ...SAFETY_GUIDE_CATEGORIES.map((cat) => ({
      value: cat,
      label: t(`guides.categories.${cat}`, { ns: "mobile" }),
    })),
  ];

  const handleListen = (id: string, text: string) => {
    if (speakingId === id) {
      stopSpeaking();
      setSpeakingId(null);
    } else {
      setSpeakingId(id);
      speakAloud(text, lang, () => setSpeakingId(null));
    }
  };

  return (
    <Screen
      title={t("guides.title", { ns: "mobile" })}
      subtitle={t("guides.subtitle", { ns: "mobile" })}
      showBack
    >
      <View style={styles.badgeRow}>
        <StatusBadge tone="green" label={t("guides.offlineBadge", { ns: "mobile" })} />
        <StatusBadge
          tone="navy"
          label={t("guides.countBadge", { ns: "mobile", n: SAFETY_GUIDES.length })}
        />
      </View>

      <Notice kind="warning" body={t("guides.medicalDisclaimer", { ns: "mobile" })} />

      <Card>
        <Input
          label={t("guides.searchLabel", { ns: "mobile" })}
          value={query}
          onChangeText={setQuery}
          placeholder={t("guides.searchPlaceholder", { ns: "mobile" })}
          autoCapitalize="none"
        />
        <ChipGroup value={category} onChange={setCategory} options={categoryOptions} />
      </Card>

      {filtered.length === 0 ? (
        <Notice
          kind="info"
          body={
            category === "saved"
              ? t("guides.noBookmarks", { ns: "mobile" })
              : t("guides.noResults", { ns: "mobile" })
          }
        />
      ) : (
        filtered.map((guide) => {
          const isOpen = expandedId === guide.id;
          const saved = bookmarkedIds.includes(guide.id);
          const readText = `${guide.title[lang]}. ${guide.summary[lang]}. ${guide.steps[lang].join(". ")}`;
          return (
            <Card key={guide.id}>
              <View style={styles.headerRow}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setExpandedId(isOpen ? null : guide.id)}
                  style={{ flex: 1, gap: 4 }}
                >
                  <StatusBadge
                    tone="navy"
                    label={t(`guides.categories.${guide.category}`, { ns: "mobile" })}
                  />
                  <Text style={[typo.h3, { color: c.navy900 }]}>{guide.title[lang]}</Text>
                  <Text style={[typo.bodySmall, { color: c.ink600 }]}>{guide.summary[lang]}</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={
                    saved
                      ? t("guides.removeBookmark", { ns: "mobile" })
                      : t("guides.addBookmark", { ns: "mobile" })
                  }
                  onPress={() => toggleBookmark(guide.id)}
                  style={styles.bookmarkBtn}
                >
                  <MaterialIcons
                    name={saved ? "bookmark" : "bookmark-border"}
                    size={26}
                    color={saved ? c.saffron700 : c.ink500}
                  />
                </Pressable>
              </View>

              {isOpen ? (
                <View style={[styles.detailWrap, { borderTopColor: c.lineSoft }]}>
                  {guide.steps[lang].map((stepText, idx) => (
                    <Text key={idx} style={[typo.bodySmall, { color: c.ink900 }]}>
                      {`${idx + 1}. ${stepText}`}
                    </Text>
                  ))}

                  <View style={styles.metaBlock}>
                    <Text style={[typo.caption, { color: c.ink600 }]}>
                      {t("guides.sourceLabel", { ns: "mobile", source: guide.sourceName })}
                    </Text>
                    <Text style={[typo.caption, { color: c.ink500 }]}>
                      {t("guides.verifiedAt", { ns: "mobile", date: guide.verifiedAt })}
                    </Text>
                  </View>

                  <View style={styles.actionRow}>
                    <Button
                      label={
                        speakingId === guide.id
                          ? t("speech.stop", { ns: "common" })
                          : `🔊 ${t("speech.listen", { ns: "common" })}`
                      }
                      variant="outlined"
                      compact
                      onPress={() => handleListen(guide.id, readText)}
                      style={{ flex: 1 }}
                    />
                    {guide.helpline ? (
                      <Button
                        label={t("actions.call", { ns: "common", number: guide.helpline })}
                        variant="danger"
                        compact
                        onPress={() => openDialer(guide.helpline!)}
                        style={{ flex: 1 }}
                      />
                    ) : null}
                  </View>

                  <Button
                    label={t("guides.openSource", { ns: "mobile" })}
                    variant="ghost"
                    compact
                    icon={<MaterialIcons name="open-in-new" size={18} color={c.navy700} />}
                    onPress={() => openExternalUrlManually(guide.sourceUrl)}
                  />
                </View>
              ) : (
                <Button
                  label={t("guides.readMore", { ns: "mobile" })}
                  variant="ghost"
                  compact
                  onPress={() => setExpandedId(guide.id)}
                />
              )}
            </Card>
          );
        })
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
  },
  bookmarkBtn: {
    minWidth: 44,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  detailWrap: {
    borderTopWidth: 1,
    paddingTop: spacing.md,
    gap: spacing.sm,
  },
  metaBlock: {
    gap: 2,
    paddingTop: spacing.xs,
  },
  actionRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
});
