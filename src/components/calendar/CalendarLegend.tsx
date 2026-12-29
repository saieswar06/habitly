import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import { AppText } from '../ui/AppText';

export function CalendarLegend() {
  const { colors } = useTheme();

  const items = [
    { label: 'Perfect', backgroundColor: colors.primary, borderColor: 'transparent' },
    { label: 'Partial', backgroundColor: withAlpha(colors.primary, 0.42), borderColor: 'transparent' },
    { label: 'Missed', backgroundColor: withAlpha(colors.error, 0.1), borderColor: withAlpha(colors.error, 0.3) },
    { label: 'Rest', backgroundColor: colors.card, borderColor: colors.border }
  ];

  return (
    <View style={styles.row}>
      {items.map((item) => (
        <View key={item.label} style={styles.item}>
          <View style={[styles.swatch, { backgroundColor: item.backgroundColor, borderColor: item.borderColor }]} />
          <AppText variant="caption" tone="textMuted">
            {item.label}
          </AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  item: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  swatch: { width: 11, height: 11, borderRadius: 4, borderWidth: 1 }
});
