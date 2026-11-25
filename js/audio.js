// 音效管理：全部是"轻、短、暖"的合成音，失败时静默降级（不能因为没声音就崩）。

const SOUNDS = ['coin', 'jump', 'land', 'hit', 'click', 'milestone'];
const POOL_SIZE = 3;
const VOLUME = 0.55;
const MUTE_KEY = 'tanghulu_muted';
// 小游戏里资源相对包根；浏览器预览时由 mock 注入前缀
const BASE = (typeof window !== 'undefined' && window.__GAME_BASE) || '';

export class AudioManager {
  constructor() {
    this.pools = {};
    this.enabled = true;
    this.ready = false;
    this.muted = false;
  }

  init() {
    if (this.ready) return;
    this.ready = true;
    try {
      this.muted = wx.getStorageSync(MUTE_KEY) === '1';
    } catch (e) {
      this.muted = false;
    }
    this.enabled = !this.muted;

    for (const name of SOUNDS) {
      const pool = [];
      for (let i = 0; i < POOL_SIZE; i++) {
        const ctx = createAudio(`${BASE}assets/audio/${name}.wav`);
        if (!ctx) break;
        ctx.volume = VOLUME;
        pool.push({ ctx, index: 0 });
      }
      this.pools[name] = { list: pool, cursor: 0 };
    }
  }

  unlock() {
    // iOS 需要一次用户交互后才允许播放；这里播一个几乎无声的点击来解锁
    if (this.unlocked) return;
    this.unlocked = true;
    this.play('click', 0.001);
  }

  setEnabled(on) {
    this.enabled = on;
    this.muted = !on;
    try {
      wx.setStorageSync(MUTE_KEY, on ? '0' : '1');
    } catch (e) {
      /* 忽略 */
    }
  }

  play(name, volumeScale) {
    if (!this.enabled) return;
    const pool = this.pools[name];
    if (!pool || pool.list.length === 0) return;
    const entry = pool.list[pool.cursor % pool.list.length];
    pool.cursor++;
    try {
      entry.ctx.stop();
      entry.ctx.volume = Math.max(0, Math.min(1, VOLUME * (volumeScale === undefined ? 1 : volumeScale)));
      entry.ctx.seek(0);
      entry.ctx.play();
    } catch (e) {
      /* 静默失败 */
    }
  }
}

function createAudio(src) {
  try {
    if (typeof wx !== 'undefined' && wx.createInnerAudioContext) {
      const ctx = wx.createInnerAudioContext();
      ctx.src = src;
      ctx.obeyMuteSwitch = false;
      return ctx;
    }
    if (typeof Audio !== 'undefined') {
      const a = new Audio(src);
      a.preload = 'auto';
      return {
        stop() {
          a.pause();
          a.currentTime = 0;
        },
        play() {
          a.currentTime = 0;
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        },
        seek() {},
        set volume(v) {
          a.volume = v;
        },
        get volume() {
          return a.volume;
        }
      };
    }
  } catch (e) {
    return null;
  }
  return null;
}
