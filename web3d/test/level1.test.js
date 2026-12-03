import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, roomAt, walkable, ROOMS, DEMANDS, PACK, BUS_TIME, SPOTS, STAIRS } from '../src/level1/logic.js';

const run = (lv, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) lv.update(dt); };
const roomName = (lv) => ROOMS[lv.room].name;

// Stand right in front of a thing and press A.
function use(lv, what) {
  const spot = SPOTS[what];
  const f = spot ? null : lv.floor.find((i) => i.id === what);
  assert.ok(spot || f, `${what} should be somewhere`);
  const p = spot || f;
  const want = spot ? { kind: 'spot', name: what } : { kind: 'item', uid: f.uid };
  // Find a place Minu can stand where A picks this thing.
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
const holding = (lv) => lv.minu.holding;

test('the rooms are where the (mirrored) floor plan puts them', () => {
  const at = (x, z, f) => ROOMS[roomAt(x, z, f)].name;
  assert.equal(at(4, -3, 0), 'Living room');
  assert.equal(at(12, -3, 0), 'Dining room');
  assert.equal(at(15, 3, 0), 'Kitchen');
  assert.equal(at(19, 6, 0), 'Kitchen');
  assert.equal(at(4.5, 6, 0), 'Front hall');
  assert.equal(at(4, -3, 1), "Mom and Dad's room");
  assert.equal(at(12, -3, 1), 'Guest room');
  assert.equal(at(14, 4, 1), 'Our bedroom');
  assert.equal(at(9, 3, 1), 'Upstairs hall');
  assert.equal(at(4.5, 5, 1), 'Bathroom');
  assert.equal(at(1, 5, 1), 'Big bathroom');
});

// Hold the stick one way for a while, and see where Minu ends up.
function walk(lv, sx, sz, secs) { lv.setSteer(sx, sz); run(lv, secs); lv.setSteer(0, 0); return roomName(lv); }

test('Minu can walk between the rooms through the doorways', () => {
  const lv = new Level1();
  lv.place(4, -3, 0);
  assert.equal(walk(lv, 1, 0, 3), 'Dining room', 'living room to dining room');
  lv.place(10.4, -1, 0);
  assert.equal(walk(lv, 0, 1, 1.5), 'Kitchen', 'dining room to kitchen');
  lv.place(4.4, 3, 0);
  assert.equal(walk(lv, 0, 1, 1), 'Front hall', 'living room to the front hall');
  lv.place(9, 3, 1);
  assert.equal(walk(lv, 1, 0, 2), 'Our bedroom', 'hall to our bedroom (sliding along the wall to the door)');
  lv.place(10.5, 1, 1);
  assert.equal(walk(lv, 0, -1, 2), 'Guest room', 'hall to the guest room');
  lv.place(7, 1.6, 1);
  assert.equal(walk(lv, -1, 0, 1.5), "Mom and Dad's room", "hall to Mom and Dad's room");
});

test('walls stop Minu, and the bathroom stays locked', () => {
  const lv = new Level1();
  lv.place(12, -3, 0);
  walk(lv, 0, 1, 0.5);
  assert.equal(roomName(lv), 'Dining room', 'the kitchen wall stops Minu away from its doorway');
  lv.place(7, SPOTS.door.z, 1);
  assert.equal(walk(lv, -1, 0, 3), 'Upstairs hall', 'Jinu has locked the bathroom');
  lv.place(4, -3, 0);
  walk(lv, -1, 0, 3);
  assert.ok(lv.minu.x > 0.3, 'the outside wall holds');
});

test('the stairs go down and back up', () => {
  const lv = new Level1();
  assert.equal(roomName(lv), 'Upstairs hall');
  lv.place(STAIRS.arriveUp[0], STAIRS.arriveUp[1], 1);
  lv.setSteer(-0.2, 1);
  run(lv, 1.0);
  assert.ok(lv.stairs, 'stepping onto the top of the stairs takes them');
  lv.setSteer(0, 0);
  run(lv, STAIRS.time + 0.2);
  assert.equal(lv.minu.floor, 0);
  assert.equal(roomName(lv), 'Front hall');
  run(lv, 1);
  assert.equal(lv.minu.floor, 0, 'Minu does not bounce straight back up');
  lv.setSteer(1, 0);
  run(lv, 1);
  lv.setSteer(0, 0);
  run(lv, STAIRS.time + 0.2);
  assert.equal(lv.minu.floor, 1);
});

test('the star leads to the stairs when the next thing is on the other floor', () => {
  const lv = new Level1();
  const g = lv.guide();
  assert.equal(g.stairs, 'down');
  lv.place(4, 0, 0);
  assert.equal(lv.guide().floor, 0);
});

test('the whole morning can be won', () => {
  const lv = new Level1();
  use(lv, 'fridge');
  assert.equal(holding(lv), 'milk');
  use(lv, 'cup');
  assert.equal(holding(lv), 'glass');
  use(lv, 'door');
  assert.equal(lv.delivered.length, 1);
  use(lv, 'freezer');
  use(lv, 'toaster');
  run(lv, 3);
  use(lv, 'hotwaffle');
  use(lv, 'door');
  lv.place(SPOTS.dresser.x, SPOTS.laundry.z + 0.5, 1);
  assert.deepEqual(lv.nearest(), { kind: 'spot', name: 'laundry' }, 'the laundry pile is in front of the dresser');
  lv.useSpot('dresser');
  assert.equal(holding(lv), null, 'laundry blocks the dresser');
  use(lv, 'laundry');
  run(lv, 2);
  assert.equal(lv.laundry, false);
  use(lv, 'rhino');
  assert.equal(lv.pack(), 'packed');
  use(lv, 'bob');
  lv.pack();
  run(lv, 60);                       // Jinu asks for the next things on a timer
  use(lv, 'dresser');
  assert.equal(holding(lv), 'shirt');
  use(lv, 'door');
  use(lv, 'socks');
  use(lv, 'door');
  for (const id of ['lunchbox', 'yellowy', 'homework']) { use(lv, id); assert.equal(lv.pack(), 'packed'); }
  run(lv, 30);
  use(lv, 'sneakers');
  use(lv, 'door');
  assert.equal(lv.delivered.length, DEMANDS.length);
  assert.equal(lv.packed.length, PACK.length);
  assert.equal(lv.state, 'win');
  assert.ok(lv.memory().l1_time_left > 0);
});

test('A says what it will do', () => {
  const lv = new Level1();
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  assert.equal(lv.actionWord(), 'Knock');
  lv.place(10.6, 2.2, 1);
  assert.equal(lv.actionWord(), null);
});

test('Jinu says when an item is not what he asked for', () => {
  const lv = new Level1();
  use(lv, 'socks');
  use(lv, 'door');
  assert.equal(holding(lv), 'socks');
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
