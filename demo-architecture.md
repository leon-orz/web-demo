# `demo.html` 架构分析与拆分方案

## 1. 分析范围与结论

本文基于当前 `demo.html` 的静态分析，未修改游戏代码，也未在浏览器中执行游戏。当前文件约 1.43 MB、6214 行，包含 HTML、CSS、Three.js r180、业务 JavaScript 和大量 GLSL 模板字符串。

行号只能作为粗略定位：不少业务模块被压缩在同一超长行中，因此本文同时使用函数名和模块导出表作为定位锚点。`Hg`、`Gg`、`mM` 等短名是压缩产物，不建议在拆分后的源码中保留。

核心结论：

1. 当前不是“没有模块”，而是**已有工厂级模块，但全部封闭在一个 IIFE 中，通过共享对象 `G` 和闭包变量连接**。
2. 最合理的拆分方式不是按行数机械切断，而是沿用现有工厂边界：`render`、`mats`、`physics`、`props`、`level`、`backdrop`、`ground`、`fx`、`audio`、`input`、`player`、`combat`、`weapon`、`enemies`、`hud`、`game`。
3. 最大风险不是 import 写错，而是**初始化顺序、压缩别名、共享常量、Three.js 着色器补丁、跨模块可变状态和隐式事件订阅**。
4. 建议采用**原生 ES Modules + 工厂显式注入依赖**。`G` 可暂时保留为组合根上下文，但不应继续作为所有模块随意读写的全局服务定位器。
5. 注释主要集中在 CSS 和 GLSL，整体有较高保留价值；物理、导航、AI、任务状态和主循环的“为什么”注释不足。首个 CSS 文件头带有代理分工痕迹，建议改写。

---

## 2. 当前代码结构

### 2.1 总体分布

| 当前位置 | 内容 | 拆分判断 |
|---|---|---|
| `demo.html:1-347` | 文档头、全部 CSS | 拆为 HTML 外壳和多个样式文件 |
| `demo.html:349-358` | `canvas`、UI 容器、启动画面 | 保留在 HTML 外壳 |
| `demo.html:360-4191` | Three.js r180，含核心渲染器和大量导出 | 作为固定版本第三方依赖，不与业务代码混合 |
| `demo.html:4191` | 环境常量、画质、事件、随机数、数学工具、降级 stub、几何工具 | 拆到 `core`、`config`、`geometry` |
| `demo.html:4192-4744` | 天空、软阴影、后处理、渲染器 `Hg` | 拆到 `render`，GLSL 按用途进一步拆分 |
| `demo.html:4744-5453` | 程序化纹理、材质生成 `Gg`、材质补丁 | 拆到 `materials` |
| `demo.html:5453` | 物理 `d3`、道具工厂 `Yg`、大量道具构建器、关卡 `C1` | 拆到 `physics`、`world/props`、`world/level` |
| `demo.html:5460-5474` | 起重机、船、撤离艇、天际线、背景 `Eb/pv` | 拆到 `world/backdrop` |
| `demo.html:5474-5825` | 地面、积水、海面、雨和反射 `O1` | 拆到 `world/ground` |
| `demo.html:5825-5939` | 粒子、弹壳、贴花、特效 `Cf` | 拆到 `fx` |
| `demo.html:5939` | 程序化音频 `c_`、输入 `v_`、玩家 `x_`、战斗 `zv` | 拆为四个独立模块 |
| `demo.html:5939-6065` | 武器模型、第一人称动画和开火逻辑 `dm` | 拆到 `weapon` |
| `demo.html:6065-6087` | 敌人模型、AI、对象池和管理器 `Em` | 拆到 `enemies` |
| `demo.html:6087-6110` | HUD `hM`、设置存储 | 拆到 `ui` |
| `demo.html:6110-6202` | 菜单 `pM`、任务状态机 `mM` | 拆到 `ui/menus` 和 `game` |
| `demo.html:6202-6209` | 启动 `QC`、主循环、bench、showcase、调试全局 | 拆到 `main`、`debug` |

`demo.html:4191` 还包含 `sa/Ly`，属于 Three.js `BufferGeometryUtils` 的合并逻辑，应归入第三方工具，而不是业务几何代码。

### 2.2 当前正式模块及公开职责

