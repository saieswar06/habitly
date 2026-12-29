import { Circle, G, Line, Path, Rect } from 'react-native-svg';
import type { ThemeColors } from '../../../theme/tokens';

export interface LayerProps {
  colors: ThemeColors;
  dark: boolean;
}

// Today: concentric progress rings with one arc filling, plus a consistency
// dot rail along the bottom.
export function TodayLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  return (
    <>
      <G fill="none" strokeLinecap="round">
        <Circle cx={330} cy={120} r={110} stroke={colors.primary} strokeWidth={9} opacity={0.09 * dim} />
        <Circle cx={330} cy={120} r={84} stroke={colors.sage} strokeWidth={7} opacity={0.11 * dim} />
        <Circle cx={330} cy={120} r={58} stroke={colors.mint} strokeWidth={5} opacity={0.13 * dim} />
        <Path
          d="M 330 10 A 110 110 0 0 1 440 120"
          stroke={colors.primary}
          strokeWidth={9}
          opacity={0.2 * dim}
        />
        <Path
          d="M 330 36 A 84 84 0 0 1 414 120"
          stroke={colors.sage}
          strokeWidth={7}
          opacity={0.22 * dim}
        />
      </G>
      <G>
        {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((index) => (
          <Circle
            key={`rail-${index}`}
            cx={26 + index * 22}
            cy={742}
            r={index < 5 ? 5 : 3.5}
            fill={index < 5 ? colors.primary : colors.sage}
            opacity={(index < 5 ? 0.26 : 0.13) * dim}
          />
        ))}
        <Line
          x1={26}
          y1={742}
          x2={114}
          y2={742}
          stroke={colors.primary}
          strokeWidth={1.5}
          opacity={0.18 * dim}
        />
      </G>
    </>
  );
}

// Calendar: faint month grid of rounded cells with a week tick line.
export function CalendarLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  const cols = 7;
  const rows = 5;
  const cell = 34;
  const gap = 8;
  const originX = 400 - (cols * cell + (cols - 1) * gap) - 18;
  const originY = 64;
  return (
    <>
      <G>
        {Array.from({ length: rows }, (_, row) =>
          Array.from({ length: cols }, (_, col) => {
            const filled = row * cols + col < 19;
            return (
              <Rect
                key={`cell-${row}-${col}`}
                x={originX + col * (cell + gap)}
                y={originY + row * (cell + gap)}
                width={cell}
                height={cell}
                rx={9}
                fill={filled ? colors.primary : colors.sage}
                opacity={(filled ? 0.1 : 0.05) * dim}
              />
            );
          })
        )}
      </G>
      <G strokeLinecap="round">
        {[0, 1, 2, 3, 4, 5, 6].map((col) => (
          <Line
            key={`tick-${col}`}
            x1={originX + col * (cell + gap) + cell / 2}
            y1={originY - 14}
            x2={originX + col * (cell + gap) + cell / 2}
            y2={originY - 6}
            stroke={colors.primary}
            strokeWidth={2}
            opacity={0.16 * dim}
          />
        ))}
      </G>
      <Circle cx={40} cy={730} r={54} fill="none" stroke={colors.sage} strokeWidth={6} opacity={0.1 * dim} />
    </>
  );
}

// Trends: connected rising dot-line with milestone diamonds and a progress arc.
export function TrendsLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  const points = [
    { x: 30, y: 700 },
    { x: 92, y: 660 },
    { x: 154, y: 672 },
    { x: 216, y: 610 },
    { x: 278, y: 560 },
    { x: 340, y: 500 }
  ];
  const lineD = points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  return (
    <>
      <Path d={lineD} fill="none" stroke={colors.primary} strokeWidth={2.5} opacity={0.22 * dim} />
      <G>
        {points.map((p, index) => {
          const milestone = index === 3 || index === 5;
          return (
            <Circle
              key={`pt-${index}`}
              cx={p.x}
              cy={p.y}
              r={milestone ? 7 : 4.5}
              fill={milestone ? colors.primary : colors.sage}
              opacity={(milestone ? 0.3 : 0.18) * dim}
            />
          );
        })}
      </G>
      <G fill={colors.primary} opacity={0.2 * dim}>
        <Path d="M 216 596 l 9 14 l -9 14 l -9 -14 Z" />
        <Path d="M 340 486 l 9 14 l -9 14 l -9 -14 Z" />
      </G>
      <G fill="none" strokeLinecap="round">
        <Circle cx={330} cy={130} r={72} stroke={colors.sage} strokeWidth={7} opacity={0.1 * dim} />
        <Path d="M 330 58 A 72 72 0 0 1 402 130" stroke={colors.primary} strokeWidth={7} opacity={0.2 * dim} />
      </G>
    </>
  );
}

