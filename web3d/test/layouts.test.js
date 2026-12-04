import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, walkable, DEMANDS, PACK, SPOTS, START_ITEMS, ROOMS, FURNITURE, roomAt, itemPlaces } from '../src/level1/logic.js';
import { layoutForDay, LAYOUTS } from '../src/level1/layouts.js';

const run = (lv, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) lv.update(dt); };

// Stand right in front of a thing and press A (as in level1.test.js).
function use(lv, what) {
  const spot = SPOTS[what];
  const f = spot ? null : lv.floor.find((i) => i.id === what);
  assert.ok(spot || f, `${what} should be somewhere`);
  const p = spot || f;
  const want = spot ? { kind: 'spot', name: what } : { kind: 'item', uid: f.uid };
  let found = false;
  for (let r = 0.3; r < 1.5 && !found; r += 0.1) {
    for (let a = 0; a < 6.28 && !found; a += 0.2) {
      const x = p.x + Math.sin(a) * r, z = p.z + Math.cos(a) * r;
      if (!walkable(x, z, p.floor)) continue;
      lv.place(x, z, p.floor);
      found = JSON.stringify(lv.nearest()) === JSON.stringify(want);
    }
  }
  assert.ok(found, `Minu can reach ${what}`);
  lv.actNearest();
}

function playMorning(lv) {
  use(lv, 'fridge'); use(lv, 'cup'); use(lv, 'door');
  use(lv, 'freezer'); use(lv, 'toaster'); run(lv, 3); use(lv, 'hotwaffle'); use(lv, 'door');
  use(lv, 'laundry'); run(lv, 2);
  use(lv, 'rhino');
  use(lv, 'bob');
  run(lv, 60);
  use(lv, 'dresser'); use(lv, 'door');
  use(lv, 'socks'); use(lv, 'door');
  for (const id of ['lunchbox', 'yellowy', 'homework']) { use(lv, id); assert.ok(lv.packed.includes(id), `${id} goes straight in the backpack`); }
  run(lv, 30);
  use(lv, 'sneakers'); use(lv, 'door');
  assert.equal(lv.delivered.length, DEMANDS.length);
  assert.equal(lv.packed.length, PACK.length);
  assert.equal(lv.state, 'win');
}

test('each new morning moves on to the next layout', () => {
  assert.deepEqual([0, 1, 2, 3, 4, 5].map((d) => layoutForDay(d).kind), [...LAYOUTS, ...LAYOUTS]);
  assert.equal(layoutForDay(0).kind, 'A', 'layout A comes first');
  assert.notEqual(layoutForDay(0).flip, layoutForDay(1).flip, 'the mirror really is flipped');
  assert.equal(layoutForDay(0).shuffle, 0);
  assert.ok(layoutForDay(2).shuffle > 0);
  assert.notEqual(layoutForDay(2).shuffle, layoutForDay(5).shuffle, 'each shuffled morning is new');
  assert.equal(layoutForDay(7, 'mirrored').kind, 'mirrored', 'a layout can be picked by name');
});

test('shuffling moves things to each other\'s places, never leaving them all put', () => {
  for (let seed = 1; seed < 40; seed++) {
    const order = itemPlaces(seed);
    assert.deepEqual([...order].sort(), START_ITEMS.map((_, i) => i));
    assert.ok(order.some((v, i) => v !== i));
  }
});

test('every shuffled morning can still be won', () => {
  for (const day of [2, 5, 8, 11]) {
    const lv = new Level1({ shuffle: layoutForDay(day).shuffle });
    playMorning(lv);
  }
});

test('Bob\'s hints say where things are this morning', () => {
  const lv = new Level1({ shuffle: 3 });
  const yellowy = lv.floor.find((f) => f.id === 'yellowy');
  const slot = START_ITEMS.find((s) => s[1] === yellowy.x && s[3] === yellowy.z);
  assert.equal(lv.where.yellowy, slot[5]);
  lv.packed = PACK.filter((p) => p !== 'yellowy');
  lv.active = [];
  lv.delivered = DEMANDS.map((_, i) => i);
  assert.match(lv.makeHint(), new RegExp(slot[5]));
});

test('shuffled mornings swap rooms: downstairs, upstairs, or both', () => {
  const seen = new Set();
  for (const day of [2, 5, 8, 11]) { const r = layoutForDay(day).rooms; seen.add(`${r.down}${r.up}`); }
  assert.ok(seen.has('truetrue') && seen.has('truefalse') && seen.has('falsetrue'));
  assert.deepEqual(layoutForDay(0).rooms, { down: false, up: false });
  assert.deepEqual(layoutForDay(1).rooms, { down: false, up: false });
});

test('with the rooms swapped, the couch is in the old dining room and every morning can be won', () => {
  for (const rooms of [{ down: true, up: true }, { down: true }, { up: true }]) {
    for (const shuffle of [0, 3, 9]) {
      const lv = new Level1({ shuffle, rooms });
      if (rooms.down) {
        assert.equal(ROOMS[roomAt(12, -5, 0)].name, 'Living room');
        assert.equal(ROOMS[roomAt(4, -3, 0)].name, 'Dining room');
        const couch = FURNITURE.find((f) => f.name === 'couch');
        assert.ok(couch.r[0] > 8.5, 'the couch moved');
      }
      if (rooms.up) assert.equal(ROOMS[roomAt(14, -3, 1)].name, 'Our bedroom');
      playMorning(lv);
    }
  }
  const lv = new Level1();
  assert.equal(ROOMS[roomAt(4, -3, 0)].name, 'Living room', 'a plain morning puts the rooms back');
  assert.equal(SPOTS.dresser.z, 1.3);
});

test('with the rooms swapped, each floor is still one connected space', () => {
  new Level1({ rooms: { down: true, up: true } });
  const step = 0.1;
  for (const floor of [-1, 0, 1]) {
    const key = (i, j) => `${i},${j}`;
    const cells = [];
    for (let x = -1; x < 22; x += step) for (let z = -8; z < 8; z += step) if (walkable(x, z, floor)) cells.push([Math.round(x / step), Math.round(z / step)]);
    const set = new Set(cells.map(([i, j]) => key(i, j)));
    const seen = new Set([key(...cells[0])]);
    const q = [cells[0]];
    while (q.length) {
      const [i, j] = q.pop();
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = key(i + a, j + b);
        if (set.has(k) && !seen.has(k)) { seen.add(k); q.push([i + a, j + b]); }
      }
    }
    assert.equal(seen.size, set.size, `floor ${floor}: ${set.size - seen.size} places can't be walked to`);
  }
  new Level1();
});
