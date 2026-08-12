<script setup lang="ts">
import { nextTick, onMounted, onUnmounted, ref, watch } from 'vue'

import { showToast } from '@/components/common/toast'
import { useMarkdown } from '@/composables/useMarkdown'

const props = withDefaults(
  defineProps<{
    content: string
    isStreaming?: boolean
  }>(),
  { isStreaming: false },
)

const { render } = useMarkdown()
const renderedHtml = ref('')

// ========== 流式渲染调度：rAF 节流 + 封口段落增量解析 ==========
let rafId: number | null = null
let pendingContent = ''
let sealedHtml = '' // 已封口段落的缓存 HTML
let sealedLength = 0 // 已封口的原始字符长度
const renderedEl = ref<HTMLElement | null>(null)

watch(
  () => props.content,
  (newContent) => {
    if (!props.isStreaming) {
      // 流结束：重置缓存，全量渲染修正流式期间的边界误差
      sealedHtml = ''
      sealedLength = 0
      void render(newContent).then((html) => {
        renderedHtml.value = html
      })
      return
    }

    // 流式：记录最新内容，rAF 节流（一帧内最多渲染一次）
    pendingContent = newContent
    if (rafId === null) {
      rafId = requestAnimationFrame(async () => {
        rafId = null
        await renderStreaming(pendingContent)
      })
    }
  },
  { immediate: true },
)

/** 增量渲染：只重算"封口段落"之前的部分，尾段另行解析 */
async function renderStreaming(full: string): Promise<void> {
  // 取倒数第二个 \n\n 的位置（full.length - 3 避免卡在末尾换行上）
  const tailStart = full.lastIndexOf('\n\n', full.length - 3)
  const stableEnd = tailStart === -1 ? sealedLength : Math.max(tailStart, sealedLength)

  if (stableEnd > sealedLength) {
    // 有新封口的段落：只渲染新增段并追加到缓存
    const newPart = await render(full.slice(sealedLength, stableEnd))
    sealedHtml += newPart
    sealedLength = stableEnd
  }

  // 尾段（可能含未闭合的代码块/列表等不完整结构）单独解析
  const tailHtml = await render(full.slice(sealedLength))
  renderedHtml.value = sealedHtml + tailHtml
}

// ========== 代码块复制按钮注入 ==========
function injectCopyButtons(): void {
  const container = renderedEl.value
  if (!container) return
  const pres = container.querySelectorAll<HTMLPreElement>('pre')
  pres.forEach((pre) => {
    // 已注入过的跳过
    if (pre.querySelector('.code-copy-btn')) return
    // 给 pre 设 relative 定位（复制按钮 absolute 相对于它）
    pre.style.position = 'relative'

    const btn = document.createElement('button')
    btn.className = 'code-copy-btn'
    btn.textContent = '复制'
    btn.setAttribute('aria-label', '复制代码')
    btn.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? ''
      try {
        await navigator.clipboard.writeText(code)
        btn.textContent = '已复制'
        btn.classList.add('code-copy-btn--copied')
        showToast('代码已复制', 'success')
        setTimeout(() => {
          btn.textContent = '复制'
          btn.classList.remove('code-copy-btn--copied')
        }, 2000)
      } catch {
        btn.textContent = '复制失败'
        setTimeout(() => {
          btn.textContent = '复制'
        }, 2000)
      }
    })
    pre.appendChild(btn)
  })
}

// 每次渲染后注入复制按钮
watch(renderedHtml, async () => {
  await nextTick()
  injectCopyButtons()
})

onMounted(async () => {
  await nextTick()
  injectCopyButtons()
})

onUnmounted(() => {
  if (rafId !== null) cancelAnimationFrame(rafId)
})
</script>

<template>
  <div ref="renderedEl" class="markdown-body" :class="{ streaming: isStreaming }" v-html="renderedHtml" />
</template>

<style>
/* ===== Markdown 内容样式（非 scoped：v-html 内容不受 scoped 约束） ===== */

.markdown-body {
  line-height: 1.7;
  color: var(--color-text-primary);
  word-break: break-word;
}

.markdown-body.streaming {
  /* 流式期间末尾可能不完整，略微降低不完整块的视觉突兀感 */
}

.markdown-body p {
  margin: 0 0 var(--spacing-sm);
}

.markdown-body p:last-child {
  margin-bottom: 0;
}

.markdown-body code {
  font-family: var(--font-mono, 'Cascadia Code', 'Fira Code', 'JetBrains Mono', 'Consolas', monospace);
  font-size: 0.88em;
  background: var(--color-bg-hover);
  padding: 2px 6px;
  border-radius: var(--radius-sm);
}

.markdown-body pre {
  position: relative;
  margin: var(--spacing-md) 0;
  padding: var(--spacing-md);
  border-radius: var(--radius-md);
  background: #1e1e2e;
  overflow-x: auto;
}

.markdown-body pre code {
  background: none;
  padding: 0;
  font-size: 0.85em;
  line-height: 1.6;
  color: #cdd6f4;
}

.markdown-body blockquote {
  margin: var(--spacing-md) 0;
  padding: var(--spacing-sm) var(--spacing-md);
  border-left: 3px solid var(--color-primary);
  background: var(--color-bg-hover);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--color-text-secondary);
}

.markdown-body ul,
.markdown-body ol {
  margin: var(--spacing-sm) 0;
  padding-left: var(--spacing-xl);
}

.markdown-body li {
  margin: var(--spacing-xs) 0;
}

.markdown-body h1,
.markdown-body h2,
.markdown-body h3,
.markdown-body h4,
.markdown-body h5,
.markdown-body h6 {
  margin: var(--spacing-lg) 0 var(--spacing-sm);
  font-weight: 600;
  line-height: 1.35;
}

.markdown-body h1 {
  font-size: 1.5em;
}
.markdown-body h2 {
  font-size: 1.3em;
}
.markdown-body h3 {
  font-size: 1.15em;
}

.markdown-body table {
  border-collapse: collapse;
  margin: var(--spacing-md) 0;
  width: 100%;
}

.markdown-body th,
.markdown-body td {
  border: 1px solid var(--color-border);
  padding: var(--spacing-sm) var(--spacing-md);
  text-align: left;
}

.markdown-body th {
  background: var(--color-bg-hover);
  font-weight: 600;
}

.markdown-body a {
  color: var(--color-primary);
  text-decoration: underline;
}

.markdown-body hr {
  border: none;
  border-top: 1px solid var(--color-border);
  margin: var(--spacing-lg) 0;
}

/* ===== 复制按钮 ===== */
.code-copy-btn {
  position: absolute;
  top: 6px;
  right: 6px;
  padding: 4px 10px;
  font-size: 12px;
  background: rgba(255, 255, 255, 0.1);
  color: #cdd6f4;
  border: 1px solid rgba(255, 255, 255, 0.15);
  border-radius: var(--radius-sm);
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s;
}

.markdown-body pre:hover .code-copy-btn {
  opacity: 1;
}

.code-copy-btn--copied {
  background: var(--color-success, #40c057);
  border-color: var(--color-success, #40c057);
  color: #fff;
}
</style>
