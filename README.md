# web-demo

浏览器端第一人称射击技术 Demo：Three.js r180 + 原生 ES Modules，场景、模型、贴图、音效全部运行时程序化生成，无构建步骤、无 npm 运行时依赖。

## 快速开始

需要通过 HTTP 访问，`file://` 无法加载 ES Modules。

```powershell
# 任选一种
npx --yes serve . -l 8080
python -m http.server 8080
```

打开 <http://127.0.0.1:8080/demo.html>。首次加载会生成程序化纹理和关卡，通常需要几秒。

## 操作

| 输入 | 动作 |
|---|---|
| `W A S D` | 移动 |
| 鼠标 | 视角 |
| 左键 / 右键 | 开火 / 瞄准 |
| `R` | 换弹 |
| `E` | 交互（切断中继） |
| `Space` / `Shift` / `C` | 跳跃 / 冲刺 / 蹲伏 |
| `F` / `V` | 近战 |
| `Esc` | 暂停 |

同时支持触屏双摇杆、触屏按钮和标准手柄；Pointer Lock 不可用时自动切换为拖拽视角。

## 文档

- [PROJECT-STATUS.md](PROJECT-STATUS.md)：项目现状、模块结构、启动流程、运行基线、技术债与下一步
- [demo-architecture.md](demo-architecture.md)：原单文件拆分为 ES Modules 的分析与目标架构

## 目录

```text
demo.html            入口 HTML 外壳
src/main.js          启动顺序与主循环
src/core/            Three.js 别名表、共享常量/事件/RNG/几何工具
src/render/          渲染器、天空、阴影、后处理
src/materials/       程序化纹理与材质
src/physics/         AABB、胶囊移动、导航/A*
src/world/           关卡、道具、背景、地面
src/fx/              粒子、弹道、弹壳、贴花、爆炸
src/audio/           Web Audio 合成与音乐
src/input/           键鼠、触屏、手柄
src/player/          玩家控制器与战斗
src/weapon/          武器模型、动画、射击
src/enemies/         敌人 AI 与对象池
src/ui/              HUD 与菜单
src/game/            任务状态机
src/styles/          样式
src/vendor/          Three.js r180
```
