import type { ThemeStylePreference } from '../types';

// Habit accent swatches — 12 coordinated colors used as habit accents.
export const habitColors = [
  { label: 'Lavender', value: '#B69AF5' },
  { label: 'Rose', value: '#EF7899' },
  { label: 'Coral', value: '#F28B72' },
  { label: 'Amber', value: '#EAB85F' },
  { label: 'Sky Blue', value: '#65B9E8' },
  { label: 'Ocean', value: '#438FCB' },
  { label: 'Mint', value: '#69C7A5' },
  { label: 'Sage', value: '#91BD83' },
  { label: 'Violet', value: '#9274D4' },
  { label: 'Berry', value: '#C65D91' },
  { label: 'Teal', value: '#43B8B2' },
  { label: 'Slate', value: '#8998B2' }
] as const;

export const HABIT_COLOR_VALUES = habitColors.map((entry) => entry.value);

export interface ThemeColors {
  bg: string;
  surface: string;
  card: string;
  elevated: string;
  recessed: string;
  floating: string;
  sage: string;
  mint: string;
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
  highlightEdge: string;
  shadowEdge: string;
  shadowLight: string;
  shadowDark: string;
  overlay: string;
  onPrimary: string;
}

export type ThemeStylePalette = ThemeColors;

interface PaletteSpec {
  deep: string;
  primary: string;
  secondary: string;
  surface: string;
  background: string;
  darkBackground: string;
  darkSurface: string;
  darkPrimary: string;
  darkText: string;
}

const PALETTE_SPECS: Record<ThemeStylePreference, PaletteSpec> = {
  'cherry-cola': {
    deep: '#5B1728',
    primary: '#8E263D',
    secondary: '#C94F68',
    surface: '#F8E9EC',
    background: '#FFF7F8',
    darkBackground: '#1D1015',
    darkSurface: '#321923',
    darkPrimary: '#E87991',
    darkText: '#F9E9ED'
  },
  'glacier-blue': {
    deep: '#174A68',
    primary: '#287FA5',
    secondary: '#73B9D5',
    surface: '#E8F5FA',
    background: '#F6FCFF',
    darkBackground: '#0C1921',
    darkSurface: '#172B38',
    darkPrimary: '#72C4E5',
    darkText: '#E5F4FA'
  },
  pistachio: {
    deep: '#365C3C',
    primary: '#668F5A',
    secondary: '#A5C58C',
    surface: '#EDF5E8',
    background: '#F8FCF4',
    darkBackground: '#111B13',
    darkSurface: '#1F3022',
    darkPrimary: '#A5CE91',
    darkText: '#EAF4E5'
  },
  lavender: {
    deep: '#514078',
    primary: '#7963A8',
    secondary: '#B09BD8',
    surface: '#F0ECF8',
    background: '#FAF8FF',
    darkBackground: '#171321',
    darkSurface: '#292238',
    darkPrimary: '#BBA7E8',
    darkText: '#F0EAFB'
  }
};

const hexToRgb = (hex: string): { r: number; g: number; b: number } => ({
  r: Number.parseInt(hex.slice(1, 3), 16),
  g: Number.parseInt(hex.slice(3, 5), 16),
  b: Number.parseInt(hex.slice(5, 7), 16)
});

export const rgba = (hex: string, alpha: number): string => {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
};

