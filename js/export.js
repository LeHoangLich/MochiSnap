/**
 * MochiSnap — Xuất ảnh Blob, tải về an toàn cho Safari và chia sẻ qua Web Share API
 */

export function canvasToBlob(canvas, format = 'png') {
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  const quality = format === 'jpeg' ? 0.94 : undefined;

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Không thể xuất ảnh từ Canvas'));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export function buildFilename(format = 'png', prefix = 'mochisnap') {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const ss = String(now.getSeconds()).padStart(2, '0');
  const extMap = { jpeg: 'jpg', png: 'png', gif: 'gif', mp4: 'mp4', webm: 'webm' };
  const ext = extMap[format] || 'png';
  return `${prefix}-${y}${m}${d}-${hh}${mm}${ss}.${ext}`;
}

/**
 * Kích hoạt tải file và hoãn thu hồi Blob URL 3 giây để Safari kịp đọc file
 */
export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 3000);
}

/**
 * Chia sẻ ảnh qua Web Share API (rất hữu ích trên iOS Safari / Android / Zalo WebView)
 */
export async function shareBlob(blob, filename) {
  const file = new File([blob], filename, { type: blob.type || 'image/png' });

  if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') {
    return { shared: false, reason: 'unsupported' };
  }

  if (typeof navigator.canShare === 'function' && !navigator.canShare({ files: [file] })) {
    return { shared: false, reason: 'cannot-share-files' };
  }

  try {
    await navigator.share({
      title: 'Ảnh Photobooth MochiSnap',
      text: 'Vừa chụp 4 tấm siêu xinh với MochiSnap ✨',
      files: [file],
    });
    return { shared: true };
  } catch (err) {
    if (err && err.name === 'AbortError') {
      return { shared: false, reason: 'cancelled' };
    }
    return { shared: false, reason: 'error' };
  }
}
