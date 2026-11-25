import test from 'node:test';
import assert from 'node:assert/strict';

import { insetsFrom, hudTop, safeBottom, hitRect, MIN_TOUCH } from '../js/layout.js';

const iphone = {
  windowWidth: 390,
  windowHeight: 844,
  safeArea: { top: 47, bottom: 810, left: 0, right: 390 }
};

test('无 safeArea 时所有边距为 0', () => {
  assert.deepEqual(insetsFrom({ windowWidth: 375, windowHeight: 667 }), { top: 0, bottom: 0, left: 0, right: 0 });
  assert.deepEqual(insetsFrom(null), { top: 0, bottom: 0, left: 0, right: 0 });
});

test('有 safeArea 时算出上下边距', () => {
  const insets = insetsFrom(iphone);
  assert.equal(insets.top, 47);
  assert.equal(insets.bottom, 34);
});

test('HUD 顶部在安全区之下', () => {
  const view = { width: 390, height: 844, insets: insetsFrom(iphone) };
  assert.ok(hudTop(view) > 47);
});

test('底部提示避开 Home Indicator', () => {
  const view = { width: 390, height: 844, insets: insetsFrom(iphone) };
  assert.ok(safeBottom(view) <= 844 - 34);
});

test('点击矩形包含边界与额外 padding', () => {
  const r = { x: 10, y: 20, w: 100, h: 40 };
  assert.equal(hitRect(r, 10, 20), true);
  assert.equal(hitRect(r, 110, 60), true);
  assert.equal(hitRect(r, 111, 60), false);
  assert.equal(hitRect(r, 5, 60, 8), true);
});

test('最小点击尺寸是 44', () => {
  assert.equal(MIN_TOUCH, 44);
});
