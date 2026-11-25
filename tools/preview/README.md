# 浏览器预览壳

不用装微信开发者工具，也能在 Chrome 里跑这个游戏、截图、做视觉回归。

## 原理

- `wx-mock.js` 提供了最小可用的 `wx` 命名空间：屏幕 canvas、`getSystemInfoSync`、本地存储、触摸事件转发；
- 把 `requestAnimationFrame` 与 `performance.now` 换成**虚拟时钟**，可以一帧一帧手动推进，同样的帧数永远得到同样的画面；
- `index.html` 用 ES Module 直接 `import '../../game.js'`，与真机走同一份代码。

## 使用

```powershell
# 在仓库根目录起一个静态服务（ES Module 不能用 file:// 打开）
python -m http.server 8777 --bind 127.0.0.1

# 浏览器打开
# http://127.0.0.1:8777/tools/preview/index.html
```

页面里默认停在开始画面——因为时钟是手动推进的，游戏循环不会自己跑。用控制台驱动：

```js
__advance(2);            // 推进 2 帧（每帧 16.67ms），画出开始画面
__tap(187.5, 433.5);     // 点开始按钮（375×667 设计坐标）
__advance(120);          // 推进 2 秒
__swipe(187, 450, 187, 350);  // 上滑跳跃
__swipe(100, 400, 250, 400);  // 右滑换道

__game.gameState;        // 读内部状态（game.js 末尾暴露）
__wxStorage;             // 当前 mock 的本地存储
```

## 做视觉回归

```python
from playwright.sync_api import sync_playwright

with sync_playwright() as p:
    b = p.chromium.launch(channel="chrome", headless=True)
    page = b.new_page(viewport={"width": 375, "height": 667}, device_scale_factor=2)
    page.goto("http://127.0.0.1:8777/tools/preview/index.html")
    page.wait_for_function("window.__gameLoaded === true")
    page.evaluate("window.__advance(2)")
    page.locator("canvas").screenshot(path="baseline-start.png")
```

建议把开始 / 游戏中 / 暂停 / 结算 四张图作为基线，比较像素差异（阈值 0.5%）。

## 限制

- 只 mock 了本项目当前用到的 API；新增 `wx.createImage`、音频、开放数据域时需要补 mock；
- 触摸事件是合成的（`Event` + 自定义 `touches`），能覆盖 `InputManager` 的读取逻辑，但不等于真机手势；
- 真机 canvas 的 `width/height` 语义、DPR 行为仍需在开发者工具里复核。
