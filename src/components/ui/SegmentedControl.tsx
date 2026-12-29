import { Pressable, StyleSheet } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface SegmentedOption {
  value: string;
  label: string;
}

export interface SegmentedControlProps {
  options: SegmentedOption[];
  value: string;
  onChange: (value: string) => void;
}

export function SegmentedControl({ options, value, onChange }: SegmentedControlProps) {
  const { colors, mode } = useTheme();

  return (
    <NeumorphicSurface variant="recessed" radiusSize={radius.md} style={styles.wrapper}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (active) return;
              onChange(option.value);
            }}
            style={({ pressed }) => [
              styles.item,
              active && {
                backgroundColor: colors.floating,
                borderTopColor: colors.highlightEdge,
                borderLeftColor: colors.highlightEdge,
                borderBottomColor: colors.shadowEdge,
                borderRightColor: colors.shadowEdge,
                borderWidth: 1,
                shadowColor: colors.shadowDark,
                shadowOpacity: mode === 'dark' ? 0.35 : 0.1,
                shadowRadius: 6,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2
              },
              { opacity: pressed ? 0.85 : 1 }
            ]}
          >
            <AppText variant="label" tone={active ? 'primary' : 'textMuted'}>
              {option.label}
            </AppText>
          </Pressable>
        );
      })}
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: radius.md,
    gap: 4
  },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.sm,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: 'transparent'
  }
});
