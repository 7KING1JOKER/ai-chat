/**
 * 用户可配置的模型定义（阶段4.7）
 * 所有预设已联网验证 API 地址和 model ID（2026-08）。
 * 所有提供商均走 OpenAI 兼容协议，Auth 格式为 `Authorization: Bearer <key>`。
 */
export interface ModelConfig {
  id: string
  /** 显示名称，如 "DeepSeek V3" */
  name: string
  /** API 地址（完整 chat/completions endpoint） */
  apiUrl: string
  /** API Key（明文存储在 localStorage，仅前端+代理使用） */
  apiKey: string
  /** 发送给 API 的 model 字段值，如 "deepseek-chat" */
  modelId: string
  /** 是否不传 temperature（如 reasoner 模型） */
  noTemperature?: boolean
}

/**
 * 国产主流大模型预设（已验证）
 * 用户只需填 API Key，地址和 model ID 已预填。
 * 也可在弹窗中修改 model ID（如切换同平台的其他模型）。
 */
export const MODEL_PRESETS: Omit<ModelConfig, 'id' | 'apiKey'>[] = [
  // --- DeepSeek ---
  {
    name: 'DeepSeek V3',
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    modelId: 'deepseek-chat',
  },
  {
    name: 'DeepSeek R1',
    apiUrl: 'https://api.deepseek.com/v1/chat/completions',
    modelId: 'deepseek-reasoner',
    noTemperature: true,
  },
  // --- Kimi (Moonshot) ---
  // 文档: https://platform.kimi.ai/docs/api/chat
  {
    name: 'Kimi (Moonshot)',
    apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
    modelId: 'moonshot-v1-8k',
  },
  // --- GLM (智谱) ---
  // 文档: https://open.bigmodel.cn/dev/api/normal-model/glm-4
  // 可选 modelId: glm-4-flash, glm-4-air, glm-4-plus, glm-4.7
  {
    name: 'GLM-4 (智谱)',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelId: 'glm-4-flash',
  },
  // --- 通义千问 (Qwen / DashScope) ---
  // 文档: https://help.aliyun.com/zh/model-studio/
  // 可选 modelId: qwen-plus, qwen-turbo, qwen-max, qwen3.6-plus, qwen3.6-flash
  {
    name: '通义千问 (Qwen)',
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
