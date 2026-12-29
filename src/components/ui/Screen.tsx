import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppBackdrop, type BackdropKind } from './AppBackdrop';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/tokens';

export interface ScreenProps {
  children: ReactNode;
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
  bottomInset?: number;
  backdrop?: BackdropKind;
}

export function Screen({
  children,
  scroll = true,
  contentStyle,
  bottomInset = 104,
  backdrop = 'plain'
}: ScreenProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const padding: ViewStyle = {
    paddingHorizontal: spacing.lg,
    paddingTop: insets.top + spacing.md,
    paddingBottom: bottomInset + insets.bottom,
    gap: spacing.lg
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <AppBackdrop kind={backdrop} />
      {scroll ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={[padding, contentStyle]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.column}>{children}</View>
        </ScrollView>
      ) : (
        <View
          style={[
            styles.nonScroll,
            {
              paddingHorizontal: spacing.lg,
              paddingTop: insets.top + spacing.md,
              paddingBottom: spacing.lg + insets.bottom
            }
          ]}
        >
          <View style={[styles.column, styles.nonScrollColumn, contentStyle]}>{children}</View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { flex: 1 },
  nonScroll: { flex: 1 },
  column: { width: '100%', maxWidth: 640, alignSelf: 'center', gap: spacing.lg },
  nonScrollColumn: { flex: 1 }
});
