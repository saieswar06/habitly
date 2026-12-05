import { StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';

export interface BarChartProps {
  data: { dateKey: string; ratio: number }[];
  height?: number;
  color?: string;
}

export function BarChart({ data, height = 132, color }: BarChartProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;
  const isDense = data.length > 14;

  return (
    <View style={[styles.chart, { height }]}>
      {data.map((point, index) => {
        const barHeight = Math.max(4, Math.round(point.ratio * height));
        const isLast = index === data.length - 1;
        return (
          <View key={point.dateKey} style={styles.column}>
            <View
              style={{
                width: '100%',
                height: barHeight,
                borderRadius: isDense ? 2 : radius.sm,
                backgroundColor: point.ratio === 0 ? colors.elevated : withAlpha(accent, isLast ? 1 : 0.32 + point.ratio * 0.6)
              }}
            />
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 3 },
  column: { flex: 1, justifyContent: 'flex-end' }
});
