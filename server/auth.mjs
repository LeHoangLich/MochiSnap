/**
 * MochiSnap — Xác thực Admin bằng ADMIN_PASSWORD + HttpOnly Cookie Session
 */
import crypto from 'node:crypto';

const SESSION_COOKIE_NAME = 'mochi_admin_session';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 giờ

function sha256(str) {
  return crypto.createHash('sha256').update(String(str), 'utf8').digest();
}

export class AdminAuth {
  constructor(password = process.env.ADMIN_PASSWORD || 'mochi2026') {
    this.passwordHash = sha256(password);
    this.isDefaultPassword = !process.env.ADMIN_PASSWORD;
    this.sessions = new Map();
  }

  verifyPassword(candidate) {
    if (typeof candidate !== 'string' || !candidate) return false;
    return crypto.timingSafeEqual(sha256(candidate), this.passwordHash);
  }

  createSession() {
    const token = crypto.randomBytes(32).toString('hex');
    this.sessions.set(token, Date.now() + SESSION_TTL_MS);
    return token;
  }

  revokeSession(token) {
    if (token) this.sessions.delete(token);
  }

  parseCookies(req) {
    const header = req.headers.cookie || '';
    const map = {};
    header.split(';').forEach((part) => {
      const idx = part.indexOf('=');
      if (idx === -1) return;
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      if (key) map[key] = decodeURIComponent(val);
    });
    return map;
  }

  getSessionToken(req) {
    const cookies = this.parseCookies(req);
    return cookies[SESSION_COOKIE_NAME] || null;
  }

  isAuthenticated(req) {
    const token = this.getSessionToken(req);
    if (!token) return false;
    const expiresAt = this.sessions.get(token);
    if (!expiresAt) return false;
    if (expiresAt <= Date.now()) {
      this.sessions.delete(token);
      return false;
    }
    return true;
  }

  buildSetCookieHeader(token, { secure = false } = {}) {
    const secureAttr = secure ? '; Secure' : '';
    return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax${secureAttr}; Max-Age=${Math.floor(SESSION_TTL_MS / 1000)}`;
  }

  buildClearCookieHeader({ secure = false } = {}) {
    const secureAttr = secure ? '; Secure' : '';
    return `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; SameSite=Lax${secureAttr}; Max-Age=0`;
  }
}
