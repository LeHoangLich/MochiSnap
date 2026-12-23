/**
 * MochiSnap — Bộ điều khiển Trang quản trị CMS Khung sự kiện & Dashboard Thống kê
 */

const els = {
  loginView: document.getElementById('loginView'),
  loginHint: document.getElementById('loginHint'),
  loginForm: document.getElementById('loginForm'),
  inputAdminPassword: document.getElementById('inputAdminPassword'),
  loginError: document.getElementById('loginError'),
  btnLogout: document.getElementById('btnLogout'),
  adminMain: document.getElementById('adminMain'),

  createFrameForm: document.getElementById('createFrameForm'),
  frameName: document.getElementById('frameName'),
  frameBadge: document.getElementById('frameBadge'),
  frameTag: document.getElementById('frameTag'),
  frameEnabled: document.getElementById('frameEnabled'),
  createFrameError: document.getElementById('createFrameError'),
  btnCreateFrame: document.getElementById('btnCreateFrame'),

  framesTotalPill: document.getElementById('framesTotalPill'),
  btnRefreshFrames: document.getElementById('btnRefreshFrames'),
  cmsFramesList: document.getElementById('cmsFramesList'),

  btnRefreshAnalytics: document.getElementById('btnRefreshAnalytics'),
  kpiCaptures: document.getElementById('kpiCaptures'),
  kpiDownloads: document.getElementById('kpiDownloads'),
  kpiQrShares: document.getElementById('kpiQrShares'),
  kpiActiveQr: document.getElementById('kpiActiveQr'),
  chartLayouts: document.getElementById('chartLayouts'),
  chartFilters: document.getElementById('chartFilters'),
  chartBackgrounds: document.getElementById('chartBackgrounds'),
  chartFrames: document.getElementById('chartFrames'),

  toast: document.getElementById('toast'),
};

let toastTimer = null;

function showToast(msg) {
  els.toast.textContent = msg;
  els.toast.classList.remove('hidden');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => els.toast.classList.add('hidden'), 2600);
}

function fileToDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc file PNG'));
    reader.readAsDataURL(file);
  });
}

function setLoggedIn(isAuth) {
  els.loginView.classList.toggle('hidden', isAuth);
  els.adminMain.classList.toggle('hidden', !isAuth);
  els.btnLogout.classList.toggle('hidden', !isAuth);
}

async function checkSession() {
  try {
    const res = await fetch('/api/admin/me');
    const data = await res.json();
    if (data.isDefaultPassword) {
      els.loginHint.innerHTML = 'Mật khẩu mặc định khi chạy local: <code>mochi2026</code> (có thể đổi bằng biến môi trường <code>ADMIN_PASSWORD</code>).';
    }
    setLoggedIn(Boolean(data.authenticated));
    if (data.authenticated) {
      await Promise.all([loadFrames(), loadAnalytics()]);
    }
  } catch {
    els.loginError.textContent = 'Không kết nối được tới server backend (hãy chạy node server/server.mjs).';
    els.loginError.classList.remove('hidden');
  }
}

