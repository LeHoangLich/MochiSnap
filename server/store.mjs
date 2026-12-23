/**
 * MochiSnap — Kho dữ liệu JSON nguyên tử cho Shares (TTL 24h), Khung CMS & Thống kê ẩn danh
 */
import fs from 'node:fs';
import path from 'node:path';

const DEFAULT_DB = () => ({
  version: 3,
  shares: {},
  cmsFrames: [],
  disabledDefaultFrames: [],
  analytics: {
    totals: {
      captures: 0,
      downloads: 0,
      qrShares: 0,
    },
    layouts: {},
    filters: {},
    backgrounds: {},
    overlays: {},
    frames: {},
    daily: {},
  },
});

function todayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function incMap(obj, key) {
  if (!key || typeof key !== 'string') return;
  const safeKey = key.slice(0, 64);
  obj[safeKey] = (obj[safeKey] || 0) + 1;
}

export class DataStore {
  constructor(dbPath) {
    this.dbPath = path.resolve(dbPath);
    fs.mkdirSync(path.dirname(this.dbPath), { recursive: true });
    this.data = this._load();
  }

  _load() {
    if (!fs.existsSync(this.dbPath)) {
      const initial = DEFAULT_DB();
      this._saveData(initial);
      return initial;
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(this.dbPath, 'utf8'));
      const base = DEFAULT_DB();
      return {
        ...base,
        ...parsed,
        shares: parsed.shares || {},
        cmsFrames: Array.isArray(parsed.cmsFrames) ? parsed.cmsFrames : [],
        disabledDefaultFrames: Array.isArray(parsed.disabledDefaultFrames) ? parsed.disabledDefaultFrames : [],
        analytics: {
          ...base.analytics,
          ...(parsed.analytics || {}),
          totals: {
            ...base.analytics.totals,
            ...(parsed.analytics?.totals || {}),
          },
        },
      };
    } catch {
      return DEFAULT_DB();
    }
  }

  _saveData(data) {
    const tmp = `${this.dbPath}.tmp`;
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmp, this.dbPath);
  }

  save() {
    this._saveData(this.data);
  }

  // --- Shares (TTL 24h) ---
  addShare(record) {
    this.data.shares[record.id] = record;
    this.save();
    return record;
  }

  getShare(id) {
    return this.data.shares[id] || null;
  }

  removeShare(id) {
    const existing = this.data.shares[id];
    if (!existing) return null;
    delete this.data.shares[id];
    this.save();
    return existing;
  }

  countActiveShares(now = Date.now()) {
    return Object.values(this.data.shares).filter((s) => s.expiresAt > now).length;
  }

  async sweepExpiredShares(storage, now = Date.now()) {
    let removed = 0;
    for (const [id, rec] of Object.entries(this.data.shares)) {
      if (rec.expiresAt <= now) {
        try {
          await storage.delete(rec.storageKey);
        } catch {
          // ignore
        }
        delete this.data.shares[id];
        removed++;
      }
    }
    if (removed > 0) this.save();
    return removed;
  }

  // --- CMS Event Frames ---
  listCmsFrames() {
    return this.data.cmsFrames;
  }

  addCmsFrame(frame) {
    this.data.cmsFrames.unshift(frame);
    this.save();
    return frame;
  }

  updateCmsFrame(id, patch) {
    const target = this.data.cmsFrames.find((f) => f.id === id);
    if (!target) return null;
    if (typeof patch.enabled === 'boolean') target.enabled = patch.enabled;
    if (typeof patch.name === 'string' && patch.name.trim()) target.name = patch.name.trim().slice(0, 40);
    if (typeof patch.tag === 'string') target.tag = patch.tag.trim().slice(0, 24);
    if (typeof patch.badge === 'string') target.badge = patch.badge.trim().slice(0, 6);
    this.save();
    return target;
  }

  deleteCmsFrame(id) {
    const idx = this.data.cmsFrames.findIndex((f) => f.id === id);
    if (idx === -1) return null;
    const [removed] = this.data.cmsFrames.splice(idx, 1);
    this.save();
    return removed;
  }

  isDefaultFrameDisabled(id) {
    return this.data.disabledDefaultFrames.includes(id);
  }

  setDefaultFrameEnabled(id, enabled) {
    const set = new Set(this.data.disabledDefaultFrames);
    if (enabled) set.delete(id);
    else set.add(id);
    this.data.disabledDefaultFrames = Array.from(set);
    this.save();
    return enabled;
  }

  // --- Anonymous Analytics ---
  recordEvent(payload = {}) {
    const { type, layout, filter, bg, overlay, frame } = payload;
    const a = this.data.analytics;
    const day = todayKey();
    if (!a.daily[day]) {
      a.daily[day] = { captures: 0, downloads: 0, qrShares: 0 };
    }

    if (type === 'capture') {
      a.totals.captures++;
      a.daily[day].captures++;
    } else if (type === 'download') {
      a.totals.downloads++;
      a.daily[day].downloads++;
    } else if (type === 'qr_share') {
      a.totals.qrShares++;
      a.daily[day].qrShares++;
    } else {
      return false;
    }

    incMap(a.layouts, layout);
    incMap(a.filters, filter);
    incMap(a.backgrounds, bg);
    incMap(a.overlays, overlay);
    if (frame) incMap(a.frames, frame);

    // Giữ tối đa 30 ngày gần nhất trong daily
    const keys = Object.keys(a.daily).sort();
    if (keys.length > 30) {
      for (const oldKey of keys.slice(0, keys.length - 30)) {
        delete a.daily[oldKey];
      }
    }

    this.save();
    return true;
  }

  getAnalyticsSummary() {
    const a = this.data.analytics;
    return {
      totals: { ...a.totals },
      activeQrShares: this.countActiveShares(),
      layouts: { ...a.layouts },
      filters: { ...a.filters },
      backgrounds: { ...a.backgrounds },
      overlays: { ...a.overlays },
      frames: { ...a.frames },
      daily: { ...a.daily },
    };
  }
}
