import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets', 'sounds');

const SAMPLE_RATE = 22050;
const MAX_SECONDS = 30;
const PEAK = 0.82;
const TWO_PI = Math.PI * 2;

const semitones = (steps) => 440 * 2 ** (steps / 12);

function createBuffer(seconds) {
  return new Float64Array(Math.round(seconds * SAMPLE_RATE));
}

function strike(buffer, { at, seconds, frequency, gain = 1, partials, curve = 2.5, attack = 0.006, lfo }) {
  const start = Math.round(at * SAMPLE_RATE);
  const length = Math.round(seconds * SAMPLE_RATE);
  const attackSamples = Math.max(1, Math.round(attack * SAMPLE_RATE));

  for (let index = 0; index < length; index += 1) {
    const target = start + index;
    if (target >= buffer.length) break;

    const time = index / SAMPLE_RATE;
    const progress = index / length;
    const fadeIn = index < attackSamples ? index / attackSamples : 1;
    const decay = (1 - progress) ** curve;
    const tremolo = lfo ? 1 - lfo.depth + lfo.depth * Math.sin(TWO_PI * lfo.rate * time) : 1;

    let sample = 0;
    for (const [ratio, weight] of partials) {
      sample += weight * Math.sin(TWO_PI * frequency * ratio * time);
    }

    buffer[target] += sample * gain * fadeIn * decay * tremolo;
  }
}

const BELL = [
  [1, 1],
  [2, 0.42],
  [2.76, 0.24],
  [5.4, 0.08]
];

const BEEP = [
  [1, 1],
  [2, 0.18],
  [3, 0.09]
];

function buildClassic(buffer) {
  for (let repeat = 0; repeat < 4; repeat += 1) {
    const at = repeat * 0.9;
    if (at > buffer.length / SAMPLE_RATE) break;
    strike(buffer, { at, seconds: 0.19, frequency: semitones(15), gain: 0.9, partials: BEEP, curve: 2.2 });
    strike(buffer, { at: at + 0.26, seconds: 0.19, frequency: semitones(15), gain: 0.9, partials: BEEP, curve: 2.2 });
  }
  return buffer;
}

function buildChime(buffer) {
  const melody = [
    [0, 15],
    [0.42, 19],
    [0.84, 22]
  ];
  for (const [at, step] of melody) {
    strike(buffer, { at, seconds: 2.4, frequency: semitones(step), gain: 0.85, partials: BELL, curve: 3.2 });
    strike(buffer, { at: at + 0.02, seconds: 1.6, frequency: semitones(step - 12), gain: 0.22, partials: BELL, curve: 2.8 });
  }
  return buffer;
}

function buildPulse(buffer) {
  for (let index = 0; index < 6; index += 1) {
    const at = index * 0.56;
    if (at > buffer.length / SAMPLE_RATE) break;
    strike(buffer, {
      at,
      seconds: 0.44,
      frequency: semitones(3),
      gain: 0.8,
      partials: BEEP,
      curve: 1.4,
      attack: 0.04,
      lfo: { rate: 6, depth: 0.3 }
    });
  }
  return buffer;
}

function buildSunrise(buffer) {
  const melody = [3, 5, 7, 10, 12, 15];
  melody.forEach((step, index) => {
    strike(buffer, {
      at: index * 0.3,
      seconds: 1.8,
      frequency: semitones(step),
      gain: 0.6,
      partials: BELL,
      curve: 2.6,
      attack: 0.012
    });
  });
  return buffer;
}

function finalize(buffer) {
  let peak = 0;
  for (const sample of buffer) peak = Math.max(peak, Math.abs(sample));

  const scale = peak > 0 ? PEAK / peak : 1;
  const fadeLength = Math.round(0.12 * SAMPLE_RATE);

  for (let index = 0; index < buffer.length; index += 1) {
    const remaining = buffer.length - index;
    const fade = remaining < fadeLength ? remaining / fadeLength : 1;
    buffer[index] = buffer[index] * scale * fade;
  }

  return buffer;
}

function encodeWav(samples) {
  const data = Buffer.alloc(samples.length * 2);
  for (let index = 0; index < samples.length; index += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[index]));
    data.writeInt16LE(Math.round(clamped * 32767), index * 2);
  }

  const header = Buffer.alloc(44);
  header.write('RIFF', 0, 'ascii');
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8, 'ascii');
  header.write('fmt ', 12, 'ascii');
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36, 'ascii');
  header.writeUInt32LE(data.length, 40);

  return Buffer.concat([header, data]);
}

const TARGETS = [
  { file: 'alarm_classic.wav', seconds: 4, build: buildClassic },
  { file: 'alarm_chime.wav', seconds: 3.4, build: buildChime },
  { file: 'alarm_pulse.wav', seconds: 3.3, build: buildPulse },
  { file: 'alarm_sunrise.wav', seconds: 3.6, build: buildSunrise }
];

mkdirSync(OUT_DIR, { recursive: true });

for (const target of TARGETS) {
  if (target.seconds > MAX_SECONDS) {
    throw new Error(`${target.file} is longer than the ${MAX_SECONDS}s notification sound limit.`);
  }

  const samples = finalize(target.build(createBuffer(target.seconds)));
  const wav = encodeWav(samples);
  writeFileSync(join(OUT_DIR, target.file), wav);
  console.log(`${target.file} ${target.seconds.toFixed(1)}s ${Math.round(wav.length / 1024)}KB`);
}