| 当前工厂 | 当前主要输出 | 职责与依赖 |
|---|---|---|
| `Hg` → `render` | `renderer/scene/camera/viewCamera`、`post`、`lightPool`、`frame`、`resize`、`setQuality`、`onLevelReady`、`addPrePass`、`stats` | 创建 Three.js 渲染器、相机、天空、光照、阴影、后处理和动态分辨率；读取 `quality/params/level/time` |
| `Gg` → `mats` | `get`、`emissive`、`decal/label/number`、`prewarm`、`update`、`stats`、`uniforms` | GPU 程序化纹理、标准材质补丁、贴花与文字；依赖 `renderer/quality/params` |
| `d3` → `physics` | `addBox/removeBox/build`、`raycast`、`lineOfSight`、`groundHeight`、`moveCapsule`、`nav` | AABB 碰撞、胶囊移动、地面查询、视线、导航网格和 A*；读取 `level.groundSurfaceAt` |
| `Yg` → `props` | `names/has/build` | 道具构建器注册、缓存和降级；依赖 `mats`，碰撞数据挂在 `userData` |
| `C1` → `level` | `playerStart`、`objectives`、`extraction`、`enemySpawns`、`coverPoints`、`interiorBoxes`、`cinematicPath`、`groundSurfaceAt`、`update` | 组装港区、合并静态几何、配置任务和刷怪点；依赖 `props/mats/physics/scene` |
| `pv/Eb` → `backdrop` | `update`、`root`、`boat/crane/ship`、`colliders`、`extractionPoint`、`stats` | 背景大型模型和动画，并向物理注册碰撞体 |
| `O1` → `ground` | `puddleDepth/isPuddle/wetnessAt/seaHeight`、`setRain/setReflections`、`update`、`planar` | 地面和水面材质、雨、积水查询、平面反射；向 `render.addPrePass` 注册反射 |
| `Cf` → `fx` | `update/clear`、`muzzleFlash/tracer/impact/explosion/shell/smoke/debris/decal`、`addEmitter`、`stats` | 粒子池、弹壳、碎片、贴花、爆炸和持续发射器；依赖 `physics/ground/render/mats/events` |
| `c_` → `audio` | `play/loop/update/resume`、`setIntensity/setInterior/setVolume/setPaused`、`ready/selfTest/debug` | Web Audio 合成、音频池、空间化、音乐分层、事件音效；读取 `camera/enemies/level/game` |
| `v_` → `input` | `move/look/fire/ads/sprint/crouch`、`down/pressed`、`setGameplay`、`requestLock/exitLock`、`update/endFrame` | 键鼠、Pointer Lock、拖拽降级、触屏、手柄；通过 `input:lock` 通知游戏 |
| `x_` → `player` | `pos/eye/vel/forward/yaw/pitch`、`health/alive/enabled`、`reset/damage/heal`、`addRecoil/addShake/setFov/update` | 移动、碰撞、生命、相机、后坐力、脚步和落水救援；依赖 `input/physics/ground/weapon/render` |
| `zv` → `combat` | `stats/reset`、`playerShot/enemyShot/explode` | 弹道命中、伤害、爆炸和统计；依赖 `physics/enemies/player/events` |
| `dm` → `weapon` | `ammo/reserve/ads/spread/state`、`update/reset`、`muzzleWorld/reloadNow/addAmmo/setWetness/setVisible/snap` | 武器模型、射击、换弹、瞄准、第一人称动画；依赖 `input/player/combat/fx/render/rng` |
| `Em` → `enemies` | `list/spawn/raycast/aliveCount/clear/alert/update`、`TUNE/debug` | 飞鸥和猎犬对象池、AI、攻击令牌、弹丸和残骸；依赖 `physics/player/level/render/mats/events` |
| `hM` → `hud` | `show/update/reset`、目标、标记、提示、字幕、警告、命中反馈 | 每帧读取 `player/weapon/camera/input/time`，并订阅战斗事件 |
| `pM` → `menus` | `show/closePanel`、设置、死亡和结算数据 | 通过回调执行 `deploy/resume/restart/retry/redeploy`，设置写入 `localStorage` |
| `mM` → `game` | `state/run/start/pause/resume/update/debugCut` | `title/intro/playing/paused/dead/complete` 状态机、目标、波次、撤离和评级 |

---

## 3. 启动顺序、主循环与模块联系

### 3.1 启动顺序是硬约束

`QC`（`demo.html:6202`）的正式游戏启动顺序如下：

1. 创建共享上下文 `G`：`THREE/params/events/rng/time/quality`。
2. `Hg`：创建渲染器；随后把 `renderer/scene/camera/viewCamera` 提升到 `G`。
3. `Gg`：生成材质。
4. 创建 `physics` 和 `props`。
5. 创建 `input`。
6. `C1`：创建关卡并登记大量碰撞体。
7. `pv`：创建背景并登记碰撞体。
8. `O1`：创建地面、水面、雨和反射。
9. **`physics.build()`：在场景碰撞体登记完后统一构建导航。**
10. `Cf`：创建特效。
11. `c_`：创建音频；`noaudio` 时使用降级实现。
12. `x_`、`zv`：创建玩家和战斗。
13. `dm`：创建武器。
14. `Em`：创建敌人管理器和对象池。
15. `hM`、`mM`：创建 HUD 和任务状态机。
16. `render.onLevelReady()`：室内环境捕获、着色器预编译。
17. 设置调试入口，隐藏启动画面，进入 `renderer.setAnimationLoop`。

不能随意把 `physics.build()` 提前，也不能在 `render.onLevelReady()` 之后才添加正式关卡对象。材质、关卡和渲染器的预编译顺序也应保持。

### 3.2 每帧更新顺序

当前主循环的顺序为：

```text
input.update
  → game.update（决定是否模拟 gameplay）
  → player.update → weapon.update → enemies.update
  → 武器湿润度更新
  → 非 paused 时：fx / ground / level / backdrop / mats
  → audio.update → hud.update
  → showcase 相机覆盖 / bench
  → render.frame
  → input.endFrame
```

注意：

- `game.update` 先于玩家和武器，状态切换会影响本帧后续模块是否运行。
- `paused` 时仍更新 HUD、音频并渲染，但正式 gameplay 和场景动画停止。
- `title` 不运行玩家、武器、敌人更新，但场景、背景、地面和音频继续运行。
- `input.endFrame` 必须最后执行，否则 `pressed` 和本帧视角增量可能提前清空。
- 武器湿润度目前在主循环内计算，不是武器模块独立完成的；拆分时可保留在主循环，也可提取为 `weapon-environment` 协调器。

