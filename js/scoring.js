// 计分（纯函数，可单测）
// 单位：1 worldUnit = 1cm，所以 distanceUnits / 100 = 米。

export const UNITS_PER_METER = 100;
export const COIN_POINTS = 10;
export const COMBO_BONUS = 5;

export function metersOf(units) {
  return (Number.isFinite(units) ? units : 0) / UNITS_PER_METER;
}

export function scoreOf(distanceM, coins, comboBonus) {
  const d = Number.isFinite(distanceM) ? Math.max(0, distanceM) : 0;
  const c = Number.isFinite(coins) ? Math.max(0, coins) : 0;
  const b = Number.isFinite(comboBonus) ? Math.max(0, comboBonus) : 0;
  return Math.floor(d) + c * COIN_POINTS + b;
}

// 下一个里程碑（每 step 米一个）
export function nextMilestone(currentM, step) {
  const s = step > 0 ? step : 50;
  return (Math.floor(currentM / s) + 1) * s;
}
