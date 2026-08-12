# ===== 阶段 1：构建前端 =====
FROM node:20-alpine AS builder
WORKDIR /app

# pnpm
RUN corepack enable && corepack prepare pnpm@10 --activate

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY server/package.json server/
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm build

# ===== 阶段 2：生产运行时 =====
FROM node:20-alpine
WORKDIR /app

RUN corepack enable && corepack prepare pnpm@10 --activate

# 只复制 server 依赖和构建产物
COPY --from=builder /app/server/package.json /app/server/pnpm-lock.yaml ./server/
COPY --from=builder /app/server/node_modules ./server/node_modules
COPY --from=builder /app/server/config.ts /app/server/proxy.ts /app/server/index.ts ./server/
COPY --from=builder /app/server/.env.example ./server/
COPY --from=builder /app/dist ./dist

# 生产环境用 .env 或环境变量注入
ENV PORT=8080
EXPOSE 8080

CMD ["node", "--import", "tsx", "server/index.ts"]
