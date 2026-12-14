# 目录与开发规范

## 文件分工

- `src/App.vue` 为根组件。后续界面使用 Vue 组合式 API 和 `<script setup lang="ts">`。
- `src/demos/` 按作品组织代码，独有资源跟随作品。
- `src/shared/` 存放跨作品复用的工具、类型和资源。出现复用需求时再提取。
- `tsconfig.json` 关联两份配置。`tsconfig.app.json` 面向浏览器，`tsconfig.node.json` 面向 Vite 配置，均开启严格类型检查。
- `vite.config.ts` 管理 Vue 插件、资源路径、编译目标及开发和预览端口策略。

## 依赖与代码质量

使用 pnpm 管理依赖。添加依赖时一并更新 `package.json` 和 `pnpm-lock.yaml`。不要提交 `node_modules/` 或 `dist/`。

ESLint 使用 Vue 基础规则和 TypeScript 推荐规则。Prettier 负责格式，采用单引号、省略语句末尾分号、目标行宽 100 字符。检查和修复命令见 [README](../README.md)。项目未设置 Git 提交钩子。

文档、代码注释和提交信息使用简体中文，标识符与外部协议字段保留英文。代理协作约定见 [AGENTS.md](../AGENTS.md)。
