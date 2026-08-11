import { existsSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

import express from 'express'

import { PORT } from './config'
import { chatProxy } from './proxy'

const app = express()
app.use(express.json({ limit: '2mb' }))

// API 代理路由（前端 /api/chat → DeepSeek API）
app.post('/api/chat', chatProxy)

// 生产环境：托管前端静态产物 + SPA fallback
const __dirname = dirname(fileURLToPath(import.meta.url))
const staticDir = join(__dirname, '..', 'dist')
if (existsSync(staticDir)) {
  app.use(express.static(staticDir))
  // SPA fallback：非 /api 非静态请求返回 index.html（Express 5 不支持 '*', 用 catch-all middleware）
  app.use((_req, res) => res.sendFile(join(staticDir, 'index.html')))
}

app.listen(PORT, () => {
  console.log(`ai-chat proxy listening on http://localhost:${PORT}`)
})
