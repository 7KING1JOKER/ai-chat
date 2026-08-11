<script setup lang="ts">
import ChatView from '@/components/chat/ChatView.vue'
import Sidebar from '@/components/sidebar/Sidebar.vue'
import { useTheme } from '@/composables/useTheme'

// 应用主题（watch immediate 同步 <html data-theme>）
useTheme()
</script>

<template>
  <div class="app-layout">
    <Sidebar class="app-layout__sidebar" />
    <ChatView class="app-layout__main" />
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
}

.app-layout__main {
  flex: 1;
  min-width: 0;
}
</style>
