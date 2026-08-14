import { apiGet } from '../lib/client.js';

export const name = 'openbili_next_probe';
export const description = '获取待确认的兴趣探针：OpenBiliClaw 猜测主人可能感兴趣的新方向，需要确认。返回领域、理由、置信度。';
export const parameters = {
  type: 'object',
  properties: {}
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const data = await apiGet(toolCtx, '/api/interest-probes/pending');
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) {
    return { content: [{ type: 'text', text: '当前没有待确认的兴趣探针' }], details: data };
  }
  const text = items.map((it) =>
    `方向: ${it.domain || ''}\n为什么觉得你感兴趣: ${it.reason || ''}\n置信度: ${it.confidence ?? '?'}${it.challenge ? '（挑战型）' : ''}`
  ).join('\n\n');
  return {
    content: [{ type: 'text', text }],
    details: data
  };
}
