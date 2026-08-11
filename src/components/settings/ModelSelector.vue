<script setup lang="ts">
import { useStorage } from '@vueuse/core'
import { computed } from 'vue'

interface ModelOption {
  id: string
  name: string
  desc: string
  noTemperature?: boolean
}

const MODELS: ModelOption[] = [
  { id: 'deepseek-chat', name: 'DeepSeek V3', desc: '通用对话模型' },
  { id: 'deepseek-reasoner', name: 'DeepSeek R1', desc: '推理增强 · 思考过程可见', noTemperature: true },
]

/** 当前模型 id（持久化到 localStorage） */
const modelId = useStorage<string>('ai-chat-model', 'deepseek-chat')

const currentModel = computed(() => MODELS.find((m) => m.id === modelId.value))
</script>

<template>
  <div class="model-selector">
    <label class="model-selector__label">模型</label>
    <select v-model="modelId" class="model-selector__select">
      <option v-for="m in MODELS" :key="m.id" :value="m.id">
        {{ m.name }}
      </option>
    </select>
    <p v-if="currentModel?.noTemperature" class="model-selector__hint">
      💡 该模型不支持 temperature 参数，思考过程将在对话中展示
    </p>
  </div>
</template>

<style scoped>
.model-selector {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.model-selector__label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.model-selector__select {
  padding: var(--spacing-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-size: 13px;
}

.model-selector__hint {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--color-text-tertiary);
  line-height: 1.4;
}
</style>
