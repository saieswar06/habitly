import { StyleSheet, View } from 'react-native';
import type { DateKey } from '../../types';
import { useTheme } from '../../theme/ThemeProvider';
import { radius } from '../../theme/tokens';
import { withAlpha } from '../../utils/color';

export interface HeatmapProps {
  data: { dateKey: DateKey; ratio: number }[];
  color?: string;
  cellSize?: number;
  gap?: number;
  columns?: number;
}

export function Heatmap({ data, color, cellSize = 13, gap = 4, columns = 7 }: HeatmapProps) {
  const { colors } = useTheme();
  const accent = color ?? colors.primary;

  const chunks: { dateKey: DateKey; ratio: number }[][] = [];
  for (let index = 0; index < data.length; index += columns) {
    chunks.push(data.slice(index, index + columns));
  }

  return (
    <View style={styles.wrapper}>
      {chunks.map((chunk) => (
        <View key={chunk[0]?.dateKey ?? 'empty'} style={[styles.column, { gap }]}>
          {chunk.map((cell) => (
            <View
              key={cell.dateKey}
              accessibilityLabel={`${cell.dateKey}: ${Math.round(cell.ratio * 100)}%`}
              style={{
                width: cellSize,
                height: cellSize,
                borderRadius: radius.sm / 3,
                backgroundColor: cell.ratio === 0 ? colors.elevated : withAlpha(accent, 0.18 + cell.ratio * 0.8)
              }}
            />
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  column: { flexDirection: 'column' }
});
