<script setup lang="ts">
import { useDebounceFn } from '@vueuse/core'
import { ref, watch } from 'vue'

import { searchConversations } from '@/db/conversation-store'
import { useConversations } from '@/composables/useConversations'
import type { Conversation } from '@/types/conversation'

const { selectConversation } = useConversations()

const keyword = ref('')
const results = ref<Conversation[]>([])
const isSearching = ref(false)

const doSearch = useDebounceFn(async (kw: string) => {
  if (!kw.trim()) {
    results.value = []
    return
  }
  isSearching.value = true
  try {
    results.value = await searchConversations(kw.trim())
  } finally {
    isSearching.value = false
  }
}, 300)

watch(keyword, (val) => {
  void doSearch(val)
})

function handleSelect(id: string): void {
  void selectConversation(id)
  clearSearch()
}

function clearSearch(): void {
  keyword.value = ''
  results.value = []
}

/** 高亮匹配关键词 */
function highlightTitle(title: string, kw: string): string {
  if (!kw) return title
  const re = new RegExp(`(${kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi')
  return title.replace(re, '<mark>$1</mark>')
}
</script>

<template>
  <div class="search-bar">
    <div class="search-bar__input-wrapper">
      <span class="search-bar__icon">🔍</span>
      <input
        v-model="keyword"
        class="search-bar__input"
        type="text"
        placeholder="搜索对话…"
        autocomplete="off"
      />
      <button
        v-if="keyword"
        class="search-bar__clear"
        title="清除"
        @click="clearSearch"
      >
        ×
      </button>
    </div>

    <!-- 搜索结果下拉 -->
    <div v-if="results.length > 0" class="search-bar__results">
      <button
        v-for="conv in results"
        :key="conv.id"
        class="search-bar__result-item"
        @click="handleSelect(conv.id)"
      >
        <!-- eslint-disable-next-line vue/no-v-html -->
        <span class="search-bar__result-title" v-html="highlightTitle(conv.title, keyword)" />
        <span class="search-bar__result-meta">{{ conv.messageCount }} 条消息</span>
      </button>
    </div>

    <!-- 搜索无结果 -->
    <div v-else-if="keyword && !isSearching && results.length === 0" class="search-bar__empty">
      无匹配结果
    </div>
  </div>
</template>

<style scoped>
.search-bar {
  padding: var(--spacing-sm) var(--spacing-md);
  position: relative;
}

.search-bar__input-wrapper {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-xs) var(--spacing-sm);
  background: var(--color-bg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  transition: var(--transition-theme);
}

.search-bar__input-wrapper:focus-within {
  border-color: var(--color-primary);
}

.search-bar__icon {
  font-size: 13px;
  flex-shrink: 0;
}

.search-bar__input {
  flex: 1;
  min-width: 0;
  border: none;
  outline: none;
  background: none;
  color: var(--color-text-primary);
  font-size: 13px;
  font-family: inherit;
}

.search-bar__input::placeholder {
  color: var(--color-text-tertiary);
}

.search-bar__clear {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-full);
  font-size: 14px;
  color: var(--color-text-tertiary);
  line-height: 1;
}

.search-bar__clear:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.search-bar__results {
  position: absolute;
  top: 100%;
  left: var(--spacing-md);
  right: var(--spacing-md);
  max-height: 260px;
  overflow-y: auto;
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  z-index: 50;
}

.search-bar__result-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: var(--spacing-sm) var(--spacing-md);
  text-align: left;
  color: var(--color-text-primary);
  transition: var(--transition-theme);
}

.search-bar__result-item:hover {
  background: var(--color-bg-hover);
}

.search-bar__result-title {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 13px;
}

.search-bar__result-title :deep(mark) {
  background: rgba(255, 200, 0, 0.35);
  color: inherit;
  border-radius: 2px;
}

.search-bar__result-meta {
  flex-shrink: 0;
  font-size: 11px;
  color: var(--color-text-tertiary);
  margin-left: var(--spacing-sm);
}

.search-bar__empty {
  position: absolute;
  top: 100%;
  left: var(--spacing-md);
  right: var(--spacing-md);
  padding: var(--spacing-lg);
  text-align: center;
  font-size: 13px;
  color: var(--color-text-tertiary);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-md);
  z-index: 50;
}
</style>
