# 现状体检报告 · 糖葫芦历险记

> **2026-11-25 更新**：本文描述的问题已在 `feat/cozy-overhaul` 分支全部修复（相机/生成器/可躲性/HUD/单位），
> 视觉方向与实现见 [ART_DIRECTION.md](ART_DIRECTION.md)。本报告保留，作为"为什么这样改"的证据链。

> 日期：2026-11-25 · 被测版本：`main@40734ac` · 方法：浏览器无头复现 + 逐帧回放
> 关联文档：[改造路线图](ROADMAP.md) · 预览工具：[tools/preview](../tools/preview/index.html)

## 0. 一句话结论

**能编译，不能玩。** 主角被画在屏幕外 1000 多像素处，障碍物在玩家看不见的地方判死，水坑无法躲避——实测每局 3~5 秒结束，且玩家完全看不懂自己是怎么死的。

下面每一条都有可复现的数字，不是"感觉"。

---

## 1. 测试方法（可复现）

微信开发者工具无法在 CI 里跑，所以我给项目做了一个**浏览器预览壳**（`tools/preview/`）：用最小 `wx` mock 替换 `wx.createCanvas / getSystemInfoSync / Storage`，并把 `requestAnimationFrame` + `performance.now` 换成**可手动推进的虚拟时钟**。这样可以：

- 固定 60fps 逐帧推进，任何一次运行结果完全一致（确定性回放）；
- 截图任意帧；
- 通过 `window.__game` 读取内部状态（`game.js` 末尾已加这行，真机无影响）。

复现命令：

```powershell
cd <repo>
python -m http.server 8777 --bind 127.0.0.1
# 浏览器打开 http://127.0.0.1:8777/tools/preview/index.html
```

自动化脚本（Playwright）在本次审计的工作目录里，方法见第 7 节。

---

## 2. 结论速览

| 编号 | 问题 | 严重度 | 证据 |
|---|---|---|---|
| **A1** | 主角绘制在屏幕外（y≈1733，屏高 667） | 🔴 致命 | `renderer.js:44` + `config.js:23`；截图 `before-play.png` 无主角 |
| **A2** | 障碍生成器每帧生成一组，生成点 z 无上限增长 | 🔴 致命 | `obstacle.js:179-212`；0.5s 已有 34 障碍/98 金币 |
| **A3** | 水坑（puddle）不可跳、不可滑，必死 | 🔴 致命 | `config.js:35` + `obstacle.js:43` + `game.js:357` |
| **A4** | 碰撞发生在可见区之外（可见带 z≥104，玩家 z=30） | 🔴 致命 | 下节推导；实测死于 `puddle@lane1 z=43` |
| **A5** | 距离/速度单位失真 60 倍 | 🟠 高 | `game.js:286`；5.2s 跑出 "978m" |
| A6 | 难度随帧率变化（每帧 +0.001，不乘 dt） | 🟠 高 | `game.js:276` |
| A7 | 每帧 `gameLoop.bind(this)` 新建闭包 | 🟡 中 | `game.js:245` |
| A8 | 517KB 素材从未被加载 | 🟡 中 | `images/*.png` 零引用 |
| A9 | 无音频 / 无分享 / 无排行 / 无埋点 | 🟠 高（产品） | 全仓库 0 处调用 |
| A10 | HUD 互相遮挡（暂停按钮压在分数上） | 🟡 中 | `after-play.png` 右上角 |
| A11 | "新纪录"判断恒为真 | 🟡 中 | `renderer.js:673`（比较的是已被覆盖的 highScore） |
| A12 | 暂停页"重新开始"会吞掉本局金币 | 🟡 中 | `game.js:179` → `startGame()` 不走 `saveHighScore()` |
| A13 | 无 `wx.onHide` 自动暂停 / 无 `wx.onError` | 🟡 中 | — |
| A14 | 固定 375×667，无适配/安全区 | 🟠 高 | 全渲染按固定常量 |
| A15 | `ctx.ellipse` 用了 8 处，旧基础库可能不支持 | 🟡 中 | `renderer.js:200,263,287,342,348,356,444,456` |

---

## 3. 致命问题详解

### A1 / A4 相机参数与坐标系统不匹配

`renderer.js:44` 的投影是标准针孔相机：

```js
const scale = CAMERA_DEPTH / z;              // 300 / z
screenX = width / 2 + scale * worldX;
screenY = horizonY + scale * (CAMERA_HEIGHT - worldY);
```

代入当前常量（`config.js:21-23`：`CAMERA_DEPTH=300, CAMERA_HEIGHT=150, PLAYER_Z=30`，屏 375×667，地平线 0.35H=233.5）：

