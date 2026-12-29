import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { themePalettes, type ThemeColors } from '../../theme/tokens';
import { AppText } from './AppText';
import { Icon } from './Icon';

export interface ThemeSwatchPickerProps {
  value: string;
  onChange: (value: string) => void;
}

const THEME_META: { value: keyof typeof themePalettes; label: string; hint: string }[] = [
  { value: 'pistachio', label: 'Pistachio', hint: 'Fresh & natural' },
  { value: 'cherry-cola', label: 'Cherry Cola', hint: 'Warm & bold' },
  { value: 'glacier-blue', label: 'Glacier Blue', hint: 'Cool & calm' },
  { value: 'lavender', label: 'Lavender', hint: 'Soft & dreamy' }
];

// Palette swatch grid: each option previews its own background, accent and
// secondary colors so themes are recognizable at a glance.
export function ThemeSwatchPicker({ value, onChange }: ThemeSwatchPickerProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.grid}>
      {THEME_META.map((theme) => {
        const active = theme.value === value;
        const palette: ThemeColors = themePalettes[theme.value].light;
        return (
          <Pressable
            key={theme.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`Theme ${theme.label}`}
            onPress={() => {
              if (!active) onChange(theme.value);
            }}
            style={({ pressed }) => [
              styles.cell,
              {
                backgroundColor: colors.card,
                borderColor: active ? palette.primary : colors.border,
                borderWidth: active ? 2 : 1
              },
              { opacity: pressed ? 0.85 : 1 }
            ]}
          >
            <View style={styles.swatchStack}>
              <View style={[styles.swatchBg, { backgroundColor: palette.bg }]} />
              <View style={[styles.swatchAccent, { backgroundColor: palette.primary }]} />
              <View style={[styles.swatchAccent, styles.swatchSecondary, { backgroundColor: palette.sage }]} />
            </View>
            <View style={styles.copy}>
              <AppText variant="label" style={{ color: active ? palette.primary : colors.textPrimary }}>
                {theme.label}
              </AppText>
              <AppText variant="caption" style={{ color: colors.textMuted }} numberOfLines={1}>
                {theme.hint}
              </AppText>
            </View>
            {active ? (
              <View style={[styles.check, { backgroundColor: palette.primary }]}>
                <Icon name="checkmark" size={12} color={palette.onPrimary} />
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10
  },
  cell: {
    flexGrow: 1,
    flexBasis: '46%',
    borderRadius: 16,
    padding: 12,
    gap: 10,
    position: 'relative'
  },
  swatchStack: {
    height: 44,
    borderRadius: 10,
    overflow: 'hidden',
    justifyContent: 'flex-end'
  },
  swatchBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0
  },
  swatchAccent: {
    width: 26,
    height: 26,
    borderRadius: 13,
    marginLeft: 10,
    marginBottom: 9
  },
  swatchSecondary: { marginLeft: 0, marginTop: -18, alignSelf: 'flex-end', marginRight: 10 },
  copy: { gap: 1 },
  check: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
