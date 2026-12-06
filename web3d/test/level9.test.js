// Level 9: the tilted book sends the ball off at an angle.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bounceOff, MAX_TILT } from '../src/level9/paddle.js';

test('a straight book sends the ball straight back', () => {
  const r = bounceOff({ x: 0, z: 6 }, 0, 1, 1);
  assert.ok(Math.abs(r.x) < 1e-9);
  assert.ok(Math.abs(r.z + 6) < 1e-9);
});

test('turning the book with the left arrow sends the ball left, right sends it right', () => {
  const left = bounceOff({ x: 0, z: 6 }, MAX_TILT / 2, 1);
  const right = bounceOff({ x: 0, z: 6 }, -MAX_TILT / 2, 1);
  assert.ok(left.x < -1 && left.z < 0);
  assert.ok(right.x > 1 && right.z < 0);
});

test('the ball always leaves the book across the court, a bit faster', () => {
  for (const tilt of [-MAX_TILT, -0.3, 0, 0.3, MAX_TILT]) {
    for (const vx of [-7, -3, 0, 3, 7]) {
      const v = { x: vx, z: 6 };
      const r = bounceOff(v, tilt, 1);
      assert.ok(r.z < 0);
      assert.ok(-r.z >= Math.hypot(vx, 6) * 1.04 * 0.55 - 1e-9);
      assert.ok(Math.abs(Math.hypot(r.x, r.z) - Math.hypot(vx, 6) * 1.04) < 1e-9);
      const b = bounceOff({ x: vx, z: -6 }, tilt, -1);
      assert.ok(b.z > 0);
    }
  }
});
