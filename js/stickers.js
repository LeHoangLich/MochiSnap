/**
 * MochiSnap — Kho 16 Sticker SVG sắc nét + Bộ điều khiển kéo thả trực tiếp (Pointer Events)
 */

export const STICKER_PACK = Object.freeze([
  {
    id: 'mochi-happy',
    name: 'Mochi Vui',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><ellipse cx="60" cy="95" rx="36" ry="9" fill="#F5C6D6" opacity=".6"/><path d="M18 70C18 42 33 28 60 28s42 14 42 42c0 18-16 26-42 26S18 88 18 70Z" fill="#FFF" stroke="#4A383A" stroke-width="5"/><path d="M60 28c0-13 13-19 21-12-5 9-13 13-21 12Z" fill="#95D5B2" stroke="#4A383A" stroke-width="4" stroke-linejoin="round"/><ellipse cx="36" cy="69" rx="7" ry="4" fill="#FFB3C6"/><ellipse cx="84" cy="69" rx="7" ry="4" fill="#FFB3C6"/><path d="M40 60q6-8 12 0M68 60q6-8 12 0" stroke="#4A383A" stroke-width="4.5" stroke-linecap="round" fill="none"/><path d="M53 69q7 8 14 0" stroke="#4A383A" stroke-width="4.5" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'mochi-strawberry',
    name: 'Mochi Dâu',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M18 72C18 44 33 30 60 30s42 14 42 42c0 18-16 26-42 26S18 90 18 72Z" fill="#FFE0EA" stroke="#4A383A" stroke-width="5"/><path d="M60 12c-10 0-17 9-14 19 3 7 14 13 14 13s11-6 14-13c3-10-4-19-14-19Z" fill="#FF5D8F" stroke="#4A383A" stroke-width="4"/><circle cx="46" cy="64" r="4.5" fill="#4A383A"/><circle cx="74" cy="64" r="4.5" fill="#4A383A"/><ellipse cx="35" cy="72" rx="7" ry="4" fill="#FF8FAB"/><ellipse cx="85" cy="72" rx="7" ry="4" fill="#FF8FAB"/><path d="M54 71q6 6 12 0" stroke="#4A383A" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'heart-pink',
    name: 'Tim Hồng',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 100C22 76 12 52 18 34c5-14 21-20 34-10 4 3 6 7 8 11 2-4 4-8 8-11 13-10 29-4 34 10 6 18-4 42-42 66Z" fill="#FF7AA2" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M32 38c3-7 11-10 17-6" stroke="#FFF" stroke-width="5" stroke-linecap="round" fill="none" opacity=".8"/></svg>`,
  },
  {
    id: 'pastel-bow',
    name: 'Nơ Pastel',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M56 56L20 30c-8 10-8 38 0 48l36-22Z" fill="#FFB3C6" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M64 56l36-26c8 10 8 38 0 48L64 56Z" fill="#FFB3C6" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M54 64L34 102M66 64l20 38" stroke="#FF8FAB" stroke-width="10" stroke-linecap="round"/><circle cx="60" cy="56" r="12" fill="#FFF" stroke="#4A383A" stroke-width="5"/></svg>`,
  },
  {
    id: 'sparkle-stars',
    name: 'Sao Lấp Lánh',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M54 14l10 30 30 10-30 10-10 30-10-30-30-10 30-10 10-30Z" fill="#FFE066" stroke="#4A383A" stroke-width="4.5" stroke-linejoin="round"/><path d="M92 70l5 14 14 5-14 5-5 14-5-14-14-5 14-5 5-14Z" fill="#FFB3C6" stroke="#4A383A" stroke-width="3.5" stroke-linejoin="round"/></svg>`,
  },
  {
    id: 'strawberry',
    name: 'Dâu Tây',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M60 104C36 92 22 66 28 44c5-16 19-20 32-16 13-4 27 0 32 16 6 22-8 48-32 60Z" fill="#FF6B8B" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M36 32c8-12 24-18 24-18s16 6 24 18c-9-4-17-2-24 4-7-6-15-8-24-4Z" fill="#74C69D" stroke="#4A383A" stroke-width="4.5" stroke-linejoin="round"/><circle cx="46" cy="54" r="3.5" fill="#FFF4CC"/><circle cx="72" cy="52" r="3.5" fill="#FFF4CC"/><circle cx="58" cy="70" r="3.5" fill="#FFF4CC"/><circle cx="45" cy="76" r="3.5" fill="#FFF4CC"/><circle cx="73" cy="76" r="3.5" fill="#FFF4CC"/></svg>`,
  },
  {
    id: 'matcha-cup',
    name: 'Ly Matcha',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M66 14l10 24" stroke="#FF8FAB" stroke-width="7" stroke-linecap="round"/><path d="M30 42h60l-8 60H38l-8-60Z" fill="#B7E4C7" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M34 42h52v18H34Z" fill="#FFF8F0" stroke="#4A383A" stroke-width="4"/><rect x="24" y="34" width="72" height="12" rx="6" fill="#FFF" stroke="#4A383A" stroke-width="4.5"/><circle cx="50" cy="78" r="4" fill="#4A383A"/><circle cx="70" cy="78" r="4" fill="#4A383A"/><path d="M55 85q5 5 10 0" stroke="#4A383A" stroke-width="3.5" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'y2k-glasses',
    name: 'Kính Y2K',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><rect x="10" y="42" width="44" height="30" rx="14" fill="#A0C4FF" stroke="#4A383A" stroke-width="5"/><rect x="66" y="42" width="44" height="30" rx="14" fill="#BDB2FF" stroke="#4A383A" stroke-width="5"/><path d="M54 55h12" stroke="#4A383A" stroke-width="5"/><path d="M20 50l10 12M76 50l10 12" stroke="#FFF" stroke-width="4" stroke-linecap="round" opacity=".85"/></svg>`,
  },
  {
    id: 'crown-gold',
    name: 'Vương Miện',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M18 86L28 36l24 22 8-28 8 28 24-22 10 50H18Z" fill="#FFD166" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><circle cx="28" cy="32" r="6" fill="#FF8FAB" stroke="#4A383A" stroke-width="3.5"/><circle cx="60" cy="24" r="7" fill="#FF8FAB" stroke="#4A383A" stroke-width="3.5"/><circle cx="92" cy="32" r="6" fill="#FF8FAB" stroke="#4A383A" stroke-width="3.5"/></svg>`,
  },
  {
    id: 'butterfly',
    name: 'Bướm Pastel',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><ellipse cx="36" cy="48" rx="24" ry="20" transform="rotate(-18 36 48)" fill="#CDB4DB" stroke="#4A383A" stroke-width="4.5"/><ellipse cx="84" cy="48" rx="24" ry="20" transform="rotate(18 84 48)" fill="#CDB4DB" stroke="#4A383A" stroke-width="4.5"/><ellipse cx="40" cy="76" rx="16" ry="14" transform="rotate(16 40 76)" fill="#FFC8DD" stroke="#4A383A" stroke-width="4.5"/><ellipse cx="80" cy="76" rx="16" ry="14" transform="rotate(-16 80 76)" fill="#FFC8DD" stroke="#4A383A" stroke-width="4.5"/><rect x="55" y="34" width="10" height="52" rx="5" fill="#4A383A"/></svg>`,
  },
  {
    id: 'daisy-flower',
    name: 'Hoa Cúc',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><g fill="#FFF" stroke="#4A383A" stroke-width="4"><ellipse cx="60" cy="26" rx="13" ry="20"/><ellipse cx="60" cy="94" rx="13" ry="20"/><ellipse cx="26" cy="60" rx="20" ry="13"/><ellipse cx="94" cy="60" rx="20" ry="13"/><ellipse cx="36" cy="36" rx="13" ry="18" transform="rotate(-45 36 36)"/><ellipse cx="84" cy="84" rx="13" ry="18" transform="rotate(-45 84 84)"/><ellipse cx="84" cy="36" rx="13" ry="18" transform="rotate(45 84 36)"/><ellipse cx="36" cy="84" rx="13" ry="18" transform="rotate(45 36 84)"/></g><circle cx="60" cy="60" r="18" fill="#FFD166" stroke="#4A383A" stroke-width="4.5"/></svg>`,
  },
  {
    id: 'cloud-smile',
    name: 'Mây Cười',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M32 86h58c13 0 22-8 22-20 0-11-8-19-19-20-3-14-16-24-31-24-16 0-29 11-31 26-11 2-19 10-19 20 0 11 9 18 20 18Z" fill="#E3F2FD" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><circle cx="48" cy="60" r="4" fill="#4A383A"/><circle cx="72" cy="60" r="4" fill="#4A383A"/><path d="M54 68q6 6 12 0" stroke="#4A383A" stroke-width="4" stroke-linecap="round" fill="none"/></svg>`,
  },
  {
    id: 'cat-ears',
    name: 'Tai Mèo',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120"><path d="M12 84L26 24l30 44Z" fill="#FFF" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M22 74l8-32 16 24Z" fill="#FFB3C6"/><path d="M108 84L94 24 64 68Z" fill="#FFF" stroke="#4A383A" stroke-width="5" stroke-linejoin="round"/><path d="M98 74l-8-32-16 24Z" fill="#FFB3C6"/></svg>`,
  },
  {
    id: 'badge-cute',
    name: 'Nhãn Cute!',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 80"><rect x="6" y="10" width="128" height="60" rx="30" fill="#FF8FAB" stroke="#4A383A" stroke-width="5"/><text x="70" y="50" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="30" fill="#FFF">CUTE!</text></svg>`,
  },
  {
    id: 'badge-bestie',
    name: 'Nhãn Bestie',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 150 80"><rect x="6" y="10" width="138" height="60" rx="30" fill="#B7E4C7" stroke="#4A383A" stroke-width="5"/><text x="75" y="50" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="28" fill="#2F5D42">BESTIE ♥</text></svg>`,
  },
  {
    id: 'badge-100',
    name: 'Nhãn 100%',
    svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 140 80"><rect x="6" y="10" width="128" height="60" rx="18" fill="#FFE89E" stroke="#4A383A" stroke-width="5"/><text x="70" y="50" text-anchor="middle" font-family="Quicksand,Nunito,sans-serif" font-weight="700" font-size="29" fill="#5A4244">100% XINH</text></svg>`,
  },
]);

