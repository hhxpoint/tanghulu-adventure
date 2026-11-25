import test from 'node:test';
import assert from 'node:assert/strict';

import { createStore, normalize, applyRun, SAVE_KEY, DEFAULTS } from '../js/save.js';

function fakeStorage(init) {
  const map = new Map(Object.entries(init || {}));
  return {
    map,
    get(k) {
      return map.has(k) ? map.get(k) : null;
    },
    set(k, v) {
      map.set(k, v);
    }
  };
}

test('空存档返回默认值', () => {
  const store = createStore(fakeStorage());
  assert.deepEqual(store.load(), DEFAULTS);
});

test('存档可以往返', () => {
  const s = fakeStorage();
  const store = createStore(s);
  store.save({ best: 320, totalCoins: 45, runs: 7, muted: true, tutorialSeen: true });
  const loaded = store.load();
  assert.equal(loaded.best, 320);
  assert.equal(loaded.totalCoins, 45);
  assert.equal(loaded.runs, 7);
  assert.equal(loaded.muted, true);
  assert.equal(loaded.tutorialSeen, true);
});

test('损坏的 JSON 不崩溃，回落到默认值', () => {
  const s = fakeStorage({ [SAVE_KEY]: '{not json' });
  const store = createStore(s);
  assert.deepEqual(store.load(), DEFAULTS);
});

test('负数/NaN/字符串都被洗干净', () => {
  const n = normalize({ best: -5, totalCoins: 'abc', runs: 3.9, muted: 'yes', tutorialSeen: 1 });
  assert.equal(n.best, 0);
  assert.equal(n.totalCoins, 0);
  assert.equal(n.runs, 3);
  assert.equal(n.muted, false);
  assert.equal(n.tutorialSeen, false);
});

test('从 v1 的三个 key 迁移', () => {
  const s = fakeStorage({
    tanghulu_best: '150',
    tanghulu_total_coins: '12',
    tanghulu_muted: '1'
  });
  const loaded = createStore(s).load();
  assert.equal(loaded.best, 150);
  assert.equal(loaded.totalCoins, 12);
  assert.equal(loaded.muted, true);
});

test('记录一局：更新最高分/累计/局数并判断破纪录', () => {
  const base = normalize({ best: 100, totalCoins: 10, runs: 2 });
  const win = applyRun(base, { score: 180, coins: 9 });
  assert.equal(win.isRecord, true);
  assert.equal(win.state.best, 180);
  assert.equal(win.state.totalCoins, 19);
  assert.equal(win.state.runs, 3);

  const lose = applyRun(base, { score: 40, coins: 3 });
  assert.equal(lose.isRecord, false);
  assert.equal(lose.state.best, 100);
  assert.equal(lose.state.totalCoins, 13);
});

test('存储写入抛异常时不影响游戏', () => {
  const broken = {
    get() {
      throw new Error('boom');
    },
    set() {
      throw new Error('boom');
    }
  };
  const store = createStore(broken);
  assert.deepEqual(store.load(), DEFAULTS);
  assert.doesNotThrow(() => store.save({ best: 1 }));
});
