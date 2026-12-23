/**
 * MochiSnap — Bộ điều khiển ứng dụng chính (Giai đoạn 2: Đa bố cục, Thư viện khung PNG, Sticker kéo thả, ImageCapture HD)
 */
import {
  BACKGROUNDS,
  DOODLE_COLORS,
  FILTERS,
  FOOTER_FONTS,
  LAYOUTS,
  LAYOUT_ORDER,
  OVERLAYS,
} from './constants.js';
import { CameraManager, loadImageFileToRawShot, mapCameraError } from './camera.js';
import { playCountdownBeep, playShutterSound, unlockAudio } from './audio.js';
import { getMochiSpeech, renderMochiSVG } from './mascot.js';
import { createFrameTemplateCanvas, StripRenderer } from './renderer.js';
import { buildFilename, canvasToBlob, downloadBlob, shareBlob } from './export.js';
import {
  getCustomStickers,
  getStickerDataUrl,
  preloadAllStickers,
  registerCustomStickerFromFile,
  registerTextSticker,
  removeCustomSticker,
  STICKER_PACK,
  StickerOverlayController,
} from './stickers.js';
import { renderQrSvg } from './qr.js';
import { CameraIdolOverlay } from './idol-overlay.js';
import { DoodleCanvasController } from './doodle.js';
import { captureLiveFrame, exportLiveStripGif, exportLiveStripVideo } from './live-photo.js';

const POSE_PAUSE_MS = 900;

const state = {
  activeLayoutId: 'strip-1x4',
  rawShots: [null, null, null, null],
  activeFilter: 'original',
  activeBg: 'solid-cream',
  activeOverlay: 'none',

  // Thư viện khung PNG & khung tải lên riêng
  presetFrames: [],
  activePresetFrameId: null,
  presetFrameImage: null,
  presetFrameLayoutId: null,
  customFrameImage: null,
  customFrameName: '',
  hideFooterOnFrame: false,

  footerTitle: 'MochiSnap',
  footerFont: 'quicksand',
  footerColor: 'auto',
  showDate: true,
  countdownSec: 3,
  mirrored: true,
  soundEnabled: true,
  hdCaptureEnabled: true,
  exportFormat: 'png',

  // Phase 5: Studio Cam (Đèn chụp đêm, Sáng/Mịn, Chụp dư, Đổi chỗ, Live Photo)
  ringLightMode: 'off',
  ringLightIntensity: 80,
  beautyExposure: 0,
  beautySoftGlow: 0,
  extraTakesEnabled: false,
  takePool: [],
  swapSourceIndex: -1,
  livePhotoEnabled: true,
  liveClips: [null, null, null, null],

  // Sticker kéo thả
  stickers: [],
  selectedStickerId: null,
  draggingStickerId: null,

  // Phase 5: Vẽ tay Purikura Doodle
  drawMode: false,
  doodleBrush: 'pastel',
  doodleColor: '#FF7AA2',
  doodleSize: 0.013,
  doodleStrokes: [],

  isCapturing: false,
  cancelRequested: false,
  activeSlotIndex: -1,
  pendingSingleUploadSlot: -1,
};

const els = {
  mascotAvatar: document.getElementById('mascotAvatar'),
  mascotSpeech: document.getElementById('mascotSpeech'),
  placeholderMascot: document.getElementById('placeholderMascot'),
  layoutSelector: document.getElementById('layoutSelector'),
  ringLightFrame: document.getElementById('ringLightFrame'),
  idolStageLayer: document.getElementById('idolStageLayer'),

  cameraVideo: document.getElementById('cameraVideo'),
  stagePlaceholder: document.getElementById('stagePlaceholder'),
  stageError: document.getElementById('stageError'),
  errorTitle: document.getElementById('errorTitle'),
  errorMessage: document.getElementById('errorMessage'),
  badgeLive: document.getElementById('badgeLive'),
  badgeFilter: document.getElementById('badgeFilter'),
  badgeStep: document.getElementById('badgeStep'),
  countdownOverlay: document.getElementById('countdownOverlay'),
  countdownNumber: document.getElementById('countdownNumber'),
  countdownHint: document.getElementById('countdownHint'),
  flashOverlay: document.getElementById('flashOverlay'),

  btnStartCameraHero: document.getElementById('btnStartCameraHero'),
  btnUploadHero: document.getElementById('btnUploadHero'),
  btnRetryCamera: document.getElementById('btnRetryCamera'),
  btnUploadFromError: document.getElementById('btnUploadFromError'),
  btnToggleCamera: document.getElementById('btnToggleCamera'),
  labelToggleCamera: document.getElementById('labelToggleCamera'),
  btnSwitchCamera: document.getElementById('btnSwitchCamera'),
  btnToggleMirror: document.getElementById('btnToggleMirror'),
  btnToggleSound: document.getElementById('btnToggleSound'),
  iconSound: document.getElementById('iconSound'),
  btnToggleHD: document.getElementById('btnToggleHD'),
  btnToggleStudioCam: document.getElementById('btnToggleStudioCam'),
  studioCamDrawer: document.getElementById('studioCamDrawer'),
  rangeRingIntensity: document.getElementById('rangeRingIntensity'),
  rangeExposure: document.getElementById('rangeExposure'),
  valExposure: document.getElementById('valExposure'),
  rangeSoftGlow: document.getElementById('rangeSoftGlow'),
  valSoftGlow: document.getElementById('valSoftGlow'),
  btnUploadIdol: document.getElementById('btnUploadIdol'),
  chkIdolRemoveBg: document.getElementById('chkIdolRemoveBg'),
  btnFlipIdol: document.getElementById('btnFlipIdol'),
  btnRemoveIdol: document.getElementById('btnRemoveIdol'),
  idolSizeRow: document.getElementById('idolSizeRow'),
  rangeIdolSize: document.getElementById('rangeIdolSize'),
  idolUploadStatus: document.getElementById('idolUploadStatus'),
  chkExtraTakes: document.getElementById('chkExtraTakes'),
  chkLivePhoto: document.getElementById('chkLivePhoto'),
  takePoolSection: document.getElementById('takePoolSection'),
  takePoolGrid: document.getElementById('takePoolGrid'),
  btnClearTakePool: document.getElementById('btnClearTakePool'),
  btnCaptureAll: document.getElementById('btnCaptureAll'),
  labelCaptureAll: document.getElementById('labelCaptureAll'),
  btnUploadMulti: document.getElementById('btnUploadMulti'),
  btnClearAll: document.getElementById('btnClearAll'),

  slotsHeadingText: document.getElementById('slotsHeadingText'),
  shotCountPill: document.getElementById('shotCountPill'),
  slotsGrid: document.getElementById('slotsGrid'),

  filterOptions: document.getElementById('filterOptions'),
  bgOptions: document.getElementById('bgOptions'),
  overlayOptions: document.getElementById('overlayOptions'),
  stickerOptions: document.getElementById('stickerOptions'),
  presetFrameOptions: document.getElementById('presetFrameOptions'),

  btnStickerSmaller: document.getElementById('btnStickerSmaller'),
  btnStickerLarger: document.getElementById('btnStickerLarger'),
  btnStickerRotLeft: document.getElementById('btnStickerRotLeft'),
  btnStickerRotRight: document.getElementById('btnStickerRotRight'),
  btnStickerDeleteOne: document.getElementById('btnStickerDeleteOne'),
  btnStickerClearAll: document.getElementById('btnStickerClearAll'),
  btnUploadSticker: document.getElementById('btnUploadSticker'),
  chkStickerRemoveBg: document.getElementById('chkStickerRemoveBg'),
  chkStickerWhiteOutline: document.getElementById('chkStickerWhiteOutline'),
  stickerUploadStatus: document.getElementById('stickerUploadStatus'),

  inputFooterTitle: document.getElementById('inputFooterTitle'),
  chkShowDate: document.getElementById('chkShowDate'),
  chkHideFooterOnFrame: document.getElementById('chkHideFooterOnFrame'),
  customFrameHeading: document.getElementById('customFrameHeading'),
  customFrameStatus: document.getElementById('customFrameStatus'),
  btnUploadFrame: document.getElementById('btnUploadFrame'),
  btnRemoveFrame: document.getElementById('btnRemoveFrame'),
  btnDownloadTemplate: document.getElementById('btnDownloadTemplate'),

  previewSection: document.getElementById('previewSection'),
  previewDimLabel: document.getElementById('previewDimLabel'),
  stripStage: document.getElementById('stripStage'),
  stripPreviewImg: document.getElementById('stripPreviewImg'),
  stickerStageOverlay: document.getElementById('stickerStageOverlay'),
  btnToggleDrawMode: document.getElementById('btnToggleDrawMode'),
  doodleColorRow: document.getElementById('doodleColorRow'),
  btnDoodleUndo: document.getElementById('btnDoodleUndo'),
  btnDoodleClear: document.getElementById('btnDoodleClear'),
  footerFontRow: document.getElementById('footerFontRow'),
  footerColorRow: document.getElementById('footerColorRow'),
  inputFreeText: document.getElementById('inputFreeText'),
  selectTextBg: document.getElementById('selectTextBg'),
  btnAddFreeText: document.getElementById('btnAddFreeText'),
  doodleStageCanvas: document.getElementById('doodleStageCanvas'),

  btnDownloadStrip: document.getElementById('btnDownloadStrip'),
  btnCreateQr: document.getElementById('btnCreateQr'),
  btnShareStrip: document.getElementById('btnShareStrip'),
  btnExportLiveVideo: document.getElementById('btnExportLiveVideo'),
  btnExportLiveGif: document.getElementById('btnExportLiveGif'),
  btnRetakeAll: document.getElementById('btnRetakeAll'),

  qrModal: document.getElementById('qrModal'),
  btnCloseQrModal: document.getElementById('btnCloseQrModal'),
  qrSvgContainer: document.getElementById('qrSvgContainer'),
  qrShareUrlInput: document.getElementById('qrShareUrlInput'),
  btnCopyQrLink: document.getElementById('btnCopyQrLink'),
  qrOpenPageLink: document.getElementById('qrOpenPageLink'),
  btnDeleteQrShare: document.getElementById('btnDeleteQrShare'),

  toast: document.getElementById('toast'),
  fileInputMulti: document.getElementById('fileInputMulti'),
  fileInputSingle: document.getElementById('fileInputSingle'),
  fileInputFrame: document.getElementById('fileInputFrame'),
  fileInputSticker: document.getElementById('fileInputSticker'),
  fileInputIdol: document.getElementById('fileInputIdol'),
};

