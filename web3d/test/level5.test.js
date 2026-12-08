// Level 5's hand-made course: everything worth grabbing can be reached, and the way is climbable.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/level5/course.js';

const JUMP = C.rise(C.JUMP_V), BOUNCE = C.BOUNCER_TOP + C.rise(C.BOUNCE_V);
const GRAB = C.MIDDLE + C.REACH;          // how far above Jinu's feet he can grab things
const boxes = C.pillowBoxes();
// every surface Jinu can stand on near x (within 3 m), with the highest point he reaches from it
function reachNear(x) {
  let best = JUMP + GRAB;                 // from the floor
  for (const b of boxes) if (x > b.x0 - 3 && x < b.x1 + 3) best = Math.max(best, b.top + JUMP + GRAB);
  for (const bx of C.BOUNCERS) if (Math.abs(bx - x) < 2) best = Math.max(best, BOUNCE + GRAB);
  for (const [nx, ny] of C.NOTES) if (Math.abs(nx - x) < 2) best = Math.max(best, ny + C.rise(C.POP_V) + GRAB);
  return best;
}

test('level 5 has seven crayons, each a different color, all on the way and reachable', () => {
  assert.equal(C.CRAYONS.length, 7);
  assert.equal(new Set(C.CRAYONS.map((c) => c.name ?? c[2])).size, 7);
  for (const [x, y, name] of C.CRAYONS) {
    assert.ok(x > 2 && x < C.END - 2, `${name} crayon is on the course`);
    assert.ok(y <= reachNear(x), `${name} crayon at ${x}, ${y} can be reached`);
  }
});

test('level 5 crayons up high need a bounce, not just a jump from the floor', () => {
  const high = C.CRAYONS.filter(([, y]) => y > JUMP + GRAB);
  assert.ok(high.length >= 3, 'a few crayons are a real challenge');
});

test('level 5 pillows are climbable: each step up is lower than a jump', () => {
  for (const b of boxes) assert.ok(b.top - b.bot < JUMP - 0.1, `pillow at ${b.x0} is not too tall to climb`);
  for (const b of boxes.filter((p) => p.bot > 0)) {
    const under = boxes.find((p) => p.top === b.bot && p.x0 <= b.x0 && p.x1 >= b.x1);
    assert.ok(under, `stacked pillow at ${b.x0} sits on a wider pillow`);
  }
});

test('level 5 parts and things are in order along the room', () => {
  assert.deepEqual(C.PARTS.map((p) => p.x), [...C.PARTS.map((p) => p.x)].sort((a, b) => a - b));
  assert.ok(C.BLANKET.x0 > C.PARTS[1].x && C.BLANKET.x1 < C.PARTS[2].x);
  for (const [x] of [...C.JUICE, ...C.NOTES]) assert.ok(x > 0 && x < C.END);
  assert.ok(boxes.some((b) => Math.abs(b.top + 0.75 - C.YELLOWY.y) < 0.01 && C.YELLOWY.x > b.x0 && C.YELLOWY.x < b.x1), 'Yellowy waits on a pillow');
});
