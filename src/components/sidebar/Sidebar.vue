<script setup lang="ts">
import { onMounted } from 'vue'

import SearchBar from '@/components/sidebar/SearchBar.vue'
import { useConversations } from '@/composables/useConversations'
import { useTheme } from '@/composables/useTheme'
import { formatRelativeTime } from '@/utils/time'

const emit = defineEmits<{ selectConversation: [] }>()

const { theme, toggleTheme } = useTheme()
const {
  conversations,
  currentConversationId,
  loadConversations,
  createNewConversation,
  selectConversation,
  removeConversation,
} = useConversations()

onMounted(() => {
  void loadConversations()
})

async function handleNew(): Promise<void> {
  await createNewConversation()
}

async function handleRemove(id: string, e: Event): Promise<void> {
  e.stopPropagation()
  await removeConversation(id)
}
</script>

<template>
  <aside class="sidebar">
    <header class="sidebar__header">
      <span class="sidebar__logo">AI Chat</span>
      <button class="sidebar__new-btn" title="新建会话" @click="handleNew">+</button>
    </header>

    <SearchBar />

    <nav class="sidebar__list">
      <div v-if="conversations.length === 0" class="sidebar__empty">
        <span class="sidebar__empty-text">暂无会话，点击 + 新建</span>
      </div>
      <button
        v-for="conv in conversations"
        :key="conv.id"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': conv.id === currentConversationId }"
        :title="conv.title"
        @click="selectConversation(conv.id); emit('selectConversation')"
      >
        <span class="sidebar__item-title">{{ conv.title }}</span>
        <span class="sidebar__item-time">{{ formatRelativeTime(conv.updatedAt) }}</span>
        <span
          class="sidebar__item-remove"
          title="删除会话"
          role="button"
          @click="handleRemove(conv.id, $event)"
        >
          ×
        </span>
      </button>
    </nav>

    <footer class="sidebar__footer">
      <button class="sidebar__theme-btn" @click="toggleTheme">
        <span>{{ theme === 'light' ? '🌙' : '☀️' }}</span>
        <span>{{ theme === 'light' ? '暗色模式' : '亮色模式' }}</span>
      </button>
    </footer>
  </aside>
</template>

<style scoped>
.sidebar {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: var(--color-bg-sidebar);
  transition: var(--transition-theme);
  position: relative;
}

.sidebar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--spacing-lg);
  height: 52px;
  border-bottom: 1px solid var(--color-border);
}

.sidebar__logo {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text-primary);
}

.sidebar__new-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 20px;
  line-height: 1;
  color: var(--color-text-secondary);
  transition: var(--transition-theme);
}

.sidebar__new-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.sidebar__list {
  flex: 1;
  overflow-y: auto;
  padding: var(--spacing-sm);
  padding-bottom: calc(var(--spacing-sm) + 48px); /* footer 高度 */
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.sidebar__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 100%;
  min-height: 120px;
}

.sidebar__empty-text {
  color: var(--color-text-tertiary);
  font-size: 13px;
}

.sidebar__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--spacing-sm);
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  border: none;
  border-radius: var(--radius-md);
  text-align: left;
  color: var(--color-text-secondary);
  font-weight: 450;
  transition: var(--transition-theme);
}

.sidebar__item:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.sidebar__item--active {
  background: var(--color-primary);
  color: var(--color-primary-text);
  font-weight: 500;
}

.sidebar__item-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.sidebar__item-time {
  flex-shrink: 0;
  font-size: 10px;
  color: var(--color-text-tertiary);
  margin-right: var(--spacing-xs);
}

.sidebar__item-remove {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: none;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  font-size: 16px;
  line-height: 1;
  color: var(--color-text-tertiary);
}

.sidebar__item:hover .sidebar__item-remove,
.sidebar__item--active .sidebar__item-time,
.sidebar__item--active .sidebar__item-remove { color: rgba(255,255,255,0.7); }

.sidebar__item--active .sidebar__item-remove:hover { background: rgba(255,255,255,0.2); color: #fff; }

.sidebar__item--active .sidebar__item-remove {
  display: flex;
}

.sidebar__item-remove:hover {
  background: var(--color-danger);
  color: #fff;
}

.sidebar__footer {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  height: 48px;
  padding: 0 var(--spacing-md);
  border-top: 1px solid var(--color-border);
  background: var(--color-bg-sidebar);
}

.sidebar__theme-btn {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transition: var(--transition-theme);
}

.sidebar__theme-btn:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}
</style>
