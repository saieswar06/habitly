import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Heatmap } from '../../../src/components/analytics/Heatmap';
import { StatTile } from '../../../src/components/analytics/StatTile';
import { SettingsRow } from '../../../src/components/settings/SettingsRow';
import { AppText } from '../../../src/components/ui/AppText';
import { Button } from '../../../src/components/ui/Button';
import { Card } from '../../../src/components/ui/Card';
import { ConfirmDialog } from '../../../src/components/ui/ConfirmDialog';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { Icon } from '../../../src/components/ui/Icon';
import { IconButton } from '../../../src/components/ui/IconButton';
import { ProgressBar } from '../../../src/components/ui/ProgressBar';
import { Screen } from '../../../src/components/ui/Screen';
import { useCompletionIndex } from '../../../src/hooks/useCompletionIndex';
import { useHabit } from '../../../src/hooks/useHabits';
import { useTodayKey } from '../../../src/hooks/useTodayKey';
import { useHabitStore } from '../../../src/store/useHabitStore';
import { usePrefsStore } from '../../../src/store/usePrefsStore';
import { useTheme } from '../../../src/theme/ThemeProvider';
import { spacing } from '../../../src/theme/tokens';
import { alarmSummary, nextAlarmLabel } from '../../../src/utils/alarm';
import { alarmSoundLabel } from '../../../src/utils/alarmSounds';
import { categoryLabel } from '../../../src/utils/categories';
import { addDays, lastNDays } from '../../../src/utils/date';
import { frequencyLabel, isScheduledOn } from '../../../src/utils/frequency';
import { percent, summarizeHabit } from '../../../src/utils/stats';
import { currentStreak, longestStreak } from '../../../src/utils/streaks';

