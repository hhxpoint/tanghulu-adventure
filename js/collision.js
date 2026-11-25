// 碰撞判定（纯函数，可单测）
// 规则表就是这个游戏的可玩性契约：每种障碍至少有一种"正确操作"能过。

export const CLEAR_HEIGHT = {
  reed: 58, // 跳起来高过 ~58 单位
  pebble: 24,
  mist: 2,
  gate: Infinity // 花门只能滑铲，跳跃/站立都不行
};

// 玩家是否用某种方式避开了这个障碍
export function isCleared(type, player) {
  if (!player) return false;
  if (type === 'gate') return player.state === 'slide';
  const need = CLEAR_HEIGHT[type];
  if (need === undefined) return false;
  return (player.y || 0) >= need;
}

// 横向是否重叠（slack 是"擦边不算"的宽容量，单位 worldUnit）
export function overlapsLane(playerX, playerWidth, obstacleX, obstacleWidth, slack) {
  const s = slack || 0;
  const px = Number.isFinite(playerX) ? playerX : 0;
  const ox = Number.isFinite(obstacleX) ? obstacleX : 0;
  return Math.abs(px - ox) <= obstacleWidth / 2 + playerWidth / 2 - s;
}

// z 轴是否进入判定窗口（用速度做防穿透：一帧走过的距离不能超过窗口）
export function withinZWindow(z, playerZ, speed, baseWindow) {
  const frameTravel = Math.abs(speed || 0) / 60;
  const window = Math.max(baseWindow || 16, frameTravel * 1.6);
  return Math.abs(z - playerZ) <= window;
}

// 一组障碍里是否至少有一条可通行车道（生成器的硬约束）
export function hasFreeLane(obstacles, laneCount) {
  const blocked = new Set(obstacles.map((o) => o.lane));
  for (let i = 0; i < laneCount; i++) {
    if (!blocked.has(i)) return true;
  }
  return obstacles.length === 0;
}

// 这一组是否"可解"：要么有路可换，要么整组都是花门（滑铲穿过）
export function isPassable(group, laneCount) {
  if (!group || group.length === 0) return true;
  if (hasFreeLane(group, laneCount)) return true;
  return group.every((o) => o.type === 'gate');
}
