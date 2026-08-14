import { apiPost } from '../lib/client.js';

export const name = 'openbili_respond_interest_probe';
export const description = '回应兴趣探针：confirm=确认这个兴趣方向、reject=不感兴趣、defer=以后再说、chat=想聊一聊。';
export const parameters = {
  type: 'object',
  properties: {
    domain: { type: 'string', description: '探针的领域名（来自 openbili_next_probe 返回的 domain）' },
    response: {
      type: 'string',
      enum: ['confirm', 'reject', 'defer', 'chat'],
      description: '回应类型'
    },
    message: { type: 'string', description: 'chat 回应时的消息内容' },
    surface: { type: 'string', description: '来源界面，默认 agent' }
  },
  required: ['domain', 'response']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/interest-probes/respond', {
    domain: input.domain,
    response: input.response,
    message: input.message || '',
    confirmation_source: '',
    surface: input.surface || 'agent'
  });
  return {
    content: [{ type: 'text', text: `兴趣探针已回应：${input.response}（${input.domain}）` }],
    details: data
  };
}
