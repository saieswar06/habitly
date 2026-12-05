import { Pressable, StyleSheet, View } from 'react-native';
import { spacing } from '../../theme/tokens';
import { AppText } from './AppText';

export interface SectionHeaderProps {
  title: string;
  meta?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function SectionHeader({ title, meta, actionLabel, onAction }: SectionHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.titleGroup}>
        <AppText variant="heading">{title}</AppText>
        {meta ? (
          <AppText variant="caption" tone="textMuted">
            {meta}
          </AppText>
        ) : null}
      </View>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={8}>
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
  titleGroup: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm }
});
