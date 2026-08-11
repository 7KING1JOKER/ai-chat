# 01-脚手架与布局 · 布局与主题 · CSS变量主题系统

**对应实现方案**：§2 UI 框架（原生 CSS + CSS Variables）/ §4 第1周
**状态**：✅ 已实现（阶段 1.3）

---

## 一、职责
基于 CSS Variables 的双主题（亮/暗）系统，通过 `<html data-theme="light|dark">` 切换，零 UI 库依赖（展示 CSS 功底）。提供颜色/间距/圆角/阴影/字体/过渡等设计 token，供全局组件消费。

## 二、实现要点
- **变量分层**：`:root` 定义亮色（默认），`[data-theme='dark']` 覆盖暗色。同一变量名两套值，切换时 `transition: background-color/color/border-color` 平滑过渡。
- **token 类别**：`--color-*`(bg/text/border/primary/bubble/danger/success)、`--spacing-*`(xs~2xl)、`--radius-*`、`--shadow-*`、`--font-mono`、`--transition-theme`。
- **主题驱动**：`useTheme.ts` 用 `@vueuse/core` 的 `useStorage('ai-chat-theme')` 持久化到 localStorage，`watch(theme, applyTheme, {immediate:true})` 同步 `<html data-theme>`。
- **消除闪烁**：`index.html` 预设 `data-theme="light"`，useStorage 首读若 localStorage 为 dark 则 setup 同步切换（无 FOUC）。

## 三、关键代码位置
- `src/assets/main.css:1` - `:root` + `[data-theme='dark']` + reset + 滚动条
- `src/composables/useTheme.ts:1` - `useStorage` + `watch` + `toggleTheme`/`setTheme`
- `index.html:2` - `<html data-theme="light">` 初始钩子
- `src/components/sidebar/Sidebar.vue` - 主题切换按钮消费 `toggleTheme`

## 四、接口/类型契约
```ts
export type Theme = 'light' | 'dark'
export function useTheme(): {
  theme: Ref<Theme>          // 响应式主题（localStorage 同步）
  toggleTheme: () => void    // 切换
  setTheme: (v: Theme) => void
}
```

## 五、踩坑记录
无（typecheck + lint 一次通过）。

---
*阶段1.3 回填 · 2026-08-10*
