/**
 * MochiSnap — Bộ máy ghép ảnh 6 lớp hỗ trợ 4 bố cục (1×4, 2×2, 1×3, 1×1)
 * 1. Nền -> 2. Ô ảnh (lọc pixel + bo góc 20px) -> 3. Lớp phủ Canvas 2D
 * -> 4. Khung PNG (Thư viện / Tự tải) -> 5. Chữ chân trang -> 6. Sticker SVG
 */
import { BACKGROUNDS, FOOTER_FONTS, LAYOUTS, STRIP_LAYOUT } from './constants.js';
import { applyBeautyAdjustments, applyPixelFilter } from './filters.js';
import { getCachedStickerImage } from './stickers.js';
import { drawDoodleStrokes } from './doodle.js';

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function drawBackground(ctx, bgId, layout) {
  const { width, height } = layout;
  const bg = BACKGROUNDS.find((item) => item.id === bgId) || BACKGROUNDS[0];

  ctx.save();

  if (bg.kind === 'solid') {
    ctx.fillStyle = bg.color;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return bg;
  }

  if (bg.kind === 'gradient') {
    const grad = ctx.createLinearGradient(0, 0, width * 0.35, height);
    const stops = bg.stops;
    stops.forEach((color, idx) => {
      grad.addColorStop(idx / Math.max(1, stops.length - 1), color);
    });
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();
    return bg;
  }

  switch (bg.id) {
    case 'pattern-gingham': {
      ctx.fillStyle = '#FFF9FB';
      ctx.fillRect(0, 0, width, height);
      const cell = 40;
      ctx.fillStyle = 'rgba(255, 182, 204, 0.36)';
      for (let x = 0; x < width; x += cell * 2) ctx.fillRect(x, 0, cell, height);
      for (let y = 0; y < height; y += cell * 2) ctx.fillRect(0, y, width, cell);
      break;
    }

    case 'pattern-polka': {
      ctx.fillStyle = '#FFF5F8';
      ctx.fillRect(0, 0, width, height);
      ctx.fillStyle = '#FFB6C9';
      const step = 46;
      for (let row = 0; row * step < height + step; row++) {
        const offsetX = row % 2 === 0 ? 0 : step / 2;
        for (let x = -step; x < width + step; x += step) {
          ctx.beginPath();
          ctx.arc(x + offsetX, row * step, 7.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      break;
    }

    case 'pattern-grid': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#DCE9F7';
      ctx.lineWidth = 2;
      const step = 36;
      ctx.beginPath();
      for (let x = 0; x <= width; x += step) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y <= height; y += step) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();
      break;
    }

    case 'pattern-candy': {
      ctx.fillStyle = '#FFF9F2';
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = '#FFD9E5';
      ctx.lineWidth = 26;
      for (let offset = -height; offset < width + height; offset += 64) {
        ctx.beginPath();
        ctx.moveTo(offset, 0);
        ctx.lineTo(offset + height, height);
        ctx.stroke();
      }
      break;
    }

    case 'pattern-kraft': {
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#DFC6A4');
      grad.addColorStop(1, '#D2B187');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      for (let i = 0; i < 650; i++) {
        const px = (i * 197 + 31) % width;
        const py = (i * 419 + 73) % height;
        const r = (i % 3) + 0.8;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(110, 78, 46, 0.12)' : 'rgba(255, 248, 235, 0.18)';
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    default:
      ctx.fillStyle = '#FFF8F0';
      ctx.fillRect(0, 0, width, height);
      break;
  }

  ctx.restore();
  return bg;
}

function drawHeart(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, size * 0.3);
  ctx.bezierCurveTo(-size, -size * 0.35, -size * 0.55, -size * 1.05, 0, -size * 0.45);
  ctx.bezierCurveTo(size * 0.55, -size * 1.05, size, -size * 0.35, 0, size * 0.3);
  ctx.fill();
  ctx.restore();
}

function drawBow(ctx, cx, cy, size, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  ctx.strokeStyle = 'rgba(74, 56, 58, 0.35)';
  ctx.lineWidth = 2;

  ctx.beginPath();
  ctx.ellipse(-size * 0.55, 0, size * 0.55, size * 0.34, -0.25, 0, Math.PI * 2);
  ctx.ellipse(size * 0.55, 0, size * 0.55, size * 0.34, 0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-4, 4);
  ctx.lineTo(-size * 0.45, size * 0.85);
  ctx.moveTo(4, 4);
  ctx.lineTo(size * 0.45, size * 0.85);
  ctx.strokeStyle = color;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(74, 56, 58, 0.35)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawOverlay(ctx, overlayId, layout) {
  if (!overlayId || overlayId === 'none') return;

  const { width, height, slotW, slotH, radius, slots, footerH } = layout;
  ctx.save();

  switch (overlayId) {
    case 'tape-hearts': {
      const tapeColors = [
        'rgba(255, 196, 214, 0.78)',
        'rgba(203, 232, 186, 0.78)',
        'rgba(255, 233, 168, 0.82)',
        'rgba(199, 226, 255, 0.78)',
      ];
      slots.forEach((slot, idx) => {
        ctx.save();
        ctx.translate(slot.x + 24, slot.y + 6);
        ctx.rotate(-0.42);
        ctx.fillStyle = tapeColors[idx % tapeColors.length];
        ctx.fillRect(-44, -14, 88, 28);
        ctx.restore();

        ctx.save();
        ctx.translate(slot.x + slotW - 24, slot.y + slotH - 6);
        ctx.rotate(-0.38);
        ctx.fillStyle = tapeColors[(idx + 1) % tapeColors.length];
        ctx.fillRect(-42, -13, 84, 26);
        ctx.restore();

        drawHeart(ctx, slot.x + slotW - 18, slot.y + 18, 13, '#FF8FAB');
        drawHeart(ctx, slot.x + 18, slot.y + slotH - 14, 10, '#FFB3C6');
      });
      break;
    }

    case 'film-strip': {
      ctx.fillStyle = 'rgba(28, 24, 26, 0.88)';
      ctx.fillRect(0, 0, 32, height);
      ctx.fillRect(width - 32, 0, 32, height);

      ctx.fillStyle = '#FFF9F5';
      for (let y = 26; y < height - 20; y += 54) {
        roundedRectPath(ctx, 7, y, 18, 26, 5);
        ctx.fill();
        roundedRectPath(ctx, width - 25, y, 18, 26, 5);
        ctx.fill();
      }

      ctx.fillStyle = '#F6C46A';
      ctx.font = '700 13px monospace';
      slots.forEach((slot, idx) => {
        ctx.fillText(`0${idx + 1}A`, slot.x + 8, slot.y - 8);
        ctx.fillText('MOCHI 400', slot.x + slotW - 86, slot.y - 8);
      });
      break;
    }

    case 'polaroid': {
      slots.forEach((slot) => {
        ctx.save();
        ctx.shadowColor = 'rgba(74, 56, 58, 0.16)';
        ctx.shadowBlur = 16;
        ctx.shadowOffsetY = 5;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 16;
        roundedRectPath(ctx, slot.x - 4, slot.y - 4, slotW + 8, slotH + 8, radius + 2);
        ctx.stroke();
        ctx.restore();
      });
      break;
    }

    case 'lace-bows': {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      for (let x = 22; x < width; x += 34) {
        ctx.beginPath();
        ctx.arc(x, 0, 17, 0, Math.PI);
        ctx.arc(x, height, 17, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 22; y < height; y += 34) {
        ctx.beginPath();
        ctx.arc(0, y, 16, -Math.PI / 2, Math.PI / 2);
        ctx.arc(width, y, 16, Math.PI / 2, (Math.PI * 3) / 2);
        ctx.fill();
      }

      drawBow(ctx, 64, 52, 24, '#FF9EB5');
      drawBow(ctx, width - 64, 52, 24, '#FF9EB5');
      drawBow(ctx, 76, height - 76, 20, '#FFB3C6');
      drawBow(ctx, width - 76, height - 76, 20, '#FFB3C6');
      break;
    }

    case 'spiral-notebook': {
      ctx.strokeStyle = 'rgba(255, 138, 165, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(36, height);
      ctx.stroke();

      for (let y = 66; y < height - 50; y += 72) {
        ctx.fillStyle = '#5A4244';
        ctx.beginPath();
        ctx.arc(24, y, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#9EA7B3';
        ctx.lineWidth = 6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.arc(10, y, 14, -1.1, 1.1);
        ctx.stroke();
      }
      break;
    }

    case 'postage-stamp': {
      ctx.fillStyle = '#FFFFFF';
      const step = 36;
      for (let x = 18; x < width; x += step) {
        ctx.beginPath();
        ctx.arc(x, 0, 11, 0, Math.PI * 2);
        ctx.arc(x, height, 11, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let y = 18; y < height; y += step) {
        ctx.beginPath();
        ctx.arc(0, y, 11, 0, Math.PI * 2);
        ctx.arc(width, y, 11, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.strokeStyle = 'rgba(132, 109, 112, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(24, 24, width - 48, height - 48);
      ctx.setLineDash([]);

      ctx.save();
      ctx.translate(width - 102, height - 86);
      ctx.rotate(-0.18);
      ctx.strokeStyle = 'rgba(210, 92, 124, 0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 38, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 29, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = 'rgba(210, 92, 124, 0.65)';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('MOCHI', 0, -2);
      ctx.fillText('POST', 0, 12);
      ctx.restore();
      break;
    }

    case 'ticket-stub': {
      const tearY = height - footerH - 4;
      ctx.strokeStyle = 'rgba(90, 66, 68, 0.35)';
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 10]);
      ctx.beginPath();
      ctx.moveTo(30, tearY);
      ctx.lineTo(width - 30, tearY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(0, tearY, 24, -Math.PI / 2, Math.PI / 2);
      ctx.arc(width, tearY, 24, Math.PI / 2, (Math.PI * 3) / 2);
      ctx.fill();

      const barStartX = width - 168;
      const barY = height - 115;
      const barWidths = [3, 6, 2, 4, 7, 2, 3, 5, 2, 6, 3, 2, 5, 4, 2, 6, 3];
      let bx = barStartX;
      ctx.fillStyle = 'rgba(74, 56, 58, 0.55)';
      barWidths.forEach((bw, idx) => {
        if (idx % 2 === 0) ctx.fillRect(bx, barY, bw, 58);
        bx += bw + 3;
      });
      break;
    }

    case 'y2k-viewfinder': {
      const totalStr = String(slots.length).padStart(2, '0');
      slots.forEach((slot, idx) => {
        const inset = 18;
        const arm = 28;
        const x1 = slot.x + inset;
        const y1 = slot.y + inset;
        const x2 = slot.x + slotW - inset;
        const y2 = slot.y + slotH - inset;

        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + arm);
        ctx.lineTo(x1, y1);
        ctx.lineTo(x1 + arm, y1);
        ctx.moveTo(x2 - arm, y1);
        ctx.lineTo(x2, y1);
        ctx.lineTo(x2, y1 + arm);
        ctx.moveTo(x1, y2 - arm);
        ctx.lineTo(x1, y2);
        ctx.lineTo(x1 + arm, y2);
        ctx.moveTo(x2 - arm, y2);
        ctx.lineTo(x2, y2);
        ctx.lineTo(x2, y2 - arm);
        ctx.stroke();

        ctx.fillStyle = '#FF4D6D';
        ctx.beginPath();
        ctx.arc(x1 + 14, y1 + 16, 6, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.font = '700 16px monospace';
        ctx.fillText('REC', x1 + 26, y1 + 22);
        ctx.fillText(`0${idx + 1}/${totalStr}`, x2 - 58, y1 + 22);
        ctx.font = '600 14px monospace';
        ctx.fillText('F2.8  ISO 400  MOCHI-CAM', x1 + 8, y2 - 10);
      });
      break;
    }

    default:
      break;
  }

  ctx.restore();
}

function drawFooter(ctx, state, bgMeta, layout) {
  const hasPreset = Boolean(state.presetFrameImage && state.presetFrameLayoutId === layout.id);
  const hasFrame = Boolean(state.customFrameImage || hasPreset);
  if (hasFrame && state.hideFooterOnFrame) return;

  const { width, height, footerH } = layout;
  const centerY = height - footerH / 2;
  const isDarkPreset = state.activePresetFrameId === 'retro-film-35mm';
  const defaultColor = isDarkPreset ? '#F9F3F5' : bgMeta?.textColor || '#4A383A';
  const textColor = state.footerColor && state.footerColor !== 'auto' ? state.footerColor : defaultColor;
  const fontMeta = FOOTER_FONTS.find((f) => f.id === state.footerFont) || FOOTER_FONTS[0];
  const title = (state.footerTitle || '').trim();

  ctx.save();
  ctx.fillStyle = textColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (title) {
    ctx.font = `700 44px ${fontMeta.family}`;
    ctx.fillText(title, width / 2, state.showDate ? centerY - 18 : centerY);
  }

  if (state.showDate) {
    const now = new Date();
    const dd = String(now.getDate()).padStart(2, '0');
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const yyyy = now.getFullYear();
    const dateStr = `${dd}.${mm}.${yyyy}`;

    ctx.globalAlpha = 0.76;
    ctx.font = '700 22px "Nunito", sans-serif';
    ctx.fillText(dateStr, width / 2, title ? centerY + 30 : centerY);
  }

  ctx.restore();
}

function drawStickers(ctx, stickers, layout, excludeStickerId = null) {
  if (!stickers || !stickers.length) return;
  const { width, height } = layout;

  stickers.forEach((st) => {
    if (excludeStickerId && st.id === excludeStickerId) return;
    const img = getCachedStickerImage(st.stickerId);
    if (!img) return;

    const drawW = st.size * width;
    const aspect = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
    const drawH = drawW * aspect;
    const cx = st.x * width;
    const cy = st.y * height;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate((st.rotation * Math.PI) / 180);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  });
}

export class StripRenderer {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = STRIP_LAYOUT.width;
    this.canvas.height = STRIP_LAYOUT.height;
    this.ctx = this.canvas.getContext('2d', { willReadFrequently: true });

    this.tempShotCanvas = document.createElement('canvas');
    this.tempShotCanvas.width = STRIP_LAYOUT.slotW;
    this.tempShotCanvas.height = STRIP_LAYOUT.slotH;
    this.tempCtx = this.tempShotCanvas.getContext('2d', { willReadFrequently: true });
  }

  render(state, overrideShots = null) {
    const layout = LAYOUTS[state.activeLayoutId] || STRIP_LAYOUT;
    const { width, height, slotW, slotH, radius, slots } = layout;

    if (this.canvas.width !== width || this.canvas.height !== height) {
      this.canvas.width = width;
      this.canvas.height = height;
    }

    const ctx = this.ctx;
    ctx.clearRect(0, 0, width, height);

    // Lớp 1: Nền
    const bgMeta = drawBackground(ctx, state.activeBg, layout);

    // Lớp 2: Các ô ảnh theo bố cục (lọc pixel + chỉnh Sáng/Mịn)
    const shotsSource = overrideShots || state.rawShots;
    const beautyOpts = {
      exposure: state.beautyExposure || 0,
      softGlow: state.beautySoftGlow || 0,
    };

    slots.forEach((slot, idx) => {
      const rawShot = shotsSource[idx];

      ctx.save();
      roundedRectPath(ctx, slot.x, slot.y, slotW, slotH, radius);
      ctx.clip();

      if (rawShot) {
        this.tempCtx.clearRect(0, 0, slotW, slotH);
        this.tempCtx.drawImage(rawShot, 0, 0, slotW, slotH);
        applyPixelFilter(this.tempCtx, slotW, slotH, state.activeFilter);
        applyBeautyAdjustments(this.tempCtx, slotW, slotH, beautyOpts);
        ctx.drawImage(this.tempShotCanvas, slot.x, slot.y, slotW, slotH);
      } else {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
        ctx.fillRect(slot.x, slot.y, slotW, slotH);
        ctx.strokeStyle = 'rgba(217, 167, 182, 0.75)';
        ctx.lineWidth = 4;
        ctx.setLineDash([14, 12]);
        roundedRectPath(ctx, slot.x + 14, slot.y + 14, slotW - 28, slotH - 28, radius - 6);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#C996A6';
        ctx.font = '700 44px "Quicksand", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(`0${idx + 1}`, slot.x + slotW / 2, slot.y + slotH / 2 - 14);
        ctx.font = '600 24px "Nunito", sans-serif';
        ctx.fillText('Chờ khoảnh khắc của bạn ✨', slot.x + slotW / 2, slot.y + slotH / 2 + 34);
      }

      ctx.restore();
    });

    // Lớp 3: Lớp phủ trang trí Canvas 2D
    drawOverlay(ctx, state.activeOverlay, layout);

    // Lớp 4: Khung PNG (chỉ vẽ khung thư viện khi khớp đúng bố cục đang chọn)
    const validPresetImg =
      state.presetFrameImage && state.presetFrameLayoutId === layout.id ? state.presetFrameImage : null;
    const activeFrameImg = state.customFrameImage || validPresetImg;
    if (activeFrameImg) {
      ctx.drawImage(activeFrameImg, 0, 0, width, height);
    }

    // Lớp 5: Chữ chân trang & ngày chụp
    drawFooter(ctx, state, bgMeta, layout);

    // Lớp 6: Sticker & Chữ kéo thả (tạm ẩn đúng sticker đang kéo để tránh bóng mờ)
    drawStickers(ctx, state.stickers, layout, overrideShots ? null : state.draggingStickerId);

    // Lớp 7: Nét vẽ tay Purikura Doodle
    drawDoodleStrokes(ctx, state.doodleStrokes, width, height);

    return this.canvas;
  }

  /**
   * Vẽ 1 khung hình thứ frameIndex cho Live Photo (Video/GIF) giữ đủ 7 lớp trang trí
   */
  renderLiveFrame(state, frameIndex) {
    const layout = LAYOUTS[state.activeLayoutId] || STRIP_LAYOUT;
    const frameShots = layout.slots.map((_, idx) => {
      const clip = state.liveClips?.[idx];
      if (clip && clip.length > 0) {
        return clip[frameIndex % clip.length];
      }
      return state.rawShots[idx];
    });
    return this.render(state, frameShots);
  }
}

/**
 * Tạo canvas mẫu khung PNG đục lỗ trong suốt đúng tọa độ của bố cục đang chọn
 */
export function createFrameTemplateCanvas(layout = STRIP_LAYOUT) {
  const { width, height, slotW, slotH, radius, slots } = layout;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#FFE3EC';
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';
  slots.forEach((slot) => {
    roundedRectPath(ctx, slot.x, slot.y, slotW, slotH, radius);
    ctx.fill();
  });
  ctx.restore();

  ctx.strokeStyle = '#FF7AA2';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  slots.forEach((slot) => {
    roundedRectPath(ctx, slot.x, slot.y, slotW, slotH, radius);
    ctx.stroke();
  });
  ctx.setLineDash([]);

  ctx.fillStyle = '#6D3B47';
  ctx.textAlign = 'center';
  ctx.font = '700 32px "Quicksand", sans-serif';
  ctx.fillText(`MochiSnap Template (${layout.shortLabel})`, width / 2, height - 102);
  ctx.font = '600 20px "Nunito", sans-serif';
  ctx.fillText(`${width} × ${height} px • Giữ nguyên các ô trong suốt`, width / 2, height - 58);

  return canvas;
}
