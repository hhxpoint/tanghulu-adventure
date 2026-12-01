// 微信小游戏 API 的最小 mock —— 用于在桌面浏览器里预览 game.js
// 只实现本项目实际用到的接口：createCanvas / getSystemInfoSync / 存储 / 触摸事件
// 另外把 requestAnimationFrame + performance.now 换成可手动推进的虚拟时钟，
// 便于截图和做“确定性回放”（同样的帧数永远得到同样的画面）。

(function () {
  const DESIGN_WIDTH = 375;
  const DESIGN_HEIGHT = 667;

  // ---- 虚拟时钟 ----
  let vnow = 0;
  let rafCb = null;
  const realNow = performance.now.bind(performance);
  performance.now = function () { return vnow; };
  window.requestAnimationFrame = function (fn) { rafCb = fn; return 1; };
  window.cancelAnimationFrame = function () { rafCb = null; };

  // 推进 n 帧，每帧 dt 毫秒
  window.__advance = function (frames, dtMs) {
    dtMs = dtMs || 16.6667;
    for (let i = 0; i < frames; i++) {
      if (!rafCb) break;
      const fn = rafCb;
      rafCb = null;
      vnow += dtMs;
      fn(vnow);
    }
    return vnow;
  };
  window.__now = function () { return vnow; };
  window.__resetClock = function () { vnow = 0; };
  window.__realNow = realNow;

  // ---- 屏幕 Canvas ----
  const VW = window.innerWidth || DESIGN_WIDTH;
  const VH = window.innerHeight || DESIGN_HEIGHT;

  // 视觉回归：?deterministic=1 用固定种子替换 Math.random，
  // 配合 __advance() 的虚拟时钟，可以做到帧级可复现的截图。
  const params = new URLSearchParams(window.location.search);
  if (params.get('deterministic') === '1') {
    let seed = 0x9e3779b9;
    Math.random = function () {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // 兼容性演练：?noellipse=1 模拟"老基础库没有 ctx.ellipse"
  if (params.get('noellipse') === '1') {
    try {
      delete CanvasRenderingContext2D.prototype.ellipse;
    } catch (e) {
      /* ignore */
    }
  }

  const canvas = document.createElement('canvas');
  canvas.id = 'game-canvas';
  canvas.width = VW;
  canvas.height = VH;
  canvas.style.width = VW + 'px';
  canvas.style.height = VH + 'px';
  canvas.style.display = 'block';
  document.body.appendChild(canvas);

  // 触摸事件：浏览器里没有触摸屏，用 Event + 自定义属性伪造
  window.__touch = function (type, x, y) {
    const ev = new Event(type, { bubbles: true, cancelable: true });
    const touch = { clientX: x, clientY: y, identifier: 1, pageX: x, pageY: y };
    Object.defineProperty(ev, 'touches', { value: type === 'touchend' ? [] : [touch] });
    Object.defineProperty(ev, 'changedTouches', { value: [touch] });
    canvas.dispatchEvent(ev);
  };
  window.__tap = function (x, y) {
    window.__touch('touchstart', x, y);
    window.__touch('touchend', x, y);
  };
  window.__swipe = function (x1, y1, x2, y2) {
    window.__touch('touchstart', x1, y1);
    window.__touch('touchend', x2, y2);
  };

  // ---- 存储 ----
  const storage = {};
  try {
    const raw = localStorage.getItem('__wx_storage');
    if (raw) Object.assign(storage, JSON.parse(raw));
  } catch (e) { /* ignore */ }
  const flush = function () {
    try { localStorage.setItem('__wx_storage', JSON.stringify(storage)); } catch (e) { /* ignore */ }
  };

  // ---- wx 命名空间 ----
  let screenCanvasCreated = false;
  window.wx = {
    // 与真机一致：第一次返回屏幕 canvas，之后返回离屏 canvas
    createCanvas: function () {
      if (!screenCanvasCreated) {
        screenCanvasCreated = true;
        return canvas;
      }
      const off = document.createElement('canvas');
      off.width = 1;
      off.height = 1;
      return off;
    },
    getSystemInfoSync: function () {
      const info = {
        pixelRatio: window.devicePixelRatio || 1,
        windowWidth: VW,
        windowHeight: VH,
        screenWidth: VW,
        screenHeight: VH,
        platform: 'devtools',
        SDKVersion: '3.0.0'
      };
      // 预览页可以通过 window.__SAFE_AREA 注入刘海屏安全区
      if (window.__SAFE_AREA) info.safeArea = window.__SAFE_AREA;
      return info;
    },
    getStorageSync: function (k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : ''; },
    setStorageSync: function (k, v) { storage[k] = v; flush(); },
    removeStorageSync: function (k) { delete storage[k]; flush(); },
    clearStorageSync: function () { Object.keys(storage).forEach(function (k) { delete storage[k]; }); flush(); },
    onShow: function () {},
    onHide: function () {},
    setPreferredFramesPerSecond: function () {},
    showShareMenu: function () {},
    onShareAppMessage: function () {}
  };

  window.__wxStorage = storage;
  window.__canvas = canvas;
  window.__ready = true;
  // 预览页在 tools/preview/ 下，资源路径要从仓库根算
  window.__GAME_BASE = '../../';

  // ---- 音频（用 HTMLAudioElement 兜底，headless 里也不会报错） ----
  window.wx.createInnerAudioContext = function () {
    const el = new Audio();
    el.preload = 'auto';
    const ctx = {
      _src: '',
      _volume: 1,
      _loop: false,
      autoplay: false,
      obeyMuteSwitch: true,
      get src() { return this._src; },
      set src(v) { this._src = v; el.src = v; },
      get volume() { return this._volume; },
      set volume(v) { this._volume = v; el.volume = Math.max(0, Math.min(1, v)); },
      get loop() { return this._loop; },
      set loop(v) { this._loop = v; el.loop = v; },
      play() {
        const p = el.play();
        if (p && p.catch) p.catch(function () {});
      },
      pause() { el.pause(); },
      stop() { el.pause(); try { el.currentTime = 0; } catch (e) {} },
      seek(t) { try { el.currentTime = t || 0; } catch (e) {} },
      destroy() { el.pause(); el.src = ''; },
      onEnded(fn) { el.addEventListener('ended', fn); },
      offEnded(fn) { el.removeEventListener('ended', fn); }
    };
    return ctx;
  };

  // ---- 其他用到的小游戏 API ----
  window.wx.vibrateShort = function () {};
  window.wx.onWindowResize = function () {};
  window.wx.getWindowInfo = window.wx.getSystemInfoSync;
})();
