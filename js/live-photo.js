/**
 * MochiSnap — Live Photo hậu trường (Bắt chuỗi khung hình + Xuất Video MP4/WebM + GIF89a thuần JS)
 * 100% chạy phía trình duyệt, tương thích iPhone/Android/Zalo/Desktop
 */
import { drawCover } from './camera.js';

export const LIVE_FRAME_W = 356;
export const LIVE_FRAME_H = 267; // 4:3

/**
 * Bắt 1 khung hình động nhẹ từ video (kèm lớp Idol nếu đang bật)
 */
export function captureLiveFrame(videoEl, mirrored = false, idolOverlay = null) {
  if (!videoEl || !videoEl.videoWidth || !videoEl.videoHeight) return null;
  const canvas = document.createElement('canvas');
  canvas.width = LIVE_FRAME_W;
  canvas.height = LIVE_FRAME_H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  drawCover(ctx, videoEl, videoEl.videoWidth, videoEl.videoHeight, LIVE_FRAME_W, LIVE_FRAME_H, mirrored);
  if (idolOverlay && idolOverlay.hasActiveImage()) {
    idolOverlay.drawOnCanvas(ctx, LIVE_FRAME_W, LIVE_FRAME_H);
  }
  return canvas;
}

// --- Pure-JS GIF89a + LZW Encoder (256-color uniform 6x6x6 + 40 grayscale palette) ---
function buildGlobalPalette() {
  const palette = new Uint8Array(256 * 3);
  let idx = 0;
  // 216 màu 6×6×6 RGB cube
  for (let r = 0; r < 6; r++) {
    for (let g = 0; g < 6; g++) {
      for (let b = 0; b < 6; b++) {
        palette[idx++] = Math.round((r * 255) / 5);
        palette[idx++] = Math.round((g * 255) / 5);
        palette[idx++] = Math.round((b * 255) / 5);
      }
    }
  }
  // 40 mức xám mịn cho bộ lọc đen trắng & vùng da trung tính
  for (let i = 0; i < 40; i++) {
    const v = Math.round((i * 255) / 39);
    palette[idx++] = v;
    palette[idx++] = v;
    palette[idx++] = v;
  }
  return palette;
}

const GLOBAL_PALETTE = buildGlobalPalette();

function quantizeRgbaToIndices(rgba, width, height) {
  const count = width * height;
  const indices = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const off = i * 4;
    const r = rgba[off];
    const g = rgba[off + 1];
    const b = rgba[off + 2];
    // Nếu gần xám thì dùng dải 40 mức xám (216..255)
    const maxC = r > g ? (r > b ? r : b) : g > b ? g : b;
    const minC = r < g ? (r < b ? r : b) : g < b ? g : b;
    if (maxC - minC <= 8) {
      const gray = Math.round((r + g + b) / 3);
      indices[i] = 216 + Math.round((gray * 39) / 255);
    } else {
      const ri = Math.round((r * 5) / 255);
      const gi = Math.round((g * 5) / 255);
      const bi = Math.round((b * 5) / 255);
      indices[i] = ri * 36 + gi * 6 + bi;
    }
  }
  return indices;
}

function lzwEncode(indices, minCodeSize = 8) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;

  const outBytes = [];
  let bitBuf = 0;
  let bitCount = 0;

  const writeCode = (code, size) => {
    bitBuf |= code << bitCount;
    bitCount += size;
    while (bitCount >= 8) {
      outBytes.push(bitBuf & 0xff);
      bitBuf >>>= 8;
      bitCount -= 8;
    }
  };

  let codeSize = minCodeSize + 1;
  let nextCode = eoiCode + 1;
  let dict = new Map();

  const resetDict = () => {
    dict = new Map();
    codeSize = minCodeSize + 1;
    nextCode = eoiCode + 1;
  };

  writeCode(clearCode, codeSize);
  let prefix = indices[0];

  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    const found = dict.get(key);
    if (found !== undefined) {
      prefix = found;
    } else {
      writeCode(prefix, codeSize);
      if (nextCode < 4096) {
        dict.set(key, nextCode++);
        if (nextCode > (1 << codeSize) && codeSize < 12) {
          codeSize++;
        }
      } else {
        writeCode(clearCode, codeSize);
        resetDict();
      }
      prefix = k;
    }
  }

  writeCode(prefix, codeSize);
  writeCode(eoiCode, codeSize);
  if (bitCount > 0) outBytes.push(bitBuf & 0xff);

  // Đóng gói thành các GIF sub-block tối đa 255 byte
  const blocks = [minCodeSize];
  for (let i = 0; i < outBytes.length; i += 255) {
    const end = Math.min(i + 255, outBytes.length);
    blocks.push(end - i);
    for (let j = i; j < end; j++) blocks.push(outBytes[j]);
  }
  blocks.push(0x00);
  return new Uint8Array(blocks);
}

/**
 * Mã hóa mảng các khung hình RGBA ({ data, width, height }) thành Uint8Array GIF89a chuẩn
 */
