import { Pressable, StyleSheet, View } from 'react-native';
import type { Weekday } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';
import { weekdayLabels } from '../../utils/date';
import { AppText } from '../ui/AppText';

export interface WeekdayPickerProps {
  value: Weekday[];
  onChange: (days: Weekday[]) => void;
  weekStartsOn?: Weekday;
}

export function WeekdayPicker({ value, onChange, weekStartsOn = 1 }: WeekdayPickerProps) {
  const { colors } = useTheme();
  const labels = weekdayLabels(weekStartsOn, true);
  const order = Array.from({ length: 7 }, (_, index) => ((weekStartsOn + index) % 7) as Weekday);

  const toggle = (day: Weekday): void => {
    onChange(value.includes(day) ? value.filter((item) => item !== day) : [...value, day].sort((a, b) => a - b));
  };

  return (
    <View style={styles.row}>
      {order.map((day, index) => {
        const selected = value.includes(day);
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityLabel={labels[index]}
            accessibilityState={{ selected }}
            onPress={() => toggle(day)}
            style={({ pressed }) => [
              styles.day,
              selected
                ? {
                    backgroundColor: colors.primary,
                    borderTopColor: colors.primary,
                    borderLeftColor: colors.primary,
                    borderBottomColor: colors.primaryDeep,
                    borderRightColor: colors.primaryDeep,
                    shadowColor: colors.primary,
                    shadowOpacity: 0.22,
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
              { opacity: pressed ? 0.82 : 1 }
            ]}
          >
            <AppText variant="label" style={{ color: selected ? colors.onPrimary : colors.textSecondary }}>
              {labels[index].slice(0, 1)}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 6, justifyContent: 'space-between' },
  day: {
    flex: 1,
    height: 40,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
