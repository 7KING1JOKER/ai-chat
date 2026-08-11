import { useStorage } from '@vueuse/core'
import { watch } from 'vue'

export type Theme = 'light' | 'dark'

/** 主题状态（模块级单例，多组件共享同一实例） */
const theme = useStorage<Theme>('ai-chat-theme', 'light')

/** 将主题应用到 <html data-theme> */
function applyTheme(value: Theme): void {
  document.documentElement.dataset.theme = value
}

/**
 * 主题管理 composable
 * - 持久化到 localStorage（@vueuse/core useStorage）
 * - watch theme 自动同步 <html data-theme>
 * - 首次调用即应用，消除手动 init
 */
export function useTheme() {
  watch(
    theme,
    (value) => applyTheme(value),
    { immediate: true },
  )

  function toggleTheme(): void {
    theme.value = theme.value === 'light' ? 'dark' : 'light'
  }

  function setTheme(value: Theme): void {
    theme.value = value
  }

  return { theme, toggleTheme, setTheme }
}
