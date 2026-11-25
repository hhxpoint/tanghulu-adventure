// 糖葫芦历险记 · 微信小游戏入口
// 真正的逻辑都在 js/app.js，这里只负责启动。

import { App } from './js/app.js';

const app = new App();
app.start();

// 浏览器预览 / 自动化测试用（小游戏运行时没有 window，真机不受影响）
if (typeof window !== 'undefined') {
  window.__game = app;
  window.__app = app;
}
