import { startListener, stopListener, listenerStatus, readEventHistory } from '../lib/listener.js';

export const name = 'openbili_listener_control';
export const description = '控制或查看推送监听器：start=启动 WebSocket 监听、stop=停止、status=查看状态、history=读事件历史（惊喜推荐与探针事件）。';
export const parameters = {
  type: 'object',
  properties: {
    action: {
      type: 'string',
      enum: ['start', 'stop', 'status', 'history'],
      description: '操作类型'
    },
    limit: { type: 'number', description: 'history 时返回条数，默认 20' }
  },
  required: ['action']
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const action = input.action;
  if (action === 'start') {
    const s = await startListener(toolCtx);
    return {
      content: [{ type: 'text', text: `监听已启动：${JSON.stringify(s)}` }],
      details: s
    };
  }
  if (action === 'stop') {
    const s = await stopListener(toolCtx);
    return {
      content: [{ type: 'text', text: `监听已停止：${JSON.stringify(s)}` }],
      details: s
    };
  }
  if (action === 'history') {
    const history = await readEventHistory(toolCtx, input.limit || 20);
    if (!history.length) {
      return { content: [{ type: 'text', text: '事件历史为空' }], details: { history: [] } };
    }
    const text = history.map((h) => {
      const e = h.event || {};
      const title = e.title || e.domain || e.bvid || e.type || '';
      return `[${h.at}] ${h.type}${h.pushable ? '（可推送）' : '（已静默）'}\n${title}\n理由: ${e.delight_reason || e.reason || ''}`;
    }).join('\n\n');
    return {
      content: [{ type: 'text', text }],
      details: { history }
    };
  }
  const s = await listenerStatus(toolCtx);
  const lines = [
    `监听运行: ${s.running ? '是' : '否'}`,
    `WebSocket 已连接: ${s.connected ? '是' : '否'}`,
    `连接时间: ${s.connectedAt || '-'}`,
    `最近事件: ${s.lastEventAt || '-'}`,
    `累计事件: ${s.eventCount}`,
    `历史缓存: ${s.historyCount} 条`,
    `今日推送计数: ${s.todayPushCount}`,
    `最后错误: ${s.lastError || '无'}`
  ];
  return {
    content: [{ type: 'text', text: lines.join('\n') }],
    details: s
  };
}
