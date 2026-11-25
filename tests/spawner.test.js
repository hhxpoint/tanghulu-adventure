import test from 'node:test';
import assert from 'node:assert/strict';

import { Spawner, SPAWN_Z, TYPES } from '../js/spawner.js';
import { isPassable } from '../js/collision.js';

function simulate(seed, meters, speed) {
  const s = new Spawner(seed);
  const groups = [];
  const dt = 1 / 60;
  const v = speed || 320;
  let dist = 0;
  while (dist < meters) {
    const out = s.tick(dt, dist);
    if (out.obstacles.length) groups.push(out.obstacles);
    dist += (v * dt) / 100;
  }
  return groups;
}

test('生成点固定在 SPAWN_Z', () => {
  const groups = simulate(1, 400);
  assert.ok(groups.length > 5);
  for (const g of groups) {
    for (const o of g) assert.equal(o.z, SPAWN_Z);
  }
});

test('每组都至少有一种可解操作（抽样）', () => {
  const groups = simulate(42, 2500);
  assert.ok(groups.length > 30);
  for (const g of groups) {
    assert.equal(isPassable(g, 3), true, JSON.stringify(g));
  }
});

test('同屏障碍不超过 2 个，除非是"三条花门"（必须滑铲）', () => {
  const groups = simulate(7, 2500);
  for (const g of groups) {
    if (g.length === 3) {
      assert.ok(g.every((o) => o.type === 'gate'), JSON.stringify(g));
    } else {
      assert.ok(g.length <= 2, `too many: ${JSON.stringify(g)}`);
    }
  }
});

test('所有障碍类型都在允许集合里', () => {
  const groups = simulate(9, 2500);
  const allowed = new Set(Object.keys(TYPES));
  for (const g of groups) {
    for (const o of g) assert.ok(allowed.has(o.type), o.type);
  }
});

test('同一 seed 完全可复现（不同时刻生成结果一致）', () => {
  const a = simulate(2026, 800).map((g) => g.map((o) => `${o.lane}:${o.type}`).join(','));
  const b = simulate(2026, 800).map((g) => g.map((o) => `${o.lane}:${o.type}`).join(','));
  assert.deepEqual(a, b);
});

test('不同 seed 会得到不同序列', () => {
  const a = simulate(1, 800).map((g) => g.map((o) => o.type).join(','));
  const b = simulate(2, 800).map((g) => g.map((o) => o.type).join(','));
  assert.notDeepEqual(a, b);
});

test('长跑不会出现 NaN 或负间隔', () => {
  const s = new Spawner(5);
  let dist = 0;
  for (let i = 0; i < 5000; i++) {
    const out = s.tick(1 / 60, dist);
    for (const o of out.obstacles) {
      assert.ok(Number.isFinite(o.z) && Number.isFinite(o.w) && Number.isFinite(o.h));
    }
    assert.ok(s.obstacleTimer > 0);
    dist += 4;
  }
});
