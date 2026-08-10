# AI Chat · 多模型 AI 对话平台

> 基于 Vue 3 + SSE 的多模型 AI 对话平台，实现流式打字机输出、多轮对话上下文管理、IndexedDB 离线持久化与全文搜索。

## 一、项目基本信息

- **项目类型**：前端为主 + Node 轻量代理的 AI 对话应用（校招第二简历项目）
- **技术栈**：Vue 3 + TypeScript + Vite + Pinia + Vue Router + Node.js/Express + IndexedDB
- **AI 模型**：DeepSeek（deepseek-chat / deepseek-reasoner）
- **执行规范**：见 `AI-Chat-Agent开发指导方案.md`（分阶段自动化 + 工作流循环）

## 二、项目结构

```
ai-chat/
├── AI-Chat项目实现方案.md          # 技术方案权威来源
├── AI-Chat-Agent开发指导方案.md    # Agent 执行规则
├── readme.md                       # 本文件
├── document/                       # 阶段方案与报告
│   └── _阶段队列.md                # 5 阶段状态看板
├── summary/                        # 代码知识库（三级目录）
├── scripts/                        # 自动化脚本
├── .cursor/                        # Cursor rules + skills
├── src/                            # 前端源码（按阶段生成）
└── server/                         # Node 代理（隐藏 API Key）
```

## 三、核心模块

| 模块 | 路径 | 说明 |
|------|------|------|
| 脚手架与布局 | summary/01-脚手架与布局/ | Vite + 三栏布局 + 主题 |
| SSE 流式对话 | summary/02-SSE流式对话/ | 流式解析 + useChat + Node 代理 |
| Markdown 渲染 | summary/03-Markdown渲染/ | Web Worker + rAF 增量解析 |
| 持久化与搜索 | summary/04-持久化与搜索/ | IndexedDB + 全文检索 |
| 组件与交互 | summary/05-组件与交互/ | 对话/侧边栏/设置组件 |
| 部署与工程 | summary/06-部署与工程/ | Docker + Vitest |

## 四、L2 环境信息

| 配置项 | 值 | 说明 |
|--------|-----|------|
| node_version | v20.20.2 | 已检测 PASS |
| pnpm_version | 10.27.0 | 包管理器 |
| dev_url | http://localhost:5173 | Vite dev 默认端口 |
| proxy_url | http://localhost:8080 | Node 代理端口 |
| ai_api_url | https://api.deepseek.com/v1/chat/completions | DeepSeek 接口 |
| ai_api_key | 待填入 server/.env | **阶段 2 前必填** |

## 五、快速开始

```bash
# 安装依赖
pnpm install
pnpm --filter server install   # 或 cd server && pnpm install

# 配置 API Key（阶段 2 前必须）
cp server/.env.example server/.env
# 编辑 server/.env 填入 sk-xxx

# 启动前端
pnpm dev                        # http://localhost:5173

# 启动代理（另开终端）
cd server && npx tsx watch index.ts   # http://localhost:8080
```

## 六、文档索引

- 技术方案：`AI-Chat项目实现方案.md`
- 执行规则：`AI-Chat-Agent开发指导方案.md`
- 阶段队列：`document/_阶段队列.md`
- 代码知识库：`summary/README.md`
- 模块快照：`summary/_module_snapshot.json`

---
*最后更新：2026-08-10 · 初始化完成*
