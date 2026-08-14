---
name: openbiliclaw-adapter
description: 用 OpenBiliClaw（本地跨平台个性化内容推荐 Agent）服务用户的操作指南：拉推荐、回应惊喜推荐与兴趣/避雷探针、苏格拉底对话、提交反馈、管理本地收藏、软停后端。当用户说"给我推荐""有什么好看的""推荐点内容"或提及 OpenBiliClaw 相关内容操作时使用。
---

# OpenBiliClaw 使用指南（本插件工具集）

本插件把 OpenBiliClaw 的 Agent Bridge 能力桥接为 openbili_* 工具。所有数据保存在用户本机 OpenBiliClaw 后端，本插件只是客户端。

## 工具速查

| 工具 | 用途 |
|---|---|
| `openbili_recommend` | 拉推荐列表（含推荐理由 expression），支持 limit/source_platform/排除已看 |
| `openbili_append` / `openbili_reshuffle` | 更多推荐 / 换一批 |
| `openbili_refresh` | 触发后台重新发现（耗时操作） |
| `openbili_get_delight` | 取惊喜推荐（高分内容，带 delight_reason） |
| `openbili_respond_delight` | 回应惊喜：view/like/dislike/chat/dismiss |
| `openbili_submit_feedback` | 对推荐反馈：like/dislike/comment/dismiss（comment 需 note；request_id 幂等） |
| `openbili_get_profile` | 读画像（MBTI、兴趣、待确认假设） |
| `openbili_next_probe` | 待确认兴趣探针（它猜用户可能喜欢的新方向） |
| `openbili_respond_interest_probe` | 回应：confirm/reject/defer/chat |
| `openbili_next_avoidance_probe` | 待确认避雷探针（想避开的内容形态） |
| `openbili_respond_avoidance_probe` | 回应：confirm/reject/defer/chat |
| `openbili_chat` | 苏格拉底式对话（自动回写画像；durable 异步，回复稍后到） |
| `openbili_chat_history` | 查对话历史（pending 轮次稍后再查） |
| `openbili_activity_feed` | 近期活动流 |
| `openbili_platform_availability` | 各平台可用内容数量与来源状态 |
| `openbili_save_local` / `openbili_list_saved` / `openbili_remove_saved` | 本地收藏管理（favorite / watch_later） |
| `openbili_runtime_status` | 后端运行状态 |
| `openbili_backend_control` | 软停/恢复/查看后台调度 |

## 使用心法

1. **推荐要连理由一起说**：每条推荐带 expression（人话推荐语），转述给用户时保留它，这是它的灵魂。
2. **探针是双向确认**：interest probe 是"猜你想尝试的新方向"，avoidance probe 是"猜你想避开的内容形态"。回复前先征询用户意见，四态 confirm/reject/defer/chat 让用户选，别替用户做主。
3. **反馈要幂等**：submit-feedback / respond-delight 的 request_id 自己生成一次后复用（重试同一动作别换 id），格式建议 `hana-<时间戳>-<随机串>`。
4. **对话是异步的**：chat 走 durable 队列，可能 202 返回；等几秒后用 chat_history 查回复，别立即重发。
5. **软停优先于关进程**：用户想省额度/省电时，先 openbili_backend_control pause，不要建议杀进程。
6. **平台字段**：source_platform 取值 bilibili / xiaohongshu / douyin / youtube / x / zhihu / reddit / linuxdo / bangumi / v2ex / weibo / web。
7. **后端离线时**：读 openbiliclaw-setup skill 给用户安装/启动指引，不要反复重试工具。

## 主动推送

插件在后台监听后端的惊喜推荐与探针事件（WebSocket）。攒批与定时推送由 Hana automation 负责；当系统提示你有新内容推送或主人问"有什么新推荐"时，用 openbili_get_delight / openbili_next_probe 拉取最新数据。
