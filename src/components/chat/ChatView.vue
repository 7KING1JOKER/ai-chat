<script setup lang="ts">
import { useConversations } from '@/composables/useConversations'

const { currentConversation, currentMessages } = useConversations()
</script>

<template>
  <main class="chat">
    <header class="chat__header">
      <span class="chat__title">{{ currentConversation?.title ?? 'AI Chat' }}</span>
    </header>

    <div class="chat__messages">
      <div v-if="currentMessages.length === 0" class="chat__empty">
        <div class="chat__empty-icon">💬</div>
        <h2 class="chat__empty-title">
          {{ currentConversation ? '开始一段新对话' : '选择或新建会话' }}
        </h2>
        <p class="chat__empty-desc">输入消息，AI 将流式回复（阶段2 接入发送）</p>
      </div>

      <div
        v-for="msg in currentMessages"
        :key="msg.id"
        class="chat__bubble"
        :class="`chat__bubble--${msg.role}`"
      >
        <div class="chat__bubble-role">{{ msg.role === 'user' ? '我' : 'AI' }}</div>
        <div class="chat__bubble-content">{{ msg.content }}</div>
      </div>
    </div>

    <footer class="chat__input">
      <textarea
        class="chat__textarea"
        placeholder="输入消息…（阶段2 接入发送）"
        rows="1"
        disabled
      ></textarea>
      <button class="chat__send" disabled>发送</button>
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
}

.chat__header {
  display: flex;
  align-items: center;
  padding: var(--spacing-lg);
  border-bottom: 1px solid var(--color-border);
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
}

.chat__bubble--user {
  align-self: flex-end;
  align-items: flex-end;
}

.chat__bubble--assistant {
  align-self: flex-start;
  align-items: flex-start;
}

.chat__bubble-role {
  font-size: 12px;
  color: var(--color-text-tertiary);
  margin-bottom: var(--spacing-xs);
  padding: 0 var(--spacing-sm);
}

.chat__bubble-content {
  padding: var(--spacing-md) var(--spacing-lg);
  border-radius: var(--radius-lg);
  white-space: pre-wrap;
  word-break: break-word;
  line-height: 1.6;
}

.chat__bubble--user .chat__bubble-content {
  background: var(--color-user-bubble);
  color: var(--color-user-bubble-text);
  border-bottom-right-radius: var(--radius-sm);
}

.chat__bubble--assistant .chat__bubble-content {
  background: var(--color-assistant-bubble);
  color: var(--color-assistant-bubble-text);
  border-bottom-left-radius: var(--radius-sm);
}

.chat__input {
  display: flex;
  align-items: flex-end;
  gap: var(--spacing-md);
  padding: var(--spacing-lg);
  border-top: 1px solid var(--color-border);
}

.chat__textarea {
  flex: 1;
  resize: none;
  max-height: 160px;
  padding: var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-bg-elevated);
  transition: var(--transition-theme);
}

.chat__textarea:focus {
  outline: none;
  border-color: var(--color-primary);
}

.chat__textarea:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.chat__send {
  padding: var(--spacing-md) var(--spacing-xl);
  border-radius: var(--radius-md);
  background: var(--color-primary);
  color: var(--color-primary-text);
  font-weight: 500;
  transition: var(--transition-theme);
}

.chat__send:hover:not(:disabled) {
  background: var(--color-primary-hover);
}

.chat__send:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
