# 项目现状梳理

> 生成日期：2026-12-06
> 仓库：`git@github.com:leon-orz/web-demo.git`
> 分支：`master`（截至本文生成时 HEAD 为 `4f45086`）
> 依据：源码静态阅读 + ESLint `no-undef` 作用域检查 + 本地 HTTP 静态服务 + Headless Chrome（CDP）实测。文中运行数据均为软件渲染环境下的冒烟结果，不代表真实 GPU 性能。

## 0. 一句话结论

这是一个**已经能跑通标题页和开局流程的浏览器端第一人称射击技术 Demo**：Three.js r180 + 原生 ES Modules，场景、模型、贴图、音效全部程序化生成，无构建步骤、无 npm 运行时依赖。

`demo.html` 的拆分已经按原有工厂边界完成了**第一轮文件搬迁**，但：

- 业务代码仍是压缩后的短变量名，尚未做架构文档中的目录细分、重命名、注释补充和调试清理；
- 拆分时漏掉了 4 个跨模块引用，导致 `4f45086` 实际上**无法启动**（本次已修复并验证）；
- 工程化护栏（lint、测试、CI、基线截图、性能基线）目前为空。

## 1. 项目是什么

### 1.1 定位

`Demo3A大作` 是一个单页 FPS 技术演示，场景设定在黎明时分的港区。标题页和「项目介绍」面板使用了戏仿 3A 宣发的文案，实际内容是一个完整的第一人称射击小关卡。

核心体验：

- 第一人称移动、冲刺、蹲伏、跳跃、瞄准、射击、换弹、近战；
- 三个可交互中继（堆场、仓库、码头），逐个切断后触发敌人增援；
- 机械飞鸥（空中）与机械猎犬（地面）两类敌人，含巡逻、警觉、搜索、攻击令牌、弹丸和残骸；
- 全部中继切断后前往撤离艇，结算用时、命中率、击杀、重试次数和评级；
- 标题、开场运镜、暂停、死亡、结算、设置、操作说明、项目介绍等完整界面；
- 键鼠、Pointer Lock 失败后的拖拽降级、触屏双摇杆、标准手柄四种输入。

### 1.2 表现层

- 程序化天空、云层、太阳光晕、雨、积水、海面、平面反射、体积光、软阴影、AgX/ACES 混合色调映射、bloom、色散、动态胶片颗粒、受伤红边；
- 程序化材质：锈蚀、掉漆、污垢、雨痕、铁丝网、地面标线、油污等；
- 程序化武器模型、瞄具镜片 shader、第一人称动画；
- Web Audio 合成音效与分层音乐，含室内混响、空间化和离线自检；
- 全部美术资源运行时生成，仓库内没有图片、模型、音频素材文件。

### 1.3 一局流程

```text
title（运镜标题页）
  → intro（地点卡片 + 无线电）
  → playing（切断 3 处中继 → 波次战斗 → 撤离）
  → dead（死亡）→ retry
  → complete（行动简报 + 评级）→ redeploy
```

`paused` 可在 playing 中进入；暂停时 HUD、音频和渲染继续，gameplay 与场景动画停止。

## 2. 仓库与提交状态

### 2.1 提交历史

| 提交 | 日期 | 内容 |
|---|---|---|
| `888bcab` | 2026-10-19 | Initial commit，仅添加 `README.md` |
| `4f45086` | 2026-12-03 | `feat: 拆分 demo 为 ES Modules 源码并补充架构文档`，24 个文件、+7080 行 |

### 2.2 当前工作区

截至本文生成时，工作区包含两部分未提交内容：

1. **本次修复**：8 个源码文件中的跨模块引用补全（详见第 7 节）；
2. **本文档**：`PROJECT-STATUS.md`，以及 `README.md` 的导航补充。

没有其他分支、标签或 stash；`origin/master` 与本地 `master` 一致。

### 2.3 忽略项

`.gitignore` 只有一行：

```text
.chrome-demo/
```

这是本地 Chrome 调试配置目录，不属于项目源码。

## 3. 技术栈与运行方式

### 3.1 技术栈

| 项目 | 现状 |
|---|---|
| 语言 | 原生 JavaScript（ES2022 模块），无 TypeScript |
| 渲染 | Three.js r180，固定 vendored 在 `src/vendor/three.js` |
| 图形接口 | WebGL2（Three.js r180 要求；画质探测会尝试 WebGL1 读取 GPU 名称，但不作为渲染后端） |
| UI | 原生 DOM + CSS，无前端框架 |
| 音频 | Web Audio API，运行时合成 |
| 构建 | 无。`demo.html` 直接以 `<script type="module">` 加载 `src/main.js` |
| 依赖 | 无 npm 运行时依赖；无 `package.json` |
| 部署 | 任意静态文件服务器，整目录上传即可 |

