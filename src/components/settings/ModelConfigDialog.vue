<script setup lang="ts">
import { useStorage } from '@vueuse/core'
import { computed, ref } from 'vue'

import { currentModel } from '@/composables/useChat'
import type { ModelConfig } from '@/types/model-config'
import { MODEL_PRESETS } from '@/types/model-config'

const emit = defineEmits<{ close: [] }>()

const configs = useStorage<ModelConfig[]>('ai-chat-model-configs', [])

/** 当前编辑中的配置（null = 浏览列表） */
const editing = ref<ModelConfig | null>(null)
/** 是否正在新建 */
const isNew = ref(false)
/** 显示密码 */
const showKeys = ref<Record<string, boolean>>({})

/** 已被配置占用的预设 */
const usedPresetNames = computed(() => new Set(configs.value.map((c) => c.name)))

function startAdd(): void {
  editing.value = {
    id: crypto.randomUUID(),
    name: '',
    apiUrl: '',
    apiKey: '',
    modelId: '',
  }
  isNew.value = true
}

function startEdit(cfg: ModelConfig): void {
  editing.value = { ...cfg }
  isNew.value = false
}

function applyPreset(index: number): void {
  const preset = MODEL_PRESETS[index]
  if (!preset || preset.name === '自定义') return
  editing.value = {
    id: crypto.randomUUID(),
    ...preset,
    apiKey: '',
  }
  isNew.value = true
}

function saveEdit(): void {
  if (!editing.value) return
  const cfg = editing.value
  if (!cfg.name.trim() || !cfg.apiUrl.trim() || !cfg.modelId.trim()) return

  if (isNew.value) {
    configs.value = [...configs.value, cfg]
  } else {
    configs.value = configs.value.map((c) => (c.id === cfg.id ? cfg : c))
    // 如果修改的是当前模型，确保 modelId 同步
    if (currentModel.value === cfg.modelId) {
      currentModel.value = cfg.modelId
    }
  }
  editing.value = null
}

function deleteConfig(cfg: ModelConfig): void {
  configs.value = configs.value.filter((c) => c.id !== cfg.id)
  // 如果删的是当前模型，切到第一个
  if (currentModel.value === cfg.modelId && configs.value.length > 0) {
    currentModel.value = configs.value[0].modelId
  }
}

function cancelEdit(): void {
  editing.value = null
}
</script>

<template>
  <div class="config-dialog-overlay" @click.self="emit('close')">
    <div class="config-dialog">
      <div class="config-dialog__header">
        <h2 class="config-dialog__title">管理模型</h2>
        <button class="config-dialog__close" @click="emit('close')">×</button>
      </div>

      <!-- 模型列表 -->
      <div v-if="!editing" class="config-dialog__body">
        <div v-if="configs.length === 0" class="config-dialog__empty">
          尚未配置任何模型，点击下方添加
        </div>

        <div
          v-for="cfg in configs"
          :key="cfg.id"
          class="config-item"
          :class="{ 'config-item--active': cfg.modelId === currentModel }"
        >
          <div class="config-item__info">
            <span class="config-item__name">{{ cfg.name }}</span>
            <span class="config-item__model-id">{{ cfg.modelId }}</span>
          </div>
          <div class="config-item__actions">
            <button class="config-item__btn" title="编辑" @click="startEdit(cfg)">✎</button>
            <button class="config-item__btn config-item__btn--danger" title="删除" @click="deleteConfig(cfg)">✕</button>
          </div>
        </div>

        <!-- 预设快速添加 -->
        <div class="config-dialog__presets">
          <span class="config-dialog__label">快速添加：</span>
          <div class="config-dialog__preset-list">
            <button
              v-for="(preset, i) in MODEL_PRESETS"
              :key="preset.name"
              class="config-dialog__preset-btn"
              :disabled="usedPresetNames.has(preset.name) && preset.name !== '自定义'"
              @click="applyPreset(i)"
            >
              {{ preset.name }}
            </button>
          </div>
        </div>

        <button class="config-dialog__add-btn" @click="startAdd">
          + 手动添加
        </button>
      </div>

      <!-- 编辑表单 -->
      <div v-else class="config-dialog__body">
        <div class="config-form">
          <label class="config-form__field">
            <span>名称</span>
            <input
              v-model="editing.name"
              class="config-form__input"
              placeholder="如 DeepSeek V3"
            />
          </label>
          <label class="config-form__field">
            <span>API 地址</span>
            <input
              v-model="editing.apiUrl"
              class="config-form__input"
              placeholder="https://api.xxx.com/v1/chat/completions"
            />
          </label>
          <label class="config-form__field">
            <span>API Key</span>
            <div class="config-form__key-row">
              <input
                v-model="editing.apiKey"
                class="config-form__input"
                :type="showKeys[editing.id] ? 'text' : 'password'"
                placeholder="sk-…"
              />
              <button
                class="config-form__toggle-key"
                @click="showKeys[editing.id] = !showKeys[editing.id]"
              >
                {{ showKeys[editing.id] ? '🙈' : '👁' }}
              </button>
            </div>
          </label>
          <label class="config-form__field">
            <span>Model ID</span>
            <input
              v-model="editing.modelId"
              class="config-form__input"
              placeholder="deepseek-chat"
            />
          </label>
          <label class="config-form__field config-form__field--checkbox">
            <input v-model="editing.noTemperature" type="checkbox" />
            <span>不传 temperature（如 reasoner 模型）</span>
          </label>
        </div>

        <div class="config-form__actions">
          <button class="config-form__save" @click="saveEdit">
            {{ isNew ? '添加' : '保存' }}
          </button>
          <button class="config-form__cancel" @click="cancelEdit">取消</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.config-dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 200;
}

