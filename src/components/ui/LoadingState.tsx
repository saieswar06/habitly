import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import { AppBackdrop } from './AppBackdrop';
import { NeumorphicSurface } from './NeumorphicSurface';

export function LoadingState() {
  const { colors } = useTheme();

  return (
    <View style={[styles.root, { backgroundColor: colors.bg }]}>
      <AppBackdrop />
      <NeumorphicSurface variant="raised" radiusSize={radius.xl} style={styles.orb}>
        <ActivityIndicator size="small" color={colors.primary} />
      </NeumorphicSurface>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl
  },
  orb: {
    width: 64,
    height: 64,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center'
  }
});