### 3.2 本地运行

必须在 HTTP 环境下打开，`file://` 无法加载 ES Modules。

```powershell
# 任选一种
npx --yes serve . -l 8080
python -m http.server 8080
```

然后访问：

```text
http://127.0.0.1:8080/demo.html
```

### 3.3 浏览器要求

- 支持 ES Modules 与 WebGL2 的现代浏览器（Chrome/Edge/Firefox/Safari 近两年版本）；
- 鼠标模式需要 Pointer Lock；若被拒绝，输入层会自动切换到拖拽模式；
- Web Audio 受自动播放策略限制，首次点击/按键后才会真正出声；无音频时自动静音降级；
- 触屏设备会自动启用触屏 UI；
- 画质默认按 UA 与 `WEBGL_debug_renderer_info` 自动选择：移动端/软件渲染 → `low`，普通集显 → `medium`，其余 → `high`。

## 4. 代码结构

### 4.1 目录树

```text
web-demo/
├─ demo.html                    # 23 行 HTML 外壳：canvas / UI 容器 / 启动画面
├─ README.md
├─ demo-architecture.md         # 拆分方案（591 行）
├─ PROJECT-STATUS.md            # 本文
├─ .gitignore                   # .chrome-demo/
└─ src/
   ├─ main.js                   # 启动顺序、主循环、bench、调试入口
   ├─ core/
   │  ├─ three.js               # Three.js 具名别名表（约 150 个导出）
   │  └─ shared.js              # 环境常量、画质、事件、RNG、数学、降级 stub、几何工具
   ├─ vendor/
   │  └─ three.js               # Three.js r180 固定版本
   ├─ render/index.js           # 渲染器、相机、天空、阴影、后处理、光源池、质量
   ├─ materials/index.js        # 程序化纹理、材质集、shader 补丁、贴花/文字
   ├─ physics/index.js          # AABB、射线、视线、地面、胶囊移动、导航/A*
   ├─ world/
   │  ├─ props.js               # 道具注册表与构建器、关卡静态拼装
   │  ├─ level.js               # 港区布局、任务点、刷怪点、掩体、运镜路径
   │  ├─ backdrop.js            # 起重机、船、远景、背景动画
   │  └─ ground.js              # 地面、积水、海面、雨、平面反射
   ├─ fx/index.js               # 粒子、弹道、弹壳、贴花、爆炸、碎片
   ├─ audio/index.js            # Web Audio 合成、音乐分层、空间化、自检
   ├─ input/index.js            # 键鼠 / Pointer Lock / 拖拽 / 触屏 / 手柄
   ├─ player/index.js           # 玩家控制器 + 战斗命中判定
   ├─ weapon/index.js           # 武器模型、动画、射击、换弹、瞄具
   ├─ enemies/index.js          # 飞鸥/猎犬骨骼、AI、对象池、弹丸、残骸
   ├─ ui/
   │  ├─ hud.js                 # HUD：罗盘、生命、弹药、目标、提示、字幕
   │  └─ menus.js               # 标题/暂停/死亡/结算/设置/操作/介绍
   ├─ game/index.js             # 任务状态机、波次、中继、撤离、评级
   └─ styles/main.css           # 全部样式（338 行 / 30.8 KB）
```

### 4.2 模块清单

