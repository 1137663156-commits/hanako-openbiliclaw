import { apiPost } from '../lib/client.js';

export const name = 'openbili_chat';
export const description = '与 OpenBiliClaw 进行苏格拉底式对话：聊兴趣、聊内容、调教画像。对话会自动回写画像。durable 异步模式，可稍后用 openbili_chat_history 查询回复。';
export const parameters = {
  type: 'object',
  properties: {
    message: { type: 'string', description: '发送的消息内容' },
    session: { type: 'string', description: '对话会话标签，默认 hana' },
    scope: { type: 'string', description: '对话范围：chat 普通 / delight 惊喜内容相关' },
    subject_id: { type: 'string', description: '关联内容 id（聊具体内容时用）' },
    subject_title: { type: 'string', description: '关联内容标题（可选）' },
    reply_to_turn_id: { type: 'string', description: '回复某条历史消息的 turn_id' }
  },
  required: ['message']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/chat/turns', {
    message: input.message,
    session: input.session || 'hana',
    scope: input.scope || 'chat',
    turn_id: '',
    subject_id: input.subject_id || '',
    subject_title: input.subject_title || '',
    reply_to_turn_id: input.reply_to_turn_id || ''
  });
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2).slice(0, 3000) }],
    details: data
  };
}