const camera = new CameraManager(els.cameraVideo);
const renderer = new StripRenderer();
const idolOverlay = new CameraIdolOverlay(els.idolStageLayer);
const frameImageCache = new Map();

let currentPreviewUrl = null;
let latestStripBlob = null;
let renderTimer = null;
let toastTimer = null;
let stickerSeq = 1;
let frameLoadSeq = 0;
let activeQrShare = null;

function trackAnalytics(type) {
  const payload = {
    type,
    layout: state.activeLayoutId,
    filter: state.activeFilter,
    bg: state.activeBg,
    overlay: state.activeOverlay,
    frame: state.activePresetFrameId || (state.customFrameImage ? 'custom-upload' : 'none'),
  };
  fetch('/api/analytics/event', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Failed to read blob'));
    reader.readAsDataURL(blob);
  });
}

function getActiveLayout() {
  return LAYOUTS[state.activeLayoutId] || LAYOUTS['strip-1x4'];
}

function setMascot(mood, customText = '') {
  const svg = renderMochiSVG(mood);
  els.mascotAvatar.innerHTML = svg;
  els.mascotSpeech.textContent = customText || getMochiSpeech(mood);
  if (mood === 'idle' || mood === 'error') {
    els.placeholderMascot.innerHTML = svg;
  }
}

function showToast(message, duration = 2600) {
  els.toast.textContent = message;
  els.toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    els.toast.classList.add('hidden');
  }, duration);
}

function sleep(ms) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function updateVideoStyle() {
  const filterMeta = FILTERS.find((f) => f.id === state.activeFilter) || FILTERS[0];
  const parts = [];
  if (filterMeta.css && filterMeta.css !== 'none') parts.push(filterMeta.css);
  const bright = 1 + state.beautyExposure * 0.01 + (state.beautySoftGlow / 100) * 0.08;
  const contrast = 1 - (state.beautySoftGlow / 100) * 0.06;
  if (Math.abs(bright - 1) > 0.005) parts.push(`brightness(${bright.toFixed(2)})`);
  if (Math.abs(contrast - 1) > 0.005) parts.push(`contrast(${contrast.toFixed(2)})`);

  els.cameraVideo.style.filter = parts.length ? parts.join(' ') : 'none';
  els.cameraVideo.classList.toggle('is-mirrored', state.mirrored);
  els.badgeFilter.textContent = filterMeta.name;
  els.btnToggleMirror.classList.toggle('is-active', state.mirrored);
  els.btnToggleMirror.setAttribute('aria-pressed', String(state.mirrored));
}

function updateRingLight() {
  const mode = state.ringLightMode;
  const alpha = (state.ringLightIntensity / 100).toFixed(2);
  const colors = {
    warm: `rgba(255, 245, 224, ${alpha})`,
    pink: `rgba(255, 210, 226, ${alpha})`,
    daylight: `rgba(236, 248, 255, ${alpha})`,
  };
  if (mode === 'off' || !colors[mode]) {
    els.ringLightFrame.classList.add('hidden');
    els.ringLightFrame.style.boxShadow = '';
    els.rangeRingIntensity.classList.add('hidden');
    return;
  }
  els.ringLightFrame.classList.remove('hidden');
  els.ringLightFrame.style.boxShadow = `inset 0 0 0 22px ${colors[mode]}, inset 0 0 90px 28px ${colors[mode]}`;
  els.rangeRingIntensity.classList.remove('hidden');
}

function updateLiveExportButtons() {
  const count = getActiveLayout().shotCount;
  const hasLive = state.liveClips.slice(0, count).some((c) => Array.isArray(c) && c.length > 1);
  els.btnExportLiveVideo.classList.toggle('hidden', !hasLive);
  els.btnExportLiveGif.classList.toggle('hidden', !hasLive);
}

function updateCameraUI() {
  const active = camera.isActive;
  els.stagePlaceholder.classList.toggle('hidden', active || !els.stageError.classList.contains('hidden'));
  els.badgeLive.classList.toggle('hidden', !active);
  els.btnSwitchCamera.disabled = !active || state.isCapturing;
  els.btnToggleCamera.classList.toggle('is-active', active);
  els.labelToggleCamera.textContent = active ? 'Tắt cam' : 'Bật cam';
}

function showCameraError(err) {
  const info = mapCameraError(err);
  els.errorTitle.textContent = info.title;
  els.errorMessage.textContent = info.message;
  els.stageError.classList.remove('hidden');
  els.stagePlaceholder.classList.add('hidden');
  els.badgeLive.classList.add('hidden');
  els.btnSwitchCamera.disabled = true;
  els.btnToggleCamera.classList.remove('is-active');
  els.labelToggleCamera.textContent = 'Bật cam';
  setMascot('error');
}

async function startCamera(facingMode = camera.facingMode) {
  unlockAudio();
  els.stageError.classList.add('hidden');
  try {
    const activeFacing = await camera.start(facingMode);
    state.mirrored = activeFacing === 'user';
    updateVideoStyle();
    updateCameraUI();
    setMascot('ready');
  } catch (err) {
    showCameraError(err);
  }
}

function stopCamera() {
  camera.stop();
  els.stageError.classList.add('hidden');
  updateCameraUI();
  setMascot('idle');
}

function triggerFlash() {
  els.flashOverlay.classList.remove('is-flashing');
  void els.flashOverlay.offsetWidth;
  els.flashOverlay.classList.add('is-flashing');
}

function countFilledActiveShots() {
  const needed = getActiveLayout().shotCount;
  return state.rawShots.slice(0, needed).filter(Boolean).length;
}

function updateLayoutDependentUI() {
  const layout = getActiveLayout();
  const count = layout.shotCount;

  els.slotsHeadingText.textContent = `${count} khung ảnh của bạn`;
  if (!state.isCapturing) {
    if (state.extraTakesEnabled) {
      els.labelCaptureAll.textContent = `Chụp ${count + 2} chọn ${count}`;
    } else {
      els.labelCaptureAll.textContent = count === 1 ? 'Chụp 1 tấm ngay' : `Chụp ${count} tấm tự động`;
    }
  }
  els.previewDimLabel.textContent = `${layout.width} × ${layout.height}`;
  els.customFrameHeading.textContent = `Khung PNG riêng (${layout.width} × ${layout.height} px)`;
  els.btnDownloadTemplate.textContent = `📐 Tải mẫu ${layout.width}×${layout.height}`;
  els.stripStage.style.maxWidth = `${layout.previewMaxWidth}px`;

  els.layoutSelector.querySelectorAll('.layout-pill').forEach((btn) => {
    const active = btn.dataset.layoutId === state.activeLayoutId;
    btn.classList.toggle('is-active', active);
    btn.setAttribute('aria-checked', String(active));
  });
}