const imageCache = new Map();
// Lưu sticker người dùng tự tải lên CHỈ trong RAM của phiên hiện tại (F5/đóng tab là mất)
const customStickers = new Map();
let customStickerSeq = 1;
let bgRemovalModulePromise = null;

export function getStickerDataUrl(stickerId) {
  if (customStickers.has(stickerId)) {
    return customStickers.get(stickerId).src;
  }
  const item = STICKER_PACK.find((s) => s.id === stickerId);
  if (!item) return '';
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(item.svg)}`;
}

export function getCustomStickers() {
  return Array.from(customStickers.values()).reverse();
}

export function removeCustomSticker(stickerId) {
  customStickers.delete(stickerId);
  imageCache.delete(stickerId);
}

function loadImageFromUrl(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Không thể đọc file ảnh'));
    img.src = url;
  });
}

function resizeSourceToCanvas(source, maxDim = 512) {
  const sw = source.naturalWidth || source.width;
  const sh = source.naturalHeight || source.height;
  const scale = Math.min(1, maxDim / Math.max(sw, sh, 1));
  const w = Math.max(1, Math.round(sw * scale));
  const h = Math.max(1, Math.round(sh * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, 0, 0, w, h);
  return canvas;
}

/**
 * Cắt gọn phần viền trong suốt thừa sau khi tách nền để khung kéo thả ôm sát chủ thể
 */
function trimTransparentCanvas(canvas, pad = 6) {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const data = ctx.getImageData(0, 0, w, h).data;

  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (data[(y * w + x) * 4 + 3] > 18) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return canvas;

  const cropW = maxX - minX + 1;
  const cropH = maxY - minY + 1;
  const out = document.createElement('canvas');
  out.width = cropW + pad * 2;
  out.height = cropH + pad * 2;
  out.getContext('2d').drawImage(canvas, minX, minY, cropW, cropH, pad, pad, cropW, cropH);
  return out;
}

/**
 * Vẽ viền trắng die-cut xung quanh chủ thể cho giống sticker dán thật
 */
function addWhiteStickerOutline(sourceCanvas, thickness = 10) {
  const pad = thickness + 6;
  const w = sourceCanvas.width + pad * 2;
  const h = sourceCanvas.height + pad * 2;

  // Tạo mặt nạ trắng theo kênh alpha của ảnh gốc
  const sil = document.createElement('canvas');
  sil.width = sourceCanvas.width;
  sil.height = sourceCanvas.height;
  const sCtx = sil.getContext('2d');
  sCtx.drawImage(sourceCanvas, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = '#FFFFFF';
  sCtx.fillRect(0, 0, sil.width, sil.height);

  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');

  // Bóng nhẹ dưới lớp viền trắng
  ctx.save();
  ctx.shadowColor = 'rgba(74, 56, 58, 0.22)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  const steps = 16;
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    const dx = Math.cos(angle) * thickness;
    const dy = Math.sin(angle) * thickness;
    ctx.drawImage(sil, pad + dx, pad + dy);
  }
  ctx.restore();

  // Lớp viền trắng mịn không bóng đè lên để sắc nét
  for (let i = 0; i < steps; i++) {
    const angle = (i / steps) * Math.PI * 2;
    ctx.drawImage(sil, pad + Math.cos(angle) * thickness, pad + Math.sin(angle) * thickness);
  }

  ctx.drawImage(sourceCanvas, pad, pad);
  return out;
}

async function runClientBgRemoval(inputBlob, onStatus) {
  onStatus?.('Đang tải mô hình AI tách nền (chỉ lần đầu)...');
  if (!bgRemovalModulePromise) {
    bgRemovalModulePromise = import('https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.5.5/+esm');
  }
  const mod = await bgRemovalModulePromise;
  const removeBackground = mod.removeBackground || mod.default;
  if (typeof removeBackground !== 'function') {
    throw new Error('Không tải được module tách nền AI');
  }

  onStatus?.('Đang tách người/chủ thể khỏi nền trên thiết bị...');
  return removeBackground(inputBlob, {
    model: 'isnet_quint8',
    output: { format: 'image/png', quality: 0.9 },
    progress: (key, current, total) => {
      if (total > 0 && key.includes('fetch')) {
        const pct = Math.min(99, Math.round((current / total) * 100));
        onStatus?.(`Đang tải mô hình AI (${pct}%)...`);
      } else if (key.includes('compute')) {
        onStatus?.('Đang tách chủ thể khỏi nền...');
      }
    },
  });
}

/**
 * Đăng ký ảnh người dùng tải lên thành sticker tạm (chỉ tồn tại trong phiên RAM hiện tại)
 */
export async function registerCustomStickerFromFile(
  file,
  { removeBg = false, whiteOutline = false, onStatus } = {},
) {
  if (!file || !file.type.startsWith('image/')) {
    throw new Error('Vui lòng chọn file ảnh hợp lệ (PNG, JPG, WebP...)');
  }

  let workingBlob = file;
  let bgRemoved = false;
  let fallbackUsed = false;

  // Thu nhỏ trước nếu ảnh quá lớn để AI tách nền nhanh hơn trên điện thoại
  const rawUrl = URL.createObjectURL(file);
  let baseCanvas;
  try {
    const rawImg = await loadImageFromUrl(rawUrl);
    baseCanvas = resizeSourceToCanvas(rawImg, removeBg ? 768 : 512);
  } finally {
    URL.revokeObjectURL(rawUrl);
  }

  if (removeBg) {
    try {
      workingBlob = await new Promise((resolve, reject) => {
        baseCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Blob error'))), 'image/png');
      });
      const cutoutBlob = await runClientBgRemoval(workingBlob, onStatus);
      const cutoutUrl = URL.createObjectURL(cutoutBlob);
      try {
        const cutoutImg = await loadImageFromUrl(cutoutUrl);
        baseCanvas = trimTransparentCanvas(resizeSourceToCanvas(cutoutImg, 512));
        bgRemoved = true;
      } finally {
        URL.revokeObjectURL(cutoutUrl);
      }
    } catch {
      fallbackUsed = true;
      baseCanvas = resizeSourceToCanvas(baseCanvas, 512);
    }
  }

  let finalCanvas = baseCanvas;
  if (whiteOutline) {
    const outlinePx = Math.max(6, Math.round(Math.max(finalCanvas.width, finalCanvas.height) * 0.028));
    finalCanvas = addWhiteStickerOutline(finalCanvas, outlinePx);
  }

  const dataUrl = finalCanvas.toDataURL('image/png');
  const finalImg = await loadImageFromUrl(dataUrl);

  const id = `custom-st-${customStickerSeq++}`;
  const cleanName = (file.name || 'Sticker')
    .replace(/\.[^/.]+$/, '')
    .trim()
    .slice(0, 14) || 'Của bạn';

  const record = { id, name: cleanName, src: dataUrl, isCustom: true };
  customStickers.set(id, record);
  imageCache.set(id, finalImg);

  return { record, bgRemoved, fallbackUsed };
}

/**
 * Tạo sticker chữ tự do kéo thả (dạng PNG nét cao hỗ trợ đầy đủ dấu tiếng Việt)
 */
export async function registerTextSticker({
  text,
  fontFamily = '"Quicksand", "Nunito", sans-serif',
  color = '#4A383A',
  pillBg = 'none',
}) {
  const clean = String(text || '').trim().slice(0, 40);
  if (!clean) throw new Error('Vui lòng nhập nội dung chữ.');

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const fontSize = 54;
  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  const metrics = ctx.measureText(clean);
  const textW = Math.ceil(metrics.width);
  const padX = pillBg === 'none' ? 24 : 36;
  const padY = pillBg === 'none' ? 20 : 22;

  canvas.width = Math.max(120, textW + padX * 2);
  canvas.height = fontSize + padY * 2;

  ctx.font = `700 ${fontSize}px ${fontFamily}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (pillBg !== 'none') {
    const r = canvas.height / 2;
    ctx.fillStyle = pillBg;
    ctx.beginPath();
    ctx.moveTo(r, 4);
    ctx.arcTo(canvas.width - 4, 4, canvas.width - 4, canvas.height - 4, r - 4);
    ctx.arcTo(canvas.width - 4, canvas.height - 4, 4, canvas.height - 4, r - 4);
    ctx.arcTo(4, canvas.height - 4, 4, 4, r - 4);
    ctx.arcTo(4, 4, canvas.width - 4, 4, r - 4);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(74, 56, 58, 0.18)';
    ctx.lineWidth = 4;
    ctx.stroke();
  } else {
    // Viền trắng nhẹ giúp chữ nổi bật trên mọi nền ảnh
    ctx.lineJoin = 'round';
    ctx.lineWidth = 9;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.92)';
    ctx.strokeText(clean, canvas.width / 2, canvas.height / 2 + 2);
  }

  ctx.fillStyle = color;
  ctx.fillText(clean, canvas.width / 2, canvas.height / 2 + 2);

  const dataUrl = canvas.toDataURL('image/png');
  const img = await loadImageFromUrl(dataUrl);
  const id = `custom-text-${customStickerSeq++}`;
  const record = { id, name: clean.slice(0, 12), src: dataUrl, isCustom: true, isText: true };
  customStickers.set(id, record);
  imageCache.set(id, img);
  return record;
}

