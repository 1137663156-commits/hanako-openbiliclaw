import { apiGet } from '../lib/client.js';

export const name = 'openbili_recommend';
export const description = '从 OpenBiliClaw 拉取个性化推荐列表。每条含推荐理由（expression）、来源平台、封面、链接等。';
export const parameters = {
  type: 'object',
  properties: {
    limit: { type: 'number', description: '返回条数，默认 5' },
    source_platform: { type: 'string', description: '限定平台：bilibili/xiaohongshu/douyin/youtube/x/zhihu/reddit/linuxdo/bangumi/v2ex/weibo/web，留空不限' },
    exclude_item_id: {
      type: 'array',
      items: { type: 'string' },
      description: '排除的内容标识（item_key 或 bvid），用于换一批时避开已看'
    }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const params = new URLSearchParams();
  if (input.limit) params.set('limit', String(input.limit));
  if (input.source_platform) params.set('source_platform', input.source_platform);
  if (Array.isArray(input.exclude_item_id) && input.exclude_item_id.length) {
    for (const id of input.exclude_item_id) params.append('exclude_item_id', String(id));
  }
  const qs = params.toString();
  const data = await apiGet(toolCtx, '/api/recommendations' + (qs ? '?' + qs : ''));
  const items = Array.isArray(data.items) ? data.items : [];
  const text = items.map((it) =>
    `[${it.source_platform || ''}] ${it.title || ''}\n推荐理由: ${it.expression || ''}\n链接: ${it.content_url || ''}\nid: ${it.id}${it.bvid ? ' bvid: ' + it.bvid : ''}`
  ).join('\n\n');
  return {
    content: [{ type: 'text', text: text || '当前没有推荐条目' }],
    details: data
  };
}
