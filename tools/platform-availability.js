import { apiGet } from '../lib/client.js';

export const name = 'openbili_platform_availability';
export const description = '查看各平台推荐内容可用数量与来源接入状态。';
export const parameters = {
  type: 'object',
  properties: {}
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const avail = await apiGet(toolCtx, '/api/recommendations/platform-availability');
  const sources = await apiGet(toolCtx, '/api/sources/status');
  const byPlatform = avail && avail.by_platform ? avail.by_platform : {};
  const lines = Object.entries(byPlatform).map(([k, v]) => `${k}: ${v} 条`);
  let statusLines = [];
  if (sources && typeof sources === 'object') {
    for (const [key, val] of Object.entries(sources)) {
      if (val && typeof val === 'object') {
        const enabled = val.enabled !== false;
        const state = val.state || val.legacy_state || '?';
        statusLines.push(`${key}: ${enabled ? '启用' : '停用'} / ${state}`);
      }
    }
  }
  return {
    content: [{
      type: 'text',
      text: `总可用: ${avail && avail.total_available ? avail.total_available : '?'} 条\n\n按平台:\n${lines.join('\n') || '（无）'}\n\n来源状态:\n${statusLines.join('\n') || '（无）'}`
    }],
    details: { availability: avail, sources }
  };
}