### 3.3 直接依赖关系

```text
core/config/events/rng
        ↓
      render ───────────────┐
        ↓                   │ addPrePass
      mats                  │
        ↓                   │
props → level → physics.build│
  ↓       ↓                 │
backdrop ─┘                 │
ground ─────────────────────┘
  ↓
physics → player → weapon → combat
   ↑        ↓         ↓        ↓
   └──── enemies ←────┴────────┘
           ↓
fx / audio / hud 读取上述模块状态并订阅事件
           ↓
game 协调所有模块，main 驱动每帧更新
```

实际代码不是严格的单向图，主要环如下：

| 环或双向关系 | 当前表现 | 拆分建议 |
|---|---|---|
| `player ↔ weapon` | 玩家读取 `weapon.ads`；武器读取玩家状态并调用后坐力、震动 | 用只读 `PlayerView` 和 `WeaponView` 接口；后坐力通过明确命令调用，不共享整个对象 |
| `game ↔ audio` | 游戏调用音频控制方法；音频读取 `game.state` | 音频只订阅 `game:state`，避免反向读取整个 `game` |
| `game ↔ player/enemies` | 游戏调用 `reset/spawn/clear`；实体事件改变游戏状态 | 保留命令 + 事件模式，事件负载只带必要数据 |
| `menus ↔ game` | 游戏创建菜单，菜单按钮回调游戏动作 | 菜单只接收 `GameActions` 接口，不引用 `game` 实体 |
| `ground → render → level` | 地面注册反射 pre-pass；渲染读取关卡室内区域 | 定义 `RenderPrePass` 和 `InteriorProvider` 小接口 |
| `enemy manager ↔ enemy entity` | 管理器和实体共享 AI 上下文、攻击令牌和事件 | 管理器注入 `EnemyServices`，实体不反向 import 管理器文件 |

### 3.4 事件关系

事件总线由 `Dy` 实现。音频模块通过本地 `ln` 包装订阅，不能只搜索 `.events.on` 来判断订阅者。

| 事件 | 生产者 → 主要消费者 | 用途 |
|---|---|---|
| `weapon:fire` | weapon → enemies、audio | 枪声、敌人听觉警觉 |
| `weapon:dry/reload/melee` | weapon → audio | 武器音效与换弹阶段 |
| `impact` | combat、enemies → fx、audio | 命中粒子、贴花、材质音效 |
| `shell:bounce` | fx → audio | 弹壳落地声音 |
| `explosion` | fx → audio、player、enemies | 爆炸音效、震屏和警觉 |
| `player:step/jump/land` | player → fx、audio | 脚步、落地、水花 |
| `player:hit` | player → hud、game、audio | 方向伤害、战斗强度、受伤音效 |
| `player:dead` | player → game、audio | 死亡状态和音乐 |
| `player:rescued` | player → game | 落水救援提示 |
| `player:hitEnemy` | combat → hud | 命中、弱点和击杀标记 |
| `enemy:spawn/alert` | enemies → audio、game | 敌人循环音、警觉提示 |
| `enemy:telegraph/fire/melee/step` | enemies → audio | 攻击和移动音效 |
| `enemy:killed` | enemies → combat、hud、audio | 统计、击杀反馈、死亡音效 |
| `enemy:hit` | enemy entity → 事件总线 | 当前主要作为扩展点；直接视觉反馈走 `impact` |
| `input:lock` | input → game | 鼠标捕获丢失时暂停或提示 |
| `game:state` | game → audio、enemies | 音乐状态、回标题时清理敌人 |
| `objective:progress` | game → 事件总线 | 中继切断进度，当前对象状态也由 game 直接设置 |
| `objective:done/all` | game → audio | 中继完成和全部完成音效 |
| `extraction:reached` | game → audio | 撤离完成 |
| `radio:line` | hud → 事件总线 | 无线电字幕扩展点 |
| `ui:click/hover` | menus → audio | UI 音效 |
| `thunder` | ground → render、audio | 天空闪光和雷声 |
| `quality:auto` | render → 事件总线 | 动态降级通知 |

事件名称应先集中到 `core/events.js` 的常量表，再逐步为负载补 JSDoc 类型；不要在拆分过程中顺手改名，否则会切断隐性订阅。

### 3.5 共享状态与隐藏耦合

- `G` 上的模块可任意互相访问，导致 import 图不能完全代表真实依赖。
- `render.post` 被玩家、游戏和 showcase 直接修改，是共享的视觉状态。
- `G.quality` 会被渲染器动态降级逻辑替换，设置界面又读取它。
- `level.interiorBoxes` 同时影响渲染室内环境、体积光、音频混响和武器湿润度。
- `level.objectives` 同时被 game、HUD 和 audio 使用；对象的 `userData.setState` 由 game 直接调用。
- 大量模块级临时 `Vector3/Matrix4/Quaternion` 用于避免分配，拆分时必须保持为对应模块私有，不能误变成跨模块可写状态。
- `Math.random`、`G.rng` 和多个局部随机生成器并存。截图回归必须固定种子，且不能假定所有效果都能由 `G.rng` 完全确定。

---

