import { StyleSheet, View } from 'react-native';
import { spacing } from '../../theme/tokens';
import { AppText } from '../ui/AppText';
import { IconButton } from '../ui/IconButton';

export interface ModalHeaderProps {
  title: string;
  onClose: () => void;
  meta?: string;
}

export function ModalHeader({ title, onClose, meta }: ModalHeaderProps) {
  return (
    <View style={styles.row}>
      <View style={styles.copy}>
        {meta ? (
          <AppText variant="caption" tone="textMuted">
            {meta.toUpperCase()}
          </AppText>
        ) : null}
        <AppText variant="display" numberOfLines={1}>
          {title}
        </AppText>
      </View>
      <IconButton icon="close" label="Close" onPress={onClose} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  copy: { flex: 1, gap: 2 }
});
