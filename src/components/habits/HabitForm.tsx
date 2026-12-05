import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Alarm, Category, Frequency, Habit, HabitIcon, HabitInput, Weekday } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { habitColors, spacing } from '../../theme/tokens';
import { frequencyLabel } from '../../utils/frequency';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Card } from '../ui/Card';
import { Field } from '../ui/Field';
import { SegmentedControl } from '../ui/SegmentedControl';
import { Stepper } from '../ui/Stepper';
import { AlarmEditor } from './AlarmEditor';
import { CategoryPicker } from './CategoryPicker';
import { ColorSwatches } from './ColorSwatches';
import { IconPicker } from './IconPicker';
import { WeekdayPicker } from './WeekdayPicker';

const FREQUENCY_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekdays', label: 'Days' },
  { value: 'timesPerWeek', label: 'Per week' }
];

export interface HabitFormProps {
  initial?: Habit;
  submitLabel: string;
  onSubmit: (input: HabitInput) => void;
}

export function HabitForm({ initial, submitLabel, onSubmit }: HabitFormProps) {
  const { colors } = useTheme();

  const [name, setName] = useState(initial?.name ?? '');
  const [notes, setNotes] = useState(initial?.notes ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'fitness');
  const [color, setColor] = useState<string>(initial?.color ?? habitColors[0]);
  const [icon, setIcon] = useState<HabitIcon>(initial?.icon ?? 'sparkles');
  const [alarm, setAlarm] = useState<Alarm | null>(initial?.alarm ?? null);
  const [freqType, setFreqType] = useState<Frequency['type']>(initial?.frequency.type ?? 'daily');
  const [days, setDays] = useState<Weekday[]>(
    initial?.frequency.type === 'weekdays' ? initial.frequency.days : [1, 2, 3, 4, 5]
  );
  const [count, setCount] = useState(
    initial?.frequency.type === 'timesPerWeek' ? initial.frequency.count : 3
  );
  const [error, setError] = useState<string | null>(null);

  const frequency: Frequency =
    freqType === 'daily'
      ? { type: 'daily' }
      : freqType === 'weekdays'
        ? { type: 'weekdays', days: [...days].sort((left, right) => left - right) }
        : { type: 'timesPerWeek', count };

  const submit = (): void => {
    if (name.trim().length === 0) {
      setError('Give the habit a name.');
      return;
    }
    if (freqType === 'weekdays' && days.length === 0) {
      setError('Pick at least one day of the week.');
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
        <CategoryPicker value={category} onChange={setCategory} color={color} />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Schedule</AppText>
        <SegmentedControl
          options={FREQUENCY_OPTIONS}
          value={freqType}
          onChange={(value) => setFreqType(value as Frequency['type'])}
        />
        {freqType === 'weekdays' ? <WeekdayPicker value={days} onChange={setDays} /> : null}
        {freqType === 'timesPerWeek' ? (
          <>
            <Stepper value={count} min={1} max={7} suffix="times a week" onChange={setCount} />
            <AppText variant="caption" tone="textMuted">
              Any day counts. The streak is measured in whole weeks that hit the target.
            </AppText>
          </>
        ) : null}
        {freqType === 'daily' ? (
          <AppText variant="caption" tone="textMuted">
            Expected every day from the start date onward.
          </AppText>
        ) : null}
        <AppText variant="caption" tone="textSecondary">
          {frequencyLabel(frequency)}
        </AppText>
      </Card>

      <Card style={styles.card}>
        <AlarmEditor
          value={alarm}
          onChange={setAlarm}
          frequency={frequency}
          habitName={name}
          habitNotes={notes}
          habitIcon={icon}
          habitColor={color}
        />
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">Look</AppText>
        <ColorSwatches value={color} onChange={setColor} />
        <IconPicker value={icon} color={color} onChange={setIcon} />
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
  card: { gap: spacing.md }
});
