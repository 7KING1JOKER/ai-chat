<script setup lang="ts">
import { useStorage } from '@vueuse/core'
import { computed, onMounted, ref } from 'vue'

import ModelConfigDialog from '@/components/settings/ModelConfigDialog.vue'
import type { ModelConfig } from '@/types/model-config'
import { MODEL_PRESETS } from '@/types/model-config'

/** 用户配置的模型列表 */
const configs = useStorage<ModelConfig[]>('ai-chat-model-configs', [])
/** 当前选中的模型（存 modelId） */

// 首次使用：无配置时自动预填 DeepSeek V4 Pro（apiKey 为空，走代理 fallback）
onMounted(() => {
  if (configs.value.length === 0) {
    const dsPreset = MODEL_PRESETS.find((p) => p.modelId === 'deepseek-v4-pro')
    if (dsPreset) {
      configs.value = [{
        id: crypto.randomUUID(),
        ...dsPreset,
        apiKey: '',
      }]
    }
  }
})
const modelId = useStorage<string>('ai-chat-model', 'deepseek-v4-pro')

const showDialog = ref(false)

/** 当前模型配置（可能不存在，说明尚未配置） */
const currentConfig = computed(() => configs.value.find((c) => c.modelId === modelId.value))
/** 是否有已配置的模型 */
const hasConfigs = computed(() => configs.value.length > 0)
</script>

<template>
  <div class="model-selector">
    <label class="model-selector__label">模型</label>
    <select v-if="hasConfigs" v-model="modelId" class="model-selector__select">
      <option v-for="cfg in configs" :key="cfg.id" :value="cfg.modelId">
        {{ cfg.name }}
      </option>
    </select>
    <p v-else class="model-selector__empty">尚未配置模型</p>

    <p v-if="currentConfig?.noTemperature" class="model-selector__hint">
      💡 该模型不支持 temperature
    </p>
    <p v-if="currentConfig?.apiKey" class="model-selector__hint">
      🔑 使用自定义 API Key
    </p>

    <button class="model-selector__manage-btn" @click="showDialog = true">
      管理模型…
    </button>

    <ModelConfigDialog v-if="showDialog" @close="showDialog = false" />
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

.model-selector__empty {
  font-size: 13px;
  color: var(--color-text-tertiary);
  margin: 0;
}

.model-selector__hint {
  margin: 2px 0 0;
  font-size: 11px;
  color: var(--color-text-tertiary);
  line-height: 1.4;
}

.model-selector__manage-btn {
  margin-top: var(--spacing-xs);
  font-size: 12px;
  color: var(--color-primary);
  text-align: left;
}

.model-selector__manage-btn:hover {
  text-decoration: underline;
}
</style>
