import test from 'node:test';
import assert from 'node:assert/strict';

import { createView, project, groundY, laneX, roadHalfWidth, CAMERA } from '../js/camera.js';

const view = createView(375, 667);

test('地平线在 40% 高度', () => {
  assert.ok(Math.abs(view.horizon - 667 * 0.4) < 1e-6);
});

test('主角脚底落在屏幕 83% 左右（375×667）', () => {
  const feet = groundY(view, CAMERA.playerZ);
  const ratio = feet / 667;
  assert.ok(ratio > 0.8 && ratio < 0.86, `feet ratio = ${ratio}`);
});

test('车道间距在玩家平面约 96px', () => {
  const left = project(view, laneX(0), 0, CAMERA.playerZ).x;
  const right = project(view, laneX(2), 0, CAMERA.playerZ).x;
  const gap = (right - left) / 2;
  assert.ok(Math.abs(gap - 96) < 1, `gap = ${gap}`);
});

test('投影随 z 单调：越近越靠下', () => {
  const a = groundY(view, 600);
  const b = groundY(view, 300);
  const c = groundY(view, 150);
  assert.ok(a < b && b < c, `${a} < ${b} < ${c}`);
});

test('缩放与 z 成反比', () => {
  const far = project(view, 0, 0, 400).scale;
  const near = project(view, 0, 0, 200).scale;
  assert.ok(Math.abs(near / far - 2) < 1e-6);
});

test('路面宽度能放进屏幕', () => {
  const half = roadHalfWidth() * (view.focal / CAMERA.playerZ);
  assert.ok(half * 2 < 375, `road width = ${half * 2}`);
});