// Settings: minimal geometry — thin circles, diagonal lines and plus marks.
export function SettingsLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  return (
    <>
      <G fill="none" strokeLinecap="round">
        <Circle cx={352} cy={96} r={64} stroke={colors.primary} strokeWidth={2} opacity={0.12 * dim} />
        <Circle cx={352} cy={96} r={40} stroke={colors.sage} strokeWidth={1.5} opacity={0.12 * dim} />
        <Line x1={-20} y1={210} x2={190} y2={0} stroke={colors.primary} strokeWidth={1.5} opacity={0.1 * dim} />
        <Line x1={-20} y1={244} x2={224} y2={0} stroke={colors.sage} strokeWidth={1.5} opacity={0.09 * dim} />
        <Line x1={210} y1={800} x2={420} y2={590} stroke={colors.primary} strokeWidth={1.5} opacity={0.1 * dim} />
      </G>
      <G stroke={colors.primary} strokeWidth={2} strokeLinecap="round" opacity={0.14 * dim}>
        <Line x1={52} y1={640} x2={52} y2={664} />
        <Line x1={40} y1={652} x2={64} y2={652} />
        <Line x1={96} y1={700} x2={96} y2={724} />
        <Line x1={84} y1={712} x2={108} y2={712} />
      </G>
    </>
  );
}

// Detail: vertical timeline with milestone nodes and completion ticks.
export function DetailLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  const nodes = [140, 260, 380, 500, 620];
  return (
    <>
      <Line
        x1={352}
        y1={100}
        x2={352}
        y2={700}
        stroke={colors.primary}
        strokeWidth={2}
        opacity={0.14 * dim}
      />
      <G>
        {nodes.map((y, index) => {
          const reached = index < 3;
          return (
            <Circle
              key={`node-${index}`}
              cx={352}
              cy={y}
              r={reached ? 7 : 5}
              fill={reached ? colors.primary : colors.sage}
              opacity={(reached ? 0.26 : 0.12) * dim}
            />
          );
        })}
      </G>
      <G fill="none" stroke={colors.primary} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.24 * dim}>
        <Path d="M 344 254 l 6 7 l 12 -14" />
        <Path d="M 344 374 l 6 7 l 12 -14" />
      </G>
      <Circle cx={60} cy={110} r={46} fill="none" stroke={colors.sage} strokeWidth={5} opacity={0.1 * dim} />
    </>
  );
}

// Form: distraction-free — a single thin arc and a soft glow.
export function FormLayer({ colors, dark }: LayerProps) {
  const dim = dark ? 0.75 : 1;
  return (
    <>
      <G fill="none" strokeLinecap="round">
        <Circle cx={200} cy={-40} r={150} stroke={colors.primary} strokeWidth={2} opacity={0.12 * dim} />
        <Path d="M 50 -40 A 150 150 0 0 1 350 -40" stroke={colors.primary} strokeWidth={3} opacity={0.18 * dim} />
      </G>
      <Circle cx={340} cy={760} r={90} fill={colors.ambient} opacity={0.4} />
    </>
  );
}

// Ringing: immersive dark surface with a large clock-face ring behind the time.
export function RingingLayer({ colors, dark }: LayerProps) {
  const ring = dark ? 'rgba(255,255,255,0.16)' : mixToRgba(colors.primaryDeep, 0.35);
  const ticks = Array.from({ length: 12 }, (_, index) => {
    const angle = (index * 30 * Math.PI) / 180;
    const inner = 128;
    const outer = index % 3 === 0 ? 148 : 140;
    return {
      x1: 200 + Math.sin(angle) * inner,
      y1: 300 - Math.cos(angle) * inner,
      x2: 200 + Math.sin(angle) * outer,
      y2: 300 - Math.cos(angle) * outer
    };
  });
  return (
    <>
      <G fill="none" strokeLinecap="round">
        <Circle cx={200} cy={300} r={158} stroke={ring} strokeWidth={2.5} opacity={0.5} />
        <Circle cx={200} cy={300} r={186} stroke={ring} strokeWidth={1.5} opacity={0.28} />
        <Path
          d="M 200 142 A 158 158 0 0 1 358 300"
          stroke={colors.primary}
          strokeWidth={3}
          opacity={0.4}
        />
      </G>
      <G stroke={ring} strokeLinecap="round" opacity={0.55}>
        {ticks.map((tick, index) => (
          <Line
            key={`tick-${index}`}
            x1={tick.x1}
            y1={tick.y1}
            x2={tick.x2}
            y2={tick.y2}
            strokeWidth={index % 3 === 0 ? 3 : 1.5}
          />
        ))}
      </G>
      <Circle cx={52} cy={742} r={110} fill={colors.primary} opacity={0.08} />
      <Circle cx={368} cy={90} r={80} fill={colors.primary} opacity={0.06} />
    </>
  );
}

function mixToRgba(hex: string, alpha: number): string {
  const r = Number.parseInt(hex.slice(1, 3), 16);
  const g = Number.parseInt(hex.slice(3, 5), 16);
  const b = Number.parseInt(hex.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
