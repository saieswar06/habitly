import { useRouter } from 'expo-router';
import { HabitForm } from '../../src/components/habits/HabitForm';
import { ModalHeader } from '../../src/components/layout/ModalHeader';
import { Screen } from '../../src/components/ui/Screen';
import { useHabitStore } from '../../src/store/useHabitStore';

export default function NewHabitScreen() {
  const router = useRouter();
  const createHabit = useHabitStore((state) => state.createHabit);

  return (
    <Screen bottomInset={24}>
      <ModalHeader title="New habit" meta="Small enough to keep" onClose={() => router.back()} />
      <HabitForm
        submitLabel="Create habit"
        onSubmit={(input) => {
          const habit = createHabit(input);
          router.replace(`/habit/${habit.id}`);
        }}
      />
    </Screen>
  );
}
