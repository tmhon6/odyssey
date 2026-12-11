// Level 9's side goals: a glowing idea bulb floats over the court now and then; send the ball through
// it and the big kid's book shrinks to a thin pamphlet until the point is over. Long rallies earn a
// cheer, and the end card gives 1-3 stars. Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const BULB_R = 0.75;       // how close the ball must pass to the bulb
export const SHRINK = 0.5;        // the big kid's book width while the idea works
export const RALLY = 8;           // hits in one rally for a cheer (and for a star)

/** Where the next idea bulb shows up: somewhere in the middle of the court, not right by a book. */
export function bulbSpot(W, L, rnd = Math.random) {
  return { x: (rnd() - 0.5) * (W - 2), z: (rnd() - 0.5) * (L * 0.4) };
}

/** Seconds until the next bulb. */
export const bulbGap = (rnd = Math.random) => 7 + rnd() * 5;

/** Does the ball at (x, z) catch the bulb? Only a ball Minu hit last (heading to the big kid) counts. */
export const catchesBulb = (bx, bz, vz, bulb) => vz < 0 && Math.hypot(bx - bulb.x, bz - bulb.z) < BULB_R;

/** Stars at the end: one for winning, one for a long rally, one for losing two points or fewer. */
export const stars = ({ best, lost }) => 1 + (best >= RALLY ? 1 : 0) + (lost <= 2 ? 1 : 0);
