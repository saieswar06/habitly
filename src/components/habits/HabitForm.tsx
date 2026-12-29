import { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Alarm, Category, Frequency, Habit, HabitIcon, HabitInput, Weekday } from '../../types';
import { CATEGORY_ICONS, isBuiltInCategory } from '../../types';
import { usePrefsStore } from '../../store/usePrefsStore';
import { showToast } from '../../store/useToastStore';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { frequencyLabel } from '../../utils/frequency';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field } from '../ui/Field';
import { SegmentedControl } from '../ui/SegmentedControl';
import { AlarmEditor } from './AlarmEditor';
import { CategoryPicker } from './CategoryPicker';
import { ColorSwatches } from './ColorSwatches';
import { WeekdayPicker } from './WeekdayPicker';

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Days' }
];

export interface HabitFormProps {
  initial?: Habit;
  submitLabel: string;
  onSubmit: (input: HabitInput) => void;
}

export function HabitForm({ initial, submitLabel, onSubmit }: HabitFormProps) {
  const { colors } = useTheme();
  const customCategories = usePrefsStore((state) => state.prefs.customCategories);

  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [category, setCategory] = useState<Category | null>(initial?.category ?? null);
  const [color, setColor] = useState<string | null>(initial?.color ?? null);
  const [alarm, setAlarm] = useState<Alarm | null>(initial?.alarm ?? null);
  // 'Per week' was removed from the form; legacy habits of that type fall back to daily on edit.
  const initialType = initial && initial.frequency.type !== 'timesPerWeek' ? initial.frequency.type : 'daily';
  const [freqType, setFreqType] = useState<Frequency['type']>(initialType);
  const [days, setDays] = useState<Weekday[]>(
    initial?.frequency.type === 'weekdays' ? initial.frequency.days : [1, 2, 3, 4, 5]
  );
  const [error, setError] = useState<string | null>(null);

  const frequency: Frequency =
    freqType === 'daily'
      ? { type: 'daily' }
      : { type: 'weekdays', days: [...days].sort((left, right) => left - right) };

  // The icon follows the category: built-ins map through CATEGORY_ICONS, custom
  // categories carry the icon chosen when they were created.
  const icon = useMemo<HabitIcon>(() => {
    if (initial && initial.icon) return initial.icon;
    if (!category) return 'sparkles';
    if (isBuiltInCategory(category)) return CATEGORY_ICONS[category];
    const entry = customCategories.find((item) => item.label.toLowerCase() === category.toLowerCase());
    return entry?.icon ?? 'sparkles';
  }, [category, customCategories, initial]);

  const lookIncomplete = color === null || category === null;
  const accent = color ?? colors.primary;

  const submit = (): void => {
    if (name.trim().length === 0) {
      const message = 'Give the habit a name.';
      setError(message);
      showToast(message, 'error');
      return;
    }
    if (freqType === 'weekdays' && days.length === 0) {
      const message = 'Pick at least one day of the week.';
      setError(message);
      showToast(message, 'error');
      return;
    }
    if (category === null) {
      const message = 'Pick a category for this habit.';
      setError(message);
      showToast(message, 'error');
      return;
    }
    if (color === null) {
      const message = 'Pick a color for this habit.';
      setError(message);
      showToast(message, 'error');
      return;
    }
    setError(null);
    onSubmit({
      name: name.trim(),
      notes: notes.trim(),
      category,
      color,
      icon,
      frequency,
      alarm,
      startDate: initial?.startDate
    });
  };

  return (
    <View style={styles.wrapper}>
      <Card style={styles.card}>
        <Field
          label="Habit name"
          placeholder="Read 20 pages"
          value={name}
          onChangeText={setName}
          maxLength={60}
          returnKeyType="next"
        />
        <Field
          label="Notes (optional)"
          placeholder="Why does this matter to you?"
          value={notes}
          onChangeText={setNotes}
          multiline
          numberOfLines={3}
          maxLength={240}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Schedule</AppText>
        <SegmentedControl
          options={FREQUENCY_OPTIONS}
          value={freqType}
          onChange={(value) => setFreqType(value as Frequency['type'])}
        />
        {freqType === 'weekdays' ? <WeekdayPicker value={days} onChange={setDays} /> : null}
        <AppText variant="caption" tone="textSecondary">
          {frequencyLabel(frequency)}
        </AppText>
        <AlarmEditor
          value={alarm}
          onChange={setAlarm}
          frequency={frequency}
          habitIcon={icon}
          habitColor={accent}
        />
      </Card>

      <Card style={styles.card}>
        <CategoryPicker
          value={category}
          onChange={(value) => {
            setCategory(value);
            setError(null);
          }}
          color={accent}
        />
        <ColorSwatches
          value={color}
          onChange={(value) => {
            setColor(value);
            setError(null);
          }}
        />
        {lookIncomplete ? (
          <View style={[styles.hintBox, { backgroundColor: colors.recessed }]}>
            <AppText variant="caption" tone="textMuted">
              Pick a category and a color to finish
            </AppText>
          </View>
        ) : null}
      </Card>

      {error ? (
        <AppText variant="label" tone="error">
          {error}
        </AppText>
      ) : null}

      <Button
        label={submitLabel}
        onPress={submit}
        fullWidth
        icon="checkmark"
        style={{ backgroundColor: colors.primary }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.lg },
  card: { gap: spacing.md },
  hintBox: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: 8
  }
});
