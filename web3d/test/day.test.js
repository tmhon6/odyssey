// The day's chain of levels, and the rules of the small levels made with the kit.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { DAY, nextLevel } from '../src/kit/chain.js';
import { makeProblem, ROUNDS, LADDER, fuseFor, mathParts } from '../src/level2/problems.js';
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
    assert.ok(p.choices.every((c) => Number.isInteger(c) && c >= 0), p.text);
  }
});

test('Level 2 math climbs from easy sums to powers, factorials and logs, with believable wrong answers', () => {
  assert.equal(LADDER.length, ROUNDS);
  assert.deepEqual(LADDER.slice(0, 3), ['add', 'add2', 'take']);
  assert.ok(LADDER.indexOf('power') > LADDER.indexOf('times'));
  assert.ok(LADDER.indexOf('factorial') > LADDER.indexOf('power'));
  assert.ok(LADDER.indexOf('log') > LADDER.indexOf('factorial'));
  for (let i = 1; i < ROUNDS; i++) assert.ok(fuseFor(i) >= fuseFor(i - 1));
  const seen = new Map();
  for (let i = 0; i < ROUNDS; i++) for (let k = 0; k < 300; k++) { const p = makeProblem(i); seen.set(p.text, p); }
  assert.equal(seen.get('2^{10} = ?').answer, 1024);
  assert.equal(seen.get('5! = ?').answer, 120);
  assert.equal(seen.get('ln(1) = ?').answer, 0);
  assert.equal(seen.get('log_{2}(1024) = ?').answer, 10);
  assert.equal(seen.get('5! = ?').tip, '5! means 5 × 4 × 3 × 2 × 1');
  // classic slips show up as choices: 2 × 10 for 2^10, 1+2+3+4+5 for 5!
  const many = (text) => { const c = new Set(); for (let k = 0; k < 400; k++) { const p = makeProblem(ROUNDS - 1); if (p.text === text) p.choices.forEach((x) => c.add(x)); } return c; };
  assert.ok(many('2^{10} = ?').has(20) || many('2^{10} = ?').has(512));
  assert.ok(makeProblem(0).text.match(/^\d+ \+ \d+ = \?$/));
  assert.deepEqual(mathParts('log_{2}(8) = ?'), [{ t: 'log' }, { t: '2', sub: true }, { t: '(8) = ?' }]);
  assert.deepEqual(mathParts('2^{10} = ?'), [{ t: '2' }, { t: '10', sup: true }, { t: ' = ?' }]);
});

test('Level 3 maze: every path tile can reach every other one', () => {
  const g = makeMaze(7, 7);
  const open = [];
  g.forEach((row, y) => row.forEach((v, x) => { if (!v) open.push([x, y]); }));
  for (const t of open.slice(1, 30)) assert.ok(nextStep(g, open[0], t), `reach ${t}`);
});

test('Level 8: chores - dirty trays, the dish window, milk spills and the mop, cookie treats and stars', async () => {
  const L = await import('../src/level8/lunchline.js');
  const lunch = L.newLunch({ random: () => 0 });
  // the clean trays run out
  for (let i = 0; i < L.CLEAN_TRAYS; i++) assert.ok(L.takeTray(lunch).held);
  assert.ok(L.takeTray(lunch).say, 'no clean trays left');
  assert.equal(L.prompt(lunch, 'trays', { items: new Set() }), 'PUT BACK');
  assert.ok(L.putBack(lunch, { items: new Set() }));
  assert.ok(L.takeTray(lunch).held);
  // a kid who ate leaves a dirty tray: no new order at that seat until it is cleared
  L.doneEating(lunch, 0); L.doneEating(lunch, 1);
  for (let i = 0; i < 20; i++) { const o = L.makeOrder(lunch); if (o) assert.ok(o.seat > 1); lunch.orders.length = 0; }
  assert.equal(L.prompt(lunch, { seat: 0 }, null), 'CLEAR');
  let held = L.clearTable(lunch, 0, null);
  assert.equal(held.dirty, 1);
  assert.equal(L.prompt(lunch, { seat: 1 }, held), 'CLEAR');
  held = L.clearTable(lunch, 1, held);
  assert.equal(L.prompt(lunch, 'dish', held), 'RETURN');
  assert.equal(L.returnTrays(lunch, held), 2);
  assert.equal(lunch.trays, 2);
  // milk spills, the mop cleans them
  L.tick(lunch, L.FIRST_SPILL + 0.1);
  assert.equal(lunch.spills.length, 1);
  const p = lunch.spills[0];
  assert.equal(L.spillAt(lunch, p.x, p.z), p);
  assert.equal(L.prompt(lunch, 'bucket', null), 'TAKE MOP');
  assert.equal(L.prompt(lunch, { spill: p }, null), null);
  assert.equal(L.prompt(lunch, { spill: p }, { mop: true }), 'MOP');
  assert.equal(L.mop(lunch, p, L.MOP_SECS / 2), false);
  assert.equal(L.mop(lunch, p, L.MOP_SECS / 2 + 0.01), true);
  assert.equal(lunch.spills.length, 0);
  // cookies come out, and a cookie is a welcome extra on a right tray
  const tray = { items: new Set() };
  assert.equal(L.prompt(lunch, 'cookie', tray), null, 'no cookies yet');
  L.tick(lunch, lunch.time - L.COOKIE_AT[0] + 0.1);
  assert.equal(lunch.cookies, L.COOKIES);
  assert.equal(L.prompt(lunch, 'cookie', tray), 'ADD');
  lunch.orders.length = 0;
  const o = L.makeOrder(lunch);
  assert.ok(!o.items.includes('cookie'), 'nobody orders a cookie');
  for (const f of o.items) L.addFood(tray, f);
  assert.ok(L.addFood(tray, 'cookie', lunch).ok);
  assert.equal(lunch.cookies, L.COOKIES - 1);
  const r = L.serve(lunch, o.seat, tray);
  assert.ok(r.ok && r.treat);
  assert.equal(lunch.treats, 1);
  L.tick(lunch, L.COOKIE_SECS + 1);
  assert.equal(lunch.cookies, 0, 'the cookies go away');
  // stars
  lunch.served = L.GOAL; lunch.missed = 0; lunch.treats = L.TREATS_FOR_STAR;
  assert.equal(L.stars(lunch), 3);
  lunch.missed = 1; assert.equal(L.stars(lunch), 2);
  lunch.treats = 0; assert.equal(L.stars(lunch), 1);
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
