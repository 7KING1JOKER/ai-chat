# AI Chat 应用项目实现方案

> **目标：** 替代简历中的 Simple UI 组件库，作为第二简历项目
> **适用岗位：** 前端开发工程师（校招）
> **项目周期：** 4-6 周（课余时间）
> **技术难度：** ★★★☆☆
> **面试话题性：** ★★★★★

---

## 目录

1. [项目定位与架构](#1-项目定位与架构)
2. [技术栈选型](#2-技术栈选型)
3. [文件结构设计](#3-文件结构设计)
4. [分周实施计划](#4-分周实施计划)
5. [核心模块详细实现](#5-核心模块详细实现)
6. [简历文案](#6-简历文案)
7. [面试追问准备](#7-面试追问准备)

---

## 1. 项目定位与架构

### 1.1 一句话描述

> 一个纯前端 AI 对话平台，支持流式打字机输出、多轮对话上下文管理、Markdown 渲染、对话持久化与全文搜索。

### 1.2 核心差异化

| 市面常见 AI Chat | 本项目的差异 |
|------------------|-------------|
| 调一个 API，展示文本 | **SSE 流式逐字输出 + 中断/重连机制** |
| 单次问答 | **多轮对话上下文窗口管理（滑动窗口 + Token 估算）** |
| 刷新即丢失 | **IndexedDB 本地持久化 + 全文搜索历史对话** |
| 不支持自定义 | **System Prompt 模板市场 + 多模型切换** |
| 只见结论，不见思考 | **deepseek-reasoner 思考过程流式可视化（可折叠）** |
| 无工程考虑 | **Web Worker 解析 Markdown + 虚拟滚动长对话列表** |

### 1.3 架构图

```
┌─────────────────────────────────────────────────────────┐
│                    AI Chat 前端应用                       │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  ┌──────────┐  ┌──────────────┐  ┌──────────────────┐  │
│  │ Vue Router│  │   Pinia      │  │  Vue 3 +         │  │
│  │ 路由管理  │  │   状态管理    │  │  Composition API │  │
│  └──────────┘  └──────────────┘  └──────────────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │                  核心模块层                        │  │
│  ├────────────┬────────────┬────────────┬───────────┤  │
│  │ SSE 流式   │ 对话管理   │ Markdown   │ IndexedDB │  │
│  │ 客户端     │ (上下文窗口)│ 渲染引擎   │ 持久化层  │  │
│  └────────────┴────────────┴────────────┴───────────┤  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │                  组件层                            │  │
│  ├────────────┬────────────┬────────────┬───────────┤  │
│  │ ChatView   │ Sidebar    │ Message    │ Prompt    │  │
│  │ 对话视图    │ 会话列表    │ 消息气泡    │ 模板配置   │  │
│  └────────────┴────────────┴────────────┴───────────┘  │
│                                                         │
│  ┌──────────────────────────────────────────────────┐  │
│  │                  基础设施                          │  │
│  ├──────────────────────┬───────────────────────────┤  │
│  │ Web Worker           │ 虚拟滚动                  │  │
│  │ (Markdown 解析卸载)   │ (长对话性能优化)           │  │
│  └──────────────────────┴───────────────────────────┘  │
│                                                         │
├─────────────────────────────────────────────────────────┤
│                    外部依赖                               │
│  ┌──────────────────┐  ┌────────────────────────────┐  │
│  │ DeepSeek / 通义   │  │ 后端代理 (Node.js + Express)│  │
│  │ API (直接调用或   │  │ /api/chat → 转发 AI API    │  │
│  │ 代理转发)        │  │ 隐藏 API Key               │  │
│  └──────────────────┘  └────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

---

## 2. 技术栈选型

| 类别 | 技术 | 版本 | 理由 |
|------|------|------|------|
| 框架 | Vue 3 | 3.5+ | Composition API + `<script setup>` |
| 语言 | TypeScript | 5.8+ | 严格类型检查 |
| 构建 | Vite | 7.x | 快速 HMR |
| 路由 | Vue Router | 4.5+ | SPA 路由 |
| 状态 | Pinia | 3.x | 轻量状态管理 |
| UI 框架 | 原生 CSS + CSS Variables | — | 不依赖 UI 库，展示 CSS 功底 |
| HTTP | **fetch API（原生）** | — | SSE 需要 ReadableStream，Axios 对此支持不佳 |
| Markdown | **markdown-it** + **highlight.js** | — | 轻量、可扩展 |
| 数据库 | **IndexedDB (idb 库)** | — | idb 提供 Promise 封装，比原生 API 友好 |
| 虚拟滚动 | **vue-virtual-scroller** | — | 成熟方案省时间；面试需讲清 RecycleScroller 窗口复用原理 |
| 工具库 | **@vueuse/core** | — | useDebounceFn、useStorage 等 |
| 后端 | **Node.js + Express 5** | Node 20+ | 代理转发 AI API 隐藏 Key；Node 18+ 原生 fetch + ReadableStream，前后端流式概念统一 |

### 为什么不引入 Axios？

SSE 流式响应需要通过 `ReadableStream` 逐块读取，而 Axios 的响应拦截器会将整个 body 一次性加载。本项目核心功能依赖原生 `fetch` + `response.body.getReader()`，因此统一使用 fetch 封装。

> **生产环境可选 `@microsoft/fetch-event-source`**：它基于 fetch 封装了 POST + 自定义 Header + 自动重连 + `Last-Event-ID` 续传，是社区 SSE 事实标准。但本项目**刻意手写 SSE reader**——目的是在面试中讲清 `ReadableStream` / `TextDecoder` / `[DONE]` 协议的底层原理，而非"调了个库"。手写版跑通后可作为 fallback，生产再切库。

### DeepSeek API 能力矩阵（联网核对官方文档 2026.08）

本项目对接 DeepSeek 官方 API（OpenAI 兼容协议，`base_url: https://api.deepseek.com`），需用到的能力：

| 能力 | 字段/参数 | 说明 | 本项目是否用 |
|------|-----------|------|:---:|
| 对话模型 | `model: deepseek-chat` | DeepSeek-V3，通用对话，支持 temperature 等采样参数 | ✅ |
| 推理模型 | `model: deepseek-reasoner` | DeepSeek-R1，**额外返回 `reasoning_content` 思考过程**，先于 `content` 流式输出 | ✅ |
| 思考过程流式 | `delta.reasoning_content` | reasoner 专属，逐块推送推理链；UI 可折叠展示"思考中…" | ✅ |
| 流式输出 | `stream: true` | 返回 SSE `data:` 行，末尾 `data: [DONE]` | ✅ |
| 用量回传 | `stream_options: { include_usage: true }` | 流式最后一帧带 `usage`（prompt/completion_tokens），用于校准前端估算 | ✅ |
| 函数调用 | `tools` + `tool_calls` | 模型输出 `tool_calls[].function.arguments`（字符串 JSON，需 `JSON.parse` 容错） | 选做 |
| JSON 输出 | `response_format: { type: 'json_object' }` | 强制模型返回合法 JSON | 选做 |
| 上下文缓存 | 服务端自动（Context Caching） | 重复前缀命中磁盘缓存，**降价 + 降延迟**，无需前端改动，滑动窗口天然受益 | ✅（被动） |

> **reasoner 两点限制（踩坑预警）**：① `temperature` / `top_p` / `presence_penalty` / `frequency_penalty` / `logprobs` 对 reasoner **不生效**，传了也会被忽略，前端模型切换时需禁用这些控件；② `reasoning_content` 与 `content` 不可拼接显示——前者是思考、后者是结论，必须分两个区域渲染。

---

## 3. 文件结构设计

```
ai-chat/
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vitest.config.ts
├── .eslintrc.cjs
├── .prettierrc
├── public/
│   └── favicon.svg
└── src/
    ├── main.ts                          # 入口
    ├── App.vue                          # 根组件
    ├── vite-env.d.ts
    │
    ├── api/
    │   ├── chat.ts                      # AI 聊天 API（SSE + fetch）
    │   ├── types.ts                     # API 请求/响应类型定义
    │   └── __tests__/
    │       └── chat.spec.ts
    │
    ├── composables/
    │   ├── useChat.ts                   # 核心：对话管理与 SSE 流式接收
    │   ├── useConversations.ts          # 会话 CRUD + IndexedDB 持久化
    │   ├── useMarkdown.ts              # Markdown 渲染（Web Worker 卸载）
    │   └── __tests__/
    │       ├── useChat.spec.ts
    │       └── useConversations.spec.ts
    │
    ├── db/
    │   ├── index.ts                     # IndexedDB 初始化 + 版本管理
    │   ├── conversation-store.ts        # 会话表操作
    │   └── message-store.ts            # 消息表操作
    │
    ├── workers/
    │   └── markdown.worker.ts           # Web Worker：Markdown 解析
    │
    ├── components/
    │   ├── chat/
    │   │   ├── ChatView.vue             # 对话主视图
    │   │   ├── MessageList.vue          # 消息列表（虚拟滚动）
    │   │   ├── MessageBubble.vue        # 单条消息气泡
    │   │   ├── MessageInput.vue         # 输入框（发送/停止）
    │   │   └── WelcomeBanner.vue        # 新对话欢迎页
    │   ├── sidebar/
    │   │   ├── Sidebar.vue              # 侧边栏容器
    │   │   ├── ConversationList.vue     # 会话列表
    │   │   └── SearchBar.vue            # 全文搜索
    │   ├── settings/
    │   │   ├── SettingsPanel.vue        # 设置面板
    │   │   ├── PromptTemplates.vue      # System Prompt 模板
    │   │   └── ModelSelector.vue        # 模型选择器
    │   └── common/
    │       ├── MarkdownRenderer.vue     # Markdown 渲染组件
    │       ├── CodeBlock.vue            # 代码块（高亮 + 复制）
    │       └── StreamingText.vue        # 打字机效果文本
    │
    ├── stores/
    │   ├── chat.ts                      # 当前对话状态
    │   └── settings.ts                  # 用户设置（模型、温度等）
    │
    ├── utils/
    │   ├── token-counter.ts             # Token 估算器
    │   ├── stream-reader.ts             # SSE 流解析工具
    │   ├── id-generator.ts              # nanoid 风格的 ID 生成
    │   └── constants.ts                 # 常量定义
    │
    ├── types/
    │   ├── message.ts                   # 消息类型
    │   ├── conversation.ts             # 会话类型
    │   └── settings.ts                 # 设置类型
    │
    └── assets/
        ├── main.css                     # 全局样式 + CSS Variables
        └── markdown.css                 # Markdown 渲染样式

├── server/                              # Node.js 代理（隐藏 API Key）
│   ├── package.json
│   ├── tsconfig.json
│   ├── index.ts                        # Express 入口（静态托管 + /api 路由）
│   ├── proxy.ts                        # /api/chat 流式转发（管道透传上游）
│   ├── config.ts                       # 环境变量读取（AI_API_KEY / AI_API_URL）
│   └── __tests__/
│       └── proxy.spec.ts
```

---

## 4. 分周实施计划

### 第 1 周：项目脚手架 + 基础布局 + IndexedDB

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| Vite 初始化项目 + ESLint + Prettier | 可运行空白项目 | 2h |
| CSS Variables 主题系统 + 全局样式 | 亮/暗主题切换 | 3h |
| 三栏布局骨架（侧边栏 + 对话区） | 静态页面框架 | 3h |
| IndexedDB 初始化 + 会话/消息表设计 | db 模块完成 | 4h |
| 会话 CRUD composable | useConversations | 3h |
| **周末可演示：** 可创建/删除/切换会话，数据刷新不丢失 | | |

### 第 2 周：SSE 流式对话核心

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| SSE stream reader 工具函数 | 通用 SSE 解析器 | 3h |
| Node.js 代理服务（Express `/api/chat` 流式转发） | 转发 AI API 并隐藏 Key | 2h |
| `useChat` composable（发送、接收、中断） | 核心对话逻辑 | 5h |
| 消息气泡组件（区分 user/assistant） | 基础对话 UI | 3h |
| 打字机逐字输出效果 | StreamingText 组件 | 2h |
| **周末可演示：** 发送消息 → AI 流式回复 → 逐字显示 | | |

### 第 3 周：Markdown 渲染 + 对话上下文管理

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| markdown-it + highlight.js 集成 | Markdown 渲染 | 3h |
| CodeBlock 组件（语法高亮 + 一键复制） | 代码块展示 | 2h |
| Web Worker Markdown 解析 | 不阻塞主线程 | 3h |
| Token 估算器（启发式 + usage 精确校准） | 上下文窗口计算 | 3h |
| 滑动窗口上下文管理 | 自动裁剪旧消息 | 2h |
| System Prompt 配置 | 自定义 AI 角色 | 2h |
| **周末可演示：** AI 回复支持代码高亮 + 长对话不卡顿 | | |

### 第 4 周：对话管理 + 全文搜索 + 多模型

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| 对话全文搜索（IndexedDB 索引 + 关键词） | 搜索历史对话 | 3h |
| 虚拟滚动消息列表（vue-virtual-scroller） | 长对话性能 | 2h |
| 模型切换（deepseek-chat / deepseek-reasoner / 通义千问） | 多模型支持 + 思考过程折叠展示 | 3h |
| Prompt 模板管理 | 预设角色模板 | 3h |
| 优化 UI 细节 + 交互动画 | 打磨体验 | 3h |
| **周末可演示：** 完整可用的 AI Chat 应用 | | |

### 第 5 周（选做）：测试 + 部署 + PWA

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| Vitest 单元测试（composables） | 测试覆盖率 70%+ | 4h |
| Docker + Nginx 部署 | 一键部署 | 2h |
| PWA 配置（Service Worker + manifest） | 可安装到桌面 | 2h |
| 编写 README + 演示 GIF | 项目文档 | 2h |

### 第 6 周：UI 优化与改善

| 步骤 | 产出 | 预计时间 |
|------|------|---------|
| 会话管理 UI（重命名/右键菜单/时间戳） | 侧边栏交互增强 | 3h |
| 移动端适配（汉堡菜单+抽屉） | 移动端可用 | 2h |
| 消息操作（复制/loading/typing dots） | 消息交互增强 | 2h |
| 微交互 & 动画 | 体验流畅 | 2h |
| 视觉打磨（字体/头像/空态） | 视觉统一 | 3h |
| 无障碍 & 快捷键 | 可访问性达标 | 2h |
| **周末可演示：** UI 品质达到可上线标准 | | |

---

## 5. 核心模块详细实现

### 5.1 IndexedDB 持久化层

#### `src/db/index.ts` — 数据库初始化

```ts
import { openDB, type IDBPDatabase } from 'idb'

export interface ChatDB {
  conversations: {
    key: string
    value: {
      id: string
      title: string
      model: string
      systemPrompt: string
      createdAt: number
      updatedAt: number
      messageCount: number
    }
    indexes: {
      'by-updated': number
      'by-title': string
    }
  }
  messages: {
    key: string
    value: {
      id: string
      conversationId: string
      role: 'user' | 'assistant' | 'system'
      content: string
      tokenCount: number
      createdAt: number
    }
    indexes: {
      'by-conversation': string
      'by-content': string
    }
  }
}

let dbInstance: IDBPDatabase<ChatDB> | null = null

export async function getDB(): Promise<IDBPDatabase<ChatDB>> {
  if (dbInstance) return dbInstance

  dbInstance = await openDB<ChatDB>('ai-chat-db', 1, {
    upgrade(db) {
      // 会话表
      const conversationStore = db.createObjectStore('conversations', {
        keyPath: 'id',
      })
      conversationStore.createIndex('by-updated', 'updatedAt')
      conversationStore.createIndex('by-title', 'title')

      // 消息表
      const messageStore = db.createObjectStore('messages', {
        keyPath: 'id',
      })
      messageStore.createIndex('by-conversation', 'conversationId')
      messageStore.createIndex('by-content', 'content')
    },
  })

  return dbInstance
}
```

#### `src/db/conversation-store.ts` — 会话 CRUD

```ts
import { getDB } from './index'

export interface Conversation {
  id: string
  title: string
  model: string
  systemPrompt: string
  createdAt: number
  updatedAt: number
  messageCount: number
}

export async function getAllConversations(): Promise<Conversation[]> {
  const db = await getDB()
  return db.getAllFromIndex('conversations', 'by-updated')
}

export async function createConversation(data: Omit<Conversation, 'createdAt' | 'updatedAt' | 'messageCount'>): Promise<Conversation> {
  const db = await getDB()
  const conversation: Conversation = {
    ...data,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messageCount: 0,
  }
  await db.put('conversations', conversation)
  return conversation
}

export async function updateConversation(id: string, data: Partial<Conversation>): Promise<void> {
  const db = await getDB()
  const existing = await db.get('conversations', id)
  if (!existing) throw new Error(`会话 ${id} 不存在`)
  await db.put('conversations', { ...existing, ...data, updatedAt: Date.now() })
}

export async function deleteConversation(id: string): Promise<void> {
  const db = await getDB()
  // 级联删除：删除会话时同时删除其所有消息
  const messages = await db.getAllFromIndex('messages', 'by-conversation', id)
  const tx = db.transaction(['conversations', 'messages'], 'readwrite')
  await Promise.all([
    tx.objectStore('conversations').delete(id),
    ...messages.map(m => tx.objectStore('messages').delete(m.id)),
  ])
  await tx.done
}

export async function searchConversations(keyword: string): Promise<Conversation[]> {
  const db = await getDB()
  // 先搜索消息内容匹配的会话 ID
  const allMessages = await db.getAll('messages')
  const matchedConversationIds = new Set(
    allMessages
      .filter(m => m.content.toLowerCase().includes(keyword.toLowerCase()))
      .map(m => m.conversationId)
  )
  // 也搜索标题匹配的会话
  const allConversations = await db.getAll('conversations')
  return allConversations.filter(
    c => c.title.includes(keyword) || matchedConversationIds.has(c.id)
  )
}
```

#### `src/db/message-store.ts` — 消息 CRUD

```ts
import { getDB } from './index'

export interface Message {
  id: string
  conversationId: string
  role: 'user' | 'assistant' | 'system'
  content: string
  reasoning?: string                 // deepseek-reasoner 的思考过程（仅 assistant）
  tokenCount: number
  // 用 API usage 字段校准后的精确值（流式最后一帧回传），无则回退估算
  accurateTokens?: { prompt: number; completion: number }
  createdAt: number
}

export async function getMessagesByConversation(conversationId: string): Promise<Message[]> {
  const db = await getDB()
  const messages = await db.getAllFromIndex('messages', 'by-conversation', conversationId)
  return messages.sort((a, b) => a.createdAt - b.createdAt)
}

export async function addMessage(data: Omit<Message, 'id' | 'createdAt' | 'tokenCount'>): Promise<Message> {
  const db = await getDB()
  const message: Message = {
    ...data,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    tokenCount: estimateTokenCount(data.content),
  }
  await db.put('messages', message)

  // 更新会话的消息计数和更新时间
  const conversation = await db.get('conversations', data.conversationId)
  if (conversation) {
    // 用第一条用户消息作为会话标题
    const shouldUpdateTitle = conversation.messageCount === 0 && data.role === 'user'
    await db.put('conversations', {
      ...conversation,
      messageCount: conversation.messageCount + 1,
      updatedAt: Date.now(),
      ...(shouldUpdateTitle ? { title: data.content.slice(0, 50) } : {}),
    })
  }

  return message
}

export async function updateMessageContent(
  id: string,
  content: string,
  extra?: { reasoning?: string; accurateTokens?: { prompt: number; completion: number } }
): Promise<void> {
  const db = await getDB()
  const existing = await db.get('messages', id)
  if (!existing) return
  await db.put('messages', {
    ...existing,
    content,
    reasoning: extra?.reasoning ?? existing.reasoning,
    accurateTokens: extra?.accurateTokens ?? existing.accurateTokens,
    tokenCount: extra?.accurateTokens?.completion || estimateTokenCount(content),
  })
}

// Token 估算（简化版，中文约 1.5 字符/token，英文约 4 字符/token）
function estimateTokenCount(text: string): number {
  let tokens = 0
  for (const char of text) {
    // 中文字符按 ~1.5 个 token 计
    if (/[一-鿿]/.test(char)) {
      tokens += 1.5
    } else {
      // 英文/数字按 ~0.25 个 token 计（约 4 字符=1 token）
      tokens += 0.25
    }
  }
  return Math.ceil(tokens)
}
```

---

### 5.2 SSE 流式客户端

#### `src/utils/stream-reader.ts` — SSE 解析器

SSE 协议格式（DeepSeek reasoner 模型，思考过程先于正文）：
```
data: {"choices":[{"delta":{"reasoning_content":"先把问题拆解..."}}]}

data: {"choices":[{"delta":{"reasoning_content":"所以答案是"}}]}

data: {"choices":[{"delta":{"content":"42"}}]}

data: {"choices":[{"delta":{"content":"。"}}],"usage":{"prompt_tokens":120,"completion_tokens":8}}

data: [DONE]
```

```ts
/**
 * SSE 流式响应的块类型
 * - 'reasoning': deepseek-reasoner 的思考过程增量（先于正文）
 * - 'delta':     AI 回复正文的增量内容
 * - 'usage':     流式最后一帧的精确 token 用量（需 stream_options.include_usage）
 * - 'done':      流结束信号
 * - 'error':     解析或请求错误
 */
export interface SSEReasoning {
  type: 'reasoning'
  content: string
}

export interface SSEDelta {
  type: 'delta'
  content: string
}

export interface SSEUsage {
  type: 'usage'
  promptTokens: number
  completionTokens: number
}

export interface SSEDone {
  type: 'done'
}

export interface SSEError {
  type: 'error'
  message: string
}

export type SSEChunk = SSEReasoning | SSEDelta | SSEUsage | SSEDone | SSEError

/**
 * 从 fetch ReadableStream 创建 SSE 异步迭代器
 * 
 * 使用方式：
 * for await (const chunk of createSSEIterator(response)) {
 *   if (chunk.type === 'reasoning') appendReasoning(chunk.content)
 *   if (chunk.type === 'delta')     appendToUI(chunk.content)
 *   if (chunk.type === 'usage')     saveAccurateTokens(chunk)
 *   if (chunk.type === 'done')      markComplete()
 * }
 */
export async function* createSSEIterator(
  response: Response,
  signal?: AbortSignal
): AsyncGenerator<SSEChunk> {
  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    yield { type: 'error', message: `HTTP ${response.status}: ${errorBody || response.statusText}` }
    return
  }

  const reader = response.body?.getReader()
  if (!reader) {
    yield { type: 'error', message: 'ReadableStream 不支持' }
    return
  }

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      // 支持 AbortController 中断
      if (signal?.aborted) {
        reader.cancel()
        yield { type: 'done' }
        return
      }

      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      // SSE 事件以双换行分隔；单换行可能是同一事件内多行，统一按行切再还原尾部
      const lines = buffer.split('\n')
      // 最后一行可能不完整，保留到下次循环
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        // 忽略空行、注释行（以 : 开头的心跳）、event:/id: 等非 data 行
        if (!trimmed || !trimmed.startsWith('data:')) continue

        const data = trimmed.slice(5).trim()
        if (data === '[DONE]') {
          yield { type: 'done' }
          return
        }

        try {
          const parsed = JSON.parse(data)
          const choice = parsed.choices?.[0]
          const delta = choice?.delta

          // 1. 思考过程（reasoner 专属，先于正文）
          const reasoning = delta?.reasoning_content
          if (reasoning) yield { type: 'reasoning', content: reasoning }

          // 2. 正文增量（兼容 OpenAI / DeepSeek / 通义千问 的响应格式）
          const content =
            delta?.content ||
            choice?.message?.content ||
            parsed.output?.text ||
            ''
          if (content) yield { type: 'delta', content }

          // 3. 精确用量（最后一帧，需 stream_options.include_usage）
          if (parsed.usage) {
            yield {
              type: 'usage',
              promptTokens: parsed.usage.prompt_tokens ?? 0,
              completionTokens: parsed.usage.completion_tokens ?? 0,
            }
          }
        } catch {
          // 忽略解析失败的行（可能是注释或其他非 JSON 数据）
          continue
        }
      }
    }
  } catch (err: any) {
    if (err.name === 'AbortError') {
      yield { type: 'done' }
    } else {
      yield { type: 'error', message: err.message || '流读取失败' }
    }
  } finally {
    reader.releaseLock()
  }
}
```

#### `src/api/chat.ts` — 发送消息

```ts
import { createSSEIterator, type SSEChunk } from '@/utils/stream-reader'

export interface ChatRequest {
  conversationId: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  model: string                     // 'deepseek-chat' | 'deepseek-reasoner' | ...
  temperature?: number              // 注意：对 deepseek-reasoner 不生效
  maxTokens?: number
  enableReasoning?: boolean         // 是否展示思考过程（仅 reasoner 有效）
}

/**
 * 发送聊天消息，返回 SSE 异步迭代器
 * 调用方使用 for await...of 消费流式响应
 * 
 * @param signal - AbortController signal，用于中断请求
 */
export async function* streamChat(
  request: ChatRequest,
  signal?: AbortSignal
): AsyncGenerator<SSEChunk> {
  // 通过你的 Node.js 代理发送，避免 API Key 暴露在前端
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      // 显式声明接收 SSE，部分网关缺失该头会 406 或静默降级为非流式
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      ...request,
      stream: true,
      // 让流式最后一帧回传精确 token 用量，用于校准前端估算
      stream_options: { include_usage: true },
    }),
    signal,
  })

  yield* createSSEIterator(response, signal)
}
```

#### Node.js 代理接口（`server/index.ts`，约 45 行）

```ts
// server/index.ts — Node.js 代理：隐藏 API Key + 流式转发
import express from 'express'

const app = express()
app.use(express.json({ limit: '2mb' }))

const AI_API_URL = process.env.AI_API_URL ?? 'https://api.deepseek.com/v1/chat/completions'
const AI_API_KEY = process.env.AI_API_KEY ?? ''   // 只存在于服务器环境变量

app.post('/api/chat', async (req, res) => {
  // 客户端中断（点停止/关页面）→ 立即掐断上游请求，停止生成、避免继续计费
  const controller = new AbortController()
  req.on('close', () => { if (!res.writableEnded) controller.abort() })

  try {
    const upstream = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify(req.body),   // 前端已拼好 messages / model / stream
      signal: controller.signal,
    })

    if (!upstream.ok || !upstream.body) {
      res.status(upstream.status).send(await upstream.text())
      return
    }

    // 逐块管道：上游 chunk 原样透传，绝不整包缓冲（这是流式的关键）
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const reader = upstream.body.getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))     // Uint8Array → Buffer 写出
    }
  } catch (err: any) {
    if (err.name !== 'AbortError') {
      res.write(`data: ${JSON.stringify({ error: err.message })}\n\n`)
    }
  } finally {
    res.end()
  }
})

const PORT = Number(process.env.PORT ?? 8080)
app.listen(PORT, () => console.log(`ai-chat proxy listening on :${PORT}`))
```

> **为什么 Node 写代理更顺**：Node 18+ 原生支持 `fetch` + `ReadableStream`（无需 axios/undici），与前端 SSE 读取用的正是同一套 API——前后端对流式数据的理解完全一致，面试时"两端都是 ReadableStream 管道"这个点很好讲。
>
> **注意：** 如果不方便自建后端，也可以直接在前端调 DeepSeek API（但 API Key 会暴露），或部署为 Vercel / Cloudflare Functions 无服务器代理（见 5.6 部署方案选择）。

---

### 5.3 useChat Composable

#### `src/composables/useChat.ts` — 核心对话逻辑

```ts
import { ref, computed, shallowRef } from 'vue'
import { streamChat, type ChatRequest } from '@/api/chat'
import { addMessage, updateMessageContent } from '@/db/message-store'
import { updateConversation } from '@/db/conversation-store'
import { estimateTokenCount } from '@/utils/token-counter'
import type { Message } from '@/types/message'

/** 单次对话的最大上下文 Token 数 */
const MAX_CONTEXT_TOKENS = 8000

export function useChat() {
  // ========== 状态 ==========
  const conversationId = ref<string>('')
  const messages = shallowRef<Message[]>([])
  const isLoading = ref(false)
  const abortController = shallowRef<AbortController | null>(null)
  // 当前模型（由 ModelSelector 写入），默认通用对话模型
  const currentModel = ref<string>('deepseek-chat')
  // reasoner 模型才展示思考过程；且其 temperature 等采样参数不生效
  const isReasoningModel = computed(() => currentModel.value === 'deepseek-reasoner')

  // ========== 只读计算 ==========
  const contextTokens = computed(() =>
    messages.value.reduce((sum, m) => sum + m.tokenCount, 0)
  )

  const isContextFull = computed(() =>
    contextTokens.value > MAX_CONTEXT_TOKENS
  )

  // ========== 上下文窗口管理 ==========
  /**
   * 滑动窗口裁剪：当累计 Token 超过限制时，移除最早的消息对（user+assistant）
   * 始终保留 system prompt 消息
   */
  function trimContext(messages: Message[]): Message[] {
    let tokens = messages.reduce((s, m) => s + m.tokenCount, 0)

    // 找到第一条非 system 消息的索引
    let trimStart = messages.findIndex(m => m.role !== 'system')
    if (trimStart === -1) trimStart = 0

    while (tokens > MAX_CONTEXT_TOKENS && trimStart < messages.length - 1) {
      const removed = messages[trimStart]
      tokens -= removed.tokenCount
      trimStart++
    }

    return messages.slice(Math.max(0, trimStart - 1))
  }

  // ========== 发送消息 ==========
  async function sendMessage(content: string, systemPrompt?: string): Promise<void> {
    if (!content.trim() || isLoading.value) return

    // 1. 添加用户消息
    const userMsg: Message = {
      id: crypto.randomUUID(),
      conversationId: conversationId.value,
      role: 'user',
      content: content.trim(),
      tokenCount: estimateTokenCount(content),
      createdAt: Date.now(),
    }
    await addMessage(userMsg)
    messages.value = [...messages.value, userMsg]

    // 2. 创建 AI 回复占位消息
    const assistantMsgId = crypto.randomUUID()
    const assistantMsg: Message = {
      id: assistantMsgId,
      conversationId: conversationId.value,
      role: 'assistant',
      content: '',
      tokenCount: 0,
      createdAt: Date.now(),
    }
    messages.value = [...messages.value, assistantMsg]

    // 3. 构建上下文消息列表
    const contextMessages = [
      ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
      ...trimContext(messages.value.slice(0, -1)).map(m => ({
        role: m.role as 'user' | 'assistant',
        content: m.content,
      })),
    ]

    // 4. 创建 AbortController 用于中断
    abortController.value = new AbortController()
    isLoading.value = true

    try {
      // 5. 流式接收 AI 回复
      let fullContent = ''
      let fullReasoning = ''            // deepseek-reasoner 的思考过程
      let accurateTokens: { prompt: number; completion: number } | undefined

      // 就地更新占位消息的某个字段，避免整列表重渲染
      const patchAssistant = (patch: Partial<Message>) => {
        const idx = messages.value.findIndex(m => m.id === assistantMsgId)
        if (idx !== -1) messages.value[idx] = { ...messages.value[idx], ...patch }
      }

      for await (const chunk of streamChat(
        {
          conversationId: conversationId.value,
          messages: contextMessages,
          model: currentModel.value,
          // reasoner 不支持 temperature，这里只在通用模型下传
          ...(isReasoningModel.value ? {} : { temperature: 0.7 }),
          enableReasoning: isReasoningModel.value,
        },
        abortController.value.signal
      )) {
        // 思考过程（先于正文到达，UI 折叠展示"思考中…"）
        if (chunk.type === 'reasoning') {
          fullReasoning += chunk.content
          patchAssistant({ reasoning: fullReasoning })
        }

        // 正文增量
        if (chunk.type === 'delta') {
          fullContent += chunk.content
          patchAssistant({ content: fullContent })
        }

        // 精确用量（最后一帧，stream_options.include_usage 触发）
        if (chunk.type === 'usage') {
          accurateTokens = { prompt: chunk.promptTokens, completion: chunk.completionTokens }
        }

        if (chunk.type === 'error') {
          patchAssistant({ content: `❌ 错误：${chunk.message}` })
          break
        }

        if (chunk.type === 'done') break
      }

      // 把校准后的精确 token 用量挂到消息上（供持久化与统计使用）
      if (accurateTokens) patchAssistant({ accurateTokens })
    } catch (err: any) {
      if (err.name !== 'AbortError') {
        const idx = messages.value.findIndex(m => m.id === assistantMsgId)
        if (idx !== -1) {
          messages.value[idx] = {
            ...messages.value[idx],
            content: `❌ 请求失败：${err.message}`,
          }
        }
      }
    } finally {
      isLoading.value = false
      abortController.value = null

      // 6. 完整回复（含思考过程、精确 token）写入 IndexedDB
      const finalMsg = messages.value.find(m => m.id === assistantMsgId)
      if (finalMsg) {
        await updateMessageContent(assistantMsgId, finalMsg.content, {
          reasoning: finalMsg.reasoning,
          accurateTokens: finalMsg.accurateTokens,
        })
        await updateConversation(conversationId.value, {
          updatedAt: Date.now(),
          messageCount: messages.value.length,
        })
      }
    }
  }

  // ========== 停止生成 ==========
  function stopGenerating(): void {
    abortController.value?.abort()
  }

  // ========== 重新生成 ==========
  async function regenerate(): Promise<void> {
    // 移除最后一条 AI 回复，然后用相同上下文重新发送
    const lastUserMsg = [...messages.value].reverse().find(m => m.role === 'user')
    if (!lastUserMsg) return

    // 移除最后一条 AI 消息
    messages.value = messages.value.filter(m => m.role !== 'assistant' ||
      messages.value.indexOf(m) !== messages.value.length - 1)

    // 重新发送
    await sendMessage(lastUserMsg.content)
  }

  return {
    conversationId,
    messages,
    isLoading,
    contextTokens,
    isContextFull,
    currentModel,
    isReasoningModel,
    sendMessage,
    stopGenerating,
    regenerate,
  }
}
```

---

### 5.4 Web Worker Markdown 渲染

#### `src/workers/markdown.worker.ts`

```ts
import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

const md = new MarkdownIt({
  html: false,
  breaks: true,
  linkify: true,
  highlight(str: string, lang: string): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre><code class="hljs language-${lang}">${hljs.highlight(str, { language: lang }).value}</code></pre>`
      } catch {}
    }
    return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`
  },
})

self.onmessage = (event: MessageEvent<{ id: string; raw: string }>) => {
  const { id, raw } = event.data
  const html = md.render(raw)
  self.postMessage({ id, html })
}

// 告知 ts 这是一个 Worker
export {}
```

#### `src/composables/useMarkdown.ts` — Worker 管理

```ts
import { ref, onUnmounted } from 'vue'

interface RenderTask {
  id: string
  resolve: (html: string) => void
}

export function useMarkdown() {
  let worker: Worker | null = null
  const pending = new Map<string, (html: string) => void>()

  function getWorker(): Worker {
    if (!worker) {
      worker = new Worker(
        new URL('@/workers/markdown.worker.ts', import.meta.url),
        { type: 'module' }
      )
      worker.onmessage = (e) => {
        const { id, html } = e.data
        const resolve = pending.get(id)
        if (resolve) {
          pending.delete(id)
          resolve(html)
        }
      }
    }
    return worker
  }

  function render(raw: string): Promise<string> {
    return new Promise((resolve) => {
      const id = crypto.randomUUID()
      pending.set(id, resolve)
      getWorker().postMessage({ id, raw })
    })
  }

  onUnmounted(() => {
    worker?.terminate()
    worker = null
  })

  return { render }
}
```

---

### 5.5 核心组件

#### `src/components/chat/MessageInput.vue` — 输入框

```vue
<template>
  <div class="message-input">
    <div class="input-wrapper">
      <textarea
        ref="textareaRef"
        v-model="inputText"
        class="input-textarea"
        :placeholder="isLoading ? 'AI 正在回复...' : '输入消息，Enter 发送，Shift+Enter 换行'"
        :disabled="isLoading"
        rows="1"
        @keydown="handleKeydown"
        @input="autoResize"
      />
      <div class="input-actions">
        <span class="token-hint" :class="{ warn: tokenCount > 4000 }">
          {{ tokenCount }} tokens
        </span>
        <button
          v-if="isLoading"
          class="btn-stop"
          @click="$emit('stop')"
        >
          <span class="stop-icon" /> 停止
        </button>
        <button
          v-else
          class="btn-send"
          :disabled="!inputText.trim()"
          @click="send"
        >
          发送
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, nextTick } from 'vue'
import { estimateTokenCount } from '@/utils/token-counter'

const props = defineProps<{
  isLoading: boolean
}>()

const emit = defineEmits<{
  send: [content: string]
  stop: []
}>()

const inputText = ref('')
const textareaRef = ref<HTMLTextAreaElement>()

const tokenCount = computed(() => estimateTokenCount(inputText.value))

function autoResize(): void {
  const el = textareaRef.value
  if (!el) return
  el.style.height = 'auto'
  el.style.height = Math.min(el.scrollHeight, 200) + 'px'
}

function handleKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

function send(): void {
  const text = inputText.value.trim()
  if (!text || props.isLoading) return
  emit('send', text)
  inputText.value = ''
  nextTick(autoResize)
}
</script>
```

#### `src/components/chat/MessageBubble.vue` — 消息气泡

```vue
<template>
  <div class="message-bubble" :class="[role, { streaming: isStreaming }]">
    <div class="bubble-avatar">
      <div v-if="role === 'user'" class="avatar-user">👤</div>
      <div v-else class="avatar-ai">🤖</div>
    </div>
    <div class="bubble-content">
      <div class="bubble-header">
        <span class="bubble-role">{{ role === 'user' ? '你' : 'AI 助手' }}</span>
        <span class="bubble-time">{{ formatTime(createdAt) }}</span>
        <span class="bubble-tokens">{{ tokenCount }} tokens</span>
      </div>

      <!-- 思考过程（deepseek-reasoner 专属，可折叠） -->
      <div v-if="reasoning" class="reasoning-panel">
        <button class="reasoning-toggle" @click="reasoningOpen = !reasoningOpen">
          <span class="toggle-icon">{{ reasoningOpen ? '▾' : '▸' }}</span>
          {{ isStreaming && !content ? '思考中…' : '思考过程' }}
        </button>
        <div v-show="reasoningOpen" class="reasoning-body">{{ reasoning }}</div>
      </div>

      <div class="bubble-body">
        <MarkdownRenderer
          v-if="role === 'assistant'"
          :content="content"
          :is-streaming="isStreaming"
        />
        <p v-else class="user-text">{{ content }}</p>
      </div>
      <div v-if="role === 'assistant' && !isStreaming && content" class="bubble-actions">
        <button @click="$emit('copy')" title="复制">
          <span>📋</span>
        </button>
        <button @click="$emit('regenerate')" title="重新生成">
          <span>🔄</span>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import MarkdownRenderer from '@/components/common/MarkdownRenderer.vue'

defineProps<{
  role: 'user' | 'assistant'
  content: string
  reasoning?: string                 // reasoner 的思考过程
  createdAt: number
  tokenCount: number
  isStreaming?: boolean
}>()

defineEmits<{
  copy: []
  regenerate: []
}>()

// 思考过程默认展开（流式时方便观察），正文开始后可手动收起
const reasoningOpen = ref(true)

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>
```

#### `src/components/common/MarkdownRenderer.vue` — Markdown 渲染

```vue
<template>
  <div
    class="markdown-body"
    :class="{ streaming: isStreaming }"
    v-html="renderedHtml"
  />
</template>

<script setup lang="ts">
import { ref, watch, onUnmounted } from 'vue'
import { useMarkdown } from '@/composables/useMarkdown'

const props = withDefaults(defineProps<{
  content: string
  isStreaming?: boolean
}>(), {
  isStreaming: false,
})

const { render } = useMarkdown()
const renderedHtml = ref('')

// ========== 流式渲染调度：rAF 节流 + 尾段增量解析 ==========
// 为什么不能直接 watch → render？
//   最朴素的写法是"每个 delta 到达就把全文丢给 markdown 解析再整段 v-html"。
//   长回答后期（2000+ 字）每来一个字就是一次 O(n) 解析 + O(n) DOM 替换，直接卡成 PPT。
// 两刀优化（按性价比排序）：
//   第一刀 rAF 节流：一帧内最多渲染一次，把"每 token 一渲"压到 60fps 上限
//   第二刀 增量解析：按双换行切块，倒数第二块及之前的段落视为"封口"（已闭合的
//    代码块/列表/段落不会再变），缓存其 HTML；只重解析正在生成的尾段。
//    单次成本从 O(全文) 降到 O(尾段)，且已有 DOM 不再被替换（无闪烁）。
// 局限：跨切分边界的 Markdown 结构（如被换行打断的引用块）可能短暂渲染不准，
//       但流式期间"尾段稍不准"远好过"全文重排"，结束后会全量渲染一次修正。

let rafId: number | null = null
let pendingContent = ''
let sealedHtml = ''        // 封口段落的缓存 HTML
let sealedLength = 0       // 封口段落的原始字符长度

watch(
  () => props.content,
  (newContent) => {
    if (!props.isStreaming) {
      // 非流式（流结束的最终态）：重置缓存并全量渲染，修正流式期间的边界误差
      sealedHtml = ''
      sealedLength = 0
      render(newContent).then(html => { renderedHtml.value = html })
      return
    }

    // 流式：只记录最新内容，下一帧统一渲染（丢弃帧内重复触发）
    pendingContent = newContent
    if (rafId === null) {
      rafId = requestAnimationFrame(async () => {
        rafId = null
        await renderStreaming(pendingContent)
      })
    }
  },
  { immediate: true }
)

// 增量渲染：只重算"还在变化的尾巴"
async function renderStreaming(full: string): Promise<void> {
  // 取倒数第二个 \n\n 之前为封口段（full.length - 3 避免切在末尾换行上）
  const tailStart = full.lastIndexOf('\n\n', full.length - 3)
  const stableEnd = Math.max(tailStart, sealedLength)

  if (stableEnd > sealedLength) {
    // 有新封口的段落：只渲染新增段并追加到缓存
    const newPart = await render(full.slice(sealedLength, stableEnd))
    sealedHtml += newPart
    sealedLength = stableEnd
  }

  // 尾段（可能含未闭合代码块等不完整 token）单独解析
  const tailHtml = await render(full.slice(sealedLength))
  renderedHtml.value = sealedHtml + tailHtml
}

onUnmounted(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>
```

---

### 5.6 后端代理与部署（单一 Node 容器）

Express 同时托管前端静态资源（`dist/`）与 `/api` 代理，**一个容器搞定**。

#### 根目录 `Dockerfile`（多阶段构建）

```dockerfile
# 阶段 1：构建前端
FROM node:20-alpine AS frontend
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build                        # 产出 dist/

# 阶段 2：后端运行时（只带生产依赖）
FROM node:20-alpine
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci && npm run build && npm ci --omit=dev   # 编译 TS 后清掉开发依赖
COPY server/ ./
COPY --from=frontend /app/dist ./public            # 前端产物挂进 Node 静态目录
ENV PORT=8080
EXPOSE 8080
CMD ["node", "dist/index.js"]
```

#### `docker-compose.yml`

```yaml
services:
  ai-chat:
    build: .
    ports:
      - "8080:8080"
    environment:
      - AI_API_KEY=${AI_API_KEY}      # 从 .env 读取，不提交 Git
      - AI_API_URL=https://api.deepseek.com/v1/chat/completions
```

#### `server/index.ts` 追加静态托管（放在所有 `/api` 路由之后注册，避免吞掉 API 请求）

```ts
import path from 'node:path'
// 注：import.meta.dirname 需要 Node 20.11+
app.use(express.static(path.join(import.meta.dirname, 'public')))
app.get('*', (req, res) => {
  res.sendFile(path.join(import.meta.dirname, 'public', 'index.html'))
})
```

> **演进路径（面试可主动提）**：若数据量上来想拆成双容器 + Nginx 生产拓扑——把静态托管从 Express 移除，Nginx 托管静态 + 反代 `/api` 到 Node。Nginx 侧两个关键点是 `proxy_buffering off`（关缓冲才能透传 SSE）与 `proxy_read_timeout` 拉长（AI 长响应防掐断）。这是从"能跑"到"生产级"的常见演进，面试官喜欢听到这个层次感。

---

## 6. 简历文案

### 项目名称

**AI Chat — 多模型 AI 对话平台**

### 技术栈

`Vue 3` `TypeScript` `Server-Sent Events` `IndexedDB` `Web Worker` `Markdown-it` `Pinia` `Vite` `Node.js` `Express` `Docker`

### 项目描述

基于 Vue 3 + SSE 的多模型 AI 对话平台，实现流式打字机输出、多轮对话上下文管理、IndexedDB 离线持久化与全文搜索。支持 DeepSeek 通用/推理双模型（`deepseek-chat` / `deepseek-reasoner`）与通义千问切换，推理模型思考过程可视化，通过 Node.js (Express) 代理层管理 API Key 安全。

### 核心亮点（简历用 3-4 条）

> 1. **实现 SSE 流式对话引擎**：基于 `fetch` + `ReadableStream` 自研 SSE 异步迭代器，支持打字机逐字输出、`AbortController` 中断生成、心跳检测防"假死"连接、指数退避重连；兼容 `reasoning_content`（思考过程）与 `content` 双通道流式解析，不依赖第三方 SSE 库
>
> 2. **设计滑动窗口上下文管理**：通过 Token 估算器实时计算上下文窗口使用量，在接近模型 Token 上限时自动裁剪最早对话轮次；流式响应末尾通过 `stream_options.include_usage` 回传精确 token 用量校准前端估算，在保持对话连贯性的同时控制 API 成本
>
> 3. **构建 IndexedDB 持久化方案**：使用 `idb` 封装 IndexedDB 操作，设计会话表 + 消息表的关联存储模型，实现对话离线持久化、级联删除与跨会话关键词全文检索
>
> 4. **Web Worker + 增量解析卸载 Markdown 渲染**：将 `markdown-it` + `highlight.js` 解析逻辑放入 Web Worker，避免大文本渲染阻塞主线程；流式输出期间采用 `requestAnimationFrame` 节流 + 封口段落缓存增量解析，长回答渲染成本从 O(n) 降至 O(尾段)

---

## 7. 面试追问准备

### Q1: SSE 和 WebSocket 区别？为什么选 SSE？

**标准回答框架：**

| 维度 | SSE | WebSocket |
|------|-----|-----------|
| 方向 | 单向（服务端→客户端） | 双向 |
| 协议 | HTTP/1.1 或 HTTP/2 | 独立协议 `ws://` |
| 断线重连 | 浏览器内置自动重连 | 需手动实现 |
| 穿透防火墙/代理 | 标准 HTTP，无障碍 | 部分代理可能拦截 |
| 复杂度 | fetch + ReadableStream | 需 WebSocket 库 |

**选择 SSE 的原因：** AI 对话场景天然是"客户端发一次请求，服务端持续响应"，不需要双向通信。SSE 基于 HTTP 更简单、更容易调试、不需要额外库。如果后续要做**实时协作**才需要换 WebSocket。

---

### Q2: 流式输出中，如果网络断开怎么办？

答：分三种情况处理，这也是"手写 SSE"比 `EventSource` 复杂的地方（`EventSource` 自带重连但只能 GET）：

**① 断开（`reader.read()` 抛错 / 返回 `done`）→ 指数退避重连**

```ts
// 重连策略：2s → 4s → 8s → … 封顶 30s，最多重试 N 次
const RETRY_MAX = 5
const RETRY_BASE_MS = 2000
const RETRY_CAP_MS = 30_000

async function connectWithRetry() {
  for (let attempt = 0; attempt <= RETRY_MAX; attempt++) {
    try {
      for await (const chunk of createSSEIterator(await fetchChat())) {
        handleChunk(chunk)          // 正常消费流
      }
      return                        // 正常结束
    } catch (err) {
      if (attempt === RETRY_MAX) throw err   // 重试耗尽，UI 提示"请手动重试"
      const delay = Math.min(RETRY_BASE_MS * 2 ** attempt, RETRY_CAP_MS)
      await new Promise(r => setTimeout(r, delay))
    }
  }
}
```

**② 假死（连接还在但不再有数据）→ 心跳检测**

网络波动时最常见的不是断连，而是"连接活着、数据没了"。做法：每次收到 chunk 重置一个 15s 定时器，定时器触发说明假死，主动 `abort()` 当前请求再走①的重连逻辑。

```ts
let heartbeat: ReturnType<typeof setTimeout>

function resetHeartbeat() {
  clearTimeout(heartbeat)
  heartbeat = setTimeout(() => {
    abortController?.abort()        // 主动掐断假死连接，触发重连
    console.warn('SSE 心跳超时，判定连接假死，正在重连…')
  }, 15_000)
}
// 在 createSSEIterator 的 yield 前后调用 resetHeartbeat()
```

**③ DeepSeek/OpenAI 不支持断点续传 → 最终策略是"整包重发、就地替换"**

`Last-Event-ID` 续传只在服务端配合时才有意义，商用大模型 API 不支持。所以重连成功后是**用原上下文重新发起完整请求，替换当前 AI 回复的消息内容**（用户感知为"回复续上了"，但实际是新请求）。这个策略面试中要讲清楚：重连 ≠ 续传，只是"重试快 + 用户体验平滑"。

---

### Q3: IndexedDB 为什么不用 localStorage？

| 维度 | IndexedDB | localStorage |
|------|-----------|-------------|
| 容量 | 浏览器可用空间的 50%+ | 5-10MB |
| 数据结构 | 对象存储 + 索引 | 纯字符串 |
| 查询 | 索引查询，性能 O(log n) | 全量遍历，O(n) |
| 事务 | 支持读写事务 | 无 |
| 异步 | 异步不阻塞主线程 | 同步阻塞 |

**本项目选择 IndexedDB 的核心原因：** 对话消息需要按 conversationId 查询、按内容全文搜索、按时间排序，这些用 localStorage 需要全量 JSON.parse + 手动遍历，数据量大时性能很差。IndexedDB 的索引直接提供 O(log n) 查询。

---

### Q4: Token 怎么估算的？

答：**两层方案——启发式估算做实时 UI，API 精确值做最终校准**。

**① 实时估算（启发式，不引入分词器）**

精确分词需要 tokenizer（如 gpt-tokenizer / tiktoken），实测打进前端包**体积增加 800KB+**，为了一个输入框提示不值得。所以采用按字符分类的启发式估算，输入框节流 120ms 重算：

```
中文：约 1.5-2 字符/token（中文字符语义密度高）
英文：约 4 字符/token（英文单词边界明显）
代码：约 3.5 字符/token
```

**② 精确校准（`stream_options.include_usage`）**

DeepSeek 支持在流式请求里开 `stream_options: { include_usage: true }`，流式最后一帧会回传精确的 `usage.prompt_tokens / completion_tokens`。本项目在收到该帧后：

```ts
if (chunk.type === 'usage') {
  // 用精确值覆盖估算值，写入 IndexedDB，保证后续"裁剪判断"用的是真数据
  patchAssistant({ accurateTokens: { prompt: chunk.promptTokens, completion: chunk.completionTokens } })
}
```

估算值只服务于"输入框提示 + 流式中途的窗口判断"这两个对误差不敏感的场景；**落库的历史 token 数永远来自 API 真实返回**。面试亮点：区分"实时体验"与"数据正确性"两个目标，用两种手段分别达成，而不是用一把锤子打所有钉子。

---

### Q5: 消息列表很长时怎么保证滚动性能？

两个策略：

1. **虚拟滚动（vue-virtual-scroller）：** 只渲染可视区域 ± 缓冲区的消息 DOM。核心机制是 `RecycleScroller` 的**窗口复用**——滚动时不是销毁再创建组件，而是复用同一批组件实例、只换数据（`v-for` 的 key 保持不变），配合三项数据：总高度撑出滚动条、`startIndex/endIndex` 窗口计算、容器内绝对定位。
   本项目消息高度不一（Markdown 渲染结果动态高度），需用 `DynamicScroller`：先渲染测量实际高度、缓存到高度表，滚动时按缓存高度定位。
   > 面试加分：能说清"为什么 `content-visibility: auto`（纯 CSS 方案）在这里不够——它只跳过渲染不回收 DOM，几百条消息的 DOM 节点和监听器仍然在内存里，滚动 CPU 成本只降一部分"。

2. **内容懒渲染：** Markdown 渲染通过 Web Worker 异步执行，渲染结果用 `v-html` 一次性注入，不阻塞消息列表的交互。长代码块默认折叠，点击展开。

---

### Q6: API Key 怎么管理？

答：**不在前端存储。** 通过 Node.js 后端做代理转发：

```
浏览器 ──POST /api/chat──▶ Node.js (Express) ──Bearer $API_KEY──▶ DeepSeek API
   ◀──SSE stream────────   (从环境变量读取 Key)    ◀──SSE stream──
```

这样 API Key 只存在于服务器环境变量中，前端代码中完全不出现。面试中强调"安全意识"是加分项。

---

### Q7: 如果要在对话中支持图片（多模态），怎么扩展？

答：在消息数据结构中增加 `images` 字段：

```ts
interface Message {
  // ...existing fields
  images?: Array<{
    url: string        // base64 或图片 URL
    detail?: 'low' | 'high'
  }>
}
```

发送给模型时，消息格式从纯文本变为 OpenAI Vision API 兼容格式：
```json
{
  "role": "user",
  "content": [
    { "type": "text", "text": "这张图片里有什么？" },
    { "type": "image_url", "image_url": { "url": "data:image/png;base64,..." } }
  ]
}
```

前端需要处理图片压缩（太大的图片先压缩再发送，控制 Token 消耗）和粘贴事件（`Ctrl+V` 粘贴剪贴板图片自动插入）。

---

### Q8: deepseek-reasoner 的思考过程（reasoning_content）怎么处理的？

答：这是 DeepSeek R1 推理模型的核心特性，也是本项目的一个差异化点：

**① 协议层**：reasoner 流式响应中 `delta.reasoning_content` 先于 `delta.content` 到达。SSE 解析器把两者拆成独立 chunk（`reasoning` / `delta` 类型），由 `useChat` 分别累积到消息的 `reasoning` 和 `content` 字段，互不污染。**不能**把 `reasoning_content` 拼进正文渲染——思考里可能包含与最终结论矛盾或直接暴露内部推理过程的内容。

**② UI 层**：消息气泡用可折叠面板展示思考过程——正文未开始前显示"思考中…"占位，正文到达后折叠为一行入口，默认展开、可手动收起。思考过程同样走 Markdown 渲染（思考常包含代码/公式）。

**③ 参数层**：reasoner 与 chat 模型的参数面不同——`temperature` / `top_p` 等采样参数对 reasoner 不生效，模型切换时需条件化传参（见 `useChat` 中 `...(isReasoningModel.value ? {} : { temperature: 0.7 })`），否则设置面板会出现"改了没效果"的困惑。

**④ 成本层**：reasoning_content 同样计费且通常很长（思考链可达正文的 2-5 倍），上下文窗口裁剪时 reasoning 部分会显著占用 token 预算——裁剪策略要考虑对思考内容的取舍（本项目当前策略：裁剪时同步裁剪旧消息的 reasoning 字段，只保留正文）。

---

## 附录：依赖安装命令

```bash
# 创建项目
npm create vite@latest ai-chat -- --template vue-ts
cd ai-chat

# 核心依赖
npm install markdown-it highlight.js idb pinia vue-router @vueuse/core

# 开发依赖
npm install -D @types/markdown-it vitest @vue/test-utils happy-dom @types/dom-speech-recognition

# 虚拟滚动（已确定采用）
npm install vue-virtual-scroller

# 后端代理（在 server/ 目录下，要求 Node 20+，原生 fetch + ReadableStream）
npm install express
npm install -D typescript tsx @types/express @types/node
# 运行：npx tsx index.ts    （开发热重载）；生产：tsc 编译后用 node 运行

# 可选（生产环境替换手写 SSE reader / 参考流式渲染实现）：
npm install @microsoft/fetch-event-source   # 社区 SSE 事实标准，POST+Header+自动重连
# 参考库（不安装，面试/设计时对照）：
#   markstream-vue     — 高性能流式 Markdown 渲染（增量解析思路来源）
#   ant-design-x       — 企业级 X 组件库的流式渲染方案（useStreaming hook）
```

---

> **最后建议：** 这个项目的关键是 **不要只搭一个壳**。面试官 5 分钟就能判断你是"调了个 API 包了个皮"还是"真正理解了流式通信的原理"。把 SSE stream reader 从零写出来，把 IndexedDB 的索引查询搞明白，把 Web Worker 通信跑通——这三个点做到位，面试时才有东西聊。
