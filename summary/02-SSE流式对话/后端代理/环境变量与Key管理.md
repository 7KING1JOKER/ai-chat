# 02-SSE流式对话 · 后端代理 · 环境变量与Key管理

**对应实现方案**：§2 后端代理 / server/.env.example
**状态**：✅ 已实现（阶段 2.2，server/config.ts + .env）

---

## 一、职责
DeepSeek API Key 与接口地址的环境变量管理。Key **只在 server/ 环境变量**，前端代码零硬编码，代理层注入 `Authorization: Bearer` 头。

## 二、实现要点
- **dotenv**：`server/config.ts` 顶部 `import 'dotenv/config'` 加载 `.env`。
- **变量**：`AI_API_KEY`（sk-…）、`AI_API_URL`（默认 `https://api.deepseek.com/v1/chat/completions`）、`PORT`（默认 8080）。
- **安全**：`.env` 在 `.gitignore` 中；`.env.example` 模板可提交。
- **workspace**：server 为 pnpm workspace 子包（`pnpm-workspace.yaml: [server]`），依赖独立管理。

## 三、关键代码位置
- `server/config.ts:1` - `import 'dotenv/config'`
- `server/.env.example` - 模板（用户已填入自己的 key）
- `server/.env` - 运行时加载（.gitignore）

## 四、接口/类型契约
```bash
AI_API_KEY=sk-xxx
AI_API_URL=https://api.deepseek.com/v1/chat/completions
PORT=8080
```

## 五、踩坑记录
无（dotenv 直接可用，Node 20+ 无额外配置）。

---
*阶段2.2 回填 · 2026-08-11*
