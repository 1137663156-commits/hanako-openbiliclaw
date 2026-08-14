import { apiGet } from '../lib/client.js';

export const name = 'openbili_chat_history';
export const description = '查看与 OpenBiliClaw 的对话历史（含 pending 未回复轮次）。';
export const parameters = {
  type: 'object',
  properties: {
    session: { type: 'string', description: '对话会话标签，默认 hana' },
    scope: { type: 'string', description: '过滤对话范围（可选）' },
    limit: { type: 'number', description: '返回条数，默认 20' }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const params = new URLSearchParams();
  params.set('session', input.session || 'hana');
  if (input.scope) params.set('scope', input.scope);
  params.set('limit', String(input.limit || 20));
  const data = await apiGet(toolCtx, '/api/chat/turns?' + params.toString());
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2).slice(0, 5000) }],
    details: data
  };
}
