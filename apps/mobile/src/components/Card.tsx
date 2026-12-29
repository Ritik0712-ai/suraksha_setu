import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { colors, radii, spacing, touchTargets } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Notice({
  kind = "info",
  title,
  body,
  action,
}: {
  kind?: "info" | "warning" | "error" | "success";
  title?: string;
  body?: string;
  action?: React.ReactNode;
}) {
  const typo = useScaledTypography();
  const palette = {
    info: { bg: colors.info50, border: colors.info600, fg: colors.navy900 },
    warning: { bg: colors.amber50, border: colors.amber700, fg: colors.ink900 },
    error: { bg: colors.sos50, border: colors.sos, fg: colors.sosDark },
    success: { bg: colors.green50, border: colors.green700, fg: colors.green700 },
  }[kind];

  return (
    <View
      accessibilityRole={kind === "error" || kind === "warning" ? "alert" : "text"}
      style={[styles.notice, { backgroundColor: palette.bg, borderColor: palette.border }]}
    >
      {title ? <Text style={[typo.bodyStrong, { color: palette.fg }]}>{title}</Text> : null}
      {body ? <Text style={[typo.bodySmall, { color: colors.ink900 }]}>{body}</Text> : null}
      {action ? <View style={{ marginTop: spacing.xs }}>{action}</View> : null}
    </View>
  );
}

export function StatusBadge({
  label,
  tone = "neutral",
}: {
  label: string;
  tone?: "neutral" | "navy" | "saffron" | "green" | "amber" | "red";
}) {
  const typo = useScaledTypography();
  const palette = {
    neutral: { bg: colors.surface, fg: colors.ink900, border: colors.lineSoft },
    navy: { bg: colors.navy100, fg: colors.navy700, border: colors.navy700 },
    saffron: { bg: colors.saffron50, fg: colors.saffron700, border: colors.saffron700 },
    green: { bg: colors.green50, fg: colors.green700, border: colors.green700 },
    amber: { bg: colors.amber50, fg: colors.amber700, border: colors.amber700 },
    red: { bg: colors.sos50, fg: colors.sos, border: colors.sos },
  }[tone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[typo.caption, { color: palette.fg, fontWeight: "700" }]}>{label}</Text>
    </View>
  );
}

export function ChipGroup<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>;
  value: T | null | undefined;
  onChange: (next: T) => void;
  label?: string;
}) {
  const typo = useScaledTypography();
  return (
    <View style={{ gap: spacing.sm }}>
      {label ? <Text style={[typo.bodySmall, { fontWeight: "600", color: colors.ink900 }]}>{label}</Text> : null}
      <View style={styles.chipWrap}>
        {options.map((opt) => {
          const selected = opt.value === value;
          return (
            <Pressable
              key={String(opt.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(opt.value)}
              style={[
                styles.chip,
                {
                  backgroundColor: selected ? colors.navy700 : colors.white,
                  borderColor: selected ? colors.navy700 : colors.lineStrong,
                },
              ]}
            >
              <Text
                style={[
                  typo.bodySmall,
                  { color: selected ? colors.white : colors.ink900, fontWeight: selected ? "700" : "500" },
                ]}
              >
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.lineSoft,
    borderRadius: radii.md,
    padding: spacing.lg,
    gap: spacing.sm,
  },
  notice: {
    borderWidth: 1.5,
    borderRadius: radii.sm,
    padding: spacing.md,
    gap: spacing.xs,
  },
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  chipWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  chip: {
    minHeight: touchTargets.min - 4,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    justifyContent: "center",
    alignItems: "center",
  },
});
