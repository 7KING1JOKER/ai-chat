import { ref } from 'vue'

type ToastType = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  message: string
  type: ToastType
}

/** 模块级单例状态 */
export const toasts = ref<ToastItem[]>([])
let nextId = 0

/** 全局调用：显示 Toast，2.2s 后自动消失 */
export function showToast(message: string, type: ToastType = 'info'): void {
  const id = nextId++
  toasts.value = [...toasts.value, { id, message, type }]
  setTimeout(() => {
    toasts.value = toasts.value.filter((t) => t.id !== id)
  }, 2200)
}
