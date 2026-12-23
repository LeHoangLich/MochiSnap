/**
 * MochiSnap — 7 bộ lọc màu xử lý trực tiếp trên mảng pixel (getImageData/putImageData)
 * Đảm bảo màu sắc chuẩn xác trên iOS Safari / WebKit (không phụ thuộc ctx.filter)
 */

function clampByte(v) {
  return v < 0 ? 0 : v > 255 ? 255 : Math.round(v);
}

/**
 * Biến đổi trực tiếp mảng RGBA theo filterId
 */
export function transformPixelData(data, filterId) {
  if (!filterId || filterId === 'original') return data;

  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    switch (filterId) {
      case 'mochi-soft': {
        // Sáng mịn pastel, nâng nhẹ vùng tối và hơi ấm hồng
        r = (r - 128) * 0.94 + 128 + 14;
        g = (g - 128) * 0.94 + 128 + 10;
        b = (b - 128) * 0.94 + 128 + 12;
        break;
      }

      case 'peach-milk': {
        // Hồng đào sữa ngọt dịu
        r = r * 1.07 + 14;
        g = g * 1.01 + 7;
        b = b * 0.96 + 8;
        const avg = (r + g + b) / 3;
        r = avg + (r - avg) * 1.08;
        g = avg + (g - avg) * 1.04;
        b = avg + (b - avg) * 0.98;
        break;
      }

      case 'fuji-film': {
        // Tông phim Nhật tương phản vừa phải, highlight kem và shadow hơi ngọc
        r = (r - 128) * 1.08 + 128 + 2;
        g = (g - 128) * 1.09 + 128 + 6;
        b = (b - 128) * 1.06 + 128 + 4;
        const luma = 0.299 * r + 0.587 * g + 0.114 * b;
        r = luma + (r - luma) * 1.12;
        g = luma + (g - luma) * 1.14;
        b = luma + (b - luma) * 1.08;
        break;
      }

      case 'warm-retro': {
        // Hoài cổ ấm áp, pha nhẹ sepia
        const sr = r * 0.393 + g * 0.769 + b * 0.189;
        const sg = r * 0.349 + g * 0.686 + b * 0.168;
        const sb = r * 0.272 + g * 0.534 + b * 0.131;
        r = r * 0.72 + sr * 0.28 + 8;
        g = g * 0.72 + sg * 0.28 + 4;
        b = b * 0.72 + sb * 0.28 - 4;
        r = (r - 128) * 1.05 + 128;
        g = (g - 128) * 1.05 + 128;
        b = (b - 128) * 1.05 + 128;
        break;
      }

      case 'dreamy-cool': {
        // Lạnh trong trẻo kiểu photobooth Hàn Quốc
        r = (r - 128) * 0.98 + 128 + 4;
        g = (g - 128) * 1.0 + 128 + 9;
        b = (b - 128) * 1.02 + 128 + 18;
        break;
      }

      case 'classic-bw': {
        // Đen trắng độ tương phản sạch, sáng nhẹ da
        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        const contrasted = (gray - 128) * 1.16 + 132;
        r = contrasted;
        g = contrasted;
        b = contrasted;
        break;
      }

      default:
        break;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }

  return data;
}

export function applyPixelFilter(ctx, width, height, filterId) {
  if (!filterId || filterId === 'original') return;
  const imageData = ctx.getImageData(0, 0, width, height);
  transformPixelData(imageData.data, filterId);
  ctx.putImageData(imageData, 0, 0);
}

/**
 * Chỉnh độ sáng (exposure: -20..+30) và làm mịn/sáng da nhẹ (softGlow: 0..100)
 * Xử lý trực tiếp trên pixel — 100% tương thích iOS Safari/WebKit
 */
export function applyBeautyPixelData(data, exposure = 0, softGlow = 0) {
  if (!exposure && !softGlow) return data;
  const expOffset = exposure * 1.65;
  const glowLift = (softGlow / 100) * 14;
  const glowContrast = 1 - (softGlow / 100) * 0.08;
  const warmR = (softGlow / 100) * 5;

  const len = data.length;
  for (let i = 0; i < len; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (exposure) {
      // Nâng/hạ sáng mượt theo đường cong nhẹ (giảm cháy vùng sáng)
      const factor = 1 + exposure * 0.008;
      r = r * factor + expOffset * 0.45;
      g = g * factor + expOffset * 0.45;
      b = b * factor + expOffset * 0.45;
    }

    if (softGlow > 0) {
      r = (r - 128) * glowContrast + 128 + glowLift + warmR;
      g = (g - 128) * glowContrast + 128 + glowLift + warmR * 0.35;
      b = (b - 128) * glowContrast + 128 + glowLift * 0.85;
    }

    data[i] = clampByte(r);
    data[i + 1] = clampByte(g);
    data[i + 2] = clampByte(b);
  }
  return data;
}

export function applyBeautyAdjustments(ctx, width, height, { exposure = 0, softGlow = 0 } = {}) {
  if (!exposure && !softGlow) return;
  const imageData = ctx.getImageData(0, 0, width, height);
  applyBeautyPixelData(imageData.data, exposure, softGlow);
  ctx.putImageData(imageData, 0, 0);
}
