import type { Conversation } from '@/types/conversation'

import { getDB } from './index'

/** 获取全部会话，按 updatedAt 索引返回 */
export async function getAllConversations(): Promise<Conversation[]> {
  const db = await getDB()
  return db.getAllFromIndex('conversations', 'by-updated')
}

export async function getConversationById(id: string): Promise<Conversation | undefined> {
  const db = await getDB()
  return db.get('conversations', id)
}

/** 创建会话（调用方传 id/title/model/systemPrompt，时间戳与计数由 store 填充） */
export async function createConversation(
  data: Omit<Conversation, 'createdAt' | 'updatedAt' | 'messageCount'>,
): Promise<Conversation> {
  const db = await getDB()
  const now = Date.now()
  const conversation: Conversation = {
    ...data,
    createdAt: now,
    updatedAt: now,
    messageCount: 0,
  }
  await db.put('conversations', conversation)
  return conversation
}

/** 更新会话字段（id/createdAt 不可改，updatedAt 自动刷新） */
export async function updateConversation(
  id: string,
  data: Partial<Omit<Conversation, 'id' | 'createdAt'>>,
): Promise<void> {
  const db = await getDB()
  const existing = await db.get('conversations', id)
  if (!existing) throw new Error(`会话 ${id} 不存在`)
  await db.put('conversations', { ...existing, ...data, updatedAt: Date.now() })
}

/** 删除会话（级联删除其所有消息） */
export async function deleteConversation(id: string): Promise<void> {
  const db = await getDB()
  const messages = await db.getAllFromIndex('messages', 'by-conversation', id)
  const tx = db.transaction(['conversations', 'messages'], 'readwrite')
  await Promise.all([
    tx.objectStore('conversations').delete(id),
    ...messages.map((m) => tx.objectStore('messages').delete(m.id)),
  ])
  await tx.done
}

/**
 * 全文搜索（遍历式，对应实现方案 §5.1 Q3）
 * 命中条件：会话标题包含关键词，或其任一消息内容包含关键词
 */
export async function searchConversations(keyword: string): Promise<Conversation[]> {
  const db = await getDB()
  const kw = keyword.toLowerCase()
  const allMessages = await db.getAll('messages')
  const matchedConversationIds = new Set(
    allMessages.filter((m) => m.content.toLowerCase().includes(kw)).map((m) => m.conversationId),
  )
  const allConversations = await db.getAll('conversations')
  return allConversations.filter(
    (c) => c.title.toLowerCase().includes(kw) || matchedConversationIds.has(c.id),
  )
}
