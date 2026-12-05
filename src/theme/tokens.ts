export const habitColors = [
  '#1DB954',
  '#178AA8',
  '#168A76',
  '#2E8B57',
  '#78A832',
  '#B28A22',
  '#CC7433',
  '#C85B55',
  '#B6547F',
  '#7564A8'
] as const;

export interface ThemeColors {
  bg: string;
  surface: string;
  card: string;
  elevated: string;
  glassSurface: {
    surface: string;
    card: string;
    elevated: string;
  };
  primary: string;
  primaryDeep: string;
  primarySoft: string;
  ambient: string;
  ambientSecondary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  success: string;
  warning: string;
  error: string;
  border: string;
  borderStrong: string;
  overlay: string;
  onPrimary: string;
}

// Spotify-inspired green on charcoal surfaces.
export const darkColors: ThemeColors = {
  bg: '#121212',
  surface: 'rgba(255,255,255,0.045)',
  card: 'rgba(255,255,255,0.055)',
  elevated: 'rgba(255,255,255,0.08)',
  glassSurface: {
    surface: 'rgba(255,255,255,0.045)',
    card: 'rgba(255,255,255,0.055)',
    elevated: 'rgba(255,255,255,0.08)'
  },
  primary: '#1DB954',
  primaryDeep: '#15883E',
  primarySoft: 'rgba(29,185,84,0.16)',
  ambient: 'rgba(29,185,84,0.18)',
  ambientSecondary: 'rgba(23,138,168,0.14)',
  textPrimary: '#FFFFFF',
  textSecondary: '#B3B3B3',
  textMuted: '#A7A7A7',
  success: '#68D990',
  warning: '#F2C66D',
  error: '#FF897A',
  border: 'rgba(255,255,255,0.10)',
  borderStrong: 'rgba(255,255,255,0.24)',
  overlay: 'rgba(0,0,0,0.72)',
  onPrimary: '#0B0B0D'
};

// Soft neutral surfaces keep the Spotify green accent consistent in light mode.
export const lightColors: ThemeColors = {
  bg: '#DCE5DE',
  surface: 'rgba(255,255,255,0.08)',
  card: 'rgba(255,255,255,0.14)',
  elevated: 'rgba(255,255,255,0.10)',
  glassSurface: {
    surface: 'rgba(25,20,20,0.025)',
    card: 'rgba(25,20,20,0.035)',
    elevated: 'rgba(25,20,20,0.05)'
  },
  primary: '#1DB954',
  primaryDeep: '#15883E',
  primarySoft: 'rgba(29,185,84,0.11)',
  ambient: 'rgba(29,185,84,0.15)',
  ambientSecondary: 'rgba(23,138,168,0.12)',
  textPrimary: '#191414',
  textSecondary: '#535353',
  textMuted: '#6A6A6A',
  success: '#21844B',
  warning: '#A8610B',
  error: '#B53C3B',
  border: 'rgba(25,20,20,0.12)',
  borderStrong: 'rgba(255,255,255,0.52)',
  overlay: 'rgba(0,0,0,0.48)',
  onPrimary: '#0B0B0D'
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  xxxl: 36
} as const;

export const radius = {
  sm: 8,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999
} as const;

export const fonts = {
  regular: 'BricolageGrotesque_400Regular',
  medium: 'BricolageGrotesque_500Medium',
  semibold: 'BricolageGrotesque_600SemiBold',
  bold: 'BricolageGrotesque_700Bold',
  display: 'BricolageGrotesque_700Bold',
  displayMedium: 'BricolageGrotesque_500Medium'
} as const;

export type ThemeMode = 'dark' | 'light';

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
}
