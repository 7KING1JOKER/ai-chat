/** 会话（一个对话窗口对应一条记录） */
export interface Conversation {
  id: string
  title: string
  /** 当前会话使用的模型，如 deepseek-chat / deepseek-reasoner */
  model: string
  /** System Prompt（自定义 AI 角色） */
  systemPrompt: string
  createdAt: number
  updatedAt: number
  /** 消息计数（冗余字段，避免每次 count 查询） */
  messageCount: number
}
