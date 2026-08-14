import { apiGet } from '../lib/client.js';

export const name = 'openbili_next_avoidance_probe';
export const description = '获取待确认的避雷探针：OpenBiliClaw 猜测主人想避开的内容形态，需要确认后纳入过滤。';
export const parameters = {
  type: 'object',
  properties: {}
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const data = await apiGet(toolCtx, '/api/avoidance-probes/pending');
  const items = Array.isArray(data.items) ? data.items : [];
  if (!items.length) {
    return { content: [{ type: 'text', text: '当前没有待确认的避雷探针' }], details: data };
  }
  const text = items.map((it) =>
    `想避开: ${it.domain || ''}\n理由: ${it.reason || ''}\n置信度: ${it.confidence ?? '?'}`
  ).join('\n\n');
  return {
    content: [{ type: 'text', text }],
    details: data
  };
}
