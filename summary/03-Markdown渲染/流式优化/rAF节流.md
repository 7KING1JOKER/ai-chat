# 03-Markdown渲染 · 流式优化 · rAF 节流

**对应实现方案**：§5.5
**状态**：✅ 已实现（阶段 3.3）

---

## 一、职责
在 SSE 流式输出期间，将高频的"每 token 一渲染"节流到每帧一次（60fps 上限），避免短时间大量 Markdown 解析 + DOM 替换导致卡顿。

## 二、实现要点
- **核心机制**：`watch(content)` 仅更新 `pendingContent`（最新文本），已有一个 pending rAF 时不再重复 request。rAF 回调中读取 `pendingContent` 执行实际渲染。
- **丢弃策略**：同一帧内的多次 content 更新以最后一次为准——中间内容被丢弃（用户看不到中间态，肉眼无法感知 token 级差异）。
- **非流式路径**：`isStreaming=false` 时直接全量 `render()`（不经过 rAF），用于流结束后的最终修正。
- **不在 Worker 内节流**：rAF 调度在主线程 `MarkdownRenderer.vue` 的 watch 中完成，Worker 只负责纯粹的 Markdown→HTML 转换。

## 三、关键代码位置
- `src/components/common/MarkdownRenderer.vue:40` - rAF 调度逻辑（watch → requestAnimationFrame）

## 四、接口/类型契约
```ts
// MarkdownRenderer.vue 内部
let rafId: number | null = null
let pendingContent = ''
// watch props.content → pendingContent = newContent; if !rafId → rafId = requestAnimationFrame(renderStreaming)
```

## 五、踩坑记录
无（rAF 节流是标准前端优化手段，逻辑简单）。

---
*阶段3.3 回填 · 2026-08-11*
