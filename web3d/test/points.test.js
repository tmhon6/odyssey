// Points for the day (points.js): levels keep their best run, Level 1 starts a new day, best day kept.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const store = new Map();
globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) };
const P = await import('../src/points.js');

test('the page says which level it is', () => {
  assert.equal(P.pageLevel('/odyssey/3d/level12.html'), 12);
  assert.equal(P.pageLevel('/odyssey/3d/'), 1);
});

test('points add up across the day, and Level 1 starts a new day', () => {
  P.startRun(1); P.addPoints(300);
  P.startRun(2); P.soundPoints('star'); P.soundPoints('select');
  assert.equal(P.runPoints(), 100, 'menu sounds give nothing');
  assert.equal(P.dayTotal(), 400);
  P.startRun(2); P.addPoints(50);
  assert.equal(P.dayTotal(), 400, 'a worse replay keeps the level\'s best');
  assert.equal(P.bestTotal(), 400);
  P.startRun(1);
  assert.equal(P.dayTotal(), 0);
  assert.equal(P.bestTotal(), 400, 'the best day stays');
});
