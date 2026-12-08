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

test('Level 8: lunch-line orders, scoops, serving the right kid, and hungry kids giving up', async () => {
  const L = await import('../src/level8/lunchline.js');
  let r = 0.3;
  const lunch = L.newLunch({ random: () => (r = (r * 7.31 + 0.17) % 1) });
  let ev = L.tick(lunch, 2);
  assert.equal(ev.added.length, 1);
  const o = lunch.orders[0];
  assert.ok(o.items.length >= 2 && new Set(o.items).size === o.items.length);
  // the button words
  assert.equal(L.prompt(lunch, 'trays', null), 'TAKE TRAY');
  assert.equal(L.prompt(lunch, 'mac', null), null);
  const tray = { items: new Set() };
  assert.equal(L.prompt(lunch, 'mac', tray), 'SCOOP');
  assert.equal(L.prompt(lunch, 'milk', tray), 'ADD');
  assert.equal(L.prompt(lunch, { seat: o.seat }, tray), 'SERVE');
  // scoops: let go in the green
  assert.equal(L.scoopResult(0.3), 'little');
  assert.equal(L.scoopResult(0.7), 'just');
  assert.equal(L.scoopResult(1), 'spill');
  // a wrong tray is turned away, the right one is eaten
  L.addFood(tray, o.items[0]);
  assert.equal(L.serve(lunch, o.seat, tray).ok, false);
  for (const f of o.items.slice(1)) assert.ok(L.addFood(tray, f).ok);
  assert.ok(!L.addFood(tray, o.items[0]).ok, 'no doubles');
  assert.ok(L.serve(lunch, o.seat, tray).ok);
  assert.equal(lunch.served, 1);
  // a kid who waits too long gives up
  ev = L.tick(lunch, L.WAIT * 0.5);
  const waiting = lunch.orders.length;
  assert.ok(waiting >= 1);
  ev = L.tick(lunch, L.WAIT * 0.9);
  assert.ok(ev.gaveUp.length >= 1 && lunch.missed >= 1);
  // never two orders at one seat
  const seats = lunch.orders.map((x) => x.seat);
  assert.equal(new Set(seats).size, seats.length);
  L.tick(lunch, L.LUNCH_TIME);
  assert.ok(lunch.done);
});
