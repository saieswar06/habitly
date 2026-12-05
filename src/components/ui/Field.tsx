import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';

export interface FieldProps extends TextInputProps {
  label?: string;
  hint?: string;
}

export function Field({ label, hint, style, ...rest }: FieldProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="label" tone="textSecondary">
          {label}
        </AppText>
      ) : null}
      <GlassSurface tone="elevated" style={styles.inputShell}>
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          style={[styles.input, { color: colors.textPrimary }, style]}
        />
      </GlassSurface>
      {hint ? (
        <AppText variant="caption" tone="textMuted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  inputShell: { borderRadius: radius.md },
  input: {
    fontFamily: fonts.regular,
    fontSize: 15,
    paddingVertical: 12,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 0,
    minHeight: 46
  }
});
