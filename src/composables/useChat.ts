import { computed, ref, shallowRef, triggerRef } from 'vue'
import { useStorage } from '@vueuse/core'

import { streamChat } from '@/api/chat'
import { updateConversation } from '@/db/conversation-store'
import { addMessage, updateMessageContent } from '@/db/message-store'
import type { ModelConfig } from '@/types/model-config'
import type { Message } from '@/types/message'
import { estimateTokenCount, estimateTokens } from '@/utils/token-counter'

/** 当前选中模型（模块级单例，ModelSelector 共享同一 ref） */
export const currentModel = useStorage<string>('ai-chat-model', 'deepseek-v4-pro')

/**
 * 核心对话 composable（对应实现方案 §5.3）
 * - 发送消息 / SSE 流式接收 / 中断 / 落库
 * - 滑动窗口裁剪与 regenerate 阶段3 实现
 */
export function useChat() {
  // ========== 状态 ==========
  const conversationId = ref<string>('')
  const messages = shallowRef<Message[]>([])
  const isLoading = ref(false)
  const abortController = shallowRef<AbortController | null>(null)
  // 模块级单例：ModelSelector 需共享同一个 ref 实例（否则选模型不同步）
  const modelConfigs = useStorage<ModelConfig[]>('ai-chat-model-configs', [])
  /** 当前模型的 API 配置 */
  const currentModelConfig = computed(() =>
    modelConfigs.value.find((m) => m.modelId === currentModel.value),
  )
  /** 是否已配置至少一个可用模型 */
  const hasModel = computed(() => modelConfigs.value.length > 0)

  // ========== 设置会话（外部 useConversations 调用） ==========
  function setConversation(id: string, msgs: Message[]): void {
    // 切换会话时若正在生成，先中断（避免旧流占用 isLoading、浪费 token）
    if (isLoading.value) stopGenerating()
    conversationId.value = id
    messages.value = msgs
  }

  // ========== 滑动窗口裁剪（阶段3：§5.3） ==========
  /** DeepSeek V3 默认上下文窗口（token 上限） */
  const MAX_CONTEXT_TOKENS = 8_000

  /**
   * 滑动窗口裁剪：当累计 Token 超过限制时，从最早的消息对开始移除
   * 始终保留 system prompt（role === 'system'）
   */
  function trimContext(msgs: Message[]): Message[] {
    let tokens = estimateTokens(msgs)

    // 找到第一条非 system 消息（修剪起点）
    let trimStart = msgs.findIndex((m) => m.role !== 'system')
    if (trimStart === -1) trimStart = 0

    while (tokens > MAX_CONTEXT_TOKENS && trimStart < msgs.length - 1) {
      const removed = msgs[trimStart]
      tokens -= removed.accurateTokens
        ? removed.accurateTokens.prompt + removed.accurateTokens.completion
        : (removed.tokenCount || estimateTokenCount(removed.content))
      trimStart++
    }

    // 保留至少一条已修剪消息作为上下文缓冲
    return msgs.slice(Math.max(0, trimStart - 1))
  }

  // ========== 发送消息 ==========
  async function sendMessage(content: string, systemPrompt?: string): Promise<void> {
    if (!content.trim() || isLoading.value || !conversationId.value) return

    // 1. 添加用户消息（store 生成 id/tokenCount）
    const userMsg = await addMessage({
      conversationId: conversationId.value,
      role: 'user',
      content: content.trim(),
    })
    messages.value = [...messages.value, userMsg]

    // 2. 创建 AI 回复占位消息
    const assistantMsg = await addMessage({
      conversationId: conversationId.value,
      role: 'assistant',
      content: '',
    })
    messages.value = [...messages.value, assistantMsg]

    // 3. 创建 AbortController（上下文在重试循环内按需重建）
    abortController.value = new AbortController()
    isLoading.value = true

    let fullContent = ''
    let fullReasoning = ''
    let accurateTokens: { prompt: number; completion: number } | undefined

    const patchAssistant = (patch: Partial<Message>): void => {
      const idx = messages.value.findIndex((m) => m.id === assistantMsg.id)
      if (idx !== -1) {
        // shallowRef 不深层追踪数组元素，原地替换后必须 triggerRef 才能触发渲染
        messages.value[idx] = { ...messages.value[idx], ...patch }
        triggerRef(messages)
      }
    }

    // 断线重连：指数退避（2s→4s→8s，最多 3 次重试，实现方案 §7 Q2）
    const MAX_RETRIES = 3
    const BACKOFF_MS = [2000, 4000, 8000]

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      if (abortController.value?.signal.aborted) break

      // 每次重试重建上下文
      // 首先滑动窗口裁剪超限旧消息（始终保留 system prompt，再裁剪最早的消息对）
      const sliced = messages.value.slice(0, -1) // 排除最后的 assistant 占位
      const trimmed = trimContext(sliced)
      const ctx = [
        ...(systemPrompt ? [{ role: 'system' as const, content: systemPrompt }] : []),
        ...trimmed.map((m) => ({
          role: m.role as 'user' | 'assistant',
          content: m.content,
        })),
      ]

      try {
        for await (const chunk of streamChat(
          {
            conversationId: conversationId.value,
            messages: ctx,
            model: currentModel.value,
            ...(currentModelConfig.value?.apiUrl ? { apiUrl: currentModelConfig.value.apiUrl } : {}),
            ...(currentModelConfig.value?.apiKey ? { apiKey: currentModelConfig.value.apiKey } : {}),
          },
          abortController.value.signal,
        )) {
          if (chunk.type === 'reasoning') {
            fullReasoning += chunk.content
            patchAssistant({ reasoning: fullReasoning })
          }
          if (chunk.type === 'delta') {
            fullContent += chunk.content
            patchAssistant({ content: fullContent })
          }
          if (chunk.type === 'usage') {
            accurateTokens = { prompt: chunk.promptTokens, completion: chunk.completionTokens }
          }
          if (chunk.type === 'error') {
            // HTTP 状态错误（鉴权/参数/限流，message 以 "HTTP " 开头）不可恢复，直接提示
            if (chunk.message.startsWith('HTTP ')) {
              patchAssistant({ content: `❌ 错误：${chunk.message}` })
              break
            }
            // 网络类错误（断网/上游不可达）-> 抛出，进入 catch 的指数退避重连
            throw new Error(chunk.message)
          }
          if (chunk.type === 'done') break
        }

        if (accurateTokens) patchAssistant({ accurateTokens })
        break // 成功，跳出重试循环
      } catch (err: unknown) {
        const e = err as Error
        if (e.name === 'AbortError') break // 用户主动停止
        if (attempt >= MAX_RETRIES) {
          patchAssistant({
            content: `${fullContent}\n\n❌ 连接失败（已重试${MAX_RETRIES}次）：${e.message}`,
          })
          break
        }
        const delay = BACKOFF_MS[attempt]
        patchAssistant({
          content: `${fullContent}\n\n⏳ 连接断开，${delay / 1000}s 后重试（${attempt + 1}/${MAX_RETRIES}）…`,
        })
        await new Promise((resolve) => setTimeout(resolve, delay))
        // 重试从头生成：丢弃上次未完成片段，避免新旧内容拼接错乱
        fullContent = ''
        fullReasoning = ''
        accurateTokens = undefined
        abortController.value = new AbortController()
      }
    }

    isLoading.value = false
    abortController.value = null

    // 落库：完整回复（含 reasoning / 精确 token）
    const finalMsg = messages.value.find((m) => m.id === assistantMsg.id)
    if (finalMsg) {
      await updateMessageContent(assistantMsg.id, finalMsg.content, {
        reasoning: finalMsg.reasoning,
        accurateTokens: finalMsg.accurateTokens,
      })
      // 同步内存中的 tokenCount（DB 已写，UI 需显示）
      if (accurateTokens) patchAssistant({ tokenCount: accurateTokens.completion })
      await updateConversation(conversationId.value, {
        updatedAt: Date.now(),
        messageCount: messages.value.length,
      })

      // 阶段4: UI 消息列表上限裁剪
      trimUIMessages()
    }
  }

  /** UI 消息列表上限 500 条，超出时移除最早的非 system 消息对 */
  function trimUIMessages(): void {
    const MAX_UI_MESSAGES = 500
    if (messages.value.length <= MAX_UI_MESSAGES) return
    const excess = messages.value.length - MAX_UI_MESSAGES
    let start = messages.value.findIndex((m) => m.role !== 'system')
    if (start === -1) start = 0
    const end = Math.min(start + excess, messages.value.length - 1)
    messages.value = messages.value.slice(end)
  }

  // ========== 停止生成 ==========
  function stopGenerating(): void {
    abortController.value?.abort()
  }

  // ========== 消息数量 ==========
  // userMsg + assistantMsg 各 call addMessage 两次，需校准
  // 阶段3 实现 regenerate  + trimContext 滑动窗口

  return {
    conversationId,
    messages,
    isLoading,
    currentModel,
    hasModel,
    setConversation,
    sendMessage,
    stopGenerating,
  }
}