## 4. 推荐目标架构

### 4.1 技术路线

建议使用**原生 ES Modules**，继续支持静态 HTTP 服务，不强制引入框架。

- Three.js 固定为当前 r180，拆分和升级分两件事做。
- 若不引入构建工具，GLSL 先放在 `shaders/*.js` 中，以 `export const shader = String.raw` 导出；不要直接改成浏览器无法原生导入的 `.glsl` 文件。
- 各模块使用 `createX(deps)` 工厂，返回与当前相近的公开接口。
- `G` 只在 `main.js` 组合根保留。新模块优先接收显式依赖，例如 `createPlayer({ input, physics, ground, camera, events })`。
- 用 JSDoc 描述接口和事件负载，避免为了拆分同时引入 TypeScript 和构建链。
- 先移动代码，再重命名；不要在一个迁移步骤里同时改架构、算法、画面和玩法。

### 4.2 建议目录

```text
demo.html                         # 仅 HTML 外壳、canvas、启动容器、module 入口
src/
  main.js                         # 启动顺序、主循环、错误边界
  styles/
    base.css                      # tokens、页面、boot、通用按钮
    hud.css                       # 罗盘、准星、生命、弹药、目标标记
    touch.css                     # 触屏控件及触屏 HUD 偏移
    menus.css                     # 标题、暂停、死亡、结算、设置面板
    responsive.css                # 窄屏、矮屏、减少动画、中文排版
  core/
    context.js                    # 仅限组合根共享的 time/params/quality
    events.js                     # EventBus 与事件名常量
    rng.js                        # 随机数工具
    math.js                       # clamp/lerp/smoothstep/damp
    config.js                     # oi/Mn/en/Pi、画质表 Pr
    stubs.js                      # 可选模块降级实现
  vendor/
    three.module.js               # 固定 r180；也可改为 npm 依赖，但需单独决策
    BufferGeometryUtils.js        # 当前使用的 mergeGeometries 等
  geometry/
    primitives.js                 # $e/Wi/ot/Fn 等基础几何
    merge.js                      # Ii/By/Qi、材质分桶和静态合并
    builders.js                   # jn/io 等场景构建辅助
  render/
    create-renderer.js            # Hg 的公开生命周期
    quality.js                    # 动态分辨率、自动降级
    sky.js                        # 天空网格、环境捕获、雷声闪光
    shadows.js                    # 阴影视锥和软阴影补丁
    post-processing.js            # 后处理调度、render targets
    light-pool.js                 # 动态光源池
    shaders/
      sky.js
      shadow.js
      post.js
  materials/
    create-materials.js           # Gg、材质缓存和公开 API
    texture-generator.js          # GPU 纹理生成
    material-patches.js           # onBeforeCompile 补丁
    canvas-decals.js              # 文字、号码、贴花
    shaders/
      common.js
      surfaces.js
      weathering.js
  physics/
    create-physics.js             # AABB、raycast、capsule、LOS
    navigation.js                 # 网格、A*、路径平滑、随机点
  world/
    create-level.js               # C1、静态合并、任务数据输出
    level-data.js                 # 出生点、刷怪点、撤离点、运镜路径
    create-backdrop.js            # Eb/pv 及背景动画
    create-ground.js              # O1、地面查询和反射协调
    props/
      create-props.js             # Yg、注册表、缓存
      containers.js
      barriers.js
      industrial.js
      cargo.js
  fx/
    create-fx.js                  # Cf 的公开 API 和事件订阅
    particles.js                  # 粒子池和实例属性
    decals.js                     # 弹孔、焦痕
    shells-debris.js              # 弹壳、碎片
    shaders/
      particles.js
  audio/
    create-audio.js               # 音频图、池、空间化、事件绑定
    synth.js                      # 基础合成算法
    presets.js                    # Go 音效配置
    music.js                      # 分层音乐
  input/
    create-input.js               # 统一动作状态和帧末清理
    pointer-lock.js               # 键鼠、Pointer Lock、拖拽降级
    touch.js                      # 触屏 DOM 和手势
    gamepad.js                    # 标准手柄
  player/
    create-player.js              # x_
    create-combat.js              # zv
  weapon/
    create-weapon.js              # dm 的射击与公开状态
    model.js                      # 枪械几何
    viewmodel-animation.js        # 换弹、瞄准、后坐力、弹簧动画
    optic.js                      # 瞄具和镜片 shader
  enemies/
    create-enemies.js             # Em、对象池、弹丸、公开 API
    ai-context.js                 # 感知、警觉、攻击令牌
    gull.js
    hound.js
    rigs.js                       # 模型、骨骼和合并
  ui/
    create-hud.js                 # hM
    create-menus.js               # pM，只依赖 GameActions
    settings.js                   # localStorage、设置校验
  game/
    create-game.js                # mM 状态机
    objectives.js                 # 中继交互和撤离
    waves.js                      # 刷怪评分、波次和追击
  debug/
    bench.js                      # eP
    showcase.js                   # 各模块展示入口
    globals.js                    # __G/__stats/__setShot 等显式调试接口
```

不必把每个小 helper 都独立成文件。上表是职责边界，不是文件数量指标；小模块可在实施时合并。

### 4.3 模块公开接口建议

