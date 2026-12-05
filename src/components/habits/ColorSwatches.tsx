import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { habitColors, radius } from '../../theme/tokens';
import { readableForeground } from '../../utils/color';
import { Icon } from '../ui/Icon';

export interface ColorSwatchesProps {
  value: string;
  onChange: (color: string) => void;
}

export function ColorSwatches({ value, onChange }: ColorSwatchesProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      {habitColors.map((color) => {
        const selected = color === value;
        return (
          <Pressable
            key={color}
            accessibilityRole="button"
            accessibilityLabel={`Color ${color}`}
            accessibilityState={{ selected }}
            onPress={() => {
              onChange(color);
            }}
            style={({ pressed }) => [
              styles.swatch,
              {
                backgroundColor: color,
                borderColor: selected ? colors.textPrimary : 'transparent',
                opacity: pressed ? 0.8 : 1
              }
            ]}
          >
            {selected ? <Icon name="checkmark" size={14} color={readableForeground(color)} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
