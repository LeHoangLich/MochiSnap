/**
 * MochiSnap — Script sinh bộ 6 khung PNG trong suốt thực thụ cho cả 4 bố cục (24 file PNG)
 * Chạy bằng Node.js thuần (không cần thư viện ngoài): node scripts/generate-frames.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { LAYOUTS, LAYOUT_ORDER } from '../js/constants.js';

const OUT_DIR = path.resolve(process.cwd(), 'assets', 'frames');
fs.mkdirSync(OUT_DIR, { recursive: true });

// --- Minimal Pure-Node PNG Encoder (RGBA 8-bit) ---
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function encodePNG(width, height, rgba) {
  const stride = width * 4;
  const raw = Buffer.alloc((stride + 1) * height);
  for (let y = 0; y < height; y++) {
    const rowStart = y * (stride + 1);
    raw[rowStart] = 0; // Filter None
    rgba.copy(raw, rowStart + 1, y * stride, (y + 1) * stride);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw, { level: 6 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

// --- Software Rasterizer Helpers ---
function hexToRgb(hex) {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function blendPixel(buf, width, height, x, y, r, g, b, a = 255) {
  const ix = Math.round(x);
  const iy = Math.round(y);
  if (ix < 0 || ix >= width || iy < 0 || iy >= height || a <= 0) return;
  const idx = (iy * width + ix) * 4;
  if (a >= 255 || buf[idx + 3] === 0) {
    buf[idx] = r;
    buf[idx + 1] = g;
    buf[idx + 2] = b;
    buf[idx + 3] = a;
    return;
  }
  const alpha = a / 255;
  const inv = 1 - alpha;
  buf[idx] = Math.round(r * alpha + buf[idx] * inv);
  buf[idx + 1] = Math.round(g * alpha + buf[idx + 1] * inv);
  buf[idx + 2] = Math.round(b * alpha + buf[idx + 2] * inv);
  buf[idx + 3] = Math.min(255, Math.round(a + buf[idx + 3] * inv));
}

function drawCircle(buf, w, h, cx, cy, radius, rgb, alpha = 255) {
  const [r, g, b] = rgb;
  const x0 = Math.max(0, Math.floor(cx - radius - 1));
  const x1 = Math.min(w - 1, Math.ceil(cx + radius + 1));
  const y0 = Math.max(0, Math.floor(cy - radius - 1));
  const y1 = Math.min(h - 1, Math.ceil(cy + radius + 1));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const d = Math.hypot(x - cx, y - cy);
      if (d <= radius - 0.5) {
        blendPixel(buf, w, h, x, y, r, g, b, alpha);
      } else if (d < radius + 0.5) {
        blendPixel(buf, w, h, x, y, r, g, b, Math.round(alpha * (radius + 0.5 - d)));
      }
    }
  }
}

function drawRoundedRectFill(buf, w, h, rx, ry, rw, rh, rad, rgb, alpha = 255) {
  const [r, g, b] = rgb;
  const x0 = Math.max(0, Math.floor(rx));
  const x1 = Math.min(w - 1, Math.ceil(rx + rw));
  const y0 = Math.max(0, Math.floor(ry));
  const y1 = Math.min(h - 1, Math.ceil(ry + rh));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = Math.max(rx + rad - x, 0, x - (rx + rw - rad));
      const dy = Math.max(ry + rad - y, 0, y - (ry + rh - rad));
      const d = Math.hypot(dx, dy);
      if (d <= rad) {
        blendPixel(buf, w, h, x, y, r, g, b, alpha);
      }
    }
  }
}

function drawFourPointStar(buf, w, h, cx, cy, size, rgb, alpha = 255) {
  const [r, g, b] = rgb;
  const x0 = Math.max(0, Math.floor(cx - size));
  const x1 = Math.min(w - 1, Math.ceil(cx + size));
  const y0 = Math.max(0, Math.floor(cy - size));
  const y1 = Math.min(h - 1, Math.ceil(cy + size));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = Math.abs(x - cx) / size;
      const ny = Math.abs(y - cy) / size;
      if (Math.pow(nx, 0.55) + Math.pow(ny, 0.55) <= 1.0) {
        blendPixel(buf, w, h, x, y, r, g, b, alpha);
      }
    }
  }
}

function drawHeart(buf, w, h, cx, cy, size, rgb, alpha = 255) {
  const [r, g, b] = rgb;
  const x0 = Math.max(0, Math.floor(cx - size * 1.3));
  const x1 = Math.min(w - 1, Math.ceil(cx + size * 1.3));
  const y0 = Math.max(0, Math.floor(cy - size * 1.3));
  const y1 = Math.min(h - 1, Math.ceil(cy + size * 1.3));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / size;
      const ny = -(y - cy) / size;
      const eq = Math.pow(nx * nx + ny * ny - 1, 3) - nx * nx * ny * ny * ny;
      if (eq <= 0) {
        blendPixel(buf, w, h, x, y, r, g, b, alpha);
      }
    }
  }
}

function drawSlotStroke(buf, w, h, slot, slotW, slotH, rad, thickness, rgb, alpha = 255) {
  const [r, g, b] = rgb;
  const pad = thickness + 2;
  const x0 = Math.max(0, Math.floor(slot.x - pad));
  const x1 = Math.min(w - 1, Math.ceil(slot.x + slotW + pad));
  const y0 = Math.max(0, Math.floor(slot.y - pad));
  const y1 = Math.min(h - 1, Math.ceil(slot.y + slotH + pad));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = Math.max(slot.x + rad - x, 0, x - (slot.x + slotW - rad));
      const dy = Math.max(slot.y + rad - y, 0, y - (slot.y + slotH - rad));
      const dist = Math.hypot(dx, dy) - rad;
      if (dist >= 0 && dist <= thickness) {
        blendPixel(buf, w, h, x, y, r, g, b, alpha);
      }
    }
  }
}

function punchTransparentSlots(buf, w, h, layout) {
  const { slotW, slotH, radius, slots } = layout;
  for (const slot of slots) {
    const x0 = Math.max(0, Math.floor(slot.x));
    const x1 = Math.min(w - 1, Math.ceil(slot.x + slotW));
    const y0 = Math.max(0, Math.floor(slot.y));
    const y1 = Math.min(h - 1, Math.ceil(slot.y + slotH));

    for (let y = y0; y <= y1; y++) {
      for (let x = x0; x <= x1; x++) {
        const dx = Math.max(slot.x + radius - x, 0, x - (slot.x + slotW - radius));
        const dy = Math.max(slot.y + radius - y, 0, y - (slot.y + slotH - radius));
        const d = Math.hypot(dx, dy);
        const idx = (y * w + x) * 4;
        if (d <= radius - 0.7) {
          buf[idx + 3] = 0;
        } else if (d < radius + 0.7) {
          const keep = (d - (radius - 0.7)) / 1.4;
          buf[idx + 3] = Math.round(buf[idx + 3] * keep);
        }
      }
    }
  }
}

const FRAME_THEMES = [
  {
    id: 'mochi-strawberry',
    name: 'Mochi Dâu Kem',
    badge: '🍓',
    accent: '#FF8FAB',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const base = hexToRgb('#FFD9E6');
      for (let i = 0; i < w * h; i++) {
        buf[i * 4] = base[0];
        buf[i * 4 + 1] = base[1];
        buf[i * 4 + 2] = base[2];
        buf[i * 4 + 3] = 255;
      }
      // Chấm bi dâu nhẹ quanh viền
      const dot = hexToRgb('#FF9EB5');
      for (let y = 20; y < h; y += 52) {
        drawCircle(buf, w, h, 20, y, 7, dot, 220);
        drawCircle(buf, w, h, w - 20, y + 24, 7, dot, 220);
      }
      // Viền trắng kem quanh mỗi ô ảnh
      const white = hexToRgb('#FFFFFF');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 8, white, 245);
      });
      // Tim nhỏ ở chân trang
      const berry = hexToRgb('#FF5D8F');
      drawHeart(buf, w, h, 78, h - 85, 16, berry, 220);
      drawHeart(buf, w, h, w - 78, h - 85, 16, berry, 220);
    },
  },
  {
    id: 'matcha-latte',
    name: 'Matcha Latte',
    badge: '🍵',
    accent: '#74C69D',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const top = hexToRgb('#D9F2E3');
      const bot = hexToRgb('#F6FBF2');
      for (let y = 0; y < h; y++) {
        const t = y / Math.max(1, h - 1);
        const r = Math.round(top[0] + (bot[0] - top[0]) * t);
        const g = Math.round(top[1] + (bot[1] - top[1]) * t);
        const b = Math.round(top[2] + (bot[2] - top[2]) * t);
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          buf[idx] = r;
          buf[idx + 1] = g;
          buf[idx + 2] = b;
          buf[idx + 3] = 255;
        }
      }
      const leaf = hexToRgb('#74C69D');
      const cream = hexToRgb('#FFFDF7');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 7, cream, 255);
      });
      for (let x = 36; x < w - 24; x += 48) {
        drawCircle(buf, w, h, x, 18, 5.5, leaf, 185);
        drawCircle(buf, w, h, x, h - 18, 5.5, leaf, 185);
      }
      drawFourPointStar(buf, w, h, 82, h - 85, 18, leaf, 230);
      drawFourPointStar(buf, w, h, w - 82, h - 85, 18, leaf, 230);
    },
  },
  {
    id: 'y2k-cyber-star',
    name: 'Y2K Cyber Star',
    badge: '⭐',
    accent: '#B388EB',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const c1 = hexToRgb('#F6C2E8');
      const c2 = hexToRgb('#D5D2FF');
      const c3 = hexToRgb('#C0F2EE');
      for (let y = 0; y < h; y++) {
        const t = y / Math.max(1, h - 1);
        const [a, b, lt] = t < 0.5 ? [c1, c2, t * 2] : [c2, c3, (t - 0.5) * 2];
        const r = Math.round(a[0] + (b[0] - a[0]) * lt);
        const g = Math.round(a[1] + (b[1] - a[1]) * lt);
        const bl = Math.round(a[2] + (b[2] - a[2]) * lt);
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          buf[idx] = r;
          buf[idx + 1] = g;
          buf[idx + 2] = bl;
          buf[idx + 3] = 255;
        }
      }
      const white = hexToRgb('#FFFFFF');
      const starGold = hexToRgb('#FFE066');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 6, white, 240);
      });
      drawFourPointStar(buf, w, h, 26, 26, 18, white, 245);
      drawFourPointStar(buf, w, h, w - 26, 26, 18, white, 245);
      drawFourPointStar(buf, w, h, 86, h - 86, 24, starGold, 250);
      drawFourPointStar(buf, w, h, w - 86, h - 86, 24, starGold, 250);
      drawFourPointStar(buf, w, h, 128, h - 62, 12, white, 240);
      drawFourPointStar(buf, w, h, w - 128, h - 62, 12, white, 240);
    },
  },
  {
    id: 'retro-film-35mm',
    name: 'Retro Film 35mm',
    badge: '🎞️',
    accent: '#2B2529',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const base = hexToRgb('#231F22');
      for (let i = 0; i < w * h; i++) {
        buf[i * 4] = base[0];
        buf[i * 4 + 1] = base[1];
        buf[i * 4 + 2] = base[2];
        buf[i * 4 + 3] = 255;
      }
      // Lỗ cuộn film trắng dọc 2 bên
      const hole = hexToRgb('#F6EFE9');
      for (let y = 26; y < h - 30; y += 54) {
        drawRoundedRectFill(buf, w, h, 9, y, 18, 26, 5, hole, 235);
        drawRoundedRectFill(buf, w, h, w - 27, y, 18, 26, 5, hole, 235);
      }
      // Viền vàng hổ phách mảnh quanh mỗi ô ảnh
      const amber = hexToRgb('#F2BE68');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 4, amber, 215);
      });
    },
  },
  {
    id: 'happy-birthday',
    name: 'Happy Birthday',
    badge: '🎂',
    accent: '#FFD166',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const base = hexToRgb('#FFF4CE');
      for (let i = 0; i < w * h; i++) {
        buf[i * 4] = base[0];
        buf[i * 4 + 1] = base[1];
        buf[i * 4 + 2] = base[2];
        buf[i * 4 + 3] = 255;
      }
      const palette = [
        hexToRgb('#FF8FAB'),
        hexToRgb('#8ECAE6'),
        hexToRgb('#95D5B2'),
        hexToRgb('#CDB4DB'),
        hexToRgb('#FFB703'),
      ];
      // Pháo giấy pastel quanh viền và chân trang
      for (let i = 0; i < 95; i++) {
        const c = palette[i % palette.length];
        const px = (i * 157 + 29) % w;
        const py = (i * 263 + 17) % h;
        if (i % 2 === 0) {
          drawCircle(buf, w, h, px, py, 7 + (i % 4), c, 225);
        } else {
          drawRoundedRectFill(buf, w, h, px, py, 16, 8, 4, c, 225);
        }
      }
      const white = hexToRgb('#FFFFFF');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 7, white, 250);
      });
    },
  },
  {
    id: 'couple-memory',
    name: 'Kỷ Niệm Đôi',
    badge: '💌',
    accent: '#FF758F',
    fill(buf, layout) {
      const { width: w, height: h } = layout;
      const top = hexToRgb('#FFE5EC');
      const bot = hexToRgb('#FFD1DC');
      for (let y = 0; y < h; y++) {
        const t = y / Math.max(1, h - 1);
        const r = Math.round(top[0] + (bot[0] - top[0]) * t);
        const g = Math.round(top[1] + (bot[1] - top[1]) * t);
        const b = Math.round(top[2] + (bot[2] - top[2]) * t);
        for (let x = 0; x < w; x++) {
          const idx = (y * w + x) * 4;
          buf[idx] = r;
          buf[idx + 1] = g;
          buf[idx + 2] = b;
          buf[idx + 3] = 255;
        }
      }
      const rose = hexToRgb('#FF6B8B');
      const white = hexToRgb('#FFFFFF');
      layout.slots.forEach((slot) => {
        drawSlotStroke(buf, w, h, slot, layout.slotW, layout.slotH, layout.radius, 6, white, 255);
      });
      drawHeart(buf, w, h, 26, 26, 11, rose, 230);
      drawHeart(buf, w, h, w - 26, 26, 11, rose, 230);
      drawHeart(buf, w, h, 80, h - 86, 19, rose, 235);
      drawHeart(buf, w, h, w - 80, h - 86, 19, rose, 235);
      drawHeart(buf, w, h, w / 2, 22, 10, rose, 220);
    },
  },
];

const manifest = {
  version: 2,
  frames: [],
};

for (const theme of FRAME_THEMES) {
  const files = {};
  for (const layoutId of LAYOUT_ORDER) {
    const layout = LAYOUTS[layoutId];
    const buf = Buffer.alloc(layout.width * layout.height * 4);
    theme.fill(buf, layout);
    punchTransparentSlots(buf, layout.width, layout.height, layout);

    const filename = `${theme.id}-${layoutId}.png`;
    const filePath = path.join(OUT_DIR, filename);
    fs.writeFileSync(filePath, encodePNG(layout.width, layout.height, buf));
    files[layoutId] = `./assets/frames/${filename}`;
  }
  manifest.frames.push({
    id: theme.id,
    name: theme.name,
    badge: theme.badge,
    accent: theme.accent,
    files,
  });
}

fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`GENERATED_${FRAME_THEMES.length * LAYOUT_ORDER.length}_FRAMES_AND_MANIFEST`);
