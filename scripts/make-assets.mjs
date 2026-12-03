/**
 * Generate the demo image assets of the mini program.
 *
 * The demo needs a small avatar image and the four tab bar icons. They are generated
 * here with a tiny PNG encoder so that the repository stays free of binary blobs that
 * nobody can regenerate.
 *
 * Usage: node scripts/make-assets.mjs
 */
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ASSETS = join(ROOT, 'miniprogram', 'assets');

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

/**
 * Encode an RGBA pixel buffer into a PNG.
 *
 * @param {number} width image width
 * @param {number} height image height
 * @param {Buffer} rgba pixel data, width * height * 4 bytes
 */
function encodePng(width, height, rgba) {
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    raw[y * (width * 4 + 1)] = 0;
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/**
 * Draw a solid rounded square with a simple glyph.
 *
 * @param {number} size edge length in pixels
 * @param {number[]} rgb fill colour of the glyph area
 */
function drawIcon(size, rgb, glyph) {
  const rgba = Buffer.alloc(size * size * 4, 0);
  const [r, g, b] = rgb;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = 255;
    }
  }
  // Punch a light glyph into the middle so the icon is visible in the tab bar.
  const light = [255, 255, 255];
  const s = size;
  const half = Math.floor(s / 2);
  for (let y = 0; y < s; y += 1) {
    for (let x = 0; x < s; x += 1) {
      const dx = x - half + 0.5;
      const dy = y - half + 0.5;
      let hit = false;
      if (glyph === 'home') {
        hit = dy < -s * 0.08 && Math.abs(dx) < s * 0.3 - dy * 0.6;
      } else if (glyph === 'user') {
        hit = dy < -s * 0.08 && Math.abs(dx) < s * 0.18;
      } else {
        hit = dy > -s * 0.05 && dy < s * 0.28 && Math.abs(dx) < s * 0.2;
      }
      if (hit) {
        const i = (y * s + x) * 4;
        rgba[i] = light[0];
        rgba[i + 1] = light[1];
        rgba[i + 2] = light[2];
      }
    }
  }
  return encodePng(s, s, rgba);
}

/** Draw the round demo avatar. */
function drawAvatar(size) {
  const rgba = Buffer.alloc(size * size * 4, 0);
  const center = (size - 1) / 2;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const i = (y * size + x) * 4;
      const inside = Math.hypot(x - center, y - center) <= size / 2;
      if (!inside) {
        continue;
      }
      const headR = size * 0.17;
      const headCy = size * 0.36;
      const inHead = Math.hypot(x - center, y - headCy) <= headR;
      const inBody = y > headCy + headR * 0.9 && y < size * 0.86 && Math.abs(x - center) < size * 0.26;
      if (inHead || inBody) {
        rgba[i] = 255;
        rgba[i + 1] = 255;
        rgba[i + 2] = 255;
        rgba[i + 3] = 255;
      } else {
        rgba[i] = 0x00;
        rgba[i + 1] = 0x52;
        rgba[i + 2] = 0xd9;
        rgba[i + 3] = 255;
      }
    }
  }
  return encodePng(size, size, rgba);
}

mkdirSync(ASSETS, { recursive: true });

const outputs = [
  ['avatar.png', drawAvatar(96)],
  ['tab-home.png', drawIcon(81, [0x8a, 0x8f, 0x99], 'home')],
  ['tab-home-active.png', drawIcon(81, [0x00, 0x52, 0xd9], 'home')],
  ['tab-mine.png', drawIcon(81, [0x8a, 0x8f, 0x99], 'user')],
  ['tab-mine-active.png', drawIcon(81, [0x00, 0x52, 0xd9], 'user')],
];

for (const [name, buf] of outputs) {
  writeFileSync(join(ASSETS, name), buf);
  console.log('[make-assets] wrote ' + name + ' (' + buf.length + ' bytes)');
}