| 模块 | 文件 | 行数 | 大小 | 职责 |
|---|---|---:|---:|---|
| 入口 | `src/main.js` | 26 | 8.4 KB | 启动编排、模块容错、主循环、bench、`__setShot` |
| Three 别名 | `src/core/three.js` | 153 | 5.9 KB | 把 `THREE.*` 映射为短名，业务模块统一从这里取 |
| 核心工具 | `src/core/shared.js` | 5 | 11.2 KB | `oi/Mn/en/Pi/Pr`、`Dy` 事件总线、`il` RNG、数学、`dr` 降级、几何工具 |
| Three.js | `src/vendor/three.js` | 3838 | 685.4 KB | Three.js r180，第三方依赖 |
| 渲染 | `src/render/index.js` | 559 | 54.7 KB | 渲染器、主相机/视图相机、天空、太阳、软阴影、后处理、光源池、质量切换、室内探针 |
| 材质 | `src/materials/index.js` | 715 | 74.7 KB | GPU 程序化纹理（albedo/normal/ORM）、24 套材质、贴花/文字/编号、shader patch |
| 物理 | `src/physics/index.js` | 6 | 6.9 KB | AABB 碰撞、raycast、LOS、`groundHeight`、`moveCapsule`、导航网格与 A* |
| 道具 | `src/world/props.js` | 6 | **153.9 KB** | 36 种道具规格、14 个自定义构建器、关卡静态拼装 `ob`、标签图集、静态合并 |
| 关卡 | `src/world/level.js` | 9 | 5.9 KB | 港区布局、3 个中继、42 个刷怪点、55 个掩体点、撤离点、运镜路径、室内盒 |
| 背景 | `src/world/backdrop.js` | 27 | 52.2 KB | 起重机、船、艇、天际线、灯组、背景动画、碰撞体 |
| 地面 | `src/world/ground.js` | 357 | 39.9 KB | 沥青/积水/海面/雨/泡沫/平面反射，向 render 注册 pre-pass |
| 特效 | `src/fx/index.js` | 120 | 52.8 KB | 粒子池、弹道、弹壳、贴花、爆炸、火花、烟雾、碎片、溅水、持续发射器 |
| 音频 | `src/audio/index.js` | 5 | 54.0 KB | 72 个合成缓冲、音乐分层、空间化、室内混响、离线自检 |
| 输入 | `src/input/index.js` | 5 | 8.4 KB | 键鼠、Pointer Lock、拖拽降级、触屏双摇杆、标准手柄 |
| 玩家 | `src/player/index.js` | 6 | 8.9 KB | 移动/碰撞/生命/后坐力/镜头/落水救援 + 战斗统计与命中 |
| 武器 | `src/weapon/index.js` | 132 | 57.1 KB | 武器模型（53k 三角面）、第一人称动画、射击/换弹/ADS、瞄具 shader |
| 敌人 | `src/enemies/index.js` | 28 | 53.7 KB | 飞鸥/猎犬骨骼与模型、AI、攻击令牌、对象池、弹丸、残骸 |
| HUD | `src/ui/hud.js` | 5 | 10.8 KB | 罗盘、目标、敌情、准星、伤害方向、生命、弹药、交互提示、无线电、击杀反馈 |
| 菜单 | `src/ui/menus.js` | 121 | 13.6 KB | 标题、暂停、死亡、结算、设置、操作说明、项目介绍、localStorage |
| 任务 | `src/game/index.js` | 7 | 12.8 KB | `title/intro/playing/paused/dead/complete` 状态机、波次、中继、撤离、评级 |
| 样式 | `src/styles/main.css` | 338 | 30.8 KB | tokens、boot、HUD、触屏、菜单、响应式、减少动画 |

### 4.3 代码风格现状（重要）

**拆分只完成了“文件搬迁”，没有完成“源码化”。**

- 绝大多数业务 JS 仍是单行/少行压缩代码。`props.js` 只有 6 行，最长一行 **156,788 字符**；`audio/index.js` 5 行、最长 55,208 字符；`backdrop.js`、`enemies/index.js`、`fx/index.js` 类似。
- 变量名仍是 `i/e/t/n`、`W/Qe/Qt`、`Hg/Gg/d3/Yg` 等压缩产物，可读性接近混淆代码。
- GLSL 是内联模板字符串，集中在各模块文件里，没有独立 `shaders/` 目录。
- 组件边界基本沿用了原单文件里的工厂函数，但没有按 `demo-architecture.md` 的目标目录继续细分。
- `src/styles/main.css` 仍是一个 30.8 KB 文件，文件头还保留着 `owned by the Game agent` 的过程性注释。

因此，当前代码**可运行、可定位到模块，但不适合直接做大规模功能开发**；任何改动都需要先建立回归手段。

## 5. 启动流程与主循环

### 5.1 启动顺序

`src/main.js` 中的 `QC()` 是唯一组合根，顺序是硬约束：

1. 解析 URL 参数；`bench` 隐含 `noaudio + autostart`。
2. 创建共享上下文 `G`：`THREE / params / events / rng(seed=4207) / time / quality`。
   同时暴露 `window.__G`、`__errors`、`__ready`、`__fatal`。
3. **render**（`Hg`）：创建 renderer、scene、camera、viewCamera、天空、太阳、软阴影、后处理链、光源池、环境探针，并做一次自检渲染。失败是致命的。
4. **materials**（`Gg`）：生成程序化纹理和材质集。
5. **physics**（`d3`）、**props**（`Yg`）、**input**（`v_`）。
6. 若带 `?show=`，走展台分支：用桩关卡 + 地面平面，跳过正式流程。
7. 正式分支：
   - **level**（`C1`，失败致命）；
   - **backdrop**（`pv`）；
   - **ground**（`O1`）；
   - `physics.build()`：**所有静态碰撞体登记完后**统一构建导航网格。
