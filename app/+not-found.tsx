import { useRouter } from 'expo-router';
import { View, StyleSheet } from 'react-native';
import { AppText } from '../src/components/ui/AppText';
import { Button } from '../src/components/ui/Button';
import { Screen } from '../src/components/ui/Screen';
import { useTheme } from '../src/theme/ThemeProvider';
import { spacing } from '../src/theme/tokens';

export default function NotFoundScreen() {
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <Screen scroll={false}>
      <View style={styles.wrapper}>
        <View style={[styles.badge, { backgroundColor: colors.primarySoft }]}>
          <AppText variant="label" tone="primary">
            404
          </AppText>
        </View>
        <AppText variant="display" style={styles.centered}>
          This page moved on
        </AppText>
        <AppText variant="body" tone="textSecondary" style={styles.centered}>
          The screen you were looking for does not exist in Habitly.
        </AppText>
        <Button label="Back to today" onPress={() => router.replace('/')} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  badge: { paddingHorizontal: spacing.md, paddingVertical: 5, borderRadius: 999 },
  centered: { textAlign: 'center' }
});
