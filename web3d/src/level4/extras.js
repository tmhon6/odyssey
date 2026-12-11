// Level 4's side goals: lines of gold stars to collect along the road to school, Rhino hiding in the
// bedroom (find him and he rides along in the kart), and 1-3 stars at the end.
// Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const PER_LINE = 4;      // stars in each little line on the road
export const STAR_GOAL = 24;    // stars to collect for a star on the end card
export const GRAB = 1.7;        // how close the kart must pass (metres)

/**
 * Where the lines of gold stars sit: between the gift-box rows, each line a short trail that
 * leans to one side of the road, so you steer to get them. Returns [{ u, off }] for every star.
 */
export function starSpots(giftRows, roadW) {
  const out = [];
  const lane = roadW / 2 - 1.4;
  for (let r = 0; r < giftRows.length - 1; r++) {
    const u0 = (giftRows[r] + giftRows[r + 1]) / 2;
    const s = r % 2 ? 1 : -1;
    for (let j = 0; j < PER_LINE; j++) out.push({ u: u0 + (j - (PER_LINE - 1) / 2) * 0.004, off: s * lane * (0.2 + 0.8 * j / (PER_LINE - 1)) });
  }
  return out;
}

/** Stars at the end: one for reaching school, one for 1st place, one for the gold stars. */
export const stars = ({ place, got }) => 1 + (place === 1 ? 1 : 0) + (got >= STAR_GOAL ? 1 : 0);