8. **fx**（`Cf`）、**audio**（`c_`，`noaudio` 或失败时用 `dr.audio()`）、
   **player**（`x_`）、**combat**（`zv`）、**weapon**（`dm`）、
   **enemies**（`Em`）、**hud**（`hM`）、**game**（`mM`）。
9. `render.onLevelReady()`：更新阴影、捕获室内环境探针、异步编译 shader。
10. 可选 `game.start()`；隐藏启动画面；`renderer.setAnimationLoop` 开始主循环。

模块容错：除 `render` 和 `level` 外，多数模块失败时会落到 `core/shared.js` 的 `dr` 桩实现，启动继续。这能避免单个模块拖垮整页，但也意味着**“没有报错”不等于“功能完整”**；排查时要检查模块是否带 `stub: true`。

### 5.2 主循环

```text
input.update(dt)
  → game.update(dt)                # 决定本帧是否模拟 gameplay
  → showcase.update(dt)（仅展台模式）
  → 若 gameplay：player → weapon → enemies
  → 武器湿润度（根据是否在室内插值）
  → 非 paused：fx → ground → level → backdrop → mats
  → audio → hud
  → 固定相机覆盖（__setShot）
  → bench.frame(dt)（仅 bench 模式）
  → render.frame(dt)
  → input.endFrame()               # 必须最后：清 pressed 与视角增量
  → frames++ / 第二帧置 __ready
```

注意：

- `game.update` 先于玩家和武器，状态切换会影响本帧后续模块是否运行；
- `paused` 时仍更新 HUD、音频并渲染，但 gameplay 和场景动画停止；
- `title` 不运行玩家/武器/敌人，但场景、背景、地面和音频继续；
- `input.endFrame` 必须最后执行，否则单帧按键和视角增量会被提前清空。

### 5.3 调试钩子

| 钩子 | 作用 |
|---|---|
| `window.__G` | 共享上下文，可直接访问所有模块 |
| `window.__ready` | 第二帧渲染后置 `true` |
| `window.__fatal` | 启动致命错误字符串 |
| `window.__errors` | 全局错误 / `console.error` 收集 |
| `window.__frames` | 已渲染帧数 |
| `window.__stats()` | 渲染统计 + fps + game.state |
| `window.__setShot({cam,fov,exposure})` | 固定相机/视野/曝光，截图用 |

这些钩子方便调试，但也意味着正式模式依赖 `window` 全局；架构文档建议后续集中到 `debug/` 并可选加载。

## 6. 与拆分方案（`demo-architecture.md`）的对照

### 6.1 阶段完成度

| 阶段 | 方案目标 | 现状 | 说明 |
|---|---|---|---|
| 0 | 建立行为基线 | ✗ 未建立 | 本次只补了冒烟检查，没有历史基线、固定 seed 截图或 `__stats` 记录 |
| 1 | HTML/CSS 脱离 | ◐ 部分 | HTML 外壳已完成；CSS 只从 HTML 抽成单文件，未拆 `base/hud/touch/menus/responsive` |
| 2 | 第三方与核心工具 | ◐ 部分 | Three.js 固定 r180、别名表已建；`core/context/events/rng/math/config/stubs` 仍揉在 `shared.js` |
| 3 | 几何、渲染、材质 | ◐ 部分 | 按工厂抽出 `render`/`materials`；几何工具仍在 `core/shared.js`，shader 仍内联 |
| 4 | 物理、道具、场景 | ◐ 部分 | `physics/props/level/backdrop/ground` 已拆；`props` 未按容器/障碍/工业/货物等族细分 |
| 5 | 特效、音频、输入 | ✓ 基本完成 | 已各成独立模块，工厂接口可用 |
| 6 | 玩家、战斗、武器、敌人 | ✓ 基本完成 | 已拆；玩家与武器仍通过共享对象双向读取 |
| 7 | UI、任务、组合根 | ✓ 基本完成 | HUD/菜单/任务已拆；`main.js` 是唯一组合根 |
| 8 | 调试入口与清理 | ✗ 未开始 | bench/showcase/全局调试仍在 main 与各模块；压缩名、注释、CSS 归属注释均未清理 |

图例：✓ 基本完成；◐ 部分完成；✗ 未开始。

### 6.2 结论

- **“能不能拆”已经验证**：原生 ES Modules + 工厂注入可行，所有模块都能独立 `import()`。
- **“拆得好不好”尚未解决**：目录粒度、命名、注释、调试隔离、回归基线都还是原始状态。
- 当前更像“把原单文件按工厂切成 19 个文件”，而不是架构文档设想的“可长期维护的模块化工程”。

## 7. 本次核查发现并修复的问题

### 7.1 修复前的状态

