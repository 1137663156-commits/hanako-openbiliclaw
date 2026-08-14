import { apiGet } from '../lib/client.js';

export const name = 'openbili_activity_feed';
export const description = '查看 OpenBiliClaw 近期活动流：推荐池更新、画像整理、认知更新等动态。';
export const parameters = {
  type: 'object',
  properties: {
    limit: { type: 'number', description: '返回条数，默认 10' }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const qs = `?limit=${input.limit || 10}`;
  const data = await apiGet(toolCtx, '/api/activity-feed' + qs);
  const items = Array.isArray(data.items) ? data.items : [];
  const text = (data.headline ? `${data.headline}\n` : '') +
    items.map((it) => `- ${it.summary || ''}（${it.created_at || ''}）`).join('\n');
  return {
    content: [{ type: 'text', text: text || '暂无活动' }],
    details: data
  };
}
