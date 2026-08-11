import { createSSEIterator, type SSEChunk } from '@/utils/stream-reader'

export interface ChatRequest {
  conversationId: string
  messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  model: string
  temperature?: number
  maxTokens?: number
  enableReasoning?: boolean
  /** 阶段4.7: 每请求自定义 API 地址（代理优先使用） */
  apiUrl?: string
  /** 阶段4.7: 每请求自定义 API Key（代理优先使用） */
  apiKey?: string
}

/**
 * 发送聊天消息，返回 SSE 异步迭代器
 * 调用方使用 for await...of 消费流式响应
 *
 * @param signal - AbortController signal，用于中断请求
 */
export async function* streamChat(
  request: ChatRequest,
  signal?: AbortSignal,
): AsyncGenerator<SSEChunk> {
  const response = await fetch('/api/chat', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify({
      ...request,
      stream: true,
      stream_options: { include_usage: true },
    }),
    signal,
  })

  yield* createSSEIterator(response, signal)
}
