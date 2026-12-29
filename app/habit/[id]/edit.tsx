import { useLocalSearchParams, useRouter } from 'expo-router';
import { HabitForm } from '../../../src/components/habits/HabitForm';
import { ModalHeader } from '../../../src/components/layout/ModalHeader';
import { Card } from '../../../src/components/ui/Card';
import { EmptyState } from '../../../src/components/ui/EmptyState';
import { Screen } from '../../../src/components/ui/Screen';
import { useHabit } from '../../../src/hooks/useHabits';
import { useHabitStore } from '../../../src/store/useHabitStore';
import { showToast } from '../../../src/store/useToastStore';
import { normalizeAlarm } from '../../../src/utils/alarm';

export default function EditHabitScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const habit = useHabit(id);
  const updateHabit = useHabitStore((state) => state.updateHabit);
  const returnToHabit = (): void => {
    if (router.canGoBack()) router.back();
    else if (habit) router.replace(`/habit/${habit.id}`);
    else router.replace('/');
  };

  if (!habit) {
    return (
      <Screen scroll={false} bottomInset={24}>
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

  return (
    <Screen backdrop="detail" bottomInset={24}>
      <ModalHeader title="Edit habit" meta={habit.name} onClose={returnToHabit} />
      <HabitForm
        initial={habit}
        submitLabel="Save changes"
        onSubmit={(input) => {
          updateHabit(habit.id, {
            name: input.name,
            notes: input.notes ?? '',
            category: input.category,
            color: input.color,
            icon: input.icon,
            frequency: input.frequency,
            alarm: normalizeAlarm(input.alarm)
          });
          showToast('Changes saved', 'success');
          returnToHabit();
        }}
      />
    </Screen>
  );
}
