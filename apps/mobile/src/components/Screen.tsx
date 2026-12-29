import { MaterialIcons } from "@expo/vector-icons";
import { useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewProps } from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { env } from "@/config/env";
import { isOfflineNow, useNetwork } from "@/stores/network";
import { usePreferences } from "@/stores/preferences";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { openDialer } from "@/utils/device";

interface ScreenProps {
  title?: string;
  subtitle?: string;
  showBack?: boolean;
  showHeader?: boolean;
  showEmergencyBar?: boolean;
  scrollable?: boolean;
  scrollProps?: ScrollViewProps;
  rightAction?: React.ReactNode;
  children: React.ReactNode;
}

export function Screen({
  title,
  subtitle,
  showBack = false,
  showHeader = true,
  showEmergencyBar = true,
  scrollable = true,
  scrollProps,
  rightAction,
  children,
}: ScreenProps) {
  const { t } = useTranslation(["common", "mobile"]);
  const router = useRouter();
  const segments = useSegments();
  const insets = useSafeAreaInsets();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const setLanguage = usePreferences((s) => s.setLanguage);
  const textSize = usePreferences((s) => s.textSize);
  const setTextSize = usePreferences((s) => s.setTextSize);
  const offline = useNetwork(isOfflineNow);

  const inTabs = segments[0] === "(tabs)";
  const topInsetColor = showEmergencyBar
    ? c.sosDark
    : showHeader
      ? c.headerBg
      : c.canvas;
  const darkTop = showEmergencyBar || showHeader || c.isDark;
  const bottomPad = inTabs ? spacing.xxl : spacing.xxl + insets.bottom;

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/(tabs)");
    }
  };

  const cycleTextSize = () => {
    const next = textSize === "sm" ? "md" : textSize === "md" ? "lg" : "sm";
    setTextSize(next);
  };

  const content = (
    <View style={styles.inner}>
      {title ? (
        <View style={styles.titleBlock}>
          <Text accessibilityRole="header" style={[typo.h1, { color: c.navy900 }]}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={[typo.bodySmall, { color: c.ink600 }]}>{subtitle}</Text>
          ) : null}
        </View>
      ) : null}
      {children}
    </View>
  );

  return (
    <View style={[styles.safe, { backgroundColor: c.canvas }]}>
      <StatusBar style={darkTop ? "light" : "dark"} />
      <View style={{ height: insets.top, backgroundColor: topInsetColor }} />
      <SafeAreaView style={[styles.safe, { backgroundColor: c.canvas }]} edges={["left", "right"]}>
        {showEmergencyBar ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("emergencyBar")}
            onPress={() => openDialer("112")}
            style={[styles.emergencyStrip, { backgroundColor: c.sosDark }]}
          >
            <MaterialIcons name="call" size={16} color={c.white} />
            <Text style={[typo.caption, { color: c.white, fontWeight: "700" }]}>
              {t("emergencyBar")}
            </Text>
          </Pressable>
        ) : null}

        {showHeader ? (
          <View style={[styles.header, { backgroundColor: c.headerBg }]}>
            <View style={styles.headerLeft}>
              {showBack ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t("actions.back")}
                  onPress={handleBack}
                  style={styles.iconBtn}
                >
                  <MaterialIcons name="arrow-back" size={24} color={c.white} />
                </Pressable>
              ) : null}
              <Text style={[typo.h3, { color: c.white, fontWeight: "700" }]} numberOfLines={1}>
                {t("appName")}
              </Text>
            </View>

            <View style={styles.headerRight}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("header.textSize")}
                onPress={cycleTextSize}
                style={styles.headerChip}
              >
                <Text style={[styles.headerChipText, { color: c.white }]}>
                  {textSize === "sm" ? "A-" : textSize === "lg" ? "A+" : "A"}
                </Text>
              </Pressable>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("languageToggleLabel")}
                onPress={() => setLanguage(lang === "hi" ? "en" : "hi")}
                style={styles.headerChip}
              >
                <Text style={[styles.headerChipText, { color: c.white }]}>
                  {lang === "hi" ? "EN" : "हिन्दी"}
                </Text>
              </Pressable>
              {rightAction}
            </View>
          </View>
        ) : null}

        {env.useMocks ? (
          <View
            style={[
              styles.mockStrip,
              { backgroundColor: c.saffron50, borderBottomColor: c.saffron700 },
            ]}
          >
            <Text style={[typo.caption, { color: c.ink900, textAlign: "center" }]}>
              {t("mockBanner", { ns: "mobile" })}
            </Text>
          </View>
        ) : null}

        {offline ? (
          <View
            accessibilityRole="alert"
            style={[
              styles.offlineStrip,
              { backgroundColor: c.amber50, borderBottomColor: c.amber700 },
            ]}
          >
            <MaterialIcons name="cloud-off" size={16} color={c.amber700} />
            <Text style={[typo.caption, { color: c.ink900, flex: 1 }]}>
              {t("offline.banner")}
            </Text>
          </View>
        ) : null}

        {scrollable ? (
          <ScrollView
            contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomPad }]}
            keyboardShouldPersistTaps="handled"
            {...scrollProps}
          >
            {content}
          </ScrollView>
        ) : (
          <View style={{ flex: 1, paddingBottom: inTabs ? 0 : insets.bottom }}>{content}</View>
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  emergencyStrip: {
    minHeight: 34,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  header: {
    minHeight: 56,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  headerLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    flex: 1,
  },
  headerRight: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  iconBtn: {
    width: touchTargets.min,
    height: touchTargets.min,
    alignItems: "center",
    justifyContent: "center",
  },
  headerChip: {
    minWidth: 44,
    minHeight: 38,
    paddingHorizontal: 10,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  headerChipText: {
    fontWeight: "700",
    fontSize: 13,
  },
  mockStrip: {
    borderBottomWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: spacing.md,
  },
  offlineStrip: {
    borderBottomWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  scrollContent: {
    paddingBottom: spacing.xxl,
  },
  inner: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  titleBlock: {
    gap: 4,
  },
});
