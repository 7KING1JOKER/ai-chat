# 02-SSE流式对话 · 对话逻辑 · 会话管理composable

**对应实现方案**：§3 composables/useConversations.ts / §5.1 持久化层
**状态**：✅ 已实现（阶段 1.7）

---

## 一、职责
会话管理 composable，桥接 UI 与 IndexedDB 持久化层。提供会话列表 / 当前会话 / 当前消息三组响应式状态，以及创建/删除/切换/恢复操作。模块级 ref 单例，多组件共享同一状态。

## 二、实现要点
- **模块级单例**：`conversations` / `currentConversationId` / `currentMessages` 三个 `ref` 定义在模块作用域，`useConversations()` 返回它们 + 方法。多组件（Sidebar / ChatView）调用拿到同一实例（轻量替代 Pinia store）。
- **loadConversations**：`onMounted` 调用，从 DB 恢复全部会话——**F5 刷新后数据不丢失**的关键。
- **createNewConversation**：`generateId()` 生成 id -> `createConversation` 落库 -> `unshift` 到列表头部 -> `selectConversation` 自动选中。
- **selectConversation**：先置 `currentConversationId`（立即高亮）+ 清空 `currentMessages`（避免闪现上一会话内容），`await` 加载后带竞态守卫写入（加载期间用户切走则丢弃，见踩坑 #2）。
- **removeConversation**：`deleteConversation`（store 级联删消息）-> 列表过滤 -> 若删的是当前会话则清空 current。
- **reloadCurrentMessages**：发消息后刷新当前消息列表（阶段2 useChat 用）。
- **currentConversation**：computed，跟随 currentConversationId。

## 三、关键代码位置
- `src/composables/useConversations.ts:1` - 状态 + 全部方法
- `src/components/sidebar/Sidebar.vue:1` - 消费列表/新建/删除/切换/onMounted load
- `src/components/chat/ChatView.vue:1` - 消费 currentConversation/currentMessages

## 四、接口/类型契约
```ts
export function useConversations(): {
  conversations: Ref<Conversation[]>
  currentConversationId: Ref<string | null>
  currentConversation: ComputedRef<Conversation | null>
  currentMessages: Ref<Message[]>
  loadConversations(): Promise<void>
  selectConversation(id: string): Promise<void>
  createNewConversation(model?: string, systemPrompt?: string): Promise<Conversation>
  removeConversation(id: string): Promise<void>
  reloadCurrentMessages(): Promise<void>
}
```

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | 测试间状态泄漏 | 模块级 ref 单例跨测试共享 | spec `beforeEach` 手动清空三个 ref + `clearDatabase` |
| 2 | 刷新后点话题内容空白，切到别的话题才加载 | `selectConversation` 先设 id 再 `await` 消息，ChatView watch 只盯 id，触发时 `currentMessages` 还是旧值 | `selectConversation` 置空 + 竞态守卫；ChatView 改 `watch([id, currentMessages])` |

---
*阶段1.7 回填 · 2026-08-10*
