import { beforeEach, describe, expect, it } from 'vitest'

import { DB_NAME, getDB, resetDB } from './index'

describe('db/index', () => {
  beforeEach(() => {
    resetDB()
  })

  it('应能打开数据库并返回正确名称', async () => {
    const db = await getDB()
    expect(db).toBeDefined()
    expect(db.name).toBe(DB_NAME)
  })

  it('conversations 与 messages 两个对象仓库存在', async () => {
    const db = await getDB()
    expect(db.objectStoreNames.contains('conversations')).toBe(true)
    expect(db.objectStoreNames.contains('messages')).toBe(true)
  })

  it('getDB 返回单例（多次调用同一实例）', async () => {
    const a = await getDB()
    const b = await getDB()
    expect(a).toBe(b)
  })
})
