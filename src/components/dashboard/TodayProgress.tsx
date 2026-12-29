import { useState } from 'react';
import { Animated, Pressable, StyleSheet, View } from 'react-native';
import { useReducedMotion } from '../../hooks/useReducedMotion';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import type { Coach } from '../../utils/motivation';
import { percent } from '../../utils/stats';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';
import { ProgressRing } from '../ui/ProgressRing';

export interface TodayPip {
  id: string;
  color: string;
  completed: boolean;
}

export interface TodayProgressProps {
  completed: number;
  expected: number;
  coach: Coach;
  pips?: TodayPip[];
  nextName?: string | null;
  onCompleteNext?: () => void;
  onViewTrends?: () => void;
}

export function TodayProgress({
  completed,
  expected,
  coach,
  pips = [],
  nextName = null,
  onCompleteNext,
  onViewTrends
}: TodayProgressProps) {
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const [actionScale] = useState(() => new Animated.Value(1));
  const ratio = expected === 0 ? 0 : completed / expected;
  const finished = expected > 0 && completed >= expected;

  const animateAction = (value: number): void => {
    if (reducedMotion) return;
    Animated.spring(actionScale, {
      toValue: value,
      useNativeDriver: true,
      speed: 28,
      bounciness: 4
    }).start();
  };

  const accents = {
    primary: { strong: colors.primary, soft: colors.mint },
    success: { strong: colors.success, soft: withAlpha(colors.success, 0.16) },
    warning: { strong: colors.warning, soft: withAlpha(colors.warning, 0.16) }
  } as const;
  const accent = accents[coach.tone];

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <NeumorphicSurface
          variant="recessed"
          radiusSize={radius.pill}
          style={[styles.ringStage, { backgroundColor: finished ? accent.soft : colors.recessed }]}
        >
          <ProgressRing
            progress={ratio}
            size={114}
            strokeWidth={10}
            color={finished ? colors.success : colors.primary}
            trackColor={withAlpha(colors.sage, 0.28)}
          >
            <NeumorphicSurface variant="raised" radiusSize={radius.pill} style={styles.ringInner}>
              <AppText variant="number" style={styles.percentText}>
                {percent(ratio)}%
              </AppText>
              <AppText variant="caption" tone="textMuted">
                {completed}/{expected}
              </AppText>
            </NeumorphicSurface>
          </ProgressRing>
        </NeumorphicSurface>

        <View style={styles.copy}>
          <View style={[styles.badge, { backgroundColor: accent.soft }]}>
            <AppText variant="caption" tone={coach.tone}>
              {coach.badge}
            </AppText>
          </View>
          <AppText variant="title" numberOfLines={2}>
            {coach.headline}
          </AppText>
          <AppText variant="body" tone="textSecondary">
            {coach.body}
          </AppText>
        </View>
      </View>

      {pips.length > 0 ? (
        <View style={styles.rail}>
          <NeumorphicSurface variant="recessed" radiusSize={radius.pill} style={styles.pipsTrack}>
            <View style={styles.pips}>
              {pips.map((pip) => (
                <View
                  key={pip.id}
                  style={[
                    styles.pip,
                    {
                      backgroundColor: pip.completed ? pip.color : withAlpha(colors.sage, 0.25)
                    }
                  ]}
                />
              ))}
            </View>
          </NeumorphicSurface>
          <AppText variant="caption" tone="textMuted">
            {completed} of {expected} logged today
          </AppText>
        </View>
      ) : null}

      {finished && onViewTrends ? (
        <Animated.View style={{ transform: [{ scale: actionScale }] }}>
          <NeumorphicSurface
            variant="raised"
            radiusSize={radius.md}
            style={{ backgroundColor: colors.mint }}
          >
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See your month in trends"
              onPress={onViewTrends}
              onPressIn={() => animateAction(0.98)}
              onPressOut={() => animateAction(1)}
              style={({ pressed }) => [styles.action, { opacity: pressed ? 0.85 : 1 }]}
            >
              <View style={[styles.actionLeadIcon, { backgroundColor: withAlpha(accent.strong, 0.14) }]}>
                <Icon name="trophy-outline" size={18} color={accent.strong} />
              </View>
              <View style={styles.actionCopy}>
                <AppText variant="bodyStrong" tone="success">
                  Clean sheet
                </AppText>
                <AppText variant="caption" tone="textSecondary" numberOfLines={1}>
                  See the month you are building
                </AppText>
              </View>
              <Icon name="chevron-forward" size={16} color={colors.textMuted} />
            </Pressable>
          </NeumorphicSurface>
        </Animated.View>
      ) : null}

      {!finished && nextName && onCompleteNext ? (
        <Animated.View style={{ transform: [{ scale: actionScale }] }}>
          <NeumorphicSurface variant="recessed" radiusSize={radius.md}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Mark ${nextName} complete`}
              onPress={onCompleteNext}
              onPressIn={() => animateAction(0.98)}
              onPressOut={() => animateAction(1)}
              style={({ pressed }) => [styles.action, { opacity: pressed ? 0.86 : 1 }]}
            >
              <View style={[styles.actionLeadIcon, { backgroundColor: colors.primarySoft }]}>
                <Icon name="flash-outline" size={17} color={colors.primary} />
              </View>
              <View style={styles.actionCopy}>
                <AppText variant="caption" tone="textMuted">
                  Next up
                </AppText>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {nextName}
                </AppText>
              </View>
              <View style={[styles.actionButton, { backgroundColor: colors.primary }]}>
                <Icon name="checkmark" size={16} color={colors.onPrimary} />
              </View>
            </Pressable>
          </NeumorphicSurface>
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringStage: {
    width: 132,
    height: 132,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  ringInner: {
    width: 80,
    height: 80,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  percentText: { fontSize: 22, lineHeight: 26 },
  copy: { flex: 1, gap: 6 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.pill },
  rail: { gap: spacing.xs },
  pipsTrack: { padding: 4, borderRadius: radius.pill },
  pips: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pip: { flex: 1, minWidth: 4, height: 6, borderRadius: radius.pill },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md
  },
  actionLeadIcon: {
    width: 34,
    height: 34,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center'
  },
  actionCopy: { flex: 1, gap: 1 },
  actionButton: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' }
});
