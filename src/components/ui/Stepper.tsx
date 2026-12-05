import { StyleSheet, View } from 'react-native';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { GlassSurface } from './GlassSurface';
import { IconButton } from './IconButton';

export interface StepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}

export function Stepper({ value, onChange, min = 1, max = 7, suffix }: StepperProps) {
  const step = (next: number): void => {
    if (next === value) return;
    onChange(next);
  };

  return (
    <GlassSurface tone="elevated" style={styles.wrapper}>
      <IconButton
        icon="remove"
        label="Decrease"
        size={34}
        disabled={value <= min}
        onPress={() => step(Math.max(min, value - 1))}
      />
      <View style={styles.value}>
        <AppText variant="number">{value}</AppText>
        {suffix ? (
          <AppText variant="caption" tone="textMuted">
            {suffix}
          </AppText>
        ) : null}
      </View>
      <IconButton
        icon="add"
        label="Increase"
        size={34}
        disabled={value >= max}
        onPress={() => step(Math.min(max, value + 1))}
      />
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: spacing.xs + 2,
    borderRadius: radius.md,
  },
  value: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.xs }
});
