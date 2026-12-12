import { Platform } from 'react-native';

export const colors = {
  // Canvas & Surfaces
  canvas: '#FBF8F3',
  card: '#FFFFFF',
  cardMuted: '#F4EFE6',
  border: '#EAE2D6',
  borderStrong: '#D8CEBE',

  // Typography
  textPrimary: '#1F2A24',
  textSecondary: '#5B6860',
  textMuted: '#86928A',
  textInverse: '#FFFFFF',

  // Brand & Accents (with 3D tactile lip colors)
  emerald: '#2E9E7B',
  emeraldLip: '#21785D',
  emeraldSoft: '#E6F5F0',

  amber: '#E8853D',
  amberLip: '#BE6424',
  amberSoft: '#FDF0E4',

  tealBlue: '#3B82A6',
  tealBlueLip: '#2A6380',
  tealBlueSoft: '#E7F2F7',

  lavender: '#7A68AE',
  lavenderLip: '#5C4B8C',
  lavenderSoft: '#F1EEF8',

  gold: '#E5A93B',
  goldLip: '#BA8321',
  goldSoft: '#FCF5E5',

  // Semantic SUDS & Safety
  sudsLow: '#6BA583',
  sudsMid: '#E5A93B',
  sudsHigh: '#D46A52',

  terracotta: '#D46A52',
  terracottaLip: '#A84E3A',
  terracottaSoft: '#FBECE8',

  // Neutral Controls
  neutralLip: '#D8CEBE',
  disabledBg: '#E7E1D6',
  disabledLip: '#CFC7B8',
  disabledText: '#96A099',
  overlay: 'rgba(31, 42, 36, 0.45)',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  xl: 24,
  pill: 999,
} as const;

export const typography = {
  hero: {
    fontSize: 30,
    lineHeight: 36,
    fontWeight: '800' as const,
    letterSpacing: -0.4,
  },
  h1: {
    fontSize: 24,
    lineHeight: 30,
    fontWeight: '800' as const,
    letterSpacing: -0.3,
  },
  h2: {
    fontSize: 19,
    lineHeight: 25,
    fontWeight: '700' as const,
  },
  h3: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '700' as const,
  },
  body: {
    fontSize: 15,
    lineHeight: 22,
    fontWeight: '500' as const,
  },
  bodySmall: {
    fontSize: 13,
    lineHeight: 19,
    fontWeight: '500' as const,
  },
  caption: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '600' as const,
  },
  label: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700' as const,
    letterSpacing: 0.6,
    textTransform: 'uppercase' as const,
  },
  button: {
    fontSize: 16,
    lineHeight: 20,
    fontWeight: '800' as const,
    letterSpacing: 0.2,
  },
} as const;

export const layout = {
  maxContentWidth: 520,
  tabBarHeight: 72,
  tactileLipHeight: 4,
} as const;

export const shadows = {
  card: Platform.select({
    ios: {
      shadowColor: '#1F2A24',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
    android: {
      elevation: 2,
    },
    default: {
      shadowColor: '#1F2A24',
      shadowOffset: { width: 0, height: 3 },
      shadowOpacity: 0.06,
      shadowRadius: 8,
    },
  }),
  floating: Platform.select({
    ios: {
      shadowColor: '#1F2A24',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
    android: {
      elevation: 4,
    },
    default: {
      shadowColor: '#1F2A24',
      shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.1,
      shadowRadius: 14,
    },
  }),
} as const;

export function getSudsColor(suds: number): string {
  if (suds <= 33) return colors.sudsLow;
  if (suds <= 66) return colors.sudsMid;
  return colors.sudsHigh;
}

export function getSudsLabel(suds: number): string {
  if (suds <= 20) return 'Calm';
  if (suds <= 40) return 'Mildly nervous';
  if (suds <= 60) return 'Noticeable tension';
  if (suds <= 80) return 'High anxiety';
  return 'Peak challenge';
}
