<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'

import ChatView from '@/components/chat/ChatView.vue'
import Toast from '@/components/common/Toast.vue'
import Sidebar from '@/components/sidebar/Sidebar.vue'
import { useTheme } from '@/composables/useTheme'
import { useConversations } from '@/composables/useConversations'

// 应用主题（watch immediate 同步 <html data-theme>）
useTheme()

const { createNewConversation } = useConversations()

/** 移动端侧边栏抽屉开关 */
const sidebarOpen = ref(false)

function toggleSidebar(): void {
  sidebarOpen.value = !sidebarOpen.value
}

function closeSidebar(): void {
  sidebarOpen.value = false
}

/** 全局快捷键（阶段6.6） */
function handleKeydown(e: KeyboardEvent): void {
  // Ctrl+K → 聚焦搜索框
  if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
    e.preventDefault()
    const searchInput = document.querySelector<HTMLInputElement>('.search-bar__input')
    searchInput?.focus()
    return
  }
  // Ctrl+N → 新建会话
  if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
    e.preventDefault()
    void createNewConversation()
    return
  }
  // Escape → 关闭侧边栏（移动端）
  if (e.key === 'Escape' && sidebarOpen.value) {
    closeSidebar()
    return
  }
}

onMounted(() => window.addEventListener('keydown', handleKeydown))
onUnmounted(() => window.removeEventListener('keydown', handleKeydown))
</script>

<template>
  <div class="app-layout">
    <!-- 移动端遮罩 -->
    <div
      v-if="sidebarOpen"
      class="app-layout__overlay"
      @click="closeSidebar"
    />

    <Sidebar
      class="app-layout__sidebar"
      :class="{ 'app-layout__sidebar--open': sidebarOpen }"
      @select-conversation="closeSidebar"
    />
    <ChatView class="app-layout__main" @toggle-sidebar="toggleSidebar" />
    <Toast />
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  height: 100vh;
  width: 100%;
  overflow: hidden;
}

.app-layout__sidebar {
  width: 264px;
  flex-shrink: 0;
  border-right: 1px solid var(--color-border);
  z-index: 100;
}

.app-layout__overlay {
  display: none;
}

.app-layout__main {
  flex: 1;
  min-width: 0;
}

@media (max-width: 768px) {
  .app-layout__sidebar {
    position: fixed;
    left: 0;
    top: 0;
    height: 100vh;
    transform: translateX(-100%);
    transition: transform 0.25s ease;
  }

  .app-layout__sidebar--open {
    transform: translateX(0);
  }

  .app-layout__overlay {
    display: block;
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    z-index: 99;
  }
}
</style>
