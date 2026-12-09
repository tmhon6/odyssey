// Level 18, Jinu's dream "Go Away!": the toy tower defense can be won, and can be lost.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as G from '../src/level18/goaway.js';

function play(think, secs = 900) {
  const g = G.createGame({ seed: 3 });
  for (let t = 0; t < secs && !g.over; t += 1 / 30) {
    think(g);
    if (g.wave === 0) G.sendWave(g);
    G.step(g, 1 / 30);
    g.events.length = 0;
  }
  return g;
}

test('the rug runs from the closet to the bed through free squares on both sides', () => {
  assert.ok(G.PATH_LENGTH > 20);
  const start = G.posAt(0), end = G.posAt(G.PATH_LENGTH);
  assert.ok(start.z < 0 && end.z > G.ROWS, 'starts behind the closet door and ends past the last row');
  let free = 0;
  for (let c = 0; c < G.COLS; c++) for (let r = 0; r < G.ROWS; r++) if (!G.ON_PATH.has(`${c},${r}`)) free++;
  assert.ok(free > 50);
});

test('doing nothing loses early', () => {
  const g = play(() => {});
  assert.equal(g.won, false);
  assert.ok(g.wave <= 3);
});

test('a few toys are not enough for all the waves', () => {
  const g = play((g) => { if (g.toys.length < 3) G.helperBuild(g); });
  assert.equal(g.won, false);
});

test('spending the stars on toys wins, with the shout and Mung Mung to help', () => {
  const g = play((g) => {
    while (G.helperBuild(g));
    if (g.critters.some((e) => e.d > G.PATH_LENGTH - 3)) G.shout(g);
    G.callMung(g);
  });
  assert.equal(g.won, true);
  assert.equal(g.wave, G.WAVES);
  assert.ok(g.glow > 0);
});

test('toys cannot go on the rug, and cost stars', () => {
  const g = G.createGame();
  const [c, r] = [...G.ON_PATH][3].split(',').map(Number);
  assert.equal(G.build(g, 'duck', c, r), null);
  const before = g.stars;
  const toy = G.build(g, 'duck', 0, 0);
  assert.ok(toy);
  assert.equal(g.stars, before - G.TOYS.duck.cost);
  assert.equal(G.build(g, 'pillow', 0, 0), null, 'one toy per square');
  G.putAway(g, toy);
  assert.equal(g.toys.length, 0);
  assert.ok(g.stars > before - G.TOYS.duck.cost);
});

test('the GO AWAY shout pushes critters back and has to recharge', () => {
  const g = G.createGame();
  G.sendWave(g);
  for (let i = 0; i < 200; i++) G.step(g, 1 / 30);
  const e = g.critters[0];
  const d = e.d;
  assert.ok(G.shout(g));
  assert.ok(e.d < d);
  assert.equal(G.shout(g), false);
});

test('the last wave brings the Big Tickle Monster', () => {
  assert.ok(G.buildWave(G.WAVES).some((s) => s.type === 'tickle'));
  assert.ok(!G.buildWave(G.WAVES - 1).some((s) => s.type === 'tickle'));
});
