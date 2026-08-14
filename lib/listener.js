/**
 * WebSocket 推送监听器（模块级单例，onload 与工具共用）。
 * 监听后端 /api/runtime-stream，收集 delight.candidate / interest.probe / avoidance.probe，
 * 按推送规则（开关/免打扰/每日限额）标记 pushable 并写入事件历史（ctx.dataDir）。
 */
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { getBackendUrl, probeBackend } from './client.js';
import { forwardEvent } from './forward.js';

const EVENT_TYPES = new Set(['delight.candidate', 'interest.probe', 'avoidance.probe']);
const MAX_HISTORY = 200;
const RECONNECT_BASE_MS = 5000;
const RECONNECT_MAX_MS = 120000;

let singleton = null;

function localDayKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function parseHHmm(value) {
  if (!value || typeof value !== 'string') return null;
  const m = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
}

async function loadJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(file, 'utf-8'));
  } catch {
    return fallback;
  }
}

async function saveJson(file, data) {
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(data, null, 2), 'utf-8');
}

function buildListener(ctx) {
  const state = {
    ws: null,
    reconnectTimer: null,
    reconnectDelay: RECONNECT_BASE_MS,
    stopped: false,
    connectedAt: null,
    lastEventAt: null,
    eventCount: 0,
    lastError: ''
  };

  const historyFile = () => path.join(ctx.dataDir, 'event-history.json');
  const statsFile = () => path.join(ctx.dataDir, 'push-stats.json');

  async function inQuietTime() {
    const start = parseHHmm(await ctx.config.get('pushQuietStart'));
    const end = parseHHmm(await ctx.config.get('pushQuietEnd'));
    if (start === null || end === null) return false;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    if (start < end) return cur >= start && cur < end;
    return cur >= start || cur < end;
  }

  async function pushAllowed() {
    const enabled = await ctx.config.get('pushEnabled');
    if (!enabled) return false;
    if (await inQuietTime()) return false;
    const max = Number(await ctx.config.get('notifyMaxPerDay')) || 10;
    const today = localDayKey();
    const stats = await loadJson(statsFile(), { day: today, count: 0 });
    if (stats.day !== today) {
      stats.day = today;
      stats.count = 0;
    }
    if (stats.count >= max) return false;
    stats.count += 1;
    await saveJson(statsFile(), stats);
    return true;
  }

  async function handleEvent(event) {
    if (!event || typeof event.type !== 'string') return;
    if (!EVENT_TYPES.has(event.type)) return;
    state.lastEventAt = new Date().toISOString();
    state.eventCount += 1;
    const allowed = await pushAllowed();
    const history = await loadJson(historyFile(), []);
    history.push({
      type: event.type,
      event,
      at: state.lastEventAt,
      pushable: allowed
    });
    await saveJson(historyFile(), history.slice(-MAX_HISTORY));
    if (allowed) {
      ctx.log.info('openbili push candidate', { type: event.type });
      // 仅惊喜推荐走社交平台转发（探针需要会话内交互闭环，转发后无法回流）
      if (event.type === 'delight.candidate') {
        forwardEvent(ctx, event).catch(() => { /* forwardEvent 内部已兜底 */ });
      }
    }
  }

  function scheduleReconnect() {
    if (state.stopped) return;
    state.reconnectTimer = setTimeout(() => {
      state.reconnectDelay = Math.min(state.reconnectDelay * 2, RECONNECT_MAX_MS);
      connect();
    }, state.reconnectDelay);
  }

  async function connect() {
    if (state.stopped) return;
    let base;
    try {
      base = await getBackendUrl(ctx);
    } catch (err) {
      state.lastError = String(err && err.message ? err.message : err);
      scheduleReconnect();
      return;
    }
    const wsUrl = base.replace(/^http/i, 'ws') + '/api/runtime-stream';
    let socket;
    try {
      socket = new WebSocket(wsUrl);
    } catch (err) {
      state.lastError = String(err && err.message ? err.message : err);
      scheduleReconnect();
      return;
    }
    state.ws = socket;
    socket.onopen = () => {
      state.reconnectDelay = RECONNECT_BASE_MS;
      state.connectedAt = new Date().toISOString();
      state.lastError = '';
      ctx.log.info('openbili ws connected', wsUrl);
    };
    socket.onmessage = (msg) => {
      try {
        handleEvent(JSON.parse(msg.data));
      } catch {
        /* 忽略非 JSON / 异常消息 */
      }
    };
    socket.onerror = () => { /* onclose 跟进重连 */ };
    socket.onclose = () => {
      state.ws = null;
      scheduleReconnect();
    };
  }

  async function boot() {
    const probe = await probeBackend(ctx);
    if (probe.online) {
      await connect();
      return;
    }
    state.lastError = 'backend offline';
    ctx.log.info('openbili backend offline, retry in 60s');
    state.reconnectTimer = setTimeout(boot, 60000);
  }

  async function start() {
    if (state.stopped) {
      state.stopped = false;
    }
    if (state.ws || state.reconnectTimer) return status();
    await boot();
    return status();
  }

  async function stop() {
    state.stopped = true;
    if (state.reconnectTimer) {
      clearTimeout(state.reconnectTimer);
      state.reconnectTimer = null;
    }
    if (state.ws) {
      try { state.ws.close(); } catch { /* ignore */ }
      state.ws = null;
    }
    return status();
  }

  async function status() {
    const history = await loadJson(historyFile(), []);
    const stats = await loadJson(statsFile(), { day: localDayKey(), count: 0 });
    return {
      running: !state.stopped && Boolean(state.ws || state.reconnectTimer),
      connected: Boolean(state.ws && state.connectedAt),
      connectedAt: state.connectedAt,
      lastEventAt: state.lastEventAt,
      eventCount: state.eventCount,
      lastError: state.lastError,
      historyCount: history.length,
      todayPushCount: stats.day === localDayKey() ? stats.count : 0
    };
  }

  return { start, stop, status };
}

/** 获取或创建全局监听器实例 */
export function getListener(ctx) {
  if (!singleton) singleton = buildListener(ctx);
  return singleton;
}

export function resetListener() {
  singleton = null;
}

export async function startListener(ctx) {
  return getListener(ctx).start();
}

export async function stopListener(ctx) {
  return getListener(ctx).stop();
}

export async function listenerStatus(ctx) {
  return getListener(ctx).status();
}

export async function readEventHistory(ctx, limit = 20) {
  const file = path.join(ctx.dataDir, 'event-history.json');
  const history = await loadJson(file, []);
  return history.slice(-limit);
}
