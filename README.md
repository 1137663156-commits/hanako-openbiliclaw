# hanako-openbiliclaw

把 OpenBiliClaw（本地跨平台个性化内容推荐 Agent）桥接进 Hanako：花子获得"懂主人的内容雷达"。

- **工具桥**：22 个 `openbili_*` 工具，推荐 / 惊喜推荐 / 兴趣与避雷探针 / 苏格拉底对话 / 反馈闭环 / 本地收藏 / 软停后端
- **推送监听**：后台监听后端 WebSocket，惊喜推荐与探针事件带推送规则（开关/免打扰/每日限额）落本地队列
- **社交平台转发**：惊喜推荐可自动转发到 Bridge 社交平台（飞书/微信/QQ/Telegram/DingTalk），由花子通过 notify 发送，可开关、可设平台
- **自带保姆**：装插件即注入安装指引技能，任何 Hana Agent 都能引导用户装好后端与浏览器插件

## 它能做什么

装好后，花子（或任意 Hana Agent）获得一套「懂主人的内容雷达」：

### 🎯 个性化推荐

- 从 11 个平台（B站 / 小红书 / 抖音 / YouTube / X / 知乎 / Reddit / Linux.do / Bangumi / V2EX / 微博）拉取个性化推荐，**每条附推荐理由**（为什么推荐给你）
- 支持换一批、追加更多、按平台筛选

### ✨ 惊喜推荐（主动推送）

- 后端持续发现高分内容，通过 WebSocket 实时推送，不需要你主动问
- 推送带规则：总开关 / 免打扰时段（支持跨天）/ 每日限额，不会轰炸
- 可自动转发到社交平台（飞书 / 微信 / QQ / Telegram / DingTalk），让推荐直达你的消息流

### 🧠 灵魂画像与探针

- **兴趣探针**：后端猜测你可能感兴趣的新方向，推送给你确认或拒绝，画像越用越准
- **避雷探针**：识别你想避开的内容形态（如注水长视频、速食解说），自动过滤
- **苏格拉底对话**：直接和推荐引擎聊天，聊兴趣、聊内容、调教画像，对话会自动回写画像

### 🔄 反馈闭环

- 对每条推荐可 like / dislike / 评论 / 划走，反馈自动回写画像，推荐越来越懂你

### 📌 本地收藏

- 喜欢 / 稍后看两个列表，纯本地保存，不同步平台账号

### 🖥️ 内嵌 Web UI

- 插件页面直接嵌入 OpenBiliClaw 完整 Web 界面（推荐、来源管理、画像、设置），不离开 Hana 就能操作一切

### 🛠️ 后端管理

- 软停 / 恢复后端调度（暂停发现与评估，省 LLM 额度、省电），不用杀进程

### 📦 自带安装向导

- 插件内置安装指引技能，任何 Hana Agent 都能引导用户完成后端与浏览器插件安装，不用看文档

### 工具速查（22 个 openbili_* 工具）

| 分组 | 工具 | 作用 |
|---|---|---|
| 推荐 | `openbili_recommend` / `reshuffle` / `append` | 拉推荐 / 换一批 / 追加更多 |
| 惊喜 | `openbili_get_delight` / `respond_delight` | 取惊喜推荐 / 回应（看了、喜欢、不喜欢） |
| 探针 | `openbili_next_probe` / `respond_interest_probe` / `next_avoidance_probe` / `respond_avoidance_probe` | 待确认兴趣探针 / 回应 / 避雷探针 / 回应 |
| 对话 | `openbili_chat` / `chat_history` | 苏格拉底对话 / 对话历史 |
| 反馈 | `openbili_submit_feedback` | 提交 like/dislike/评论反馈 |
| 收藏 | `openbili_list_saved` / `save_local` / `remove_saved` | 本地收藏列表 / 收藏 / 移除 |
| 画像 | `openbili_get_profile` / `activity_feed` | 灵魂画像 / 最近动态 |
| 后端 | `openbili_runtime_status` / `platform_availability` / `refresh` / `backend_control` | 运行状态 / 各平台可用量 / 刷新候选 / 软停 |
| 监听 | `openbili_listener_control` | 推送监听器控制（启动/停止/状态/事件历史） |

## 安装本插件（Hana 侧）

本插件是 Hana 插件，安装方式与其他插件相同（三选一）：

