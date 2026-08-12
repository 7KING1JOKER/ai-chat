# AI Chat · 多模型 AI 对话平台

> 基于 Vue 3 + SSE 的多模型 AI 对话平台，流式打字机输出、Markdown 渲染、全文搜索、可配置模型、PWA 可安装

## ✨ 核心特性

- **SSE 流式对话** — 自研 `fetch` + `ReadableStream` SSE 迭代器，逐字打字机输出
- **多模型可配置** — 弹窗添加 API 地址 + Key，内置 DeepSeek V4 / Kimi K3 / GLM-5.2 / Qwen 预设，支持任意 OpenAI 兼容 API
- **Markdown 渲染** — `markdown-it` + `highlight.js`，Web Worker 卸载主线程 + rAF 封口段落增量解析
- **代码块** — 语法高亮 + 悬浮复制按钮 + Toast 提示
- **思考过程可视化** — reasoning 流式展示、可折叠
- **断线重连** — 指数退避（2s→4s→8s）×3；`AbortController` 中断
- **滑动窗口** — Token 估算 + API 精确校准 + 上下文超限自动裁剪
- **全文搜索** — IndexedDB 遍历式搜索历史对话，关键词高亮
- **System Prompt** — 6 种角色模板 + 自定义
- **持久化** — IndexedDB 离线存储，F5 刷新不丢数据
- **PWA** — Service Worker 离线缓存 + manifest，可安装到桌面
- **Docker** — 多阶段构建，单一容器运行
- **UI 品质** — OKLCH 色域 + 三层阴影 + typing dots + Toast + 移动端抽屉 + 键盘快捷键 + WCAG AA

## 🛠 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Vue 3.5 + TypeScript 5.8 (strict) + Composition API |
| 构建 | Vite 6.4 + vite-plugin-pwa |
| 状态 | `@vueuse/core` (useStorage/useDebounceFn) + 模块级 ref 单例 |
| Markdown | markdown-it + highlight.js → Web Worker |
| 数据库 | IndexedDB (idb) |
| 代理 | Node.js 20+ + Express 5 → 逐块 SSE 透传（每请求自定义 API URL/Key） |
| 测试 | Vitest 3 + happy-dom + fake-indexeddb (39 用例) |
| 部署 | Docker 多阶段构建 + PWA manifest + Service Worker |

## 🚀 快速开始

### 前置
- Node.js 20+
- pnpm

```bash
pnpm install
pnpm dev                    # 前端 localhost:5173
cd server && npx tsx index.ts  # 代理 localhost:8080
```

> API Key 在浏览器 ⚙️ → 管理模型 → 预设填 Key 即可，无需配置 server 环境变量。

### Docker

```bash
docker compose up -d        # → http://localhost:8080
```

### 构建 & 测试

```bash
pnpm build      # vue-tsc + vite build (PWA 自动生成 sw.js)
pnpm test       # 39 单测
pnpm typecheck  # 类型检查
```

## 📁 项目结构

```
├── src/
│   ├── api/chat.ts              # SSE fetch 封装 (支持每请求 apiUrl/apiKey)
│   ├── assets/main.css          # CSS Variables 主题 + 全局样式 + 美学精炼
│   ├── components/
│   │   ├── chat/ChatView.vue    # 对话主视图 (typing dots + Toast + 快捷键)
│   │   ├── common/              # MarkdownRenderer, StreamingText, Toast
│   │   ├── settings/            # ModelSelector, PromptTemplates, ModelConfigDialog
│   │   └── sidebar/             # Sidebar, SearchBar (防抖搜索+高亮)
│   ├── composables/             # useChat, useConversations, useMarkdown, useTheme
│   ├── db/                      # IndexedDB 初始化 + CRUD + 全文搜索
│   ├── types/                   # TS 类型 + ModelConfig 预设 (已联网验证)
│   ├── utils/                   # SSE 解析器, Token 估算器, 时间格式化
│   └── workers/                 # markdown.worker.ts
├── server/                      # Express 5 代理 (SSE 逐块透传)
│   ├── proxy.ts, index.ts, config.ts
├── Dockerfile                   # 多阶段构建
├── docker-compose.yml
└── vite.config.ts               # Vite + PWA + 代理
```

## 🔑 模型配置

点击 ⚙️ → 模型下拉 →「管理模型…」→ 选预设填 Key。

| 预设 | Model ID | 上下文 |
|------|----------|--------|
| DeepSeek V4 Pro | `deepseek-v4-pro` | 1M |
| DeepSeek V4 Flash | `deepseek-v4-flash` | 1M |
| Kimi K3 | `kimi-k3` | 1M |
| GLM-5.2 | `glm-5.2` | 1M |
| Qwen | `qwen-plus` | 128K |

> 预设 API 地址 + model ID 均经过 2026-08 联网搜索验证。自定义模型支持任意 OpenAI 兼容 API。

## 📋 开发阶段

| 阶段 | 内容 | 分支 | 状态 |
|------|------|------|------|
| 1 | 脚手架+布局+IndexedDB | feature/stage-1 | ✅ |
| 2 | SSE 流式对话核心 | feature/stage-2 | ✅ |
| 3 | Markdown 渲染+上下文管理 | feature/stage-3 | ✅ |
| 4 | 对话管理+搜索+多模型 | feature/stage-4 | ✅ |
| 5 | 测试+部署+PWA | feature/stage-5 | ✅ |
| 6 | UI 优化与改善 | feature/stage-6 | ✅ |

## 🎨 设计决策

- **模块级 ref 单例** → 状态管理（替代 Pinia，轻量共享）
- **shallowRef + triggerRef** → 流式消息列表零拷贝更新
- **CSS `content-visibility: auto`** → 长消息列表跳过离屏渲染
- **`position: absolute; bottom: 0`** → sidebar/chat footer 精确对齐
- **OKLCH 色域 + 三层阴影** → 暖灰亮色 / 深黑暗色双主题
- **Segoe UI → system-ui → PingFang SC** → 现代系统字体栈

## 📄 License

MIT

---
*最后更新：2026-08-12 · 全 6 阶段验收完毕*
