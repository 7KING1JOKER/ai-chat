# 02-SSE流式对话 · 流式解析 · SSE解析器

**对应实现方案**：§5.2 stream-reader.ts
**状态**：✅ 已实现（阶段 2.1）

---

## 一、职责
SSE 流式解析器：将 fetch Response 的 `ReadableStream` 通过 `TextDecoder` 逐行解析为类型化 `SSEChunk`（reasoning/delta/usage/done/error），以 `AsyncGenerator` 形式供消费方 `for await...of`。

## 二、实现要点
- **5 种 chunk 类型**：`SSEReasoning`（reasoner 思考过程）、`SSEDelta`（正文增量）、`SSEUsage`（精确 token）、`SSEDone`（[DONE]）、`SSEError`（HTTP/流错误）。
- **双缓冲行解析**：`TextDecoder.decode(value, {stream:true})` 追加 → `split('\n')` → 最后不完整行 `pop()` 保留到下次。
- **多协议兼容**：`delta.content || choice.message.content || parsed.output.text`（兼容 OpenAI/DeepSeek/通义千问）。
- **AbortSignal 支持**：循环每轮检测 `signal?.aborted`，触发 `reader.cancel()` + yield done。
- **错误兜底**：单行 JSON 解析失败 `try/catch continue`；HTTP 非 2xx yield error（message 以 `HTTP ` 开头）；**代理层 `{error}` 帧**（上游 fetch 失败时代理写 `data: {"error":"..."}`，200+SSE）识别 `parsed.error` -> yield error（网络类，无 `HTTP ` 前缀）。

## 三、关键代码位置
- `src/utils/stream-reader.ts:1` - SSEChunk 类型 + createSSEIterator
- `src/utils/stream-reader.spec.ts:1` - 7 单测（delta/reasoning/usage/done/error/代理{error}帧/多行拆分）

## 四、接口/类型契约
```ts
export type SSEChunk = SSEReasoning | SSEDelta | SSEUsage | SSEDone | SSEError
export async function* createSSEIterator(response: Response, signal?: AbortSignal): AsyncGenerator<SSEChunk>
```

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | spec `chunks[0].message` TS2339（联合类型未 narrow） | 直接访问 `.message` 不经判别 | cast `as SSEError` |
| 2 | 断网时收到 `data: {"error":"fetch failed"}` 却静默结束、回复为空 | 解析器只认 `choices[0].delta`，`{error}` 帧无 choices 被丢弃 | 解析到 `parsed.error` 时 yield `error` chunk |

---
*阶段2.1 回填 · 2026-08-11*
