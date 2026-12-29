import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePreferences } from "@/stores/preferences";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { openDialer } from "@/utils/device";

export default function WelcomeScreen() {
  const router = useRouter();
  const c = useThemeColors();
  const setLanguage = usePreferences((s) => s.setLanguage);
  const hasSeenTour = usePreferences((s) => s.hasSeenTour);

  const choose = async (lang: "hi" | "en") => {
    await setLanguage(lang, true);
    router.replace(hasSeenTour ? "/(tabs)" : "/tour");
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.card }]}>
      <StatusBar style={c.isDark ? "light" : "dark"} />
      <View style={styles.brandBox}>
        <View style={[styles.emblem, { backgroundColor: c.primaryBtnBg }]}>
          <MaterialIcons name="shield" size={48} color={c.white} />
        </View>
        <Text style={[styles.titleHi, { color: c.navy900 }]}>सुरक्षा सेतु</Text>
        <Text style={[styles.titleEn, { color: c.saffron700 }]}>Suraksha Setu</Text>
        <Text style={[styles.sub, { color: c.ink900 }]}>
          सुरक्षा, शिकायत, योजनाएं — सब एक जगह
        </Text>
        <Text style={[styles.subEn, { color: c.ink600 }]}>
          Safety, complaints, schemes — all in one place
        </Text>
      </View>

      <View style={styles.picker}>
        <Text style={[styles.prompt, { color: c.ink900 }]}>
          अपनी भाषा चुनें / Choose your language
        </Text>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="हिन्दी चुनें"
          onPress={() => choose("hi")}
          style={[
            styles.langBtn,
            { backgroundColor: c.primaryBtnBg, borderColor: c.primaryBtnBg },
          ]}
        >
          <Text style={[styles.langMain, { color: c.white }]}>हिन्दी</Text>
          <Text style={[styles.langHint, { color: "rgba(255,255,255,0.9)" }]}>आगे बढ़ें</Text>
        </Pressable>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Choose English"
          onPress={() => choose("en")}
          style={[styles.langBtn, { backgroundColor: c.card, borderColor: c.navy700 }]}
        >
          <Text style={[styles.langMain, { color: c.navy700 }]}>English</Text>
          <Text style={[styles.langHint, { color: c.ink600 }]}>Continue</Text>
        </Pressable>
      </View>

      <View style={styles.footer}>
        <Pressable
          onPress={() => openDialer("112")}
          style={[styles.call112, { backgroundColor: c.sos }]}
        >
          <MaterialIcons name="call" size={20} color={c.white} />
          <Text style={[styles.call112Text, { color: c.white }]}>
            {"आपातकाल? 112 पर कॉल करें\nEmergency? Call 112"}
          </Text>
        </Pressable>
        <Text style={[styles.disclaimer, { color: c.ink500 }]}>
          VIT Bhopal EPICS independent student project · Not a government service
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.sm,
  },
  titleHi: {
    fontSize: 32,
    fontWeight: "700",
  },
  titleEn: {
    fontSize: 22,
    fontWeight: "600",
  },
  sub: {
    fontSize: 16,
    textAlign: "center",
    marginTop: spacing.xs,
  },
  subEn: {
    fontSize: 14,
    textAlign: "center",
  },
  picker: {
    gap: spacing.md,
  },
  prompt: {
    fontSize: 16,
    fontWeight: "600",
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  call112Text: {
    fontWeight: "700",
    fontSize: 14,
    textAlign: "center",
    flexShrink: 1,
    lineHeight: 20,
  },
  disclaimer: {
    fontSize: 12,
    textAlign: "center",
  },
});
