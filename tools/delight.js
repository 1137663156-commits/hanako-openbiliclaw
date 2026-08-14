import { apiGet } from '../lib/client.js';

export const name = 'openbili_get_delight';
export const description = '获取惊喜推荐：OpenBiliClaw 主动发现的高分内容（带惊喜理由与分数），是它的核心主动能力。';
export const parameters = {
  type: 'object',
  properties: {
    batch: { type: 'boolean', description: '取批量列表（含 limit 时）' },
    limit: { type: 'number', description: '批量条数，默认 5' }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const data = await apiGet(toolCtx, '/api/delight/pending');
  const item = data && data.item;
  if (!item) {
    return {
      content: [{ type: 'text', text: '当前没有待处理的惊喜推荐' }],
      details: data
    };
  }
  const lines = [
    `🎁 惊喜推荐（匹配度 ${item.delight_score ?? '?'}）`,
    `标题: ${item.title || ''}`,
    `为什么推给你: ${item.delight_reason || ''}`,
    `标签: ${item.delight_hook || ''}`,
    `平台: ${item.source_platform || ''}`,
    `链接: ${item.content_url || ''}`,
    `标识: ${item.bvid || item.item_key || item.content_id || ''}`
  ];
  return {
    content: [{ type: 'text', text: lines.join('\n') }],
    details: data
  };
}
