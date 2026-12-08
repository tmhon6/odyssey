// The day's chain of levels, and the rules of the small levels made with the kit.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DAY, nextLevel } from '../src/kit/chain.js';
import { makeProblem, ROUNDS } from '../src/level2/problems.js';
import { makeMaze, nextStep } from '../src/level3/maze.js';

test('the day has all 18 levels in order, each with a page, and loops back to Level 1', () => {
  assert.deepEqual(DAY.map((l) => l.n), Array.from({ length: 18 }, (_, i) => i + 1));
  for (const l of DAY.filter((x) => !x.soon)) assert.ok(existsSync(new URL(`../${l.page}`, import.meta.url)), `${l.page} exists`);
  assert.equal(nextLevel(2).n, 3);
  for (const l of DAY) assert.ok(!nextLevel(l.n).soon);
  assert.equal(nextLevel(18).n, 1);
});

test('Level 2 problems always have the answer among three different choices', () => {
  for (let i = 0; i < ROUNDS; i++) for (let k = 0; k < 50; k++) {
    const p = makeProblem(i);
    assert.equal(p.choices.length, 3);
    assert.equal(new Set(p.choices).size, 3);
    assert.ok(p.choices.includes(p.answer));
    assert.ok(p.choices.every((c) => c > 0));
  }
});

test('Level 3 maze: every path tile can reach every other one', () => {
  const g = makeMaze(7, 7);
  const open = [];
  g.forEach((row, y) => row.forEach((v, x) => { if (!v) open.push([x, y]); }));
  for (const t of open.slice(1, 30)) assert.ok(nextStep(g, open[0], t), `reach ${t}`);
});

test('Level 8: the lunch pile leans, settles, and a tall pile tips more easily', async () => {
  const { still, stepLean, shake, lean, tip, stompAt } = await import('../src/level8/tray.js');
  // walking at a steady speed: the pile settles upright
  let s = still();
  for (let i = 0; i < 300; i++) stepLean(s, 0, 0, 1 / 60, 3);
  assert.ok(lean(s) < 0.01);
  // a hard start leans a short pile without tipping it, but tips a tall one
  const run = (n, steady) => { const r = still(); let worst = 0; for (let i = 0; i < 120; i++) { stepLean(r, 0, i < 36 ? -5.2 : 0, 1 / 60, n, steady); worst = Math.max(worst, lean(r)); } return worst; };
  assert.ok(run(2) < 1, 'short pile holds');
  assert.ok(run(8) >= 1, 'tall pile tips on a hard start');
  assert.ok(run(8, true) < run(8) * 0.7, 'STEADY calms it');
  // a stomp nearby shakes it, one far away does nothing
  assert.ok(stompAt(1) > stompAt(4) && stompAt(9) === 0);
  s = shake(still(), 1, 0, 8);
  let fell = null;
  for (let i = 0; i < 60 && !fell; i++) { stepLean(s, 0, 0, 1 / 60, 6); fell = tip(s); }
  assert.ok(fell && fell.x > 0.9, 'the top falls the way it was shoved');
  assert.ok(lean(s) < 1);
});
