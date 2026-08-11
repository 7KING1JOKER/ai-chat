import { beforeEach, describe, expect, it } from 'vitest'

import { useConversations } from '@/composables/useConversations'
import { clearDatabase } from '@/db/index'
import { addMessage } from '@/db/message-store'

describe('useConversations', () => {
  beforeEach(async () => {
    await clearDatabase()
    const { conversations, currentConversationId, currentMessages } = useConversations()
    conversations.value = []
    currentConversationId.value = null
    currentMessages.value = []
  })

  it('createNewConversation 创建并自动选中', async () => {
    const { createNewConversation, conversations, currentConversationId } = useConversations()
    const conv = await createNewConversation()
    expect(conv.title).toBe('新对话')
    expect(conversations.value).toHaveLength(1)
    expect(currentConversationId.value).toBe(conv.id)
  })

  it('selectConversation 加载该会话消息', async () => {
    const { createNewConversation, selectConversation, currentMessages } = useConversations()
    const conv = await createNewConversation()
    await addMessage({ conversationId: conv.id, role: 'user', content: 'hello' })
    await selectConversation(conv.id)
    expect(currentMessages.value).toHaveLength(1)
    expect(currentMessages.value[0].content).toBe('hello')
  })

  it('removeConversation 移除列表并清空当前', async () => {
    const { createNewConversation, removeConversation, conversations, currentConversationId } =
      useConversations()
    const conv = await createNewConversation()
    await removeConversation(conv.id)
    expect(conversations.value).toHaveLength(0)
    expect(currentConversationId.value).toBeNull()
  })

  it('loadConversations 从 DB 恢复（模拟刷新不丢数据）', async () => {
    const { createNewConversation, loadConversations, conversations } = useConversations()
    await createNewConversation()
    // 模拟刷新：清空内存状态
    conversations.value = []
    await loadConversations()
    expect(conversations.value).toHaveLength(1)
  })

  it('currentConversation 计算属性跟随 currentConversationId', async () => {
    const { createNewConversation, currentConversation, currentConversationId } = useConversations()
    const conv = await createNewConversation()
    expect(currentConversation.value?.id).toBe(conv.id)
    currentConversationId.value = null
    expect(currentConversation.value).toBeNull()
  })
})