`4f45086` **无法启动**。用 Headless Chrome 打开 `demo.html` 时：

```text
Uncaught ReferenceError: $g is not defined
    at http://127.0.0.1:8137/src/main.js:19:81
```

结果：`__ready === false`、`__frames === 0`、启动画面停在「正在载入Demo港区」、`__fatal === null`（错误发生在模块求值阶段，早于致命错误处理器注册）。

### 7.2 问题清单

| 符号 | 位置 | 问题 | 修复 |
|---|---|---|---|
| `$g` | `main.js` / `props.js` | 入口按旧名引用 props 模组句柄，但 `props.js` 没有导出 `$g` | `props.js` 导出 `$g`；`main.js` 改为从 props 导入 |
| `$e` | `core/shared.js` | 盒体 UV 工具函数 `$e` 未导出，render/props/backdrop 大量使用 | `shared.js` 导出 `$e`；三个模块显式导入 |
| `$n` | `props.js` / `enemies.js` | `$n` 是 Box3 的旧别名，拆分后未定义；`core/three.js` 只有 `Box2` 别名 | 新增 `Bp = THREE.Box3`，两模块 `import { Bp as $n }` |
| `cv` | `props.js` / `level.js` / `main.js` | 关卡模组句柄被误留在 props，level 反而没有；`main` 从 props 导入 `cv` | 句柄移入 `level.js` 并导出，`main` 改为从 level 导入 |
| `OfflineAudioContext` | `audio/index.js` | ESLint 误报浏览器全局 | 加入 lint 全局配置，非代码问题 |

### 7.3 修复原则

- 只补链接，不改逻辑、不改数值、不改渲染路径；
- 保持原有的“工厂 + 模组句柄”模式，不借机重构；
- 用 ESLint `no-undef` 把所有模块扫一遍，再用浏览器实测验证；
- 修复后再跑标题、开局、展台、低画质、前向回退五条路径。

### 7.4 修复后结果

```text
ready=true  fatal=null  errors=[]  state=title  advanced=true  softShadows=true
```

`?autostart=1` 进入 `playing`，连续 9 帧无异常；`?show=props` 进入 `showcase`；`?q=low` 与 `?post=0` 也能正常启动。详细数据见第 8 节。

## 8. 运行与性能基线

### 8.1 测试环境

| 项 | 值 |
|---|---|
| 浏览器 | Chrome 158.0.8127.38 Headless（`--use-angle=swiftshader`） |
| 操作系统 | Windows |
| 静态服务 | Node 24 本地 HTTP，`127.0.0.1:8137` |
| 视口 | 默认约 649×412（CDP 未强制 1280×720 时） |
| 画质 | 自动检测为 `medium`（SwiftShader 被识别为软件渲染） |
| 结论口径 | 只验证“能启动、能跑帧、无异常”，**不用于评价真实 GPU 帧率** |

### 8.2 冒烟结果

| 场景 | URL | 结果 |
|---|---|---|
| 标题页 | `/demo.html` | `ready=true`，`state=title`，`errors=[]`，400 calls / 2.72M tris |
| 直接开局 | `?autostart=1&noaudio=1` | `state=playing`，9 帧，`errors=[]` |
| 道具展台 | `?show=props&noaudio=1` | `state=showcase`，`errors=[]` |
| 低画质 | `?q=low&autostart=1&noaudio=1` | `state=playing`，8 帧，`errors=[]` |
| 前向回退 | `?post=0&autostart=1&noaudio=1` | `advanced=false`，`state=playing`，6 帧，`errors=[]` |

冷启动模块耗时（Headless + 软件渲染，仅供量级参考）：

| 模块 | 耗时 |
|---|---|
| render | 0.24–0.9 s |
| level | 4.4–5.4 s |
| backdrop | 1.3–2.3 s |
| ground | 0.35–2.2 s |
| fx | 0.2–0.4 s |
| audio | 0.36 s |
| weapon | 0.16–0.2 s |
| enemies | 0.24–0.36 s |

真实 GPU 下会明显更快；瓶颈主要在关卡静态拼装、程序化纹理生成和 shader 编译。

### 8.3 场景规模（medium）

| 指标 | 数值 |
|---|---|
| 关卡合并网格 | 125 meshes / 793,590 tris |
| 道具实例 | 298 个（其中集装箱 47 个） |
| 标签图集 | 96 个标签合并 |
| 刷怪点 / 掩体点 | 42 / 55 |
| 总渲染 | 400 draw calls / 2.72M tris / 181 geometries / 145 textures / 129 programs |
| 材质 | 24 套；程序化纹理约 111.6 MB；贴花约 47.4 MB |
| 敌人对象池 | 飞鸥 10 / 猎犬 8；单只飞鸥 13,788 tris，猎犬 17,344 tris |
| 武器 | 53,136 tris / 13 meshes |
| 音频 | 48 kHz，72 个合成缓冲，约 1.34 s 生成；2 条混响总线启用 |

