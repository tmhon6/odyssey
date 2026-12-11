// Level 13's side goals on the dark field: three other things kids lost at fun night (a firework
// that bursts close enough lights them up, and Kasper takes them to the lost-and-found), one BIG
// firework that lights a much wider patch, and 1-3 stars. Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const SEE = 2.6;          // how close a burst must be to light up a thing on the field
export const BIG_SEE = 5.2;      // ... for the big firework
export const FEW = 6;            // find the shoe within this many fireworks for a star
export const LOST = [
  { id: 'cap', name: 'a red baseball cap 🧢', owner: 'Theo' },
  { id: 'mitten', name: 'a striped mitten 🧤', owner: 'Aya' },
  { id: 'bottle', name: 'a blue water bottle 🥤', owner: 'Omar' },
];

/** Places for the lost things: on the field, apart from each other and from the shoe. */
export function lostSpots(shoe, field, rnd = Math.random) {
  const out = [];
  for (let tries = 0; out.length < LOST.length && tries < 2000; tries++) {
    const p = { x: (rnd() - 0.5) * (field * 2 - 3), z: (rnd() - 0.5) * (field * 2 - 3) };
    if (p.z > field * 0.55) continue;                                   // not by the kids at the edge
    if (Math.hypot(p.x - shoe.x, p.z - shoe.z) < 5) continue;
    if (out.some((q) => Math.hypot(p.x - q.x, p.z - q.z) < 5)) continue;
    out.push(p);
  }
  return out;
}

/** Is a thing at p lit up by a burst at b? */
export const lit = (b, p, big = false) => Math.hypot(b.x - p.x, b.z - p.z) < (big ? BIG_SEE : SEE);

/** Stars at the end: one for the shoe, one for finding it in a few fireworks, one for 2+ lost things. */
export const stars = ({ tries, found }) => 1 + (tries <= FEW ? 1 : 0) + (found >= 2 ? 1 : 0);
