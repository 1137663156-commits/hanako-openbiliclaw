import { apiPost } from '../lib/client.js';

export const name = 'openbili_respond_delight';
export const description = '回应惊喜推荐：view=看了、like=喜欢、dislike=不感兴趣、chat=聊一聊、dismiss=划走。反馈会进入学习闭环。';
export const parameters = {
  type: 'object',
  properties: {
    response: {
      type: 'string',
      enum: ['view', 'like', 'dislike', 'chat', 'dismiss'],
      description: '回应类型'
    },
    bvid: { type: 'string', description: '内容的 bvid 或 item_key（从惊喜推荐里拿）' },
    title: { type: 'string', description: '标题（可选）' },
    message: { type: 'string', description: 'chat 回应时的消息内容' },
    request_id: { type: 'string', description: '幂等键，重试时复用同一个值避免重复计数' }
  },
  required: ['response', 'bvid']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/delight/respond', {
    bvid: input.bvid,
    response: input.response,
    title: input.title || '',
    message: input.message || '',
    request_id: input.request_id || `hana-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  });
  return {
    content: [{ type: 'text', text: `已回应：${input.response}` }],
    details: data
  };
}
