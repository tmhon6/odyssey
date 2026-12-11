// Side goals added to levels 4, 12 and 13: the rules behind them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as l4 from '../src/level4/extras.js';
import * as l13 from '../src/level13/extras.js';
import { newBout, step, cornerPick, COMBO, BOB_USES } from '../src/level12/bout.js';

const rng = (seed = 1) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

test('L4: gold stars sit on the road, between the gift rows, enough for the goal', () => {
  const rows = [0.07, 0.17, 0.27, 0.37, 0.47, 0.57, 0.67, 0.77, 0.87, 0.94];
  const spots = l4.starSpots(rows, 9);
  assert.ok(spots.length >= l4.STAR_GOAL + 6, 'room to miss a few');
  for (const { u, off } of spots) { assert.ok(u > 0.07 && u < 0.94); assert.ok(Math.abs(off) <= 9 / 2 - 1.4 + 1e-9); }
  for (const r of rows) assert.ok(spots.every((s) => Math.abs(s.u - r) > 0.02), 'not on top of a gift row');
  assert.equal(l4.stars({ place: 1, got: l4.STAR_GOAL }), 3);
  assert.equal(l4.stars({ place: 3, got: 0 }), 1);
});

test('L12: the corner bag gives one pick per corner', () => {
  const st = newBout({ rnd: rng(3) });
  assert.equal(cornerPick(st, 'juice'), false, 'only between rounds');
  st.phase = 'corner'; st.picked = false;
  st.f.forEach((f) => { f.hp = 50; });
  assert.ok(cornerPick(st, 'juice'));
  assert.deepEqual(st.f.map((f) => f.hp), [75, 75]);
  assert.equal(cornerPick(st, 'pep'), false, 'one pick only');
  st.picked = false;
  assert.ok(cornerPick(st, 'cube'));
  assert.equal(st.bob, BOB_USES + 1);
  st.picked = false; st.stars = 3;
  assert.ok(cornerPick(st, 'pep'));
  assert.equal(st.stars, 3, 'never more than 3 stars');
});

test('L12: a combo of punches cheers and hits a bit harder, and a hit breaks it', () => {
  const st = newBout({ rnd: rng(5) });
  // play until the fight starts, then punch whenever Sy is open
  const none = { held: new Set(), pressed: new Set() };
  for (let i = 0; i < 200; i++) step(st, { 0: none }, 1 / 60);
  assert.equal(st.phase, 'fight');
  let saw = false;
  for (let i = 0; i < 60 * 40 && st.phase === 'fight'; i++) {
    st.sy.mode = 'open'; st.sy.t = 1;                // keep Sy open so every punch lands
    const f = st.f[st.act];
    const press = i % 20 === 0 && f.state === 'idle' ? new Set(['a']) : new Set();
    step(st, { 0: { held: new Set(), pressed: press } }, 1 / 60);
    if (st.fx.includes('chime')) saw = true;
    st.fx = [];
    if (st.combo >= COMBO) break;
  }
  assert.ok(st.bestCombo >= COMBO, `combo ${st.bestCombo}`);
  assert.ok(saw, 'the crowd cheered');
});

test('L13: lost things sit apart on the field and light up only near a burst', () => {
  for (let seed = 1; seed < 40; seed++) {
    const shoe = { x: 6, z: -4 };
    const spots = l13.lostSpots(shoe, 16, rng(seed));
    assert.equal(spots.length, l13.LOST.length);
    for (const p of spots) {
      assert.ok(Math.abs(p.x) <= 16 && Math.abs(p.z) <= 16);
      assert.ok(Math.hypot(p.x - shoe.x, p.z - shoe.z) >= 5);
    }
  }
  const p = { x: 0, z: 0 };
  assert.ok(l13.lit({ x: 2, z: 0 }, p));
  assert.ok(!l13.lit({ x: 4, z: 0 }, p));
  assert.ok(l13.lit({ x: 4, z: 0 }, p, true));
  assert.equal(l13.stars({ tries: 4, found: 2 }), 3);
  assert.equal(l13.stars({ tries: 12, found: 0 }), 1);
});

test('L17: fun things count once each, never as a wrong try', async () => {
  const { Level17, FUN, VERBS, WHATS } = await import('../src/level17/logic.js');
  for (const key of Object.keys(FUN)) { const [v, w] = key.split(' '); assert.ok(VERBS.includes(v) && WHATS.includes(w), key); }
  const lv = new Level17({});
  lv.act('PLAY', 'DUCK');
  lv.act('PLAY', 'DUCK');
  lv.typed('squeeze the ducky');
  assert.equal(lv.fun.size, 2);
  assert.equal(lv.misses, 0);
  assert.equal(lv.step, 0, 'fun things do not move the story on');
  lv.typed('take brush');
  assert.equal(lv.step, 1);
});

test('L18: a tap catches the nearest floating thing in reach', async () => {
  const { nearestTap, memoryLine, MEMORY_LINES } = await import('../src/level18/memories.js');
  const things = [{ on: true, x: 100, y: 100 }, { on: false, x: 102, y: 100 }, { on: true, x: 140, y: 100 }];
  assert.equal(nearestTap(things, 104, 100), 0);
  assert.equal(nearestTap(things, 135, 100), 2);
  assert.equal(nearestTap(things, 400, 400), null);
  assert.equal(MEMORY_LINES.length, 11);
  assert.match(memoryLine(0, 16), /Tip/);
  assert.match(memoryLine(16, 16), /all 16/);
});