| 对象 | z | scale | 屏幕 Y | 说明 |
|---|---|---|---|---|
| 地面最远（z=600） | 600 | 0.50 | 308 | 赛道从这条线开始 |
| 屏幕底边 | **104** | 2.88 | 667 | 比这更近的东西都在屏幕外 |
| **主角脚底** | **30** | **10.0** | **1733** | **屏幕外 1066px** |
| 与主角同 z 的障碍 | 30 | 10.0 | 1733 | 同样不可见 |

也就是说：**可见的"跑道"只覆盖 z∈[104, 600]，而玩家与碰撞判定在 z=30。** 障碍从地平线出现、放大、冲出屏幕底部（z<104），全程没有一次和主角同框；碰撞却在 z=30 悄悄发生。

顺带：主角在该 z 的绘制尺寸是 `40×10=400px` 宽、`80×10=800px` 高——即使挪进屏幕也会糊满整屏。

> 实测：一次运行在 t=5.17s 死亡，死因记录为 `puddle@lane1 z=43`，此时玩家 `lane=1, y=0`。死亡瞬间画面上什么都看不到。

### A2 生成器失控（对象池无上限增长）

`game.js:341-344` 把 `nextObstacleZ` 绕了一圈又传回去：

```js
this.spawner.spawnObstacles(this.obstaclePool, OBSTACLE_SPAWN_Z - (OBSTACLE_SPAWN_Z - this.spawner.nextObstacleZ));
// 等价于：spawnObstacles(pool, nextObstacleZ)
```

而 `obstacle.js:179-181` 的判断是 `if (currentZ < this.nextObstacleZ) return;` —— 传进来的值恰好**等于** `nextObstacleZ`，条件永远为假，于是**每一帧都生成一组**；同时 `obstacle.js:212` 把生成点 `nextObstacleZ += minGap + rand` 不断推远。

实测（同一局，非随机）：

| 时刻 | 活跃障碍 | 活跃金币 | 最大生成 z | 屏幕能看到的障碍 |
|---|---|---|---|---|
| 0.5s | 34 | 98 | 3,973 | 十几个小点 |
| 1.5s | 110 | 268 | 11,195 | 同上 |
| 2.5s | 187 | 458 | 18,591 | 同上 |
| 3.35s | 252 | 597 | 24,738 | 同上 |

后果有三层：

1. **玩法失效**：绝大多数障碍生成在 z=4000~24000，按当前速度要跑几十秒才到，永远影响不到玩家；
2. **性能**：每帧要对几百个对象做投影+绘制+碰撞，且**永不回收**（回收条件是 z<-50，z=24000 的对象永远到不了）；
3. **观感**：真正接近镜头的少数障碍在最后 0.3 秒内从 20px 暴涨到 300px，玩家没有反应时间。

### A3 水坑是"必死陷阱"

| 障碍 | 可跳 | 可滑 | 结果 |
|---|---|---|---|
| bamboo | ✅ | ✅ | 正常 |
| stone | ✅ | ❌ | 正常 |
| barrier | ❌ | ✅ | 正常 |
| **puddle** | **❌** | **❌** | **必死** |

而且碰撞逻辑（`game.js:357`）只对 `needsJump()` 为真的类型放行跳跃：

```js
if (obs.needsJump() && this.player.y > obs.config.height * 0.5) continue;  // puddle.needsJump() === false
```

所以跳起来也穿不过水坑。四种类型在 `obstacle.js:194` 被**等概率**抽取，三车道上每 1~2 秒就有一个水坑 → 每局必然在几秒内结束。

### A5 单位失真

`game.js:286` 的 `distance += speed * dt * 60` 在 speed=3 时是 180 单位/秒，而 UI 直接把它当"米"显示（`renderer.js:670`）。一局 5.2 秒打出 `978m`，相当于 **188 m/s**——比高铁快 2 倍。

---

## 4. 次级问题

