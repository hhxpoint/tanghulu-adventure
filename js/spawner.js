// 障碍与糖球生成：按"时间节奏"调度（而不是按帧），并保证永远有路可走。
// 设计：越往后 approachTime 越短（1.55s → 0.85s），但"每个障碍都至少有一条活路"是硬约束。

import { LANE_COUNT } from './camera.js';
import { createRng, pick } from './rng.js';
import { clamp, lerp, smoothstep } from './easing.js';

export const SPAWN_Z = 620;
export const TYPES = {
  reed: { id: 'reed', w: 34, h: 96, jump: true, slide: true, name: '芦苇' },
  pebble: { id: 'pebble', w: 52, h: 40, jump: true, slide: false, name: '石头' },
  gate: { id: 'gate', w: 74, h: 58, jump: false, slide: true, name: '花门' },
  mist: { id: 'mist', w: 66, h: 16, jump: true, slide: false, name: '晨雾' }
};

export class Spawner {
  constructor(seed) {
    this.rng = createRng(seed || 20261125);
    this.reset();
  }

  reset() {
    this.obstacleTimer = 0.9;
    this.coinTimer = 0.45;
    this.lastSafeLane = 1;
    this.breather = 0;
    this.sinceGate = 0;
  }

  // 由距离决定"接近时间"：越远越短，但变化是平滑的
  approachTime(distanceM) {
    const t = smoothstep(0, 1400, distanceM);
    return lerp(1.78, 0.95, t);
  }

  gapTime(distanceM) {
    const t = smoothstep(0, 1400, distanceM);
    return lerp(0.95, 0.56, t);
  }

  difficulty(distanceM) {
    return clamp(distanceM / 1400, 0, 1);
  }

  // 返回本帧要生成的障碍组（可能为空数组）
  tick(dt, distanceM) {
    const out = { obstacles: [], coins: [] };
    if (this.breather > 0) {
      this.breather -= dt;
      // 喘息段只给糖球，不给障碍
      this.coinTimer -= dt;
      if (this.coinTimer <= 0) {
        out.coins.push(...this.makeCoinPattern());
        this.coinTimer = 0.5;
      }
      return out;
    }

    this.obstacleTimer -= dt;
    this.coinTimer -= dt;

    if (this.obstacleTimer <= 0) {
      const group = this.makeGroup(distanceM);
      out.obstacles.push(...group);
      const gap = this.gapTime(distanceM) * (0.9 + this.rng() * 0.25);
      this.obstacleTimer = gap;
      this.sinceGate += 1;
      // 每 7~9 组给一次喘息（3 秒左右），让心率降下来
      if (this.sinceGate > 7 && this.rng() < 0.35) {
        this.breather = 2.6;
        this.sinceGate = 0;
      }
    }

    if (this.coinTimer <= 0) {
      out.coins.push(...this.makeCoinPattern());
      this.coinTimer = 0.95 + this.rng() * 0.5;
    }
    return out;
  }

  makeGroup(distanceM) {
    const d = this.difficulty(distanceM);
    const r = this.rng;
    const lanes = [0, 1, 2];

    // 三条花门：只能滑铲通过
    if (distanceM > 260 && r() < 0.13) {
      return lanes.map((lane) => this.obstacle(lane, TYPES.gate));
    }

    const safe = this.chooseSafeLane();
    this.lastSafeLane = safe;

    const count = distanceM < 140 ? 1 : r() < 0.35 + d * 0.35 ? 2 : 1;
    const blocked = lanes.filter((l) => l !== safe);
    const chosen = shuffle(r, blocked).slice(0, Math.min(count, blocked.length));

    const pool = distanceM < 120 ? [TYPES.reed, TYPES.pebble] : [TYPES.reed, TYPES.pebble, TYPES.gate, TYPES.mist];
    return chosen.map((lane) => this.obstacle(lane, pick(r, pool)));
  }

  chooseSafeLane() {
    const r = this.rng;
    // 与上一条安全车道相邻，避免"被迫横跨两条道"
    const options = [this.lastSafeLane - 1, this.lastSafeLane, this.lastSafeLane + 1].filter(
      (l) => l >= 0 && l < LANE_COUNT
    );
    return pick(r, options);
  }

  obstacle(lane, type) {
    return { lane, type: type.id, w: type.w, h: type.h, z: SPAWN_Z, phase: Math.random() * Math.PI * 2, dead: false };
  }

  makeCoinPattern() {
    const r = this.rng;
    const lane = Math.floor(r() * LANE_COUNT);
    const style = Math.floor(r() * 4);
    const coins = [];
    if (style === 0) {
      for (let i = 0; i < 5; i++) coins.push(this.coin(lane, SPAWN_Z + i * 26));
    } else if (style === 1) {
      for (let i = 0; i < 3; i++) {
        coins.push(this.coin(lane, SPAWN_Z + i * 30));
        coins.push(this.coin(Math.min(2, lane + 1), SPAWN_Z + i * 30));
      }
    } else if (style === 2) {
      for (let i = 0; i < 4; i++) {
        const l = clamp(lane + (i % 2 === 0 ? 0 : 1), 0, 2);
        coins.push(this.coin(l, SPAWN_Z + i * 28));
      }
    } else {
      for (let i = 0; i < 6; i++) {
        coins.push(this.coin(lane, SPAWN_Z + 20 + i * 18));
      }
    }
    return coins;
  }

  coin(lane, z) {
    return { lane, z, phase: Math.random() * Math.PI * 2, dead: false, magnet: 0 };
  }
}

function shuffle(rng, arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