注意：纹理内存合计约 159 MB（medium），在低端移动设备上需要重点关注；high/ultra 的阴影和纹理还会更高。draw calls / tris 是单帧采样值，会随标题运镜与相机位置明显变化，这里只用于判断量级。

### 8.4 尚未覆盖的验证

- 完整任务流程：3 处中继交互、全部波次、撤离、结算、评级；
- 死亡/重试、暂停/恢复、鼠标丢失暂停；
- 真实 Pointer Lock、拖拽降级、触屏、手柄；
- 音频实际输出与空间化听感；
- `q=high` / `q=ultra`、`?bench`、全部 `?show=` 展台；
- 真实 GPU 帧率、显存、长时间运行稳定性；
- 关键画面的跨版本视觉回归。

## 9. 质量评估

### 9.1 优势

- **功能完整度高**：从标题页到结算、从渲染到音频、从输入到任务状态机都已实现，不是空架子。
- **全部程序化**：无外部素材依赖，仓库轻、部署简单，也便于离线演示。
- **渲染管线成熟**：软阴影、后处理、环境探针、平面反射、动态分辨率、前向回退都有；本次实测 `post=0` 回退可用。
- **容错设计**：模块失败有 stub，shader 失败有日志分类，启动画面能显示致命错误。
- **模块边界已成形**：19 个业务模块可独立 `import()`，组合根集中在 `main.js`，为后续重构提供了起点。
- **调试入口丰富**：`?show=` 展台、`?shot`、`?bench`、`__stats`、`__setShot`，对视觉和性能调试很实用。

### 9.2 主要短板

- **源码不可读**：压缩变量名 + 超长单行，代码评审和新人上手成本极高。
- **没有工程护栏**：没有 lint、测试、CI、构建、包管理；本次 4 个链接错误就是直接证据。
- **没有基线**：不知道“改前长什么样、性能多少”，无法做可靠回归。
- **巨型文件**：`props.js` 154 KB、`materials.js` 75 KB、`weapon.js` 57 KB，职责仍过宽。
- **架构目标未落地**：`core/shared.js` 是杂物袋；CSS 未拆；shader 未拆；调试未隔离。
- **内存与低端设备风险**：程序化纹理约 159 MB，移动端和高分屏需要实测。
- **文案与字体硬编码**：中文 UI 文案散落在各模块，字体依赖系统 PingFang/微软雅黑，未做 i18n。
- **可访问性未审计**：HUD 有 `aria-hidden`，菜单有 role，但键盘焦点、对比度、减少动画等只做了基础处理。

## 10. 风险与技术债

| 优先级 | 问题 | 影响 | 建议 |
|---|---|---|---|
| P0 | 跨模块引用缺失（已修复） | 整个页面无法启动 | 用 lint + 冒烟测试锁死；本次已补 |
| P1 | 无 lint / 无测试 / 无 CI | 拆分、重命名、升级时容易再次漏引用 | 先加 ESLint `no-undef` + Headless 冒烟 |
| P1 | 代码仍是压缩态 | 无法评审、无法安全重构 | Prettier 格式化 + 逐模块重命名 |
| P1 | 无行为/性能基线 | 改坏了也看不出来 | 固定 seed/dt，保存截图与 `__stats` |
| P2 | `props.js` 等巨型文件 | 职责过宽，冲突概率高 | 按容器/障碍/工业/货物拆分 builder |
| P2 | `core/shared.js` 杂物袋 | 依赖关系不清晰 | 按 context/events/rng/math/config/stubs/geometry 拆 |
| P2 | CSS 单文件 + 过程性头注释 | 样式难维护 | 拆 base/hud/touch/menus/responsive，改写头注释 |
| P2 | `window.__G` 等调试全局 | 正式模式依赖全局；外部可篡改 | 集中到 `debug/`，用 `?debug=1` 或构建开关控制 |
| P2 | 纹理内存约 159 MB | 移动端/低显存设备可能崩溃 | 加预算、按画质降级、复用/压缩纹理 |
| P2 | 随机源不统一 | 截图回归不可复现 | 统一到 seeded RNG，视觉粒子允许单独容差 |
| P3 | 事件名为裸字符串 | 改名容易漏订阅 | 集中到 `core/events.js` 常量表，补负载 JSDoc |
| P3 | 工厂无 `dispose` | 重复初始化会泄漏监听器/GPU 资源 | 补 dispose，或明确单页生命周期 |
| P3 | 中文硬编码 / 系统字体 | 无法国际化，跨平台字形不一致 | 抽文案表，评估内置字体子集 |
| P3 | 可访问性未审计 | 键鼠外的用户体验不完整 | 键盘焦点、对比度、减少动画专项检查 |

