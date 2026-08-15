import { promises as fs } from 'node:fs';
import path from 'node:path';

export default function registerPluginUiRoutes(app, ctx) {
  async function routeFetch(url, init) {
    try {
      if (ctx.network && typeof ctx.network.fetch === 'function') {
        return await ctx.network.fetch(url, init);
      }
    } catch (err) {
      if (ctx.log && typeof ctx.log.warn === 'function') {
        ctx.log.warn('openbili route network.fetch failed, native fallback', String(err && err.message ? err.message : err));
      }
    }
    return await fetch(url, init);
  }

  app.get("/page", async (c) => c.html(await renderShell(c, ctx)));
  app.get("/settings", async (c) => {
    const keys = ["backendUrl", "pushEnabled", "pushQuietStart", "pushQuietEnd", "pushDailyAt", "notifyMaxPerDay"];
    const out = {};
    for (const k of keys) out[k] = await ctx.config.get(k);
    return c.json({ ok: true, settings: out });
  });
  app.put("/settings", async (c) => {
    const body = await c.req.json().catch(() => null);
    if (!body || typeof body !== "object") return c.json({ ok: false, error: "bad body" }, 400);
    const allowed = ["backendUrl", "pushEnabled", "pushQuietStart", "pushQuietEnd", "pushDailyAt", "notifyMaxPerDay"];
    for (const k of allowed) {
      if (body[k] !== undefined) await ctx.config.set(k, body[k]);
    }
    return c.json({ ok: true });
  });
  app.get("/backend-status", async (c) => {
    const base = (await ctx.config.get("backendUrl")) || "http://127.0.0.1:8420";
    const log = ctx.log || { info: () => {}, warn: () => {} };
    log.info('openbili backend-status requested');
    try {
      const ping = await routeFetch(base + "/api/ping", { method: "GET" });
      let schedulerEnabled = null;
      try {
        const cfgRes = await routeFetch(base + "/api/config", { method: "GET" });
        const cfgData = await cfgRes.json();
        schedulerEnabled = cfgData && cfgData.scheduler ? cfgData.scheduler.enabled : null;
      } catch { /* 配置读取失败不阻断状态返回 */ }
      log.info('openbili backend-status online', { pingOk: String(ping.ok), schedulerEnabled });
      return c.json({
        ok: true,
        online: ping.ok,
        backendUrl: base,
        schedulerEnabled
      });
    } catch (err) {
      log.warn('openbili backend-status failed', String(err && err.message ? err.message : err));
      return c.json({
        ok: true,
        online: false,
        backendUrl: base,
        schedulerEnabled: null,
        error: String(err && err.message ? err.message : err)
      });
    }
  });
  app.post("/backend-control", async (c) => {
    const body = await c.req.json().catch(() => null);
    const action = body && body.action;
    if (action !== "pause" && action !== "resume") return c.json({ ok: false, error: "action must be pause/resume" }, 400);
    const base = (await ctx.config.get("backendUrl")) || "http://127.0.0.1:8420";
    try {
      const res = await routeFetch(base + "/api/config", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduler: { enabled: action === "resume" } })
      });
      const data = await res.json().catch(() => null);
      return c.json({ ok: res.ok, data });
    } catch (err) {
      return c.json({ ok: false, error: String(err && err.message ? err.message : err) }, 502);
    }
  });
  // 把 iframe 内的外部链接交给系统默认浏览器打开（iframe 嵌入的 /web/ 经
  // obc-hana-bridge.js 转发到这里；绕开 Hana WebView 对 window.open 的接管）。
  app.post("/open-external", async (c) => {
    const body = await c.req.json().catch(() => null);
    const url = body && typeof body.url === "string" ? body.url.trim() : "";
    if (!/^https?:\/\//i.test(url)) return c.json({ ok: false, error: "bad url" }, 400);
    try {
      const { execFile } = await import("node:child_process");
      await new Promise((resolve, reject) => {
        execFile("rundll32.exe", ["url.dll,FileProtocolHandler", url], { windowsHide: true }, (err) => (err ? reject(err) : resolve()));
      });
      return c.json({ ok: true });
    } catch (err) {
      if (ctx.log && typeof ctx.log.warn === "function") {
        ctx.log.warn("openbili open-external failed", String(err && err.message ? err.message : err));
      }
      return c.json({ ok: false, error: String(err && err.message ? err.message : err) }, 500);
    }
  });
}

