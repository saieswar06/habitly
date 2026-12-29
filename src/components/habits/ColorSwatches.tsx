import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { habitColors, radius } from '../../theme/tokens';
import { readableForeground } from '../../utils/color';
import { AppText } from '../ui/AppText';
import { Icon } from '../ui/Icon';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';

export interface ColorSwatchesProps {
  value: string | null;
  onChange: (color: string) => void;
}

const INITIAL_COUNT = 8;

// Color picker: 8 swatches up front, the remaining coordinated colors behind
// an expand toggle. Selection is always explicit — nothing is preselected.
export function ColorSwatches({ value, onChange }: ColorSwatchesProps) {
  const { colors } = useTheme();
  const [expanded, setExpanded] = useState(false);

  const visible = expanded ? habitColors : habitColors.slice(0, INITIAL_COUNT);
  const hiddenCount = habitColors.length - INITIAL_COUNT;

  return (
    <View style={styles.wrapper}>
      <View style={styles.row}>
        {visible.map((entry) => {
          const selected = entry.value === value;
          return (
            <NeumorphicSurface
              key={entry.value}
              variant={selected ? 'floating' : 'recessed'}
              radiusSize={radius.pill}
              selected={selected}
              accentColor={entry.value}
              style={styles.shell}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Color ${entry.label}`}
                accessibilityState={{ selected }}
                onPress={() => onChange(entry.value)}
                style={({ pressed }) => [
                  styles.swatch,
                  {
                    backgroundColor: entry.value,
                    opacity: pressed ? 0.82 : 1
                  }
                ]}
              >
                {selected ? <Icon name="checkmark" size={15} color={readableForeground(entry.value)} /> : null}
              </Pressable>
            </NeumorphicSurface>
          );
        })}
        {!expanded ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Show ${hiddenCount} more colors`}
            onPress={() => setExpanded(true)}
            style={({ pressed }) => [
              styles.more,
              {
                backgroundColor: colors.recessed,
                opacity: pressed ? 0.8 : 1
              }
            ]}
          >
            <Icon name="add" size={16} color={colors.textSecondary} />
            <AppText variant="caption" style={{ color: colors.textSecondary }}>
              {hiddenCount}
            </AppText>
          </Pressable>
        ) : null}
      </View>
      {expanded ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Show fewer colors"
          onPress={() => setExpanded(false)}
          hitSlop={6}
          style={({ pressed }) => [styles.less, { opacity: pressed ? 0.7 : 1 }]}
        >
          <Icon name="chevron-up" size={13} color={colors.textMuted} />
          <AppText variant="caption" style={{ color: colors.textMuted }}>
            Fewer colors
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, alignItems: 'center' },
  shell: {
    padding: 3,
    borderRadius: radius.pill
  },
  swatch: {
    width: 34,
    height: 34,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  },
  more: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 2
  },
  less: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    paddingVertical: 2
  }
});
