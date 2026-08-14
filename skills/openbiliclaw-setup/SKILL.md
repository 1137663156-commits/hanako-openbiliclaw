---
name: openbiliclaw-setup
description: OpenBiliClaw 后端与浏览器插件安装、启动、连接指引。当用户（或你自己）刚安装本插件（hanako-openbiliclaw）但 OpenBiliClaw 后端未安装、未启动、连不上，或需要引导用户完成初始化时使用。触发词：openbiliclaw 怎么装、后端在哪装、连不上、后端离线、怎么初始化、浏览器插件怎么装、怎么登录 B 站。
---

# OpenBiliClaw 安装与连接指引

本插件（hanako-openbiliclaw）只是桥接层：**它不包含推荐引擎**，所有推荐/画像/发现能力来自独立运行的 OpenBiliClaw 后端。后端未装或未启动时，所有 openbili_* 工具都会报连接失败。

## 架构速览

```
浏览器插件（采集用户行为，如 B 站观看/收藏）
   ↓
OpenBiliClaw 后端（本机 127.0.0.1:8420，画像/发现/推荐，数据存本机 SQLite）
   ↓ HTTP + WebSocket
hanako-openbiliclaw 插件（工具桥 + 推送监听）
   ↓
你（Hana Agent）→ 用户
```

## 第一步：安装后端（三选一）

### 方式 A：Windows 桌面安装包（推荐给 Windows 用户）

1. 打开 https://github.com/whiteguo233/OpenBiliClaw/releases/latest
2. 下载 `OpenBiliClaw-windows-0.x.x-Setup.exe`（`with-embedding` 版本自带 Ollama 向量模型，最省事）
3. 双击安装。首次 SmartScreen 弹窗点「更多信息 → 仍要运行」
4. 安装完成自动启动，系统托盘出现 🦀 图标，浏览器会自动打开 http://127.0.0.1:8420/web/
5. 数据在 `%USERPROFILE%\OpenBiliClaw`，升级/卸载不动它

### 方式 B：macOS 桌面安装包

1. 同一 release 页下载 `.dmg`（arm64 或 with-embedding 版本）
2. 打开 DMG，双击 `安装并启动 Install OpenBiliClaw.command`
3. 被拦截时：右键 →「打开」→ 弹窗再点「打开」；仍不行执行 `xattr -dr com.apple.quarantine "/Applications/OpenBiliClaw.app"`
4. 常驻菜单栏

### 方式 C：Docker（适合已有 Docker 环境）

1. 下载 https://github.com/whiteguo233/OpenBiliClaw/blob/main/docker-compose.prebuilt.yml
2. `docker compose -f docker-compose.prebuilt.yml up -d`
3. 浏览器打开 http://127.0.0.1:8420/setup/

## 第二步：安装浏览器插件（采集行为数据，必须装）

浏览器插件负责采集用户在 B 站等平台的浏览/观看/收藏行为，是画像的原料来源。

- **Chrome / Edge / Brave**：访问 https://chromewebstore.google.com/detail/cdfjfkdjjhdaccbldipkjhpibnfbiamg
  - Edge 首次会提示「允许来自其他商店的扩展吗？」→ 点允许 → 点「添加至 Chrome」
  - 商店版审核可能滞后，要最新功能可去 release 页下 `openbiliclaw-extension-v*.zip`，打开 `edge://extensions` 或 `chrome://extensions`，开「开发人员模式」，把 zip 拖进页面
- **Firefox 140+**：release 页下载 `-firefox.zip`，地址栏 `about:debugging` → 临时载入附加组件 → 选择 zip

## 第三步：登录平台并初始化

1. 打开 https://www.bilibili.com 正常登录（默认首个来源；小红书/知乎等平台在 web UI 的来源页逐个接入）
2. 打开 http://127.0.0.1:8420/setup/ 按引导完成初始化（生成第一版画像）
3. 也可以直接打开 http://127.0.0.1:8420/web/ 用完整界面

## 连接检查与排障

| 症状 | 处理 |
|---|---|
| 工具报连接失败 | 后端没启动：Windows 从开始菜单启动 OpenBiliClaw；macOS 从启动台启动；Docker 查 `docker compose ps` |
| 端口被占 | 后端配置里改 `[api].port`，然后在插件设置里把 backendUrl 改成对应端口 |
| 画像未初始化 | 打开 /setup/ 完成引导；B 站 Cookie 过期时重新登录 |
| 推荐池为空 | 等 10-30 分钟让它发现；或在 web UI 手动触发刷新 |
| 浏览器插件显示离线 | 确认后端在运行；插件弹窗里核对后端地址是 127.0.0.1:8420 |

## 数据与隐私要点（可向用户说明）

- 数据 100% 存本机 SQLite（后端数据目录），不经过本插件，不上传 OpenBiliClaw 云端（它没有云端）
- LLM 调用使用用户自己的 API Key（DeepSeek/OpenAI/Gemini/Claude/Ollama 均可），画像分析会消耗额度
- 后端不代登录、不爬用户看不到的内容；设备认证默认关闭，仅监听 127.0.0.1

## 软停（省额度/省电）

后端无需关进程。用 `openbili_backend_control` 工具：pause 暂停后台调度与发现任务，resume 恢复。状态用 status 查看。
