import type { TextStyle } from "react-native";
import type { TextSize } from "@/config/constants";
import { usePreferences } from "@/stores/preferences";

const SCALE: Record<TextSize, number> = {
  sm: 0.89,
  md: 1.0,
  lg: 1.18,
};

export function scaleFont(size: number, textSize: TextSize): number {
  return Math.round(size * (SCALE[textSize] ?? 1.0));
}

export function useScaledTypography() {
  const textSize = usePreferences((s) => s.textSize);
  const s = (px: number) => scaleFont(px, textSize);

  return {
    textSize,
    h1: { fontSize: s(26), lineHeight: s(34), fontWeight: "700" } as TextStyle,
    h2: { fontSize: s(22), lineHeight: s(30), fontWeight: "700" } as TextStyle,
    h3: { fontSize: s(19), lineHeight: s(26), fontWeight: "600" } as TextStyle,
    body: { fontSize: s(16), lineHeight: s(24), fontWeight: "400" } as TextStyle,
    bodyStrong: { fontSize: s(16), lineHeight: s(24), fontWeight: "600" } as TextStyle,
    bodySmall: { fontSize: s(14), lineHeight: s(21), fontWeight: "400" } as TextStyle,
    caption: { fontSize: s(13), lineHeight: s(19), fontWeight: "500" } as TextStyle,
    button: { fontSize: s(16), lineHeight: s(22), fontWeight: "600" } as TextStyle,
  };
}
