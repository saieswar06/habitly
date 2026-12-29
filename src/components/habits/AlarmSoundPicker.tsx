import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  canPreviewSoundInApp,
  pickLocalAlarmSound,
  playAlarmSound,
  stopAlarmSound
} from '../../services/alarmAudio';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, spacing } from '../../theme/tokens';
import type { AlarmSoundId, CustomAlarmSound } from '../../types';
import { ALARM_SOUNDS, alarmSound } from '../../utils/alarmSounds';
import { AppText } from '../ui/AppText';
import { Button } from '../ui/Button';
import { Chip } from '../ui/Chip';
import { NeumorphicSurface } from '../ui/NeumorphicSurface';
import { IconButton } from '../ui/IconButton';

export interface AlarmSoundPickerProps {
  sound: AlarmSoundId;
  customSound: CustomAlarmSound | null;
  onChangeSound: (sound: AlarmSoundId) => void;
  onChangeCustomSound: (customSound: CustomAlarmSound | null) => void;
  title?: string;
  onAfterChange?: () => void;
}

export function AlarmSoundPicker({
  sound,
  customSound,
  onChangeSound,
  onChangeCustomSound,
  title = 'Sound',
  onAfterChange
}: AlarmSoundPickerProps) {
  const { colors } = useTheme();
  const [playing, setPlaying] = useState(false);
  const [picking, setPicking] = useState(false);

  useEffect(() => {
    return () => {
      stopAlarmSound();
    };
  }, []);

  const preset = alarmSound(sound);
  const canPlay = canPreviewSoundInApp(preset.id, customSound);

  const togglePlay = async (): Promise<void> => {
    if (playing) {
      stopAlarmSound();
      setPlaying(false);
      return;
    }
    setPlaying(true);
    const started = await playAlarmSound(preset.id, customSound, () => setPlaying(false));
    if (!started) setPlaying(false);
  };

  const selectPreset = (id: AlarmSoundId): void => {
    stopAlarmSound();
    setPlaying(false);
    onChangeCustomSound(null);
    onChangeSound(id);
    onAfterChange?.();
  };

  const chooseLocalFile = async (): Promise<void> => {
    setPicking(true);
    try {
      const picked = await pickLocalAlarmSound();
      if (!picked) return;
      stopAlarmSound();
      setPlaying(false);
      onChangeCustomSound(picked);
      onAfterChange?.();
    } finally {
      setPicking(false);
    }
  };

  const clearLocalFile = (): void => {
    stopAlarmSound();
    setPlaying(false);
    onChangeCustomSound(null);
    onAfterChange?.();
  };

  return (
    <View style={styles.wrapper}>
      <View style={styles.header}>
        <View style={styles.headerCopy}>
          <AppText variant="bodyStrong">{title}</AppText>
          <AppText variant="caption" tone="textMuted" numberOfLines={1}>
            {customSound ? `Local file · ${customSound.name}` : preset.hint}
          </AppText>
        </View>
        {canPlay ? (
          <Button
            label={playing ? 'Stop' : 'Play'}
            icon={playing ? 'stop-outline' : 'volume-high-outline'}
            variant="secondary"
            compact
            onPress={() => void togglePlay()}
          />
        ) : null}
      </View>

      <View style={styles.chips}>
        {ALARM_SOUNDS.map((item) => (
          <Chip
            key={item.id}
            label={item.label}
            selected={!customSound && preset.id === item.id}
            color={colors.primary}
            onPress={() => selectPreset(item.id)}
          />
        ))}
        <Chip
          label={picking ? 'Picking…' : 'Local file'}
          icon="musical-notes-outline"
          selected={customSound !== null}
          color={colors.primary}
          onPress={() => void chooseLocalFile()}
        />
      </View>

      {customSound ? (
        <NeumorphicSurface variant="recessed" radiusSize={radius.md} style={styles.localBox}>
          <View style={styles.localCopy}>
            <AppText variant="label" numberOfLines={1}>
              {customSound.name}
            </AppText>
            <AppText variant="caption" tone="textMuted">
              Plays when Habitly is open · lock-screen uses {preset.label}
            </AppText>
          </View>
          <IconButton icon="close" label="Remove local sound" size={28} onPress={clearLocalFile} />
        </NeumorphicSurface>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  headerCopy: { flex: 1, gap: 2 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  localBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  localCopy: { flex: 1, gap: 2 }
});
