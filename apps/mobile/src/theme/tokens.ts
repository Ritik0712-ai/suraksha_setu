// Exact visual design tokens mirrored from docs/04_UI_UX_Design_Brief.md & apps/web/src/theme/tokens.css

export const colors = {
  navy900: "#00264D",
  navy700: "#003366",
  navy100: "#E8EEF6",

  saffron500: "#FF6600",
  saffron700: "#C2410C",
  saffron50: "#FFF4E5",

  // Reserved strictly for SOS, emergency actions, and blood badges
  sos: "#C62828",
  sosDark: "#9E1C1C",
  sos50: "#FDECEC",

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
  white: "#FFFFFF",
} as const;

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
