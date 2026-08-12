<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'

defineEmits<{ toggleSidebar: [] }>()

import MarkdownRenderer from '@/components/common/MarkdownRenderer.vue'
import StreamingText from '@/components/common/StreamingText.vue'
import PromptTemplates from '@/components/settings/PromptTemplates.vue'
import { useConversations } from '@/composables/useConversations'
import { useChat } from '@/composables/useChat'

const { currentConversation, currentConversationId, currentMessages } = useConversations()
const { isLoading, hasModel, setConversation, sendMessage, stopGenerating, messages } = useChat()

const inputText = ref('')
const messagesEl = ref<HTMLElement>()
const promptRef = ref<{ currentPrompt: string } | null>(null)

// 会话切换时同步消息到 useChat
watch(
  [currentConversationId, currentMessages],
  () => {
    const id = currentConversationId.value
    if (id) setConversation(id, [...currentMessages.value])
    else {
      setConversation('', [])
      inputText.value = ''
    }
  },
  { immediate: true },
)

async function handleSend(): Promise<void> {
  const text = inputText.value.trim()
  if (!text || isLoading.value || !currentConversationId.value) return
  inputText.value = ''
  const systemPrompt = promptRef.value?.currentPrompt || currentConversation.value?.systemPrompt || undefined
  await sendMessage(text, systemPrompt)
  await scrollToBottom()
}

function handleKeydown(e: KeyboardEvent): void {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    void handleSend()
  }
}

async function scrollToBottom(): Promise<void> {
  await nextTick()
  if (messagesEl.value) {
    messagesEl.value.scrollTo({ top: messagesEl.value.scrollHeight, behavior: 'smooth' })
  }
}

// 新消息时自动滚底
watch(
  () => messages.value.length,
  () => {
    void scrollToBottom()
  },
)
</script>

<template>
  <main class="chat">
    <header class="chat__header">
      <button class="chat__hamburger" title="菜单" @click="$emit('toggleSidebar')">☰</button>
      <span class="chat__title">{{ currentConversation?.title ?? 'AI Chat' }}</span>
      <PromptTemplates ref="promptRef" />
    </header>

    <div ref="messagesEl" class="chat__messages">
      <!-- 空态 -->
      <div v-if="!currentConversationId" class="chat__empty">
        <div class="chat__empty-icon">💬</div>
        <h2 class="chat__empty-title">选择或新建会话</h2>
        <p class="chat__empty-desc">在左侧边栏点击 + 新建会话，或选择已有对话</p>
      </div>
      <div v-else-if="messages.length === 0 && !isLoading" class="chat__empty">
        <div class="chat__empty-icon">💬</div>
        <h2 class="chat__empty-title">开始对话</h2>
        <p class="chat__empty-desc">输入第一条消息，AI 将流式回复</p>
      </div>

      <!-- 消息列表 -->
      <div
        v-for="msg in messages"
        :key="msg.id"
        class="chat__bubble"
        :class="`chat__bubble--${msg.role}`"
      >
        <div class="chat__bubble-role">
          <span class="chat__avatar">{{ msg.role === 'user' ? '👤' : '🤖' }}</span>
          <span>{{ msg.role === 'user' ? '我' : msg.role === 'assistant' ? 'AI' : '系统' }}</span>
        </div>

        <!-- reasoning 思考过程（可折叠，阶段4增强） -->
        <details v-if="msg.reasoning" class="chat__reasoning">
          <summary class="chat__reasoning-summary">
            <template v-if="isLoading && msg.id === messages[messages.length - 1]?.id">
              思考中…（{{ msg.reasoning.length }} 字）
            </template>
            <template v-else>
              思考过程（{{ msg.tokenCount || msg.reasoning.length }} tokens）
            </template>
          </summary>
          <pre class="chat__reasoning-body">{{ msg.reasoning }}</pre>
        </details>

        <div class="chat__bubble-content">
          <!-- typing dots：AI 正在生成但尚无内容 -->
          <div
            v-if="msg.role === 'assistant' && !msg.content && !msg.reasoning && isLoading && msg.id === messages[messages.length - 1]?.id"
            class="chat__typing"
          >
            <span class="chat__typing-dot" style="animation-delay:0s" />
            <span class="chat__typing-dot" style="animation-delay:0.2s" />
            <span class="chat__typing-dot" style="animation-delay:0.4s" />
          </div>

          <!-- assistant 消息使用 Markdown 渲染（不含空的占位消息） -->
          <MarkdownRenderer
            v-if="msg.role === 'assistant' && (msg.content || msg.reasoning)"
            :content="msg.content"
            :is-streaming="isLoading && msg.id === messages[messages.length - 1]?.id"
          />
          <!-- user 消息保持纯文本（支持流式光标） -->
          <StreamingText
            v-else-if="msg.content || msg.id === messages[messages.length - 1]?.id"
            :content="msg.content"
            :is-streaming="isLoading && msg.id === messages[messages.length - 1]?.id"
          />
        </div>

        <div class="chat__bubble-meta">
          <span v-if="msg.tokenCount > 0 && !(isLoading && msg.id === messages[messages.length - 1]?.id)" class="chat__bubble-tokens">
            ≈{{ msg.tokenCount }} tokens
          </span>
          <span class="chat__bubble-time" :title="new Date(msg.createdAt).toLocaleString()">
            {{ new Date(msg.createdAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) }}
          </span>
        </div>
      </div>
    </div>

    <footer class="chat__input">
      <textarea
        v-model="inputText"
        class="chat__textarea"
        :rows="1"
        :disabled="!currentConversationId || !hasModel"
        :placeholder="!hasModel ? '请先在 ⚙️ 中配置模型' : '输入消息…（Enter 发送，Shift+Enter 换行）'"
        @keydown="handleKeydown"
      ></textarea>
      <button
        v-if="!isLoading"
        class="chat__send"
        :disabled="!inputText.trim() || !currentConversationId"
        aria-label="发送消息"
        @click="handleSend"
      >
        发送
      </button>
      <button
        v-else
        class="chat__stop"
        aria-label="停止生成"
        @click="stopGenerating"
      >
        ⏹ 停止
      </button>
    </footer>
  </main>
