/**
 * OpenBiliClaw 后端 HTTP 客户端（共享封装）。
 * 后端为本地 FastAPI 服务，默认 http://127.0.0.1:8420，可通过插件配置 backendUrl 修改。
 */

export const DEFAULT_BACKEND_URL = 'http://127.0.0.1:8420';

export async function getBackendUrl(ctx) {
  const cfg = await ctx.config.get('backendUrl');
  return cfg || DEFAULT_BACKEND_URL;
}

/**
 * 发起后端 API 请求。
 * @param {object} ctx 插件上下文（toolCtx 或 onload ctx）
 * @param {string} method GET/POST/PUT/DELETE
 * @param {string} path 以 / 开头的 API 路径，如 /api/runtime-status
 * @param {object} [body] 请求体（自动 JSON 序列化）
 */
export async function apiRequest(ctx, method, path, body) {
  const base = await getBackendUrl(ctx);
  const url = base + path;
  const fetcher = ctx.network && typeof ctx.network.fetch === 'function'
    ? ctx.network.fetch
    : globalThis.fetch;
  const res = await fetcher(url, {
    method,
    headers: body !== undefined ? { 'Content-Type': 'application/json' } : {},
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }
  if (!res.ok) {
    const err = new Error(`OpenBiliClaw API ${res.status} ${method} ${path}: ${String(text).slice(0, 300)}`);
    err.status = res.status;
    throw err;
  }
  return data;
}

/** 只读 GET 快捷方式 */
export function apiGet(ctx, path) {
  return apiRequest(ctx, 'GET', path);
}

/** JSON POST 快捷方式 */
export function apiPost(ctx, path, body) {
  return apiRequest(ctx, 'POST', path, body || {});
}

/** JSON PUT 快捷方式 */
export function apiPut(ctx, path, body) {
  return apiRequest(ctx, 'PUT', path, body);
}

/** 探测后端是否在线。返回 { online, detail } */
export async function probeBackend(ctx) {
  try {
    const data = await apiGet(ctx, '/api/ping');
    return { online: true, detail: data };
  } catch (err) {
    return { online: false, detail: String(err && err.message ? err.message : err) };
  }
}
