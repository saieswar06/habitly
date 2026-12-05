import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const OUT_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'assets');

const PRIMARY = [0x1d, 0xb9, 0x54];
const TEAL = [0x17, 0x8a, 0xa8];
const CHECK = [0xf4, 0xff, 0xf7];
const DARK = [0x10, 0x19, 0x17];
const DEEP_TEAL = [0x0b, 0x1b, 0x20];

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let index = 0; index < 256; index += 1) {
    let value = index;
    for (let bit = 0; bit < 8; bit += 1) {
      value = (value & 1) === 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[index] = value;
  }
  return table;
})();

const clamp01 = (value) => (value < 0 ? 0 : value > 1 ? 1 : value);
const lerp = (from, to, t) => from + (to - from) * t;
const mix = (from, to, t) => [lerp(from[0], to[0], t), lerp(from[1], to[1], t), lerp(from[2], to[2], t)];

function crc32(buffer) {
  let crc = 0xffffffff;
  for (let index = 0; index < buffer.length; index += 1) {
    crc = CRC_TABLE[(crc ^ buffer[index]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length, 0);
  const typeBytes = Buffer.from(type, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBytes, data])), 0);
  return Buffer.concat([length, typeBytes, data, crc]);
}

function encodePng(size, rgba) {
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0;
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return Buffer.concat([
    signature,
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', deflateSync(raw, { level: 9 })),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

function segmentDistance(px, py, ax, ay, bx, by) {
  const pax = px - ax;
  const pay = py - ay;
  const bax = bx - ax;
  const bay = by - ay;
  const projection = clamp01((pax * bax + pay * bay) / (bax * bax + bay * bay));
  return Math.hypot(pax - bax * projection, pay - bay * projection);
}

function renderLogo({ size, fullBleed, markScale }) {
  const rgba = Buffer.alloc(size * size * 4);
  const center = size / 2;
  const feather = Math.max(0.75, (size / 1024) * 1.2);
  const loopRadius = size * markScale * 0.305;
  const loopWidth = size * markScale * 0.085;
  const armStart = [center - loopRadius * 0.55, center + loopRadius * 0.02];
  const elbow = [center - loopRadius * 0.15, center + loopRadius * 0.38];
  const armEnd = [center + loopRadius * 0.65, center - loopRadius * 0.42];
  const strokeRadius = loopWidth * 0.48;

  function blend(base, color, alpha) {
    return [
      color[0] * alpha + base[0] * (1 - alpha),
      color[1] * alpha + base[1] * (1 - alpha),
      color[2] * alpha + base[2] * (1 - alpha)
    ];
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const dx = (px - center) / size;
      const dy = (py - center) / size;
      const glow = Math.exp(-((dx * dx + dy * dy) / 0.075));
      const background = mix(DARK, DEEP_TEAL, clamp01((px + py) / (2 * size)));
      const glowColor = mix(PRIMARY, TEAL, clamp01((px + py) / (2 * size)));
      let color = fullBleed ? blend(background, glowColor, glow * 0.28) : glowColor;
      let alpha = fullBleed ? 1 : glow * 0.1;

      const ringDistance = Math.abs(Math.hypot(px - center, py - center) - loopRadius);
      const ring = clamp01(0.5 - (ringDistance - loopWidth / 2) / feather);
      if (ring > 0) {
        const ringColor = mix(PRIMARY, TEAL, clamp01((py - (center - loopRadius)) / (loopRadius * 2)));
        color = blend(color, ringColor, ring);
        alpha = ring + alpha * (1 - ring);
      }

      const down = clamp01(
        0.5 - (segmentDistance(px, py, armStart[0], armStart[1], elbow[0], elbow[1]) - strokeRadius) / feather
      );
      const up = clamp01(
        0.5 - (segmentDistance(px, py, elbow[0], elbow[1], armEnd[0], armEnd[1]) - strokeRadius) / feather
      );
      const mark = Math.max(down, up);

      if (mark > 0) {
        color = blend(color, CHECK, mark);
        alpha = mark + alpha * (1 - mark);
      }

      const offset = (y * size + x) * 4;
      rgba[offset] = Math.round(color[0]);
      rgba[offset + 1] = Math.round(color[1]);
      rgba[offset + 2] = Math.round(color[2]);
      rgba[offset + 3] = Math.round(alpha * 255);
    }
  }

  return encodePng(size, rgba);
}

const TARGETS = [
  { file: 'icon.png', size: 1024, fullBleed: true, markScale: 1 },
  { file: 'adaptive-icon.png', size: 1024, fullBleed: false, markScale: 0.92 },
  { file: 'splash-icon.png', size: 512, fullBleed: false, markScale: 0.84 },
  { file: 'favicon.png', size: 256, fullBleed: true, markScale: 1 }
];

mkdirSync(OUT_DIR, { recursive: true });

for (const target of TARGETS) {
  const png = renderLogo(target);
  const path = join(OUT_DIR, target.file);
  writeFileSync(path, png);
  console.log(`${target.file} ${target.size}x${target.size} ${Math.round(png.length / 1024)}KB`);
}

