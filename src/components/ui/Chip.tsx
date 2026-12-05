import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { readableForeground } from '../../utils/color';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface ChipProps {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  color?: string;
  icon?: string;
}

export function Chip({ label, selected = false, onPress, color, icon }: ChipProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;
  const selectedText = color ? readableForeground(accent) : colors.onPrimary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={
        onPress
          ? () => {
              onPress();
            }
          : undefined
      }
      disabled={!onPress}
      style={({ pressed }) => [
        styles.chip,
        {
          backgroundColor: selected ? accent : colors.elevated,
          borderColor: selected ? accent : colors.border,
          opacity: pressed ? 0.85 : 1
        }
      ]}
    >
      {icon ? <Icon name={icon} size={14} color={selected ? selectedText : colors.textSecondary} /> : null}
      <AppText variant="label" style={{ color: selected ? selectedText : colors.textSecondary }}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1
  }
});
