import React from "react";
import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from "react-native";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export function Card({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const c = useThemeColors();
  return (
    <View
      style={[
        styles.card,
        { backgroundColor: c.card, borderColor: c.lineSoft },
        style,
      ]}
    >
      {children}
    </View>
  );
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
  const c = useThemeColors();
  const palette = {
    info: { bg: c.info50, border: c.info600, fg: c.navy900 },
    warning: { bg: c.amber50, border: c.amber700, fg: c.isDark ? c.amber700 : c.ink900 },
    error: { bg: c.sos50, border: c.sos, fg: c.sosText },
    success: { bg: c.green50, border: c.green700, fg: c.green700 },
  }[kind];

  return (
    <View
      accessibilityRole={kind === "error" || kind === "warning" ? "alert" : "text"}
      style={[styles.notice, { backgroundColor: palette.bg, borderColor: palette.border }]}
    >
      {title ? <Text style={[typo.bodyStrong, { color: palette.fg }]}>{title}</Text> : null}
      {body ? <Text style={[typo.bodySmall, { color: c.ink900 }]}>{body}</Text> : null}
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
  const c = useThemeColors();
  const palette = {
    neutral: { bg: c.canvas, fg: c.ink900, border: c.lineSoft },
    navy: { bg: c.navy100, fg: c.navy700, border: c.navy700 },
    saffron: { bg: c.saffron50, fg: c.saffron700, border: c.saffron700 },
    green: { bg: c.green50, fg: c.green700, border: c.green700 },
    amber: { bg: c.amber50, fg: c.amber700, border: c.amber700 },
    red: { bg: c.sos50, fg: c.sosText, border: c.sos },
  }[tone];

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette.bg, borderColor: palette.border },
      ]}
    >
      <Text style={[typo.caption, { color: palette.fg, fontWeight: "700", flexShrink: 1 }]}>
        {label}
      </Text>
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
  const c = useThemeColors();
  return (
    <View style={{ gap: spacing.sm }}>
      {label ? (
        <Text style={[typo.bodySmall, { fontWeight: "600", color: c.ink900 }]}>{label}</Text>
      ) : null}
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
                  backgroundColor: selected ? c.primaryBtnBg : c.card,
                  borderColor: selected ? c.primaryBtnBg : c.lineStrong,
                },
              ]}
            >
              <Text
                style={[
                  typo.bodySmall,
                  { color: selected ? c.white : c.ink900, fontWeight: selected ? "700" : "500" },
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
    borderWidth: 1,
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
    maxWidth: "100%",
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
