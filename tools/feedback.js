import { apiPost } from '../lib/client.js';

export const name = 'openbili_submit_feedback';
export const description = '对推荐条目提交反馈：like/dislike/comment/dismiss。反馈进入画像学习闭环，让后续推荐更准。';
export const parameters = {
  type: 'object',
  properties: {
    recommendation_id: { type: 'number', description: '推荐条目 id（来自 openbili_recommend 返回的 id 字段）' },
    feedback_type: {
      type: 'string',
      enum: ['like', 'dislike', 'comment', 'dismiss'],
      description: '反馈类型'
    },
    note: { type: 'string', description: '备注（comment 类型时必填）' },
    request_id: { type: 'string', description: '幂等键，重试时复用同一个值' }
  },
  required: ['recommendation_id', 'feedback_type']
};
export const sessionPermission = { kind: 'external_side_effect' };

export async function execute(input, toolCtx) {
  const data = await apiPost(toolCtx, '/api/feedback', {
    recommendation_id: input.recommendation_id,
    feedback_type: input.feedback_type,
    note: input.note || '',
    request_id: input.request_id || `hana-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  });
  return {
    content: [{ type: 'text', text: `反馈已记录：${input.feedback_type}${data.duplicate ? '（重复提交，已幂等处理）' : ''}` }],
    details: data
  };
}