export function loadStickerImage(stickerId) {
  if (imageCache.has(stickerId)) {
    return Promise.resolve(imageCache.get(stickerId));
  }
  const src = getStickerDataUrl(stickerId);
  if (!src) return Promise.resolve(null);

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      imageCache.set(stickerId, img);
      resolve(img);
    };
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function getCachedStickerImage(stickerId) {
  return imageCache.get(stickerId) || null;
}

export async function preloadAllStickers() {
  await Promise.all(STICKER_PACK.map((s) => loadStickerImage(s.id)));
}

/**
 * Bộ điều khiển kéo thả / phóng to / xoay / xóa sticker trực tiếp trên lớp phủ xem trước
 */
export class StickerOverlayController {
  constructor(overlayEl, { onSelect, onDragStart, onChange, onCommit, onDelete }) {
    this.overlayEl = overlayEl;
    this.onSelect = onSelect;
    this.onDragStart = onDragStart;
    this.onChange = onChange;
    this.onCommit = onCommit;
    this.onDelete = onDelete;
    this.dragState = null;

    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);

    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  _getLiveNode(id, fallbackNode) {
    return this.overlayEl.querySelector(`.placed-sticker[data-id="${id}"]`) || fallbackNode;
  }

  sync(stickers, selectedId, draggingId = null) {
    this.overlayEl.innerHTML = '';

    stickers.forEach((st) => {
      const node = document.createElement('div');
      node.className = `placed-sticker${st.id === selectedId ? ' is-selected' : ''}${st.id === draggingId ? ' is-dragging' : ''}`;
      node.dataset.id = st.id;
      node.style.left = `${st.x * 100}%`;
      node.style.top = `${st.y * 100}%`;
      node.style.width = `${st.size * 100}%`;
      node.style.transform = `translate(-50%, -50%) rotate(${st.rotation}deg)`;

      const img = document.createElement('img');
      img.src = getStickerDataUrl(st.stickerId);
      img.alt = 'Sticker';
      img.draggable = false;
      node.appendChild(img);

      // Kéo di chuyển trực tiếp 60fps
      node.addEventListener('pointerdown', (e) => {
        if (e.target.closest('.sticker-handle')) return;
        e.preventDefault();
        e.stopPropagation();

        this.onSelect(st.id);
        const activeNode = this._getLiveNode(st.id, node);
        activeNode.classList.add('is-dragging');

        try {
          activeNode.setPointerCapture(e.pointerId);
        } catch {
          // ignore if unsupported
        }

        const rect = this.overlayEl.getBoundingClientRect();
        this.dragState = {
          mode: 'move',
          pointerId: e.pointerId,
          captureEl: activeNode,
          sticker: st,
          node: activeNode,
          stageRect: rect,
          startX: e.clientX,
          startY: e.clientY,
          origX: st.x,
          origY: st.y,
        };
        this.onDragStart?.(st.id);
      });

      if (st.id === selectedId) {
        // Nút xóa ở góc trên phải
        const btnDelete = document.createElement('button');
        btnDelete.type = 'button';
        btnDelete.className = 'sticker-handle sticker-handle-delete';
        btnDelete.title = 'Xóa sticker này';
        btnDelete.textContent = '✕';
        btnDelete.addEventListener('pointerdown', (e) => e.stopPropagation());
        btnDelete.addEventListener('click', (e) => {
          e.stopPropagation();
          this.onDelete(st.id);
        });
        node.appendChild(btnDelete);

        // Tay cầm phóng to + xoay ở góc dưới phải
        const btnTransform = document.createElement('button');
        btnTransform.type = 'button';
        btnTransform.className = 'sticker-handle sticker-handle-transform';
        btnTransform.title = 'Kéo để phóng to hoặc xoay';
        btnTransform.textContent = '⤢';
        btnTransform.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          e.stopPropagation();

          const activeNode = this._getLiveNode(st.id, node);
          activeNode.classList.add('is-dragging');
          try {
            btnTransform.setPointerCapture(e.pointerId);
          } catch {
            // ignore
          }

          const rect = this.overlayEl.getBoundingClientRect();
          const cx = rect.left + st.x * rect.width;
          const cy = rect.top + st.y * rect.height;
          const startDist = Math.hypot(e.clientX - cx, e.clientY - cy) || 1;
          const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);

          this.dragState = {
            mode: 'transform',
            pointerId: e.pointerId,
            captureEl: btnTransform,
            sticker: st,
            node: activeNode,
            stageRect: rect,
            cx,
            cy,
            startDist,
            startAngle,
            origSize: st.size,
            origRot: st.rotation,
          };
          this.onDragStart?.(st.id);
        });
        node.appendChild(btnTransform);
      }

