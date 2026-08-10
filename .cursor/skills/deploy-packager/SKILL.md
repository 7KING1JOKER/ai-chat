---
name: deploy-packager
description: 用户「确认上线」后执行：merge main + tag + Docker 构建 + 变更清单。
---

# 部署打包器

## 触发
用户回复「确认上线」且阶段 5 验收通过。

## 执行流程
| 步骤 | 操作 | 产物 |
|------|------|------|
| 1 | merge feature -> main（--no-ff） | git 记录 |
| 2 | `git tag v1.0.0` + push | tag |
| 3 | `docker build -t ai-chat .`（多阶段，见实现方案 §5.6） | 镜像 |
| 4 | 生成 `document/上线变更清单.md`（git diff --stat） | 文档 |
| 5 | 更新 `_阶段队列.md` 全部 🚀已上线 | 看板 |

## 变更清单格式
```markdown
# 上线变更清单
- 版本：v1.0.0
- 日期：
- 文件变更统计：X 文件，+Y/-Z
- 关键变更：
```

## 安全检查
- 确认 server/.env 未提交（.gitignore 校验）
- 确认无硬编码 API Key
- 确认 node_modules 未进入镜像

## 禁止
- 未经「确认上线」merge main
- force push