export const mix = (hex: string, target: string, ratio: number): string => {
  const a = hexToRgb(hex);
  const b = hexToRgb(target);
  const channel = (x: number, y: number): string =>
    Math.round(x + (y - x) * ratio)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(a.r, b.r)}${channel(a.g, b.g)}${channel(a.b, b.b)}`;
};

const SUCCESS_LIGHT = '#3E7A55';
const SUCCESS_DARK = '#7BC49B';
const WARNING_LIGHT = '#A66F24';
const WARNING_DARK = '#E2B463';
const ERROR_LIGHT = '#B34844';
const ERROR_DARK = '#E3847E';

function buildLight(spec: PaletteSpec): ThemeColors {
  const { deep, primary, secondary, surface, background } = spec;
  return {
    bg: background,
    surface,
    card: surface,
    elevated: background,
    recessed: mix(surface, primary, 0.18),
    floating: background,
    sage: mix(secondary, background, 0.35),
    mint: mix(secondary, background, 0.7),
    glassSurface: {
      surface: rgba(surface, 0.78),
      card: rgba(surface, 0.86),
      elevated: rgba(background, 0.8)
    },
    primary,
    primaryDeep: deep,
    primarySoft: rgba(primary, 0.12),
    ambient: rgba(secondary, 0.28),
    ambientSecondary: rgba(secondary, 0.42),
    textPrimary: mix(spec.darkText === background ? '#302448' : deep, '#000000', 0.25),
    textSecondary: mix(deep, '#6B6B6B', 0.45),
    textMuted: mix(deep, '#8A8A8A', 0.62),
    success: SUCCESS_LIGHT,
    warning: WARNING_LIGHT,
    error: ERROR_LIGHT,
    border: rgba(deep, 0.08),
    highlightEdge: 'rgba(255, 255, 255, 0.82)',
    shadowEdge: rgba(deep, 0.09),
    shadowLight: 'rgba(255, 255, 255, 0.88)',
    shadowDark: rgba(deep, 0.12),
    overlay: rgba(deep, 0.44),
    onPrimary: background
  };
}

function buildDark(spec: PaletteSpec): ThemeColors {
  const { primary, darkBackground, darkSurface, darkPrimary, darkText } = spec;
  return {
    bg: darkBackground,
    surface: darkSurface,
    card: darkSurface,
    elevated: mix(darkSurface, darkText, 0.08),
    recessed: mix(darkBackground, '#000000', 0.3),
    floating: mix(darkSurface, darkText, 0.04),
    sage: mix(darkPrimary, darkBackground, 0.45),
    mint: mix(darkPrimary, darkBackground, 0.78),
    glassSurface: {
      surface: rgba(darkSurface, 0.82),
      card: rgba(darkSurface, 0.88),
      elevated: rgba(mix(darkSurface, darkText, 0.08), 0.82)
    },
    primary: darkPrimary,
    primaryDeep: primary,
    primarySoft: rgba(darkPrimary, 0.16),
    ambient: rgba(primary, 0.34),
    ambientSecondary: rgba(darkPrimary, 0.13),
    textPrimary: darkText,
    textSecondary: mix(darkText, darkBackground, 0.22),
    textMuted: mix(darkText, darkBackground, 0.38),
    success: SUCCESS_DARK,
    warning: WARNING_DARK,
    error: ERROR_DARK,
    border: rgba(darkText, 0.1),
    highlightEdge: rgba(darkText, 0.13),
    shadowEdge: 'rgba(0, 0, 0, 0.52)',
    shadowLight: rgba(darkPrimary, 0.08),
    shadowDark: 'rgba(0, 0, 0, 0.62)',
    overlay: 'rgba(0, 0, 0, 0.72)',
    onPrimary: darkBackground
  };
}

export const themePalettes: Record<
  ThemeStylePreference,
  { light: ThemeColors; dark: ThemeColors }
> = {
  'cherry-cola': { light: buildLight(PALETTE_SPECS['cherry-cola']), dark: buildDark(PALETTE_SPECS['cherry-cola']) },
  'glacier-blue': { light: buildLight(PALETTE_SPECS['glacier-blue']), dark: buildDark(PALETTE_SPECS['glacier-blue']) },
  pistachio: { light: buildLight(PALETTE_SPECS.pistachio), dark: buildDark(PALETTE_SPECS.pistachio) },
  lavender: { light: buildLight(PALETTE_SPECS.lavender), dark: buildDark(PALETTE_SPECS.lavender) }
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
  sm: 10,
  md: 16,
  lg: 22,
  xl: 28,
  pill: 999
} as const;

export const fonts = {
  regular: 'PlusJakartaSans_400Regular',
  medium: 'PlusJakartaSans_500Medium',
  semibold: 'PlusJakartaSans_600SemiBold',
  bold: 'PlusJakartaSans_700Bold',
  display: 'PlusJakartaSans_700Bold',
  displayMedium: 'PlusJakartaSans_500Medium'
} as const;

export type ThemeMode = 'dark' | 'light';

export interface Theme {
  mode: ThemeMode;
  colors: ThemeColors;
}
