# 01-脚手架与布局 · 项目初始化 · ESLint与Prettier配置

**对应实现方案**：§2 技术栈 / §3 文件结构（.eslintrc 升级为 flat config）
**状态**：✅ 已实现（阶段 1.2）

---

## 一、职责
ESLint 9 flat config + Prettier 3 代码规范层。强制 TS strict、禁 `any`（tech-stack 硬约束），Vue SFC 规范，ESLint 与 Prettier 不冲突。

## 二、实现要点
- **flat config**（`eslint.config.mjs`）：ESLint 9 已废弃 `.eslintrc`，实现方案中 `.eslintrc.cjs` 仅为示意，实装用 flat config。
- 组合：`js.configs.recommended` + `eslint-plugin-vue` `flat/recommended` + `@vue/eslint-config-typescript` + `skip-formatting`（关闭与 prettier 冲突的格式规则）。
- **硬规则**：`@typescript-eslint/no-explicit-any: error`（SSE 解析等边界用 `unknown` + 断言）；`vue/multi-word-component-names: off`。
- **Prettier**：`.prettierrc` — `semi:false, singleQuote:true, printWidth:100, trailingComma:all, endOfLine:lf`。
- **ignores**：`dist/` `coverage/` `node_modules/` `summary/` `scripts/`（工具脚本）`server/`（独立 tsconfig，阶段2 配置）。

## 三、关键代码位置
- `eslint.config.mjs:1` — flat config 数组 + rules
- `.prettierrc:1` — 格式规则
- `package.json` scripts — `lint`(带 --fix) / `lint:check`(只检查)

## 四、接口/类型契约
- 无运行时接口；`lint:check` 为 L1 静态检查的一部分（与 `typecheck` 共同构成 L1）。

## 五、踩坑记录
| # | 错误现象 | 根因 | 解法 |
|---|----------|------|------|
| 1 | `scripts/check-env.mjs` `'process' is not defined` no-undef | .mjs 在 node 环境，flat config 的 js.recommended 不含 node 全局 | scripts/ 为一次性工具脚本，加入 ignores（非应用源码） |
| 2 | `scripts/gen-summary.mjs` `readdirSync` unused | 初始化脚本残留死代码 | 随 scripts/ 一并 ignore（阶段1 不改初始化脚本） |

---
*阶段1.2 回填 · 2026-08-10*
