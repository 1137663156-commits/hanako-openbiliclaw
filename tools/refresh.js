import { apiPost } from '../lib/client.js';

export const name = 'openbili_refresh';
export const description = '触发 OpenBiliClaw 后台推荐刷新（重新发现与评估候选）。执行可能需要一些时间。';
export const parameters = {
  type: 'object',
  properties: {}
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/recommendations/refresh', {});
  return {
    content: [{ type: 'text', text: `刷新已触发：${JSON.stringify(data)}` }],
    details: data
  };
}
