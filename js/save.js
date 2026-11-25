// 存档：带版本号、脏数据容错、老版本迁移。
// 所有读写都经过 createStore(storage)，测试里可以注入假存储。

export const SAVE_KEY = 'tanghulu_save';
export const SAVE_VERSION = 2;

export const DEFAULTS = {
  version: SAVE_VERSION,
  best: 0,
  totalCoins: 0,
  runs: 0,
  muted: false,
  tutorialSeen: false
};

function toNonNegativeInt(v) {
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.floor(n);
}

// 把任意输入洗成一个合法存档
export function normalize(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  return {
    version: SAVE_VERSION,
    best: toNonNegativeInt(src.best),
    totalCoins: toNonNegativeInt(src.totalCoins),
    runs: toNonNegativeInt(src.runs),
    muted: src.muted === true,
    tutorialSeen: src.tutorialSeen === true
  };
}

export function createStore(storage) {
  const read = (key) => {
    try {
      return storage.get(key);
    } catch (e) {
      return null;
    }
  };
  const write = (key, value) => {
    try {
      storage.set(key, value);
      return true;
    } catch (e) {
      return false;
    }
  };

  function load() {
    const raw = read(SAVE_KEY);
    if (raw) {
      try {
        const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
        if (parsed && typeof parsed === 'object') return normalize(parsed);
      } catch (e) {
        // 存档损坏：不覆盖，先用默认值继续玩
      }
    }
    // 从 v1 的三个独立 key 迁移
    const legacyBest = read('tanghulu_best');
    const legacyCoins = read('tanghulu_total_coins');
    const legacyMuted = read('tanghulu_muted');
    if (legacyBest || legacyCoins) {
      return normalize({
        best: legacyBest,
        totalCoins: legacyCoins,
        muted: legacyMuted === '1'
      });
    }
    return { ...DEFAULTS };
  }

  function save(state) {
    return write(SAVE_KEY, JSON.stringify(normalize(state)));
  }

  return { load, save };
}

// 记录一局：更新最高分/累计糖球/局数，返回新状态与是否破纪录
export function applyRun(state, run) {
  const s = normalize(state);
  const score = toNonNegativeInt(run && run.score);
  const coins = toNonNegativeInt(run && run.coins);
  const isRecord = score > s.best;
  return {
    state: {
      ...s,
      best: Math.max(s.best, score),
      totalCoins: s.totalCoins + coins,
      runs: s.runs + 1
    },
    isRecord
  };
}

// 微信存储适配器（失败时静默）
export function wxStorage() {
  return {
    get(key) {
      try {
        return wx.getStorageSync(key);
      } catch (e) {
        return null;
      }
    },
    set(key, value) {
      try {
        wx.setStorageSync(key, value);
      } catch (e) {
        /* ignore */
      }
    }
  };
}
