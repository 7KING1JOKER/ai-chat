# 02-SSE流式对话 · 后端代理 · Node流式转发

**对应实现方案**：§5.2 Node.js 代理（server/index.ts ~45 行 + server/proxy.ts）
**状态**：✅ 已实现（阶段 2.2）

---

## 一、职责
Node.js + Express 5 代理服务：接收前端 `/api/chat` POST → `fetch` 转发 DeepSeek API → `ReadableStream` 逐块透传 SS → 客户端中断立即掐断上游。生产环境同时托管 Vite 构建产物（多阶段 Docker 的单容器架构，§5.6）。

## 二、实现要点
- **三层分离**：`config.ts`（`dotenv/config` + 环境变量）、`proxy.ts`（`chatProxy` handler）、`index.ts`（Express app + SPA fallback）。
- **流式透传关键**：`res.setHeader('Content-Type','text/event-stream')` + 循环 `reader.read()` → `res.write(Buffer.from(value))`；**禁止整包缓冲**（`res.send`/`res.json`）。
- **上游中断**：`res.on('close', ...)` 检测客户端断开 → `controller.abort()` 取消上游 fetch，避免继续计费。
- **Express 5 踩坑**：`app.get('*')` 不兼容 path-to-regexp v8 → 改用 `app.use(fn)` catch-all middleware。

## 三、关键代码位置
- `server/index.ts:1` - Express 入口
- `server/proxy.ts:1` - chatProxy handler
- `server/config.ts:1` - 环境变量读取

## 四、接口/类型契约
```
POST /api/chat
Content-Type: application/json
Body: { messages, model, stream:true, stream_options:{include_usage:true} ... }
→ SSE text/event-stream chunked response
```

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | `PathError: Missing parameter name at index 1: *` | Express 5 的 path-to-regexp v8 不支持 `'*'` 通配符 | `app.get('*')` → `app.use(fn)` catch-all |
| 2 | `pnpm --filter server` 无匹配 | filter 需用 package name 或 `cd server` | 直接用 `cd server && npx tsx` |
| 3 | 代理恒返回 `200` 空 body、无 `text/event-stream` 头、~17ms | `req.on('close')` 在请求体读取完成时即触发（Node 18+ 语义），立刻 `abort()` 上游 fetch，AbortError 被 catch 吞掉 | 改监听 `res.on('close')`（响应连接断开才是"客户端离开"语义） |

---
*阶段2.2 回填 · 2026-08-11*