## 11. 下一步建议

按投入产出排序，建议一次只做一件事，每步独立提交、独立验证。

### 第 1 步：加最小护栏（半天）

- 新增 `package.json`（仅 devDependencies，不引入运行时依赖）：
  - `dev`：启动静态服务；
  - `lint`：ESLint 9 + `no-undef`，忽略 `src/vendor/`；
  - `smoke`：Headless Chrome/CDP 脚本，检查 5 条 URL 的 `__ready / __fatal / __errors / state`。
- 验收：`npm run lint` 0 error；`npm run smoke` 全绿；故意删一个 import 能被 lint 或 smoke 拦住。

### 第 2 步：建立视觉与性能基线（半天）

- 固定 `seed=4207`、`dt=1/60`、视口 1280×720；
- 对 `title`、`intro`、`playing`、`paused`、`dead`、`complete` 各存一张截图；
- 对 `q=low/medium/high/ultra` 和 `post=0` 记录 `__stats()`；
- 验收：同一 seed 下重复运行截图差异在容忍范围内，统计值可比较。

### 第 3 步：源码化（2–3 天，分模块提交）

- 先对 `src/**/*.js`（排除 vendor）跑 Prettier，单独提交“纯格式化”；
- 再按依赖顺序重命名：`core/shared` → `physics` → `player` → `weapon` → `enemies` → `world` → `render` → `materials` → `ui` → `game`；
- 每改一个模块，跑一次 lint + smoke + 对应 `?show=` 展台；
- 验收：业务代码不再出现 1–2 字母的跨模块导出名；单行长度回到正常范围。

### 第 4 步：按架构文档继续拆（按需）

- `core/`：`context / events / rng / math / config / stubs / geometry`；
- `world/props/`：`containers / barriers / industrial / cargo`；
- `styles/`：`base / hud / touch / menus / responsive`；
- `debug/`：`bench / showcase / globals`；
- `render/shaders/`、`materials/shaders/`、`fx/shaders/`：GLSL 以 JS 字符串导出；
- 验收：模块 import 图无环（或环有明确接口），调试代码不进入正式模块。

### 第 5 步：清理与文档（随重构进行）

- 改写 `src/styles/main.css` 头注释，删除 agent 归属；
- README 已补快速开始、操作说明与目录导航；后续可补截图、已知问题和贡献说明；
- 把事件名、URL 参数、模块接口整理进文档；
- 评估是否移除/隔离 `window.__G` 等全局。

## 12. 附录

### A. URL 参数

| 参数 | 取值 | 作用 |
|---|---|---|
| `q` | `test` / `low` / `medium` / `high` / `ultra` | 指定画质；缺省自动检测 |
| `seed` | 整数 | 主 RNG 种子，默认 `4207` |
| `autostart` | `1` | 跳过开场，直接进入 `playing` |
| `shot` | `1` | 使用 `test` 画质并直接开局，配合 `__setShot` 截图 |
| `bench` / `#bench` | — | 静音 + 自动开局 + 左上角 FPS/GPU/错误面板 |
| `show` | `render` / `mats` / `level` / `backdrop` / `ground` / `fx` / `weapon` / `enemies` / `props` | 模块展台，跳过正式关卡 |
| `cam` | `x,y,z,lx,ly,lz` | 固定相机位置与朝向 |
| `fov` | 数值 | 固定相机 FOV |
| `exposure` | 数值 | 固定曝光 |
| `dt` | 秒 | 固定帧步长，便于确定性回归 |
| `post` | `0` | 关闭后处理，走前向渲染 |
| `ao` / `vol` / `bloom` | `0` | 关闭 AO / 体积光 / bloom |
| `mb` | `1` | 强制运动模糊 |
| `noaudio` | `1` | 静音，使用音频桩 |
| `noweapon` | `1` | 隐藏第一人称武器 |
| `names` | 逗号分隔 | props 展台指定道具名 |
| `eshow` / `epre` / `efreeze` | 字符串/数值/布尔 | 敌人展台模式、预演时长、冻结 |
| `fxshow` | 字符串 | 特效展台模式 |
| `wpose` / `wlook` / `wads` / `wt` / `wempty` | 字符串/数值/布尔 | 武器展台姿势、视角、ADS、换弹/空仓状态 |

### B. 事件

当前代码直接 `emit` 的事件共 32 个：

