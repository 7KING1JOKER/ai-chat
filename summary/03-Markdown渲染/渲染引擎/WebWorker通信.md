# 03-Markdown渲染 · 渲染引擎 · Web Worker 通信

**对应实现方案**：§5.4
**状态**：✅ 已实现（阶段 3.1）

---

## 一、职责
将 `markdown-it` + `highlight.js` 解析逻辑放入 Web Worker，主线程通过消息协议异步请求渲染，避免大文本渲染阻塞 UI。

## 二、实现要点
- **模块级单例**：`useMarkdown.ts` 中 `worker` 全局共享一个 Worker 实例，避免重复创建。
- **Vite Worker 导入**：`new Worker(new URL('@/workers/markdown.worker.ts', import.meta.url), { type: 'module' })`——Vite 原生支持，无需额外配置。
- **请求队列**：`pending` Map 以 `crypto.randomUUID()` 风格的递增 ID 管理并发 Promise，`onmessage` 解析 `{id, html}` 后 resolve。
- **生命周期**：Worker 在首次 `render()` 调用时懒初始化，应用生命周期内常驻（不在组件卸载时 terminate）。
- **并发安全**：Map 支持多个 `render()` 请求同时飞行（流式期间 rAF 可能连续发起多个尾部渲染）。

## 三、关键代码位置
- `src/composables/useMarkdown.ts:1` - getWorker() + render() + onmessage
- `src/workers/markdown.worker.ts:1` - onmessage handler
- `vite.config.ts` - 无需 worker 专项配置（Vite 原生 support）

## 四、接口/类型契约
```ts
// Worker 内
self.onmessage = (e: MessageEvent<{ id: string; raw: string }>) => { ... }
self.postMessage({ id, html })

// 主线程 composable
export function useMarkdown(): { render(raw: string): Promise<string> }
```

## 五、踩坑记录
无（Vite 原生 Worker 支持成熟，module Worker 在 dev/prod 均正常）。

---
*阶段3.1 回填 · 2026-08-11*
