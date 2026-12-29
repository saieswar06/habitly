import { createElement, type ReactElement } from 'react';
import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { mix, rgba, type ThemeColors } from '../../theme/tokens';
import { useTheme } from '../../theme/ThemeProvider';
import {
  CalendarLayer,
  DetailLayer,
  FormLayer,
  RingingLayer,
  SettingsLayer,
  TodayLayer,
  TrendsLayer,
  type LayerProps
} from './backdrop/layers';
import type { BackdropKind } from './backdrop/types';

export type { BackdropKind };

const LAYERS: Partial<Record<BackdropKind, (props: LayerProps) => ReactElement>> = {
  today: TodayLayer,
  calendar: CalendarLayer,
  trends: TrendsLayer,
  settings: SettingsLayer,
  detail: DetailLayer,
  form: FormLayer,
  ringing: RingingLayer
};

interface AppBackdropProps {
  kind?: BackdropKind;
}

// Habitly backdrop system: a soft gradient base plus an optional decorative
// layer that visualizes habit formation, consistency and progress. All
// elements render behind content and adapt to the active theme.
export function AppBackdrop({ kind = 'plain' }: AppBackdropProps) {
  const { colors, mode } = useTheme();
  const dark = mode === 'dark';
  const LayerComponent = LAYERS[kind];
  const baseColors = ringBaseColors(colors, kind === 'ringing');

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { backgroundColor: baseColors.bg }]}>
      <LinearGradient
        colors={baseColors.gradient}
        locations={[0, 0.45, 1]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      {LayerComponent ? (
        <Svg
          width="100%"
          height="100%"
          viewBox="0 0 400 800"
          preserveAspectRatio="xMidYMid slice"
          style={StyleSheet.absoluteFill}
        >
          {createElement(LayerComponent, { colors, dark })}
        </Svg>
      ) : null}
    </View>
  );
}

// Ringing uses a theme-tinted near-black base so immersion stays on-palette.
function ringBaseColors(colors: ThemeColors, ringing: boolean) {
  if (!ringing) {
    return {
      bg: colors.bg,
      gradient: [colors.ambientSecondary, 'transparent', colors.ambient] as [string, string, string]
    };
  }
  const bg = mix(colors.primaryDeep, '#000000', 0.82);
  return {
    bg,
    gradient: [
      rgba(mix(colors.primaryDeep, '#000000', 0.7), 0.9),
      bg,
      rgba(colors.primaryDeep, 0.35)
    ] as [string, string, string]
  };
}
