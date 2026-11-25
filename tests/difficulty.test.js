import test from 'node:test';
import assert from 'node:assert/strict';

import {
  approachTime,
  gapTime,
  difficulty01,
  speedFor,
  APPROACH_START,
  APPROACH_END,
  GAP_START,
  GAP_END
} from '../js/difficulty.js';

test('难度在 0% → 100% 之间单调且收敛到端点', () => {
  assert.equal(difficulty01(0), 0);
  assert.equal(difficulty01(1e9), 1);
  assert.ok(difficulty01(700) > 0.1 && difficulty01(700) < 0.9);
});

test('接近时间随距离单调下降，且不越界', () => {
  let prev = Infinity;
  for (let d = 0; d <= 3000; d += 50) {
    const a = approachTime(d);
    assert.ok(a <= prev + 1e-9, `not monotonic at ${d}`);
    assert.ok(a >= APPROACH_END - 1e-9 && a <= APPROACH_START + 1e-9);
    prev = a;
  }
});

test('间距随距离单调下降，且不越界', () => {
  let prev = Infinity;
  for (let d = 0; d <= 3000; d += 50) {
    const g = gapTime(d);
    assert.ok(g <= prev + 1e-9);
    assert.ok(g >= GAP_END - 1e-9 && g <= GAP_START + 1e-9);
    prev = g;
  }
});

test('速度随难度提升，且与"接近时间"自洽', () => {
  const near = speedFor(0, 620, 150);
  const far = speedFor(1400, 620, 150);
  assert.ok(far > near);
  assert.ok(Math.abs((620 - 150) / near - approachTime(0)) < 1e-9);
});

test('脏输入不会产生 NaN', () => {
  assert.ok(Number.isFinite(approachTime(NaN)));
  assert.ok(Number.isFinite(gapTime(undefined)));
  assert.equal(difficulty01(-100), 0);
});
