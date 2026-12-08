// Level 10 (walking Jinu home, hand in hand): the rules, without the 3D.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MOVERS, ROCKS, CROSSINGS, END, HALF_W, LINK, SAFE_LINK, moverAt, tether, hitTest, leashTest, segsCross, widestGap, crossingAt } from '../src/level10/walk.js';

test('every line of runners, band kids and balls always leaves a gap wide enough to get through', () => {
  for (const m of MOVERS.filter((q) => q.kind === 'line')) {
    for (let t = 0; t < 30; t += 0.25) assert.ok(widestGap(m, t) >= 2.2, `line at ${m.d} t=${t}: gap ${widestGap(m, t)}`);
  }
});

test('rocks are on the walk, off the roads, and between school and home', () => {
  for (const r of ROCKS) {
    assert.ok(Math.abs(r.x) <= HALF_W && r.d > 0 && r.d < END);
    assert.equal(crossingAt(r.d), null);
  }
  assert.ok(CROSSINGS.every((c) => c.d0 < c.d1 && c.d1 < END));
});

test('Jinu is tugged along on the end of Minu\'s arm, never further', () => {
  const M = { x: 0, d: 10 }, J = { x: 0, d: 4 };
  tether(M, J, LINK);
  assert.ok(Math.hypot(M.x - J.x, M.d - J.d) <= LINK + 1e-9);
  assert.ok(M.d < 10, 'Minu feels the pull too');
});

test('something passing between stretched-out hands splits them; a tight hold is safe', () => {
  const M = { x: -1.2, d: 20 }, J = { x: 1.2, d: 20 };
  assert.equal(hitTest({ x: 0, d: 20 }, 0.36, M, J, true), 'split');
  const close = hitTest({ x: 0, d: 21.5 }, 0.36, { x: -0.5, d: 20 }, { x: 0.5, d: 20 }, true);
  assert.equal(close, null);
  assert.equal(hitTest({ x: -1.2, d: 20.2 }, 0.36, M, J, true), 'minu');
  assert.equal(hitTest({ x: 5, d: 30 }, 0.36, M, J, true), null);
  assert.ok(SAFE_LINK > 0.95);
});

test('a dog\'s leash swinging between their hands splits them', () => {
  assert.ok(segsCross({ x: -1, d: 0 }, { x: 1, d: 0 }, { x: 0, d: -1 }, { x: 0, d: 1 }));
  const dog = { x: 0, d: 3, hx: 0, hd: -3 };
  assert.equal(leashTest(dog, { x: -1.5, d: 0 }, { x: 1.5, d: 0 }, true), 'split');
  assert.equal(leashTest(dog, { x: -4, d: 0 }, { x: -2.5, d: 0 }, true), null);
});

test('scooters and dogs stay where they belong', () => {
  for (const m of MOVERS) for (let t = 0; t < 20; t += 0.5) {
    const p = moverAt(m, t);
    if (m.kind === 'along') assert.ok(p.d >= m.d0 && p.d <= m.d1);
    if (m.kind === 'leash') assert.ok(Math.abs(Math.hypot(p.x - p.hx, p.d - p.hd) - m.R) < 1e-9);
  }
});
