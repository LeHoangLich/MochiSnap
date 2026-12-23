/**
 * MochiSnap — Quản lý Camera (getUserMedia fallback, mirror, drawCover, cleanup)
 */
import { CAMERA_ERROR_MESSAGES, STRIP_LAYOUT } from './constants.js';

/**
 * Tính toán khung cắt giữa (object-fit: cover) để ảnh nguồn không bị méo tỷ lệ
 */
export function computeCoverCrop(srcW, srcH, dstW, dstH) {
  if (!srcW || !srcH || !dstW || !dstH) {
    return { sx: 0, sy: 0, sw: srcW || 0, sh: srcH || 0 };
  }
  const srcRatio = srcW / srcH;
  const dstRatio = dstW / dstH;

  let sw = srcW;
  let sh = srcH;
  let sx = 0;
  let sy = 0;

  if (srcRatio > dstRatio) {
    // Nguồn rộng hơn khung đích -> cắt bớt hai bên trái/phải
    sw = srcH * dstRatio;
    sx = (srcW - sw) / 2;
  } else if (srcRatio < dstRatio) {
    // Nguồn cao hơn khung đích (điện thoại quay dọc) -> cắt bớt trên/dưới
    sh = srcW / dstRatio;
    sy = (srcH - sh) / 2;
  }

  return { sx, sy, sw, sh };
}

/**
 * Vẽ nguồn hình ảnh (video hoặc img) vào canvas đích theo chế độ cover + lật gương tùy chọn
 */
export function drawCover(ctx, source, srcW, srcH, dstW, dstH, mirrored = false) {
  const { sx, sy, sw, sh } = computeCoverCrop(srcW, srcH, dstW, dstH);

  ctx.save();
  if (mirrored) {
    ctx.translate(dstW, 0);
    ctx.scale(-1, 1);
  }
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dstW, dstH);
  ctx.restore();
}

export function mapCameraError(err) {
  if (!err) return CAMERA_ERROR_MESSAGES.Default;
  const key = err.customCode || err.name;
  return CAMERA_ERROR_MESSAGES[key] || CAMERA_ERROR_MESSAGES.Default;
}

export class CameraManager {
  constructor(videoEl) {
    this.videoEl = videoEl;
    this.stream = null;
    this.facingMode = 'user';
    this.isActive = false;

    // Giải phóng camera khi rời trang / chuyển app trên mobile
    window.addEventListener('pagehide', () => this.stop());
  }

  async start(facingMode = this.facingMode) {
    if (!window.isSecureContext) {
      const err = new Error('Insecure context');
      err.customCode = 'InsecureContext';
      throw err;
    }

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
      const err = new Error('Unsupported mediaDevices');
      err.customCode = 'Unsupported';
      throw err;
    }

    // Luôn dừng luồng cũ trước khi gọi getUserMedia mới (tránh khóa cảm biến Android)
    this.stop();

