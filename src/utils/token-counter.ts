import type { Message } from '@/types/message'

/** 中文字符每 token 的近似字符数（~1.5 chars/token） */
export const TOKENS_PER_CHAR_CN = 1.5
/** 英文/数字/符号每 token 的近似字符数（~0.25 chars/token 即 ~4 chars/token） */
export const TOKENS_PER_CHAR_EN = 0.25

/** 中文 Unicode 范围（简繁体） */
const CN_RE = /[一-鿿㐀-䶿]/

/**
 * 单条消息的启发式 Token 估算
 * 中文 ~1.5 字符/token，英文/数字 ~4 字符/token
 * 阶段2 提供基础版，阶段3 增强导出常量 + 批量 + 精确校准
 */
export function estimateTokenCount(text: string): number {
  let tokens = 0
  for (const char of text) {
    if (CN_RE.test(char)) {
      tokens += TOKENS_PER_CHAR_CN
    } else {
      tokens += TOKENS_PER_CHAR_EN
    }
  }
  return Math.ceil(tokens)
}

/**
 * 批量估算消息列表 Token（跳过已有 accurateTokens 的消息）
 * accurateTokens 存在时优先使用真实值（API 返回的精确 token 数）
 */
export function estimateTokens(messages: Message[]): number {
  return messages.reduce((sum, m) => {
    if (m.accurateTokens) {
      // 准确值优先（含 prompt + completion）
      return sum + m.accurateTokens.prompt + m.accurateTokens.completion
    }
    return sum + (m.tokenCount || estimateTokenCount(m.content))
  }, 0)
}

/**
 * 从 localStorage 读取 Token 估算校准系数
 * 校准系数 = API 返回的 usage.prompt_tokens / 启发式估算值
 * 用于在后续请求中修正启发式估算的偏差
 */
export function getCalibrationFactor(): number {
  try {
    const stored = localStorage.getItem('ai-chat-calibration-factor')
    return stored ? parseFloat(stored) : 1.0
  } catch {
    return 1.0
  }
}

/**
 * 保存 Token 估算校准系数
 * 在 useChat usage chunk 处理完成后调用
 */
export function saveCalibrationFactor(factor: number): void {
  try {
    localStorage.setItem('ai-chat-calibration-factor', String(factor))
  } catch {
    // localStorage 不可用或无空间，静默失败
  }
}
