import { describe, expect, it } from 'vitest'
import { estimateTokenCount, estimateTokens } from './token-counter'
import type { Message } from '@/types/message'

describe('token-counter', () => {
  describe('estimateTokenCount', () => {
    it('纯中文按 ~1.5 chars/token', () => {
      const result = estimateTokenCount('你好世界')
      // 4 chars * 1.5 = 6, ceil = 6
      expect(result).toBe(6)
    })

    it('纯英文按 ~0.25 chars/token', () => {
      const result = estimateTokenCount('hello')
      // 5 chars * 0.25 = 1.25, ceil = 2
      expect(result).toBe(2)
    })

    it('中英混合', () => {
      const result = estimateTokenCount('你好world')
      // 2 CN * 1.5 + 5 EN * 0.25 = 3 + 1.25 = 4.25, ceil = 5
      expect(result).toBe(5)
    })

    it('空字符串返回 0', () => {
      expect(estimateTokenCount('')).toBe(0)
    })

    it('纯数字/符号按英文处理', () => {
      const result = estimateTokenCount('12345')
      // 5 * 0.25 = 1.25, ceil = 2
      expect(result).toBe(2)
    })

    it('代码片段', () => {
      const result = estimateTokenCount('const x = 1;')
      // 12 chars * 0.25 = 3, ceil = 3
      expect(result).toBe(3)
    })
  })

  describe('estimateTokens', () => {
    function makeMsg(overrides: Partial<Message> = {}): Message {
      return {
        id: 'test-1',
        conversationId: 'conv-1',
        role: 'user',
        content: 'hello',
        tokenCount: 5,
        createdAt: Date.now(),
        ...overrides,
      }
    }

    it('批量估算多条消息', () => {
      const msgs = [
        makeMsg({ tokenCount: 10 }),
        makeMsg({ tokenCount: 20 }),
        makeMsg({ tokenCount: 30 }),
      ]
      expect(estimateTokens(msgs)).toBe(60)
    })

    it('优先使用 accurateTokens', () => {
      const msgs = [
        makeMsg({
          tokenCount: 10,
          accurateTokens: { prompt: 100, completion: 50 },
        }),
        makeMsg({ tokenCount: 20 }),
      ]
      // 150 (accurate) + 20 (tokenCount) = 170
      expect(estimateTokens(msgs)).toBe(170)
    })

    it('accurateTokens 不含 completion 只有 prompt 也要计入', () => {
      const msgs = [
        makeMsg({
          tokenCount: 10,
          accurateTokens: { prompt: 100, completion: 0 },
        }),
      ]
      expect(estimateTokens(msgs)).toBe(100)
    })

    it('空列表返回 0', () => {
      expect(estimateTokens([])).toBe(0)
    })
  })
})
