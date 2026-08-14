import { apiGet } from '../lib/client.js';

export const name = 'openbili_list_saved';
export const description = '查看本地收藏列表。list_kind: favorite=喜欢、watch_later=稍后看。';
export const parameters = {
  type: 'object',
  properties: {
    list_kind: {
      type: 'string',
      enum: ['favorite', 'watch_later'],
      description: '收藏列表类型'
    },
    limit: { type: 'number', description: '返回条数，默认 30' }
  },
  required: ['list_kind']
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const data = await apiGet(toolCtx, `/api/saved/${input.list_kind}?limit=${input.limit || 30}`);
  const items = Array.isArray(data.items) ? data.items : (Array.isArray(data) ? data : []);
  const text = items.map((it) => `- [${it.source_platform || ''}] ${it.title || ''}\n  ${it.content_url || ''}`).join('\n');
  return {
    content: [{ type: 'text', text: text || '收藏列表为空' }],
    details: data
  };
}
