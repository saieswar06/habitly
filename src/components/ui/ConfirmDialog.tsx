import { Modal, Pressable, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppText } from './AppText';
import { Button } from './Button';
import { NeumorphicSurface } from './NeumorphicSurface';

export interface ConfirmDialogProps {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  visible,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  onConfirm,
  onCancel
}: ConfirmDialogProps) {
  const { colors } = useTheme();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable style={[styles.backdrop, { backgroundColor: colors.overlay }]} onPress={onCancel}>
        <Pressable style={styles.sheetPressable} onPress={(event) => event.stopPropagation()}>
          <NeumorphicSurface variant="floating" radiusSize={radius.xl} style={styles.sheet}>
            <View style={styles.sheetContent}>
              <AppText variant="title">{title}</AppText>
              <AppText variant="body" tone="textSecondary">
                {message}
              </AppText>
              <View style={styles.actions}>
                <Button label={cancelLabel} variant="secondary" onPress={onCancel} style={styles.action} />
                <Button
                  label={confirmLabel}
                  variant={destructive ? 'danger' : 'primary'}
                  onPress={onConfirm}
                  style={styles.action}
                />
              </View>
            </View>
          </NeumorphicSurface>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  sheetPressable: { width: '100%', maxWidth: 420 },
  sheet: {
    width: '100%',
    borderRadius: radius.xl
  },
  sheetContent: { gap: spacing.sm, padding: spacing.xl },
  actions: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.md },
  action: { flex: 1 }
});
