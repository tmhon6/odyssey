// Side goals added to levels 5, 6, 10 and 11: the rules behind them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C5 from '../src/level5/course.js';
import { CRITTERS, peek, PEEK_EVERY, PEEK_FOR, besidePath, LOOP } from '../src/level6/photo.js';
import * as W from '../src/level10/walk.js';
import { buildSong, createRun, GOLD_EVERY, GOLD_GAIN, WINDOW } from '../src/level11/rhythm.js';

test('L5: the nappers lie on the open floor, not under pillows or on the blanket', () => {
  const boxes = C5.pillowBoxes();
  for (const x of C5.NAPPERS) {
    assert.ok(!(x > C5.BLANKET.x0 && x < C5.BLANKET.x1), `${x} on the blanket`);
    assert.ok(!boxes.some((b) => x > b.x0 - 0.3 && x < b.x1 + 0.3), `${x} under a pillow`);
    assert.ok(x > 2 && x < C5.END - 3);
  }
  assert.equal(C5.stars({ crayons: 7, woken: 0 }), 3);
  assert.equal(C5.stars({ crayons: 2, woken: 3 }), 1);
});

test('L6: each critter peeks out for a few seconds of every cycle, at different times', () => {
  for (let i = 0; i < CRITTERS.length; i++) {
    let shown = 0;
    for (let t = 0; t < PEEK_EVERY; t += 0.05) if (peek(t, i) > 0.5) shown += 0.05;
    assert.ok(shown > PEEK_FOR * 0.6 && shown <= PEEK_FOR + 0.1, `critter ${i} shows ${shown.toFixed(2)} s`);
  }
  assert.notEqual(peek(1, 0) > 0, peek(1, 1) > 0, 'not all at once');
  for (const c of CRITTERS) { const p = besidePath(c.at, c.side, c.off); assert.ok(Math.abs(p.x) < LOOP.rx + 8 && Math.abs(p.z) < LOOP.rz + 8); }
});

test('L10: the ice-pop cart is on the walk, before the first crossing, and stars add up', () => {
  assert.ok(Math.abs(W.ICEPOP.x) <= W.HALF_W);
  assert.ok(W.ICEPOP.d > 5 && W.ICEPOP.d < W.CROSSINGS[0].d0 - 3);
  assert.ok(W.STICKY >= 5);
  assert.equal(W.stars({ rocks: W.ROCKS.length, lost: 0 }), 3);
  assert.equal(W.stars({ rocks: 0, lost: 3 }), 1);
});

test('L11: golden notes are plain short notes, and hitting one gives a boost', () => {
  const song = buildSong();
  const golds = song.notes.filter((n) => n.gold);
  assert.ok(golds.length >= 4, `${golds.length} golden notes`);
  for (const n of golds) { assert.ok(!n.lure && !n.hold); }
  const run = createRun(song);
  run.attention = 0.5;
  const g = run.notes.find((n) => n.gold);
  for (const n of run.notes) if (n.t < g.t - 1) n.judged = 'miss';
  run.tap(g.lane, g.t);
  assert.equal(run.golds, 1);
  assert.ok(run.attention >= 0.5 + GOLD_GAIN, `attention ${run.attention}`);
  void GOLD_EVERY; void WINDOW;
});
