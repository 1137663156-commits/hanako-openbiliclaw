const $ = (sel) => document.querySelector(sel);

let backendUrl = 'http://127.0.0.1:8420';
let checking = false;

function currentPluginId() {
  const m = window.location.pathname.match(/^\/api\/plugins\/([^/]+)\//);
  return m ? decodeURIComponent(m[1]) : 'hanako-openbiliclaw';
}

async function apiFetch(path, init) {
  const surfaceSession = new URLSearchParams(window.location.search).get('pluginSurfaceSession');
  const headers = new Headers(init && init.headers || {});
  if (surfaceSession) headers.set('X-Hana-Plugin-Surface-Session', surfaceSession);
  const cleanPath = String(path).replace(/^\/+/, '');
  const url = `${window.location.origin}/api/plugins/${encodeURIComponent(currentPluginId())}/${cleanPath}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(url, { ...init, headers, signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
  } catch (err) {
    if (err && err.name === 'AbortError') throw new Error('请求超时');
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

function setTab(name) {
  document.querySelectorAll('.tab').forEach((t) => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.view').forEach((v) => v.classList.remove('active'));
  $('#view-' + name).classList.add('active');
}

document.querySelectorAll('.tab').forEach((t) => {
  t.addEventListener('click', () => setTab(t.dataset.tab));
});

async function checkBackend() {
  if (checking) return;
  checking = true;
  try {
    const res = await apiFetch('/backend-status');
    const data = await res.json();
    const badge = $('#backend-badge');
    const frame = $('#content-frame');
    const guide = $('#offline-guide');
    if (data && data.online) {
      badge.textContent = data.schedulerEnabled === false ? '后端在线 · 已软停' : '后端在线';
      badge.className = 'badge online';
      guide.classList.add('hidden');
      const webUrl = data.backendUrl + '/web/?obc-hana=1';
      if (frame.src !== webUrl) {
        frame.src = webUrl;
      }
      backendUrl = data.backendUrl;
    } else {
      badge.textContent = '后端离线';
      badge.className = 'badge offline';
      guide.classList.remove('hidden');
      frame.src = 'about:blank';
    }
  } catch (err) {
    const badge = $('#backend-badge');
    badge.textContent = '检测失败：' + (err && err.message ? err.message : err);
    badge.className = 'badge offline';
    $('#offline-guide').classList.remove('hidden');
    $('#content-frame').src = 'about:blank';
    console.warn('openbili checkBackend failed:', err);
  } finally {
    checking = false;
  }
}

async function loadSettings() {
  try {
    const res = await apiFetch('/settings');
    const data = await res.json();
    const s = (data && data.settings) || {};
    $('#set-backendUrl').value = s.backendUrl || 'http://127.0.0.1:8420';
    $('#set-pushEnabled').checked = s.pushEnabled !== false;
    $('#set-pushQuietStart').value = s.pushQuietStart || '';
    $('#set-pushQuietEnd').value = s.pushQuietEnd || '';
    $('#set-pushDailyAt').value = s.pushDailyAt || '';
    $('#set-notifyMaxPerDay').value = s.notifyMaxPerDay ?? 10;
  } catch (err) {
    $('#settings-msg').textContent = '读取设置失败：' + err;
  }
}

async function saveSettings(ev) {
  ev.preventDefault();
  const body = {
    backendUrl: $('#set-backendUrl').value.trim() || 'http://127.0.0.1:8420',
    pushEnabled: $('#set-pushEnabled').checked,
    pushQuietStart: $('#set-pushQuietStart').value.trim(),
    pushQuietEnd: $('#set-pushQuietEnd').value.trim(),
    pushDailyAt: $('#set-pushDailyAt').value.trim(),
    notifyMaxPerDay: Number($('#set-notifyMaxPerDay').value) || 10
  };
  try {
    const res = await apiFetch('/settings', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const data = await res.json();
    $('#settings-msg').textContent = data && data.ok ? '已保存 ✓' : '保存失败：' + JSON.stringify(data);
    backendUrl = body.backendUrl;
    checkBackend();
  } catch (err) {
    $('#settings-msg').textContent = '保存失败：' + err;
  }
}

async function backendAction(action) {
  try {
    const res = await apiFetch('/backend-control', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ action }) });
    const data = await res.json();
    $('#settings-msg').textContent = data && data.ok ? (action === 'pause' ? '后端已软停 ✓' : '后端已恢复 ✓') : '操作失败：' + JSON.stringify(data);
    checkBackend();
  } catch (err) {
    $('#settings-msg').textContent = '操作失败：' + err;
  }
}

$('#settings-form').addEventListener('submit', saveSettings);
$('#pause-btn').addEventListener('click', () => backendAction('pause'));
$('#resume-btn').addEventListener('click', () => backendAction('resume'));
$('#retry-btn').addEventListener('click', checkBackend);

// ── 外部链接桥：iframe 内推荐内容点击 → 系统默认浏览器（绕过 WebView 接管）──
function openExternal(url) {
  const text = String(url || '').trim();
  if (!/^https?:\/\//i.test(text)) return;
  apiFetch('/open-external', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: text })
  }).catch((err) => {
    console.warn('open-external failed', err);
  });
}

window.addEventListener('message', (ev) => {
  const frame = document.getElementById('content-frame');
  if (!frame || ev.source !== frame.contentWindow) return;
  const d = ev.data;
  if (d && d.source === 'obc-web' && d.type === 'open-external' && typeof d.url === 'string') {
    openExternal(d.url);
  }
});

checkBackend();
loadSettings();
setInterval(checkBackend, 30000);
