import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import type { Coach } from '../../utils/motivation';
import { percent } from '../../utils/stats';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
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
  const ratio = expected === 0 ? 0 : completed / expected;
  const finished = expected > 0 && completed >= expected;

  const accents = {
    primary: { strong: colors.primary, soft: colors.primarySoft },
    success: { strong: colors.success, soft: withAlpha(colors.success, 0.16) },
    warning: { strong: colors.warning, soft: withAlpha(colors.warning, 0.16) }
  } as const;
  const accent = accents[coach.tone];

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        <View style={[styles.ringStage, { backgroundColor: colors.primarySoft }]}>
          <ProgressRing progress={ratio} size={116} strokeWidth={9} color={finished ? colors.success : colors.primary}>
            <View style={styles.center}>
              <AppText variant="display">{percent(ratio)}%</AppText>
              <AppText variant="caption" tone="textMuted">
                {completed}/{expected} done
              </AppText>
            </View>
          </ProgressRing>
        </View>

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
          <View style={styles.pips}>
            {pips.map((pip) => (
              <View key={pip.id} style={[styles.pip, { backgroundColor: pip.completed ? pip.color : colors.elevated }]} />
            ))}
          </View>
          <AppText variant="caption" tone="textMuted">
            {completed} of {expected} logged today
          </AppText>
        </View>
      ) : null}

      {finished && onViewTrends ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="See your month in trends"
          onPress={onViewTrends}
          style={({ pressed }) => [styles.action, { backgroundColor: accent.soft, opacity: pressed ? 0.85 : 1 }]}
        >
          <Icon name="trophy-outline" size={18} color={accent.strong} />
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
      ) : null}

      {!finished && nextName && onCompleteNext ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Mark ${nextName} complete`}
          onPress={onCompleteNext}
          style={({ pressed }) => [styles.action, { backgroundColor: colors.elevated, opacity: pressed ? 0.85 : 1 }]}
        >
          <Icon name="flash-outline" size={18} color={colors.primary} />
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
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  ringStage: {
    width: 140,
    height: 140,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  center: { alignItems: 'center' },
  copy: { flex: 1, gap: 6 },
  badge: { alignSelf: 'flex-start', paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: radius.pill },
  rail: { gap: spacing.xs },
  pips: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  pip: { flex: 1, minWidth: 4, height: 6, borderRadius: radius.pill },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md
  },
  actionCopy: { flex: 1, gap: 1 },
  actionButton: { width: 30, height: 30, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' }
});
