export type MessageRole = 'user' | 'assistant' | 'system'

/** API usage 字段校准后的精确 token 用量（流式最后一帧回传） */
export interface AccurateTokens {
  prompt: number
  completion: number
}

/** 单条消息 */
export interface Message {
  id: string
  conversationId: string
  role: MessageRole
  content: string
  /** deepseek-reasoner 的思考过程（仅 assistant，先于 content 流式输出） */
  reasoning?: string
  /** token 估算值（无 accurateTokens 时使用） */
  tokenCount: number
  /** API 精确 token 值（有则优先于 tokenCount） */
  accurateTokens?: AccurateTokens
  createdAt: number
}
