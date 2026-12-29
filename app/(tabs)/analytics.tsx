import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { BarChart } from '../../src/components/analytics/BarChart';
import { Heatmap } from '../../src/components/analytics/Heatmap';
import { StatTile } from '../../src/components/analytics/StatTile';
import { AppText } from '../../src/components/ui/AppText';
import { Card } from '../../src/components/ui/Card';
import { EmptyState } from '../../src/components/ui/EmptyState';
import { ProgressBar } from '../../src/components/ui/ProgressBar';
import { Screen } from '../../src/components/ui/Screen';
import { SectionHeader } from '../../src/components/ui/SectionHeader';
import { SegmentedControl } from '../../src/components/ui/SegmentedControl';
import { useCompletionIndex } from '../../src/hooks/useCompletionIndex';
import { useActiveHabits } from '../../src/hooks/useHabits';
import { useTodayKey } from '../../src/hooks/useTodayKey';
import { usePrefsStore } from '../../src/store/usePrefsStore';
import { spacing } from '../../src/theme/tokens';
import { categoryLabel } from '../../src/utils/categories';
import { lastNDays } from '../../src/utils/date';
import { categoryBreakdown, dailyStats, habitSummaries, overallStats, percent } from '../../src/utils/stats';

const RANGES = [
  { value: '7', label: '7 days' },
  { value: '30', label: '30 days' },
  { value: '90', label: '90 days' }
];

export default function AnalyticsScreen() {
  const today = useTodayKey();
  const habits = useActiveHabits();
  const { byDate, byHabit } = useCompletionIndex();
  const weekStartsOn = usePrefsStore((state) => state.prefs.weekStartsOn);
  const [range, setRange] = useState('30');

  const days = Number(range);
  const keys = useMemo(() => lastNDays(days, today), [days, today]);
  const series = useMemo(() => dailyStats(habits, byDate, keys), [habits, byDate, keys]);
  const overall = useMemo(() => overallStats(habits, byDate, keys), [habits, byDate, keys]);
  const summaries = useMemo(
    () => habitSummaries(habits, byHabit, keys[0], today, today),
    [habits, byHabit, keys, today]
  );
  const categories = useMemo(() => categoryBreakdown(habits, byDate, keys), [habits, byDate, keys]);
  const totalCompletions = Math.max(1, categories.reduce((total, item) => total + item.completions, 0));

  const bestStreak = summaries.reduce((best, summary) => Math.max(best, summary.currentStreak), 0);
  const longest = summaries.reduce((best, summary) => Math.max(best, summary.longestStreak), 0);

  return (
    <Screen backdrop="trends">
      <View style={styles.header}>
        <AppText variant="display">Trends</AppText>
        <AppText variant="caption" tone="textMuted">
          Everything below comes from the days you have logged.
        </AppText>
      </View>

      <SegmentedControl options={RANGES} value={range} onChange={setRange} />

      {habits.length === 0 ? (
        <Card>
          <EmptyState
            icon="stats-chart"
            title="No data yet"
            description="Track a habit for a few days and the charts will fill in automatically."
          />
        </Card>
      ) : (
        <>
          <View style={styles.tiles}>
            <StatTile
              label="Completion rate"
              value={`${percent(overall.rate)}%`}
              tone="primary"
              hint={`${overall.completions} of ${Math.round(overall.expected)}`}
            />
            <StatTile
              label="Perfect days"
              value={`${overall.perfectDays}`}
              tone="success"
              hint={`${overall.activeDays} active days`}
            />
            <StatTile label="Current streak" value={`${bestStreak}`} tone="warning" hint={`best ${longest}`} />
          </View>

          <Card style={styles.card}>
            <SectionHeader title="Daily completion" meta={`last ${days} days`} />
            <BarChart data={series} />
            <View style={styles.chartFooter}>
              <AppText variant="caption" tone="textMuted">
                {series[0] ? series[0].dateKey.slice(5) : ''}
              </AppText>
              <AppText variant="caption" tone="textMuted">
                today
              </AppText>
            </View>
          </Card>

          <Card style={styles.card}>
            <SectionHeader title="Consistency map" meta={`${days} days`} />
            <Heatmap data={series} columns={7} color="#FF6B1A" />
          </Card>

          <View style={styles.section}>
            <SectionHeader title="By habit" />
            <View style={styles.list}>
              {summaries.map((summary) => (
                <Card key={summary.habit.id} style={styles.habitCard}>
                  <View style={styles.habitHeader}>
                    <View style={styles.habitTitleGroup}>
                      <View style={[styles.habitDot, { backgroundColor: summary.habit.color }]} />
                      <AppText variant="bodyStrong" numberOfLines={1} style={styles.habitName}>
                        {summary.habit.name}
                      </AppText>
                    </View>
                    <AppText variant="label" tone="primary">
                      {percent(summary.rate)}%
                    </AppText>
                  </View>
                  <ProgressBar progress={summary.rate} color={summary.habit.color} />
                  <AppText variant="caption" tone="textMuted">
                    {summary.completions} of {Math.round(summary.expected)} expected · streak {summary.currentStreak}{' '}
                    (best {summary.longestStreak})
                  </AppText>
                </Card>
              ))}
            </View>
          </View>

          {categories.length > 0 ? (
            <Card style={styles.card}>
              <SectionHeader title="By category" meta={`${weekStartsOn === 1 ? 'Mon' : 'Sun'} week start`} />
              <View style={styles.categoryList}>
                {categories.map((item) => {
                  const share = item.completions / totalCompletions;
                  return (
                    <View key={item.category} style={styles.categoryItem}>
                      <View style={styles.categoryRow}>
                        <AppText variant="body" style={styles.habitName}>
                          {categoryLabel(item.category)}
                        </AppText>
                        <AppText variant="label" tone="textSecondary">
                          {percent(share)}%
                        </AppText>
                      </View>
                      <ProgressBar progress={share} height={5} />
                    </View>
                  );
                })}
              </View>
            </Card>
          ) : null}
        </>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { gap: 4 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { gap: spacing.md },
  chartFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  section: { gap: spacing.md },
  list: { gap: spacing.sm + 2 },
  habitCard: { gap: spacing.sm, padding: spacing.lg },
  habitHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  habitTitleGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  habitDot: { width: 8, height: 8, borderRadius: 4 },
  habitName: { flex: 1 },
  categoryList: { gap: spacing.md },
  categoryItem: { gap: 6 },
  categoryRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }
});
