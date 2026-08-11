import { openDB, type IDBPDatabase } from 'idb'

import type { Conversation } from '@/types/conversation'
import type { Message } from '@/types/message'

export const DB_NAME = 'ai-chat-db'
export const DB_VERSION = 1

/**
 * IndexedDB Schema（idb 类型化）
 * - conversations: 以 id 为主键，by-updated / by-title 索引
 * - messages: 以 id 为主键，by-conversation / by-content 索引
 */
export interface ChatDBSchema {
  conversations: {
    key: string
    value: Conversation
    indexes: { 'by-updated': number; 'by-title': string }
  }
  messages: {
    key: string
    value: Message
    indexes: { 'by-conversation': string; 'by-content': string }
  }
}

let dbInstance: IDBPDatabase<ChatDBSchema> | null = null

/**
 * 获取（单例）数据库实例
 * 首次调用执行 upgrade：建表 + 索引
 */
export async function getDB(): Promise<IDBPDatabase<ChatDBSchema>> {
  if (dbInstance) return dbInstance

  dbInstance = await openDB<ChatDBSchema>(DB_NAME, DB_VERSION, {
    upgrade(db) {
      // 会话表
      const conversationStore = db.createObjectStore('conversations', { keyPath: 'id' })
      conversationStore.createIndex('by-updated', 'updatedAt')
      conversationStore.createIndex('by-title', 'title')

      // 消息表
      const messageStore = db.createObjectStore('messages', { keyPath: 'id' })
      messageStore.createIndex('by-conversation', 'conversationId')
      messageStore.createIndex('by-content', 'content')
    },
  })

  return dbInstance
}

/** 关闭并清空单例（测试隔离用） */
export function resetDB(): void {
  dbInstance = null
}

/** 清空全部数据（测试隔离用，保留表结构与单例） */
export async function clearDatabase(): Promise<void> {
  const db = await getDB()
  const tx = db.transaction(['conversations', 'messages'], 'readwrite')
  await Promise.all([
    tx.objectStore('conversations').clear(),
    tx.objectStore('messages').clear(),
  ])
  await tx.done
}
