import 'dotenv/config'

export const AI_API_URL =
  process.env.AI_API_URL ?? 'https://api.deepseek.com/v1/chat/completions'

export const AI_API_KEY = process.env.AI_API_KEY ?? ''

export const PORT = Number(process.env.PORT ?? 8080)
