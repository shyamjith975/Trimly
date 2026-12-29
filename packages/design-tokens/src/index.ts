export const trimlyColors = {
  // Warm editorial canvas & surfaces
  background: '#F4F2EC',
  surface: '#FBFAF6',
  surfaceMuted: '#EAE7DE',
  border: '#E1DDD2',

  // Deep soft obsidian
  primary: '#1B1C19',
  primaryLight: '#2A2B26',

  // Signature chartreuse / acid lime accent
  accent: '#D8F238',
  accentDark: '#BDD91E',
  accentSoft: '#ECF4B0',

  // Pastel botanical card tones
  sage: '#DCE3CC',
  blush: '#ECDCD6',
  sand: '#EFECE3',

  // Text
  text: '#1B1C19',
  textMuted: '#6F6D64',
  textSubtle: '#8E8C82',
  secondary: '#6F6D64',
  secondaryLight: '#EAE7DE',

  // Status
  warning: '#D97706',
  warningSoft: '#FEF3C7',
  error: '#DC2626',
  errorSoft: '#FEE2E2',
  success: '#3F6212',
  successSoft: '#ECF4B0',
} as const;

export const trimlyRadii = {
  sm: 12,
  md: 18,
  lg: 24,
  xl: 32,
  full: 9999,
} as const;

export const trimlySpacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const trimlyTypography = {
  fontFamily: '"DM Sans", "Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  displayFamily: '"Fraunces", "Newsreader", Georgia, "Times New Roman", serif',
  sizes: {
    xs: 11,
    sm: 14,
    base: 16,
    lg: 18,
    xl: 24,
    xxl: 32,
    hero: 42,
  },
} as const;