| 目标模块 | 应公开 | 不应公开 |
|---|---|---|
| `create-renderer` | `frame/resize/setQuality/onLevelReady/addPrePass/stats`、只读相机和渲染器 | 后处理内部 render targets、阴影补丁临时变量 |
| `create-materials` | `get/emissive/decal/label/prewarm/update/stats` | 纹理生成中间缓存和补丁临时对象 |
| `create-physics` | 碰撞注册、查询、`build`、只读 `nav` | 导航内部堆、代数数组和 dirty 标记 |
| `create-level` | 任务数据、场景根节点、地面查询、`update` | 静态合并过程和道具构建局部变量 |
| `create-player` | 只读状态、`reset/damage/heal/addRecoil/addShake/setFov/update` | 弹簧状态、落地计时器等内部实现 |
| `create-weapon` | 弹药和 ADS 只读视图、`update/reset/reloadNow/muzzleWorld` | 动画关键帧内部状态、调试开关（正式接口中） |
| `create-enemies` | `spawn/raycast/aliveCount/clear/alert/update`、只读列表 | 敌人私有 `_activate/_update`、攻击令牌内部计数 |
| `create-hud` | `show/update/reset` 和 game 需要的提示方法 | DOM 节点和每帧缓存 |
| `create-game` | `state/start/pause/resume/update` | 波次队列、交互计时等可变内部状态 |

实体当前暴露的 `pos/health/ammo` 可被多处读取。第一阶段可以保留字段以降低成本，后续再改为只读 getter，不要在机械拆分时一并完成。

---

## 5. 分阶段迁移步骤

每一步都应独立提交、独立验证。前一步未通过时不要继续扩大改动。

### 阶段 0：建立行为基线

- 记录标题、开场、 gameplay、暂停、死亡、三处目标和撤离的当前行为。
- 记录 `?shot`、`?autostart`、`?bench`、`?show`、画质开关和 `post=0` 的用途。
- 固定 `seed` 和 `dt`，保存关键画面与 `__stats()`。
- 确认当前文件语法有效，记录 `window.__errors`。

验证：基线可操作、可重复，后续比较不依赖主观记忆。

### 阶段 1：HTML 与 CSS 脱离

- 将样式按 `base/hud/touch/menus/responsive` 提取。
- HTML 只保留容器、启动画面和脚本入口。
- 暂不移动 JavaScript 业务逻辑。

验证：选择器和 DOM id 不变；标题、HUD、触屏、设置面板、窄屏和减少动画样式一致。特别检查后部中文排版规则对矮屏规则的覆盖。

### 阶段 2：第三方依赖与核心工具

- 固定 Three.js r180 和 BufferGeometryUtils，建立 import 映射。
- 提取 `Pr/zy`、`Dy`、`il`、数学函数、环境常量和 stubs。
- 保留一份“压缩别名 → Three.js 导出”的映射表，机械处理引用后再删除别名表。

验证：引擎版本保持一致；事件订阅/退订、随机序列和画质默认值不变。

### 阶段 3：几何、渲染和材质

- 先提取共享几何工具，再拆 `sky/shadows/post/light-pool/create-renderer`。
- 提取材质生成和 shader patch；GLSL 先以 JS 字符串导出。
- 保持 `render → mats` 初始化顺序及 `onLevelReady` 预编译。

验证：高级渲染和 forward fallback 都能启动；检查软阴影、室内环境、积水反射、武器镜片、材质缓存 key 和控制台 shader 错误。

### 阶段 4：物理、道具和场景

- 拆出物理和导航，再拆道具注册表、道具构建器、关卡、背景和地面。
- 保留所有碰撞体 `surface/tag/noNav/bulletOnly/playerOnly` 数据。
- 严格保持 `level/backdrop/ground → physics.build` 顺序。

验证：玩家不穿透、台阶和仓库可行走、命中表面正确、敌人寻路一致、撤离艇碰撞和室内区域一致。

### 阶段 5：特效、音频和输入

- 拆粒子池、弹壳、贴花和持续发射器。
- 拆音频合成、预设、音频图和事件绑定；保留无音频降级。
- 拆键鼠、Pointer Lock、触屏和手柄，保持 `endFrame` 最后执行。

验证：射击/爆炸/脚步音效、空间化、音乐状态、暂停行为、鼠标丢失暂停、触屏双摇杆和手柄按键不变。

### 阶段 6：玩家、战斗、武器和敌人

- 按 `player → combat → weapon → enemies` 迁移。
- 将玩家与武器的双向访问整理为小接口，但暂不改变数值。
- 敌人管理器通过 `EnemyServices` 注入感知、物理、事件和特效依赖。

验证：移动、跳蹲、后坐力、换弹、命中、弱点、伤害、飞鸥弹丸、猎犬寻路、攻击令牌和对象池复用一致。

### 阶段 7：UI、任务状态和组合根

- 拆 HUD、菜单、设置、目标、波次和 game 状态机。
- 菜单只接收动作回调；game 不再创建任意具体 UI 细节。
- `main.js` 成为唯一知道完整启动顺序和主循环的文件。

验证：完整跑通标题到撤离、死亡重试、暂停设置、结算评级和再次出击。

### 阶段 8：调试入口与清理

- 将 bench、showcase 和全局调试 API 集中到 `debug`。
- 保留明确的开发入口，正式构建可选择不加载。
- 最后再重命名压缩变量、整理注释、删除不再需要的兼容别名。