export default function HabitDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const today = useTodayKey();
  const habit = useHabit(id);
  const { byHabit } = useCompletionIndex();
  const { colors } = useTheme();
  const weekStartsOn = usePrefsStore((state) => state.prefs.weekStartsOn);
  const toggleCompletion = useHabitStore((state) => state.toggleCompletion);
  const archiveHabit = useHabitStore((state) => state.archiveHabit);
  const restoreHabit = useHabitStore((state) => state.restoreHabit);
  const deleteHabit = useHabitStore((state) => state.deleteHabit);
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (!habit) {
    return (
      <Screen bottomInset={24}>
        <IconButton
          icon="chevron-back"
          label="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <Card>
          <EmptyState
            icon="help-circle"
            title="Habit not found"
            description="It may have been deleted from this device."
            actionLabel="Back to today"
            onAction={() => router.replace('/')}
          />
        </Card>
      </Screen>
    );
  }

  const dates = byHabit.get(habit.id) ?? new Set<string>();
  const doneToday = dates.has(today);
  const scheduledToday = isScheduledOn(habit, today);
  const summary = summarizeHabit(habit, dates, addDays(today, -29), today, today);
  const streak = currentStreak(habit, dates, today, weekStartsOn);
  const best = longestStreak(habit, dates, today, weekStartsOn);
  const history = lastNDays(70, today).map((dateKey) => ({ dateKey, ratio: dates.has(dateKey) ? 1 : 0 }));

  return (
    <Screen bottomInset={24}>
      <View style={styles.headerRow}>
        <IconButton
          icon="chevron-back"
          label="Back"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
        <AppText variant="heading" numberOfLines={1} style={styles.headerTitle}>
          Habit
        </AppText>
        <IconButton icon="create-outline" label="Edit habit" onPress={() => router.push(`/habit/${habit.id}/edit`)} />
      </View>

      <Card style={styles.hero}>
        <View style={styles.heroTop}>
          <View style={[styles.iconWrap, { backgroundColor: `${habit.color}22`, borderColor: `${habit.color}55` }]}>
            <Icon name={habit.icon} size={24} color={habit.color} />
          </View>
          <View style={styles.heroCopy}>
            <AppText variant="title" numberOfLines={2}>
              {habit.name}
            </AppText>
            <AppText variant="caption" tone="textSecondary">
              {categoryLabel(habit.category)} · {frequencyLabel(habit.frequency)}
            </AppText>
          </View>
        </View>
        {habit.notes ? (
          <AppText variant="body" tone="textSecondary">
            {habit.notes}
          </AppText>
        ) : null}
        {habit.archivedAt ? (
          <AppText variant="caption" tone="warning">
            Archived · no longer counted in dashboards
          </AppText>
        ) : null}
        <Button
          label={doneToday ? 'Mark as not done' : 'Mark done today'}
          variant={doneToday ? 'secondary' : 'primary'}
          icon={doneToday ? 'close-circle-outline' : 'checkmark-circle'}
          onPress={() => {
            toggleCompletion(habit.id, today);
          }}
          disabled={!scheduledToday}
          fullWidth
        />
        {!scheduledToday ? (
          <AppText variant="caption" tone="textMuted">
            Not scheduled today, so it cannot be logged for this date.
          </AppText>
        ) : null}
      </Card>

      <View style={styles.tiles}>
        <StatTile label="Current streak" value={`${streak}`} tone="primary" hint={habit.frequency.type === 'timesPerWeek' ? 'weeks' : 'days'} />
        <StatTile label="Best streak" value={`${best}`} tone="warning" hint="all time" />
        <StatTile label="30-day rate" value={`${percent(summary.rate)}%`} tone="success" hint={`${summary.completions}/${Math.round(summary.expected)}`} />
      </View>

      <Card style={styles.card}>
        <View style={styles.cardHeader}>
          <AppText variant="heading">Last 10 weeks</AppText>
          <AppText variant="caption" tone="textMuted">
            {dates.size} total
          </AppText>
        </View>
        <Heatmap data={history} columns={7} color={habit.color} />
        <View style={styles.rateRow}>
          <AppText variant="caption" tone="textSecondary">
            Consistency this month
          </AppText>
          <AppText variant="label" tone="textSecondary">
            {percent(summary.rate)}%
          </AppText>
        </View>
        <ProgressBar progress={summary.rate} color={habit.color} />
      </Card>

      <Card style={styles.card}>
        {habit.alarm ? (
          <>
            <SettingsRow
              icon="alarm-outline"
              label={`Alarm · ${alarmSummary(habit.alarm)}`}
              description={`${alarmSoundLabel(habit.alarm.sound)} tone · Next: ${nextAlarmLabel(habit.alarm)}`}
              onPress={() => router.push(`/habit/${habit.id}/edit`)}
            />
            <View style={[styles.divider, { backgroundColor: colors.border }]} />
          </>
        ) : null}
        <SettingsRow
          icon="create-outline"
          label="Edit habit"
          description="Name, schedule and look"
          onPress={() => router.push(`/habit/${habit.id}/edit`)}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SettingsRow
          icon={habit.archivedAt ? 'refresh-outline' : 'archive-outline'}
          label={habit.archivedAt ? 'Restore habit' : 'Archive habit'}
          description={habit.archivedAt ? 'Bring it back to your dashboard' : 'Hide it without losing the history'}
          onPress={() => {
            if (habit.archivedAt) restoreHabit(habit.id);
            else archiveHabit(habit.id);
          }}
        />
        <View style={[styles.divider, { backgroundColor: colors.border }]} />
        <SettingsRow
          icon="trash-outline"
          label="Delete habit"
          description="Removes the habit and its history"
          destructive
          onPress={() => setConfirmDelete(true)}
        />
      </Card>

      <ConfirmDialog
        visible={confirmDelete}
        title={`Delete ${habit.name}?`}
        message="Every completion logged for this habit will be removed. This cannot be undone."
        confirmLabel="Delete"
        destructive
        onConfirm={() => {
          deleteHabit(habit.id);
          setConfirmDelete(false);
          router.replace('/');
        }}
        onCancel={() => setConfirmDelete(false)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  headerTitle: { flex: 1 },
  hero: { gap: spacing.md },
  heroTop: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconWrap: { width: 50, height: 50, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  heroCopy: { flex: 1, gap: 2 },
  tiles: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  card: { gap: spacing.md },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
  rateRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  divider: { height: StyleSheet.hairlineWidth }
});
