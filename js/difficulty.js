// 难度曲线（纯函数，可单测）
// 核心思想：难度用"接近时间"表达 —— 玩家从看到障碍到撞上还有多久，
// 而不是用速度数值。这样调参时可以直接按"反应时间"思考。

import { clamp, lerp, smoothstep } from './easing.js';

export const RAMP_METERS = 1400;
export const APPROACH_START = 1.78;
export const APPROACH_END = 0.95;
export const GAP_START = 0.95;
export const GAP_END = 0.56;

export function difficulty01(distanceM) {
  return clamp((Number.isFinite(distanceM) ? distanceM : 0) / RAMP_METERS, 0, 1);
}

// 障碍从生成点到玩家所需时间（秒）
export function approachTime(distanceM) {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  return lerp(APPROACH_START, APPROACH_END, smoothstep(0, RAMP_METERS, d));
}

// 相邻两组障碍的时间间隔（秒）
export function gapTime(distanceM) {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  return lerp(GAP_START, GAP_END, smoothstep(0, RAMP_METERS, d));
}

// 由接近时间反推世界速度（worldUnit/秒）
export function speedFor(distanceM, spawnZ, playerZ) {
  return (spawnZ - playerZ) / approachTime(distanceM);
}
