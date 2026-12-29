import { Pressable, StyleSheet, View } from 'react-native';
import type { DateKey, Weekday } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { monthMatrix, parseDateKey, weekdayLabels } from '../../utils/date';
import { withAlpha } from '../../utils/color';
import { AppText } from '../ui/AppText';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';

export interface DaySummary {
  expected: number;
  completed: number;
}

export interface MonthGridProps {
  year: number;
  month: number;
  weekStartsOn: Weekday;
  selectedKey: DateKey;
  today: DateKey;
  dayFor: (key: DateKey) => DaySummary;
  onSelect: (key: DateKey) => void;
}

export function MonthGrid({ year, month, weekStartsOn, selectedKey, today, dayFor, onSelect }: MonthGridProps) {
  const { colors } = useTheme();
  const cells = monthMatrix(year, month, weekStartsOn);
  const labels = weekdayLabels(weekStartsOn);
  const isFuture = (key: DateKey): boolean => key > today;

  return (
    <NeumorphicSurface variant="recessed" radiusSize={radius.md} style={styles.wrapper}>
      <View style={styles.headerRow}>
        {labels.map((label) => (
          <View key={label} style={styles.headerCell}>
            <AppText variant="caption" tone="textMuted" style={styles.weekdayText}>
              {label.slice(0, 1)}
            </AppText>
          </View>
        ))}
      </View>

      <View style={styles.grid}>
        {cells.map((cell) => {
          const summary = dayFor(cell.key);
          const ratio = summary.expected === 0 ? 0 : Math.min(1, summary.completed / summary.expected);
          const selected = cell.key === selectedKey;
          const future = isFuture(cell.key);
          const isToday = cell.key === today;
          const perfect = summary.expected > 0 && summary.completed >= summary.expected;
          const partial = summary.expected > 0 && summary.completed > 0 && !perfect;
          const missed = summary.expected > 0 && summary.completed === 0 && !isToday;
          const dayNumber = parseDateKey(cell.key).getDate();

          const backgroundColor = future
            ? 'transparent'
            : perfect
              ? colors.primary
              : partial
                ? withAlpha(colors.primary, 0.18 + ratio * 0.44)
                : missed
                  ? withAlpha(colors.error, 0.1)
                  : colors.card;

          const borderColor = selected
            ? perfect
              ? colors.textPrimary
              : colors.primary
            : isToday
              ? withAlpha(colors.primary, 0.8)
              : missed
                ? withAlpha(colors.error, 0.3)
                : future
                  ? 'transparent'
                  : colors.highlightEdge;

          const textColor = perfect
            ? colors.onPrimary
            : future
              ? colors.textMuted
              : partial
                ? colors.textPrimary
                : colors.textSecondary;
          const dotColor = perfect ? colors.mint : isToday ? colors.primary : null;
          const summaryLabel =
            summary.expected === 0
              ? 'nothing scheduled'
              : `${summary.completed} of ${summary.expected} habits done`;

          return (
            <Pressable
              key={cell.key}
              accessibilityRole="button"
              accessibilityLabel={`${cell.key}: ${summaryLabel}`}
              accessibilityState={{ selected, disabled: future }}
              disabled={future}
              onPress={() => {
                onSelect(cell.key);
              }}
              style={({ pressed }) => [styles.cell, { opacity: pressed ? 0.78 : 1 }]}
            >
              <View
                style={[
                  styles.day,
                  {
                    backgroundColor,
                    borderColor,
                    borderWidth: selected ? 2 : 1,
                    opacity: cell.inMonth ? 1 : 0.38
                  }
                ]}
              >
                <AppText variant="label" style={[styles.dayText, { color: textColor }]}>
                  {dayNumber}
                </AppText>
                {dotColor ? <View style={[styles.marker, { backgroundColor: dotColor }]} /> : null}
              </View>
            </Pressable>
          );
        })}
      </View>
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm, padding: spacing.sm, borderRadius: radius.md },
  headerRow: { flexDirection: 'row', paddingTop: 2 },
  headerCell: { flex: 1, alignItems: 'center', paddingBottom: 2 },
  weekdayText: { letterSpacing: 0.5 },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  cell: { width: `${100 / 7}%`, aspectRatio: 1, padding: 3 },
  day: {
    flex: 1,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center'
  },
  dayText: { fontVariant: ['tabular-nums'] },
  marker: { position: 'absolute', bottom: 4, width: 4, height: 4, borderRadius: 2 }
});