export function encodeGif89a(frames, width, height, delayCs = 12) {
  const parts = [];
  const pushBytes = (arr) => parts.push(new Uint8Array(arr));

  // Header GIF89a
  pushBytes([0x47, 0x49, 0x46, 0x38, 0x39, 0x61]);

  // Logical Screen Descriptor
  pushBytes([
    width & 0xff,
    (width >> 8) & 0xff,
    height & 0xff,
    (height >> 8) & 0xff,
    0xf7, // Global Color Table (256 màu)
    0x00,
    0x00,
  ]);

  // Global Color Table (768 bytes)
  parts.push(GLOBAL_PALETTE);

  // NETSCAPE2.0 Infinite Loop Application Extension
  pushBytes([
    0x21, 0xff, 0x0b,
    0x4e, 0x45, 0x54, 0x53, 0x43, 0x41, 0x50, 0x45, 0x32, 0x2e, 0x30,
    0x03, 0x01, 0x00, 0x00, 0x00,
  ]);

  for (const rgba of frames) {
    // Graphic Control Extension
    pushBytes([
      0x21, 0xf9, 0x04,
      0x04, // dispose = do not dispose
      delayCs & 0xff,
      (delayCs >> 8) & 0xff,
      0x00,
      0x00,
    ]);

    // Image Descriptor
    pushBytes([
      0x2c,
      0x00, 0x00, 0x00, 0x00,
      width & 0xff, (width >> 8) & 0xff,
      height & 0xff, (height >> 8) & 0xff,
      0x00,
    ]);

    const indices = quantizeRgbaToIndices(rgba, width, height);
    parts.push(lzwEncode(indices, 8));
  }

  // GIF Trailer
  pushBytes([0x3b]);

  const totalLen = parts.reduce((sum, p) => sum + p.length, 0);
  const result = new Uint8Array(totalLen);
  let offset = 0;
  for (const p of parts) {
    result.set(p, offset);
    offset += p.length;
  }
  return result;
}

/**
 * Xuất dải ảnh động GIF89a từ state.liveClips
 */
export async function exportLiveStripGif(renderer, state, frameCount = 10) {
  const srcCanvas = renderer.render(state);
  // Thu gọn 40% chiều rộng (ví dụ 320px cho 1×4) để file GIF sắc nét, nhẹ và mã hóa nhanh trên điện thoại
  const scale = Math.min(0.42, 340 / srcCanvas.width);
  const outW = Math.max(120, Math.round(srcCanvas.width * scale));
  const outH = Math.max(120, Math.round(srcCanvas.height * scale));

  const workCanvas = document.createElement('canvas');
  workCanvas.width = outW;
  workCanvas.height = outH;
  const workCtx = workCanvas.getContext('2d', { willReadFrequently: true });

  const rgbaFrames = [];
  for (let f = 0; f < frameCount; f++) {
    const fullFrame = renderer.renderLiveFrame(state, f);
    workCtx.clearRect(0, 0, outW, outH);
    workCtx.drawImage(fullFrame, 0, 0, outW, outH);
    rgbaFrames.push(workCtx.getImageData(0, 0, outW, outH).data);
    // Nhường luồng UI giữa mỗi frame để không treo trình duyệt
    await new Promise((r) => window.setTimeout(r, 0));
  }

  const bytes = encodeGif89a(rgbaFrames, outW, outH, 12);
  return new Blob([bytes], { type: 'image/gif' });
}

/**
 * Xuất Video Live Photo (.mp4 trên Safari / .webm trên Chrome) bằng MediaRecorder
 */
export async function exportLiveStripVideo(renderer, state, frameCount = 10) {
  if (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream) {
    throw new Error('Trình duyệt không hỗ trợ ghi Video — hãy dùng nút Ảnh động GIF nhé!');
  }

  const preferredMimes = [
    'video/mp4;codecs=avc1',
    'video/mp4',
    'video/webm;codecs=vp9',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  const mimeType = preferredMimes.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  if (!mimeType) {
    throw new Error('Không tìm thấy bộ mã hóa Video phù hợp — hãy dùng nút Ảnh động GIF nhé!');
  }

  const srcCanvas = renderer.render(state);
  const scale = Math.min(0.55, 480 / srcCanvas.width);
  const outW = Math.round((srcCanvas.width * scale) / 2) * 2;
  const outH = Math.round((srcCanvas.height * scale) / 2) * 2;

  const recCanvas = document.createElement('canvas');
  recCanvas.width = outW;
  recCanvas.height = outH;
  const recCtx = recCanvas.getContext('2d');

  // Pre-render toàn bộ 10 khung hình 1 lần để phát lại siêu mượt 3 vòng
  const cachedBitmaps = [];
  for (let f = 0; f < frameCount; f++) {
    const full = renderer.renderLiveFrame(state, f);
    const copy = document.createElement('canvas');
    copy.width = outW;
    copy.height = outH;
    copy.getContext('2d').drawImage(full, 0, 0, outW, outH);
    cachedBitmaps.push(copy);
  }

  const stream = recCanvas.captureStream(12);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 1_600_000,
  });

  const chunks = [];
  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const donePromise = new Promise((resolve, reject) => {
    recorder.onstop = () => {
      const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
      resolve({ blob: new Blob(chunks, { type: mimeType }), ext });
    };
    recorder.onerror = () => reject(new Error('Lỗi khi xuất video Live Photo'));
  });

  recorder.start();
  const loops = 3;
  for (let l = 0; l < loops; l++) {
    for (let f = 0; f < cachedBitmaps.length; f++) {
      recCtx.clearRect(0, 0, outW, outH);
      recCtx.drawImage(cachedBitmaps[f], 0, 0);
      await new Promise((r) => window.setTimeout(r, 110));
    }
  }

  recorder.stop();
  stream.getTracks().forEach((t) => t.stop());
  return donePromise;
}
