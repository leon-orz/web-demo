# 网页动效实验室

面向桌面版 Chrome 和 Edge 的 Vue 3 单页面应用，用于开发和预览网页动效。

当前只搭建了基础工程。`src/App.vue` 保留空的 `<main>` 容器，启动后预期为空白页。首页、路由和示例作品尚未实现。

[换电脑继续开发](docs/handoff.md) · 2026 年 12 月 14 日的工程进度、依赖恢复步骤和首次验证清单。

## 本地开发

使用 Node.js 24 和 pnpm 12.4.1。在仓库根目录安装锁文件中的依赖并启动开发服务器。

```sh
pnpm install --frozen-lockfile
pnpm dev
```

通过终端显示的 HTTP 地址访问。开发默认使用 5173 端口，构建预览默认使用 4173 端口。端口被占用时会退出，可用 `--port` 显式指定其他空闲端口。按 `Ctrl+C` 停止服务。

## 项目命令

| 命令 | 用途 |
| --- | --- |
| `pnpm typecheck` | 分别检查 Vue 应用与 Vite 配置的类型 |
| `pnpm build` | 类型检查通过后，将整个站点构建到 `dist/` |
| `pnpm preview` | 通过 HTTP 预览最近一次构建的 `dist/` |
| `pnpm lint` | 使用 ESLint 检查代码 |
| `pnpm lint:fix` | 修复 ESLint 能自动处理的问题，会修改文件 |
| `pnpm format:check` | 使用 Prettier 检查格式 |
| `pnpm format` | 使用 Prettier 格式化文件，会修改文件 |

## 开发文档

- [架构与技术选型](docs/architecture.md)
- [目录与开发规范](docs/development.md)
- [作品开发指南](docs/demo-guide.md)
- [调试指南](docs/debugging.md)
