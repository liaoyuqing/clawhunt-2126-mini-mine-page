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
 * Describe whether a point is inside the glyph of the given tab bar icon.
 *
 * Coordinates are normalised to 0..1 so the same definition works for any icon size.
 *
 * @param {string} glyph icon name, "home" or "user"
 * @param {number} x horizontal position in 0..1
 * @param {number} y vertical position in 0..1
 */
function inGlyph(glyph, x, y) {
  if (glyph === 'home') {
    const inRoof = y >= 0.14 && y <= 0.48 && Math.abs(x - 0.5) <= (y - 0.14) * 0.92;
    const inBody = y > 0.44 && y <= 0.86 && Math.abs(x - 0.5) <= 0.27;
    const inDoor = y > 0.62 && y <= 0.86 && Math.abs(x - 0.5) <= 0.1;
    return (inRoof || inBody) && !inDoor;
  }
  const inHead = Math.hypot(x - 0.5, y - 0.3) <= 0.16;
  const shoulders = Math.hypot((x - 0.5) / 0.31, (y - 0.92) / 0.34) <= 1 && y < 0.9;
  return inHead || shoulders;
}

/**
 * Draw a tab bar icon: a transparent canvas with the glyph painted in the given colour.
 *
 * The glyph is sampled 4x4 times per pixel and averaged, which gives smooth edges at the
 * 81px source size that the tab bar renders at roughly 27px.
 *
 * @param {number} size edge length in pixels
 * @param {number[]} rgb glyph colour
 * @param {string} glyph icon name, "home" or "user"
 */
function drawIcon(size, rgb, glyph) {
  const rgba = Buffer.alloc(size * size * 4, 0);
  const [r, g, b] = rgb;
  const samples = 4;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let hits = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = (x + (sx + 0.5) / samples) / size;
          const py = (y + (sy + 0.5) / samples) / size;
          if (inGlyph(glyph, px, py)) {
            hits += 1;
          }
        }
      }
      if (hits === 0) {
        continue;
      }
      const i = (y * size + x) * 4;
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = Math.round((hits / (samples * samples)) * 255);
    }
  }
  return encodePng(size, size, rgba);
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

