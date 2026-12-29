import { useRouter } from 'expo-router';
import { HabitForm } from '../../src/components/habits/HabitForm';
import { ModalHeader } from '../../src/components/layout/ModalHeader';
import { Screen } from '../../src/components/ui/Screen';
import { useHabitStore } from '../../src/store/useHabitStore';
import { showToast } from '../../src/store/useToastStore';

export default function NewHabitScreen() {
  const router = useRouter();
  const createHabit = useHabitStore((state) => state.createHabit);
  const close = (): void => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  return (
    <Screen backdrop="form" bottomInset={24}>
      <ModalHeader title="New habit" meta="Small enough to keep" onClose={close} />
      <HabitForm
        submitLabel="Create habit"
        onSubmit={(input) => {
          const habit = createHabit(input);
          showToast('Habit created', 'success');
          router.replace(`/habit/${habit.id}`);
        }}
      />
    </Screen>
  );
}
