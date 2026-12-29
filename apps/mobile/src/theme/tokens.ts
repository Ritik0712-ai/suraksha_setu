// Visual design tokens mirrored from docs/04_UI_UX_Design_Brief.md & apps/web/src/theme/tokens.css
// Extended in M7 with accessible light/dark palettes while preserving civic identity and SOS urgency.
import { useColorScheme, type ColorSchemeName } from "react-native";
import { usePreferences } from "@/stores/preferences";

export type ThemeMode = "system" | "light" | "dark";
export type ResolvedTheme = "light" | "dark";

export interface ThemePalette {
  isDark: boolean;

  navy900: string;
  navy700: string;
  navy100: string;

  saffron500: string;
  saffron700: string;
  saffron50: string;

  // Reserved strictly for SOS, emergency actions, and blood badges
  sos: string;
  sosDark: string;
  sos50: string;
  sosText: string;

  green700: string;
  green500: string;
  green50: string;

  amber700: string;
  amber50: string;

  info600: string;
  info50: string;

  ink900: string;
  ink600: string;
  ink500: string;

  lineStrong: string;
  lineSoft: string;
  surface: string;
  canvas: string;
  card: string;
  inputBg: string;
  headerBg: string;
  tabBarBg: string;
  primaryBtnBg: string;
  saffronBtnBg: string;
  white: string;
}

export const lightColors: ThemePalette = {
  isDark: false,

  navy900: "#00264D",
  navy700: "#003366",
  navy100: "#E8EEF6",

  saffron500: "#FF6600",
  saffron700: "#C2410C",
  saffron50: "#FFF4E5",

  sos: "#C62828",
  sosDark: "#9E1C1C",
  sos50: "#FDECEC",
  sosText: "#C62828",

  green700: "#0B6E0B",
  green500: "#138808",
  green50: "#E6F4E6",

  amber700: "#B45309",
  amber50: "#FFF8E1",

  info600: "#1565C0",
  info50: "#EBF3FC",

  ink900: "#1A1A1A",
  ink600: "#4B5563",
  ink500: "#6B7280",

  lineStrong: "#7A8699",
  lineSoft: "#D0D7E2",
  surface: "#F4F6FA",
  canvas: "#F4F6FA",
  card: "#FFFFFF",
  inputBg: "#FFFFFF",
  headerBg: "#003366",
  tabBarBg: "#FFFFFF",
  primaryBtnBg: "#003366",
  saffronBtnBg: "#C2410C",
  white: "#FFFFFF",
};

export const darkColors: ThemePalette = {
  isDark: true,

  navy900: "#E2ECFA",
  navy700: "#60A5FA",
  navy100: "#1B2B45",

  saffron500: "#FF7A1A",
  saffron700: "#FB923C",
  saffron50: "#2D1C0E",

  sos: "#DC2626",
  sosDark: "#991B1B",
  sos50: "#331418",
  sosText: "#FCA5A5",

  green700: "#4ADE80",
  green500: "#22C55E",
  green50: "#102A1C",

  amber700: "#FBBF24",
  amber50: "#2E220C",

  info600: "#60A5FA",
  info50: "#13263E",

  ink900: "#F1F5F9",
  ink600: "#CBD5E1",
  ink500: "#94A3B8",

  lineStrong: "#64748B",
  lineSoft: "#26344B",
  surface: "#0B1220",
  canvas: "#0B1220",
  card: "#141F33",
  inputBg: "#0F172A",
  headerBg: "#0A192F",
  tabBarBg: "#10192B",
  primaryBtnBg: "#1D4ED8",
  saffronBtnBg: "#C2410C",
  white: "#FFFFFF",
};

// Backward-compatible default export for static StyleSheet constants and tests.
export const colors = lightColors;

export function resolveTheme(
  mode: ThemeMode,
  systemScheme: ColorSchemeName | null | undefined,
): ResolvedTheme {
  if (mode === "light" || mode === "dark") return mode;
  return systemScheme === "dark" ? "dark" : "light";
}

export function getThemeColors(resolved: ResolvedTheme): ThemePalette {
  return resolved === "dark" ? darkColors : lightColors;
}

export function useTheme(): {
  mode: ThemeMode;
  resolved: ResolvedTheme;
  isDark: boolean;
  colors: ThemePalette;
} {
  const mode = usePreferences((s) => s.themeMode);
  const systemScheme = useColorScheme();
  const resolved = resolveTheme(mode, systemScheme);
  const palette = getThemeColors(resolved);
  return { mode, resolved, isDark: palette.isDark, colors: palette };
}

export function useThemeColors(): ThemePalette {
  const mode = usePreferences((s) => s.themeMode);
  const systemScheme = useColorScheme();
  return getThemeColors(resolveTheme(mode, systemScheme));
}

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radii = {
  sm: 8,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

export const touchTargets = {
  min: 48,
  button: 54,
  input: 54,
  sosCard: 118,
} as const;
