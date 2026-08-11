import { describe, expect, it } from 'vitest'
import { createSSEIterator, type SSEError } from './stream-reader'

function mockResponse(body: string, status = 200): Response {
  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(new TextEncoder().encode(body))
      controller.close()
    },
  })
  return new Response(stream, { status })
}

describe('stream-reader', () => {
  it('解析 delta chunk（正文增量）', async () => {
    const body = 'data: {"choices":[{"delta":{"content":"你好"}}]}\n\n'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body))) chunks.push(c)
    expect(chunks).toHaveLength(1)
    expect(chunks[0]).toMatchObject({ type: 'delta', content: '你好' })
  })

  it('解析 reasoning chunk（reasoner 思考过程）', async () => {
    const body = 'data: {"choices":[{"delta":{"reasoning_content":"思考中..."}}]}\n\n'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body))) chunks.push(c)
    expect(chunks[0]).toMatchObject({ type: 'reasoning', content: '思考中...' })
  })

  it('解析 usage chunk（精确 token 用量）', async () => {
    const body =
      'data: {"choices":[{"delta":{"content":"hi"}}],"usage":{"prompt_tokens":10,"completion_tokens":5}}\n\n'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body))) chunks.push(c)
    const usage = chunks.find((c) => c.type === 'usage')
    expect(usage).toMatchObject({ type: 'usage', promptTokens: 10, completionTokens: 5 })
    const delta = chunks.find((c) => c.type === 'delta')
    expect(delta).toMatchObject({ content: 'hi' })
  })

  it('解析 [DONE] 结束信号', async () => {
    const body = 'data: [DONE]\n\n'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body))) chunks.push(c)
    expect(chunks).toHaveLength(1)
    expect(chunks[0].type).toBe('done')
  })

  it('HTTP 错误返回 error chunk', async () => {
    const body = '{"error":"Unauthorized"}'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body, 401))) chunks.push(c)
    expect(chunks[0].type).toBe('error')
    expect((chunks[0] as SSEError).message).toContain('401')
  })

  it('代理层 {error} 帧（200+SSE，断网场景）返回 error chunk', async () => {
    const body = 'data: {"error":"fetch failed"}\n\n'
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body, 200))) chunks.push(c)
    expect(chunks).toHaveLength(1)
    expect(chunks[0].type).toBe('error')
    expect((chunks[0] as SSEError).message).toBe('fetch failed')
  })

  it('多行 SSE 正确拆分', async () => {
    const body = [
      'data: {"choices":[{"delta":{"content":"a"}}]}\n\n',
      'data: {"choices":[{"delta":{"content":"b"}}]}\n\n',
      'data: [DONE]\n\n',
    ].join('')
    const chunks = []
    for await (const c of createSSEIterator(mockResponse(body))) chunks.push(c)
    expect(chunks).toHaveLength(3)
    expect(chunks[0]).toMatchObject({ type: 'delta', content: 'a' })
    expect(chunks[1]).toMatchObject({ type: 'delta', content: 'b' })
    expect(chunks[2].type).toBe('done')
  })
})
