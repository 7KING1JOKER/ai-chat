/**
 * 用户可配置的模型定义（阶段4.7）
 * 所有预设已联网验证 API 地址和 model ID（2026-08）。
 * 所有提供商均走 OpenAI 兼容协议，Auth 格式为 `Authorization: Bearer <key>`。
 */
export interface ModelConfig {
  id: string
  /** 显示名称 */
  name: string
  /** API 地址（完整 chat/completions endpoint） */
  apiUrl: string
  /** API Key */
  apiKey: string
  /** 发送给 API 的 model 字段值 */
  modelId: string
  /** 是否不传 temperature（Kimi K3 / DeepSeek thinking 模式 固定 temperature） */
  noTemperature?: boolean
}

/**
 * 国产主流大模型预设（2026-08 已验证）
 * 用户只需填 API Key，地址和 model ID 已预填。
 */
export const MODEL_PRESETS: Omit<ModelConfig, 'id' | 'apiKey'>[] = [
  // --- DeepSeek ---
  // 注意: deepseek-chat / deepseek-reasoner 已于 2026-07 废弃
  // V4 thinking 模式通过 reasoning_effort 参数控制，不需要单独模型
  {
    name: 'DeepSeek V4 Pro',
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    modelId: 'deepseek-v4-pro',
  },
  {
    name: 'DeepSeek V4 Flash',
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    modelId: 'deepseek-v4-flash',
  },
  // --- Kimi (Moonshot) ---
  // 文档: https://platform.kimi.ai/docs/api/chat
  // K3 固定 temperature=1.0 top_p=0.95，传其他值 400 错误
  {
    name: 'Kimi K3',
    apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
    modelId: 'kimi-k3',
    noTemperature: true,
  },
  // --- GLM (智谱) ---
  // 文档: https://docs.bigmodel.cn/
  // GLM-5.2 支持 reasoning_effort，上下文 1M
  {
    name: 'GLM-5.2 (智谱)',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelId: 'glm-5.2',
  },
  // --- 通义千问 (Qwen / DashScope) ---
  // 文档: https://help.aliyun.com/zh/model-studio/
  // 推荐 qwen-plus 均衡版; 可选 qwen-max / qwen3.6-plus / qwen3.6-flash
  {
    name: '通义千问 Qwen',
    apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    modelId: 'qwen-plus',
  },
  // --- 自定义 ---
  {
    name: '自定义',
    apiUrl: '',
    modelId: '',
  },
]
