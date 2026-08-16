/**
 * 社交平台转发器（OpenBiliClaw → Bridge 平台）。
 *
 * 链路：后端推送事件（delight.candidate）→ 监听器判可推送 → 本模块
 *   创建/复用 plugin_private 会话（agentId: hanako）→ session:send 注入转发任务
 *   → 会话里的花子调用 notify 发送到配置的 Bridge 平台（feishu/wechat/telegram/qq/dingtalk）。
 *
 * 宿主能力依赖：session:create / session:get / session:send（缺失时优雅降级，只记日志）。
 * 配置项：pushForwardEnabled（总开关）、pushForwardPlatforms（逗号分隔平台列表）。
 * 防打扰：复用监听器的推送规则（免打扰时段 / 每日限额），“允许推送”才进入本模块。
 */
import path from 'node:path';
import { promises as fs } from 'node:fs';

const VALID_PLATFORMS = new Set(['feishu', 'wechat', 'telegram', 'qq', 'dingtalk']);
const STATE_FILE = 'forward-session.json';

let sessionPromise = null;

/** 能力探测：显式 available === false 阻断，否则看是否有 handler */
function capabilityUsable(bus, type) {
  if (!bus || typeof bus.request !== 'function') return false;
  const cap = bus.getCapability?.(type);
  if (cap && cap.available === false) return false;
  if (!cap && !bus.hasHandler?.(type)) return false;
  return true;
}

async function loadState(dataDir) {
  try {
    const raw = JSON.parse(await fs.readFile(path.join(dataDir, STATE_FILE), 'utf-8'));
    if (raw && typeof raw === 'object' && raw.sessionId) return raw;
  } catch { /* 首次运行或文件损坏 */ }
  return null;
}

async function saveState(dataDir, target) {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.writeFile(
    path.join(dataDir, STATE_FILE),
    JSON.stringify(
      {
        sessionId: target.sessionId || null,
        sessionPath: target.sessionPath || null,
        createdAt: new Date().toISOString(),
      },
      null,
      2
    ),
    'utf-8'
  );
}

/** 幂等获取转发会话；会话被宿主清理时自动重建。失败返回 null，不抛异常。 */
async function getOrCreateSession(ctx) {
  const bus = ctx?.bus;
  const dataDir = ctx?.dataDir;
  if (!capabilityUsable(bus, 'session:create')) return null;

  if (sessionPromise) return sessionPromise;
  sessionPromise = (async () => {
    const saved = await loadState(dataDir);
    if (saved) {
      const target = { sessionId: saved.sessionId, sessionPath: saved.sessionPath };
      if (capabilityUsable(bus, 'session:get')) {
        try {
          const res = await bus.request('session:get', target);
          if (res && res.session) return target;
          // res.session 为 null：会话已被清理，走重建
        } catch { /* 查询失败按失效处理，重建 */ }
      } else {
        // 宿主不支持 session:get 时乐观复用，坏了由 session:send 报错兜底
        return target;
      }
    }
    const created = await bus.request('session:create', {
      agentId: 'hanako',
      ownerPluginId: ctx.pluginId,
      visibility: 'plugin_private',
      sessionKind: 'openbili-forward',
      cwd: dataDir,
    });
    if (!created || !created.sessionId) return null;
    const target = { sessionId: created.sessionId, sessionPath: created.sessionPath };
    await saveState(dataDir, target);
    return target;
  })().catch((err) => {
    sessionPromise = null;
    ctx.log?.warn?.(`openbili forward: forward session unavailable: ${err.message}`);
    return null;
  });
  return sessionPromise;
}

function buildForwardText(event, platforms) {
  const title = event.title || '惊喜推荐';
  const reason = event.delight_reason || event.reason || '';
  // 后端 delight.candidate 事件的链接字段是 content_url（link/url 均不存在）
  const link = event.link || event.url || event.content_url || event.contentUrl || '';
  const platformList = platforms.map((p) => `"${p}"`).join(', ');
  return [
    '[OpenBiliClaw 自动转发任务]',
    '请用 notify 工具把下面这条内容推送给主人：',
    '- channels: ["bridge_owner"]',
    `- bridgePlatforms: [${platformList}]`,
    `- title: 惊喜推荐｜${title}`,
    `- body: ${reason}${link ? `\n链接：${link}` : ''}`,
    '',
    '约束：只做转发，不闲聊、不调用其他工具；发送后回复「已推送」。',
  ].join('\n');
}

/**
 * 转发一条可推送事件到 Bridge 平台。
 * @returns {Promise<{ok: boolean, reason?: string, platforms?: string[]}>}
 */
export async function forwardEvent(ctx, event) {
  try {
    const enabled = await ctx.config.get('pushForwardEnabled');
    if (!enabled) return { ok: false, reason: 'disabled' };

    const raw = (await ctx.config.get('pushForwardPlatforms')) || '';
    const platforms = String(raw)
      .split(/[,，]/)
      .map((s) => s.trim().toLowerCase())
      .filter((p) => VALID_PLATFORMS.has(p));
    if (!platforms.length) return { ok: false, reason: 'no_platforms' };

    if (!capabilityUsable(ctx.bus, 'session:send')) return { ok: false, reason: 'session_send_unavailable' };

    const target = await getOrCreateSession(ctx);
    if (!target) return { ok: false, reason: 'session_unavailable' };

    await ctx.bus.request('session:send', {
      sessionId: target.sessionId,
      sessionPath: target.sessionPath,
      text: buildForwardText(event, platforms),
    });
    ctx.log.info('openbili forward sent', { platforms, title: event.title || '' });
    return { ok: true, platforms };
  } catch (err) {
    ctx.log?.warn?.(`openbili forward failed: ${err && err.message ? err.message : err}`);
    return { ok: false, reason: String(err && err.message ? err.message : err) };
  }
}
