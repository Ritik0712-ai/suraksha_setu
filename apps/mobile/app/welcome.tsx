import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreferences } from "@/stores/preferences";
import { colors, radii, spacing } from "@/theme/tokens";
import { openDialer } from "@/utils/device";

export default function WelcomeScreen() {
  const router = useRouter();
  const setLanguage = usePreferences((s) => s.setLanguage);
  const hasSeenTour = usePreferences((s) => s.hasSeenTour);

  const choose = async (lang: "hi" | "en") => {
    await setLanguage(lang, true);
    router.replace(hasSeenTour ? "/(tabs)" : "/tour");
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      <View style={styles.brandBox}>
        <View style={styles.emblem}>
          <MaterialIcons name="shield" size={48} color={colors.white} />
        </View>
        <Text style={styles.titleHi}>सुरक्षा सेतु</Text>
        <Text style={styles.titleEn}>Suraksha Setu</Text>
        <Text style={styles.sub}>सुरक्षा, शिकायत, योजनाएं — सब एक जगह</Text>
        <Text style={styles.subEn}>Safety, complaints, schemes — all in one place</Text>
      </View>

      <View style={styles.picker}>
        <Text style={styles.prompt}>अपनी भाषा चुनें / Choose your language</Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="हिन्दी चुनें"
          onPress={() => choose("hi")}
          style={[styles.langBtn, styles.primaryBtn]}
        >
          <Text style={[styles.langMain, { color: colors.white }]}>हिन्दी</Text>
          <Text style={[styles.langHint, { color: "rgba(255,255,255,0.9)" }]}>आगे बढ़ें</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose English"
          onPress={() => choose("en")}
          style={[styles.langBtn, styles.secondaryBtn]}
        >
          <Text style={[styles.langMain, { color: colors.navy700 }]}>English</Text>
          <Text style={[styles.langHint, { color: colors.ink600 }]}>Continue</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Pressable onPress={() => openDialer("112")} style={styles.call112}>
          <MaterialIcons name="call" size={20} color={colors.white} />
          <Text style={styles.call112Text}>
            {"आपातकाल? 112 पर कॉल करें\nEmergency? Call 112"}
          </Text>
        </Pressable>
        <Text style={styles.disclaimer}>
          VIT Bhopal EPICS independent student project · Not a government service
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.white,
    padding: spacing.xl,
    justifyContent: "space-between",
  },
  brandBox: {
    alignItems: "center",
    marginTop: spacing.xl,
    gap: 6,
  },
  emblem: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: colors.navy700,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  titleHi: {
    fontSize: 32,
    fontWeight: "700",
    color: colors.navy900,
  },
  titleEn: {
    fontSize: 22,
    fontWeight: "600",
    color: colors.saffron700,
  },
  sub: {
    fontSize: 16,
    color: colors.ink900,
    textAlign: "center",
    marginTop: spacing.xs,
  },
  subEn: {
    fontSize: 14,
    color: colors.ink600,
    textAlign: "center",
  },
  picker: {
    gap: spacing.md,
  },
  prompt: {
    fontSize: 16,
    fontWeight: "600",
    color: colors.ink900,
    textAlign: "center",
    marginBottom: spacing.xs,
  },
  langBtn: {
    minHeight: 72,
    borderRadius: radii.md,
    paddingHorizontal: spacing.xl,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 2,
  },
  primaryBtn: {
    backgroundColor: colors.navy700,
    borderColor: colors.navy700,
  },
  secondaryBtn: {
    backgroundColor: colors.white,
    borderColor: colors.navy700,
  },
  langMain: {
    fontSize: 24,
    fontWeight: "700",
  },
  langHint: {
    fontSize: 16,
    fontWeight: "600",
  },
  footer: {
    gap: spacing.md,
    alignItems: "center",
  },
  call112: {
    width: "100%",
    minHeight: 56,
    borderRadius: radii.sm,
    backgroundColor: colors.sos,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  call112Text: {
    color: colors.white,
    fontWeight: "700",
    fontSize: 14,
    textAlign: "center",
    flexShrink: 1,
    lineHeight: 20,
  },
  disclaimer: {
    fontSize: 12,
    color: colors.ink500,
    textAlign: "center",
  },
});