      this.overlayEl.appendChild(node);
    });
  }

  _onPointerMove(e) {
    if (!this.dragState) return;
    const ds = this.dragState;
    const st = ds.sticker;

    if (ds.mode === 'move') {
      const dx = (e.clientX - ds.startX) / Math.max(1, ds.stageRect.width);
      const dy = (e.clientY - ds.startY) / Math.max(1, ds.stageRect.height);
      st.x = Math.min(0.98, Math.max(0.02, ds.origX + dx));
      st.y = Math.min(0.98, Math.max(0.02, ds.origY + dy));
      ds.node.style.left = `${st.x * 100}%`;
      ds.node.style.top = `${st.y * 100}%`;
      this.onChange?.(st);
    } else if (ds.mode === 'transform') {
      const dist = Math.hypot(e.clientX - ds.cx, e.clientY - ds.cy);
      const scaleFactor = dist / ds.startDist;
      const angle = Math.atan2(e.clientY - ds.cy, e.clientX - ds.cx);
      const deltaDeg = ((angle - ds.startAngle) * 180) / Math.PI;

      st.size = Math.min(0.45, Math.max(0.08, ds.origSize * scaleFactor));
      st.rotation = Math.round(ds.origRot + deltaDeg);
      ds.node.style.width = `${st.size * 100}%`;
      ds.node.style.transform = `translate(-50%, -50%) rotate(${st.rotation}deg)`;
      this.onChange?.(st);
    }
  }

  _onPointerUp() {
    if (!this.dragState) return;
    const ds = this.dragState;
    this.dragState = null;

    ds.node.classList.remove('is-dragging');
    try {
      if (ds.captureEl && ds.captureEl.hasPointerCapture?.(ds.pointerId)) {
        ds.captureEl.releasePointerCapture(ds.pointerId);
      }
    } catch {
      // ignore
    }

    this.onCommit?.(ds.sticker.id);
  }
}
