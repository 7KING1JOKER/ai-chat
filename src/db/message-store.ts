import type { AccurateTokens, Message } from '@/types/message'

import { getDB } from './index'

/** 按会话获取消息，按 createdAt 升序 */
export async function getMessagesByConversation(conversationId: string): Promise<Message[]> {
  const db = await getDB()
  const messages = await db.getAllFromIndex('messages', 'by-conversation', conversationId)
  return messages.sort((a, b) => a.createdAt - b.createdAt)
}

/** 添加消息（id/createdAt/tokenCount 由 store 生成；首条 user 消息自动设为会话标题） */
export async function addMessage(
  data: Omit<Message, 'id' | 'createdAt' | 'tokenCount'>,
): Promise<Message> {
  const db = await getDB()
  const message: Message = {
    ...data,
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    tokenCount: estimateTokenCount(data.content),
  }
  await db.put('messages', message)

  // 更新会话消息计数与更新时间
  const conversation = await db.get('conversations', data.conversationId)
  if (conversation) {
    const shouldUpdateTitle = conversation.messageCount === 0 && data.role === 'user'
    await db.put('conversations', {
      ...conversation,
      messageCount: conversation.messageCount + 1,
      updatedAt: Date.now(),
      ...(shouldUpdateTitle ? { title: data.content.slice(0, 50) } : {}),
    })
  }

  return message
}

/** 更新消息内容（流式结束后落库；可附带 reasoning / 精确 token） */
export async function updateMessageContent(
  id: string,
  content: string,
  extra?: { reasoning?: string; accurateTokens?: AccurateTokens },
): Promise<void> {
  const db = await getDB()
  const existing = await db.get('messages', id)
  if (!existing) return
  await db.put('messages', {
    ...existing,
    content,
    reasoning: extra?.reasoning ?? existing.reasoning,
    accurateTokens: extra?.accurateTokens ?? existing.accurateTokens,
    tokenCount: extra?.accurateTokens?.completion || estimateTokenCount(content),
  })
}

/** 删除单条消息 */
export async function deleteMessage(id: string): Promise<void> {
  const db = await getDB()
  await db.delete('messages', id)
}

/**
 * Token 估算（简化版，阶段3 抽到 utils/token-counter.ts 增强）
 * 中文 ~1.5 字符/token，英文/数字 ~4 字符/token
 */
function estimateTokenCount(text: string): number {
  let tokens = 0
  for (const char of text) {
    if (/[一-鿿]/.test(char)) {
      tokens += 1.5
    } else {
      tokens += 0.25
    }
  }
  return Math.ceil(tokens)
}