验证：开发调试能力不丢失；正式模式不依赖 `window.__G` 才能运行。

---

## 6. 注释审计

### 6.1 总体评价

业务注释主要是 CSS 分区注释和 GLSL 算法/视觉意图注释。它们大多解释了非显然的数学处理、抗锯齿策略、性能权衡或视觉目标，**合理且应保留**。

需要改进的不是“注释太多”，而是：

- 文件头注释包含 `owned by the Game agent` 等过程信息，不适合作为长期源码说明。
- `SALTLINE_SKY/SHADOW/POST` 不是普通装饰注释：它们参与 shader 错误分类，不能误删。
- 物理、导航、AI 和主循环几乎没有解释关键设计选择的注释。
- 部分 GLSL 已有“做什么”，可在拆分时补“参数单位、取值范围和为什么避免某种 artifacts”，但不要逐行复述代码。

以下按连续区间覆盖全部业务注释；“保留”表示迁移时随对应模块一起移动。

### 6.2 CSS 注释

| 位置 | 作用 | 合理性 | 建议 |
|---|---|---|---|
| `demo.html:9` | 文件归属、整体视觉风格、分区目录 | 风格说明有用，`game/ui.css` 和 agent 归属是当前单文件/生成过程的痕迹 | **改写**：保留设计目标，删除 agent 归属，改为真实文件路径 |
| `31` | boot 启动区分区 | 合理 | 保留到 `base.css` |
| `41-65` | HUD 总区、罗盘刻度与标记 | 长样式表中导航有效 | 保留到 `hud.css` |
| `67-77` | 任务追踪 | 合理 | 保留 |
| `79-83` | 敌情警告 | 合理 | 保留 |
| `85-96` | 准星和命中标记 | 合理 | 保留 |
| `98-103` | 方向伤害 | 合理 | 保留 |
| `105-114` | 交互提示 | 合理 | 保留 |
| `116-123` | 击杀信息和临时消息 | 合理 | 保留 |
| `125-133` | 仅受伤时显示的生命区 | “仅受伤”解释了显示条件，有价值 | 保留 |
| `135-149` | 弹药区 | 合理 | 保留 |
| `151-160` | 世界坐标目标菱形 | 合理 | 保留 |
| `162-166` | 无线电字幕 | 合理 | 保留 |
| `168-185` | 触屏控件 | 合理 | 保留到 `touch.css` |
| `186-192` | 触屏布局避开拇指区域 | 解释布局原因，不是复述样式 | 重点保留 |
| `194-210` | 菜单、标题阅读遮罩、死亡遮罩 | 视觉意图明确 | 保留到 `menus.css` |
| `211-235` | 标题页 | 合理 | 保留 |
| `236-246` | 宽屏操作速览，其余由操作面板覆盖 | 解释响应式显示条件 | 保留 |
| `248-263` | 暂停、死亡、结算卡片 | 合理 | 保留 |
| `265-299` | 设置和操作面板 | 合理 | 保留 |
| `300-306` | 开场地点卡片 | 合理 | 保留 |
| `308-330` | 窄屏和矮屏适配 | 合理，但后续覆盖关系需另行检查 | 保留并合并到 `responsive.css` |
| `332-337` | 减少动画偏好 | 无障碍意图明确 | 保留 |
| `339-346` | 中文排版和标题比例 | 有用，但属于后补覆盖块，和前文规则重复 | **改写并归并**，说明是中文排版基础规则还是响应式补丁 |

### 6.3 标记、天空和阴影

| 位置 | 作用 | 合理性 | 建议 |
|---|---|---|---|
| `4207` | `SALTLINE_SKY` shader 标记 | `Hg` 用它识别天空 shader 编译错误 | **必须保留**，改为命名常量 |
| `4296` | `SALTLINE_SHADOW` 及软阴影函数起点 | 用于识别启用了自定义阴影 chunk 的材质 | 必须保留，不可当普通注释删除 |
| `4222-4228` | 晴空、地平线和太阳米氏光晕 | 解释视觉分层 | 保留 |
| `4230-4243` | 云层、云向、底部波纹和远景抗锯齿 | 同时说明算法和 artifact 避免方式 | 重点保留 |
| `4243-4252` | 云隙、太阳穿孔和薄云 | 解释非显然的视觉约束 | 保留 |
| `4254-4268` | 云层自阴影、冷暖光和燃烧边缘 | 解释光照模型和艺术方向 | 保留 |
| `4269` | 云内闪电 | 合理 | 保留 |
| `4272` | 远处云融入地平线 | 合理 | 保留 |
| `4279` | 太阳盘不进入环境捕获 | 说明环境光与方向光的职责，避免重复光照 | 重点保留 |
| `4284` | 地平线下海雾/地面反射 | 合理 | 保留 |
| `4291` | 限制 PMREM 高亮 fireflies | 解释数值截断原因 | 重点保留 |
| `4298-4299` | 阴影视锥宽度和深度单位 | 单位说明有用 | 保留 |
| `4312-4319` | 接收面深度偏差及上限 | 解释阴影 acne 控制和单位 | 重点保留 |
| `4321-4322` | blocker search 和米到 UV 转换 | 合理 | 保留 |
| `4332` | 半影随遮挡距离增长 | 核心算法意图 | 保留 |
| `4343` | 阴影贴图边缘淡出 | 避免边界显示，有价值 | 保留 |
| `4349` | `SALTLINE_POST` 标记 | 与 pass 名一起用于后处理错误定位 | **必须保留**，改为命名常量 |