function renderSlots() {
  const layout = getActiveLayout();
  const count = layout.shotCount;
  const filled = countFilledActiveShots();

  els.shotCountPill.textContent = `${filled}/${count}`;
  els.btnClearAll.disabled = state.rawShots.filter(Boolean).length === 0 || state.isCapturing;

  els.slotsGrid.style.gridTemplateColumns = count === 1 ? 'minmax(0, 220px)' : '';
  els.slotsGrid.innerHTML = '';

  for (let idx = 0; idx < count; idx++) {
    const rawCanvas = state.rawShots[idx];
    const card = document.createElement('div');
    card.className = 'slot-card';
    if (rawCanvas) card.classList.add('is-filled');
    if (state.activeSlotIndex === idx) card.classList.add('is-active-slot');
    if (state.swapSourceIndex === idx) card.classList.add('is-swap-source');

    const thumb = document.createElement('div');
    thumb.className = 'slot-thumb';

    const badge = document.createElement('span');
    badge.className = 'slot-badge';
    badge.textContent = `#${idx + 1}`;
    thumb.appendChild(badge);

    if (rawCanvas) {
      const img = document.createElement('img');
      img.src = rawCanvas.toDataURL('image/jpeg', 0.72);
      img.alt = `Ảnh ô số ${idx + 1}`;
      thumb.appendChild(img);
    } else {
      const num = document.createElement('span');
      num.className = 'slot-empty-num';
      num.textContent = `0${idx + 1}`;
      thumb.appendChild(num);
    }

    const controls = document.createElement('div');
    controls.className = 'slot-controls';

    const btnRetake = document.createElement('button');
    btnRetake.type = 'button';
    btnRetake.className = 'slot-mini-btn';
    btnRetake.title = `Chụp lại ô ${idx + 1}`;
    btnRetake.textContent = '📷';
    btnRetake.disabled = state.isCapturing;
    btnRetake.addEventListener('click', () => captureSingleSlot(idx));

    const btnUpload = document.createElement('button');
    btnUpload.type = 'button';
    btnUpload.className = 'slot-mini-btn';
    btnUpload.title = `Chọn ảnh từ máy cho ô ${idx + 1}`;
    btnUpload.textContent = '🖼️';
    btnUpload.disabled = state.isCapturing;
    btnUpload.addEventListener('click', () => {
      state.pendingSingleUploadSlot = idx;
      els.fileInputSingle.value = '';
      els.fileInputSingle.click();
    });

    const btnSwap = document.createElement('button');
    btnSwap.type = 'button';
    btnSwap.className = 'slot-mini-btn';
    btnSwap.title = state.swapSourceIndex === -1 ? `Đổi chỗ ô ${idx + 1}` : `Đổi với ô #${state.swapSourceIndex + 1}`;
    btnSwap.textContent = '⇄';
    btnSwap.disabled = count < 2 || state.isCapturing;
    btnSwap.addEventListener('click', () => {
      if (state.swapSourceIndex === -1) {
        state.swapSourceIndex = idx;
        renderSlots();
        showToast(`Đang chọn ô #${idx + 1} — bấm ⇄ ở ô khác để đổi chỗ!`);
      } else if (state.swapSourceIndex === idx) {
        state.swapSourceIndex = -1;
        renderSlots();
      } else {
        const a = state.swapSourceIndex;
        const b = idx;
        [state.rawShots[a], state.rawShots[b]] = [state.rawShots[b], state.rawShots[a]];
        [state.liveClips[a], state.liveClips[b]] = [state.liveClips[b], state.liveClips[a]];
        state.swapSourceIndex = -1;
        renderSlots();
        scheduleStripRender(10);
        showToast(`Đã đổi chỗ ô #${a + 1} ↔ #${b + 1}!`);
      }
    });

    const btnDel = document.createElement('button');
    btnDel.type = 'button';
    btnDel.className = 'slot-mini-btn';
    btnDel.title = `Xóa ô ${idx + 1}`;
    btnDel.textContent = '🗑️';
    btnDel.disabled = !rawCanvas || state.isCapturing;
    btnDel.addEventListener('click', () => {
      state.rawShots[idx] = null;
      state.liveClips[idx] = null;
      if (state.swapSourceIndex === idx) state.swapSourceIndex = -1;
      renderSlots();
      updateLiveExportButtons();
      scheduleStripRender();
    });

    controls.append(btnRetake, btnUpload, btnSwap, btnDel);
    card.append(thumb, controls);
    els.slotsGrid.appendChild(card);
  }

  renderTakePool();
}

function renderTakePool() {
  if (!state.takePool.length) {
    els.takePoolSection.classList.add('hidden');
    els.takePoolGrid.innerHTML = '';
    return;
  }

  els.takePoolSection.classList.remove('hidden');
  els.takePoolGrid.innerHTML = '';
  const limit = getActiveLayout().shotCount;

  state.takePool.forEach((item, poolIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'take-pool-btn';
    btn.title = `Chọn tấm #${poolIdx + 1} đưa vào ô đang chọn (hoặc ô tiếp theo)`;
    const img = document.createElement('img');
    img.src = item.shot.toDataURL('image/jpeg', 0.68);
    img.alt = `Ảnh chụp dư #${poolIdx + 1}`;
    btn.appendChild(img);

    btn.addEventListener('click', () => {
      let targetIdx = state.swapSourceIndex >= 0 && state.swapSourceIndex < limit
        ? state.swapSourceIndex
        : state.rawShots.slice(0, limit).findIndex((s) => !s);
      if (targetIdx === -1) targetIdx = poolIdx % limit;

      state.rawShots[targetIdx] = item.shot;
      state.liveClips[targetIdx] = item.clip || null;
      state.swapSourceIndex = -1;
      renderSlots();
      updateLiveExportButtons();
      scheduleStripRender(10);
      showToast(`Đã đưa ảnh kho #${poolIdx + 1} vào ô #${targetIdx + 1}!`);
    });

    els.takePoolGrid.appendChild(btn);
  });
}

async function renderStripNow() {
  const stripCanvas = renderer.render(state);
  try {
    const blob = await canvasToBlob(stripCanvas, state.exportFormat);
    latestStripBlob = blob;
    const nextUrl = URL.createObjectURL(blob);
    els.stripPreviewImg.src = nextUrl;

    if (currentPreviewUrl) {
      URL.revokeObjectURL(currentPreviewUrl);
    }
    currentPreviewUrl = nextUrl;
  } catch {
    showToast('Không thể cập nhật ảnh xem trước.');
  }
}

function scheduleStripRender(delay = 30) {
  window.clearTimeout(renderTimer);
  renderTimer = window.setTimeout(() => {
    renderStripNow();
  }, delay);
}

// --- Sticker Controller ---
function updateStickerToolbar() {
  const hasSelected = Boolean(state.selectedStickerId && state.stickers.some((s) => s.id === state.selectedStickerId));
  const hasAny = state.stickers.length > 0;
  els.btnStickerSmaller.disabled = !hasSelected;
  els.btnStickerLarger.disabled = !hasSelected;
  els.btnStickerRotLeft.disabled = !hasSelected;
  els.btnStickerRotRight.disabled = !hasSelected;
  els.btnStickerDeleteOne.disabled = !hasSelected;
  els.btnStickerClearAll.disabled = !hasAny;
}

const stickerController = new StickerOverlayController(els.stickerStageOverlay, {
  onSelect(id) {
    if (state.selectedStickerId === id) return;
    state.selectedStickerId = id;
    stickerController.sync(state.stickers, state.selectedStickerId, state.draggingStickerId);
    updateStickerToolbar();
  },
  onDragStart(id) {
    state.draggingStickerId = id;
    renderStripNow();
  },
  onChange() {
    // Cập nhật DOM 60fps trong lúc kéo, không chặn luồng bằng toBlob()
  },
  onCommit() {
    state.draggingStickerId = null;
    renderStripNow();
  },
  onDelete(id) {
    state.stickers = state.stickers.filter((s) => s.id !== id);
    if (state.selectedStickerId === id) {
      state.selectedStickerId = null;
    }
    if (state.draggingStickerId === id) {
      state.draggingStickerId = null;
    }
    stickerController.sync(state.stickers, state.selectedStickerId);
    updateStickerToolbar();
    scheduleStripRender(10);
  },
});

function syncStickersAndRender() {
  stickerController.sync(state.stickers, state.selectedStickerId);
  updateStickerToolbar();
  scheduleStripRender(10);
}

function addStickerToStage(stickerId) {
  const offset = (state.stickers.length % 5) * 0.04;
  const newItem = {
    id: `st-${stickerSeq++}`,
    stickerId,
    x: Math.min(0.82, 0.46 + offset),
    y: Math.min(0.82, 0.24 + offset * 2),
    size: 0.22,
    rotation: 0,
  };
  state.stickers.push(newItem);
  state.selectedStickerId = newItem.id;
  syncStickersAndRender();
}

