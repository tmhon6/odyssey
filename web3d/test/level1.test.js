import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, roomAt, ROOMS, DEMANDS, PACK, BUS_TIME, DOOR, SPOTS, STAIRS } from '../src/level1/logic.js';

const run = (lv, secs, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) lv.update(dt); };
const roomName = (lv) => ROOMS[lv.room].name;

// Stand right in front of a thing and press A.
function use(lv, what) {
  const spot = SPOTS[what];
  const f = spot ? null : lv.floor.find((i) => i.id === what);
  assert.ok(spot || f, `${what} should be somewhere`);
  const p = spot || f;
  lv.place(p.x, Math.max(p.z + 0.6, -1.0), p.floor);
  if (spot) assert.deepEqual(lv.nearest(), { kind: 'spot', name: what });
  lv.actNearest();
}
const holding = (lv) => lv.minu.holding;

test('each floor is a row of three rooms', () => {
  assert.equal(ROOMS[roomAt(1, 0)].name, 'Kitchen');
  assert.equal(ROOMS[roomAt(20, 0)].name, 'Living room');
  assert.equal(ROOMS[roomAt(1, 1)].name, 'Bedroom');
  assert.equal(ROOMS[roomAt(99, 1)].name, 'Bathroom');
});

test('walls stop Minu, doorways let him through, and the bathroom stays locked', () => {
  const lv = new Level1();
  assert.equal(roomName(lv), 'Upstairs hall');
  lv.place(10, -1.0, 1);
  lv.setSteer(-1, 0);
  run(lv, 0.3);
  assert.equal(roomName(lv), 'Upstairs hall', 'the wall stops Minu at first');
  run(lv, 3);
  assert.equal(roomName(lv), 'Bedroom', 'pushing into the wall slides Minu to the doorway');
  lv.place(13.8, DOOR.z, 1);
  lv.setSteer(1, 0);
  run(lv, 3);
  assert.equal(roomName(lv), 'Upstairs hall', 'Jinu has locked the bathroom');
});

test('the stairs go down and back up', () => {
  const lv = new Level1();
  lv.place(13.6, -0.6, 1);
  lv.setSteer(0, -1);
  run(lv, 0.5);
  assert.ok(lv.stairs, 'stepping onto the top of the stairs takes them');
  lv.setSteer(0, 0);
  run(lv, STAIRS.time + 0.2);
  assert.equal(lv.minu.floor, 0);
  assert.equal(roomName(lv), 'Downstairs hall');
  run(lv, 1);
  assert.equal(lv.minu.floor, 0, 'Minu does not bounce straight back up');
  lv.setSteer(-0.2, -1);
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
  lv.place(SPOTS.dresser.x, -1.0, 1);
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
  lv.place(SPOTS.door.x - 0.4, SPOTS.door.z, 1);
  assert.equal(lv.actionWord(), 'Knock');
  lv.place(10, 1, 1);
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
