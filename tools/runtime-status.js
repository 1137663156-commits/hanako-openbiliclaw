import { apiGet } from '../lib/client.js';

export const name = 'openbili_runtime_status';
export const description = '查看 OpenBiliClaw 后端运行状态：画像是否初始化、推荐池数量、候选评估状态、待处理信号等。';
export const parameters = {
  type: 'object',
  properties: {}
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const data = await apiGet(toolCtx, '/api/runtime-status');
  const lines = [
    `画像初始化: ${data.initialized ? '是' : '否'}`,
    `未读推荐: ${data.unread_count ?? data.recommendation_count ?? '?'}`,
    `候选池可用: ${data.pool_available_count ?? '?'} / 目标 ${data.pool_target_count ?? '?'}`,
    `候选评估状态: ${data.candidate_eval_state ?? '?'}`,
    `最近刷新: ${data.last_refresh_at ?? '?'}`
  ];
  return {
    content: [{ type: 'text', text: lines.join('\n') }],
    details: data
  };
}
