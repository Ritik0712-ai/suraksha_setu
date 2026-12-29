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
import { colors, radii, spacing, touchTargets } from "@/theme/tokens";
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
  const isDisabled = disabled || loading;

  const palette = {
    primary: { bg: colors.navy700, border: colors.navy700, fg: colors.white },
    secondary: { bg: colors.saffron700, border: colors.saffron700, fg: colors.white },
    outlined: { bg: colors.white, border: colors.navy700, fg: colors.navy700 },
    danger: { bg: colors.sos, border: colors.sos, fg: colors.white },
    dangerOutlined: { bg: colors.white, border: colors.sos, fg: colors.sos },
    ghost: { bg: "transparent", border: "transparent", fg: colors.navy700 },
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
