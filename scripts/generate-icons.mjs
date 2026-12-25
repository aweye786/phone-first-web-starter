/*
 * Draws the placeholder app icons and writes them to public/icons.
 * Needs no dependencies. Run with `npm run icons`, or replace the PNG files with
 * your own artwork at the same sizes.
 */
import { Buffer } from 'node:buffer';
import { mkdirSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { crc32, deflateSync } from 'node:zlib';

const BLUE = [27, 90, 196];
const WHITE = [255, 255, 255];
const OUTPUT = new URL('../public/icons/', import.meta.url);

/** How much of the pixel at (x, y) a rounded rectangle covers, from 0 to 1. */
function coverage(x, y, { left, top, width, height, radius }) {
  const dx = Math.abs(x - (left + width / 2)) - (width / 2 - radius);
  const dy = Math.abs(y - (top + height / 2)) - (height / 2 - radius);
  const distance =
    Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - radius;
  return Math.min(Math.max(0.5 - distance, 0), 1);
}

/** A phone outline on a blue square. Positions are fractions of the icon size. */
function draw(size, cornerRadius) {
  const box = (left, top, width, height, radius) => ({
    left: left * size,
    top: top * size,
    width: width * size,
    height: height * size,
    radius: radius * size,
  });
  // The phone stays inside the central 80% that maskable icons must preserve.
  const layers = [
    { shape: box(0.31, 0.2, 0.38, 0.6, 0.07), colour: WHITE },
    { shape: box(0.345, 0.27, 0.31, 0.43, 0.015), colour: BLUE },
    { shape: box(0.43, 0.735, 0.14, 0.022, 0.011), colour: BLUE },
  ];
  const background = box(0, 0, 1, 1, cornerRadius);

  // Each row starts with a zero byte: the PNG "no filter" marker.
  const pixels = Buffer.alloc(size * (size * 4 + 1));
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      let colour = BLUE;
      for (const layer of layers) {
        const amount = coverage(x + 0.5, y + 0.5, layer.shape);
        colour = colour.map((channel, i) => channel + (layer.colour[i] - channel) * amount);
      }
      const alpha = cornerRadius === 0 ? 1 : coverage(x + 0.5, y + 0.5, background);
      pixels.set(
        [...colour, alpha * 255].map((value) => Math.round(value)),
        y * (size * 4 + 1) + 1 + x * 4,
      );
    }
  }
  return pixels;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, checksum]);
}

function png(size, cornerRadius) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 6, 0, 0, 0], 8); // 8-bit RGBA

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(draw(size, cornerRadius), { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync(OUTPUT, { recursive: true });

// Maskable and Apple icons are full squares: the operating system crops them.
const icons = [
  ['icon-192.png', 192, 0.18],
  ['icon-512.png', 512, 0.18],
  ['icon-maskable-512.png', 512, 0],
  ['apple-touch-icon.png', 180, 0],
];
for (const [name, size, cornerRadius] of icons) {
  writeFileSync(new URL(name, OUTPUT), png(size, cornerRadius));
}
