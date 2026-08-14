import { apiPost } from '../lib/client.js';

export const name = 'openbili_append';
export const description = '追加更多推荐（翻页）。返回一批新的推荐条目。';
export const parameters = {
  type: 'object',
  properties: {
    limit: { type: 'number', description: '返回条数，默认 10' },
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
  const data = await apiPost(toolCtx, '/api/recommendations/append', body);
  const items = Array.isArray(data.items) ? data.items : [];
  const text = items.map((it) => `[${it.source_platform || ''}] ${it.title || ''}\n推荐理由: ${it.expression || ''}\n链接: ${it.content_url || ''}`).join('\n\n');
  return {
    content: [{ type: 'text', text: text || '没有更多推荐了' }],
    details: data
  };
}
