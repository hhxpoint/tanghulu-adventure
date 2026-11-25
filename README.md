# 糖葫芦历险记 · Tanghulu Adventure

> 一个治愈系的微信小游戏：晨雾、暖阳、远山，一根戴着毛线帽的糖葫芦，在三车道上慢慢往前跑。
> 原生 JavaScript + Canvas 2D，零第三方依赖。

![WeChat MiniGame](https://img.shields.io/badge/WeChat-MiniGame-07C160?logo=wechat&logoColor=white)
![Canvas 2D](https://img.shields.io/badge/Canvas-2D-BC744A)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)
![License](https://img.shields.io/badge/License-MIT-2F6B5F)

![游戏演示](docs/screenshots/cozy-demo.gif)

---

## 现在可以玩到什么（v0.2 晨雾暖光）

| 能力 | 状态 |
|---|---|
| 三车道跑酷：左右换道 / 上滑跳 / 下滑铲 | ✅ |
| 糖衣护盾：撞一下掉一层，三层才结束 | ✅ |
| 串长成长：每 5 颗糖球多一颗果子（4→8） | ✅ |
| 连击、每 50m 里程碑、结算页串长可视化 | ✅ |
| 6 个合成音效（风铃/木鱼/气声），可静音 | ✅ |
| 治愈系视觉：晨雾天空、三层远山、飘落花瓣、呼吸感 | ✅ |
| 固定 60Hz 步进、对象池上限、帧率无关难度 | ✅ |
| BGM / 排行榜 / 分享 / 云存档 | ❌ 见路线图 |
| 真机验证（iOS/Android 安全区） | ⚠️ 待做 |

## 画面

| 开始 | 游戏中 |
|---|---|
| ![开始](docs/screenshots/cozy-start.png) | ![游戏](docs/screenshots/cozy-play.png) |

| 跳跃 | 结束 |
|---|---|
| ![跳跃](docs/screenshots/cozy-jump.png) | ![结束](docs/screenshots/cozy-gameover.png) |

---

## 玩法

- **三车道**：左右滑动切换；车道切换带轻微回弹，不会瞬移
- **跳跃**：上滑跳过芦苇、石头、晨雾
- **滑铲**：下滑穿过糖果花门
- **糖球**：收集后 +10 分，并让串变长
- **糖衣护盾**：撞到障碍掉一层糖衣（碎裂粒子 + 轻震 + 短暂无敌），掉光才结束
- **连击**：连续吃糖球，每 5 连 +5 分
- **里程碑**：每 50 米一次花瓣雨
- **难度**：随距离提升，但"永远至少有一条活路"是生成器的硬约束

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
python -m http.server 8777 --bind 127.0.0.1
# 打开 http://127.0.0.1:8777/tools/preview/index.html
```

页面用控制台驱动（虚拟时钟，结果可复现）：

```js
__advance(26);                 // 推进 26 帧
__tap(187.5, 380);             // 点开始
__swipe(187, 500, 187, 420);   // 上滑跳跃
__swipe(120, 400, 260, 400);   // 右滑换道
__game.player.berries;         // 读内部状态
```

详见 [tools/preview/README.md](tools/preview/README.md)。

---

## 目录结构

```text
tanghulu-adventure/
├── game.js                  # 入口：只负责 new App().start()
├── game.json / project.config.json
├── js/
│   ├── app.js               # 状态机、固定步长循环、输入、碰撞、计分
│   ├── camera.js            # 投影与布局（纯函数）
│   ├── scene.js             # 天空/远山/草地/路面/氛围粒子
│   ├── entities.js          # 主角、障碍、糖球的绘制
│   ├── player.js            # 换道/跳跃/滑铲/护盾/表情
│   ├── spawner.js           # 按时间节奏生成，保证有活路
│   ├── particles.js         # 尘土/糖屑/飘字/飞向 HUD 的糖球
│   ├── hud.js               # 分数、糖球、护盾、连击、里程碑
│   ├── screens.js           # 开始/暂停/结束 + 按钮矩形（绘制与命中共用）
│   ├── audio.js             # 音效池、静音、失败降级
│   ├── theme.js             # 颜色/时长/手感参数（设计令牌）
│   ├── easing.js            # 缓动与插值
│   └── rng.js               # 可播种随机
├── assets/audio/            # 6 个合成音效（wav，约 107KB）
├── tools/
│   ├── preview/             # 浏览器预览壳（wx mock + 虚拟时钟）
│   └── audio/make_sfx.py    # 音效生成脚本
├── docs/
│   ├── ART_DIRECTION.md     # 美术与动效方向（配色/构图/动效/音频规范）
│   ├── ROADMAP.md           # 改造路线图
│   ├── AUDIT.md             # 旧版体检报告（历史记录）
│   └── screenshots/         # 演示图与 GIF
└── README.md
```

---

## 技术实现

- **固定步长 60Hz**：`app.js` 用累加器推进逻辑，渲染与逻辑解耦；同样的 30 秒在任何帧率下跑出同样的距离。
- **相机模块化**：`camera.js` 把焦距、相机高度、主角 z 三个参数按"屏幕目标"反推（脚底固定在 83% 高度），并保证地面投影不随参数变化而漂移。
- **生成器**：按"接近时间"（1.78s → 0.95s）调度，而不是按帧；每次生成至少留一条相邻的安全车道。
- **对象池上限**：障碍 12、糖球 40、粒子 60。实测 60 秒峰值 4 / 23 / 8。
- **UI 单一数据源**：按钮矩形只在 `screens.js` 定义一次，绘制和点击共用，杜绝"画在这、点在那"。
- **音效合成**：`tools/audio/make_sfx.py` 用 numpy 合成风铃/木鱼/气声，无版权风险，全部可静音。
- **视觉回归**：`tools/preview` + Playwright，可对开始/游戏中/暂停/结束四张图做像素比对。

---

## 测试与验收

```powershell
# 1. 起预览
python -m http.server 8777 --bind 127.0.0.1

# 2. 冒烟：加载无报错、能进入 PLAYING、能暂停/重开
# 3. 长跑：连跑 60 秒，检查对象数不增长、无异常
```

当前版本实测（Chrome headless, 375×667）：

- 60 秒连续跑：0 次异常，障碍峰值 4、糖球峰值 23、粒子峰值 8
- 串长从 4 长到 8，护盾 3 层行为正确
- 结算页显示距离/糖球/最高，新纪录判断正确（旧版恒为真的 bug 已修）

手动验收清单：

- [ ] 编译无报错，进入开始页
- [ ] 左右滑动换道，边界不越界
- [ ] 上滑跳跃能跳过芦苇/石头/晨雾，下滑能穿过花门
- [ ] 撞到障碍掉一层糖衣，闪烁后恢复；三层掉完进入结束页
- [ ] 每 5 颗糖球串变长，结算页串长与局内一致
- [ ] 切后台自动暂停，回来可继续
- [ ] 真机不同分辨率下 UI 不溢出（待补安全区）

---

## 设计文档

- [docs/ART_DIRECTION.md](docs/ART_DIRECTION.md) —— 配色、构图、动效参数、音频、UI 规范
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
