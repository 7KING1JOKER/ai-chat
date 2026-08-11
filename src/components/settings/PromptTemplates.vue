<script setup lang="ts">
import { useStorage } from '@vueuse/core'
import { computed, ref } from 'vue'

import ModelSelector from '@/components/settings/ModelSelector.vue'

/** 内建模板 */
const PRESETS = [
  { id: '', name: '无（默认）', content: '' },
  { id: 'code', name: '代码助手', content: '你是一名经验丰富的软件工程师。回答问题时请提供清晰、可运行的代码示例，并解释关键设计决策。' },
  { id: 'writing', name: '写作助手', content: '你是一名专业的文字编辑。请帮助改进文本的清晰度、语法和风格，保持原意不变。' },
  { id: 'translate', name: '翻译助手', content: '你是一名专业翻译。请将用户输入的内容翻译为目标语言，保持语义准确、表达自然。' },
  { id: 'sql', name: 'SQL 助手', content: '你是一名数据库专家。请根据用户需求编写高效、安全的 SQL 语句，并解释查询逻辑。优先使用标准 SQL 语法，必要时标注数据库方言差异。' },
  { id: 'teacher', name: '教师/解释者', content: '你是一名耐心的教师。请用通俗易懂的方式解释复杂概念，使用类比和实例帮助理解。鼓励提问，逐步深入。' },
  { id: 'custom', name: '自定义…', content: '' },
]

/** 当前选中的模板 ID（persisted） */
const selectedId = useStorage<string>('ai-chat-system-prompt-id', '')
/** 自定义模板内容（persisted */
const customContent = useStorage<string>('ai-chat-system-prompt-custom', '')

const isCustom = computed(() => selectedId.value === 'custom')
const showEditor = ref(false)

/** 当前生效的 system prompt 文本 */
const currentPrompt = computed<string>(() => {
  if (selectedId.value === 'custom') return customContent.value
  const preset = PRESETS.find((p) => p.id === selectedId.value)
  return preset?.content ?? ''
})

defineExpose({ currentPrompt })
</script>

<template>
  <div class="prompt-templates">
    <button
      class="prompt-templates__toggle"
      :title="showEditor ? '收起设置' : '展开设置'"
      @click="showEditor = !showEditor"
    >
      ⚙️
      <span v-if="selectedId && currentPrompt" class="prompt-templates__indicator">●</span>
    </button>

    <div v-if="showEditor" class="prompt-templates__panel">
      <ModelSelector />

      <label class="prompt-templates__label">System Prompt</label>
      <select
        v-model="selectedId"
        class="prompt-templates__select"
      >
        <option
          v-for="p in PRESETS"
          :key="p.id"
          :value="p.id"
        >
          {{ p.name }}
        </option>
      </select>

      <textarea
        v-if="isCustom"
        v-model="customContent"
        class="prompt-templates__textarea"
        placeholder="输入自定义 System Prompt…"
        rows="3"
      />

      <p v-else-if="selectedId && currentPrompt" class="prompt-templates__preview">
        {{ currentPrompt }}
      </p>
    </div>
  </div>
</template>

<style scoped>
.prompt-templates {
  position: relative;
  display: flex;
  align-items: center;
}

.prompt-templates__toggle {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  padding: 0;
  font-size: 16px;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  transition: var(--transition-theme);
  line-height: 1;
}

.prompt-templates__toggle:hover {
  background: var(--color-bg-hover);
  color: var(--color-text-primary);
}

.prompt-templates__indicator {
  position: absolute;
  top: 2px;
  right: 2px;
  font-size: 8px;
  color: var(--color-primary);
}

.prompt-templates__panel {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
  padding: var(--spacing-md);
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  min-width: 260px;
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: var(--spacing-sm);
  z-index: 100;
  box-shadow: var(--shadow-md, 0 4px 12px rgba(0, 0, 0, 0.15));
}

.prompt-templates__label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.prompt-templates__select {
  padding: var(--spacing-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-size: 13px;
}

.prompt-templates__textarea {
  padding: var(--spacing-sm);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-family: var(--font-mono, monospace);
  font-size: 12px;
  resize: vertical;
  min-height: 60px;
}

.prompt-templates__preview {
  padding: var(--spacing-sm);
  background: var(--color-bg);
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.5;
  margin: 0;
}
</style>
