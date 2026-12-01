// 音频：6 个短音效 + 1 段循环 BGM。
// 所有播放都做失败兜底；BGM 音量做渐变（避免突然响起），暂停时自动"压低"。

const SOUNDS = ['coin', 'jump', 'land', 'hit', 'click', 'milestone'];
const POOL_SIZE = 3;
const VOLUME = 0.55;
const MUSIC_VOLUME = 0.3;
const MUSIC_DUCK = 0.11;
const MUTE_KEY = 'tanghulu_muted';

// 小游戏里资源相对包根；浏览器预览时由 mock 注入前缀
const BASE = (typeof window !== 'undefined' && window.__GAME_BASE) || '';

export class AudioManager {
  constructor() {
    this.pools = {};
    this.enabled = true;
    this.ready = false;
    this.muted = false;
    this.music = null;
    this.musicVol = 0;
    this.musicTarget = 0;
    this.musicStarted = false;
    this.musicPaused = false;
    this.musicFailed = false;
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

  // 首次用户交互时解锁（iOS 限制）
  unlock() {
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
    if (!on) {
      this.musicTarget = 0;
      this.musicVol = 0;
      if (this.music) {
        this.music.volume = 0;
        this.music.pause();
        this.musicPaused = true;
      }
    } else if (this.musicStarted) {
      this.musicTarget = MUSIC_VOLUME;
      this.resumeMusic();
    }
  }

  // ---------------- 音效 ----------------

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

  // ---------------- BGM ----------------

  initMusic() {
    if (this.music || this.musicFailed) return;
    const ctx = createAudio(`${BASE}assets/audio/bgm.mp3`);
    if (!ctx) {
      this.musicFailed = true;
      return;
    }
    try {
      ctx.loop = true;
      ctx.volume = 0;
    } catch (e) {
      /* 某些实现 loop 只读 */
    }
    this.music = ctx;
  }

  startMusic() {
    if (!this.enabled) return;
    this.initMusic();
    if (!this.music) return;
    this.musicTarget = MUSIC_VOLUME;
    if (this.musicPaused || !this.musicStarted) {
      this.musicPaused = false;
      this.musicStarted = true;
      try {
        this.music.play();
      } catch (e) {
        /* ignore */
      }
    }
  }

  duck(on) {
    this.musicTarget = !this.enabled ? 0 : on ? MUSIC_DUCK : MUSIC_VOLUME;
  }

  pauseMusic() {
    if (!this.music) return;
    try {
      this.music.pause();
      this.musicPaused = true;
    } catch (e) {
      /* ignore */
    }
  }

  resumeMusic() {
    if (!this.music || !this.enabled) return;
    if (!this.musicPaused) return;
    this.musicPaused = false;
    try {
      this.music.play();
    } catch (e) {
      /* ignore */
    }
  }

  // 每帧平滑音量
  update(dt) {
    if (!this.music) return;
    const k = Math.min(1, dt * 1.8);
    this.musicVol += (this.musicTarget - this.musicVol) * k;
    try {
      this.music.volume = Math.max(0, Math.min(1, this.musicVol));
    } catch (e) {
      /* ignore */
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
        pause() {
          a.pause();
        },
        play() {
          const p = a.play();
          if (p && p.catch) p.catch(() => {});
        },
        seek(t) {
          try {
            a.currentTime = t || 0;
          } catch (e) {
            /* ignore */
          }
        },
        set loop(v) {
          a.loop = v;
        },
        get loop() {
          return a.loop;
        },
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
