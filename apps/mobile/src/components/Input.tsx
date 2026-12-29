import React from "react";
import { StyleSheet, Text, TextInput, View, type TextInputProps } from "react-native";
import { colors, radii, spacing, touchTargets } from "@/theme/tokens";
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
  return (
    <View style={styles.wrap}>
      <Text style={[typo.bodySmall, styles.label]}>
        {label}
        {required ? <Text style={{ color: colors.sos }}> *</Text> : null}
      </Text>
      <TextInput
        placeholderTextColor={colors.ink500}
        accessibilityLabel={label}
        style={[
          typo.body,
          styles.input,
          { borderColor: error ? colors.sos : colors.lineStrong },
          rest.multiline ? styles.multiline : null,
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text accessibilityRole="alert" style={[typo.caption, { color: colors.sos }]}>
          {error}
        </Text>
      ) : helper ? (
        <Text style={[typo.caption, { color: colors.ink600 }]}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 6,
  },
  label: {
    color: colors.ink900,
    fontWeight: "600",
  },
  input: {
    minHeight: touchTargets.input,
    borderWidth: 1.5,
    borderRadius: radii.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.white,
    color: colors.ink900,
  },
  multiline: {
    minHeight: 112,
    textAlignVertical: "top",
  },
});
