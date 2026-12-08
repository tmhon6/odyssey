// Level 14: each part can be won with care and lost by being careless (no mashing through it).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEXT, SLEEP, choose, shuffled, marchEvery, rainEvery, marchTurns, rockStep, CLOUDS } from '../src/level14/logic.js';

test('every text scene has exactly one way forward', () => {
  for (const s of TEXT) assert.equal(s.opts.filter((o) => o[1] === 'ok').length, 1, s.say);
});

test('the right choices get through the text game; three loud ones wake the baby', () => {
  let st = { sleep: SLEEP, step: 0 };
  for (const s of TEXT) st = choose(st, 'ok');
  assert.equal(st.step, TEXT.length);
  assert.equal(st.sleep, SLEEP);
  st = { sleep: SLEEP, step: 0 };
  st = choose(st, 'oops'); assert.equal(st.sleep, SLEEP);
  st = choose(st, 'loud'); st = choose(st, 'loud'); assert.ok(!st.woke);
  st = choose(st, 'loud'); assert.ok(st.woke);
});

test('shuffling keeps every choice', () => {
  const opts = TEXT[0].opts;
  assert.deepEqual(shuffled(opts, () => 0).map((o) => o[0]).sort(), opts.map((o) => o[0]).sort());
});

test('the grumpy clouds march and rain faster as they get fewer', () => {
  assert.ok(marchEvery(1) < marchEvery(CLOUDS) / 3);
  assert.ok(rainEvery(1) < rainEvery(CLOUDS));
  assert.ok(marchTurns([6.1], 1));
  assert.ok(!marchTurns([6.1], -1));
});

function rockFor(secs, held) {
  let s = { rock: 0, calm: 0, fuss: 0, jump: 0 };
  for (let t = 0; t < secs; t += 1 / 60) {
    s = rockStep(s, 1 / 60, held(s, t), t);
    if (s.cried) return { cried: t };
    if (s.asleep) return { asleep: t };
  }
  return {};
}

test('following the sweet spot rocks the baby to sleep', () => {
  const r = rockFor(60, (s, t) => s.rock < (s.zc ?? 0.5));
  assert.ok(r.asleep && r.asleep < 30, JSON.stringify(r));
});

test('never rocking, or rocking as hard as you can, makes her cry', () => {
  assert.ok(rockFor(30, () => false).cried < 12);
  assert.ok(rockFor(30, () => true).cried < 12);
});

test('mashing the button does not rock her to sleep', () => {
  const r = rockFor(60, (s, t) => Math.floor(t * 8) % 2 === 0);
  assert.ok(!r.asleep, JSON.stringify(r));
});
