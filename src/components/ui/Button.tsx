import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: string;
  disabled?: boolean;
  compact?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  compact = false,
  fullWidth = false,
  style
}: ButtonProps) {
  const { colors } = useTheme();

  const background =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? 'transparent'
        : variant === 'secondary'
          ? colors.elevated
          : 'transparent';

  const borderColor =
    variant === 'primary'
      ? colors.primary
      : variant === 'danger'
        ? colors.error
        : variant === 'secondary'
          ? colors.border
          : 'transparent';

  const textColor = variant === 'primary' ? colors.onPrimary : variant === 'danger' ? colors.error : colors.textPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        compact ? styles.compact : styles.regular,
        fullWidth && styles.fullWidth,
        { backgroundColor: background, borderColor, opacity: pressed ? 0.86 : disabled ? 0.45 : 1 },
        style
      ]}
    >
      {icon ? <Icon name={icon} size={18} color={textColor} /> : null}
      <AppText variant="label" style={{ color: textColor }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1
  },
  regular: { paddingVertical: 14, paddingHorizontal: spacing.lg },
  compact: { paddingVertical: 9, paddingHorizontal: spacing.md },
  fullWidth: { alignSelf: 'stretch' }
});
