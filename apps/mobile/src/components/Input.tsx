import React from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { radii, spacing, touchTargets, useThemeColors } from "@/theme/tokens";
import { useScaledTypography } from "@/theme/typography";

interface InputProps extends TextInputProps {
  label: string;
  error?: string | null;
  helper?: string | null;
  required?: boolean;
}

// Labels always sit above the field (docs/04 §5.4) with high-contrast borders & 54dp height.
export function Input({ label, error, helper, required, style, ...rest }: InputProps) {
  const typo = useScaledTypography();
  const c = useThemeColors();
  return (
    <View style={styles.wrap}>
      <Text style={[typo.bodySmall, styles.label, { color: c.ink900 }]}>
        {label}
        {required ? <Text style={{ color: c.sosText }}> *</Text> : null}
      </Text>
      <TextInput
        placeholderTextColor={c.ink500}
        accessibilityLabel={label}
        style={[
          typo.body,
          styles.input,
          {
            borderColor: error ? c.sos : c.lineStrong,
            backgroundColor: c.inputBg,
            color: c.ink900,
          },
          rest.multiline ? styles.multiline : null,
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[typo.caption, { color: c.sosText }]}>
          {error}
        </Text>
      ) : helper ? (
        <Text style={[typo.caption, { color: c.ink600 }]}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    fontWeight: "600",
  },
  input: {
    minHeight: touchTargets.input,
    borderWidth: 1.5,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  multiline: {
    minHeight: 112,
    textAlignVertical: "top",
  },
});