| 编号 | 问题 | 位置 | 影响 |
|---|---|---|---|
| A6 | `this.speed += SPEED_INCREMENT` 每帧加，不乘 dt | `game.js:276` | 60fps 与 120fps 难度曲线差 2 倍 |
| A7 | `requestAnimationFrame(this.gameLoop.bind(this))` | `game.js:86,245` | 每秒 60 个闭包，无谓 GC 压力 |
| A8 | `images/background.png`(368KB)、`images/tanghulu.png`(149KB) 从未 `createImage` | 全仓库 | 包体白增 517KB；宣称的"长城公路/糖葫芦角色"根本没出现 |
| A9 | 无 `createInnerAudioContext`、无 `onShareAppMessage`、无开放数据域、无 `reportAnalytics` | 全仓库 | 没有声音、不能分享、没有排行、无法做数据迭代 |
| A10 | 暂停按钮画在分数面板内部（右上角重叠） | `renderer.js:477` 与 `725` | 截图可见，可读性差 |
| A11 | `if (gameData.score >= gameData.highScore && gameData.highScore > 0)` | `renderer.js:673` | `gameOver()` 里刚把 highScore 更新成本局分数，条件恒真 → 永远显示"新纪录" |
| A12 | 暂停页"重新开始"直接 `startGame()` | `game.js:179` | 本局金币不会累加到 totalCoins，静默丢失 |
| A13 | 无 `wx.onHide` / `wx.onShow` / `wx.onError` | — | 切后台回来时间跳变（被 dt 上限兜住但体验差）；线上报错不可见 |
| A14 | 全部按 375×667 硬编码，无 `safeArea`/宽高比适配 | `renderer.js` 全文 | iPhone 14 Pro、平板、折叠屏上 UI 溢出或错位 |
| A15 | 8 处 `ctx.ellipse` | `renderer.js` | 小游戏基础库对 `ellipse` 的支持较晚，老设备可能直接抛错 |
| A16 | 中文全部用 `Arial` 绘制 | `renderer.js` 多处 | 真机中文靠系统 fallback，字重/行高不可控 |
| A17 | 无 lint / 无测试 / 无 CI / `npm test` 是占位报错 | `package.json` | 无法回归，改一处不知道坏没坏 |
| A18 | README 末尾宣称"道具、连击、复活" | `README.md` | 与实现不符（代码里没有这些系统） |

---

## 5. 代码与工程

- `renderer.js` 789 行，包含投影、场景、8 种绘制、4 个界面、按钮；单文件承担了"渲染 + UI + 交互热区"三件事。
- 大量魔法数字（`centerY + 72.5`、`45000`、`0.35`），相机参数与 UI 位置混在同一份 config。
- `game.js` 里布局判定坐标与 `renderer.js` 里绘制坐标**手工各写一遍**，已经出现偏移（例如结束页按钮绘制中心 `centerY+140`，热区中心 `centerY+117.5`）。
- 没有任何资源加载/预加载层，也没有场景/系统分层。

---

## 6. 修复验证：8 个常量 + 1 处逻辑，就能"看见游戏"

为了验证上面的判断不是纸上推演，我按最小改动做了一版 POC（未合并，独立目录）：

```text
CAMERA_DEPTH   300 → 173
CAMERA_HEIGHT  150 → 260      # 保持地面投影不变（f·h/z 不变）
PLAYER_Z        30 → 150      # 落到屏幕 80% 高度
INITIAL_SPEED    3 → 6
MAX_SPEED       10 → 14
OBSTACLE/COIN_DESPAWN_Z  -50 → 100
PUDDLE.canJump  false → true
生成器：改为"按行驶距离调度"，生成点固定 z=550，并限制池内数量
```

结果：

| 指标 | 修复前 | 修复后（POC） |
|---|---|---|
| 主角是否可见 | 否 | 是（屏幕下方 1/5，60×92px） |
| 0.5s 活跃障碍/金币 | 34 / 98 | 1 / 4 |
| 4s 活跃障碍/金币 | 200+ / 400+ | 4 / 13 |
| 机器人盲跑存活 | 3.4~5.2s | 4.8s（且能吃到 17 金币） |

![修复前后对比](screenshots/before-after.png)

> 注意：POC 只是"能看见"，不是"好玩"。手感、音频、美术、目标感都还没有——那是路线图 P1 的事。

---

## 7. 附：本次审计用到的脚本

| 脚本 | 作用 |
|---|---|
| `tools/preview/wx-mock.js` | wx API mock + 虚拟时钟（已入库） |
| `tools/preview/index.html` | 浏览器预览入口（已入库） |
| 外部 `shots.py` | Playwright 截图 + 状态采样 + 死亡归因埋点 |
| 外部 `measure.py` | 逐秒统计对象数与生成 z |
| 外部 `make_poc.py` | 在副本上生成 POC 补丁 |

截图归档在 `docs/screenshots/`：

| 文件 | 内容 |
|---|---|
| `before-start.png` | 开始页（这一屏其实是正常的） |
| `before-play.png` | 游戏中：看不到主角，障碍缩在地平线 |
| `before-gameover.png` | 结束页（背后是空跑道） |
| `after-play.png` / `after-play-4s.png` | POC 修复后的同场景 |

---

*本报告只描述"现状与最小验证"，不带产品判断。下一步该做什么、按什么顺序做、做到什么程度算完成，见 [ROADMAP.md](ROADMAP.md)。*
