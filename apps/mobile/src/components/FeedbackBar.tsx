import { MaterialIcons } from "@expo/vector-icons";
import React, { useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { feedbackApi } from "@/api/endpoints";
import { useSession } from "@/stores/session";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export function FeedbackBar({
  target,
  targetId,
}: {
  target: "sahayak_reply" | "scheme";
  targetId: string;
}) {
  const { t } = useTranslation("common");
  const typo = useScaledTypography();
  const c = useThemeColors();
  const status = useSession((s) => s.status);
  const [voted, setVoted] = useState<boolean | null>(null);

  if (status !== "authed") return null;

  const submit = async (helpful: boolean) => {
    setVoted(helpful);
    await feedbackApi.vote({ target, targetId, helpful }).catch(() => {});
  };

  if (voted !== null) {
    return (
      <View style={styles.thanks}>
        <MaterialIcons name="check-circle" size={18} color={c.green700} />
        <Text style={[typo.caption, { color: c.green700 }]}>{t("feedback.thanks")}</Text>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Text style={[typo.caption, { color: c.ink600, flex: 1 }]}>{t("feedback.question")}</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("feedback.yes")}
        onPress={() => submit(true)}
        style={[styles.btn, { borderColor: c.lineSoft, backgroundColor: c.card }]}
      >
        <MaterialIcons name="thumb-up" size={18} color={c.green700} />
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("feedback.no")}
        onPress={() => submit(false)}
        style={[styles.btn, { borderColor: c.lineSoft, backgroundColor: c.card }]}
      >
        <MaterialIcons name="thumb-down" size={18} color={c.ink600} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingTop: spacing.xs,
  },
  btn: {
    minWidth: touchTargets.min,
    minHeight: touchTargets.min - 4,
    borderRadius: radii.sm,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  thanks: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingTop: spacing.xs,
  },
});
