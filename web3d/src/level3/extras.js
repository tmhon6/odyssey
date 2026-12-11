// Level 3's side goals in the playground maze: seashells to collect along the paths (Proteus walks
// a beach, picking his way among shells), Yellowy's star power (run faster for a few seconds and see
// every friend on the map), and 1-3 stars at the end. Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const SHELLS = 8;         // seashells hidden along the maze paths
export const SHELL_STAR = 6;     // shells for a star
export const POWER = 6;          // seconds of Yellowy's star power
export const POWER_SPEED = 1.35; // how much faster Minu runs with it
export const STAR_BACK = 18;     // seconds before Yellowy shows up again somewhere else

/**
 * Pick `n` open tiles for things to find: spread out (not next to each other), never on Minu's start
 * tile or right beside it, and the same for the same seed.
 */
export function spreadTiles(open, start, n, rnd = Math.random) {
  const pool = open.filter(([x, z]) => Math.abs(x - start[0]) + Math.abs(z - start[1]) > 2);
  const out = [];
  for (let tries = 0; out.length < n && tries < 4000; tries++) {
    const c = pool[Math.floor(rnd() * pool.length)];
    if (out.some(([x, z]) => Math.abs(x - c[0]) + Math.abs(z - c[1]) < 3)) continue;
    out.push(c);
  }
  // a small maze may not have room for that much space between them: fill up with any free tile
  for (const c of pool) { if (out.length >= n) break; if (!out.includes(c)) out.push(c); }
  return out;
}

/** Stars at the end: one for tagging everyone, one for the shells, one for finding both seals. */
export const stars = ({ shells, seals }) => 1 + (shells >= SHELL_STAR ? 1 : 0) + (seals >= 2 ? 1 : 0);
