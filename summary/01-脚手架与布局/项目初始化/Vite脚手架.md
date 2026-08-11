# 01-脚手架与布局 · 项目初始化 · Vite脚手架

**对应实现方案**：§2 技术栈选型 / §3 文件结构设计
**状态**：✅ 已实现（阶段 1.1）

---

## 一、职责
Vite 6 + Vue 3.5 + TypeScript 5.8 工程脚手架，提供 dev/build/preview/typecheck/lint/test 脚本，配置路径别名 `@ -> src` 与 dev 代理 `/api -> :8080`（阶段 2 Node 代理）。作为 pnpm workspace 根，纳入 `server` 子包。

## 二、实现要点
- **单一 tsconfig**（非 references）：`vue-tsc --noEmit` 与 `composite`+`references` 冲突，故采用单文件 tsconfig，`include` 覆盖 `src/**` + `vite.config.ts` + `vitest.config.ts`，`types: ["vite/client","node"]`。
- **@types/node**：`vite.config.ts` 用 `node:url` 的 `fileURLToPath`/`URL` 解析别名，需 Node 类型。
- **pnpm-workspace.yaml**：`packages: [server]`，使 `pnpm --filter server dev` 可用（指导方案 §4.3）。
- **dev 代理**：`/api` -> `http://localhost:8080`，`changeOrigin:true`，阶段 2 启用。

## 三、关键代码位置
- `package.json` — name/scripts/dependencies
- `vite.config.ts:1` — plugins + alias + proxy
- `tsconfig.json:1` — strict + paths + types
- `src/main.ts:1` — createApp + pinia + main.css
- `index.html:1` — `data-theme="light"` 初始主题钩子
- `src/vite-env.d.ts:1` — `*.vue` 模块声明

## 四、接口/类型契约
- `vite-env.d.ts` 声明 `declare module '*.vue'`，使 TS 能 import `.vue` 文件。
- `tsconfig.paths`: `@/* -> ./src/*`，与 `vite.config.resolve.alias` 对齐。

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | esbuild postinstall 被跳过，dev 可能无 binary | pnpm 10 默认不运行 install scripts | `package.json` 加 `"pnpm":{"onlyBuiltDependencies":["esbuild"]}`，重 install 触发 postinstall |
| 2 | `vue-tsc --noEmit` 与 composite/references 冲突 | tsconfig.node.json 用 composite+noEmit | 删除 references，改为单一 tsconfig |
| 3 | `vite.config.ts` 报 `Cannot find module 'node:url'` | 缺 Node 类型 | 加 `@types/node`，`types` 加 `"node"` |
| 4 | Vite 实装 6.4.3，实现方案标 7.x | 7.x 较新，6.x 为当前 npm 稳定 | 阶段1 用 6.x，后续可升级（不影响功能） |

---
*阶段1.1 回填 · 2026-08-10*
