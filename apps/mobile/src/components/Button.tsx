import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  type PressableProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

export type ButtonVariant = "primary" | "secondary" | "outlined" | "danger" | "dangerOutlined" | "ghost";

interface ButtonProps extends Omit<PressableProps, "style"> {
  label: string;
  variant?: ButtonVariant;
  loading?: boolean;
  compact?: boolean;
  icon?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  variant = "primary",
  loading = false,
  compact = false,
  disabled,
  icon,
  style,
  ...rest
}: ButtonProps) {
  const typo = useScaledTypography();
  const c = useThemeColors();
  const isDisabled = disabled || loading;

  const palette = {
    primary: { bg: c.primaryBtnBg, border: c.primaryBtnBg, fg: c.white },
    secondary: { bg: c.saffronBtnBg, border: c.saffronBtnBg, fg: c.white },
    outlined: { bg: c.card, border: c.navy700, fg: c.navy700 },
    danger: { bg: c.sos, border: c.sos, fg: c.white },
    dangerOutlined: { bg: c.card, border: c.sos, fg: c.sosText },
    ghost: { bg: "transparent", border: "transparent", fg: c.navy700 },
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        {
          minHeight: compact ? touchTargets.min : touchTargets.button,
          backgroundColor: palette.bg,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : pressed ? 0.86 : 1,
        },
        style,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} size="small" />
      ) : (
        <>
          {icon}
          <Text style={[typo.button, { color: palette.fg, textAlign: "center" }]} numberOfLines={2}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderRadius: radii.sm,
    borderWidth: 1.5,
  },
});
