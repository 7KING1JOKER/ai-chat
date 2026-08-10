/**
 * summary 知识库骨架生成脚本
 * 用途：基于 AI-Chat项目实现方案.md 的模块划分，批量生成三级目录 + 模块目录树 + 页面文档骨架
 * 执行：node scripts/gen-summary.mjs
 * 输出：summary/README.md + _module_snapshot.json + 各模块目录树 + 页面骨架
 * 幂等：已存在文件不覆盖（除 README 与 snapshot 每次重建）
 */
import { mkdirSync, writeFileSync, existsSync, readdirSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const SUMMARY = join(ROOT, 'summary')

// ========== 模块定义（唯一权威来源：实现方案 §1.3 架构图 + §6） ==========
const MODULES = [
  {
    name: '01-脚手架与布局',
    groups: [
      { name: '项目初始化', pages: ['Vite脚手架', 'ESLint与Prettier配置'] },
      { name: '布局与主题', pages: ['三栏布局', 'CSS变量主题系统'] },
      { name: '路由与状态', pages: ['VueRouter配置', 'Pinia状态管理'] },
    ],
  },
  {
    name: '02-SSE流式对话',
    groups: [
      { name: '流式解析', pages: ['SSE解析器', 'AbortController中断', '断线重连策略'] },
      { name: '对话逻辑', pages: ['useChat组合式函数', '上下文窗口管理', 'reasoning思考过程处理'] },
      { name: '后端代理', pages: ['Node流式转发', '环境变量与Key管理'] },
    ],
  },
  {
    name: '03-Markdown渲染',
    groups: [
      { name: '渲染引擎', pages: ['markdown-it集成', 'WebWorker通信'] },
      { name: '流式优化', pages: ['rAF节流', '封口段落增量解析'] },
    ],
  },
  {
    name: '04-持久化与搜索',
    groups: [
      { name: 'IndexedDB', pages: ['数据库初始化', '会话表操作', '消息表操作'] },
      { name: '全文搜索', pages: ['关键词遍历检索'] },
    ],
  },
  {
    name: '05-组件与交互',
    groups: [
      { name: '对话组件', pages: ['ChatView', 'MessageBubble', 'MessageInput', 'StreamingText'] },
      { name: '侧边栏', pages: ['Sidebar', 'ConversationList', 'SearchBar', '虚拟滚动列表'] },
      { name: '设置', pages: ['ModelSelector', 'PromptTemplates', 'SettingsPanel'] },
    ],
  },
  {
    name: '06-部署与工程',
    groups: [
      { name: '部署', pages: ['Docker单容器', '多阶段构建'] },
      { name: '测试', pages: ['Vitest配置', 'L1L2L3自测策略'] },
    ],
  },
]

const PAGE_TEMPLATE = (module, group, page) => `# ${module} · ${group} · ${page}

**对应实现方案**：\`AI-Chat项目实现方案.md\` 对应章节（见模块目录树）
**状态**：📋 骨架待回填（阶段开发完成后由 summary-sync 回填真实代码细节）

---

## 一、职责
（待回填：该模块在项目中的职责）

## 二、实现要点
（待回填：实现方案锚点章节 + 关键实现思路）

## 三、关键代码位置
（待回填：file:line）

## 四、接口/类型契约
（待回填：API 请求/响应、类型定义）

## 五、踩坑记录
（待回填：开发中遇到的报错与解法）

---
*骨架生成于初始化阶段 · 开发中回填*
`

const TREE_TEMPLATE = (module) => `# ${module} · 模块目录树

> 一级模块：${module}
> 页面总数：${MODULES.find(m => m.name === module).groups.reduce((s, g) => s + g.pages.length, 0)}

## 一、模块结构（树形）

${MODULES.find(m => m.name === module).groups.map(g =>
  `- ${g.name}\n${g.pages.map(p => `  - ${p}（待开发）`).join('\n')}`).join('\n')}

## 二、页面清单（按二级分组）

${MODULES.find(m => m.name === module).groups.map(g =>
  `### ${g.name}（${g.pages.length} 页）

| 页面 | 文档 | 实现方案锚点 |
|------|------|--------------|
${g.pages.map(p => `| ${p} | [${p}.md](./${g.name}/${p}.md) | 待标注 |`).join('\n')}`).join('\n\n')}

---
*更新时间：${new Date().toISOString().slice(0, 10)} · 初始化生成*
`

// ========== 执行 ==========
const stats = { modules: 0, groups: 0, pages: 0, created: 0, skipped: 0 }
const snapshot = { export_time: new Date().toISOString(), project: 'ai-chat', source: 'AI-Chat项目实现方案.md', modules: [] }

for (const mod of MODULES) {
  const modDir = join(SUMMARY, mod.name)
  mkdirSync(modDir, { recursive: true })
  stats.modules++

  // 模块目录树（已存在不覆盖）
  const treePath = join(modDir, '模块目录树.md')
  if (!existsSync(treePath)) {
    writeFileSync(treePath, TREE_TEMPLATE(mod.name))
    stats.created++
  } else stats.skipped++

  const modInfo = { '一级': mod.name, '二级分组数': mod.groups.length, '页面数': 0 }
  for (const group of mod.groups) {
    const groupDir = join(modDir, group.name)
    mkdirSync(groupDir, { recursive: true })
    stats.groups++
    for (const page of group.pages) {
      const pagePath = join(groupDir, `${page}.md`)
      if (!existsSync(pagePath)) {
        writeFileSync(pagePath, PAGE_TEMPLATE(mod.name, group.name, page))
        stats.created++
      } else stats.skipped++
      stats.pages++
      modInfo['页面数']++
    }
  }
  snapshot.modules.push(modInfo)
}

// README 总索引（每次重建）
const readme = `# AI-Chat 知识库索引

> 目录规范：\`summary/{模块}/{二级分组}/{页面名}.md\`
> 权威来源：AI-Chat项目实现方案.md · 源码扫描

## 一、模块总览

| 模块 | 二级分组 | 页面数 | 模块目录树 |
|------|---------|--------|------------|
${snapshot.modules.map(m => `| ${m['一级']} | ${m['二级分组数']} | ${m['页面数']} | [模块目录树](./${m['一级']}/模块目录树.md) |`).join('\n')}

## 二、快速导航

${MODULES.map(mod => `### ${mod.name}
${mod.groups.map(g => `- [${g.name}](./${mod.name}/${g.name}/)（${g.pages.length} 页）`).join('\n')}`).join('\n\n')}

## 三、维护规则
- 开发中每完成一个子任务，用 summary-sync 回填对应页面文档
- 新增组件/工具 -> 更新模块目录树 + 本索引 + _module_snapshot.json
- 禁止删除已回填内容（除非代码确实变更）

---
*最后更新：${new Date().toISOString().slice(0, 10)} · 初始化生成*
`
writeFileSync(join(SUMMARY, 'README.md'), readme)

// 快照
writeFileSync(join(SUMMARY, '_module_snapshot.json'), JSON.stringify({ ...snapshot, 统计: { 模块数: stats.modules, 二级分组总数: stats.groups, 页面文档总数: stats.pages } }, null, 2))

console.log(`✅ summary 骨架生成完成
模块: ${stats.modules} | 二级分组: ${stats.groups} | 页面骨架: ${stats.pages} | 新建: ${stats.created} | 保留: ${stats.skipped}
产物: summary/README.md, summary/_module_snapshot.json, 各模块目录树 + 页面骨架`)
