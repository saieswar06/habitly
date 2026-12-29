import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, StyleSheet, View, type LayoutChangeEvent } from 'react-native';
import { AppText } from '../../src/components/ui/AppText';
import { Button } from '../../src/components/ui/Button';
import { Card } from '../../src/components/ui/Card';
import { Icon } from '../../src/components/ui/Icon';
import { NeumorphicSurface } from '../../src/components/ui/NeumorphicSurface';
import { Screen } from '../../src/components/ui/Screen';
import { useHabit } from '../../src/hooks/useHabits';
import { useReducedMotion } from '../../src/hooks/useReducedMotion';
import { useTodayKey } from '../../src/hooks/useTodayKey';
import { dismissNativeAlarm, snoozeNativeAlarm } from '../../src/services/nativeAlarms';
import { useHabitStore } from '../../src/store/useHabitStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { completionId } from '../../src/types';
import { readableForeground, withAlpha } from '../../src/utils/color';
import { formatAlarmTime } from '../../src/utils/alarm';

const SWIPE_TRIGGER = 88;
const KNOB_SIZE = 64;
const TRACK_PADDING = 10;
const SNOOZE_MINUTES = 5;

export default function RingingAlarmScreen() {
  const { id, alarmId, complete } = useLocalSearchParams<{
    id: string;
    alarmId?: string;
    complete?: string;
  }>();
  const router = useRouter();
  const today = useTodayKey();
  const habit = useHabit(id);
  const { colors } = useTheme();
  const reducedMotion = useReducedMotion();
  const completions = useHabitStore((state) => state.completions);
  const toggleCompletion = useHabitStore((state) => state.toggleCompletion);
  const handledCompletion = useRef(false);
  const doneToday = completions.some((entry) => entry.id === completionId(id, today));
  const ringingTime = alarmId?.match(/:(\d{2})(\d{2})$/);
  const time = ringingTime ? `${ringingTime[1]}:${ringingTime[2]}` : habit?.alarm?.times[0];

  useEffect(() => {
    if (complete !== '1' || handledCompletion.current || !habit) return;
    handledCompletion.current = true;
    if (!doneToday) toggleCompletion(habit.id, today);
    if (alarmId) dismissNativeAlarm(alarmId);
    router.replace('/');
  }, [alarmId, complete, doneToday, habit, router, today, toggleCompletion]);

  const accent = habit?.color ?? colors.primary;
  const onAccent = readableForeground(accent);

  const dismiss = (): void => {
    if (alarmId) dismissNativeAlarm(alarmId);
    router.replace('/');
  };

  const snooze = (): void => {
    if (alarmId) snoozeNativeAlarm(alarmId, SNOOZE_MINUTES);
    router.replace('/');
  };

  const markDone = (): void => {
    if (habit && !doneToday) toggleCompletion(habit.id, today);
    dismiss();
  };

  const pulse = useMemo(() => new Animated.Value(0), []);
  useEffect(() => {
    if (reducedMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 0, duration: 900, useNativeDriver: true })
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reducedMotion]);
  const ringScale = pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] });
  const ringOpacity = pulse.interpolate({ inputRange: [0, 1], outputRange: [0.55, 1] });

  const markDoneRef = useRef(markDone);
  markDoneRef.current = markDone;
  const snoozeRef = useRef(snooze);
  snoozeRef.current = snooze;
  const handleSwipeEndRef = useRef<(dx: number) => void>(() => undefined);
  handleSwipeEndRef.current = (dx: number): void => {
    if (dx > SWIPE_TRIGGER) markDoneRef.current();
    else if (dx < -SWIPE_TRIGGER) snoozeRef.current();
  };

  const swipeX = useMemo(() => new Animated.Value(0), []);
  const [trackWidth, setTrackWidth] = useState(320);
  const maxDrag = Math.max(SWIPE_TRIGGER, (trackWidth - KNOB_SIZE) / 2 - TRACK_PADDING);
  const maxDragRef = useRef(maxDrag);
  maxDragRef.current = maxDrag;

  const onTrackLayout = (event: LayoutChangeEvent): void => {
    const width = event.nativeEvent.layout.width;
    if (width > 0 && Math.abs(width - trackWidth) > 1) setTrackWidth(width);
  };

  const swipeResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          Math.abs(gesture.dx) > 6 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
        onPanResponderMove: (_event, gesture) => {
          const limit = maxDragRef.current;
          const clamped = Math.max(-limit, Math.min(limit, gesture.dx));
          swipeX.setValue(clamped);
        },
        onPanResponderRelease: (_event, gesture) => {
          const limit = maxDragRef.current;
          const clamped = Math.max(-limit, Math.min(limit, gesture.dx));
          handleSwipeEndRef.current(clamped);
          Animated.spring(swipeX, { toValue: 0, speed: 24, bounciness: 5, useNativeDriver: true }).start();
        },
        onPanResponderTerminate: () => {
          Animated.spring(swipeX, { toValue: 0, speed: 24, bounciness: 5, useNativeDriver: true }).start();
        }
      }),
    [swipeX]
  );

  if (!habit) {
    return (
      <Screen>
        <Card>
          <AppText variant="heading">Habit alarm</AppText>
          <AppText variant="body" tone="textSecondary">
            This habit is no longer available.
          </AppText>
          <Button label="Open Habitly" onPress={() => router.replace('/')} fullWidth />
        </Card>
      </Screen>
    );
  }

  const snoozeHintOpacity = swipeX.interpolate({
    inputRange: [-SWIPE_TRIGGER, 0, SWIPE_TRIGGER * 0.5],
    outputRange: [1, 0.78, 0.2],
    extrapolate: 'clamp'
  });
  const doneHintOpacity = swipeX.interpolate({
    inputRange: [-SWIPE_TRIGGER * 0.5, 0, SWIPE_TRIGGER],
    outputRange: [0.2, 0.78, 1],
    extrapolate: 'clamp'
  });
  const doneTintOpacity = swipeX.interpolate({
    inputRange: [0, SWIPE_TRIGGER],
    outputRange: [0, 1],
    extrapolate: 'clamp'
  });
  const snoozeTintOpacity = swipeX.interpolate({
    inputRange: [-SWIPE_TRIGGER, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp'
  });

  return (
    <Screen backdrop="ringing" bottomInset={24}>
      <View style={styles.content}>
        <Animated.View style={{ transform: [{ scale: ringScale }], opacity: ringOpacity }}>
          <NeumorphicSurface
            variant="recessed"
            radiusSize={26}
            style={[styles.iconWrap, { backgroundColor: withAlpha(accent, 0.16) }]}
          >
            <Icon name={habit.icon} size={34} color={accent} />
          </NeumorphicSurface>
        </Animated.View>
        <AppText variant="caption" tone="textMuted" style={styles.eyebrow}>
          HABITLY ALARM
        </AppText>
        <AppText variant="display" style={styles.time}>
          {time ? formatAlarmTime(time) : 'Alarm'}
        </AppText>
        <AppText variant="title" style={styles.title}>
          {habit.name}
        </AppText>
        {habit.notes ? (
          <AppText variant="body" tone="textSecondary" style={styles.notes}>
            {habit.notes}
          </AppText>
        ) : null}

        <View style={styles.swipeArea}>
          <View
            onLayout={onTrackLayout}
            style={[
              styles.swipeSurface,
              { backgroundColor: 'rgba(255,255,255,0.12)', borderColor: 'rgba(255,255,255,0.18)' }
            ]}
            {...swipeResponder.panHandlers}
          >
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.swipeTint,
                { backgroundColor: 'rgba(255,255,255,0.16)', opacity: snoozeTintOpacity }
              ]}
            />
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                styles.swipeTint,
                { backgroundColor: withAlpha(accent, 0.32), opacity: doneTintOpacity }
              ]}
            />

            <Animated.View style={[styles.sideHint, { opacity: snoozeHintOpacity }]}>
              <Icon name="time-outline" size={20} color="#FFFFFF" />
              <AppText variant="caption" style={styles.sideLabel}>
                Snooze
              </AppText>
            </Animated.View>

            <Animated.View style={[styles.sideHint, { opacity: doneHintOpacity }]}>
              <Icon name="checkmark-circle-outline" size={20} color={accent} />
              <AppText variant="caption" style={[styles.sideLabel, { color: '#FFFFFF' }]}>
                {doneToday ? 'Stop' : 'Done'}
              </AppText>
            </Animated.View>

            <Animated.View
              pointerEvents="none"
              style={[styles.knob, { transform: [{ translateX: swipeX }] }]}
            >
              <NeumorphicSurface
                variant="raised"
                radiusSize={999}
                style={[styles.knobSurface, { backgroundColor: accent }]}
              >
                <Icon name="swap-horizontal" size={26} color={onAccent} />
              </NeumorphicSurface>
            </Animated.View>
          </View>
          <AppText variant="caption" style={styles.swipeHint}>
            {doneToday
              ? `Slide left to snooze ${SNOOZE_MINUTES}m · right to stop`
              : `Slide left to snooze ${SNOOZE_MINUTES}m · right for done`}
          </AppText>
        </View>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 },
  iconWrap: { width: 76, height: 76, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  eyebrow: { letterSpacing: 2 },
  time: { fontVariant: ['tabular-nums'] },
  title: { textAlign: 'center' },
  notes: { textAlign: 'center' },
  swipeArea: { width: '100%', alignItems: 'center', marginTop: 22, gap: 12 },
  swipeSurface: {
    width: '100%',
    maxWidth: 340,
    height: 84,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 22,
    overflow: 'hidden'
  },
  swipeTint: { borderRadius: 999 },
  sideHint: { alignItems: 'center', justifyContent: 'center', gap: 2, minWidth: 52 },
  sideLabel: { color: '#FFFFFF', fontSize: 11, letterSpacing: 0.2 },
  knob: {
    position: 'absolute',
    left: '50%',
    top: TRACK_PADDING,
    marginLeft: -(KNOB_SIZE / 2)
  },
  knobSurface: {
    width: KNOB_SIZE,
    height: KNOB_SIZE,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOpacity: 0.28,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 5
  },
  swipeHint: { textAlign: 'center', color: 'rgba(255,255,255,0.72)' }
});