function mutateSelectedSticker(mutator) {
  const target = state.stickers.find((s) => s.id === state.selectedStickerId);
  if (!target) return;
  mutator(target);
  syncStickersAndRender();
}

const doodleController = new DoodleCanvasController(els.doodleStageCanvas, {
  getBrushConfig: () => ({
    brush: state.doodleBrush,
    color: state.doodleColor,
    sizeRatio: state.doodleSize,
  }),
  onStrokeComplete(stroke) {
    state.doodleStrokes.push(stroke);
    updateDoodleButtons();
    renderStripNow();
  },
});

function updateDoodleButtons() {
  const hasStrokes = state.doodleStrokes.length > 0;
  els.btnDoodleUndo.disabled = !hasStrokes;
  els.btnDoodleClear.disabled = !hasStrokes;
  els.btnToggleDrawMode.classList.toggle('btn-primary', state.drawMode);
  els.btnToggleDrawMode.classList.toggle('btn-soft', !state.drawMode);
  els.btnToggleDrawMode.setAttribute('aria-pressed', String(state.drawMode));
  els.btnToggleDrawMode.textContent = state.drawMode ? '✅ Đang vẽ (bấm để tắt)' : '✏️ Bật chế độ vẽ';
}

function setDrawMode(enabled) {
  state.drawMode = Boolean(enabled);
  doodleController.setEnabled(state.drawMode);
  if (state.drawMode && state.selectedStickerId) {
    state.selectedStickerId = null;
    stickerController.sync(state.stickers, null);
    updateStickerToolbar();
  }
  updateDoodleButtons();
}

// --- Preset Frame Library ---
function loadFrameImage(url) {
  if (frameImageCache.has(url)) {
    return Promise.resolve(frameImageCache.get(url));
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      frameImageCache.set(url, img);
      resolve(img);
    };
    img.onerror = () => reject(new Error(`Cannot load frame ${url}`));
    img.src = url;
  });
}

async function applyPresetFrame(frameId) {
  const reqId = ++frameLoadSeq;
  const targetLayoutId = state.activeLayoutId;
  state.activePresetFrameId = frameId;
  // Luôn gỡ ảnh khung cũ ngay lập tức để không bao giờ kéo giãn khung của bố cục khác
  state.presetFrameImage = null;
  state.presetFrameLayoutId = null;

  if (!frameId) {
    renderPresetFrameGallery();
    scheduleStripRender(10);
    return;
  }

  const meta = state.presetFrames.find((f) => f.id === frameId);
  const url = meta?.files?.[targetLayoutId];
  if (!url) {
    renderPresetFrameGallery();
    scheduleStripRender(10);
    return;
  }

  try {
    const img = await loadFrameImage(url);
    // Chống race-condition nếu người dùng vừa đổi bố cục hoặc đổi khung khác
    if (reqId !== frameLoadSeq || state.activeLayoutId !== targetLayoutId) return;

    state.customFrameImage = null;
    state.customFrameName = '';
    els.customFrameStatus.textContent = 'Chưa chọn khung PNG tải lên';
    els.btnRemoveFrame.classList.add('hidden');

    state.presetFrameImage = img;
    state.presetFrameLayoutId = targetLayoutId;
    renderPresetFrameGallery();
    scheduleStripRender(10);
  } catch {
    if (reqId !== frameLoadSeq) return;
    state.activePresetFrameId = null;
    renderPresetFrameGallery();
    scheduleStripRender(10);
    showToast('Không thể tải khung PNG từ thư viện (kiểm tra lại server).');
  }
}

function renderPresetFrameGallery() {
  els.presetFrameOptions.innerHTML = '';

  // Nút "Không khung"
  const noneBtn = document.createElement('button');
  noneBtn.type = 'button';
  noneBtn.className = `frame-thumb-card${!state.activePresetFrameId && !state.customFrameImage ? ' is-active' : ''}`;
  noneBtn.innerHTML = `
    <span class="frame-thumb-box"><span style="font-size:1.3rem">🚫</span></span>
    <span class="opt-label">Không khung</span>
  `;
  noneBtn.addEventListener('click', () => applyPresetFrame(null));
  els.presetFrameOptions.appendChild(noneBtn);

  state.presetFrames.forEach((frame) => {
    const thumbUrl = frame.files?.[state.activeLayoutId];
    if (!thumbUrl) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `frame-thumb-card${state.activePresetFrameId === frame.id ? ' is-active' : ''}`;
    btn.dataset.frameId = frame.id;
    const tagMarkup =
      frame.source === 'cms' && frame.tag
        ? `<span class="frame-tag-pill">${frame.tag}</span>`
        : '';
    btn.innerHTML = `
      <span class="frame-thumb-box"><img src="${thumbUrl}" alt="${frame.name}" loading="lazy" /></span>
      <span class="opt-label">${frame.badge || ''} ${frame.name}</span>
      ${tagMarkup}
    `;
    btn.addEventListener('click', () => applyPresetFrame(frame.id));
    els.presetFrameOptions.appendChild(btn);
  });
}

async function loadPresetFramesManifest() {
  try {
    const apiRes = await fetch('/api/frames');
    if (apiRes.ok) {
      const data = await apiRes.json();
      state.presetFrames = Array.isArray(data.frames) ? data.frames : [];
      renderPresetFrameGallery();
      return;
    }
  } catch {
    // fallback về manifest tĩnh khi chạy không có backend
  }

  try {
    const res = await fetch('./assets/frames/manifest.json');
    if (!res.ok) throw new Error('Manifest load failed');
    const data = await res.json();
    state.presetFrames = Array.isArray(data.frames) ? data.frames : [];
  } catch {
    state.presetFrames = [];
  }
  renderPresetFrameGallery();
}

// --- Capture Pipeline ---
async function runCountdown(slotIndex, totalLabel, liveClipOut = null) {
  const secs = state.countdownSec;
  if (secs <= 0) {
    if (liveClipOut && state.livePhotoEnabled) {
      const f = captureLiveFrame(els.cameraVideo, state.mirrored, idolOverlay);
      if (f) liveClipOut.push(f);
    }
    return true;
  }

  els.countdownOverlay.classList.remove('hidden');
  els.countdownHint.textContent = totalLabel
    ? `Chuẩn bị ${totalLabel} • Cười lên nào!`
    : `Chụp lại ô #${slotIndex + 1} • Cười lên nào!`;

  for (let s = secs; s >= 1; s--) {
    if (state.cancelRequested) {
      els.countdownOverlay.classList.add('hidden');
      return false;
    }

    els.countdownNumber.textContent = String(s);
    els.countdownNumber.style.animation = 'none';
    void els.countdownNumber.offsetWidth;
    els.countdownNumber.style.animation = '';

    if (state.soundEnabled) {
      playCountdownBeep(s === 1);
    }

    for (let step = 0; step < 10; step++) {
      if (state.cancelRequested) {
        els.countdownOverlay.classList.add('hidden');
        return false;
      }
      // Bắt 10 khung hình Live Photo trong 1.2 giây cuối trước khi màn trập kêu
      if (liveClipOut && state.livePhotoEnabled && s === 1 && liveClipOut.length < 10) {
        const lf = captureLiveFrame(els.cameraVideo, state.mirrored, idolOverlay);
        if (lf) liveClipOut.push(lf);
      }
      await sleep(100);
    }
  }

  els.countdownOverlay.classList.add('hidden');
  return !state.cancelRequested;
}

function setCapturingState(capturing) {
  state.isCapturing = capturing;
  const count = getActiveLayout().shotCount;
  els.btnCaptureAll.classList.toggle('is-capturing', capturing);
  els.labelCaptureAll.textContent = capturing
    ? 'Hủy chụp'
    : count === 1
      ? 'Chụp 1 tấm ngay'
      : `Chụp ${count} tấm tự động`;
  els.btnUploadMulti.disabled = capturing;
  els.btnSwitchCamera.disabled = !camera.isActive || capturing;
  if (!capturing) {
    state.activeSlotIndex = -1;
    els.badgeStep.classList.add('hidden');
  }
  renderSlots();
}

async function ensureCameraReady() {
  if (camera.isActive) return true;
  await startCamera(camera.facingMode);
  return camera.isActive;
}

