import { apiGet, apiPut } from '../lib/client.js';

export const name = 'openbili_backend_control';
export const description = '软停/恢复 OpenBiliClaw 后端后台任务（不杀进程）：pause 暂停调度与发现任务、resume 恢复、status 查看当前配置状态。用于省 LLM 额度或省电。';
export const parameters = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['pause', 'resume', 'status'],
      description: 'pause=暂停后台调度与发现；resume=恢复；status=查看当前状态'
    }
  },
  required: ['action']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const action = input.action;
  if (action === 'status') {
    const cfg = await apiGet(toolCtx, '/api/config');
    const scheduler = (cfg && cfg.scheduler) || {};
    return {
      content: [{
        type: 'text',
        text: `后台调度: ${scheduler.enabled ? '运行中' : '已暂停'}\n发现 cron: ${scheduler.discovery_cron || '?'}\n推荐池目标: ${scheduler.pool_target_count ?? '?'}`
      }],
      details: { scheduler }
    };
  }
  const enabled = action === 'resume';
  const data = await apiPut(toolCtx, '/api/config', { scheduler: { enabled } });
  const statusText = enabled ? '后台任务已恢复' : '后台任务已软停（进程仍在运行，仅暂停调度与发现）';
  return {
    content: [{ type: 'text', text: `${statusText}。\n响应: ${JSON.stringify(data)}` }],
    details: data
  };
}
