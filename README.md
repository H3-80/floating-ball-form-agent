# Floating Ball Form Agent

**悬浮球表单自动填充 Agent** —— 基于简历/知识库的智能表单填写与简历生成 Web 应用。

## 功能

- **表单自动填充**（`/api/autofill`）：根据结构化知识自动填写网页表单，记录每次填充（`/api/fill-records`）
- **简历解析**（`/api/parse-resume`）：上传简历，抽取结构化字段
- **简历生成**（`/api/generate-resume`、`/api/generate-resume-pdf`）：生成简历及 PDF 导出
- **知识库**（`/api/knowledge`）：管理填充所用的字段知识（Prisma 模型 `KnowledgeEntry`）
- **识别**（`/api/recognize`）：表单字段识别
- 填充历史面板、简历生成对话框等 Agent 交互组件

## 技术栈

Next.js（App Router）· TypeScript · Tailwind CSS · shadcn/ui · Prisma（SQLite）· TanStack Query · Bun

## 快速开始

```bash
bun install

# .env 中配置（SQLite）
echo 'DATABASE_URL="file:./dev.db"' > .env

bun run db:push      # 建表
bun run dev          # 开发模式 http://localhost:3000
```

## 常用脚本

| 命令 | 作用 |
|---|---|
| `bun run dev` | 开发服务器（端口 3000） |
| `bun run build` | 生产构建（含 standalone 打包） |
| `bun run start` | 生产模式启动 |
| `bun run db:push` / `db:generate` | 同步/生成 Prisma 客户端 |
| `bun run db:migrate` / `db:reset` | 迁移 / 重置数据库 |
| `bun run lint` | ESLint 检查 |

## 目录结构

```
├── src/
│   ├── app/                 # 页面与 API 路由
│   │   ├── api/             # autofill / parse-resume / generate-resume(-pdf)
│   │   │                    # knowledge / recognize / resumes / fill-records
│   │   ├── page.tsx         # 主页面（悬浮球入口）
│   │   └── layout.tsx
│   └── components/
│       ├── agent/           # 填充历史面板、简历生成对话框
│       └── ui/              # shadcn/ui 组件
├── prisma/schema.prisma     # KnowledgeEntry / FillRecord 等模型（SQLite）
├── examples/websocket/      # WebSocket 示例（server.ts + frontend.tsx）
├── .zscripts/               # 构建与运行脚本（python runtime、mini-services 等）
├── Caddyfile                # Caddy 反向代理（:81，按 query 转发端口）
└── package.json
```

## 部署说明

- `build` 产出 standalone 服务器，`start` 用 Bun 运行 `server.js`
- `Caddyfile` 提供 `:81` 入口，通过 `XTransformPort` query 参数转发到指定本地端口
- `.zscripts/` 内含 python-runtime、mini-services 的构建/启动脚本，按需使用
