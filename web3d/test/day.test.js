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
