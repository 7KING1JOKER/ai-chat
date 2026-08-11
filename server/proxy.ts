import type { Request, Response } from 'express'

import { AI_API_KEY, AI_API_URL } from './config'

/**
 * /api/chat 流式代理处理器（阶段4.7 支持每请求自定义模型）
 * - 接收前端 POST → 转发 AI API → 逐块透传 SSE
 * - 客户端中断（点停止/关页面）→ 立即掐断上游请求
 * - 若请求体含 apiKey/apiUrl，优先使用；否则回退 server/.env 默认值
 */
export async function chatProxy(req: Request, res: Response): Promise<void> {
  const controller = new AbortController()
  res.on('close', () => {
    if (!res.writableEnded) controller.abort()
  })

  // 每请求自定义 API 地址/Key（阶段4.7），fallback 到 server 环境变量
  const apiUrl: string = req.body?.apiUrl || AI_API_URL
  const apiKey: string = req.body?.apiKey || AI_API_KEY

  // 构建发送给上游的 body：去除前端专有字段
  const { apiUrl: _u, apiKey: _k, ...upstreamBody } = req.body ?? {}

  try {
    const upstream = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(upstreamBody),
      signal: controller.signal,
    })

    if (!upstream.ok || !upstream.body) {
      const err = await upstream.text().catch(() => upstream.statusText)
      res.status(upstream.status).send(err)
      return
    }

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
