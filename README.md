# 糖葫芦历险记 · Tanghulu Adventure

> 一个治愈系的微信小游戏：晨雾、暖阳、远山，一根戴着毛线帽的糖葫芦，在三车道上慢慢往前跑。
> 原生 JavaScript + Canvas 2D，零第三方依赖。

![WeChat MiniGame](https://img.shields.io/badge/WeChat-MiniGame-07C160?logo=wechat&logoColor=white)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-BC744A)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)
![tests](https://img.shields.io/badge/tests-42%20passing-4C9A72)
![License](https://img.shields.io/badge/License-MIT-2F6B5F)

![游戏演示](docs/screenshots/cozy-demo.gif)

---

## 现在可以玩到什么（v0.3）

| 能力 | 状态 |
|---|---|
| 三车道跑酷：左右换道 / 上滑跳 / 下滑铲 | ✅ |
| 糖衣护盾：撞一下掉一层，三层才结束 | ✅ |
| 串长成长：每 5 颗糖球多一颗果子（4→8） | ✅ |
| 连击、每 50m 里程碑、结算页 8 槽串长可视化 | ✅ |
| 第一次进入的两行教学（3.6s 后自动消失） | ✅ |
| 6 个合成音效 + 静音开关（本地记忆） | ✅ |
| 治愈系视觉：晨雾天空、三层远山、呼吸感、光束、飞鸟 | ✅ |
| 表情：眨眼 / 吃糖球开心 / 受伤眯眼 | ✅ |
| 固定 60Hz 步进、安全区适配、画质自动分层 | ✅ |
| 42 个单元测试、3 分钟连跑无异常 | ✅ |
| BGM / 排行榜 / 分享 / 云存档 | ❌ 见路线图 |
| 真机验证（iOS/Android） | ⚠️ 待做 |

## 画面

| 开始 | 游戏中 |
|---|---|
| ![开始](docs/screenshots/cozy-start.png) | ![游戏](docs/screenshots/cozy-play.png) |

| 第一次进游戏的教学 | 结束 |
|---|---|
| ![教学](docs/screenshots/cozy-tutorial.png) | ![结束](docs/screenshots/cozy-gameover.png) |

| 320×568 小屏 | 390×844 刘海屏（安全区 47/34） |
|---|---|
| ![小屏](docs/screenshots/cozy-size-320.png) | ![刘海屏](docs/screenshots/cozy-size-notch.png) |

---

## 玩法

- **三车道**：左右滑动切换；车道切换带轻微回弹，不会瞬移
- **跳跃**：上滑跳过芦苇、石头、晨雾
- **滑铲**：下滑穿过糖果花门
- **糖球**：收集后 +10 分，并让串变长；靠近时会被轻轻吸过来
- **糖衣护盾**：撞到障碍掉一层糖衣（碎裂粒子 + 轻震 + 短暂无敌），掉光才结束
- **连击**：连续吃糖球，每 5 连 +5 分
- **里程碑**：每 50 米一次花瓣雨
- **难度**：用"接近时间"（1.78s → 0.95s）表达，越往后反应窗口越短；生成器保证每组至少有一种可行操作

### 操作

| 操作 | 手机 | 键盘（开发调试） |
|---|---|---|
| 左/右换道 | 左右滑动 | ← / → |
| 跳跃 | 上滑 | ↑ / 空格 |
| 滑铲 | 下滑 | ↓ |
| 暂停 | 点右上角 | Esc |

---

## 运行

### 微信开发者工具

1. 打开微信开发者工具 → 导入项目
2. 目录选择仓库根目录（这是**小游戏**项目：`game.js` / `game.json`）
3. AppID 可用测试号/游客模式（`project.config.json` 已设为 `touristappid`）
4. 点"编译"，模拟器里直接跑；真机点"预览"扫码

### 浏览器预览（不用开发者工具）

仓库自带 `wx` mock + 虚拟时钟，可以在 Chrome 里跑同一份代码：

```powershell
npm run preview          # 等价于 python -m http.server 8777 --bind 127.0.0.1
# 打开 http://127.0.0.1:8777/tools/preview/index.html
```

页面用控制台驱动（虚拟时钟，结果可复现）：

```js
__advance(26);                 // 推进 26 帧
__tap(187.5, 380);             // 点开始
__swipe(187, 520, 187, 420);   // 上滑跳跃
__game.perfSnapshot();         // 帧耗时 / 对象数 / 画质档位
__game.setQuality('low');      // 强制低画质，验证降级路径
```

### 测试

```powershell
npm test        # node --test tests/ → 42 passing
```

---

## 目录结构

```text
tanghulu-adventure/
├── game.js                  # 入口：只负责 new App().start()
├── game.json / project.config.json
├── js/
│   ├── app.js               # 状态机、固定步长循环、输入、碰撞、计分、错误兜底
│   ├── camera.js            # 投影与布局（纯函数）
│   ├── difficulty.js        # 接近时间/间距/速度（纯函数）
│   ├── scoring.js           # 单位、分数、里程碑（纯函数）
│   ├── collision.js         # 可躲性矩阵、重叠、z 窗口（纯函数）
│   ├── save.js              # 版本化存档、迁移、脏数据清洗（可注入存储）
│   ├── layout.js            # 安全区、HUD 基准、点击矩形
│   ├── scene.js             # 天空/远山/路面/氛围 + 离屏静态层
│   ├── entities.js          # 主角、障碍、糖球绘制
│   ├── player.js            # 换道/跳跃/滑铲/护盾/表情
│   ├── spawner.js           # 按时间节奏生成，保证可解
│   ├── particles.js         # 固定容量对象池（160 槽环形复用）
│   ├── hud.js               # 分数、糖球、护盾、连击、里程碑、教学
│   ├── screens.js           # 开始/暂停/结束 + 按钮矩形（绘制与命中共用）
│   ├── audio.js             # 音效池、静音、失败降级
│   ├── theme.js             # 颜色/时长/手感参数（设计令牌）
│   ├── easing.js            # 缓动与插值
│   └── rng.js               # 可播种随机
├── assets/audio/            # 6 个合成音效（wav，约 107KB）
├── tests/                   # 42 个 node:test 用例
├── tools/
│   ├── preview/             # 浏览器预览壳（wx mock + 虚拟时钟 + 响应式）
│   └── audio/make_sfx.py    # 音效生成脚本
├── docs/
│   ├── ART_DIRECTION.md     # 美术与动效方向
│   ├── ENGINEERING.md       # 工程与稳健性（模块/测试/性能/兼容）
│   ├── ROADMAP.md           # 改造路线图
│   ├── AUDIT.md             # 旧版体检报告（历史记录）
│   └── screenshots/
└── README.md
```

---

## 技术要点

- **固定步长**：逻辑 60Hz 累加器，渲染与逻辑解耦；60fps / 120fps 下同样 30 秒跑出同样的距离。
- **规则与表现分离**：难度、计分、碰撞、生成全部是纯函数，能在 Node 里测；渲染只负责画。
- **相机按屏幕目标反推**：焦距 / 相机高度 / 主角 z 三个参数保证"脚底固定在 83% 屏高"，换分辨率不跑偏。
- **生成器契约**：按"接近时间"调度，任意一组障碍都满足 `isPassable()`；改坏了单测立刻红。
- **静态层离屏缓存**：天空/远山/草地/路面底图只画一次，每帧 `drawImage`。
- **对象池**：粒子 160 槽环形复用，永不扩容；障碍/糖球有上限。
- **画质分层**：前 120 帧平均帧耗时 > 11ms 自动降级（关光束、关暗角）。
- **安全区**：HUD、暂停键、底部提示全部避让 `safeArea`。
- **存档**：版本号 + 迁移 + 脏数据清洗 + 读写失败容错。
- **兜底**：单帧异常不会中断循环；最近一次错误写入本地，便于线上排查。

详细说明见 [docs/ENGINEERING.md](docs/ENGINEERING.md)。

---

## 设计文档

- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) —— 配色、构图、动效参数、音频、UI 规范
- [docs/ENGINEERING.md](docs/ENGINEERING.md) —— 模块、测试、性能、兼容性、验证记录
- [docs/ROADMAP.md](docs/ROADMAP.md) —— P0→P3 路线图与验收标准
- [docs/AUDIT.md](docs/AUDIT.md) —— 旧版（v0.1）的可复现问题，保留作历史记录

---

## 素材与版权

- 代码：MIT。
- 音效：由本仓库脚本合成，可自由使用。
- `images/*.png`（旧版素材）当前**未被使用**，可在正式版替换美术资源时删除。
- 如果后续接入外部美术/音乐，请确认授权后再提交。

## License

MIT License，详见 [LICENSE](LICENSE)。
