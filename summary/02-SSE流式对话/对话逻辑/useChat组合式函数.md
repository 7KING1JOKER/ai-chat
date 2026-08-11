# 02-SSE流式对话 · 对话逻辑 · useChat组合式函数

**对应实现方案**：§5.3 useChat composable
**状态**：✅ 已实现（阶段 2.4）+ 重连增强（2.7）

---

## 一、职责
核心对话 composable：发送消息 → SSE 流式接收 → 增量更新 UI → 落库 IndexedDB。支持中断（stopGenerating）、断线重连（指数退避）、reasoning 双通道。

## 二、实现要点
- **消息管理**：user 消息 → `addMessage` 落库 + 追加到 `messages.value`；assistant 占位 → `patchAssistant` 原地索引替换 + `triggerRef(messages)` 触发渲染（`shallowRef` 不深层追踪数组元素，原地改不触发，见踩坑 #2）。
- **上下文构建**：每次重试重建 `ctx`（用户消息 + 历史，不含 assistant 占位，从头生成），system prompt 可选。
- **流式接收**：`for await (chunk of streamChat(...))` 处理 reasoning/delta/usage/done/error 五种 chunk。
- **中断**：`stopGenerating()` → `abortController.abort()` → `AbortError` 静默结束循环。
- **重连**：`try/catch` 包裹 streamChat 循环，非 AbortError 错误 → 指数退避（2s→4s→8s，最多 3 次）；每次重试重建 AbortController + 上下文。
- **落库**：循环结束后 `updateMessageContent`（含 reasoning + accurateTokens）+ `updateConversation`（刷新 updatedAt）。
- **会话同步**：`setConversation(id, msgs)` 由 ChatView 在 `watch([currentConversationId, currentMessages])` 触发；切换时若 `isLoading` 先 `stopGenerating()` 中断旧流。

## 三、关键代码位置
- `src/composables/useChat.ts:1` - sendMessage / stopGenerating / setConversation
- `src/api/chat.ts:1` - streamChat（fetch + Accept text/event-stream + stream_options）
- `src/components/chat/ChatView.vue:1` - 消费 useChat + useConversations

## 四、接口/类型契约
```ts
export function useChat(): {
  conversationId: Ref<string>
  messages: ShallowRef<Message[]>
  isLoading: Ref<boolean>
  currentModel: Ref<string>
  setConversation(id: string, msgs: Message[]): void
  sendMessage(content: string, systemPrompt?: string): Promise<void>
  stopGenerating(): void
}
```

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | `context` 变量未使用 | 旧代码残留（重连循环内用 `ctx`） | 删除 outer `context` |
| 2 | 流式内容不渲染、AI 气泡恒空 | `shallowRef` 原地 `messages.value[idx]=...` 不触发响应式 | 替换后 `triggerRef(messages)` |
| 3 | 断网时回复为空、不重连 | 代理 `{error}` 帧被解析器丢弃，未转成 `error` chunk | 解析器识别 `parsed.error`；useChat 区分 HTTP/网络错误，网络错误 `throw` 进重试 |

---
*阶段2.4+2.7 回填 · 2026-08-11*