1. **拖拽安装**：把 `hanako-openbiliclaw` 文件夹（或打包 zip）直接拖进 Hana 的 设置 → 插件 页面
2. **文件选择器**：设置 → 插件 → 安装插件 → 选择文件夹或 zip
3. **手动放置**：解压后放入 Hana 插件目录（Windows 一般为 `%USERPROFILE%\.hanako\plugins\hanako-openbiliclaw\`），重启 Hana

安装后：

- 在 设置 → 插件 中确认 hanako-openbiliclaw 已启用
- 本插件为 `full-access`（需要后台监听与 UI 路由），请开启「允许全权插件」开关，否则插件完全不加载
- 新装插件后需重启 Hana 才能拉起后台推送监听（运行时新装不触发 onload，属已知行为）

## 前置依赖（必须先装）

本插件是**桥接层**，不含推荐引擎。需要先装以下两个外部组件：

### 1. OpenBiliClaw 后端（必装）

**项目主页**：https://github.com/whiteguo233/OpenBiliClaw
**Release 下载页**：https://github.com/whiteguo233/OpenBiliClaw/releases/latest

- Windows：下载 `OpenBiliClaw-windows-*-Setup.exe`（with-embedding 版自带 Ollama，最省事）
- macOS：下载 `.dmg`
- Docker：`docker compose -f docker-compose.prebuilt.yml up -d`（compose 文件在项目仓库内）

### 2. 浏览器插件（必装，采集行为数据）

- **Chrome 商店直接安装**（Chrome/Edge/Brave 通用）：https://chromewebstore.google.com/detail/cdfjfkdjjhdaccbldipkjhpibnfbiamg
  - Edge 首次会提示「允许来自其他商店的扩展吗？」→ 点允许 → 点「添加至 Chrome」
- **手动安装**（要最新功能）：去上面的 Release 页下载 `openbiliclaw-extension-v*.zip`，打开 `edge://extensions` 或 `chrome://extensions`，开启「开发人员模式」，把 zip 拖进页面
- **Firefox 140+**：Release 页下载 `-firefox.zip`，地址栏打开 `about:debugging` → 临时载入附加组件 → 选择 zip

### 3. 后端地址

后端默认运行在 http://127.0.0.1:8420（可在插件设置改 backendUrl）。

完整安装指引见 `skills/openbiliclaw-setup/SKILL.md`（安装插件后自动注入 Agent 上下文）。

## 权限与网络

- `trust: full-access`（需要后台监听与 UI 路由），安装后请在 设置 → 插件 开启「允许全权插件」
- 网络仅访问 `127.0.0.1:8420`（本机后端）
- 数据 100% 存本机（后端 SQLite），不经过本插件，不上传任何云端

## 配置项（插件设置面板）

| 配置 | 说明 |
|---|---|
| backendUrl | 后端地址，默认 http://127.0.0.1:8420 |
| pushEnabled | 主动推送总开关（惊喜推荐与探针是否可推送） |
| pushQuietStart / pushQuietEnd | 免打扰窗口（HH:mm，支持跨天，如 23:00/09:00） |
| pushDailyAt | 每日定时推送时刻（HH:mm，配合 Hana automation 使用） |
| notifyMaxPerDay | 每日最大推送条数（防打扰） |
| pushForwardEnabled | 转发推送到社交平台（由花子通过 Bridge 发送） |
| pushForwardPlatforms | 转发目标平台，逗号分隔：feishu/wechat/telegram/qq/dingtalk（如 feishu） |

### 社交平台转发怎么用

1. 插件设置里开启「转发推送到社交平台」，目标平台填 `feishu`（或 wechat/qq/telegram/dingtalk，多个逗号分隔）
2. 每次惊喜推荐通过推送闸门（总开关/免打扰/每日限额）时，花子会自动把它转发到所选平台
3. 转发由插件创建的私有后台会话执行（花子本人），走宿主 notify（bridge_owner 通道），送达结果有回执
4. 注意：转发依赖宿主 Bridge 通道，目标平台需已在 Hana 里接入对应 Bridge（如飞书机器人）；仅惊喜推荐转发，探针类事件留在会话内交互

## 致谢与源项目

本插件是 [dsh-openbiliclaw](https://github.com/whiteguo233/dsh-openbiliclaw) 的 **HanaAgent 移植版**。dsh-openbiliclaw 是 OpenBiliClaw 官方为 DeepSeek Harness 开发的客户端插件，采用「消费侧桥接」范式：后端独立存活、插件零推荐逻辑。本插件在保留该范式的前提下，将工具桥改写为 Hana 插件形态（Node 主进程直连后端 HTTP API，等价于 Agent Bridge v2 CLI 的后端端点），并新增推送监听、社交平台转发等能力。

感谢原项目作者 [whiteguo233](https://github.com/whiteguo233) 与 OpenBiliClaw 项目本身的出色设计。

## 开发

```bash
# 语法检查
node --check index.js
for f in tools/*.js; do node --check "$f"; done
```

Dev loop 由 Hana 的 `plugin_dev_*` 工具完成（需开启「允许 Agent 插件开发工具」）。

## 变更记录

- v0.2.1：内嵌 Web UI 点击推荐改为系统默认浏览器打开（带登录态），不再在 Hana 内置浏览器中打开（后端注入链接桥接 + 插件 /open-external 路由）；修复社交平台转发消息丢失内容链接的问题（后端事件链接字段为 content_url）
- v0.2.0：新增社交平台转发（pushForwardEnabled / pushForwardPlatforms），惊喜推荐可自动发到飞书等 Bridge 平台
- v0.1.0：初始版本（22 工具桥 + 推送监听 + 内嵌 web UI 面板 + 安装指引技能）
