import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, walkable, DEMANDS, PACK, SPOTS, START_ITEMS, itemPlaces } from '../src/level1/logic.js';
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
  use(lv, 'rhino'); lv.pack();
  use(lv, 'bob'); lv.pack();
  run(lv, 60);
  use(lv, 'dresser'); use(lv, 'door');
  use(lv, 'socks'); use(lv, 'door');
  for (const id of ['lunchbox', 'yellowy', 'homework']) { use(lv, id); assert.equal(lv.pack(), 'packed'); }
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
