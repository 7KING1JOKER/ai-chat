import MarkdownIt from 'markdown-it'
import hljs from 'highlight.js'

/** 单例 markdown-it 实例（Worker 内长驻，避免反复 new） */
const md = new MarkdownIt({
  html: false,
  breaks: true,
  linkify: true,
  highlight(str: string, lang: string): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return `<pre><code class="hljs language-${lang}">${hljs.highlight(str, { language: lang, ignoreIllegals: true }).value}</code></pre>`
      } catch {
        // highlight 失败 -> 降级为无高亮的代码块
      }
    }
    // 无语言标注或 hljs 不识别 -> 纯代码块（由 CodeBlock 组件管理复制按钮）
    return `<pre><code class="hljs">${md.utils.escapeHtml(str)}</code></pre>`
  },
})

/**
 * Worker 消息协议：
 * - 接收: { id: string; raw: string }
 * - 发送: { id: string; html: string }
 */
self.onmessage = (e: MessageEvent<{ id: string; raw: string }>) => {
  const { id, raw } = e.data
  const html = md.render(raw)
  self.postMessage({ id, html })
}

// 告知 ts 这是一个 Worker 上下文
export {}
