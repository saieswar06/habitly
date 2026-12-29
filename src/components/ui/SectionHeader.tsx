import { Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';

export interface SectionHeaderProps {
  title: string;
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, meta, actionLabel, onAction }: SectionHeaderProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <View style={styles.titleGroup}>
        <AppText variant="heading">{title}</AppText>
        {meta ? (
          <View style={[styles.metaPill, { backgroundColor: colors.recessed }]}>
            <AppText variant="caption" tone="textMuted">
              {meta}
            </AppText>
          </View>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          onPress={onAction}
          hitSlop={8}
          style={({ pressed }) => [
            styles.actionPill,
            { backgroundColor: colors.mint, opacity: pressed ? 0.78 : 1 }
          ]}
        >
          <AppText variant="label" tone="primary">
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md },
  titleGroup: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, flex: 1 },
  metaPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.pill
  },
  actionPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 5,
    borderRadius: radius.pill
  }
});
