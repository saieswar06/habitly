import { Pressable, StyleSheet, View } from 'react-native';
import type { Habit } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { frequencyLabel } from '../../utils/frequency';
import { readableForeground } from '../../utils/color';
import { AppText } from '../ui/AppText';
import { GlassSurface } from '../ui/GlassSurface';
import { Icon } from '../ui/Icon';

export interface HabitRowProps {
  habit: Habit;
  completed: boolean;
  streak?: number;
  subtitle?: string;
  onToggle?: () => void;
  onPress?: () => void;
  disabled?: boolean;
}

export function HabitRow({ habit, completed, streak, subtitle, onToggle, onPress, disabled = false }: HabitRowProps) {
  const { colors, mode } = useTheme();

  const detail = subtitle ?? (streak && streak > 0 ? `${streak} in a row · ${frequencyLabel(habit.frequency)}` : frequencyLabel(habit.frequency));

  return (
    <GlassSurface tone="card" intensity={mode === 'dark' ? 42 : 48} style={styles.glassRow}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={habit.name}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.row, { opacity: pressed && onPress ? 0.9 : 1 }]}
      >
        <View style={[styles.iconWrap, { backgroundColor: `${habit.color}22`, borderColor: `${habit.color}55` }]}>
          <Icon name={habit.icon} size={18} color={habit.color} />
        </View>

        <View style={styles.copy}>
          <AppText variant="bodyStrong" numberOfLines={1}>
            {habit.name}
          </AppText>
          <AppText variant="caption" tone="textMuted" numberOfLines={1}>
            {detail}
          </AppText>
        </View>

        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: completed, disabled }}
          accessibilityLabel={completed ? `Mark ${habit.name} incomplete` : `Mark ${habit.name} complete`}
          hitSlop={10}
          disabled={disabled || !onToggle}
          onPress={(event) => {
            event.stopPropagation();
            onToggle?.();
          }}
          style={({ pressed }) => [
            styles.check,
            {
              borderColor: completed ? habit.color : colors.borderStrong,
              backgroundColor: completed ? habit.color : 'transparent',
              opacity: pressed ? 0.65 : 1
            }
          ]}
        >
          {completed ? <Icon name="checkmark" size={15} color={readableForeground(habit.color)} /> : null}
        </Pressable>
      </Pressable>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  glassRow: {
    borderRadius: radius.md
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: StyleSheet.hairlineWidth
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  copy: { flex: 1, gap: 2 },
  check: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
