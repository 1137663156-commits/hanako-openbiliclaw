import { apiGet } from '../lib/client.js';

export const name = 'openbili_get_profile';
export const description = '查看 OpenBiliClaw 构建的主人灵魂画像：兴趣、偏好、MBTI、认知风格、深层需求、待确认假设等。';
export const parameters = {
  type: 'object',
  properties: {
    limit: { type: 'number', description: '条目数量限制（可选）' }
  }
};
export const sessionPermission = { readOnly: true };

export async function execute(input, toolCtx) {
  const qs = input.limit ? `?limit=${input.limit}` : '';
  const data = await apiGet(toolCtx, '/api/profile-summary' + qs);
  return {
    content: [{ type: 'text', text: JSON.stringify(data, null, 2).slice(0, 6000) }],
    details: data
  };
}