async function captureSequence() {
  if (state.isCapturing) {
    state.cancelRequested = true;
    return;
  }

  unlockAudio();
  const ok = await ensureCameraReady();
  if (!ok) return;

  const layoutShots = getActiveLayout().shotCount;
  const totalShots = state.extraTakesEnabled ? layoutShots + 2 : layoutShots;
  if (state.extraTakesEnabled) state.takePool = [];
  state.cancelRequested = false;
  setCapturingState(true);
  setMascot('countdown');

  for (let i = 0; i < totalShots; i++) {
    if (state.cancelRequested) break;

    state.activeSlotIndex = i < layoutShots ? i : -1;
    els.badgeStep.textContent = `Tấm ${i + 1}/${totalShots}`;
    els.badgeStep.classList.remove('hidden');
    renderSlots();

    const clipFrames = [];
    const completed = await runCountdown(i, `tấm ${i + 1}/${totalShots}`, clipFrames);
    if (!completed) break;

    const frame = await camera.captureRawFrame(state.mirrored, state.hdCaptureEnabled);
    if (frame) {
      if (idolOverlay.hasActiveImage()) {
        idolOverlay.drawOnCanvas(frame.getContext('2d'), frame.width, frame.height);
      }
      if (state.soundEnabled) playShutterSound();
      triggerFlash();

      const validClip = clipFrames.length > 1 ? clipFrames : null;
      if (i < layoutShots) {
        state.rawShots[i] = frame;
        state.liveClips[i] = validClip;
      }
      if (state.extraTakesEnabled) {
        state.takePool.push({ shot: frame, clip: validClip });
      }
      setMascot('flash', `Tách! Xong tấm ${i + 1}/${totalShots} rồi nè 🍡`);
      renderSlots();
      updateLiveExportButtons();
      scheduleStripRender(10);
    }

    if (i < totalShots - 1 && !state.cancelRequested) {
      for (let step = 0; step < 9; step++) {
        if (state.cancelRequested) break;
        await sleep(POSE_PAUSE_MS / 9);
      }
    }
  }

  const wasCancelled = state.cancelRequested;
  state.cancelRequested = false;
  setCapturingState(false);

  if (wasCancelled) {
    setMascot('ready', 'Đã dừng chụp! Bạn có thể bấm từng ô để chụp tiếp nha.');
    showToast('Đã hủy phiên chụp.');
    return;
  }

  await renderStripNow();
  trackAnalytics('capture');
  setMascot('happy');
  showToast(`Hoàn thành ${totalShots} tấm ảnh siêu xinh! ✨`);

  if (window.innerWidth < 980) {
    els.previewSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}

async function captureSingleSlot(slotIdx) {
  if (state.isCapturing) return;

  unlockAudio();
  const ok = await ensureCameraReady();
  if (!ok) return;

  state.cancelRequested = false;
  state.activeSlotIndex = slotIdx;
  setCapturingState(true);
  els.badgeStep.textContent = `Chụp lại #${slotIdx + 1}`;
  els.badgeStep.classList.remove('hidden');
  setMascot('countdown', `Chuẩn bị chụp lại ô #${slotIdx + 1} nào! 🌸`);

  const clipFrames = [];
  const completed = await runCountdown(slotIdx, '', clipFrames);
  if (completed) {
    const frame = await camera.captureRawFrame(state.mirrored, state.hdCaptureEnabled);
    if (frame) {
      if (idolOverlay.hasActiveImage()) {
        idolOverlay.drawOnCanvas(frame.getContext('2d'), frame.width, frame.height);
      }
      if (state.soundEnabled) playShutterSound();
      triggerFlash();
      state.rawShots[slotIdx] = frame;
      state.liveClips[slotIdx] = clipFrames.length > 1 ? clipFrames : null;
      updateLiveExportButtons();
      showToast(`Đã cập nhật ảnh ô #${slotIdx + 1}!`);
    }
  }

  state.cancelRequested = false;
  setCapturingState(false);
  await renderStripNow();
  setMascot(countFilledActiveShots() === getActiveLayout().shotCount ? 'happy' : 'ready');
}

// --- Build UI Controls ---
function buildLayoutSelector() {
  const iconCells = {
    'strip-1x4': { cls: 'layout-icon-1x4', count: 4 },
    'grid-2x2': { cls: 'layout-icon-2x2', count: 4 },
    'strip-1x3': { cls: 'layout-icon-1x3', count: 3 },
    'single-1x1': { cls: 'layout-icon-1x1', count: 1 },
  };

  els.layoutSelector.innerHTML = '';
  LAYOUT_ORDER.forEach((layoutId) => {
    const layout = LAYOUTS[layoutId];
    const iconMeta = iconCells[layoutId];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `layout-pill${layoutId === state.activeLayoutId ? ' is-active' : ''}`;
    btn.dataset.layoutId = layoutId;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', String(layoutId === state.activeLayoutId));
    btn.innerHTML = `
      <span class="layout-icon ${iconMeta.cls}" aria-hidden="true">${'<i></i>'.repeat(iconMeta.count)}</span>
      <span>${layout.name}</span>
    `;
    btn.addEventListener('click', async () => {
      if (state.isCapturing || state.activeLayoutId === layoutId) return;
      state.activeLayoutId = layoutId;
      state.presetFrameImage = null;
      state.presetFrameLayoutId = null;
      updateLayoutDependentUI();
      renderSlots();
      renderPresetFrameGallery();
      if (state.activePresetFrameId) {
        await applyPresetFrame(state.activePresetFrameId);
      } else {
        scheduleStripRender(10);
      }
      showToast(`Đã chuyển sang bố cục ${layout.name} (${layout.width}×${layout.height})`);
    });
    els.layoutSelector.appendChild(btn);
  });
}

function buildCustomizerOptions() {
  els.filterOptions.innerHTML = '';
  FILTERS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `opt-card${f.id === state.activeFilter ? ' is-active' : ''}`;
    btn.dataset.filterId = f.id;
    btn.innerHTML = `
      <span class="opt-swatch" style="background:${f.swatch}"></span>
      <span class="opt-label">${f.name}</span>
    `;
    btn.addEventListener('click', () => {
      state.activeFilter = f.id;
      els.filterOptions.querySelectorAll('.opt-card').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.filterId === f.id);
      });
      updateVideoStyle();
      scheduleStripRender(10);
    });
    els.filterOptions.appendChild(btn);
  });

  els.bgOptions.innerHTML = '';
  BACKGROUNDS.forEach((bg) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `opt-card${bg.id === state.activeBg ? ' is-active' : ''}`;
    btn.dataset.bgId = bg.id;
    btn.innerHTML = `
      <span class="opt-swatch" style="background:${bg.swatch}"></span>
      <span class="opt-label">${bg.name}</span>
    `;
    btn.addEventListener('click', () => {
      state.activeBg = bg.id;
      els.bgOptions.querySelectorAll('.opt-card').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.bgId === bg.id);
      });
      scheduleStripRender(10);
    });
    els.bgOptions.appendChild(btn);
  });

  els.overlayOptions.innerHTML = '';
  OVERLAYS.forEach((ov) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `opt-card${ov.id === state.activeOverlay ? ' is-active' : ''}`;
    btn.dataset.overlayId = ov.id;
    btn.innerHTML = `
      <span class="opt-icon" aria-hidden="true">${ov.icon}</span>
      <span class="opt-label">${ov.name}</span>
    `;
    btn.addEventListener('click', () => {
      state.activeOverlay = ov.id;
      els.overlayOptions.querySelectorAll('.opt-card').forEach((el) => {
        el.classList.toggle('is-active', el.dataset.overlayId === ov.id);
      });
      scheduleStripRender(10);
    });
    els.overlayOptions.appendChild(btn);
  });

  renderStickerOptions();
  buildDrawAndFontOptions();
}

function buildDrawAndFontOptions() {
  // 8 màu vẽ tay Doodle
  els.doodleColorRow.innerHTML = '';
  DOODLE_COLORS.forEach((c) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `color-dot${c.hex === state.doodleColor ? ' is-active' : ''}`;
    btn.style.background = c.hex;
    btn.title = c.name;
    btn.addEventListener('click', () => {
      state.doodleColor = c.hex;
      els.doodleColorRow.querySelectorAll('.color-dot').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
    els.doodleColorRow.appendChild(btn);
  });

  // 4 Font chữ tiếng Việt
  els.footerFontRow.innerHTML = '';
  FOOTER_FONTS.forEach((f) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `mini-pill${f.id === state.footerFont ? ' is-active' : ''}`;
    btn.style.fontFamily = f.family;
    btn.textContent = f.name;
    btn.addEventListener('click', () => {
      state.footerFont = f.id;
      els.footerFontRow.querySelectorAll('.mini-pill').forEach((el) => el.classList.toggle('is-active', el === btn));
      scheduleStripRender(10);
    });
    els.footerFontRow.appendChild(btn);
  });

  // Màu chữ Footer (Tự động + 6 màu nổi bật)
  els.footerColorRow.innerHTML = '';
  const autoBtn = document.createElement('button');
  autoBtn.type = 'button';
  autoBtn.className = `color-dot color-dot-auto${state.footerColor === 'auto' ? ' is-active' : ''}`;
  autoBtn.textContent = 'Tự động';
  autoBtn.addEventListener('click', () => {
    state.footerColor = 'auto';
    els.footerColorRow.querySelectorAll('.color-dot').forEach((el) => el.classList.toggle('is-active', el === autoBtn));
    scheduleStripRender(10);
  });
  els.footerColorRow.appendChild(autoBtn);

  ['#4A383A', '#FFFFFF', '#FF5D8F', '#5C4B99', '#2F5D42', '#B5651D'].forEach((hex) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `color-dot${state.footerColor === hex ? ' is-active' : ''}`;
    btn.style.background = hex;
    btn.title = `Màu chữ ${hex}`;
    btn.addEventListener('click', () => {
      state.footerColor = hex;
      els.footerColorRow.querySelectorAll('.color-dot').forEach((el) => el.classList.toggle('is-active', el === btn));
      scheduleStripRender(10);
    });
    els.footerColorRow.appendChild(btn);
  });
}