    const constraintsChain = [
      {
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 960 },
        },
        audio: false,
      },
      {
        video: { facingMode },
        audio: false,
      },
      {
        video: true,
        audio: false,
      },
    ];

    let stream = null;
    let lastError = null;

    for (const constraints of constraintsChain) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastError = err;
        // Không thử tiếp nếu người dùng từ chối quyền hoặc thiếu camera
        if (err.name === 'NotAllowedError' || err.name === 'NotFoundError' || err.name === 'SecurityError') {
          throw err;
        }
      }
    }

    if (!stream) {
      throw lastError || new Error('Failed to start camera');
    }

    this.stream = stream;
    this.facingMode = facingMode;

    // Bảo đảm đầy đủ thuộc tính cho iOS Safari
    this.videoEl.setAttribute('playsinline', '');
    this.videoEl.setAttribute('webkit-playsinline', '');
    this.videoEl.muted = true;
    this.videoEl.autoplay = true;
    this.videoEl.srcObject = stream;

    await new Promise((resolve, reject) => {
      const onLoaded = async () => {
        cleanup();
        try {
          await this.videoEl.play();
          resolve();
        } catch (playErr) {
          reject(playErr);
        }
      };
      const onError = () => {
        cleanup();
        reject(new Error('Video playback error'));
      };
      const cleanup = () => {
        this.videoEl.removeEventListener('loadedmetadata', onLoaded);
        this.videoEl.removeEventListener('error', onError);
      };

      if (this.videoEl.readyState >= 1) {
        onLoaded();
      } else {
        this.videoEl.addEventListener('loadedmetadata', onLoaded);
        this.videoEl.addEventListener('error', onError);
      }
    });

    this.isActive = true;
    return this.facingMode;
  }

  stop() {
    if (this.stream) {
      this.stream.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // ignore
        }
      });
      this.stream = null;
    }
    if (this.videoEl) {
      this.videoEl.pause();
      this.videoEl.srcObject = null;
    }
    this.isActive = false;
  }

  async toggleFacingMode() {
    const nextFacing = this.facingMode === 'user' ? 'environment' : 'user';
    return this.start(nextFacing);
  }

  /**
   * Kiểm tra trình duyệt có hỗ trợ ImageCapture.takePhoto() cho luồng hiện tại hay không
   */
  supportsImageCapture() {
    return typeof window !== 'undefined' && typeof window.ImageCapture === 'function';
  }

  /**
   * Chụp khung hình gốc chưa áp bộ lọc (712 × 534 px) để lưu vào state.rawShots.
   * Ưu tiên ImageCapture.takePhoto() khi preferHD = true, tự động fallback về drawImage().
   */
  async captureRawFrame(mirrored = false, preferHD = true) {
    if (!this.isActive || !this.videoEl.videoWidth || !this.videoEl.videoHeight) {
      return null;
    }

    const canvas = document.createElement('canvas');
    canvas.width = STRIP_LAYOUT.slotW;
    canvas.height = STRIP_LAYOUT.slotH;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Thử chụp ảnh tĩnh HD bằng ImageCapture.takePhoto() trên trình duyệt hỗ trợ
    if (preferHD && this.supportsImageCapture() && this.stream) {
      const [videoTrack] = this.stream.getVideoTracks();
      if (videoTrack && videoTrack.readyState === 'live') {
        try {
          const imageCapture = new window.ImageCapture(videoTrack);
          const photoBlob = await imageCapture.takePhoto();
          const source = await decodePhotoBlob(photoBlob);
          try {
            const srcW = source.width || source.naturalWidth;
            const srcH = source.height || source.naturalHeight;
            drawCover(ctx, source, srcW, srcH, canvas.width, canvas.height, mirrored);
            return canvas;
          } finally {
            if (typeof source.close === 'function') {
              source.close();
            }
          }
        } catch {
          // Tự động fallback về drawImage() bên dưới
        }
      }
    }

    drawCover(
      ctx,
      this.videoEl,
      this.videoEl.videoWidth,
      this.videoEl.videoHeight,
      canvas.width,
      canvas.height,
      mirrored,
    );

    return canvas;
  }
}

async function decodePhotoBlob(blob) {
  if (typeof window.createImageBitmap === 'function') {
    return window.createImageBitmap(blob);
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to decode photo blob'));
    };
    img.src = url;
  });
}

/**
 * Đọc file ảnh người dùng tải lên từ thiết bị thành canvas gốc 712 × 534 px
 */
export function loadImageFileToRawShot(file) {
  return new Promise((resolve, reject) => {
    if (!file || !file.type.startsWith('image/')) {
      reject(new Error('File không phải hình ảnh hợp lệ'));
      return;
    }

    const objectUrl = URL.createObjectURL(file);
    const img = new Image();

    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = STRIP_LAYOUT.slotW;
        canvas.height = STRIP_LAYOUT.slotH;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        drawCover(ctx, img, img.naturalWidth, img.naturalHeight, canvas.width, canvas.height, false);
        URL.revokeObjectURL(objectUrl);
        resolve(canvas);
      } catch (err) {
        URL.revokeObjectURL(objectUrl);
        reject(err);
      }
    };

    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('Không thể đọc ảnh từ thiết bị'));
    };

    img.src = objectUrl;
  });
}
