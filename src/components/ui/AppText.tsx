import { StyleSheet, Text, type TextProps, type TextStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, type ThemeColors } from '../../theme/tokens';

export type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'bodyStrong' | 'label' | 'caption' | 'number';

export type TextTone = Extract<
  keyof ThemeColors,
  'textPrimary' | 'textSecondary' | 'textMuted' | 'primary' | 'success' | 'error' | 'warning'
>;

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  tone?: TextTone;
}

const styles = StyleSheet.create<Record<TextVariant, TextStyle>>({
  display: { fontFamily: fonts.display, fontSize: 30, lineHeight: 36, letterSpacing: -0.5 },
  title: { fontFamily: fonts.display, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 },
  heading: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, letterSpacing: -0.1 },
  body: { fontFamily: fonts.regular, fontSize: 15, lineHeight: 22 },
  bodyStrong: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  caption: { fontFamily: fonts.medium, fontSize: 12, lineHeight: 16 },
  number: { fontFamily: fonts.display, fontSize: 22, lineHeight: 26, fontVariant: ['tabular-nums'] }
});

export function AppText({ variant = 'body', tone = 'textPrimary', style, ...rest }: AppTextProps) {
  const { colors } = useTheme();
  return <Text {...rest} style={[styles[variant], { color: colors[tone] }, style]} />;
}
