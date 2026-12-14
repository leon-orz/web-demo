# 开发交接记录

## 2026 年 12 月 14 日 · 基础工程初始化

今天清理了旧项目，保留 Git 历史，完成技术选型和基础工程配置。第 21 项选择了 A，本阶段到空白 Vue 入口为止。**下次从恢复依赖、验证工程开始。**

### 已完成

- 建立 Vue 3 + TypeScript + Vite 单页面工程，使用 pnpm 管理依赖。原电脑已安装依赖并生成 `pnpm-lock.yaml`。
- 配置严格类型检查、ESLint、Prettier 和整体构建脚本。`pnpm build` 先检查类型，再打包到 `dist/`。
- 预留 `src/demos/` 和 `src/shared/`。根组件 `src/App.vue` 只有空的 `<main>`，尚无可见作品。

### 在家里电脑上继续

1. 确认原电脑已将本次提交推送到远端 `master`。家里首次使用时克隆仓库，已有副本时先查看本地改动，再同步 `master`。可对照两台电脑的 `git log -1 --oneline` 确认提交一致。
2. 在仓库根目录核对环境。原电脑使用 Node.js 24.21.0，`package.json` 指定 pnpm 12.4.1。
3. 按锁文件恢复依赖，无需复制 `node_modules/`。若安装失败，先检查分支、工具版本和锁文件是否齐全，保留错误信息。

```sh
node --version
pnpm --version
pnpm install --frozen-lockfile
```

### 首次验证

截至本次交接，家里电脑的依赖安装、代码检查、类型检查、构建和浏览器预览均**未验证**。建议先检查格式和代码，再执行包含类型检查的构建。

```sh
pnpm format:check
pnpm lint
pnpm build
```

如果需要单独定位类型错误，使用 `pnpm typecheck`。浏览器预览时，空白页符合当前实现，还需检查控制台是否报错。服务端口和停止方式见 [README](../README.md)。

### 后续开发范围

已确认面向 PC 端现代 Chrome 和 Edge，通过 HTTP 访问，统一构建。后续计划使用 Hash 路由、作品自动注册与状态筛选、展示墙、可收起的快捷导航和全屏预览。统一模板与开发调试面板也在规划中，`pnpm new` 尚不可用。动效库按作品需求引入。详见[架构与技术选型](architecture.md)。

换电脑后开启新会话时，可以直接发送下面这段话。

> 请先阅读 AGENTS.md、README.md 和 docs/handoff.md，沿用已确认的技术选型。先核对当前分支和依赖环境，告诉我还有哪些验证未完成。暂不启动服务或开发页面，有需要我决定的事项请一次只问一个。
