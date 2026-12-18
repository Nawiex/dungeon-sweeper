import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { deflateSync } from 'node:zlib';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ICONS_DIR = resolve(__dirname, '..', 'public', 'assets', 'icons');
mkdirSync(ICONS_DIR, { recursive: true });

// Minimal pure-Node RGBA PNG encoder (zero external dependencies)
const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodePng(width, height, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const compressed = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

function clampByte(v) {
  return Math.max(0, Math.min(255, Math.round(v)));
}

function blendPixel(buf, width, x, y, r, g, b, a) {
  if (x < 0 || y < 0 || x >= width || y >= width || a <= 0) return;
  const idx = (y * width + x) * 4;
  const alpha = Math.min(1, a);
  const inv = 1 - alpha;
  buf[idx] = clampByte(r * alpha + buf[idx] * inv);
  buf[idx + 1] = clampByte(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = clampByte(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = 255;
}

/**
 * Generates a crisp Kurzgesagt-styled Dungeon Sweeper app icon (dark indigo tile +
 * glowing cyan/violet rune portal + warm gold accent corners).
 */
function renderDungeonIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const cx = size / 2;
  const cy = size / 2;
  const maxR = size * 0.5;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - cx) / maxR;
      const dy = (y + 0.5 - cy) / maxR;
      const dist = Math.hypot(dx, dy);

      // Deep Kurzgesagt indigo-violet radial background
      const grad = Math.max(0, 1 - dist * 0.82);
      const baseR = 11 + grad * 24;
      const baseG = 12 + grad * 20;
      const baseB = 38 + grad * 52;

      const idx = (y * size + x) * 4;
      rgba[idx] = clampByte(baseR);
      rgba[idx + 1] = clampByte(baseG);
      rgba[idx + 2] = clampByte(baseB);
      rgba[idx + 3] = 255;

      // Soft cyan portal aura
      if (dist < 0.78) {
        const aura = Math.pow(Math.max(0, 1 - dist / 0.78), 2.1) * 0.42;
        blendPixel(rgba, size, x, y, 56, 228, 255, aura);
      }

      // Rounded dungeon stone tile frame (beveled)
      const adx = Math.abs(dx);
      const ady = Math.abs(dy);
      const boxOuter = Math.max(adx - 0.56, ady - 0.56);
      const boxDist =
        boxOuter > 0 ? Math.hypot(Math.max(0, adx - 0.56), Math.max(0, ady - 0.56)) : boxOuter;
      const tileEdge = boxDist - 0.16; // corner radius 0.16

      if (tileEdge <= 0) {
        const bevel = Math.min(1, -tileEdge * 18);
        blendPixel(rgba, size, x, y, 26, 33, 74, 0.94 * bevel);
        // Subtle inner rim highlight
        if (tileEdge > -0.055) {
          blendPixel(rgba, size, x, y, 103, 232, 249, 0.75);
        }
      }

      // Outer geometric rune diamond (violet)
      const manhattan = adx + ady;
      if (manhattan < 0.52 && manhattan > 0.42) {
        blendPixel(rgba, size, x, y, 192, 132, 252, 0.95);
      } else if (manhattan <= 0.42) {
        blendPixel(rgba, size, x, y, 139, 92, 246, 0.24);
      }

      // Glowing EXIT portal core (cyan ring + white star core)
      if (dist < 0.26) {
        const ring = Math.max(0, 1 - Math.abs(dist - 0.21) / 0.055);
        if (ring > 0) blendPixel(rgba, size, x, y, 56, 228, 255, ring * 0.96);
        if (dist < 0.16) {
          const core = Math.pow(1 - dist / 0.16, 1.3);
          blendPixel(rgba, size, x, y, 245, 252, 255, core);
        }
      }

      // 3 miniature signal dots in top-left/top-right/bottom-left corners (Red / Gold / Emerald)
      const dots = [
        { ox: -0.48, oy: -0.48, r: 255, g: 59, b: 107 },
        { ox: 0.48, oy: -0.48, r: 255, g: 216, b: 77 },
        { ox: -0.48, oy: 0.48, r: 44, g: 234, b: 163 },
        { ox: 0.48, oy: 0.48, r: 56, g: 228, b: 255 },
      ];
      for (const dot of dots) {
        const dd = Math.hypot(dx - dot.ox, dy - dot.oy);
        if (dd < 0.085) {
          const a = Math.min(1, (0.085 - dd) * 32);
          blendPixel(rgba, size, x, y, dot.r, dot.g, dot.b, a);
        }
      }
    }
  }

  return encodePng(size, size, rgba);
}

for (const size of [192, 512]) {
  const png = renderDungeonIcon(size);
  writeFileSync(resolve(ICONS_DIR, `icon-${size}.png`), png);
  console.log(`Generated public/assets/icons/icon-${size}.png (${png.length} bytes)`);
}

const svgIcon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <defs>
    <radialGradient id="bg" cx="50%" cy="48%" r="60%">
      <stop offset="0%" stop-color="#23255c"/>
      <stop offset="100%" stop-color="#09081d"/>
    </radialGradient>
    <radialGradient id="portal" cx="50%" cy="50%" r="50%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="48%" stop-color="#38e4ff"/>
      <stop offset="100%" stop-color="#0284c7" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="512" height="512" rx="96" fill="url(#bg)"/>
  <rect x="74" y="74" width="364" height="364" rx="64" fill="#182048" stroke="#67e8f9" stroke-width="14"/>
  <polygon points="256,124 388,256 256,388 124,256" fill="rgba(168,85,247,0.22)" stroke="#c084fc" stroke-width="18" stroke-linejoin="round"/>
  <circle cx="256" cy="256" r="88" fill="url(#portal)"/>
  <circle cx="256" cy="256" r="34" fill="#ffffff"/>
  <circle cx="132" cy="132" r="20" fill="#ff3b6b"/>
  <circle cx="380" cy="132" r="20" fill="#ffd84d"/>
  <circle cx="132" cy="380" r="20" fill="#2ceaa3"/>
  <circle cx="380" cy="380" r="20" fill="#38e4ff"/>
</svg>
`;
writeFileSync(resolve(ICONS_DIR, 'icon.svg'), svgIcon, 'utf8');
console.log('Generated public/assets/icons/icon.svg');
