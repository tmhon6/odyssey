// Level 9: how the ball bounces off a tilted book. The book turns around the up axis, and the ball
// bounces off its face like light off a mirror, so a turned book sends the ball off at an angle.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const MAX_TILT = 0.6;          // radians, about 35 degrees either way

/**
 * Bounce velocity {x, z} off a paddle turned by `tilt` (radians, like rotation.y in three.js).
 * side +1 is Minu's paddle (at +z, its face looks toward -z); -1 is the big kid's (at -z).
 * Returns the new {x, z}: always heading away from the paddle, never sliding along it, and a
 * little faster (speedUp).
 */
export function bounceOff(v, tilt, side, speedUp = 1.04) {
  // the face's normal: (0, 0, -side) turned by tilt around the up axis
  const nx = -side * Math.sin(tilt), nz = -side * Math.cos(tilt);
  const dot = v.x * nx + v.z * nz;
  let x = v.x - 2 * dot * nx, z = v.z - 2 * dot * nz;
  const speed = Math.hypot(v.x, v.z) * speedUp;
  // never let it skim sideways: it must cross the court at a fair pace
  const minZ = speed * 0.55;
  if (z * -side < minZ) return { x: Math.sign(x) * Math.sqrt(speed * speed - minZ * minZ), z: -side * minZ };
  const k = speed / Math.hypot(x, z);
  return { x: x * k, z: z * k };
}
