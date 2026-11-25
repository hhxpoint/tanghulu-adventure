import test from 'node:test';
import assert from 'node:assert/strict';

import { metersOf, scoreOf, nextMilestone, COIN_POINTS } from '../js/scoring.js';

test('单位换算：100 worldUnit = 1 米', () => {
  assert.equal(metersOf(100), 1);
  assert.equal(metersOf(0), 0);
  assert.equal(metersOf(NaN), 0);
});

test('分数 = 米数 + 糖球×10 + 连击奖励', () => {
  assert.equal(scoreOf(10.9, 3, 0), 10 + 3 * COIN_POINTS);
  assert.equal(scoreOf(10, 0, 15), 25);
});

test('分数单调不减', () => {
  let prev = -1;
  for (let m = 0; m < 200; m += 7) {
    const s = scoreOf(m, Math.floor(m / 20), 0);
    assert.ok(s >= prev);
    prev = s;
  }
});

test('脏输入被夹到 0 附近，不产生 NaN', () => {
  assert.equal(scoreOf(NaN, NaN, NaN), 0);
  assert.equal(scoreOf(-5, -3, -1), 0);
});

test('里程碑按 50 米递进', () => {
  assert.equal(nextMilestone(0, 50), 50);
  assert.equal(nextMilestone(49.9, 50), 50);
  assert.equal(nextMilestone(50, 50), 100);
  assert.equal(nextMilestone(120, 50), 150);
});
