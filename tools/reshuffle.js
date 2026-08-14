import { apiPost } from '../lib/client.js';

export const name = 'openbili_reshuffle';
export const description = '换一批推荐（重新洗牌推荐池）。';
export const parameters = {
  type: 'object',
  properties: {
    limit: { type: 'number', description: '返回条数，默认 5' },
    source_platform: { type: 'string', description: '限定平台，留空不限' },
    excluded_bvids: {
      type: 'array',
      items: { type: 'string' },
      description: '排除的内容标识'
    }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const body = {
    source_platform: input.source_platform || '',
    excluded_bvids: Array.isArray(input.excluded_bvids) ? input.excluded_bvids : []
  };
  const data = await apiPost(toolCtx, '/api/recommendations/reshuffle', body);
  const items = Array.isArray(data.items) ? data.items : [];
  const text = items.map((it) => `[${it.source_platform || ''}] ${it.title || ''}\n推荐理由: ${it.expression || ''}\n链接: ${it.content_url || ''}`).join('\n\n');
  return {
    content: [{ type: 'text', text: text || '推荐池为空' }],
    details: data
  };
}
