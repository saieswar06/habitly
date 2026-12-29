import { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import type { Habit } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { readableForeground, withAlpha } from '../../utils/color';
import { frequencyLabel } from '../../utils/frequency';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';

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
  const isDark = mode === 'dark';
  const reducedMotion = useReducedMotion();
  const [checkScale] = useState(() => new Animated.Value(1));
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }
    if (reducedMotion) return;
    checkScale.setValue(0.84);
    Animated.spring(checkScale, {
      toValue: 1,
      useNativeDriver: true,
      speed: 24,
      bounciness: 9
    }).start();
  }, [completed, checkScale, reducedMotion]);

  const detail = subtitle ?? frequencyLabel(habit.frequency);

  return (
    <NeumorphicSurface variant="raised" radiusSize={radius.lg} style={styles.surface}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={habit.name}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => [styles.row, { opacity: pressed && onPress ? 0.88 : 1 }]}
      >
        <View style={[styles.accentBar, { backgroundColor: completed ? habit.color : withAlpha(habit.color, 0.55) }]} />

        <View
          style={[
            styles.iconWrap,
            {
              backgroundColor: withAlpha(habit.color, 0.14),
              borderColor: withAlpha(habit.color, 0.28)
            }
          ]}
        >
          <Icon name={habit.icon} size={18} color={habit.color} />
        </View>

        <View style={styles.copy}>
          <AppText
            variant="bodyStrong"
            numberOfLines={1}
            style={completed ? { color: colors.textSecondary } : undefined}
          >
            {habit.name}
          </AppText>
          <View style={styles.metaRow}>
            {streak && streak > 0 ? (
              <View style={[styles.streakPill, { backgroundColor: withAlpha('#FF6B1A', isDark ? 0.2 : 0.13) }]}>
                <Icon name="flame" size={12} color="#FF6B1A" />
                <AppText
                  variant="caption"
                  style={[styles.streakText, { color: isDark ? '#FF8F4C' : '#D94F0A' }]}
                >
                  {streak}
                </AppText>
              </View>
            ) : null}
            <AppText variant="caption" tone="textMuted" numberOfLines={1} style={styles.detail}>
              {detail}
            </AppText>
          </View>
        </View>

        <Animated.View style={{ transform: [{ scale: checkScale }] }}>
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
              completed
                ? {
                    backgroundColor: habit.color,
                    borderTopColor: habit.color,
                    borderLeftColor: habit.color,
                    borderBottomColor: habit.color,
                    borderRightColor: habit.color,
                    shadowColor: habit.color,
                    shadowOpacity: 0.25,
                    shadowRadius: 6,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 2
                  }
                : {
                    backgroundColor: colors.recessed,
                    borderTopColor: colors.shadowEdge,
                    borderLeftColor: colors.shadowEdge,
                    borderBottomColor: colors.highlightEdge,
                    borderRightColor: colors.highlightEdge
                  },
              { opacity: pressed ? 0.72 : disabled ? 0.45 : 1 }
            ]}
          >
            {completed ? <Icon name="checkmark" size={16} color={readableForeground(habit.color)} /> : null}
          </Pressable>
        </Animated.View>
      </Pressable>
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  surface: {
    borderRadius: radius.lg
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingRight: spacing.md,
    paddingLeft: spacing.sm
  },
  accentBar: {
    width: 4,
    height: 30,
    borderRadius: radius.pill
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  },
  copy: { flex: 1, gap: 3 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  streakPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: radius.pill
  },
  streakText: { fontSize: 11, fontVariant: ['tabular-nums'] },
  detail: { flex: 1 },
  check: {
    width: 30,
    height: 30,
    borderRadius: radius.pill,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