async function loadFrames() {
  const res = await fetch('/api/admin/frames');
  if (res.status === 401) {
    setLoggedIn(false);
    return;
  }
  const data = await res.json();
  const frames = data.frames || [];
  els.framesTotalPill.textContent = String(frames.length);

  els.cmsFramesList.innerHTML = '';
  if (!frames.length) {
    els.cmsFramesList.innerHTML = '<p class="empty-note">Chưa có bộ khung nào.</p>';
    return;
  }

  const layoutLabels = {
    'strip-1x4': '1×4',
    'grid-2x2': '2×2',
    'strip-1x3': '1×3',
    'single-1x1': '1×1',
  };

  frames.forEach((frame) => {
    const firstImg = Object.values(frame.files || {})[0] || '';
    const item = document.createElement('div');
    item.className = `cms-frame-item${frame.enabled === false ? ' is-disabled' : ''}`;

    const supportedBadges = Object.keys(frame.files || {})
      .map((lid) => `<span class="layout-chip">${layoutLabels[lid] || lid}</span>`)
      .join('');

    item.innerHTML = `
      <div class="cms-frame-thumb">${firstImg ? `<img src="${firstImg}" alt="${frame.name}" />` : '🖼️'}</div>
      <div class="cms-frame-meta">
        <div class="cms-frame-title">
          <span>${frame.badge || '🖼️'} ${frame.name}</span>
          <span class="frame-tag-pill">${frame.tag || (frame.source === 'cms' ? 'Sự kiện' : 'Mặc định')}</span>
        </div>
        <div class="cms-frame-layouts">${supportedBadges}</div>
      </div>
      <div class="cms-frame-actions">
        <button type="button" class="btn btn-sm ${frame.enabled !== false ? 'btn-matcha' : 'btn-ghost'}" data-toggle-id="${frame.id}">
          ${frame.enabled !== false ? 'Đang bật' : 'Đang tắt'}
        </button>
        ${frame.source === 'cms' ? `<button type="button" class="btn btn-sm btn-ghost" data-delete-id="${frame.id}" title="Xóa khung sự kiện">🗑️</button>` : ''}
      </div>
    `;

    const toggleBtn = item.querySelector('[data-toggle-id]');
    toggleBtn.addEventListener('click', async () => {
      const nextEnabled = frame.enabled === false;
      const patchRes = await fetch(`/api/admin/frames/${encodeURIComponent(frame.id)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextEnabled }),
      });
      if (patchRes.ok) {
        showToast(`${nextEnabled ? 'Đã bật' : 'Đã tắt'} khung "${frame.name}"`);
        loadFrames();
      }
    });

    const delBtn = item.querySelector('[data-delete-id]');
    if (delBtn) {
      delBtn.addEventListener('click', async () => {
        const delRes = await fetch(`/api/admin/frames/${encodeURIComponent(frame.id)}`, {
          method: 'DELETE',
        });
        if (delRes.ok) {
          showToast(`Đã xóa khung "${frame.name}"`);
          loadFrames();
        }
      });
    }

    els.cmsFramesList.appendChild(item);
  });
}

function renderBarChart(container, mapObj) {
  const entries = Object.entries(mapObj || {})
    .sort((a, b) => b[1] - a[1])
    .slice(0, 6);

  if (!entries.length) {
    container.innerHTML = '<p class="empty-note">Chưa có dữ liệu thống kê.</p>';
    return;
  }

  const maxVal = Math.max(1, entries[0][1]);
  container.innerHTML = entries
    .map(([label, count]) => {
      const pct = Math.max(6, Math.round((count / maxVal) * 100));
      return `
        <div class="bar-row">
          <div class="bar-head"><span>${label}</span><span>${count}</span></div>
          <div class="bar-track"><div class="bar-fill" style="width:${pct}%"></div></div>
        </div>
      `;
    })
    .join('');
}

async function loadAnalytics() {
  const res = await fetch('/api/admin/analytics');
  if (res.status === 401) {
    setLoggedIn(false);
    return;
  }
  const data = await res.json();
  els.kpiCaptures.textContent = String(data.totals?.captures || 0);
  els.kpiDownloads.textContent = String(data.totals?.downloads || 0);
  els.kpiQrShares.textContent = String(data.totals?.qrShares || 0);
  els.kpiActiveQr.textContent = String(data.activeQrShares || 0);

  renderBarChart(els.chartLayouts, data.layouts);
  renderBarChart(els.chartFilters, data.filters);
  renderBarChart(els.chartBackgrounds, data.backgrounds);
  renderBarChart(els.chartFrames, data.frames);
}

// --- Events ---
els.loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.loginError.classList.add('hidden');
  try {
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: els.inputAdminPassword.value }),
    });
    const data = await res.json();
    if (!res.ok) {
      els.loginError.textContent = data.error || 'Đăng nhập thất bại.';
      els.loginError.classList.remove('hidden');
      return;
    }
    els.inputAdminPassword.value = '';
    setLoggedIn(true);
    await Promise.all([loadFrames(), loadAnalytics()]);
    showToast('Đăng nhập quản trị thành công!');
  } catch {
    els.loginError.textContent = 'Lỗi kết nối tới server.';
    els.loginError.classList.remove('hidden');
  }
});

els.btnLogout.addEventListener('click', async () => {
  await fetch('/api/admin/logout', { method: 'POST' });
  setLoggedIn(false);
  showToast('Đã đăng xuất.');
});

document.querySelectorAll('[data-admin-tab]').forEach((btn) => {
  btn.addEventListener('click', () => {
    const target = btn.dataset.adminTab;
    document.querySelectorAll('[data-admin-tab]').forEach((b) => {
      const active = b === btn;
      b.classList.toggle('is-active', active);
      b.setAttribute('aria-selected', String(active));
    });
    document.querySelectorAll('.admin-pane').forEach((pane) => {
      pane.classList.toggle('is-active', pane.id === `admin-tab-${target}`);
    });
    if (target === 'analytics') loadAnalytics();
  });
});

els.createFrameForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  els.createFrameError.classList.add('hidden');
  els.btnCreateFrame.disabled = true;

  try {
    const filesPayload = {};
    const fileInputs = els.createFrameForm.querySelectorAll('input[type="file"][data-layout]');
    for (const input of fileInputs) {
      const file = input.files?.[0];
      if (file) {
        filesPayload[input.dataset.layout] = await fileToDataUrl(file);
      }
    }

    if (Object.keys(filesPayload).length === 0) {
      throw new Error('Vui lòng chọn ít nhất 1 file PNG cho một bố cục.');
    }

    const res = await fetch('/api/admin/frames', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: els.frameName.value.trim(),
        badge: els.frameBadge.value.trim() || '🎉',
        tag: els.frameTag.value.trim() || 'Sự kiện',
        enabled: els.frameEnabled.checked,
        files: filesPayload,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Không thể lưu khung sự kiện.');

    els.createFrameForm.reset();
    els.frameBadge.value = '🎉';
    els.frameTag.value = 'Sự kiện';
    els.frameEnabled.checked = true;
    showToast(`Đã thêm bộ khung "${data.frame.name}"!`);
    await loadFrames();
  } catch (err) {
    els.createFrameError.textContent = err.message;
    els.createFrameError.classList.remove('hidden');
  } finally {
    els.btnCreateFrame.disabled = false;
  }
});

els.btnRefreshFrames.addEventListener('click', loadFrames);
els.btnRefreshAnalytics.addEventListener('click', loadAnalytics);

checkSession();