.config-dialog {
  background: var(--color-bg-elevated);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  width: 520px;
  max-width: calc(100vw - 2rem);
  max-height: 85vh;
  display: flex;
  flex-direction: column;
  box-shadow: var(--shadow-lg, 0 8px 32px rgba(0, 0, 0, 0.2));
}

.config-dialog__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-lg);
  border-bottom: 1px solid var(--color-border);
}

.config-dialog__title {
  font-size: 16px;
  font-weight: 600;
  margin: 0;
}

.config-dialog__close {
  font-size: 20px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
}

.config-dialog__close:hover {
  background: var(--color-bg-hover);
}

.config-dialog__body {
  padding: var(--spacing-lg);
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: var(--spacing-md);
}

.config-dialog__empty {
  text-align: center;
  padding: var(--spacing-xl);
  color: var(--color-text-tertiary);
  font-size: 13px;
}

/* 模型列表项 */
.config-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.config-item--active {
  border-color: var(--color-primary);
}

.config-item__info {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.config-item__name {
  font-size: 13px;
  font-weight: 500;
}

.config-item__model-id {
  font-size: 11px;
  color: var(--color-text-tertiary);
  font-family: var(--font-mono);
}

.config-item__actions {
  display: flex;
  gap: var(--spacing-xs);
}

.config-item__btn {
  width: 26px;
  height: 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-sm);
  font-size: 14px;
  color: var(--color-text-secondary);
}

.config-item__btn:hover {
  background: var(--color-bg-hover);
}

.config-item__btn--danger:hover {
  background: var(--color-danger);
  color: #fff;
}

/* 预设 */
.config-dialog__presets {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-sm);
}

.config-dialog__label {
  font-size: 12px;
  font-weight: 600;
  color: var(--color-text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.config-dialog__preset-list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--spacing-xs);
}

.config-dialog__preset-btn {
  padding: var(--spacing-xs) var(--spacing-sm);
  font-size: 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-secondary);
  transition: var(--transition-theme);
}

.config-dialog__preset-btn:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.config-dialog__preset-btn:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.config-dialog__add-btn {
  width: 100%;
  padding: var(--spacing-sm);
  border: 1px dashed var(--color-border);
  border-radius: var(--radius-sm);
  color: var(--color-text-secondary);
  font-size: 13px;
}

.config-dialog__add-btn:hover {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

/* 编辑表单 */
.config-form {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-lg);
}

.config-form__field {
  display: flex;
  flex-direction: column;
  gap: var(--spacing-xs);
  font-size: var(--font-size-sm);
  font-weight: 500;
  color: var(--color-text-secondary);
}

.config-form__field span:first-child {
  font-size: var(--font-size-xs);
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: var(--color-text-tertiary);
  margin-bottom: 2px;
}

.config-form__field--checkbox {
  flex-direction: row;
  align-items: center;
  gap: var(--spacing-sm);
}

.config-form__input {
  padding: var(--spacing-sm) var(--spacing-md);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  color: var(--color-text-primary);
  font-family: var(--font-mono, monospace);
  font-size: 12px;
}

.config-form__input:focus {
  outline: none;
  border-color: var(--color-primary);
}

.config-form__key-row {
  display: flex;
  gap: var(--spacing-xs);
}

.config-form__key-row .config-form__input {
  flex: 1;
}

.config-form__toggle-key {
  width: 36px;
  flex-shrink: 0;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-bg);
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.config-form__actions {
  display: flex;
  gap: var(--spacing-sm);
  justify-content: flex-end;
}

.config-form__save {
  padding: var(--spacing-sm) var(--spacing-lg);
  background: var(--color-primary);
  color: var(--color-primary-text, #fff);
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
}

.config-form__cancel {
  padding: var(--spacing-sm) var(--spacing-lg);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--color-text-secondary);
}
</style>
