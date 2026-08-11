/**
 * Token 估算（启发式，阶段3 增强）
 * 中文 ~1.5 字符/token，英文/数字 ~4 字符/token
 * 阶段2 从 message-store 内联抽出，供 useChat 共享（阶段3 精确校准）
 */
export function estimateTokenCount(text: string): number {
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
