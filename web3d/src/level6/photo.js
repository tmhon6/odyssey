// Level 6's rules, kept apart from the 3D so they can be tested: the memories round the kindergarten
// yard, the path of the class wagon, and how a photo is judged.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

/** The memories Jinu and Leo share, each a place in the yard. `at` is how far round the loop it is
 * (0 to 1), `side` which side of the path it stands on (+1 inside the loop, -1 outside). */
export const MEMORIES = [
  { id: 'slide', icon: '🛝', at: 0.07, side: -1, line: 'racing down the big slide' },
  { id: 'swings', icon: '🌤️', at: 0.19, side: 1, line: 'swinging up to touch the sky' },
  { id: 'sand', icon: '🏰', at: 0.31, side: -1, line: 'building the tallest sandcastle ever' },
  { id: 'ball', icon: '⚽', at: 0.43, side: 1, line: 'kicking the ball sky high' },
  { id: 'puddle', icon: '💦', at: 0.55, side: -1, line: 'jumping in the giant puddle' },
  { id: 'cookie', icon: '🍪', at: 0.67, side: 1, line: 'sharing cookies on the bench' },
  { id: 'roar', icon: '🦖', at: 0.78, side: -1, line: 'roaring like dinosaurs behind the tree' },
  { id: 'seesaw', icon: '🎢', at: 0.89, side: 1, line: 'going up and down on the seesaw' },
];
/** The two hidden ghost bears, Fuzzy's twin little brothers (bonus photos). */
export const BABAS = [
  { id: 'happy', name: 'Happy Baba', at: 0.25, side: 1, off: 8.5, y: 2.6 },
  { id: 'sad', name: 'Sad Baba', at: 0.61, side: 1, off: 9, y: 0.5 },
];
/** How long one memory's little scene takes before it plays again (seconds). */
export const PERIOD = 3.6;
/** The yard's loop: an oval round the middle. */
export const LOOP = { rx: 15, rz: 10 };
/** The wagon's speed along the loop (metres a second) and the loop's length (Ramanujan's formula). */
export const SPEED = 1.9;
export const LOOP_LEN = Math.PI * (3 * (LOOP.rx + LOOP.rz) - Math.sqrt((3 * LOOP.rx + LOOP.rz) * (LOOP.rx + 3 * LOOP.rz)));

/** A point on the loop at `u` (0 to 1, anticlockwise seen from above), and the way it heads. */
export function loopAt(u) {
  const a = u * Math.PI * 2;
  const x = Math.cos(a) * LOOP.rx, z = -Math.sin(a) * LOOP.rz;
  const dx = -Math.sin(a) * LOOP.rx, dz = -Math.cos(a) * LOOP.rz;
  const l = Math.hypot(dx, dz);
  return { x, z, dx: dx / l, dz: dz / l };
}
/** Where something beside the path stands: `off` metres to its side (+1 inside the loop), and the
 * turn (about y) that faces it back toward the path. */
export function besidePath(at, side, off = 5.2) {
  const p = loopAt(at);
  const nx = p.dz * side, nz = -p.dx * side;
  return { x: p.x + nx * off, z: p.z + nz * off, face: Math.atan2(-nx, -nz) };
}

/**
 * Judge a photo. `shot` is what the camera saw of one memory:
 *   dx, dy: where its middle is in the frame, -1 to 1 across (0 is dead centre; beyond 1 it is out)
 *   size: how tall it looks, as a part of the frame's height
 *   moment: true if it was doing its big moment (the top of the swing, the splash...)
 * Returns 0 (not in the picture), or 1 to 3 stars.
 */
export function judge({ dx, dy, size, moment }) {
  if (Math.abs(dx) > 1 || Math.abs(dy) > 1 || size < 0.1) return 0;
  let stars = 1;
  if (Math.max(Math.abs(dx), Math.abs(dy)) < 0.55 && size >= 0.25) stars++;
  if (moment) stars++;
  return stars;
}
/** What Leo says about a photo with this many stars. */
export const praise = (stars) => ['', 'Nice!', 'Great shot!', 'Perfect moment!'][stars] || '';

/** Surprise critters: each peeks out for a moment now and then. Snap one while it shows for a bonus. */
export const CRITTERS = [
  { id: 'squirrel', name: 'a squirrel', icon: '🐿️', at: 0.13, side: -1, off: 6.2, y: 0 },
  { id: 'robin', name: 'a robin', icon: '🐦', at: 0.49, side: 1, off: 6.4, y: 0.9 },
  { id: 'butterfly', name: 'a butterfly', icon: '🦋', at: 0.83, side: -1, off: 5.6, y: 1.3 },
];
export const PEEK_EVERY = 9;    // seconds between peeks
export const PEEK_FOR = 3;      // seconds each peek lasts
/** How far out critter i is peeking at time t: 0 hidden, 1 fully out (a quick pop in and out). */
export function peek(t, i) {
  const ph = ((t + i * 3.1) % PEEK_EVERY + PEEK_EVERY) % PEEK_EVERY;
  if (ph > PEEK_FOR) return 0;
  return Math.min(1, ph * 4, (PEEK_FOR - ph) * 4);
}
