# 05-组件与交互 · 对话组件 · ChatView

**对应实现方案**：`AI-Chat项目实现方案.md` 对应章节（见模块目录树）
**状态**：✅ 已实现（阶段 2.5/2.6）

---

## 一、职责
对话主视图：整合 `useConversations`（会话/消息状态）与 `useChat`（流式收发），渲染消息气泡列表 + 输入框，处理发送/停止/滚动。

## 二、实现要点
- **会话同步**：`watch([currentConversationId, currentMessages], ...)` -> `setConversation(id, msgs)`。**同时盯 id 与消息**，避免消息异步加载完成后不再同步（见踩坑 #1）。
- **发送**：`handleSend` trim + `sendMessage(text, systemPrompt)` + 滚底；Enter 发送 / Shift+Enter 换行。
- **流式渲染**：最后一条消息用 `StreamingText`（光标闪烁）；reasoning 用 `<details>` 折叠；非最后消息显示 token 计数。
- **停止**：`isLoading` 时显示 ⏹ 按钮 -> `stopGenerating()`。

## 三、关键代码位置
- `src/components/chat/ChatView.vue:1` - 模板 + handleSend/handleKeydown/scrollToBottom

## 四、接口/类型契约
消费 `useConversations` + `useChat`，无对外 API。

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | 刷新后点话题空白，切到别的话题才加载 | watch 只盯 `currentConversationId`，消息异步加载完成时不再同步 | 改 `watch([currentConversationId, currentMessages])` |

---
*阶段2 回填 · 2026-08-11*
