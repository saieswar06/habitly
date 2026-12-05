import { Pressable, StyleSheet, View } from 'react-native';
import type { HabitIcon } from '../../types';
import { HABIT_ICONS } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';
import { Icon } from '../ui/Icon';

export interface IconPickerProps {
  value: HabitIcon;
  color: string;
  onChange: (icon: HabitIcon) => void;
}

export function IconPicker({ value, color, onChange }: IconPickerProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.grid}>
      {HABIT_ICONS.map((icon) => {
        const selected = icon === value;
        return (
          <Pressable
            key={icon}
            accessibilityRole="button"
            accessibilityLabel={icon}
            accessibilityState={{ selected }}
            onPress={() => {
              if (selected) return;
              onChange(icon);
            }}
            style={({ pressed }) => [
              styles.cell,
              {
                backgroundColor: selected ? `${color}22` : colors.elevated,
                borderColor: selected ? color : colors.border,
                opacity: pressed ? 0.8 : 1
              }
            ]}
          >
            <Icon name={icon} size={19} color={selected ? color : colors.textSecondary} />
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: {
    width: 44,
    height: 44,
    borderRadius: radius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
