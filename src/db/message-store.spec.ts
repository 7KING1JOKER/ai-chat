import { beforeEach, describe, expect, it } from 'vitest'

import { clearDatabase } from './index'
import { createConversation, getConversationById } from './conversation-store'
import { addMessage, deleteMessage, getMessagesByConversation, updateMessageContent } from './message-store'

async function seedConversation(id = 'c1'): Promise<void> {
  await createConversation({ id, title: '新对话', model: 'deepseek-chat', systemPrompt: '' })
}

describe('message-store', () => {
  beforeEach(async () => {
    await clearDatabase()
  })

  it('addMessage 生成 id/createdAt/tokenCount', async () => {
    await seedConversation()
    const m = await addMessage({ conversationId: 'c1', role: 'user', content: '你好世界' })
    expect(m.id).toBeTruthy()
    expect(m.tokenCount).toBeGreaterThan(0)
    expect(m.createdAt).toBeGreaterThan(0)
  })

  it('首条 user 消息自动设为会话标题', async () => {
    await seedConversation()
    const content = '这是第一条用户消息'
    await addMessage({ conversationId: 'c1', role: 'user', content })
    const c = await getConversationById('c1')
    expect(c?.title).toBe(content)
    expect(c?.messageCount).toBe(1)
  })

  it('assistant 消息不改标题', async () => {
    await seedConversation()
    await addMessage({ conversationId: 'c1', role: 'assistant', content: '回复' })
    const c = await getConversationById('c1')
    expect(c?.title).toBe('新对话')
  })

  it('getMessagesByConversation 按时间升序', async () => {
    await seedConversation()
    await addMessage({ conversationId: 'c1', role: 'user', content: 'a' })
    // 确保 createdAt 递增：同毫秒会让 createdAt 排序不确定（真实场景消息间隔远 >1ms）
    await new Promise((resolve) => setTimeout(resolve, 5))
    await addMessage({ conversationId: 'c1', role: 'assistant', content: 'b' })
    const list = await getMessagesByConversation('c1')
    expect(list).toHaveLength(2)
    expect(list[0].role).toBe('user')
    expect(list[1].role).toBe('assistant')
  })

  it('updateMessageContent 更新内容与 reasoning', async () => {
    await seedConversation()
    const m = await addMessage({ conversationId: 'c1', role: 'assistant', content: '部分' })
    await updateMessageContent(m.id, '完整内容', { reasoning: '思考过程' })
    const list = await getMessagesByConversation('c1')
    expect(list[0].content).toBe('完整内容')
    expect(list[0].reasoning).toBe('思考过程')
  })

  it('updateMessageContent 用 accurateTokens 校准 tokenCount', async () => {
    await seedConversation()
    const m = await addMessage({ conversationId: 'c1', role: 'assistant', content: '部分' })
    await updateMessageContent(m.id, '完整', { accurateTokens: { prompt: 10, completion: 2 } })
    const list = await getMessagesByConversation('c1')
    expect(list[0].tokenCount).toBe(2)
    expect(list[0].accurateTokens?.completion).toBe(2)
  })

  it('deleteMessage 删除单条', async () => {
    await seedConversation()
    const m = await addMessage({ conversationId: 'c1', role: 'user', content: 'x' })
    await deleteMessage(m.id)
    expect(await getMessagesByConversation('c1')).toHaveLength(0)
  })
})
