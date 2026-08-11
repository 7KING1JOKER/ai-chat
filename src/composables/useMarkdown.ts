import { onUnmounted } from 'vue'

/**
 * Markdown 渲染 composable（对应实现方案 §5.4）
 * - Web Worker 卸载解析：不阻塞主线程
 * - render(raw): Promise<string> 返回渲染后 HTML
 * - 模块级单例 Worker（多组件共享同一个 Worker 实例）
 */

let worker: Worker | null = null
let requestIdCounter = 0
const pending = new Map<string, (html: string) => void>()

function getWorker(): Worker {
  if (!worker) {
    worker = new Worker(new URL('@/workers/markdown.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = (e: MessageEvent<{ id: string; html: string }>) => {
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

/**
 * 将 raw Markdown 字符串渲染为 HTML
 * 每次调用生成唯一请求 ID，postMessage 发送到 Worker，返回 Promise
 */
export function useMarkdown() {
  function render(raw: string): Promise<string> {
    return new Promise((resolve) => {
      const id = `md-${requestIdCounter++}`
      pending.set(id, resolve)
      getWorker().postMessage({ id, raw })
    })
  }

  // 仅组件卸载时清理 Worker（实际不会被调用，因为模块级单例，
  // 但遵循 Vue composable 规范保留）
  onUnmounted(() => {
    // Worker 是模块级共享的，不在组件卸载时终止
    // 由应用生命周期自行管理
  })

  return { render }
}