async function renderShell(c, ctx) {
  const hanaCss = c.req.query("hana-css") || "";
  const theme = c.req.query("hana-theme") || "inherit";
  let panelCss = '';
  let panelJs = '';
  try {
    const assetsDir = path.join(ctx.pluginDir, 'assets');
    panelCss = await fs.readFile(path.join(assetsDir, 'panel.css'), 'utf-8');
    panelJs = await fs.readFile(path.join(assetsDir, 'panel.js'), 'utf-8');
  } catch (err) {
    if (ctx.log && typeof ctx.log.warn === 'function') {
      ctx.log.warn('openbili renderShell asset read failed', String(err && err.message ? err.message : err));
    }
  }
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>OpenBiliClaw</title>
  ${hanaCss ? `<link rel="stylesheet" href="${escapeAttr(hanaCss)}">` : ""}
  <style>${panelCss}</style>
</head>
<body data-hana-theme="${escapeAttr(theme)}">
  <header class="topbar">
    <nav class="tabs">
      <button class="tab active" data-tab="content">内容</button>
      <button class="tab" data-tab="settings">设置</button>
    </nav>
    <span id="backend-badge" class="badge">检测中…</span>
  </header>
  <main>
    <section id="view-content" class="view active">
      <div id="frame-wrap">
        <iframe id="content-frame" src="about:blank" title="OpenBiliClaw"></iframe>
      </div>
      <div id="offline-guide" class="offline hidden">
        <h2>OpenBiliClaw 后端未连接</h2>
        <p>本插件是桥接层，内容界面来自本机 OpenBiliClaw 后端（默认 http://127.0.0.1:8420）。</p>
        <ol>
          <li>安装后端：<a href="https://github.com/whiteguo233/OpenBiliClaw/releases/latest" target="_blank" rel="noreferrer">下载 Windows/macOS 安装包</a> 或 Docker 一键部署</li>
          <li>启动后端：桌面版双击启动（托盘常驻）；Docker 用 docker-compose.prebuilt.yml</li>
          <li>浏览器插件：Chrome 商店搜 OpenBiliClaw 或 release 页 zip 手动装</li>
          <li>后端运行后本页自动恢复</li>
        </ol>
        <p class="hint">详细指引可在对话中问你的 Hana：它会按 openbiliclaw-setup 技能带你走完全程。</p>
        <button id="retry-btn" class="btn">重新检测</button>
      </div>
    </section>
    <section id="view-settings" class="view">
      <form id="settings-form">
        <label>后端地址
          <input type="text" id="set-backendUrl" placeholder="http://127.0.0.1:8420">
        </label>
        <label class="row">
          <input type="checkbox" id="set-pushEnabled"> 启用主动推送
        </label>
        <label>免打扰开始（HH:mm，留空关闭）
          <input type="text" id="set-pushQuietStart" placeholder="23:00">
        </label>
        <label>免打扰结束（HH:mm，支持跨天）
          <input type="text" id="set-pushQuietEnd" placeholder="09:00">
        </label>
        <label>每日定时推送（HH:mm，留空关闭）
          <input type="text" id="set-pushDailyAt" placeholder="20:00">
        </label>
        <label>每日最大推送条数
          <input type="number" id="set-notifyMaxPerDay" min="1" max="100">
        </label>
        <div class="actions">
          <button type="submit" class="btn primary">保存设置</button>
          <button type="button" id="pause-btn" class="btn">软停后端</button>
          <button type="button" id="resume-btn" class="btn">恢复后端</button>
        </div>
        <p id="settings-msg" class="hint"></p>
      </form>
    </section>
  </main>
  <script>${panelJs}</script>
</body>
</html>`;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;");
}
