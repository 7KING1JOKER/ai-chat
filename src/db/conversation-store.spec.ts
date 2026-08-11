import type { Conversation } from '@/types/conversation'
import { beforeEach, describe, expect, it } from 'vitest'

import { addMessage, getMessagesByConversation } from './message-store'
import {
  createConversation,
  deleteConversation,
  getAllConversations,
  getConversationById,
  searchConversations,
  updateConversation,
} from './conversation-store'
import { clearDatabase } from './index'

async function seed(title: string, id: string): Promise<Conversation> {
  return createConversation({ id, title, model: 'deepseek-chat', systemPrompt: '' })
}

describe('conversation-store', () => {
  beforeEach(async () => {
    await clearDatabase()
  })

  it('createConversation 填充时间戳与计数', async () => {
    const c = await seed('你好', 'c1')
    expect(c.id).toBe('c1')
    expect(c.messageCount).toBe(0)
    expect(c.createdAt).toBeGreaterThan(0)
    expect(c.updatedAt).toBe(c.createdAt)
  })

  it('getAllConversations 返回全部', async () => {
    await seed('A', 'c1')
    await seed('B', 'c2')
    expect(await getAllConversations()).toHaveLength(2)
  })

  it('getConversationById 命中/未命中', async () => {
    await seed('A', 'c1')
    expect((await getConversationById('c1'))?.title).toBe('A')
    expect(await getConversationById('nope')).toBeUndefined()
  })

  it('updateConversation 更新字段并刷新 updatedAt', async () => {
    await seed('A', 'c1')
    await updateConversation('c1', { title: 'B' })
    const c = await getConversationById('c1')
    expect(c?.title).toBe('B')
    expect(c?.updatedAt).toBeGreaterThanOrEqual(c!.createdAt)
  })

  it('updateConversation 不存在则抛错', async () => {
    await expect(updateConversation('nope', { title: 'x' })).rejects.toThrow()
  })

  it('deleteConversation 级联删除消息', async () => {
    await seed('A', 'c1')
    await addMessage({ conversationId: 'c1', role: 'user', content: 'hi' })
    await deleteConversation('c1')
    expect(await getConversationById('c1')).toBeUndefined()
    expect(await getMessagesByConversation('c1')).toHaveLength(0)
  })

  it('searchConversations 按标题命中', async () => {
    await seed('Vue3 教程', 'c1')
    await seed('React 笔记', 'c2')
    const r = await searchConversations('vue')
    expect(r).toHaveLength(1)
    expect(r[0].title).toBe('Vue3 教程')
  })
})
