import { computed, ref } from 'vue'

import { createConversation, deleteConversation, getAllConversations } from '@/db/conversation-store'
import { getMessagesByConversation } from '@/db/message-store'
import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'
import { generateId } from '@/utils/id-generator'

/** 会话列表（模块级单例，多组件共享同一状态） */
const conversations = ref<Conversation[]>([])
/** 当前会话 ID */
const currentConversationId = ref<string | null>(null)
/** 当前会话消息列表 */
const currentMessages = ref<Message[]>([])

/**
 * 会话管理 composable
 * - 会话列表 / 当前会话 / 当前消息 三组响应式状态
 * - 创建/删除/切换 + DB 持久化
 * - 刷新后 loadConversations 从 IndexedDB 恢复（数据不丢失）
 */
export function useConversations() {
  const currentConversation = computed<Conversation | null>(
    () => conversations.value.find((c) => c.id === currentConversationId.value) ?? null,
  )

  /** 从 DB 加载全部会话（应用启动 / 刷新后恢复） */
  async function loadConversations(): Promise<void> {
    conversations.value = await getAllConversations()
  }

  /** 切换会话并加载其消息 */
  async function selectConversation(id: string): Promise<void> {
    currentConversationId.value = id
    currentMessages.value = []
    const msgs = await getMessagesByConversation(id)
    // 加载期间用户可能已切换到别的会话；仅当仍选中本会话时才写入消息
    if (currentConversationId.value === id) {
      currentMessages.value = msgs
    }
  }

  /** 新建会话并自动选中 */
  async function createNewConversation(
    model = 'deepseek-chat',
    systemPrompt = '',
  ): Promise<Conversation> {
    const conv = await createConversation({
      id: generateId(),
      title: '新对话',
      model,
      systemPrompt,
    })
    conversations.value.unshift(conv)
    await selectConversation(conv.id)
    return conv
  }

  /** 删除会话（store 级联删消息）；若删的是当前会话则清空 current */
  async function removeConversation(id: string): Promise<void> {
    await deleteConversation(id)
    conversations.value = conversations.value.filter((c) => c.id !== id)
    if (currentConversationId.value === id) {
      currentConversationId.value = null
      currentMessages.value = []
    }
  }

  /** 重新加载当前会话消息（发消息后刷新） */
  async function reloadCurrentMessages(): Promise<void> {
    if (currentConversationId.value) {
      currentMessages.value = await getMessagesByConversation(currentConversationId.value)
    }
  }

  return {
    conversations,
    currentConversationId,
    currentConversation,
    currentMessages,
    loadConversations,
    selectConversation,
    createNewConversation,
    removeConversation,
    reloadCurrentMessages,
  }
}
