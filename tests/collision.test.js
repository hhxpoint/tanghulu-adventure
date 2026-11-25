import test from 'node:test';
import assert from 'node:assert/strict';

import { isCleared, overlapsLane, withinZWindow, hasFreeLane, CLEAR_HEIGHT } from '../js/collision.js';

const running = { state: 'run', y: 0 };
const jumping = { state: 'jump', y: 80 };
const sliding = { state: 'slide', y: 0 };
const lowJump = { state: 'jump', y: 10 };

test('每种障碍都至少有一种可行操作（可玩性契约）', () => {
  // 芦苇 / 石头 / 晨雾：跳过去
  assert.equal(isCleared('reed', running), false);
  assert.equal(isCleared('reed', jumping), true);
  assert.equal(isCleared('pebble', lowJump), false);
  assert.equal(isCleared('pebble', jumping), true);
  assert.equal(isCleared('mist', running), false);
  assert.equal(isCleared('mist', lowJump), true);

  // 花门：只能滑铲
  assert.equal(isCleared('gate', running), false);
  assert.equal(isCleared('gate', jumping), false);
  assert.equal(isCleared('gate', sliding), true);
});

test('未知类型不会被误判为可通过', () => {
  assert.equal(isCleared('mystery', jumping), false);
  assert.equal(isCleared(undefined, jumping), false);
});

test('横向重叠：擦边留出容错，但正中必中', () => {
  // 玩家宽 34，障碍宽 52，slack=4 → 阈值 39
  assert.equal(overlapsLane(0, 34, 0, 52, 4), true);
  assert.equal(overlapsLane(38, 34, 0, 52, 4), true);
  assert.equal(overlapsLane(40, 34, 0, 52, 4), false);
  assert.equal(overlapsLane(80, 34, 0, 52, 4), false);
});

test('z 窗口随速度放大，避免高速穿透', () => {
  const slow = withinZWindow(160, 150, 250, 16);
  const fast = withinZWindow(170, 150, 2400, 16);
  assert.equal(slow, true);
  assert.equal(fast, true);
  assert.equal(withinZWindow(200, 150, 250, 16), false);
});

test('生成组永远留一条活路', () => {
  assert.equal(hasFreeLane([{ lane: 0 }, { lane: 1 }], 3), true);
  assert.equal(hasFreeLane([{ lane: 0 }, { lane: 1 }, { lane: 2 }], 3), false);
  assert.equal(hasFreeLane([], 3), true);
});

test('跳跃高度表与判定一致', () => {
  assert.ok(CLEAR_HEIGHT.reed > CLEAR_HEIGHT.pebble);
  assert.equal(CLEAR_HEIGHT.gate, Infinity);
});
