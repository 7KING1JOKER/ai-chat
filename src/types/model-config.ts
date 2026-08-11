/** 用户可配置的模型定义（阶段4.7） */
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

/** 国产主流大模型预设（url/key/name 供用户填写） */
export const MODEL_PRESETS: Omit<ModelConfig, 'id' | 'apiKey'>[] = [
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
  {
    name: 'Kimi (Moonshot)',
    apiUrl: 'https://api.moonshot.cn/v1/chat/completions',
    modelId: 'moonshot-v1-8k',
  },
  {
    name: 'GLM-4 (智谱)',
    apiUrl: 'https://open.bigmodel.cn/api/paas/v4/chat/completions',
    modelId: 'glm-4-flash',
  },
  {
    name: '通义千问 (Qwen)',
    apiUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    modelId: 'qwen-plus',
  },
  {
    name: '自定义',
    apiUrl: '',
    modelId: '',
  },
]
