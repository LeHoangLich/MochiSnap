/**
 * MochiSnap — Chụp cùng Idol / Bạn ở xa (Camera Live Cutout Overlay)
 * Hiển thị ảnh tách nền trực tiếp trên khung Camera, kéo thả/phóng to/lật ngang
 * và vẽ gộp khớp 100% tọa độ vào ảnh chụp gốc (712 × 534 px).
 */

export class CameraIdolOverlay {
  constructor(stageLayerEl) {
    this.layerEl = stageLayerEl;
    this.image = null;
    this.src = '';
    this.visible = true;
    // Tọa độ chuẩn hóa 0..1 theo khung camera 4:3
    this.x = 0.72;
    this.y = 0.62;
    this.size = 0.56; // Tỷ lệ chiều rộng theo chiều rộng khung camera
    this.flipX = false;
    this.opacity = 0.92;
    this.dragState = null;

    this._onPointerMove = this._onPointerMove.bind(this);
    this._onPointerUp = this._onPointerUp.bind(this);
    window.addEventListener('pointermove', this._onPointerMove);
    window.addEventListener('pointerup', this._onPointerUp);
    window.addEventListener('pointercancel', this._onPointerUp);
  }

  hasActiveImage() {
    return Boolean(this.image && this.visible);
  }

  setImage(img, src) {
    this.image = img;
    this.src = src;
    this.visible = true;
    this.x = 0.72;
    this.y = 0.62;
    this.size = 0.54;
    this.flipX = false;
    this.renderDOM();
  }

  clear() {
    this.image = null;
    this.src = '';
    this.layerEl.innerHTML = '';
    this.layerEl.classList.add('hidden');
  }

  setSize(ratio) {
    this.size = Math.min(1.0, Math.max(0.24, ratio));
    this._applyNodeStyle();
  }

  setOpacity(alpha) {
    this.opacity = Math.min(1.0, Math.max(0.35, alpha));
    this._applyNodeStyle();
  }

  toggleFlip() {
    this.flipX = !this.flipX;
    this._applyNodeStyle();
  }

  _applyNodeStyle() {
    const node = this.layerEl.querySelector('.idol-live-item');
    if (!node) return;
    node.style.left = `${this.x * 100}%`;
    node.style.top = `${this.y * 100}%`;
    node.style.width = `${this.size * 100}%`;
    node.style.opacity = String(this.opacity);
    node.style.transform = `translate(-50%, -50%) scaleX(${this.flipX ? -1 : 1})`;
  }

  renderDOM() {
    if (!this.hasActiveImage()) {
      this.layerEl.innerHTML = '';
      this.layerEl.classList.add('hidden');
      return;
    }

    this.layerEl.classList.remove('hidden');
    this.layerEl.innerHTML = '';

    const node = document.createElement('div');
    node.className = 'idol-live-item';
    const img = document.createElement('img');
    img.src = this.src;
    img.alt = 'Ảnh chụp cùng Idol';
    img.draggable = false;
    node.appendChild(img);

    node.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try {
        node.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      const rect = this.layerEl.getBoundingClientRect();
      this.dragState = {
        pointerId: e.pointerId,
        node,
        rect,
        startX: e.clientX,
        startY: e.clientY,
        origX: this.x,
        origY: this.y,
      };
    });

    this.layerEl.appendChild(node);
    this._applyNodeStyle();
  }

  _onPointerMove(e) {
    if (!this.dragState) return;
    const ds = this.dragState;
    const dx = (e.clientX - ds.startX) / Math.max(1, ds.rect.width);
    const dy = (e.clientY - ds.startY) / Math.max(1, ds.rect.height);
    this.x = Math.min(0.98, Math.max(0.02, ds.origX + dx));
    this.y = Math.min(0.98, Math.max(0.02, ds.origY + dy));
    this._applyNodeStyle();
  }

  _onPointerUp() {
    if (!this.dragState) return;
    const ds = this.dragState;
    this.dragState = null;
    try {
      if (ds.node.hasPointerCapture?.(ds.pointerId)) {
        ds.node.releasePointerCapture(ds.pointerId);
      }
    } catch {
      // ignore
    }
  }

  /**
   * Vẽ lớp Idol đè lên ảnh chụp gốc (712 × 534 px hoặc khung Live Photo) khớp 100% vị trí preview
   */
  drawOnCanvas(ctx, dstW, dstH) {
    if (!this.hasActiveImage()) return;
    const img = this.image;
    const drawW = this.size * dstW;
    const aspect = img.naturalWidth ? img.naturalHeight / img.naturalWidth : 1;
    const drawH = drawW * aspect;
    const cx = this.x * dstW;
    const cy = this.y * dstH;

    ctx.save();
    ctx.translate(cx, cy);
    if (this.flipX) ctx.scale(-1, 1);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  }
}
