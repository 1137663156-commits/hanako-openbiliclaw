import { apiPost } from '../lib/client.js';

export const name = 'openbili_save_local';
export const description = '把内容保存到本地收藏（favorite=喜欢、watch_later=稍后看）。纯本地保存，不同步平台账号。';
export const parameters = {
  type: 'object',
  properties: {
    list_kind: {
      type: 'string',
      enum: ['favorite', 'watch_later'],
      description: '收藏列表类型'
    },
    source_platform: { type: 'string', description: '来源平台，如 bilibili' },
    content_id: { type: 'string', description: '内容 id（如 bvid）' },
    content_url: { type: 'string', description: '内容链接' },
    content_type: { type: 'string', description: '内容类型，默认 video' },
    title: { type: 'string', description: '标题' },
    author_name: { type: 'string', description: '作者名（可选）' },
    cover_url: { type: 'string', description: '封面链接（可选）' },
    note: { type: 'string', description: '备注（可选）' }
  },
  required: ['list_kind', 'source_platform', 'content_url', 'title']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, `/api/saved/${input.list_kind}`, {
    source_platform: input.source_platform,
    content_id: input.content_id || '',
    content_url: input.content_url,
    content_type: input.content_type || 'video',
    title: input.title,
    author_name: input.author_name || '',
    cover_url: input.cover_url || '',
    note: input.note || ''
  });
  return {
    content: [{ type: 'text', text: `已保存到 ${input.list_kind}：${input.title}` }],
    details: data
  };
}
