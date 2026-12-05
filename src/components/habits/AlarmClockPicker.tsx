import { useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line, Text as SvgText } from 'react-native-svg';
import { useTheme } from '../../theme/ThemeProvider';
import { fonts, radius, spacing } from '../../theme/tokens';
import { parseAlarmTime, setAlarmTime12h, shiftAlarmTime } from '../../utils/alarm';
import { AppText } from '../ui/AppText';
import { GlassSurface } from '../ui/GlassSurface';
import { IconButton } from '../ui/IconButton';

type DialMode = 'hour' | 'minute';

const DIAL_SIZE = 196;
const CENTER = DIAL_SIZE / 2;
const LABEL_RADIUS = 72;
const DOT_RADIUS = 86;
const HAND_RADIUS = 72;
const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
const MINUTE_MARKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55] as const;

function pointForStep(step: number, total: number, r: number): { x: number; y: number } {
  const angle = (step / total) * Math.PI * 2 - Math.PI / 2;
  return {
    x: CENTER + Math.cos(angle) * r,
    y: CENTER + Math.sin(angle) * r
  };
}

function stepFromPoint(x: number, y: number, total: number): number {
  const dx = x - CENTER;
  const dy = y - CENTER;
  const rawAngle = Math.atan2(dy, dx) + Math.PI / 2;
  const normalized = ((rawAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  return Math.round((normalized / (Math.PI * 2)) * total) % total;
}

export interface AlarmClockPickerProps {
  time: string;
  onChange: (time: string) => void;
}

export function AlarmClockPicker({ time, onChange }: AlarmClockPickerProps) {
  const { colors } = useTheme();
  const [mode, setMode] = useState<DialMode>('hour');

  const { hour, minute } = parseAlarmTime(time);
  const displayHour = hour % 12 === 0 ? 12 : hour % 12;
  const isPm = hour >= 12;
  const suffix = isPm ? 'PM' : 'AM';
  const latestRef = useRef({ displayHour, minute, isPm, mode, onChange });
  latestRef.current = { displayHour, minute, isPm, mode, onChange };

  const lastStepRef = useRef<number | null>(null);

  const applyTouch = (x: number, y: number, switchAfter: boolean) => {
    const state = latestRef.current;
    if (state.mode === 'hour') {
      const step = stepFromPoint(x, y, 12);
      const nextHour = step === 0 ? 12 : step;
      if (lastStepRef.current !== nextHour) {
        lastStepRef.current = nextHour;
        state.onChange(setAlarmTime12h(nextHour, state.minute, state.isPm));
      }
      if (switchAfter) setMode('minute');
      return;
    }

    const nextMinute = stepFromPoint(x, y, 60);
    if (lastStepRef.current !== nextMinute) {
      lastStepRef.current = nextMinute;
      state.onChange(setAlarmTime12h(state.displayHour, nextMinute, state.isPm));
    }
  };

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (evt) => {
          lastStepRef.current = null;
          const { locationX, locationY } = evt.nativeEvent;
          applyTouch(locationX, locationY, false);
        },
        onPanResponderMove: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          applyTouch(locationX, locationY, false);
        },
        onPanResponderRelease: (evt) => {
          const { locationX, locationY } = evt.nativeEvent;
          applyTouch(locationX, locationY, true);
          lastStepRef.current = null;
        }
      }),
    []
  );

  const togglePeriod = (nextPm: boolean): void => {
    if (nextPm === isPm) return;
    onChange(setAlarmTime12h(displayHour, minute, nextPm));
  };

  const nudgeMinute = (delta: number): void => {
    onChange(shiftAlarmTime(time, delta));
  };

  const activeStep = mode === 'hour' ? displayHour % 12 : minute;
  const activeTotal = mode === 'hour' ? 12 : 60;
  const tip = pointForStep(activeStep, activeTotal, HAND_RADIUS);

  return (
    <GlassSurface tone="elevated" intensity={48} style={styles.container}>
      <View style={styles.digitalRow}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select hour"
          onPress={() => {
            setMode('hour');
          }}
          style={[
            styles.timeBox,
            {
              backgroundColor: mode === 'hour' ? colors.primarySoft : colors.card,
              borderColor: mode === 'hour' ? colors.primary : colors.border
            }
          ]}
        >
          <AppText
            variant="display"
            style={[styles.timeDigit, { color: mode === 'hour' ? colors.primary : colors.textPrimary }]}
          >
            {`${displayHour}`.padStart(2, '0')}
          </AppText>
        </Pressable>

        <AppText variant="display" tone="textSecondary" style={styles.colon}>
          :
        </AppText>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Select minute"
          onPress={() => {
            setMode('minute');
          }}
          style={[
            styles.timeBox,
            {
              backgroundColor: mode === 'minute' ? colors.primarySoft : colors.card,
              borderColor: mode === 'minute' ? colors.primary : colors.border
            }
          ]}
        >
          <AppText
            variant="display"
            style={[styles.timeDigit, { color: mode === 'minute' ? colors.primary : colors.textPrimary }]}
          >
            {`${minute}`.padStart(2, '0')}
          </AppText>
        </Pressable>

        <GlassSurface tone="card" intensity={40} style={styles.periodGroup}>
          {(['AM', 'PM'] as const).map((period) => {
            const selected = suffix === period;
            return (
              <Pressable
                key={period}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                onPress={() => togglePeriod(period === 'PM')}
                style={[
                  styles.periodOption,
                  { backgroundColor: selected ? colors.primary : 'transparent' }
                ]}
              >
                <AppText
                  variant="label"
                  style={{ color: selected ? colors.onPrimary : colors.textSecondary }}
                >
                  {period}
                </AppText>
              </Pressable>
            );
          })}
        </GlassSurface>
      </View>

      <GlassSurface tone="card" intensity={48} style={styles.dialWrapper} {...panResponder.panHandlers}>
        <Svg width={DIAL_SIZE} height={DIAL_SIZE}>
          <Circle cx={CENTER} cy={CENTER} r={DIAL_SIZE / 2 - 4} fill={colors.card} stroke={colors.border} strokeWidth={1} />

          {mode === 'minute'
            ? Array.from({ length: 60 }, (_, idx) => {
                const pos = pointForStep(idx, 60, DOT_RADIUS);
                const isMajor = idx % 5 === 0;
                const isSelected = idx === minute;
                return (
                  <Circle
                    key={idx}
                    cx={pos.x}
                    cy={pos.y}
                    r={isSelected ? 3 : isMajor ? 1.8 : 1}
                    fill={isSelected ? colors.primary : colors.textMuted}
                    opacity={isSelected ? 1 : isMajor ? 0.55 : 0.25}
                  />
                );
              })
            : null}

          <Line x1={CENTER} y1={CENTER} x2={tip.x} y2={tip.y} stroke={colors.primary} strokeWidth={2.5} />
          <Circle cx={CENTER} cy={CENTER} r={4.5} fill={colors.primary} />
          <Circle cx={tip.x} cy={tip.y} r={16} fill={colors.primary} />

          {mode === 'hour'
            ? HOURS.map((value, idx) => {
                const pos = pointForStep(idx, 12, LABEL_RADIUS);
                const selected = value === displayHour;
                return (
                  <SvgText
                    key={value}
                    x={pos.x}
                    y={pos.y + 5}
                    textAnchor="middle"
                    fontSize={15}
                    fontFamily={fonts.semibold}
                    fill={selected ? colors.onPrimary : colors.textPrimary}
                  >
                    {value}
                  </SvgText>
                );
              })
            : MINUTE_MARKS.map((value) => {
                const pos = pointForStep(value, 60, LABEL_RADIUS);
                const selected = value === minute;
                return (
                  <SvgText
                    key={value}
                    x={pos.x}
                    y={pos.y + 5}
                    textAnchor="middle"
                    fontSize={14}
                    fontFamily={fonts.semibold}
                    fill={selected ? colors.onPrimary : colors.textPrimary}
                  >
                    {`${value}`.padStart(2, '0')}
                  </SvgText>
                );
              })}
        </Svg>
      </GlassSurface>

      <View style={styles.fineTuneRow}>
        <IconButton icon="remove" label="1 minute earlier" size={30} onPress={() => nudgeMinute(-1)} />
        <AppText variant="caption" tone="textMuted">
          {mode === 'hour' ? 'Tap or drag hour · tap minute above' : 'Tap or drag any minute (00–59)'}
        </AppText>
        <IconButton icon="add" label="1 minute later" size={30} onPress={() => nudgeMinute(1)} />
      </View>
    </GlassSurface>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  digitalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm
  },
  timeBox: {
    minWidth: 66,
    paddingVertical: 6,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.md,
    borderWidth: 1,
    alignItems: 'center'
  },
  timeDigit: {
    fontSize: 30,
    lineHeight: 36,
    fontVariant: ['tabular-nums']
  },
  colon: {
    fontSize: 28,
    lineHeight: 34
  },
  periodGroup: {
    marginLeft: spacing.xs,
    borderRadius: radius.md,
  },
  periodOption: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    alignItems: 'center'
  },
  dialWrapper: {
    width: DIAL_SIZE,
    height: DIAL_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.pill
  },
  fineTuneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm
  }
});
