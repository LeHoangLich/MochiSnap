/**
 * MochiSnap — Vẽ tay & Ký tên Purikura Doodle (Pastel / Neon / Kim tuyến)
 * Lưu tọa độ chuẩn hóa 0..1 để hiển thị sắc nét ở mọi kích thước xuất ảnh
 */

function drawMiniStar(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(cx, cy - r);
  ctx.quadraticCurveTo(cx, cy, cx + r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy + r);
  ctx.quadraticCurveTo(cx, cy, cx - r, cy);
  ctx.quadraticCurveTo(cx, cy, cx, cy - r);
  ctx.fill();
  ctx.restore();
}

export function drawSingleStroke(ctx, stroke, width, height) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  const lineW = Math.max(2, stroke.sizeRatio * width);
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const tracePath = () => {
    ctx.beginPath();
    const p0x = pts[0].x * width;
    const p0y = pts[0].y * height;
    ctx.moveTo(p0x, p0y);
    if (pts.length === 1) {
      ctx.lineTo(p0x + 0.01, p0y + 0.01);
    } else {
      for (let i = 1; i < pts.length; i++) {
        ctx.lineTo(pts[i].x * width, pts[i].y * height);
      }
    }
  };

  if (stroke.brush === 'neon') {
    // Lớp hào quang màu bên ngoài
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = lineW * 1.45;
    ctx.shadowColor = stroke.color;
    ctx.shadowBlur = lineW * 2.2;
    tracePath();
    ctx.stroke();

    // Lõi trắng sáng bên trong
    ctx.shadowBlur = 0;
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = Math.max(1.5, lineW * 0.52);
    tracePath();
    ctx.stroke();
  } else if (stroke.brush === 'sparkle') {
    // Nét mảnh nền pastel
    ctx.strokeStyle = stroke.color;
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = Math.max(1.5, lineW * 0.55);
    tracePath();
    ctx.stroke();

    // Rải sao kim tuyến dọc theo nét vẽ (tọa độ xác định theo chỉ số để không nhấp nháy)
    ctx.globalAlpha = 1;
    let accum = 0;
    const stepDist = Math.max(14, lineW * 2.1);
    for (let i = 0; i < pts.length; i++) {
      const px = pts[i].x * width;
      const py = pts[i].y * height;
      if (i > 0) {
        const prev = pts[i - 1];
        accum += Math.hypot(px - prev.x * width, py - prev.y * height);
      }
      if (i === 0 || accum >= stepDist) {
        accum = 0;
        const ox = (((i * 37) % 11) - 5) * (lineW * 0.15);
        const oy = (((i * 53) % 11) - 5) * (lineW * 0.15);
        drawMiniStar(ctx, px + ox, py + oy, lineW * 0.85, i % 2 === 0 ? '#FFFFFF' : stroke.color);
      }
    }
  } else {
    // Bút Pastel mịn
    ctx.strokeStyle = stroke.color;
    ctx.lineWidth = lineW;
    tracePath();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawDoodleStrokes(ctx, strokes, width, height) {
  if (!strokes || !strokes.length) return;
  strokes.forEach((stroke) => drawSingleStroke(ctx, stroke, width, height));
}

export class DoodleCanvasController {
  constructor(canvasEl, { getBrushConfig, onStrokeComplete }) {
    this.canvasEl = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.getBrushConfig = getBrushConfig;
    this.onStrokeComplete = onStrokeComplete;
    this.enabled = false;
    this.activeStroke = null;
    this.pointerId = null;

    this._onPointerDown = this._onPointerDown.bind(this);
    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);

    canvasEl.addEventListener('pointerdown', this._onPointerDown);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  setEnabled(enabled) {
    this.enabled = Boolean(enabled);
    this.canvasEl.classList.toggle('is-drawing-active', this.enabled);
    if (!this.enabled) {
      this._clearLiveCanvas();
    }
  }

  _syncCanvasResolution() {
    const rect = this.canvasEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.round(rect.width * dpr));
    const targetH = Math.max(1, Math.round(rect.height * dpr));
    if (this.canvasEl.width !== targetW || this.canvasEl.height !== targetH) {
      this.canvasEl.width = targetW;
      this.canvasEl.height = targetH;
    }
    return rect;
  }

  _clearLiveCanvas() {
    this.ctx.clearRect(0, 0, this.canvasEl.width, this.canvasEl.height);
  }

  _onPointerDown(e) {
    if (!this.enabled) return;
    e.preventDefault();
    e.stopPropagation();

    const rect = this._syncCanvasResolution();
    this.pointerId = e.pointerId;
    try {
      this.canvasEl.setPointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const cfg = this.getBrushConfig();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));

    this.activeStroke = {
      brush: cfg.brush || 'pastel',
      color: cfg.color || '#FF7AA2',
      sizeRatio: cfg.sizeRatio || 0.012,
      points: [{ x, y }],
    };

    this._clearLiveCanvas();
    drawSingleStroke(this.ctx, this.activeStroke, this.canvasEl.width, this.canvasEl.height);
  }

  _onPointerMove(e) {
    if (!this.activeStroke || e.pointerId !== this.pointerId) return;
    const rect = this.canvasEl.getBoundingClientRect();
    const x = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    const y = Math.min(1, Math.max(0, (e.clientY - rect.top) / Math.max(1, rect.height)));

    const pts = this.activeStroke.points;
    const last = pts[pts.length - 1];
    if (Math.hypot(x - last.x, y - last.y) < 0.003) return;

    pts.push({ x, y });
    this._clearLiveCanvas();
    drawSingleStroke(this.ctx, this.activeStroke, this.canvasEl.width, this.canvasEl.height);
  }

  _onPointerUp(e) {
    if (!this.activeStroke || (this.pointerId !== null && e.pointerId !== this.pointerId)) return;
    const finished = this.activeStroke;
    this.activeStroke = null;
    try {
      if (this.canvasEl.hasPointerCapture?.(this.pointerId)) {
        this.canvasEl.releasePointerCapture(this.pointerId);
      }
    } catch {
      // ignore
    }
    this.pointerId = null;
    this._clearLiveCanvas();
    this.onStrokeComplete?.(finished);
  }
}