### 6.4 后处理与材质

| 位置 | 作用 | 合理性 | 建议 |
|---|---|---|---|
| `4362` | 精确 texel fetch，避免掠射地面 AO 条带 | 解释 bug 成因和修复策略 | 重点保留 |
| `4425` | 双叶相位函数 | 解释逆光与侧光平衡 | 保留 |
| `4431` | 近眼体积光采样更密 | 解释采样分布 | 保留 |
| `4435-4439` | 室内灰尘和近强光束/远景克制 | 说明场景特例和艺术方向 | 保留；室内盒来源可补一句 |
| `4445` | 远几何的解析雾延续 | 解释 raymarch 距离外处理 | 重点保留 |
| `4477` | 半分辨率缓冲联合双边上采样 | 合理 | 保留 |
| `4492-4495` | AO 仅作用于环境光并带冷色 | 避免向阳面脏光晕，有价值 | 保留 |
| `4532` | 首次下采样 Karis 平均 | 抑制 fireflies 且保留太阳 | 保留 |
| `4569` | 中央加权测光 | 合理 | 保留 |
| `4584` | NaN 和首帧保护 | 防御性边界说明 | 保留 |
| `4615-4626` | AgX 来源和 punchy 风格 | 算法来源与视觉目标明确 | 保留 |
| `4647-4658` | 镜头眩光、鬼影和光环 | 长 shader 分区有效 | 保留 |
| `4667-4672` | 径向色散和 ADS 周边柔化 | 解释 gameplay 驱动效果 | 保留 |
| `4675-4684` | bloom、镜头污渍、太阳眩光和曝光 | 合理 | 保留 |
| `4687` | ACES 与 AgX 混合色调映射 | 解释高光和暖色取舍 | 保留 |
| `4690-4707` | 调色、饱和度、暗角和受伤红边 | 合理 | 保留 |
| `4732` | 锐化在强边缘处减弱，避免与 FXAA 冲突 | 解释多算法协调 | 重点保留 |
| `4735` | 亮度加权动态胶片颗粒 | 合理 | 保留 |
| `4740` | 天空渐变抖动去色带 | 合理 | 保留 |
| `4765-4780` | 分形噪声、Voronoi、划痕函数的输出含义 | 参数和返回值说明有用 | 保留 |
| `4796-4811` | 锈蚀 patch、漆面损伤模型、损伤聚簇和拉伸 | 核心材质模型说明 | 重点保留 |
| `4908-4909` | 封闭剂和交通磨损区域 | 解释表面磨损逻辑 | 保留 |
| `4937-4939` | 污垢膜、垂直雨痕和亮色水痕 | 合理 | 保留 |
| `5085` | 上层防水布滴水末端 | 合理 | 保留 |
| `5214-5215` | 大褶皱和细皱纹 | 合理 | 保留 |
| `5363` | 雨水湿润方向性 | 解释上下表面差异 | 保留 |
| `5375` | 接地潮湿飞溅带 | 合理 | 保留 |
| `5408-5415` | 铁丝网 mip、亚像素抖动和亮度补偿 | 解释距离抗锯齿和过曝规避 | 重点保留 |

### 6.5 地面、水面、粒子和武器镜片

| 位置 | 作用 | 合理性 | 建议 |
|---|---|---|---|
| `5484` | 基础层 4-tap B 样条双三次采样 | 解释近景不出现 texel 边的原因 | 重点保留 |
| `5494-5495` | 稀疏雨滴环生命周期及返回坡度 | 算法和返回值都清楚 | 保留 |
| `5518-5549` | 大尺度 mask、平铺细节、伸缩缝、裂缝、基础色、骨料和交通抛光 | 长地面 shader 的必要分区 | 保留 |
| `5552-5561` | 油污、标线磨损、放大采样和厘米级掉漆 | 解释世界空间程序噪声的价值 | 保留 |
| `5579-5599` | 积水、湿润带、水深颜色与粗糙度渐变 | 说明连续材质模型，避免黑色切口 | 重点保留 |
| `5606` | 世界 XZ 坡度和镜面破碎 | 合理 | 保留 |
| `5639-5642` | 湿地反射与积水反射的差异 | 视觉意图明确 | 保留 |
| `5680` | 码头墙和船体周围泡沫/浮垢 | 场景区域说明有用 | 保留 |
| `5694` | 风成水面结构 | 合理 | 保留 |
| `5723` | 太阳 glitter 的方位和破碎 | 合理 | 保留 |
| `5740` | 屋顶开口允许雨水进入仓库 | 连接几何和降雨逻辑，重要 | 保留并链接 `level.interiorBoxes/skylights` |
| `5750` | 南檐滴水线和自由落体高度 | 单位与场景约束明确 | 保留 |
| `5792` | 玩家附近雨更密 | 说明性能/视觉策略 | 保留 |
| `5817` | 水花皇冠状边缘和飞沫 | 合理 | 保留 |
| `5826-5836` | 实例属性布局、模式、颜色、年龄、太阳可见性和像素尺寸 | 对紧凑 GPU 数据格式非常关键 | **改为正式数据结构文档并保留注释** |
| `5856` | 限制近镜头 tracer 的屏幕宽度 | 避免异常粗大，有价值 | 保留 |
| `5902-5915` | 烟雾侵蚀、火球层次、软相交、法线和前向散射 | 核心粒子 shader 说明 | 保留 |
| `5920-5921` | 非 additive 火球的遮挡和重叠形状 | 解释混合模式选择原因 | 重点保留 |
| `5930` | 输出变换后的预乘处理 | 防止颜色管线错误 | 保留 |
| `5947` | 真实瞄具镜片倾角 | 物理依据说明 | 保留 |
| `5955` | 偏离枪管轴角度正切 | 数学含义说明 | 保留 |
| `5963` | 弱光晕供 bloom 使用 | 解释后处理联动 | 保留 |
| `5966` | 镀膜的天空/太阳反射和掠射角增强 | 合理 | 保留 |
| `5973` | 蓝到琥珀色镀膜、斜向光泽带和暗边 | 视觉结构说明 | 保留 |
| `5978` | 离轴仍可见的微弱发光 | 合理 | 保留 |

