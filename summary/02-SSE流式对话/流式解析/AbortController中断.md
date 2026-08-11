# 02-SSE流式对话 · 流式解析 · AbortController中断

**对应实现方案**：§5.2 AbortController + §5.3 stopGenerating() / §7 Q2
**状态**：✅ 已实现（阶段 2.7，结合 useChat + stream-reader）

---

## 一、职责
AbortController 中断链路：用户点击停止 → `stopGenerating()` → `abortController.abort()` → `createSSEIterator` 检测 `signal?.aborted` → `reader.cancel()` + yield `{type:'done'}` → 循环退出 → `AbortError` 静默 → 保留已生成部分内容落库。

## 二、实现要点
- **双层联动**：`useChat` 层 `AbortController` 传给 `streamChat(signal)` → 代理层 `req.on('close')` 另有一重 AbortController（防止前端中断后代理继续转发）。
- **stream-reader 检测**：每轮 `reader.read()` 前检测 `signal?.aborted`，触发 `reader.cancel()` + yield done。
- **不影响落库**：中断后已生成的部分内容保留，`finally` 块中 `updateMessageContent` 写入 IndexedDB。
- **UI 反馈**：`isLoading` 变为 `false`，输入框恢复可发送，停止按钮变回发送按钮。

## 三、关键代码位置
- `src/composables/useChat.ts` - `stopGenerating()` + `abortController`
- `src/utils/stream-reader.ts` - `signal?.aborted` 检测
- `server/proxy.ts` - `req.on('close')` 上游 AbortController

## 四、接口/类型契约
```ts
// useChat
stopGenerating(): void  // 触发 abortController.abort()

// stream-reader
createSSEIterator(response, signal?: AbortSignal): AsyncGenerator<SSEChunk>
// signal.aborted → reader.cancel() + yield {type:'done'}
```

## 五、踩坑记录
无（AbortController 标准 API，fetch/ReadableStream 原生支持）。

---
*阶段2.7 回填 · 2026-08-11*