function renderStickerOptions() {
  els.stickerOptions.innerHTML = '';

  // 1. Sticker người dùng tự tải lên (chỉ trong phiên hiện tại)
  getCustomStickers().forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-card opt-card-custom';
    btn.dataset.stickerId = st.id;
    btn.innerHTML = `
      <span class="custom-sticker-tag">Tạm</span>
      <span class="custom-sticker-remove" role="button" tabindex="0" title="Xóa sticker tạm này">✕</span>
      <img class="sticker-thumb-img" src="${st.src}" alt="${st.name}" />
      <span class="opt-label">${st.name}</span>
    `;
    const removeEl = btn.querySelector('.custom-sticker-remove');
    removeEl.addEventListener('click', (e) => {
      e.stopPropagation();
      removeCustomSticker(st.id);
      state.stickers = state.stickers.filter((placed) => placed.stickerId !== st.id);
      if (state.selectedStickerId && !state.stickers.some((p) => p.id === state.selectedStickerId)) {
        state.selectedStickerId = null;
      }
      renderStickerOptions();
      syncStickersAndRender();
      showToast('Đã gỡ sticker tạm khỏi phiên này.');
    });
    btn.addEventListener('click', () => addStickerToStage(st.id));
    els.stickerOptions.appendChild(btn);
  });

  // 2. Kho 16 sticker mặc định
  STICKER_PACK.forEach((st) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'opt-card';
    btn.dataset.stickerId = st.id;
    btn.innerHTML = `
      <img class="sticker-thumb-img" src="${getStickerDataUrl(st.id)}" alt="${st.name}" />
      <span class="opt-label">${st.name}</span>
    `;
    btn.addEventListener('click', () => addStickerToStage(st.id));
    els.stickerOptions.appendChild(btn);
  });
}