### 6.6 建议新增的注释

以下代码目前缺少必要“为什么”说明，拆分时建议补充简短设计注释，而不是逐行翻译：

- `physics.moveCapsule`：水平子步、台阶高度、墙面滑动和地面吸附的约定。
- `navigation.findPath`：A*、禁止切角和路径视线平滑。
- `enemies.requestToken`：限制同时攻击者数量，避免所有敌人同帧集火。
- `game.Q`：刷怪点评分中的距离、视线遮挡和近期使用惩罚。
- `main` 主循环：为什么 `game` 先更新、`input.endFrame` 最后执行，以及暂停时哪些系统仍运行。
- `render.onLevelReady`：为什么必须在正式关卡创建后捕获室内环境和预编译。
- `level` 静态合并：`noMerge`、动态对象和标签 atlas 的边界。

---

## 7. 风险与验证清单

| 风险 | 原因 | 验证方式 |
|---|---|---|
| Three.js 压缩别名失效 | 业务代码直接使用 `W/Qe/Qt` 等闭包别名 | 先建立映射并静态搜索残留，不升级版本 |
| 着色器补丁失效 | 修改了 `It.shadowmap_pars_fragment`，依赖 chunk 布局和 patch 标记 | 检查软阴影、shader 控制台和 forward fallback |
| shader 字符串拆坏 | 模板字符串中插值、include 替换和标记共同生效 | 对比编译结果，逐类测试 sky/post/material/fx/optic |
| 初始化顺序变化 | 碰撞注册、导航构建、室内捕获和预编译有先后要求 | 按阶段检查启动日志和首帧 |
| 事件漏订阅 | 音频通过 `ln` 间接订阅，不只 `.events.on` | 使用事件表逐一触发射击、命中、目标、暂停和死亡 |
| 状态共享被误删 | `render.post`、`level.interiorBoxes`、ADS 和弹药跨模块读取 | 完整 gameplay 回归，不只检查模块 import |
| 更新顺序变化 | `pressed`、相机、武器和渲染对帧顺序敏感 | 检查单帧输入、连发、暂停恢复和鼠标丢失 |
| 对象池生命周期变化 | 敌人、粒子、动态光源复用隐藏对象 | 多波次重复生成/清理，检查不可见对象和残留声音 |
| 降级路径被掩盖 | `dr` stub 会让模块失败后继续运行 | 启动后检查模块 `stub` 标记，不能把无报错等同于完整成功 |
| 动态画质状态不一致 | renderer 可替换 `G.quality` | 测试自动降级和设置面板显示 |
| 调试代码形成反向依赖 | showcase 会包装 `__setShot`，bench 读取所有模块 | 调试功能集中到组合根，正式模块不 import debug |
| DOM 监听器泄漏 | 当前单页生命周期下不明显，模块化后可能重复创建 | 为工厂补 `dispose`，重复挂载测试 |
| 随机结果不可比 | 多路随机生成器并存 | 固定种子和 dt，同时接受部分视觉粒子需单独容差 |

建议后续实际拆分时，每一步至少执行：

1. 所有 JS 文件的语法检查。
2. 本地 HTTP 服务下启动，确认 `__ready === true`、`__fatal === null`，并检查 `__errors`。
3. 标题 → 开场 → gameplay → 暂停/恢复 → 死亡/重试的基本路径。
4. 三处中继交互、全部波次和撤离结算。
5. 键鼠、拖拽降级、触屏和手柄输入。
6. `post=0`、`noaudio`、低画质和高画质路径。
7. 同一 seed/dt 下的关键画面对比和 `__stats()` 对比。

---

## 8. 不确定项与边界

- 本次未实际运行游戏，因此运行期表现和视觉一致性结论来自代码路径分析，不作为实测结论。
- 多个模块位于同一超长行，文中的行区间是近似范围；实施时应以 `Hg/Gg/d3/Yg/C1/pv/O1/Cf/c_/v_/x_/zv/dm/Em/hM/pM/mM/QC` 为定位锚点。
- `props` 和 `backdrop` 中有大量领域构建器，目标目录按职责族划分即可，具体每个构建器归属可在移动时以其注册名和调用方再次确认。
- 内嵌 Three.js 的注释按约定未逐条审计；它应保持为独立第三方依赖，不应与业务注释一起重写。
