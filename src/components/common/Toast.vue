<script setup lang="ts">
/**
 * 全局 Toast 通知（阶段6.3）
 * 任意组件通过 `import { showToast } from '@/components/common/toast'` 调用
 */
import { toasts } from '@/components/common/toast'
</script>

<template>
  <Teleport to="body">
    <div class="toast-container">
      <TransitionGroup name="toast">
        <div
          v-for="t in toasts"
          :key="t.id"
          class="toast"
          :class="`toast--${t.type}`"
        >
          <span class="toast__icon">
            {{ t.type === 'success' ? '✓' : t.type === 'error' ? '✕' : 'ℹ' }}
          </span>
          {{ t.message }}
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

<style scoped>
.toast-container {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}

.toast {
  display: flex;
  align-items: center;
  gap: var(--spacing-sm);
  padding: var(--spacing-sm) var(--spacing-lg);
  border-radius: var(--radius-full);
  font-size: 13px;
  font-weight: 500;
  color: #fff;
  pointer-events: auto;
  box-shadow: var(--shadow-md);
  white-space: nowrap;
}

.toast__icon {
  font-size: 14px;
  font-weight: 700;
}

.toast--success { background: var(--color-success); }
.toast--error   { background: var(--color-danger); }
.toast--info     { background: var(--color-text-secondary); }

/* TransitionGroup 动画 */
.toast-enter-active { transition: all 0.25s ease-out; }
.toast-leave-active { transition: all 0.2s ease-in; }
.toast-enter-from   { opacity: 0; transform: translateY(12px); }
.toast-leave-to      { opacity: 0; transform: translateY(-8px); }
</style>
