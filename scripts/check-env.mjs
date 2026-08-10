/**
 * 环境自检脚本
 * 执行：node scripts/check-env.mjs
 * 用途：初始化阶段 §2.1 必检项一键检测
 */
import { existsSync, readFileSync } from 'node:fs'
import { execSync } from 'node:child_process'

const results = []
const check = (name, pass, detail) => results.push({ name, pass, detail })

// 1. Node
try {
  const v = execSync('node --version').toString().trim()
  check('Node.js 20+', v.startsWith('v2'), v)
} catch { check('Node.js 20+', false, '未安装') }

// 2. pnpm
try {
  const v = execSync('pnpm --version').toString().trim()
  check('pnpm', true, v)
} catch { check('pnpm', false, '未安装') }

// 3. Git
try {
  const v = execSync('git --version').toString().trim()
  check('Git', true, v)
} catch { check('Git', false, '未安装') }

// 4. DeepSeek API Key
const envFile = 'server/.env'
const key = process.env.AI_API_KEY || (existsSync(envFile) ? (readFileSync(envFile, 'utf8').match(/AI_API_KEY=(.+)/)?.[1] ?? '') : '')
check('DeepSeek API Key', Boolean(key && !key.includes('在此填入')), key ? '已配置' : '待配置（阶段2前必填）')

// 5. 项目结构
const dirs = ['document', 'summary', 'scripts', '.cursor/rules', '.cursor/skills', 'server', 'src']
dirs.forEach(d => check(`目录 ${d}`, existsSync(d), existsSync(d) ? '存在' : '缺失'))

// 输出
console.log('=== AI-Chat 环境自检 ===')
let allPass = true
for (const r of results) {
  console.log(`${r.pass ? '✅' : '⚠️'} ${r.name}: ${r.detail}`)
  if (!r.pass && r.name !== 'DeepSeek API Key') allPass = false
}
console.log(allPass ? '\n✅ 工具环境全部就绪' : '\n⚠️ 存在非阻塞缺口（Key 不影响初始化）')