| 领域 | 事件 |
|---|---|
| 任务/游戏 | `game:state`、`objective:progress`、`objective:done`、`objective:all`、`extraction:reached`、`radio:line`、`quality:auto` |
| 玩家 | `player:step`、`player:jump`、`player:land`、`player:hit`、`player:dead`、`player:rescued`、`player:hitEnemy` |
| 武器 | `weapon:fire`、`weapon:dry`、`weapon:reload` |
| 命中/爆炸 | `impact`、`explosion`、`shell:bounce` |
| 敌人 | `enemy:spawn`、`enemy:alert`、`enemy:telegraph`、`enemy:fire`、`enemy:melee`、`enemy:step`、`enemy:hit`、`enemy:killed` |
| 输入 | `input:lock` |
| UI/环境 | `ui:click`、`ui:hover`、`thunder` |

注意：音频模块通过本地包装函数订阅，不能只搜索 `.events.on(` 判断消费者；事件名目前是裸字符串，尚未集中为常量。

### C. 主要模块公开接口

| 模块 | 关键接口 |
|---|---|
| `render` | `renderer/scene/camera/viewCamera/sun/sky/post/lightPool`、`frame/resize/setQuality/onLevelReady/addPrePass/stats/tune/advanced` |
| `materials` | `get/emissive/decal/label/number/names/decalNames/uniforms/update/prewarm/stats/tileOf` |
| `physics` | `boxes/bounds/addBox/removeBox/build/raycast/lineOfSight/groundHeight/moveCapsule/nav` |
| `props` | `names/has/build`；模组句柄 `$g`（`PROP_SIZES/create/register/showcase`） |
| `level` | `root/playerStart/objectives/extraction/enemySpawns/zones/interiorBoxes/cinematicPath/coverPoints/skylights/shedLights/vantage/stats/placed/groundSurfaceAt/update`；模组句柄 `cv` |
| `backdrop` | `update/root/boat/crane/ship/colliders/stats` |
| `ground` | `puddleDepth/isPuddle/wetnessAt/seaHeight/setRain/setReflections/update/planar/uniforms` |
| `fx` | `update/clear/muzzleFlash/tracer/impact/sparks/smoke/dust/explosion/shell/splash/addEmitter/debris/decal/wind/root/stats` |
| `audio` | `resume/play/loop/update/ready/selfTest/setIntensity/setInterior/setVolume/setPaused/names/intensity/interior/debug` |
| `input` | `move/look/fire/ads/sprint/crouch/locked/touch/gamepad/mode/sensitivity/invertY/down/pressed/update/endFrame/requestLock/exitLock/setGameplay/setPrompt/onModeChange/describeMode` |
| `player` | `pos/eye/vel/forward/yaw/pitch/health/alive/enabled/reset/damage/heal/addRecoil/addShake/setFov/update` |
| `combat` | `stats/reset/playerShot/enemyShot/explode` |
| `weapon` | `name/ammo/magSize/reserve/state/ads/spread/damage/rpm/root/debug/info/update/reset/setVisible/muzzleWorld/reloadNow/addAmmo/setWetness/snap` |
| `enemies` | `list/TUNE/spawn/raycast/aliveCount/clear/alert/update/debug` |
| `hud` | `root/show/setObjective/setRelays/setMarkers/setPrompt/radio/clearRadio/warn/message/hitmarker/reset/update` |
| `menus` | `root/settings/fmtTime/screen/panelOpen/closePanel/show/locationCard/setLookMode/setDead/setDebrief/applySettings` |
| `game` | `state/flow/run/menus/start/pause/resume/update/debugCut` |

### D. 回归验收清单

每次改动至少执行：

1. `git diff --check` 无空白错误；
2. ESLint `no-undef` 0 error；
3. 静态服务启动，标题页 `__ready === true`、`__fatal === null`、`__errors.length === 0`；
4. 标题 → 开始行动 → 切断 3 处中继 → 全部波次 → 撤离 → 结算；
5. 暂停/恢复、死亡/重试、设置面板、操作说明；
6. 键鼠、拖拽降级、触屏、手柄；
7. `q=low`、`q=high`、`post=0`、`noaudio` 路径；
8. 固定 `seed` 与 `dt` 的关键画面对比、`__stats()` 对比。

---

## 附：本次变更摘要

- 修复 4 处跨模块引用（`$g`、`$e`、`$n`、`cv`），使 `4f45086` 的拆分结果恢复可启动；
- 新增本文档，梳理项目定位、结构、启动/主循环、拆分完成度、运行基线、技术债和下一步；
- 更新 `README.md`，补充快速开始与文档导航。

改动仅涉及链接补全和文档，不改变游戏逻辑、数值与渲染路径。
