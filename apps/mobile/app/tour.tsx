import { MaterialIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "@/components/Button";
import { usePreferences } from "@/stores/preferences";
import { radii, spacing, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";
import { speakAloud, stopSpeaking } from "@/utils/device";

export default function TourScreen() {
  const { t } = useTranslation(["home", "common"]);
  const router = useRouter();
  const typo = useScaledTypography();
  const c = useThemeColors();
  const lang = usePreferences((s) => s.language);
  const markTourSeen = usePreferences((s) => s.markTourSeen);
  const [idx, setIdx] = useState(0);
  const [speaking, setSpeaking] = useState(false);

  const slides = [
    { key: "sos", icon: "sos" as const, tint: c.sosText, bg: c.sos50 },
    { key: "complaint", icon: "photo-camera" as const, tint: c.navy700, bg: c.navy100 },
    { key: "sahayak", icon: "chat" as const, tint: c.saffron700, bg: c.saffron50 },
  ];

  const slide = slides[idx];
  const title = t(`tour.${slide.key}.title`, { ns: "home" });
  const body = t(`tour.${slide.key}.body`, { ns: "home" });

  useEffect(() => () => stopSpeaking(), []);

  const toggleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
    } else {
      setSpeaking(true);
      speakAloud(`${title}. ${body}`, lang, () => setSpeaking(false));
    }
  };

  const finish = async () => {
    stopSpeaking();
    await markTourSeen();
    router.replace("/(tabs)");
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: c.card }]}>
      <StatusBar style={c.isDark ? "light" : "dark"} />
      <View style={styles.topRow}>
        <Text style={[typo.bodySmall, { color: c.ink600, fontWeight: "700" }]}>
          {t("tour.step", { ns: "home", n: idx + 1, total: slides.length })}
        </Text>
        <Button label={t("tour.skip", { ns: "home" })} variant="ghost" compact onPress={finish} />
      </View>

      <View style={styles.center}>
        <View style={[styles.iconCircle, { backgroundColor: slide.bg }]}>
          <MaterialIcons name={slide.icon} size={64} color={slide.tint} />
        </View>
        <Text style={[typo.h1, { color: c.navy900, textAlign: "center" }]}>{title}</Text>
        <Text style={[typo.body, { color: c.ink600, textAlign: "center" }]}>{body}</Text>
        <Button
          label={
            speaking
              ? t("speech.stop", { ns: "common" })
              : `🔊 ${t("speech.listen", { ns: "common" })}`
          }
          variant="outlined"
          compact
          onPress={toggleListen}
        />
      </View>

      <View style={styles.dots}>
        {slides.map((s, i) => (
          <View
            key={s.key}
            style={[
              styles.dot,
              {
                backgroundColor: i === idx ? c.navy700 : c.lineSoft,
                width: i === idx ? 28 : 10,
              },
            ]}
          />
        ))}
      </View>

      <View style={styles.actions}>
        {idx < slides.length - 1 ? (
          <Button
            label={t("tour.next", { ns: "home" })}
            onPress={() => {
              stopSpeaking();
              setSpeaking(false);
              setIdx((v) => v + 1);
            }}
          />
        ) : (
          <Button label={t("tour.start", { ns: "home" })} onPress={finish} />
        )}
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
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  center: {
    alignItems: "center",
    gap: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  iconCircle: {
    width: 128,
    height: 128,
    borderRadius: 64,
    alignItems: "center",
    justifyContent: "center",
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 8,
  },
  dot: {
    height: 10,
    borderRadius: radii.pill,
  },
  actions: {
    gap: spacing.sm,
  },
});
