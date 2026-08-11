import type { Request, Response } from 'express'

import { AI_API_KEY, AI_API_URL } from './config'

/**
 * /api/chat 流式代理处理器
 * - 接收前端 POST → 转发 DeepSeek API → 逐块透传 SSE
 * - 客户端中断（点停止/关页面）→ 立即掐断上游请求
 */
export async function chatProxy(req: Request, res: Response): Promise<void> {
  const controller = new AbortController()
  // 必须监听 res 的 close（客户端断开），而非 req 的 close。
  // Node 18+ 中 req 的 'close' 在请求体读取完成时就会触发，
  // 会立即 abort 上游 fetch，导致每次请求都返回空 200。
  res.on('close', () => {
    if (!res.writableEnded) controller.abort()
  })

  try {
    const upstream = await fetch(AI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${AI_API_KEY}`,
      },
      body: JSON.stringify(req.body),
      signal: controller.signal,
    })

    if (!upstream.ok || !upstream.body) {
      const err = await upstream.text().catch(() => upstream.statusText)
      res.status(upstream.status).send(err)
      return
    }

    // 逐块透传——绝不整包缓冲（这是流式的关键）
    res.setHeader('Content-Type', 'text/event-stream')
    res.setHeader('Cache-Control', 'no-cache')
    res.setHeader('Connection', 'keep-alive')

    const reader = (upstream.body as ReadableStream<Uint8Array>).getReader()
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      res.write(Buffer.from(value))
    }
  } catch (err: unknown) {
    const e = err as Error
    if (e.name !== 'AbortError') {
      res.write(`data: ${JSON.stringify({ error: e.message })}\n\n`)
    }
  } finally {
    res.end()
  }
}
