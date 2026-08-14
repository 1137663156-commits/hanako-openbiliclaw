import { apiPost } from '../lib/client.js';

export const name = 'openbili_remove_saved';
export const description = '从本地收藏移除一条内容。item_key 格式通常为「平台:内容id」，如 bilibili:BV1xx...';
export const parameters = {
  type: 'object',
  properties: {
    list_kind: {
      type: 'string',
      enum: ['favorite', 'watch_later'],
      description: '收藏列表类型'
    },
    item_key: { type: 'string', description: '条目标识（来自 openbili_list_saved 返回的 item_key 或 bvid）' }
  },
  required: ['list_kind', 'item_key']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, `/api/saved/${input.list_kind}/remove`, { item_key: input.item_key });
  return {
    content: [{ type: 'text', text: `已移除：${input.item_key}` }],
    details: data
  };
}
