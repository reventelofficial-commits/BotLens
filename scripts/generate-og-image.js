/**
 * Generates public/images/product.png (1200x630) - a placeholder product image.
 *
 * Facebook ignores SVG for og:image, so we need a PNG. This writes one with only
 * Node built-ins (zlib) so the repo has no image tooling dependency.
 * Replace the output with a real product photo whenever you like.
 *
 *   npm run generate:image
 */
const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');

const W = 1200;
const H = 630;

/** Returns [r,g,b] for pixel (x,y): night-to-amber gradient with a glowing lamp. */
function pixel(x, y) {
  // Background: vertical gradient from deep navy to purple.
  const t = y / H;
  let r = 15 + 40 * t;
  let g = 18 + 10 * t;
  let b = 34 + 50 * t;

  // Warm radial glow from the lamp head.
  const gx = 700, gy = 260;
  const d = Math.hypot(x - gx, y - gy);
  const glow = Math.max(0, 1 - d / 420) ** 2;
  r += 240 * glow; g += 170 * glow; b += 70 * glow;

  // Lamp: base, stem, and head (simple shapes).
  const inBase = Math.hypot((x - 560) / 120, (y - 520) / 22) <= 1;
  const inStem = Math.abs(x - 560 - (520 - y) * 0.45) < 9 && y > 255 && y < 520;
  const inHead = Math.hypot((x - 700) / 110, (y - 250) / 46) <= 1 && y < 262;
  if (inBase || inStem || inHead) { r = 235; g = 238; b = 245; }

  // Desk surface.
  if (y > 540) { r = 52; g = 40; b = 58; }

  return [Math.min(255, r) | 0, Math.min(255, g) | 0, Math.min(255, b) | 0];
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const typeAndData = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(zlib.crc32(typeAndData));
  return Buffer.concat([len, typeAndData, crc]);
}

const raw = Buffer.alloc((W * 3 + 1) * H);
for (let y = 0; y < H; y++) {
  const row = y * (W * 3 + 1);
  raw[row] = 0; // filter type: none
  for (let x = 0; x < W; x++) {
    const [r, g, b] = pixel(x, y);
    raw[row + 1 + x * 3] = r;
    raw[row + 2 + x * 3] = g;
    raw[row + 3 + x * 3] = b;
  }
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0);
ihdr.writeUInt32BE(H, 4);
ihdr[8] = 8;  // bit depth
ihdr[9] = 2;  // colour type: RGB

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', ihdr),
  chunk('IDAT', zlib.deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0)),
]);

const out = path.join(__dirname, '..', 'public', 'images', 'product.png');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, png);
console.log(`Wrote ${out} (${png.length} bytes)`);
