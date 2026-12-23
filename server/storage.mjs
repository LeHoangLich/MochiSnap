/**
 * MochiSnap — Storage Adapter (LocalDiskStorage, thiết kế trừu tượng sẵn sàng cắm S3/R2)
 */
import fs from 'node:fs';
import path from 'node:path';

export class LocalDiskStorage {
  constructor(baseDir) {
    this.baseDir = path.resolve(baseDir);
    fs.mkdirSync(this.baseDir, { recursive: true });
  }

  _resolveSafe(key) {
    const cleaned = String(key || '').replace(/\\/g, '/').replace(/^\/+/, '');
    if (!cleaned || cleaned.includes('..')) {
      throw new Error('Invalid storage key');
    }
    const full = path.resolve(this.baseDir, cleaned);
    if (!full.startsWith(this.baseDir + path.sep) && full !== this.baseDir) {
      throw new Error('Storage key escapes base directory');
    }
    return full;
  }

  async put(key, buffer) {
    const full = this._resolveSafe(key);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, buffer);
    return key;
  }

  async get(key) {
    const full = this._resolveSafe(key);
    if (!fs.existsSync(full)) return null;
    return fs.readFileSync(full);
  }

  async delete(key) {
    const full = this._resolveSafe(key);
    if (fs.existsSync(full)) {
      fs.unlinkSync(full);
      return true;
    }
    return false;
  }

  async exists(key) {
    const full = this._resolveSafe(key);
    return fs.existsSync(full);
  }
}
