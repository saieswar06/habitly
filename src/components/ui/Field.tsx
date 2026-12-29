import { useState } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface FieldProps extends TextInputProps {
  label?: string;
  hint?: string;
}

export function Field({ label, hint, style, onFocus, onBlur, ...rest }: FieldProps) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      {label ? (
        <AppText variant="label" tone="textSecondary">
          {label}
        </AppText>
      ) : null}
      <NeumorphicSurface
        variant="recessed"
        radiusSize={radius.md}
        selected={focused}
        accentColor={colors.primary}
        style={styles.inputShell}
      >
        <TextInput
          {...rest}
          placeholderTextColor={colors.textMuted}
          selectionColor={colors.primary}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          style={[styles.input, { color: colors.textPrimary }, style]}
        />
      </NeumorphicSurface>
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
