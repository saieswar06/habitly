import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';

export interface BarChartProps {
  data: { dateKey: string; ratio: number }[];
  height?: number;
  color?: string;
}

export function BarChart({ data, height = 136, color }: BarChartProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;
  const isDense = data.length > 14;

  return (
    <NeumorphicSurface variant="recessed" radiusSize={radius.md} style={styles.shell}>
      <View style={[styles.chart, { height }]}>
        <View pointerEvents="none" style={[styles.midGuide, { borderBottomColor: colors.border }]} />
        {data.map((point, index) => {
          const barHeight = Math.max(4, Math.round(point.ratio * (height - 8)));
          const isLast = index === data.length - 1;
          return (
            <View key={point.dateKey} style={styles.column}>
              <View
                style={{
                  width: '100%',
                  height: barHeight,
                  borderRadius: isDense ? 3 : radius.sm / 2,
                  backgroundColor:
                    point.ratio === 0
                      ? withAlpha(colors.sage, 0.25)
                      : withAlpha(accent, isLast ? 1 : 0.38 + point.ratio * 0.56)
                }}
              />
            </View>
          );
        })}
      </View>
    </NeumorphicSurface>
  );
}

const styles = StyleSheet.create({
  shell: {
    paddingHorizontal: spacing.sm,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    borderRadius: radius.md
  },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3, position: 'relative' },
  midGuide: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderStyle: 'dashed'
  },
  column: { flex: 1, justifyContent: 'flex-end' }
});
