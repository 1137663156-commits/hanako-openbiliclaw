import { apiPost } from '../lib/client.js';

export const name = 'openbili_respond_avoidance_probe';
export const description = '回应避雷探针：confirm=确认避开该内容形态、reject=不避雷、defer=以后再说、chat=想聊一聊。';
export const parameters = {
  type: 'object',
  properties: {
    domain: { type: 'string', description: '探针的领域名（来自 openbili_next_avoidance_probe 返回的 domain）' },
    response: {
      type: 'string',
      enum: ['confirm', 'reject', 'defer', 'chat'],
      description: '回应类型'
    },
    message: { type: 'string', description: 'chat 回应时的消息内容' }
  },
  required: ['domain', 'response']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/avoidance-probes/respond', {
    domain: input.domain,
    response: input.response,
    message: input.message || ''
  });
  return {
    content: [{ type: 'text', text: `避雷探针已回应：${input.response}（${input.domain}）` }],
    details: data
  };
}
