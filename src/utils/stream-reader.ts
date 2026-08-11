/**
 * SSE 流式响应的块类型
 * - 'reasoning': deepseek-reasoner 的思考过程增量（先于正文）
 * - 'delta':     AI 回复正文的增量内容
 * - 'usage':     流式最后一帧的精确 token 用量（需 stream_options.include_usage）
 * - 'done':      流结束信号
 * - 'error':     解析或请求错误
 */
export interface SSEReasoning {
  type: 'reasoning'
  content: string
}

export interface SSEDelta {
  type: 'delta'
  content: string
}

export interface SSEUsage {
  type: 'usage'
  promptTokens: number
  completionTokens: number
}

export interface SSEDone {
  type: 'done'
}

export interface SSEError {
  type: 'error'
  message: string
}

export type SSEChunk = SSEReasoning | SSEDelta | SSEUsage | SSEDone | SSEError

/**
 * 从 fetch ReadableStream 创建 SSE 异步迭代器
 *
 * 使用方式：
 * for await (const chunk of createSSEIterator(response)) {
 *   if (chunk.type === 'reasoning') appendReasoning(chunk.content)
 *   if (chunk.type === 'delta')     appendToUI(chunk.content)
 *   if (chunk.type === 'usage')     saveAccurateTokens(chunk)
 *   if (chunk.type === 'done')      markComplete()
 * }
 */
export async function* createSSEIterator(
  response: Response,
  signal?: AbortSignal,
): AsyncGenerator<SSEChunk> {
  if (!response.ok) {
    const errorBody = await response.text().catch(() => '')
    yield {
      type: 'error',
      message: `HTTP ${response.status}: ${errorBody || response.statusText}`,
    }
    return
  }

  const reader = response.body?.getReader()
  if (!reader) {
    yield { type: 'error', message: 'ReadableStream 不支持' }
    return
  }

  const decoder = new TextDecoder()
  let buffer = ''

  try {
    while (true) {
      if (signal?.aborted) {
        reader.cancel()
        yield { type: 'done' }
        return
      }

      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || !trimmed.startsWith('data:')) continue

        const data = trimmed.slice(5).trim()
        if (data === '[DONE]') {
          yield { type: 'done' }
          return
        }

        try {
          const parsed = JSON.parse(data)

          // 代理层 fetch 上游失败时写入 { error } 帧（200+SSE，属网络类错误，区别于 HTTP 状态错误）
          if (parsed.error) {
            yield { type: 'error', message: String(parsed.error) }
            return
          }

          const choice = parsed.choices?.[0]
          const delta = choice?.delta

          // 1. 思考过程（reasoner 专属，先于正文）
          const reasoning = delta?.reasoning_content
          if (reasoning) yield { type: 'reasoning', content: reasoning }

          // 2. 正文增量（兼容 OpenAI / DeepSeek / 通义千问）
          const content =
            delta?.content || choice?.message?.content || parsed.output?.text || ''
          if (content) yield { type: 'delta', content }

          // 3. 精确用量（最后一帧，需 stream_options.include_usage）
          if (parsed.usage) {
            yield {
              type: 'usage',
              promptTokens: parsed.usage.prompt_tokens ?? 0,
              completionTokens: parsed.usage.completion_tokens ?? 0,
            }
          }
        } catch {
          continue
        }
      }
    }
  } catch (err: unknown) {
    const e = err as Error
    if (e.name === 'AbortError') {
      yield { type: 'done' }
    } else {
      yield { type: 'error', message: e.message || '流读取失败' }
    }
  } finally {
    reader.releaseLock()
  }
}
