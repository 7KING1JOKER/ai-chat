# 02-SSE流式对话 · 对话逻辑 · useChat组合式函数

**对应实现方案**：§5.3 useChat composable
**状态**：✅ 已实现（阶段 2.4）+ 重连增强（2.7）

---

## 一、职责
核心对话 composable：发送消息 → SSE 流式接收 → 增量更新 UI → 落库 IndexedDB。支持中断（stopGenerating）、断线重连（指数退避）、reasoning 双通道。

## 二、实现要点
- **消息管理**：user 消息 → `addMessage` 落库 + 追加到 `messages.value`；assistant 占位 → `patchAssistant` 原地更新（`shallowRef` + 索引替换，避免整列表重渲染）。
- **上下文构建**：每次重试重建 `ctx`（含已收到的部分 AI 回复，避免重复生成），system prompt 可选。
- **流式接收**：`for await (chunk of streamChat(...))` 处理 reasoning/delta/usage/done/error 五种 chunk。
- **中断**：`stopGenerating()` → `abortController.abort()` → `AbortError` 静默结束循环。
- **重连**：`try/catch` 包裹 streamChat 循环，非 AbortError 错误 → 指数退避（2s→4s→8s，最多 3 次）；每次重试重建 AbortController + 上下文。
- **落库**：循环结束后 `updateMessageContent`（含 reasoning + accurateTokens）+ `updateConversation`（刷新 updatedAt）。
- **会话同步**：`setConversation(id, msgs)` 由 ChatView 在 `watch(currentConversationId)` 触发。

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

---
*阶段2.4+2.7 回填 · 2026-08-11*
