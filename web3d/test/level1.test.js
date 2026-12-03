import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, roomOf, DEMANDS, PACK, BUS_TIME, ROOM_W, DOOR } from '../src/level1/logic.js';

const run = (lv, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) lv.update(dt); };
// Walk over and use something, waiting until Minu gets there.
function use(lv, target) {
  lv.goUse(target);
  for (let i = 0; i < 30 * 30 && (lv.path.length || lv.pending); i++) lv.update(1 / 30);
  assert.equal(lv.path.length, 0, 'Minu should arrive');
}
const item = (lv, id) => ({ kind: 'item', uid: lv.floor.find((f) => f.id === id).uid });
const spot = (name) => ({ kind: 'spot', name });

test('rooms are laid out in a row', () => {
  assert.equal(roomOf(1), 0);
  assert.equal(roomOf(ROOM_W + 1), 1);
  assert.equal(roomOf(999), 3);
});

test('a path to another room goes through each doorway', () => {
  const lv = new Level1();
  const pts = lv.planPath(28, -1);
  assert.equal(pts.length, 5);
  for (const [, z] of pts.slice(0, -1)) assert.equal(z, DOOR.z);
});

test('the keyboard cannot walk through a wall, only a doorway', () => {
  const lv = new Level1();
  lv.minu.z = -2;
  lv.setSteer(-1, 0);
  run(lv, 4);
  assert.equal(roomOf(lv.minu.x), 1, 'wall stops Minu');
  lv.minu.z = DOOR.z;
  run(lv, 2);
  assert.equal(roomOf(lv.minu.x), 0, 'doorway lets Minu through');
});

test('the whole morning can be won', () => {
  const lv = new Level1();
  // Milk: fridge, then the cup on the table.
  use(lv, spot('fridge'));
  assert.equal(lv.minu.holding, 'milk');
  use(lv, item(lv, 'cup'));
  assert.equal(lv.minu.holding, 'glass');
  use(lv, spot('door'));
  assert.equal(lv.delivered.length, 1);
  // Waffle: freezer, toaster, wait, pick it up.
  use(lv, spot('freezer'));
  use(lv, spot('toaster'));
  run(lv, 3);
  use(lv, item(lv, 'hotwaffle'));
  use(lv, spot('door'));
  // Laundry, Rhino, dresser.
  use(lv, spot('dresser'));
  assert.equal(lv.minu.holding, null, 'laundry blocks the dresser');
  use(lv, spot('laundry'));
  run(lv, 2);
  assert.equal(lv.laundry, false);
  use(lv, item(lv, 'rhino'));
  assert.equal(lv.pack(), 'packed');
  use(lv, item(lv, 'bob'));
  lv.pack();
  // Jinu asks for the next things on a timer.
  run(lv, 60);
  use(lv, spot('dresser'));
  assert.equal(lv.minu.holding, 'shirt');
  use(lv, spot('door'));
  use(lv, item(lv, 'socks'));
  use(lv, spot('door'));
  for (const id of ['lunchbox', 'yellowy', 'homework']) { use(lv, item(lv, id)); lv.pack(); }
  run(lv, 30);
  use(lv, item(lv, 'sneakers'));
  use(lv, spot('door'));
  assert.equal(lv.delivered.length, DEMANDS.length);
  assert.equal(lv.packed.length, PACK.length);
  assert.equal(lv.state, 'win');
  assert.ok(lv.memory().l1_time_left > 0);
});

test('Jinu says when an item is not what he asked for', () => {
  const lv = new Level1();
  use(lv, item(lv, 'socks'));
  use(lv, spot('door'));
  assert.equal(lv.minu.holding, 'socks');
  assert.match(lv.jinuSay, /didn't ask/);
});

test('the bus leaves when the clock runs out, and you can try again', () => {
  const lv = new Level1();
  run(lv, BUS_TIME + 1, 0.5);
  assert.equal(lv.state, 'honk');
  lv.retry();
  assert.equal(lv.state, 'play');
  assert.equal(lv.attempts, 2);
  assert.equal(lv.clock, BUS_TIME);
});

test('Yellowy always points somewhere useful while playing', () => {
  const lv = new Level1();
  for (let i = 0; i < 20; i++) {
    const t = lv.target();
    assert.ok(t && (t.pack || Number.isFinite(t.x)));
    lv.update(1);
  }
});
