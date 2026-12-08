// Level 15: the microgame rules (order, speed, hearts, judging).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { NEED, LIVES, GAMES, makeBag, newRun, scoreGame, speedOf, isBoss, makeArrows, copyArrow, nearestCup, tossLands, tapsNeeded } from '../src/level15/rules.js';
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

test('every game comes once before any repeats, and never twice in a row', () => {
  const next = makeBag(rng(7));
  let last = null;
  for (let round = 0; round < 10; round++) {
    const seen = new Set();
    for (let i = 0; i < GAMES.length; i++) {
      const g = next();
      assert.notEqual(g, last);
      seen.add(g); last = g;
    }
    assert.equal(seen.size, GAMES.length);
  }
});

test('the games speed up every five wins, and the last game is the boss', () => {
  assert.equal(speedOf(0), 1);
  assert.ok(speedOf(5) > speedOf(4));
  assert.ok(speedOf(10) > speedOf(9));
  assert.ok(isBoss(NEED - 1) && !isBoss(0));
  assert.ok(tapsNeeded(10) > tapsNeeded(0));
});

test('hearts run out after enough misses, so the level can be lost', () => {
  const run = newRun();
  let r;
  for (let i = 0; i < LIVES; i++) r = scoreGame(run, false);
  assert.equal(r.lost, true);
});

test('winning all the games wins the level; a streak of three is hot', () => {
  const run = newRun();
  const results = [];
  for (let i = 0; i < NEED; i++) results.push(scoreGame(run, true));
  assert.equal(results.at(-1).won, true);
  assert.equal(results[2].hot, true);
  assert.equal(results[4].faster, true);
  assert.equal(results[1].hot, false);
});

test('a miss breaks the streak', () => {
  const run = newRun();
  scoreGame(run, true); scoreGame(run, true); scoreGame(run, false);
  assert.equal(run.streak, 0);
  assert.equal(run.lives, LIVES - 1);
});

test("Bob's arrows: copy them in order, a wrong one fails", () => {
  const s = { seq: makeArrows(0, rng(3)), at: 0 };
  assert.equal(s.seq.length, 3);
  assert.equal(copyArrow(s, s.seq[0]), 'next');
  assert.equal(copyArrow(s, s.seq[1]), 'next');
  assert.equal(copyArrow(s, s.seq[2]), 'done');
  const w = { seq: ['left', 'up', 'up'], at: 0 };
  assert.equal(copyArrow(w, 'right'), 'wrong');
  assert.equal(makeArrows(10).length, 5);
});

test('cups and pillow toss judge by distance', () => {
  assert.equal(nearestCup([-3, 0, 3], 2.2), 2);
  assert.equal(nearestCup([-3, 0, 3], -0.4), 1);
  assert.ok(tossLands(1, 1.5, 0));
  assert.ok(!tossLands(1, 2.5, 0));
  assert.ok(tossLands(1, 1.8, 0) && !tossLands(1, 1.8, 10));
});