</template>

<style scoped>
.chat {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-bg);
  transition: var(--transition-theme);
  position: relative;
}

.chat__header {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: 0 var(--spacing-lg);
  height: 52px;
  border-bottom: 1px solid var(--color-border);
  background: var(--color-bg-elevated);
}

.chat__hamburger {
  display: none;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  flex-shrink: 0;
}

.chat__hamburger:hover {
  background: var(--color-bg-hover);
}

@media (max-width: 768px) {
  .chat__hamburger {
    display: flex;
  }
}

.chat__title {
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-primary);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.chat__messages {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-xl);
  padding-bottom: calc(var(--spacing-xl) + 48px); /* footer 高度 */
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.chat__empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 100%;
  text-align: center;
}

.chat__empty-icon {
  font-size: 48px;
  margin-bottom: var(--spacing-lg);
}

.chat__empty-title {
  font-size: 20px;
  font-weight: 600;
  color: var(--color-text-primary);
  margin-bottom: var(--spacing-sm);
}

.chat__empty-desc {
  color: var(--color-text-secondary);
  font-size: 14px;
}

/* 消息气泡 */
.chat__bubble {
  display: flex;
  flex-direction: column;
  max-width: 80%;
  content-visibility: auto;
  contain-intrinsic-size: auto 120px;
  animation: fadeInUp 0.3s ease-out both;
}

.chat__bubble--user {
  align-self: flex-end;
  align-items: flex-end;
}

.chat__bubble--assistant {
  align-self: flex-start;
  align-items: flex-start;
}

.chat__bubble--system {
  align-self: center;
  align-items: center;
  opacity: 0.7;
  font-style: italic;
}

.chat__bubble-role {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: var(--font-size-xs);
  color: var(--color-text-tertiary);
  margin-bottom: var(--spacing-xs);
  padding: 0 var(--spacing-sm);
}

.chat__avatar {
  font-size: 16px;
  line-height: 1;
}

/* reasoning 折叠面板 */
.chat__reasoning {
  margin-bottom: var(--spacing-sm);
  max-width: 100%;
}

.chat__reasoning-summary {
  font-size: 12px;
  color: var(--color-text-tertiary);
  cursor: pointer;
  user-select: none;
}

.chat__reasoning-body {
  margin-top: var(--spacing-xs);
  padding: var(--spacing-sm) var(--spacing-md);
  background: var(--color-bg-hover);
  border-radius: var(--radius-sm);
  font-size: 12px;
  line-height: 1.5;
  color: var(--color-text-secondary);
  white-space: pre-wrap;
  word-break: break-word;
  max-height: 300px;
  overflow-y: auto;
}

.chat__bubble-content {
  padding: var(--spacing-md) var(--spacing-lg);
  border-radius: var(--radius-xl);
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.7;
  transition: var(--transition-fast);
}

.chat__bubble--user .chat__bubble-content {
  background: var(--color-user-bubble);
  color: var(--color-user-bubble-text);
  border-bottom-right-radius: var(--radius-sm);
  box-shadow: var(--shadow-bubble-self);
}

.chat__bubble--assistant .chat__bubble-content {
  background: var(--color-assistant-bubble);
  color: var(--color-assistant-bubble-text);
  border-bottom-left-radius: var(--radius-sm);
  border: 1px solid var(--color-border);
  box-shadow: var(--shadow-bubble);
}

.chat__bubble-meta {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  margin-top: var(--spacing-xs);
  padding: 0 var(--spacing-sm);
}

.chat__bubble-tokens {
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.chat__bubble-time {
  font-size: 11px;
  color: var(--color-text-tertiary);
}

.chat__input {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  gap: var(--spacing-md);
  height: 48px;
  padding: 0 var(--spacing-md);
  border-top: 1px solid var(--color-border);
  background: var(--color-bg);
}

.chat__textarea {
  flex: 1;
  resize: none;
  max-height: 160px;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background: var(--color-bg-elevated);
  color: var(--color-text-primary);
  font-family: inherit;
  font-size: var(--font-size-base);
  line-height: 1.5;
  transition: var(--transition-theme);
  box-shadow: inset 0 1px 3px rgba(0,0,0,0.04);
}

.chat__textarea:focus {
  outline: none;
  border-color: var(--color-primary);
}

.chat__textarea:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.chat__send,
.chat__stop {
  padding: var(--spacing-sm) var(--spacing-lg);
  border-radius: var(--radius-lg);
  font-weight: 500;
  font-size: var(--font-size-sm);
  transition: var(--transition-theme);
  letter-spacing: 0.01em;
}

.chat__send {
  background: var(--color-primary);
  color: var(--color-primary-text);
}

.chat__send:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.chat__send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.chat__stop {
  background: var(--color-danger);
  color: #fff;
}

/* ===== typing dots（首 token 等待） ===== */
.chat__typing {
  display: flex;
  align-items: center;
  gap: 4px;
  padding: var(--spacing-sm) 0;
}

.chat__typing-dot {
  width: 6px;
  height: 6px;
  border-radius: var(--radius-full);
  background: var(--color-text-tertiary);
  animation: dotPulse 1.4s ease-in-out infinite both;
}

@keyframes dotPulse {
  0%, 80%, 100% { opacity: 0.2; transform: scale(0.8); }
  40% { opacity: 1; transform: scale(1); }
}
</style>
