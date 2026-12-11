import test from 'node:test';
import assert from 'node:assert/strict';
import { Level1, roomAt, walkable, ROOMS, DEMANDS, PACK, BUS_TIME, SPOTS, STAIRS, CELLAR_STAIRS, FURNITURE, KNOCK_LINES, MAD_LINE, MISCHIEF, JUNK, PUT_IN, SWITCHES, CUPBOARD_FINDS, SEATS, JINU_GIFTS, JINU_PUZZLED, JINU_FROSTY, JINU_FROSTY_THANKS, MICROWAVE, MICROWAVE_MOM, MOM_SCOLD, ITEMS } from '../src/level1/logic.js';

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

test('the rooms are where the level layout puts them', () => {
  const at = (x, z, f) => ROOMS[roomAt(x, z, f)].name;
  assert.equal(at(4, -3, 0), 'Living room');
  assert.equal(at(12, -3, 0), 'Dining room');
  assert.equal(at(15, 3, 0), 'Kitchen');
  assert.equal(at(19, 6, 0), 'Kitchen');
  assert.equal(at(4.5, 6, 0), 'Front hall');
  assert.equal(at(4, -3, 1), "Mom and Appa's room");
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
  assert.equal(walk(lv, -1, 0, 1.5), "Mom and Appa's room", "hall to Mom and Appa's room");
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
  assert.ok(lv.packed.includes('rhino'), 'picking up Rhino packs him');
  use(lv, 'bob');
  run(lv, 60);                       // Jinu asks for the next things on a timer
  use(lv, 'dresser');
  assert.equal(holding(lv), 'shirt');
  use(lv, 'door');
  use(lv, 'socks');
  use(lv, 'door');
  for (const id of ['lunchbox', 'yellowy', 'homework']) { use(lv, id); assert.ok(lv.packed.includes(id), `${id} goes straight in the backpack`); }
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
  assert.match(lv.jinuSay, /didn't ask/);
  assert.equal(holding(lv), null, 'he takes it anyway');
  assert.equal(lv.jinuHas.id, 'socks');
});

test('if Jinu already has the thing when he asks for it, it counts', () => {
  const lv = new Level1();
  const later = DEMANDS[2][0];
  lv.minu.holding = later;
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  lv.useSpot('door');
  assert.equal(lv.jinuHas.id, later);
  lv.jinuHas.t = 999;                                // he holds on to it
  lv.nextDemand = 2; lv.demandTimer = 0;
  lv.update(0.01);
  assert.ok(lv.delivered.includes(2));
  assert.match(lv.jinuSay, /already HAVE/);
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

test('furniture is solid: Minu walks around it, never through it', () => {
  const lv = new Level1();
  const inside = () => FURNITURE.some((f) => f.floor === lv.minu.floor
    && lv.minu.x > f.r[0] && lv.minu.x < f.r[1] && lv.minu.z > f.r[2] && lv.minu.z < f.r[3]);
  const tries = [[4.2, -3.1, 0, 0, -1], [6.2, -5.0, 0, -1, -0.3], [12.8, -1.2, 0, 0, -1], [17.5, 3.6, 0, 1, 0], [14.5, 2.6, 1, 1, 0.1]];
  for (const [x, z, f, sx, sz] of tries) {
    lv.place(x, z, f);
    lv.setSteer(sx, sz);
    for (let t = 0; t < 3; t += 1 / 30) { lv.update(1 / 30); assert.ok(!inside(), `walking from ${x}, ${z} never goes into furniture`); }
    lv.setSteer(0, 0);
  }
});

test('with the furniture in, every part of each floor is still one connected space', () => {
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
});

test('the basement: down the steps from the kitchen, around its rooms, and back up', () => {
  const lv = new Level1();
  lv.place(13, 6.0, 0);                       // in the kitchen, by the basement doorway
  assert.equal(roomName(lv), 'Kitchen');
  lv.setSteer(-1, 0);
  run(lv, 1.0);
  assert.ok(lv.stairs, 'walking into the doorway takes the steps down');
  lv.setSteer(0, 0);
  run(lv, CELLAR_STAIRS.time + 0.2);
  assert.equal(lv.minu.floor, -1);
  assert.equal(roomName(lv), 'Basement den');
  // the den opens onto the laundry room and the unfinished part
  lv.place(7.5, 2.6, -1);
  assert.equal(walk(lv, 1, 0, 1.5), 'Laundry room');
  lv.place(10.7, -1.5, -1);
  assert.equal(walk(lv, 0, -1, 1.5), 'Storage closet');
  lv.place(15.2, -1.5, -1);
  assert.equal(walk(lv, 0, -1, 1.5), 'Pantry');
  lv.place(5, 2, -1);
  assert.equal(walk(lv, 0, -1, 1.5), 'Unfinished basement');
  // and back up
  lv.place(...CELLAR_STAIRS.arriveDown, -1);
  run(lv, 0.2);
  lv.setSteer(1, 0);
  run(lv, 1);
  lv.setSteer(0, 0);
  run(lv, CELLAR_STAIRS.time + 0.2);
  assert.equal(lv.minu.floor, 0);
  assert.equal(roomName(lv), 'Kitchen');
});

test('in the basement, the star leads back up the basement steps', () => {
  const lv = new Level1();
  lv.place(10, 2, -1);
  const g = lv.guide();
  assert.equal(g.stairs, 'up');
  assert.equal(g.floor, -1);
  assert.ok(g.x < 6.5, 'to the foot of the basement steps');
});

test('tap to go: Minu finds the way, even to another floor, and uses the thing on arrival', () => {
  const lv = new Level1();                       // starts in the upstairs hall
  assert.ok(lv.goTo(SPOTS.fridge.x, SPOTS.fridge.z, 0, { kind: 'spot', name: 'fridge' }));
  for (let t = 0; t < 20 && lv.route; t += 1 / 30) lv.update(1 / 30);
  assert.equal(lv.route, null, 'got there');
  assert.equal(lv.minu.floor, 0);
  assert.equal(lv.minu.holding, 'milk', 'opened the fridge on arrival');
  // across the house and down to the basement
  lv.goTo(4.5, -3, -1);
  for (let t = 0; t < 30 && lv.route; t += 1 / 30) lv.update(1 / 30);
  assert.equal(lv.minu.floor, -1);
  assert.ok(Math.hypot(lv.minu.x - 4.5, lv.minu.z + 3) < 0.3);
  // walking by hand stops it
  lv.goTo(12, 2, -1);
  lv.update(1 / 30);
  lv.setSteer(1, 0);
  assert.equal(lv.route, null);
});

test('following the star does the morning\'s first steps by itself', () => {
  const lv = new Level1();
  for (let n = 0; n < 3; n++) {
    lv.goToGuide();
    for (let t = 0; t < 25 && lv.route; t += 1 / 30) lv.update(1 / 30);
  }
  assert.ok(lv.delivered.length >= 1 || lv.minu.holding, 'made progress');
});

test('Minu jumps, comes back down, and bounces on the beds', () => {
  const lv = new Level1();
  lv.place(9, 3, 1);
  assert.ok(lv.jump(), 'can jump from the floor');
  assert.equal(lv.jump(), false, 'no jumping again in mid-air');
  let top = 0;
  for (let i = 0; i < 60; i++) { lv.update(1 / 60); top = Math.max(top, lv.minu.y); }
  assert.ok(top > 0.6 && top < 1.2, `a jump goes about knee-high to a grown-up (${top.toFixed(2)})`);
  assert.equal(lv.minu.air, false, 'and lands');
  assert.equal(lv.minu.y, 0);
  // Run at the guest bed and jump onto it.
  lv.place(14.6, -3.4, 1);
  lv.setSteer(0, -1);
  run(lv, 0.15, 1 / 60);
  lv.jump();
  run(lv, 0.6, 1 / 60);
  lv.setSteer(0, 0);
  run(lv, 2, 1 / 60);
  assert.ok(lv.minu.bounces >= 2, `bounces on the bed (${lv.minu.bounces})`);
  assert.ok(lv.minu.z < -4.3, 'up on the bed');
  // Walk off the end of the bed and land on the floor, clear of the bed.
  lv.setSteer(0, 1);
  run(lv, 1.2, 1 / 60);
  lv.setSteer(0, 0);
  run(lv, 1.5, 1 / 60);
  assert.equal(lv.minu.air, false, 'back on the floor');
  assert.ok(walkable(lv.minu.x, lv.minu.z, 1), 'standing somewhere Minu can walk');
});

test('a full push runs, a light push walks', () => {
  const lv = new Level1();
  lv.place(1, -3, 0);
  lv.setSteer(1, 0);
  run(lv, 1);
  const fast = lv.minu.speed;
  lv.place(1, -3, 0);
  lv.setSteer(0.5, 0);
  run(lv, 1);
  assert.ok(fast > 5, `running (${fast.toFixed(1)})`);
  assert.ok(lv.minu.speed < 2, `walking (${lv.minu.speed.toFixed(1)})`);
});

test('every marble can be reached, and running through one picks it up', async () => {
  const { MARBLES } = await import('../src/level1/logic.js');
  for (const shuffle of [0, 3]) {
    const lv = new Level1({ shuffle });
    assert.equal(lv.marbles.length, MARBLES.length);
    for (const b of lv.marbles) {
      if (b.y < 1) assert.ok(walkable(b.x, b.z, b.floor), `marble ${b.i} sits where Minu can walk`);
    }
  }
  const lv = new Level1();
  const b = lv.marbles.find((q) => q.y < 1 && q.floor === 0);
  lv.place(b.x, b.z, b.floor);
  lv.update(1 / 60);
  assert.equal(lv.found, 1);
  assert.ok(b.got);
  // a marble over a bed needs a bounce
  const hi = lv.marbles.find((q) => q.y > 1 && q.floor === 1);
  lv.place(hi.x, hi.z, hi.floor);
  lv.update(1 / 60);
  assert.equal(hi.got, false, 'standing next to the bed is not enough');
  run(lv, 2, 1 / 60);
  assert.equal(hi.got, true, 'bouncing on the bed reaches it');
});

test('Jinu gets crosser with each knock, and SUPER MAD on the 10th', () => {
  const lv = new Level1();
  for (let i = 1; i <= 9; i++) use(lv, 'door');
  assert.equal(lv.knocks, 9);
  assert.equal(lv.jinuSay, KNOCK_LINES[9]);
  assert.equal(lv.madT, 0);
  lv.events.length = 0;
  use(lv, 'door');
  assert.equal(lv.jinuSay, MAD_LINE);
  assert.ok(lv.madT > 0);
  assert.ok(lv.events.some((e) => e.type === 'jinumad'));
  assert.equal(lv.knocks, 0);              // and it starts over
});

test('silly stuff: the doorbell and the TV annoy Jinu, and the 10th time he is SUPER MAD', () => {
  const lv = new Level1();
  lv.place(SPOTS.doorbell.x + 0.3, SPOTS.doorbell.z, 0);
  assert.equal(lv.actionWord(), 'Ring doorbell');
  lv.useSpot('doorbell');
  assert.equal(lv.jinuSay, MISCHIEF.doorbell[1]);
  for (let i = 2; i <= 10; i++) lv.useSpot('doorbell');
  assert.equal(lv.jinuSay, MISCHIEF.doorbell.mad);
  assert.ok(lv.madT > 0);
  lv.place(SPOTS.tv.x + 0.3, SPOTS.tv.z, -1);
  assert.equal(lv.actionWord(), 'Flip TV');
  lv.useSpot('tv');
  assert.equal(lv.tvOn, true);
  assert.equal(lv.actionWord(), 'TV off');
});

test('more silly stuff: the washer dances and the empty microwave beeps', () => {
  const lv = new Level1();
  lv.place(SPOTS.washer.x, SPOTS.washer.z - 0.4, -1);
  assert.equal(lv.actionWord(), 'Start washer');
  lv.useSpot('washer');
  assert.ok(lv.washerT > 0);
  assert.equal(lv.jinuSay, MISCHIEF.washer[1]);
  assert.equal(lv.actionWord(), 'Rumbling!');
  lv.place(SPOTS.toaster.x, SPOTS.toaster.z + 0.4, 0);
  assert.equal(lv.actionWord(), 'Beep beep');
  lv.useSpot('toaster');
  lv.useSpot('toaster');
  assert.equal(lv.jinuSay, MISCHIEF.toaster[2]);
});

test("Mom is in Mom and Appa's room and tells Minu to help his brother", () => {
  const lv = new Level1();
  lv.place(SPOTS.mom.x + 0.9, SPOTS.mom.z, 1);
  assert.equal(lv.actionWord(), 'Talk to Mom');
  lv.useSpot('mom');
  assert.match(lv.msg, /help him/);
  lv.useSpot('mom');
  assert.match(lv.msg, /Help your brother/);
  assert.ok(lv.msg.length > 40);                 // plus what Jinu needs next
});

test('sneakers in the microwave come out melted and smelly, and Jinu still takes them', () => {
  const lv = new Level1();
  use(lv, 'sneakers');
  lv.place(SPOTS.toaster.x, SPOTS.toaster.z + 0.4, 0);
  assert.equal(lv.actionWord(), 'Microwave it?!');
  lv.useSpot('toaster');
  assert.equal(holding(lv), null);
  for (let i = 0; i < 40; i++) lv.update(0.1);
  const burnt = lv.floor.find((f) => f.id === 'burnt');
  assert.ok(burnt);
  // the smell brings Mom for a telling-off; the morning holds still until she's done
  assert.equal(lv.scolding, 'microwave');
  lv.scoldDone();
  lv.use({ kind: 'item', uid: burnt.uid });
  assert.equal(holding(lv), 'burnt');
  lv.active.push(DEMANDS.findIndex((d) => d[0] === 'sneakers'));
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  lv.useSpot('door');
  assert.equal(holding(lv), null);
  assert.match(lv.jinuSay, /BLACK/);
});

test('odds and ends lie around the house, and Minu can pick any of them up', () => {
  const lv = new Level1();
  for (const [id] of JUNK) {
    use(lv, id);
    assert.equal(holding(lv), id);
    lv.drop();
  }
});

test('a thrown thing flies, lands on the floor and can be picked up again', () => {
  const lv = new Level1();
  use(lv, 'book');
  const from = { x: lv.minu.x, z: lv.minu.z };
  lv.minu.face = Math.PI;   // toward the back of the living room
  assert.ok(lv.throwIt());
  assert.equal(holding(lv), null);
  const book = lv.floor.find((f) => f.id === 'book');
  assert.ok(book.fly);
  run(lv, 3);
  assert.ok(!book.fly, 'it lands');
  assert.ok(book.y >= 0 && book.y < 1);
  assert.ok(Math.hypot(book.x - from.x, book.z - from.z) > 1, 'it went somewhere');
  assert.ok(walkable(book.x, book.z, 0) || book.y > 0, 'not stuck in a wall');
});

test('a ball thrown at a wall bounces back into the room', () => {
  const lv = new Level1();
  use(lv, 'ball');
  lv.place(1.2, -1.4, 0);
  lv.minu.face = -Math.PI / 2;   // straight at the outside wall (x = 0)
  lv.throwIt();
  run(lv, 4);
  const b = lv.floor.find((f) => f.id === 'ball');
  assert.ok(!b.fly);
  assert.ok(b.x > 0.1 && b.x < 8.5, `inside the living room, x=${b.x}`);
});

test('the milk is too precious to throw', () => {
  const lv = new Level1();
  lv.place(SPOTS.fridge.x + 0.6, SPOTS.fridge.z, 0);
  lv.useSpot('fridge');
  assert.equal(holding(lv), 'milk');
  assert.equal(lv.throwIt(), false);
  assert.equal(holding(lv), 'milk');
});

test('the microwave: food goes mushy, everything else comes out ruined; and the washer', () => {
  const lv = new Level1();
  use(lv, 'banana');
  lv.place(SPOTS.toaster.x, SPOTS.toaster.z + 0.4, 0);
  assert.equal(lv.actionWord(), 'Heat it');
  lv.useSpot('toaster');
  assert.equal(holding(lv), null);
  run(lv, 3.2);
  const b = lv.floor.find((f) => f.id === 'mushbanana');
  assert.ok(b && b.steam && !b.smoke);
  assert.equal(lv.msg, MICROWAVE.banana.line);
  // the duck melts: smoke, a stink, and Mom says never again
  const duck = lv.floor.find((f) => f.id === 'duck');
  lv.floor.splice(lv.floor.indexOf(duck), 1);
  lv.minu.holding = 'duck';
  lv.place(SPOTS.toaster.x + 0.6, SPOTS.toaster.z + 0.7, 0);
  assert.equal(lv.actionWord(), 'Microwave it?!');
  lv.useSpot('toaster');
  run(lv, 3.2);
  const melted = lv.floor.find((f) => f.id === 'meltduck');
  assert.ok(melted && melted.smoke);
  assert.match(lv.jinuSay, /SMELL|stinks|PEE-YEW/);
  // Mom smells it and comes for a telling-off
  assert.equal(lv.scolding, 'microwave');
  assert.deepEqual(lv.events.filter((e) => e.type === 'momscold').map((e) => e.reason), ['microwave']);
  lv.scoldDone();
  // ruined stays ruined: it goes back in and comes out the same
  assert.equal(ITEMS[melted.id], 'Melted duck');
  lv.addItem('duck', 14.4, 0, 4.2, -1);

  use(lv, 'duck');
  lv.place(SPOTS.washer.x, SPOTS.washer.z - 0.6, -1);
  assert.equal(lv.actionWord(), 'Wash it');
  lv.useSpot('washer');
  assert.ok(lv.washerT > 0);
  run(lv, 4.5);
  assert.ok(lv.floor.some((f) => f.id === 'duck' && f.floor === -1));
  assert.match(lv.msg, /swim/);
});

test('the fridge and freezer chill what Minu holds, and the morning jobs still work', () => {
  const lv = new Level1();
  use(lv, 'apple');
  lv.place(SPOTS.freezer.x - 0.6, SPOTS.freezer.z, 0);
  assert.equal(lv.actionWord(), 'Freeze it');
  lv.useSpot('freezer');
  assert.equal(holding(lv), 'apple');
  assert.match(lv.msg, /frosty/);
  lv.drop();
  // a frozen waffle still goes in the toaster the usual way
  lv.useSpot('freezer');
  assert.equal(holding(lv), 'frozen');
  lv.place(SPOTS.toaster.x, SPOTS.toaster.z + 0.4, 0);
  assert.equal(lv.actionWord(), 'Heat it');
  lv.useSpot('toaster');
  run(lv, 3);
  assert.ok(lv.floor.some((f) => f.id === 'hotwaffle'));
});

test('light switches turn the lamps off and on, and Jinu notices', () => {
  const lv = new Level1();
  for (const name of Object.keys(SWITCHES)) {
    use(lv, name);
    assert.equal(lv.lights[SWITCHES[name]], false);
    assert.equal(lv.actionWord(), 'Lights on');
    lv.useSpot(name);
    assert.equal(lv.lights[SWITCHES[name]], true);
  }
  lv.useSpot('lightBasement');
  lv.useSpot('lightBasement');
  lv.useSpot('lightBasement');
  assert.equal(lv.pranks.lights, 5);   // only turning lights OFF annoys Jinu
});

test('the kitchen tap runs, things get washed in the sink, and the cupboard has surprises', () => {
  const lv = new Level1();
  use(lv, 'sink');
  assert.equal(lv.tapOn, true);
  assert.match(lv.jinuSay, /water/);
  use(lv, 'cupboard');
  assert.equal(lv.msg, CUPBOARD_FINDS[0]);
  assert.ok(lv.cupboardT > 0);
  use(lv, 'duck');
  lv.place(SPOTS.sink.x, SPOTS.sink.z - 0.5, 0);
  assert.equal(lv.actionWord(), 'Wash it');
  lv.useSpot('sink');
  assert.equal(holding(lv), 'duck');
  assert.match(lv.msg, /floats/);
});

test('a hot waffle in the toaster can be grabbed: things to pick up beat the cupboards around them', () => {
  const lv = new Level1();
  lv.addItem('hotwaffle', 12.2, 0.95, 1.65, 0);
  for (const [x, z] of [[12.2, 2.4], [12.6, 2.5], [11.9, 2.5], [12.8, 2.4]]) {
    lv.place(x, z, 0);
    lv.minu.face = Math.PI;   // facing the counter
    assert.equal(lv.actionWord(), 'Grab hot waffle', `standing at ${x}, ${z}`);
  }
  lv.place(16.15, 2.6, 0);
  lv.minu.face = Math.PI;
  assert.equal(lv.actionWord(), 'Open cupboard');
});

test('Minu sits on the couch, the sofa and a kitchen chair, and gets up again', () => {
  const lv = new Level1();
  for (const seat of ['couch', 'sofa', 'chair']) {
    use(lv, seat);
    assert.equal(lv.minu.sit?.kind, seat);
    assert.equal(lv.minu.y, SEATS[seat].y);
    const at = { x: lv.minu.x, z: lv.minu.z };
    run(lv, 0.5);
    assert.equal(lv.minu.x, at.x, 'stays sitting');
    lv.setSteer(0, 1);
    run(lv, 0.1);
    lv.setSteer(0, 0);
    assert.equal(lv.minu.sit, null);
    assert.ok(walkable(lv.minu.x, lv.minu.z, lv.minu.floor), 'stands somewhere free');
  }
});

test('a nap on Mom and Appa\'s bed costs 10 seconds of the bus clock', () => {
  const lv = new Level1();
  use(lv, 'bigBed');
  const clock = lv.clock;
  run(lv, 3.5);
  assert.equal(lv.minu.sit, null);
  assert.ok(clock - lv.clock > 12, 'ten seconds lost, plus the nap itself');
});

test('the big bathroom: flushing makes Jinu\'s shower cold, and things can go in the toilet', () => {
  const lv = new Level1();
  use(lv, 'toilet');
  assert.match(lv.jinuSay, /COLD/);
  use(lv, 'shower');
  assert.equal(lv.showerOn, true);
  use(lv, 'toothbrush');
  assert.equal(holding(lv), 'toothbrush');
  lv.place(SPOTS.toilet.x + 0.8, SPOTS.toilet.z, 1);
  assert.equal(lv.actionWord(), 'In the toilet?!');
  lv.useSpot('toilet');
  assert.match(lv.msg, /Never tell him/);
});

test('Jinu has something to say about every silly thing handed through the door', () => {
  const lv = new Level1();
  for (const id of Object.keys(JINU_GIFTS)) {
    lv.minu.holding = id;
    lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
    lv.useSpot('door');
    assert.equal(lv.jinuSay, JINU_GIFTS[id]);
    assert.equal(holding(lv), null, 'Jinu takes it');
    assert.equal(lv.jinuHas.id, id);
    assert.equal(lv.actionWord(), 'Ask for it back');
    lv.useSpot('door');
    assert.equal(holding(lv), id, 'and gives it back when asked');
  }
});

test("Jinu doesn't know what odd things are: he guesses, then gets it", () => {
  const lv = new Level1();
  for (const [id, lines] of Object.entries(JINU_PUZZLED)) {
    lv.minu.holding = id;
    lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
    for (const line of [...lines, lines[0]]) {
      lv.useSpot('door');
      assert.equal(lv.jinuSay, line);
      assert.equal(lv.jinuHas.id, id);
      lv.useSpot('door');                            // ask for it back
    }
    assert.equal(holding(lv), id);
  }
  // the plain everyday things he knows right away
  for (const id of ['ball', 'banana', 'apple', 'book']) assert.ok(JINU_GIFTS[id] && !JINU_PUZZLED[id]);
});

test('anything from the freezer puzzles Jinu, but he still takes what he asked for', () => {
  const lv = new Level1();
  lv.minu.holding = 'ball';
  lv.place(SPOTS.freezer.x, SPOTS.freezer.z, 0);
  lv.putIn('freezer', 'ball');
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  lv.useSpot('door');
  assert.equal(lv.jinuSay, JINU_FROSTY[0]);
  lv.useSpot('door');                                // ask for it back
  lv.useSpot('door');
  assert.equal(lv.jinuSay, JINU_FROSTY[1]);
  lv.useSpot('door');
  lv.t += 60;                                        // it has thawed out
  lv.useSpot('door');
  assert.equal(lv.jinuSay, JINU_GIFTS.ball);
  lv.useSpot('door');
  const want = lv.active[0], wid = DEMANDS[want][0];
  lv.minu.holding = wid;
  lv.putIn('freezer', wid);
  lv.useSpot('door');
  assert.equal(lv.jinuSay, JINU_FROSTY_THANKS);
  assert.ok(lv.delivered.includes(want));
});

test('Jinu keeps a thing he did not need for a while, then pushes it back out the door', () => {
  const lv = new Level1();
  lv.minu.holding = 'duck';
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  lv.useSpot('door');
  assert.equal(holding(lv), null);
  const n = lv.floor.length;
  for (let i = 0; i < 100; i++) lv.update(0.1);
  assert.equal(lv.jinuHas, null);
  assert.equal(lv.floor.length, n + 1);
  const f = lv.floor.at(-1);
  assert.equal(f.id, 'duck');
  assert.equal(f.floor, 1);
  // handing a second thing makes him push the first one out
  lv.minu.holding = 'ball';
  lv.useSpot('door');
  lv.minu.holding = 'apple';
  lv.useSpot('door');
  assert.equal(lv.jinuHas.id, 'apple');
  assert.ok(lv.floor.some((g) => g.id === 'ball'));
});

test('things can be tucked into the big bed and put on seats', () => {
  const lv = new Level1();
  use(lv, 'pillow');
  lv.place(SPOTS.bigBed.x, SPOTS.bigBed.z + 0.6, 1);
  assert.equal(lv.actionWord(), 'Tuck it in');
  lv.useSpot('bigBed');
  assert.equal(holding(lv), null);
  assert.match(lv.msg, /Sweet dreams, pillow/);
  // and with empty hands, A picks the pillow back up rather than napping
  assert.equal(lv.actionWord(), 'Grab pillow');
});

test("Mom's telling-off: Jinu SUPER MAD or a stink brings her, and the morning holds still meanwhile", () => {
  const lv = new Level1();
  lv.place(SPOTS.door.x + 0.5, SPOTS.door.z, 1);
  for (let i = 0; i < 10; i++) lv.useSpot('door');
  assert.ok(lv.madT > 0);
  assert.equal(lv.scolding, 'jinumad');
  const e = lv.events.find((x) => x.type === 'momscold');
  assert.equal(e.lines, MOM_SCOLD.jinumad);
  assert.equal(e.lines.length, 4);
  // while she's at it, the bus clock stops and Minu can't do anything
  const clock = lv.clock;
  run(lv, 3);
  assert.equal(lv.clock, clock);
  assert.ok(lv.busy());
  // only one at a time
  assert.equal(lv.scold('microwave'), false);
  lv.scoldDone();
  assert.equal(lv.scolding, null);
  assert.ok(!lv.busy());
  run(lv, 1);
  assert.ok(lv.clock < clock);
  // the 10th of any silly thing also makes Jinu SUPER MAD, so Mom comes again
  for (let i = 0; i < 10; i++) lv.mischief('tap');
  assert.equal(lv.scolding, 'jinumad');
  assert.equal(lv.scolds, 2);
  // a rude word to Mom (the talk box asks for it)
  lv.scoldDone();
  assert.equal(lv.scold('rude'), true);
  assert.equal(lv.scold('nonsense'), false);
});
