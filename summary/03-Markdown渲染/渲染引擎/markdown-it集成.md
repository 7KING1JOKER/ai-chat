# 03-Markdown渲染 · 渲染引擎 · markdown-it集成

**对应实现方案**：§5.4
**状态**：✅ 已实现（阶段 3.1）

---

## 一、职责
将 LLM 输出的原始 Markdown 文本渲染为 HTML，在 Web Worker 中异步执行避免阻塞主线程。

## 二、实现要点
- **引擎选型**：`markdown-it` ^15 + `highlight.js` ^11，轻量可扩展。
- **配置**：`html: false`（防 XSS）、`breaks: true`（`\n` → `<br>`）、`linkify: true`（自动链接）。
- **代码高亮**：通过 `highlight` 回调调用 `hljs.highlight()`，输出 `<pre><code class="hljs language-xxx">` 结构。
- **Worker 卸载**：渲染逻辑在 `src/workers/markdown.worker.ts` 中，主线程只收发 `{id, raw}` ↔ `{id, html}`。
- **安全**：`html:false` 禁用内联 HTML 注入，足够防御常见 XSS（无需 DOMPurify）。

## 三、关键代码位置
- `src/workers/markdown.worker.ts:1` - Worker 内 markdown-it 实例 + onmessage
- `src/composables/useMarkdown.ts:1` - Worker 管理 + render() 方法
- `package.json` - dependencies: markdown-it, highlight.js / devDeps: @types/markdown-it

## 四、接口/类型契约
```ts
// Worker 消息协议
{ id: string; raw: string }  →  { id: string; html: string }

// useMarkdown()
{ render(raw: string): Promise<string> }
```

## 五、踩坑记录
无（markdown-it + hljs 是成熟方案，集成顺利）。

---
*阶段3.1 回填 · 2026-08-11*
