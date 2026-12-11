// Side goals added to levels 2, 3, 7 and 9: the rules behind them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as l2 from '../src/level2/extras.js';
import * as l3 from '../src/level3/extras.js';
import * as l7 from '../src/level7/extras.js';
import * as l9 from '../src/level9/extras.js';
import { makeMaze } from '../src/level3/maze.js';
const rng = (seed = 1) => { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); };

test('L2: three quick right answers in a row make a hot streak', () => {
  const s = l2.newStreak();
  assert.equal(l2.countAnswer(s, true, 0.9), false);
  assert.equal(l2.countAnswer(s, true, 0.6), false);
  assert.equal(l2.countAnswer(s, true, 0.5), true);
  assert.equal(s.best, 3);
  // a slow answer or a wrong first pick breaks it
  assert.equal(l2.countAnswer(s, true, 0.3), false);
  assert.equal(s.run, 0);
  l2.countAnswer(s, true, 1); l2.countAnswer(s, true, 1);
  assert.equal(l2.countAnswer(s, false, 1), false);
  assert.equal(s.run, 0);
  assert.equal(s.best, 3);
});

test('L2: Bob never holds more than the most hints, and planes come every 9-15 s', () => {
  assert.equal(l2.addHint(2), 3);
  assert.equal(l2.addHint(l2.MAX_HINTS), l2.MAX_HINTS);
  for (let i = 0; i < 50; i++) { const g = l2.planeGap(); assert.ok(g >= 9 && g <= 15); }
});

test('L2: stars for finishing, the gold star and the stickers', () => {
  assert.equal(l2.stars({ right: 3, gold: 11, stickers: 0 }), 1);
  assert.equal(l2.stars({ right: 11, gold: 11, stickers: 1 }), 2);
  assert.equal(l2.stars({ right: 12, gold: 11, stickers: l2.STICKERS }), 3);
  assert.ok(l2.PLANES >= l2.STICKERS + 1, 'there are spare planes to miss');
});

test('L3: seashells sit on open paths, spread out, away from the start', () => {
  for (let seed = 1; seed < 30; seed++) {
    const maze = makeMaze(9, 9, rng(seed));
    const open = [];
    for (let z = 1; z < maze.length - 1; z++) for (let x = 1; x < maze.length - 1; x++) if (!maze[z][x]) open.push([x, z]);
    const tiles = l3.spreadTiles(open, [1, 1], l3.SHELLS, rng(seed + 7));
    assert.equal(tiles.length, l3.SHELLS);
    assert.equal(new Set(tiles.map(String)).size, l3.SHELLS);
    for (const [x, z] of tiles) { assert.equal(maze[z][x], 0); assert.ok(x + z > 4); }
  }
  assert.equal(l3.stars({ shells: 0, seals: 0 }), 1);
  assert.equal(l3.stars({ shells: l3.SHELL_STAR, seals: 2 }), 3);
});

test('L7: the hand goes up for a kid still waiting, never the same twice in a row', () => {
  const got = [true, false, false, true, false, true, true, true];
  for (let i = 0; i < 50; i++) {
    const w = l7.nextWish(got, 1);
    assert.ok([2, 4].includes(w));
  }
  assert.equal(l7.nextWish([true, true, false], 2), 2);
  assert.equal(l7.nextWish([true, true]), -1);
  assert.equal(l7.stars({ wishes: 3, spare: 2 }), 3);
  assert.equal(l7.stars({ wishes: 0, spare: 0 }), 1);
});

test('L9: the bulb sits in the middle of the court and only counts on Minu\'s shots', () => {
  for (let i = 0; i < 50; i++) {
    const p = l9.bulbSpot(7, 12);
    assert.ok(Math.abs(p.x) <= 2.5 && Math.abs(p.z) <= 2.4);
  }
  const bulb = { x: 0, z: 0 };
  assert.ok(l9.catchesBulb(0.2, 0.1, -5, bulb));
  assert.ok(!l9.catchesBulb(0.2, 0.1, 5, bulb));
  assert.ok(!l9.catchesBulb(2, 0, -5, bulb));
  assert.equal(l9.stars({ best: l9.RALLY, lost: 1 }), 3);
  assert.equal(l9.stars({ best: 2, lost: 4 }), 1);
});
