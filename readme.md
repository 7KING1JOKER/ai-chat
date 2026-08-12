# AI Chat · 多模型 AI 对话平台

> 基于 Vue 3 + SSE 的多模型 AI 对话平台，流式打字机输出、Markdown 渲染、全文搜索、可配置模型

## ✨ 核心特性

- **SSE 流式对话** — 自研 `fetch` + `ReadableStream` SSE 迭代器，逐字打字机输出
- **多模型可配置** — 弹窗添加 API 地址 + Key，内置 DeepSeek V4 / Kimi K3 / GLM-5.2 / Qwen 预设
- **Markdown 渲染** — `markdown-it` + `highlight.js`，Web Worker 卸载 + rAF 封口段落增量解析
- **代码块** — 语法高亮 + 悬浮复制按钮
- **思考过程可视化** — reasoning 流式展示、可折叠
- **断线重连** — 指数退避（2s→4s→8s）×3；`AbortController` 中断
- **滑动窗口** — Token 估算 + API 精确校准 + 上下文超限自动裁剪
- **全文搜索** — IndexedDB 遍历式搜索历史对话
- **System Prompt** — 6 种角色模板 + 自定义
- **持久化** — IndexedDB 离线存储，F5 刷新不丢数据
- **PWA** — Service Worker 离线缓存，可安装到桌面
- **Docker** — 多阶段构建，单一容器运行

## 🛠 技术栈

| 层 | 技术 |
|----|------|
| 框架 | Vue 3.5 + TypeScript 5.8 (strict) + Composition API |
| 构建 | Vite 6.4 |
| 状态 | `@vueuse/core` (useStorage/useDebounceFn) + 模块级 ref 单例 |
| Markdown | markdown-it + highlight.js → Web Worker |
| 数据库 | IndexedDB (idb) |
| 代理 | Node.js 20+ + Express 5 → 逐块 SSE 透传 |
| 测试 | Vitest 3 + happy-dom + fake-indexeddb |
| 部署 | Docker 多阶段构建 + PWA manifest |

## 🚀 快速开始

### 前置
- Node.js 20+
- pnpm

```bash
# 安装
pnpm install

# 配置 API Key（可选：也可在 UI ⚙️ 弹窗中填入）
cp server/.env.example server/.env
# 编辑 server/.env 填入 Key

# 终端 1：前端 (localhost:5173)
pnpm dev

# 终端 2：代理 (localhost:8080)
cd server && npx tsx index.ts
```

### Docker

```bash
export AI_API_KEY=sk-your-key
docker compose up -d
# → http://localhost:8080
```

### 生产构建

```bash
pnpm build          # vue-tsc + vite build
pnpm test           # 39 单测
pnpm typecheck      # vue-tsc --noEmit
```

## 📁 项目结构

```
├── src/
│   ├── api/chat.ts              # SSE fetch 封装
│   ├── components/
│   │   ├── chat/ChatView.vue    # 对话主视图
│   │   ├── common/              # MarkdownRenderer, StreamingText
│   │   ├── settings/            # ModelSelector, PromptTemplates, ModelConfigDialog
│   │   └── sidebar/             # Sidebar, SearchBar
│   ├── composables/             # useChat, useConversations, useMarkdown, useTheme
│   ├── db/                      # IndexedDB 初始化 + CRUD
│   ├── types/                   # TS 类型 + ModelConfig 预设
│   ├── utils/                   # SSE 解析器, Token 估算器
│   └── workers/                 # markdown.worker.ts
├── server/                      # Express 5 代理
│   ├── proxy.ts                 # 逐块 SSE 透传 (req.body 自定义 apiUrl/apiKey)
│   └── index.ts                 # 入口 + SPA fallback
├── document/                    # 阶段任务卡 + 自测报告 + 队列
├── summary/                     # 模块知识库
├── Dockerfile                   # 多阶段构建
├── docker-compose.yml
└── vite.config.ts               # Vite + PWA + 代理
```

## 🔑 模型配置

点击 ⚙️ → 模型下拉 →「管理模型…」→ 选预设填 Key。预设含：

| 预设 | Model ID | 上下文 |
|------|----------|--------|
| DeepSeek V4 Pro | `deepseek-v4-pro` | 1M |
| DeepSeek V4 Flash | `deepseek-v4-flash` | 1M |
| Kimi K3 | `kimi-k3` | 1M |
| GLM-5.2 | `glm-5.2` | 1M |
| Qwen | `qwen-plus` | 128K |

API Key 存在 localStorage，每次请求经代理转发。代理优先用户 Key，否则回退 `server/.env`。

## 📋 开发阶段

| 阶段 | 内容 | 分支 | 状态 |
|------|------|------|------|
| 1 | 脚手架+布局+IndexedDB | feature/stage-1 | ✅ |
| 2 | SSE 流式对话核心 | feature/stage-2 | ✅ |
| 3 | Markdown 渲染+上下文管理 | feature/stage-3 | ✅ |
| 4 | 对话管理+搜索+多模型 | feature/stage-4 | ✅ |
| 5 | 测试+部署+PWA | feature/stage-5 | 🔨 |

## 📄 License

MIT

---
*最后更新：2026-08-12*