function bindEvents() {
  els.btnStartCameraHero.addEventListener('click', () => startCamera('user'));
  els.btnRetryCamera.addEventListener('click', () => startCamera(camera.facingMode));
  els.btnToggleCamera.addEventListener('click', () => {
    if (camera.isActive) stopCamera();
    else startCamera(camera.facingMode);
  });

  els.btnSwitchCamera.addEventListener('click', async () => {
    if (!camera.isActive || state.isCapturing) return;
    try {
      const nextFacing = await camera.toggleFacingMode();
      state.mirrored = nextFacing === 'user';
      updateVideoStyle();
      updateCameraUI();
      showToast(nextFacing === 'user' ? 'Đã chuyển sang camera trước' : 'Đã chuyển sang camera sau');
    } catch (err) {
      showCameraError(err);
    }
  });

  els.btnToggleMirror.addEventListener('click', () => {
    state.mirrored = !state.mirrored;
    updateVideoStyle();
  });

  els.btnToggleSound.addEventListener('click', () => {
    unlockAudio();
    state.soundEnabled = !state.soundEnabled;
    els.btnToggleSound.classList.toggle('is-active', state.soundEnabled);
    els.btnToggleSound.setAttribute('aria-pressed', String(state.soundEnabled));
    els.iconSound.textContent = state.soundEnabled ? '🔊' : '🔇';
  });

  els.btnToggleHD.addEventListener('click', () => {
    state.hdCaptureEnabled = !state.hdCaptureEnabled;
    els.btnToggleHD.classList.toggle('is-active', state.hdCaptureEnabled);
    els.btnToggleHD.setAttribute('aria-pressed', String(state.hdCaptureEnabled));
    showToast(
      state.hdCaptureEnabled
        ? 'Đã bật chế độ Siêu nét HD (ImageCapture)'
        : 'Đã tắt HD — chụp nhanh bằng luồng video',
    );
  });

  // Ngăn ✨ Studio Cam (đóng/mở)
  els.btnToggleStudioCam.addEventListener('click', () => {
    const willOpen = els.studioCamDrawer.classList.contains('hidden');
    els.studioCamDrawer.classList.toggle('hidden', !willOpen);
    els.btnToggleStudioCam.classList.toggle('is-active', willOpen);
    els.btnToggleStudioCam.setAttribute('aria-expanded', String(willOpen));
  });

  // Đèn chụp đêm (Ring Light)
  document.querySelectorAll('[data-ring]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ringLightMode = btn.dataset.ring;
      document.querySelectorAll('[data-ring]').forEach((el) => el.classList.toggle('is-active', el === btn));
      updateRingLight();
    });
  });
  els.rangeRingIntensity.addEventListener('input', (e) => {
    state.ringLightIntensity = Number(e.target.value);
    updateRingLight();
  });

  // Thanh kéo Sáng / Mịn nhẹ
  els.rangeExposure.addEventListener('input', (e) => {
    state.beautyExposure = Number(e.target.value);
    els.valExposure.textContent = state.beautyExposure > 0 ? `+${state.beautyExposure}` : String(state.beautyExposure);
    updateVideoStyle();
    scheduleStripRender(40);
  });
  els.rangeSoftGlow.addEventListener('input', (e) => {
    state.beautySoftGlow = Number(e.target.value);
    els.valSoftGlow.textContent = `${state.beautySoftGlow}%`;
    updateVideoStyle();
    scheduleStripRender(40);
  });

  // Chụp cùng Idol / Bạn ở xa
  els.btnUploadIdol.addEventListener('click', () => {
    els.fileInputIdol.value = '';
    els.fileInputIdol.click();
  });

  els.fileInputIdol.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    els.btnUploadIdol.disabled = true;
    els.idolUploadStatus.classList.remove('hidden');
    els.idolUploadStatus.textContent = 'Đang xử lý ảnh ghép lên camera...';

    try {
      const { record, fallbackUsed } = await registerCustomStickerFromFile(file, {
        removeBg: els.chkIdolRemoveBg.checked,
        whiteOutline: false,
        onStatus: (msg) => {
          els.idolUploadStatus.textContent = msg;
        },
      });
      const img = new Image();
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = reject;
        img.src = record.src;
      });
      idolOverlay.setImage(img, record.src);
      els.btnFlipIdol.classList.remove('hidden');
      els.btnRemoveIdol.classList.remove('hidden');
      els.idolSizeRow.classList.remove('hidden');
      els.rangeIdolSize.value = String(Math.round(idolOverlay.size * 100));
      renderStickerOptions();
      showToast(
        fallbackUsed
          ? 'Đã gắn ảnh lên camera (dùng ảnh gốc). Kéo trực tiếp để canh dáng!'
          : 'Đã tách nền & gắn lên camera! Kéo trực tiếp để canh dáng nhé ⭐',
      );
    } catch {
      showToast('Không thể đọc file ảnh này.');
    } finally {
      els.btnUploadIdol.disabled = false;
      els.idolUploadStatus.classList.add('hidden');
    }
  });

  els.btnFlipIdol.addEventListener('click', () => idolOverlay.toggleFlip());
  els.rangeIdolSize.addEventListener('input', (e) => idolOverlay.setSize(Number(e.target.value) / 100));
  els.btnRemoveIdol.addEventListener('click', () => {
    idolOverlay.clear();
    els.btnFlipIdol.classList.add('hidden');
    els.btnRemoveIdol.classList.add('hidden');
    els.idolSizeRow.classList.add('hidden');
    showToast('Đã gỡ ảnh Idol khỏi camera.');
  });

  // Chụp dư +2 tấm & Ghi Live Photo
  els.chkExtraTakes.addEventListener('change', (e) => {
    state.extraTakesEnabled = e.target.checked;
    updateLayoutDependentUI();
  });
  els.chkLivePhoto.addEventListener('change', (e) => {
    state.livePhotoEnabled = e.target.checked;
  });
  els.btnClearTakePool.addEventListener('click', () => {
    state.takePool = [];
    renderTakePool();
  });

  document.querySelectorAll('.timer-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.countdownSec = Number(btn.dataset.sec);
      document.querySelectorAll('.timer-pill').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
      });
    });
  });

  els.btnCaptureAll.addEventListener('click', captureSequence);

  const clearAllShots = () => {
    state.rawShots = [null, null, null, null];
    state.liveClips = [null, null, null, null];
    state.takePool = [];
    state.swapSourceIndex = -1;
    renderSlots();
    updateLiveExportButtons();
    scheduleStripRender(10);
    setMascot(camera.isActive ? 'ready' : 'idle', 'Đã làm trống các ô! Chụp lại bộ mới siêu xinh nha ✨');
  };
  els.btnClearAll.addEventListener('click', clearAllShots);
  els.btnRetakeAll.addEventListener('click', () => {
    clearAllShots();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  });

  const openMultiUpload = () => {
    els.fileInputMulti.value = '';
    els.fileInputMulti.click();
  };
  els.btnUploadHero.addEventListener('click', openMultiUpload);
  els.btnUploadFromError.addEventListener('click', openMultiUpload);
  els.btnUploadMulti.addEventListener('click', openMultiUpload);

  els.fileInputMulti.addEventListener('change', async (e) => {
    const limit = getActiveLayout().shotCount;
    const files = Array.from(e.target.files || []).slice(0, limit);
    if (!files.length) return;

    let loadedCount = 0;
    for (const file of files) {
      let targetIdx = state.rawShots.slice(0, limit).findIndex((s) => !s);
      if (targetIdx === -1) targetIdx = loadedCount % limit;
      try {
        state.rawShots[targetIdx] = await loadImageFileToRawShot(file);
        loadedCount++;
      } catch {
        // ignore invalid image
      }
    }

    if (loadedCount > 0) {
      renderSlots();
      await renderStripNow();
      setMascot(countFilledActiveShots() === limit ? 'happy' : 'ready');
      showToast(`Đã thêm ${loadedCount} ảnh vào bố cục ${getActiveLayout().shortLabel}!`);
    } else {
      showToast('Không đọc được ảnh đã chọn. Vui lòng thử ảnh khác.');
    }
  });

  els.fileInputSingle.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    const slotIdx = state.pendingSingleUploadSlot;
    if (!file || slotIdx < 0 || slotIdx > 3) return;

    try {
      state.rawShots[slotIdx] = await loadImageFileToRawShot(file);
      renderSlots();
      await renderStripNow();
      setMascot(countFilledActiveShots() === getActiveLayout().shotCount ? 'happy' : 'ready');
      showToast(`Đã thay ảnh ô #${slotIdx + 1}!`);
    } catch {
      showToast('Không thể đọc ảnh này.');
    }
  });

  // Tabs tùy chỉnh
  document.querySelectorAll('.tab-btn').forEach((tabBtn) => {
    tabBtn.addEventListener('click', () => {
      const target = tabBtn.dataset.tab;
      document.querySelectorAll('.tab-btn').forEach((b) => {
        const active = b === tabBtn;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      document.querySelectorAll('.tab-pane').forEach((pane) => {
        pane.classList.toggle('is-active', pane.id === `tab-${target}`);
      });
      if (target !== 'draw' && state.drawMode) {
        setDrawMode(false);
      }
    });
  });

  // Tab ✏️ Vẽ & Chữ
  els.btnToggleDrawMode.addEventListener('click', () => {
    setDrawMode(!state.drawMode);
    if (state.drawMode) {
      showToast('Đã bật chế độ vẽ tay — vẽ trực tiếp lên ảnh xem trước nhé ✏️');
    }
  });
  document.querySelectorAll('[data-brush]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.doodleBrush = btn.dataset.brush;
      document.querySelectorAll('[data-brush]').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
  });
  document.querySelectorAll('[data-size]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.doodleSize = Number(btn.dataset.size);
      document.querySelectorAll('[data-size]').forEach((el) => el.classList.toggle('is-active', el === btn));
    });
  });
  els.btnDoodleUndo.addEventListener('click', () => {
    if (!state.doodleStrokes.length) return;
    state.doodleStrokes.pop();
    updateDoodleButtons();
    renderStripNow();
  });
  els.btnDoodleClear.addEventListener('click', () => {
    state.doodleStrokes = [];
    updateDoodleButtons();
    renderStripNow();
    showToast('Đã xóa toàn bộ nét vẽ tay.');
  });

  els.btnAddFreeText.addEventListener('click', async () => {
    const rawText = els.inputFreeText.value.trim();
    if (!rawText) {
      showToast('Hãy gõ nội dung chữ trước khi thả lên ảnh nhé!');
      return;
    }
    const fontMeta = FOOTER_FONTS.find((f) => f.id === state.footerFont) || FOOTER_FONTS[0];
    const color = state.footerColor === 'auto' ? '#4A383A' : state.footerColor;
    try {
      const record = await registerTextSticker({
        text: rawText,
        fontFamily: fontMeta.family,
        color,
        pillBg: els.selectTextBg.value,
      });
      if (state.drawMode) setDrawMode(false);
      els.inputFreeText.value = '';
      renderStickerOptions();
      addStickerToStage(record.id);
      showToast('Đã thả chữ lên ảnh! Kéo thả & phóng to như sticker nhé ✨');
    } catch (err) {
      showToast(err.message || 'Không thể tạo nhãn chữ.');
    }
  });

  // Bấm vùng ngoài sticker để bỏ chọn (giúp xem ảnh sạch & nhấn giữ lưu dễ dàng)
  els.stripPreviewImg.addEventListener('click', () => {
    if (state.selectedStickerId) {
      state.selectedStickerId = null;
      stickerController.sync(state.stickers, null);
      updateStickerToolbar();
    }
  });

  // Thanh công cụ tinh chỉnh sticker nhanh
  els.btnStickerSmaller.addEventListener('click', () => {
    mutateSelectedSticker((st) => {
      st.size = Math.max(0.08, +(st.size - 0.03).toFixed(3));
    });
  });
  els.btnStickerLarger.addEventListener('click', () => {
    mutateSelectedSticker((st) => {
      st.size = Math.min(0.45, +(st.size + 0.03).toFixed(3));
    });
  });
  els.btnStickerRotLeft.addEventListener('click', () => {
    mutateSelectedSticker((st) => {
      st.rotation -= 15;
    });
  });
  els.btnStickerRotRight.addEventListener('click', () => {
    mutateSelectedSticker((st) => {
      st.rotation += 15;
    });
  });
  els.btnStickerDeleteOne.addEventListener('click', () => {
    if (!state.selectedStickerId) return;
    state.stickers = state.stickers.filter((s) => s.id !== state.selectedStickerId);
    state.selectedStickerId = null;
    syncStickersAndRender();
  });
  els.btnStickerClearAll.addEventListener('click', () => {
    state.stickers = [];
    state.selectedStickerId = null;
    syncStickersAndRender();
    showToast('Đã xóa toàn bộ sticker.');
  });

  // Upload ảnh từ thiết bị làm sticker tạm (chỉ tồn tại trong phiên RAM hiện tại)
  els.btnUploadSticker.addEventListener('click', () => {
    els.fileInputSticker.value = '';
    els.fileInputSticker.click();
  });

  els.fileInputSticker.addEventListener('change', async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 6);
    if (!files.length) return;

    const removeBg = els.chkStickerRemoveBg.checked;
    const whiteOutline = els.chkStickerWhiteOutline.checked;

    els.btnUploadSticker.disabled = true;
    els.stickerUploadStatus.classList.remove('hidden');

    let addedFirstId = null;
    let addedCount = 0;
    let fallbackCount = 0;

    try {
      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        const prefix = files.length > 1 ? `(${i + 1}/${files.length}) ` : '';
        els.stickerUploadStatus.textContent = `${prefix}Đang xử lý ảnh "${file.name}"...`;

        try {
          const { record, fallbackUsed } = await registerCustomStickerFromFile(file, {
            removeBg,
            whiteOutline,
            onStatus: (msg) => {
              els.stickerUploadStatus.textContent = `${prefix}${msg}`;
            },
          });
          if (!addedFirstId) addedFirstId = record.id;
          if (fallbackUsed) fallbackCount++;
          addedCount++;
        } catch {
          // Bỏ qua file không hợp lệ
        }
      }

      if (addedCount > 0) {
        renderStickerOptions();
        if (addedFirstId) {
          addStickerToStage(addedFirstId);
        }
        if (fallbackCount > 0) {
          showToast('Đã thêm sticker (thiết bị chưa tách được nền AI nên dùng ảnh gốc).', 3400);
        } else {
          showToast(
            removeBg
              ? `Đã tách nền & thêm ${addedCount} sticker tạm vào phiên này! ✨`
              : `Đã thêm ${addedCount} sticker tạm vào phiên này! ✨`,
          );
        }
      } else {
        showToast('Không đọc được file ảnh đã chọn.');
      }
    } finally {
      els.btnUploadSticker.disabled = false;
      els.stickerUploadStatus.classList.add('hidden');
      els.stickerUploadStatus.textContent = '';
    }
  });

  // Chữ chân trang & Khung PNG riêng
  els.inputFooterTitle.addEventListener('input', (e) => {
    state.footerTitle = e.target.value;
    scheduleStripRender(80);
  });

  els.chkShowDate.addEventListener('change', (e) => {
    state.showDate = e.target.checked;
    scheduleStripRender(10);
  });

  els.chkHideFooterOnFrame.addEventListener('change', (e) => {
    state.hideFooterOnFrame = e.target.checked;
    scheduleStripRender(10);
  });

  els.btnUploadFrame.addEventListener('click', () => {
    els.fileInputFrame.value = '';
    els.fileInputFrame.click();
  });

  els.fileInputFrame.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      state.activePresetFrameId = null;
      state.presetFrameImage = null;
      state.customFrameImage = img;
      state.customFrameName = file.name;
      els.customFrameStatus.textContent = `Đang dùng: ${file.name} (${img.naturalWidth}×${img.naturalHeight})`;
      els.btnRemoveFrame.classList.remove('hidden');
      renderPresetFrameGallery();
      scheduleStripRender(10);
      showToast('Đã áp dụng khung PNG riêng của bạn!');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      showToast('Không đọc được file khung PNG này.');
    };
    img.src = url;
  });

  els.btnRemoveFrame.addEventListener('click', () => {
    state.customFrameImage = null;
    state.customFrameName = '';
    els.customFrameStatus.textContent = 'Chưa chọn khung PNG tải lên';
    els.btnRemoveFrame.classList.add('hidden');
    renderPresetFrameGallery();
    scheduleStripRender(10);
    showToast('Đã gỡ khung PNG riêng.');
  });

  els.btnDownloadTemplate.addEventListener('click', async () => {
    try {
      const layout = getActiveLayout();
      const tplCanvas = createFrameTemplateCanvas(layout);
      const blob = await canvasToBlob(tplCanvas, 'png');
      downloadBlob(blob, `mochisnap-template-${layout.id}-${layout.width}x${layout.height}.png`);
      showToast(`Đã tải mẫu khung PNG ${layout.width}×${layout.height} px!`);
    } catch {
      showToast('Không thể tạo file mẫu khung PNG.');
    }
  });

  // Định dạng xuất PNG / JPG
  document.querySelectorAll('.format-pill').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.exportFormat = btn.dataset.format;
      document.querySelectorAll('.format-pill').forEach((el) => {
        el.classList.toggle('is-active', el === btn);
      });
      scheduleStripRender(10);
    });
  });

  els.btnDownloadStrip.addEventListener('click', async () => {
    if (!latestStripBlob) await renderStripNow();
    if (!latestStripBlob) return;
    const filename = buildFilename(state.exportFormat, `mochisnap-${state.activeLayoutId}`);
    downloadBlob(latestStripBlob, filename);
    trackAnalytics('download');
    showToast(`Đang tải xuống ${filename} ✨`);
  });

  // Chia sẻ qua mã QR (TTL 24h)
  const closeQrModal = () => {
    els.qrModal.classList.add('hidden');
  };
  els.btnCloseQrModal.addEventListener('click', closeQrModal);
  els.qrModal.addEventListener('click', (e) => {
    if (e.target === els.qrModal) closeQrModal();
  });

  els.btnCreateQr.addEventListener('click', async () => {
    if (!latestStripBlob) await renderStripNow();
    if (!latestStripBlob) return;

    activeQrShare = null;
    els.qrModal.classList.remove('hidden');
    els.qrSvgContainer.innerHTML = '<div class="qr-loading">Đang tạo mã QR...</div>';
    els.qrShareUrlInput.value = '';
    els.btnDeleteQrShare.disabled = true;

    try {
      const imageDataUrl = await blobToDataUrl(latestStripBlob);
      const filename = buildFilename(state.exportFormat, `mochisnap-${state.activeLayoutId}`);
      const res = await fetch('/api/share', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl, filename }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Không thể tạo mã QR');

      activeQrShare = data;
      els.qrSvgContainer.innerHTML = renderQrSvg(data.shareUrl);
      els.qrShareUrlInput.value = data.shareUrl;
      els.qrOpenPageLink.href = data.shareUrl;
      els.btnDeleteQrShare.disabled = false;
      trackAnalytics('qr_share');
    } catch (err) {
      els.qrSvgContainer.innerHTML = `<div class="qr-loading">${err.message || 'Cần chạy Node.js Backend để tạo mã QR.'}</div>`;
    }
  });

  els.btnCopyQrLink.addEventListener('click', async () => {
    const url = els.qrShareUrlInput.value;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      showToast('Đã sao chép đường dẫn nhận ảnh!');
    } catch {
      els.qrShareUrlInput.select();
      showToast('Hãy nhấn Ctrl+C để sao chép link nhé!');
    }
  });

  els.btnDeleteQrShare.addEventListener('click', async () => {
    if (!activeQrShare) return;
    els.btnDeleteQrShare.disabled = true;
    try {
      const res = await fetch(
        `/api/share/${encodeURIComponent(activeQrShare.id)}?token=${encodeURIComponent(activeQrShare.deleteToken)}`,
        { method: 'DELETE' },
      );
      if (res.ok) {
        activeQrShare = null;
        closeQrModal();
        showToast('Đã xóa ảnh QR khỏi máy chủ ngay lập tức! 🗑️');
      } else {
        showToast('Không thể xóa ảnh này.');
        els.btnDeleteQrShare.disabled = false;
      }
    } catch {
      showToast('Lỗi kết nối khi xóa ảnh.');
      els.btnDeleteQrShare.disabled = false;
    }
  });

  // Xuất Live Photo Video (.mp4/.webm) & Ảnh động GIF (.gif)
  els.btnExportLiveVideo.addEventListener('click', async () => {
    els.btnExportLiveVideo.disabled = true;
    showToast('Đang kết xuất Video Live Photo...', 3500);
    try {
      const { blob, ext } = await exportLiveStripVideo(renderer, state, 10);
      const filename = buildFilename(ext, `mochisnap-live-${state.activeLayoutId}`);
      downloadBlob(blob, filename);
      showToast(`Đã tải xuống Video Live (${filename}) 🎬`);
    } catch (err) {
      showToast(err.message || 'Không thể xuất Video Live Photo.', 3500);
    } finally {
      els.btnExportLiveVideo.disabled = false;
    }
  });

  els.btnExportLiveGif.addEventListener('click', async () => {
    els.btnExportLiveGif.disabled = true;
    showToast('Đang tạo ảnh động GIF (chạy trên máy bạn)...', 3500);
    try {
      const blob = await exportLiveStripGif(renderer, state, 10);
      const filename = buildFilename('gif', `mochisnap-live-${state.activeLayoutId}`);
      downloadBlob(blob, filename);
      showToast(`Đã tải xuống ảnh động GIF (${filename}) 🎞️`);
    } catch (err) {
      showToast(err.message || 'Không thể tạo ảnh động GIF.', 3500);
    } finally {
      els.btnExportLiveGif.disabled = false;
    }
  });

  els.btnShareStrip.addEventListener('click', async () => {
    if (!latestStripBlob) await renderStripNow();
    if (!latestStripBlob) return;
    const filename = buildFilename(state.exportFormat, `mochisnap-${state.activeLayoutId}`);
    const result = await shareBlob(latestStripBlob, filename);
    if (result.shared) {
      showToast('Đã chia sẻ ảnh thành công! 💌');
    } else if (result.reason !== 'cancelled') {
      showToast('Trình duyệt không hỗ trợ chia sẻ trực tiếp — hãy nhấn giữ vào ảnh hoặc bấm Tải ảnh về nhé!');
    }
  });
}

async function init() {
  setMascot('idle');
  buildLayoutSelector();
  buildCustomizerOptions();
  updateLayoutDependentUI();
  updateVideoStyle();
  updateCameraUI();
  renderSlots();
  updateStickerToolbar();
  bindEvents();
  await Promise.all([preloadAllStickers(), loadPresetFramesManifest()]);
  await renderStripNow();
}

init();
