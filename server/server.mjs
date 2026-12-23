/**
 * MochiSnap — Node.js Backend Server (Giai đoạn 3: QR Share TTL 24h, CMS Khung Sự Kiện, Thống kê ẩn danh)
 * Chạy: node server/server.mjs
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { LocalDiskStorage } from './storage.mjs';
import { DataStore } from './store.mjs';
import { AdminAuth } from './auth.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const PORT = Number(process.env.PORT || 8766);
const HOST = process.env.HOST || '0.0.0.0';
const PUBLIC_BASE_URL = (process.env.PUBLIC_BASE_URL || '').replace(/\/+$/, '');
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(ROOT_DIR, 'data'));
const SHARE_TTL_MS = 24 * 60 * 60 * 1000; // 24 giờ
const MAX_BODY_BYTES = 15 * 1024 * 1024; // ~15MB JSON cho ảnh tối đa ~10MB

const SECURITY_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(self)',
};

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
};

const VALID_LAYOUTS = ['strip-1x4', 'grid-2x2', 'strip-1x3', 'single-1x1'];
const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const shareStorage = new LocalDiskStorage(path.join(DATA_DIR, 'shares'));
const cmsStorage = new LocalDiskStorage(path.join(DATA_DIR, 'cms-frames'));
const store = new DataStore(path.join(DATA_DIR, 'db.json'));
const auth = new AdminAuth(process.env.ADMIN_PASSWORD || 'mochi2026');

function isHttpsRequest(req) {
  const forwarded = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return forwarded === 'https' || PUBLIC_BASE_URL.startsWith('https://');
}

function getLanIpv4() {
  const nets = os.networkInterfaces();
  for (const entries of Object.values(nets)) {
    for (const net of entries || []) {
      if (net.family === 'IPv4' && !net.internal) {
        return net.address;
      }
    }
  }
  return null;
}

function getShareBaseUrl(req) {
  if (PUBLIC_BASE_URL) return PUBLIC_BASE_URL;
  const hostHeader = req.headers.host || `127.0.0.1:${PORT}`;
  const proto = isHttpsRequest(req) ? 'https' : 'http';
  const isLocal = hostHeader.startsWith('127.0.0.1') || hostHeader.startsWith('localhost');
  if (isLocal && proto === 'http') {
    const lanIp = getLanIpv4();
    if (lanIp) return `http://${lanIp}:${PORT}`;
  }
  return `${proto}://${hostHeader}`;
}

function sendJson(res, status, data, extraHeaders = {}) {
  const body = JSON.stringify(data);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    ...extraHeaders,
  });
  res.end(body);
}

function sendHtml(res, status, html) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(html);
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (!chunks.length) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function decodeDataUrl(dataUrl) {
  if (typeof dataUrl !== 'string') return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpeg));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  const mime = match[1];
  const buffer = Buffer.from(match[2], 'base64');
  if (buffer.length === 0 || buffer.length > 10 * 1024 * 1024) return null;
  return { mime, buffer };
}

function loadDefaultManifestFrames() {
  try {
    const raw = fs.readFileSync(path.join(ROOT_DIR, 'assets', 'frames', 'manifest.json'), 'utf8');
    const parsed = JSON.parse(raw);
    return (parsed.frames || []).map((f) => ({
      ...f,
      source: 'default',
      tag: 'Mặc định',
      enabled: !store.isDefaultFrameDisabled(f.id),
    }));
  } catch {
    return [];
  }
}

function buildCombinedFrames({ includeDisabled = false } = {}) {
  const cms = store.listCmsFrames().map((f) => ({ ...f, source: 'cms' }));
  const defaults = loadDefaultManifestFrames();
  const all = [...cms, ...defaults];
  return includeDisabled ? all : all.filter((f) => f.enabled !== false);
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderSharePage(record, isExpired) {
  if (isExpired || !record) {
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>MochiSnap — Ảnh đã hết hạn</title>
  <style>
    body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#fff9f5;font-family:system-ui,-apple-system,sans-serif;color:#4a383a;padding:20px;text-align:center}
    .card{background:#fff;border:1.5px solid #f5dfe4;border-radius:24px;padding:28px 24px;max-width:380px;box-shadow:0 12px 30px rgba(176,118,134,.12)}
    h1{margin:8px 0;font-size:1.3rem} p{color:#846d70;font-size:.92rem;line-height:1.5}
    a{display:inline-block;margin-top:14px;background:#ff7aa2;color:#fff;text-decoration:none;font-weight:700;padding:11px 20px;border-radius:999px}
  </style>
</head>
<body>
  <div class="card">
    <div style="font-size:2.6rem">🍡</div>
    <h1>Ảnh không tồn tại hoặc đã hết hạn</h1>
    <p>Vì lý do bảo mật, ảnh chia sẻ qua QR trên MochiSnap tự động bị xóa sau 24 giờ (hoặc đã được chủ ảnh thu hồi).</p>
    <a href="/">📷 Chụp bộ ảnh mới</a>
  </div>
</body>
</html>`;
  }

  const remainingMs = Math.max(0, record.expiresAt - Date.now());
  const remainingHours = Math.ceil(remainingMs / (60 * 60 * 1000));
  const imgUrl = `/api/share/${encodeURIComponent(record.id)}/image`;
  const dlName = escapeHtml(record.filename || 'mochisnap.png');

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
  <title>MochiSnap — Nhận ảnh Photobooth</title>
  <style>
    body{margin:0;min-height:100dvh;background:#fff9f5;font-family:system-ui,-apple-system,sans-serif;color:#4a383a;padding:18px 14px 36px;display:flex;flex-direction:column;align-items:center}
    .card{width:100%;max-width:440px;background:#fff;border:1.5px solid #f5dfe4;border-radius:24px;padding:18px;box-shadow:0 12px 30px rgba(176,118,134,.12);text-align:center}
    h1{margin:0 0 4px;font-size:1.25rem}
    .sub{margin:0 0 14px;font-size:.85rem;color:#846d70}
    .img-wrap{background:repeating-conic-gradient(#fdf2f5 0% 25%,#fff 0% 50%) 50%/16px 16px;border-radius:16px;padding:12px;border:1.5px solid #f5dfe4;margin-bottom:14px}
    img{max-width:100%;max-height:66dvh;height:auto;border-radius:10px;box-shadow:0 10px 24px rgba(74,56,58,.15);display:block;margin:0 auto;-webkit-touch-callout:default}
    .tip{background:#fff4cc;color:#6c531b;border-radius:12px;padding:9px 12px;font-size:.82rem;margin-bottom:14px}
    .actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}
    .btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;padding:12px 20px;border-radius:999px;font-weight:700;text-decoration:none;font-size:.92rem}
    .btn-primary{background:#ff7aa2;color:#fff;box-shadow:0 6px 16px rgba(255,122,162,.3)}
    .btn-soft{background:#fff1f4;color:#4a383a;border:1.5px solid #f5dfe4}
  </style>
</head>
<body>
  <div class="card">
    <h1>🍡 Ảnh MochiSnap của bạn</h1>
    <p class="sub">Ảnh tạm sẽ tự động xóa sau khoảng <strong>${remainingHours} giờ</strong> để bảo vệ quyền riêng tư.</p>
    <div class="img-wrap">
      <img src="${imgUrl}" alt="Ảnh photobooth MochiSnap" />
    </div>
    <div class="tip">💡 Trên iPhone / Zalo: <strong>nhấn giữ trực tiếp vào ảnh</strong> để lưu ngay vào thư viện!</div>
    <div class="actions">
      <a class="btn btn-primary" href="${imgUrl}" download="${dlName}">⬇️ Tải ảnh về máy</a>
      <a class="btn btn-soft" href="/">📷 Chụp thêm bộ mới</a>
    </div>
  </div>
</body>
</html>`;
}

function serveStaticFile(req, res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  try {
    rel = decodeURIComponent(rel);
  } catch {
    res.writeHead(400);
    res.end('Bad Request');
    return;
  }

  // Không cho truy cập trực tiếp server/, scripts/, data/db.json, data/shares/
  if (
    rel.startsWith('/server/') ||
    rel.startsWith('/scripts/') ||
    rel.startsWith('/data/shares/') ||
    rel === '/data/db.json' ||
    rel.includes('..')
  ) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  const fullPath = path.resolve(ROOT_DIR, rel.replace(/^\/+/, ''));
  if (!fullPath.startsWith(ROOT_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404);
    res.end('Not Found');
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, {
    ...SECURITY_HEADERS,
    'Content-Type': MIME_TYPES[ext] || 'application/octet-stream',
    'Cache-Control': ext === '.png' && rel.startsWith('/assets/') ? 'public, max-age=3600' : 'no-store',
  });
  fs.createReadStream(fullPath).pipe(res);
}

async function handleRequest(req, res) {
  const urlObj = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = urlObj.pathname;
  const method = req.method || 'GET';

  try {
    // --- Health Check (Render / Railway / Docker) ---
    if (method === 'GET' && pathname === '/api/health') {
      sendJson(res, 200, {
        ok: true,
        uptime: Math.round(process.uptime()),
        activeQrShares: store.countActiveShares(),
      });
      return;
    }

    // --- CMS Uploaded Frame PNG (hỗ trợ DATA_DIR tùy chỉnh ngoài ROOT_DIR) ---
    const cmsFrameImgMatch = pathname.match(/^\/data\/cms-frames\/([a-zA-Z0-9._-]+\.png)$/);
    if (method === 'GET' && cmsFrameImgMatch) {
      const buf = await cmsStorage.get(cmsFrameImgMatch[1]);
      if (!buf) {
        res.writeHead(404);
        res.end('Not Found');
        return;
      }
      res.writeHead(200, {
        ...SECURITY_HEADERS,
        'Content-Type': 'image/png',
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(buf);
      return;
    }
    // --- Public Share Page: GET /share/:id ---
    const sharePageMatch = pathname.match(/^\/share\/([a-zA-Z0-9_-]{6,32})$/);
    if (method === 'GET' && sharePageMatch) {
      const id = sharePageMatch[1];
      const rec = store.getShare(id);
      const expired = !rec || rec.expiresAt <= Date.now() || !(await shareStorage.exists(rec.storageKey));
      if (expired && rec) {
        await shareStorage.delete(rec.storageKey);
        store.removeShare(id);
      }
      sendHtml(res, expired ? 410 : 200, renderSharePage(rec, expired));
      return;
    }

    // --- Public Share Image: GET /api/share/:id/image ---
    const shareImgMatch = pathname.match(/^\/api\/share\/([a-zA-Z0-9_-]{6,32})\/image$/);
    if (method === 'GET' && shareImgMatch) {
      const id = shareImgMatch[1];
      const rec = store.getShare(id);
      if (!rec || rec.expiresAt <= Date.now()) {
        if (rec) {
          await shareStorage.delete(rec.storageKey);
          store.removeShare(id);
        }
        sendJson(res, 410, { error: 'Ảnh đã hết hạn hoặc bị xóa.' });
        return;
      }
      const buf = await shareStorage.get(rec.storageKey);
      if (!buf) {
        store.removeShare(id);
        sendJson(res, 404, { error: 'Không tìm thấy ảnh.' });
        return;
      }
      res.writeHead(200, {
        'Content-Type': rec.mime || 'image/png',
        'Content-Disposition': `inline; filename="${rec.filename || 'mochisnap.png'}"`,
        'Cache-Control': 'private, max-age=300',
      });
      res.end(buf);
      return;
    }

    // --- Create QR Share: POST /api/share ---
    if (method === 'POST' && pathname === '/api/share') {
      const body = await readJsonBody(req);
      const decoded = decodeDataUrl(body.imageDataUrl);
      if (!decoded) {
        sendJson(res, 400, { error: 'Ảnh tải lên không hợp lệ hoặc vượt quá 10MB.' });
        return;
      }

      const id = crypto.randomBytes(6).toString('base64url');
      const deleteToken = crypto.randomBytes(16).toString('hex');
      const ext = decoded.mime === 'image/jpeg' ? 'jpg' : 'png';
      const storageKey = `${id}.${ext}`;
      const filename = typeof body.filename === 'string' && body.filename.trim()
        ? body.filename.replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 64)
        : `mochisnap-${id}.${ext}`;

      await shareStorage.put(storageKey, decoded.buffer);
      const now = Date.now();
      const record = store.addShare({
        id,
        storageKey,
        mime: decoded.mime,
        filename,
        deleteToken,
        createdAt: now,
        expiresAt: now + SHARE_TTL_MS,
      });

      const baseUrl = getShareBaseUrl(req);
      sendJson(res, 201, {
        id: record.id,
        shareUrl: `${baseUrl}/share/${record.id}`,
        imageUrl: `${baseUrl}/api/share/${record.id}/image`,
        expiresAt: record.expiresAt,
        deleteToken: record.deleteToken,
      });
      return;
    }

    // --- Delete QR Share early: DELETE /api/share/:id ---
    const shareDeleteMatch = pathname.match(/^\/api\/share\/([a-zA-Z0-9_-]{6,32})$/);
    if (method === 'DELETE' && shareDeleteMatch) {
      const id = shareDeleteMatch[1];
      const rec = store.getShare(id);
      if (!rec) {
        sendJson(res, 404, { error: 'Ảnh không tồn tại.' });
        return;
      }
      const token = urlObj.searchParams.get('token') || req.headers['x-delete-token'];
      if (token !== rec.deleteToken && !auth.isAuthenticated(req)) {
        sendJson(res, 403, { error: 'Không có quyền xóa ảnh này.' });
        return;
      }
      await shareStorage.delete(rec.storageKey);
      store.removeShare(id);
      sendJson(res, 200, { deleted: true, id });
      return;
    }

    // --- Public Frames List (CMS + Default): GET /api/frames ---
    if (method === 'GET' && pathname === '/api/frames') {
      sendJson(res, 200, { frames: buildCombinedFrames({ includeDisabled: false }) });
      return;
    }

    // --- Anonymous Analytics Event: POST /api/analytics/event ---
    if (method === 'POST' && pathname === '/api/analytics/event') {
      const body = await readJsonBody(req);
      const ok = store.recordEvent(body);
      sendJson(res, ok ? 200 : 400, { ok });
      return;
    }

    // --- Admin Auth ---
    if (method === 'GET' && pathname === '/api/admin/me') {
      sendJson(res, 200, {
        authenticated: auth.isAuthenticated(req),
        isDefaultPassword: auth.isDefaultPassword,
      });
      return;
    }

    if (method === 'POST' && pathname === '/api/admin/login') {
      const body = await readJsonBody(req);
      if (!auth.verifyPassword(body.password)) {
        sendJson(res, 401, { error: 'Mật khẩu quản trị không đúng.' });
        return;
      }
      const token = auth.createSession();
      sendJson(
        res,
        200,
        { authenticated: true },
        { 'Set-Cookie': auth.buildSetCookieHeader(token, { secure: isHttpsRequest(req) }) },
      );
      return;
    }

    if (method === 'POST' && pathname === '/api/admin/logout') {
      auth.revokeSession(auth.getSessionToken(req));
      sendJson(
        res,
        200,
        { authenticated: false },
        { 'Set-Cookie': auth.buildClearCookieHeader({ secure: isHttpsRequest(req) }) },
      );
      return;
    }

    // --- Protected Admin Endpoints ---
    if (pathname.startsWith('/api/admin/')) {
      if (!auth.isAuthenticated(req)) {
        sendJson(res, 401, { error: 'Vui lòng đăng nhập quản trị viên.' });
        return;
      }

      if (method === 'GET' && pathname === '/api/admin/frames') {
        sendJson(res, 200, { frames: buildCombinedFrames({ includeDisabled: true }) });
        return;
      }

      if (method === 'POST' && pathname === '/api/admin/frames') {
        const body = await readJsonBody(req);
        const name = typeof body.name === 'string' ? body.name.trim().slice(0, 40) : '';
        if (!name) {
          sendJson(res, 400, { error: 'Vui lòng nhập tên bộ khung sự kiện.' });
          return;
        }
        const badge = typeof body.badge === 'string' && body.badge.trim() ? body.badge.trim().slice(0, 6) : '🎉';
        const tag = typeof body.tag === 'string' && body.tag.trim() ? body.tag.trim().slice(0, 24) : 'Sự kiện';
        const filesInput = body.files && typeof body.files === 'object' ? body.files : {};

        const id = `cms-${crypto.randomBytes(4).toString('hex')}`;
        const savedFiles = {};

        for (const layoutId of VALID_LAYOUTS) {
          const dataUrl = filesInput[layoutId];
          if (!dataUrl) continue;
          const decoded = decodeDataUrl(dataUrl);
          if (!decoded || decoded.mime !== 'image/png' || !decoded.buffer.subarray(0, 8).equals(PNG_SIG)) {
            sendJson(res, 400, { error: `File khung cho bố cục ${layoutId} phải là ảnh PNG hợp lệ.` });
            return;
          }
          const key = `${id}-${layoutId}.png`;
          await cmsStorage.put(key, decoded.buffer);
          savedFiles[layoutId] = `/data/cms-frames/${key}`;
        }

        if (Object.keys(savedFiles).length === 0) {
          sendJson(res, 400, { error: 'Vui lòng tải lên ít nhất 1 file khung PNG cho một bố cục.' });
          return;
        }

        const frame = store.addCmsFrame({
          id,
          name,
          badge,
          tag,
          enabled: body.enabled !== false,
          files: savedFiles,
          createdAt: Date.now(),
        });

        sendJson(res, 201, { frame });
        return;
      }

      const frameMatch = pathname.match(/^\/api\/admin\/frames\/([a-zA-Z0-9_-]{2,64})$/);
      if (frameMatch) {
        const frameId = frameMatch[1];

        if (method === 'PATCH') {
          const body = await readJsonBody(req);
          const updated = store.updateCmsFrame(frameId, body);
          if (updated) {
            sendJson(res, 200, { frame: { ...updated, source: 'cms' } });
            return;
          }
          // Kiểm tra khung mặc định
          const defaults = loadDefaultManifestFrames();
          const defFrame = defaults.find((f) => f.id === frameId);
          if (defFrame && typeof body.enabled === 'boolean') {
            store.setDefaultFrameEnabled(frameId, body.enabled);
            sendJson(res, 200, { frame: { ...defFrame, enabled: body.enabled } });
            return;
          }
          sendJson(res, 404, { error: 'Không tìm thấy bộ khung.' });
          return;
        }

        if (method === 'DELETE') {
          const removed = store.deleteCmsFrame(frameId);
          if (!removed) {
            sendJson(res, 404, { error: 'Chỉ có thể xóa khung sự kiện do CMS tải lên.' });
            return;
          }
          for (const relUrl of Object.values(removed.files || {})) {
            const key = path.basename(relUrl);
            try {
              await cmsStorage.delete(key);
            } catch {
              // ignore
            }
          }
          sendJson(res, 200, { deleted: true, id: frameId });
          return;
        }
      }

      if (method === 'GET' && pathname === '/api/admin/analytics') {
        await store.sweepExpiredShares(shareStorage);
        sendJson(res, 200, store.getAnalyticsSummary());
        return;
      }
    }

    // --- Static Files ---
    if (method === 'GET' || method === 'HEAD') {
      serveStaticFile(req, res, pathname);
      return;
    }

    sendJson(res, 404, { error: 'Not Found' });
  } catch (err) {
    const code = err.statusCode || 500;
    sendJson(res, code, { error: err.message || 'Internal Server Error' });
  }
}

// Dọn ảnh QR hết hạn 24h ngay khi khởi động và định kỳ mỗi 10 phút
store.sweepExpiredShares(shareStorage).catch(() => {});
setInterval(() => {
  store.sweepExpiredShares(shareStorage).catch(() => {});
}, 10 * 60 * 1000).unref();

const server = http.createServer(handleRequest);
server.listen(PORT, HOST, () => {
  const lanIp = getLanIpv4();
  console.log(`MOCHISNAP_SERVER_READY http://127.0.0.1:${PORT}`);
  if (lanIp) {
    console.log(`MOCHISNAP_LAN_URL http://${lanIp}:${PORT}`);
  }
  if (auth.isDefaultPassword) {
    console.log('MOCHISNAP_ADMIN_HINT Default local password: mochi2026 (set ADMIN_PASSWORD env to change)');
  }
});

function gracefulShutdown(signal) {
  console.log(`Received ${signal}, shutting down MochiSnap server...`);
  server.close(() => process.exit(0));
  setTimeout(() => process.exit(0), 5000).unref();
}
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));
