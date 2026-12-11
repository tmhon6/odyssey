// Level 10's rules, kept apart from the 3D so they can be tested: the walk home from school laid
// out along the street, everything in town that moves on its own (the "wandering rocks"), and the
// one hand that holds Minu and Jinu together.
// Distances: d is how far along the walk home (0 at the school gate, END at home), x is across.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const END = 152;           // home's front gate
export const HALF_W = 6.8;        // how far left and right the brothers can walk
export const LINK = 2.8;          // the longest the two arms stretch before Minu tugs Jinu along
export const HELD = 0.95;         // holding tight: Jinu right at Minu's side
export const SAFE_LINK = 1.25;    // a hand held this close can't be split by anything
export const LIVES = 3;

const wrap = (v, n) => ((v % n) + n) % n;

/** Everything that moves by itself. Each kind has a pure position for any time t, so the same
 * moment always looks the same (and tests can check the gaps). */
export const MOVERS = [
  // the dismissal rush: kids running across the street in little groups, both ways
  ...[[13, 2.9], [18, -3.4], [23, 2.6], [28, -3.8]].map(([d, v], i) => ({ kind: 'line', look: 'kid', d, v, r: 0.36, period: 22, at: [0, 0.95, 1.9, 11, 11.95], phase: i * 5 })),
  // scooters and a bike coming down the street toward school (watch them come)
  ...[[-4.6, 4.2], [-1.5, 5.4], [1.6, 3.6], [4.7, 4.8]].map(([x, v], i) => ({ kind: 'along', look: i === 1 ? 'bike' : 'scooter', x, v, d0: 34, d1: 59, r: 0.45, phase: i * 6.5 })),
  // the school band's parade marches across, two ways, with one gap in each line
  ...[[79, 1.5], [86, -1.7]].map(([d, v], i) => ({ kind: 'line', look: 'band', d, v, r: 0.38, period: 21, at: Array.from({ length: 12 }, (_, j) => j * 1.3), phase: i * 9 })),
  // soccer balls rolling across from the park
  ...[[97, 4.6], [121, -5.2]].map(([d, v], i) => ({ kind: 'line', look: 'ball', d, v, r: 0.3, period: 18, at: [0, 6, 12], phase: i * 3 })),
  // dogs on long leashes, running round their walkers
  { kind: 'leash', look: 'dog', x: -2.4, d: 104, R: 3.1, w: 1.05, r: 0.45, phase: 0 },
  { kind: 'leash', look: 'dog', x: 2.6, d: 114, R: 2.9, w: -1.25, r: 0.45, phase: 2 },
];

/** Where a mover is at time t: { x, d } (and for a leash, the walker it's tied to). */
export function moverAt(m, t, i = 0) {
  if (m.kind === 'line') {
    const span = m.period;
    const x = wrap(m.at[i] + m.phase + m.v * t, span) - span / 2;
    return { x, d: m.d };
  }
  if (m.kind === 'along') {
    const len = m.d1 - m.d0;
    return { x: m.x, d: m.d1 - wrap(m.phase + m.v * t, len) };
  }
  const a = m.phase + m.w * t;
  return { x: m.x + Math.cos(a) * m.R, d: m.d + Math.sin(a) * m.R, hx: m.x, hd: m.d };
}
export const parts = (m) => (m.kind === 'line' ? m.at.length : 1);

/** The road crossings with a crossing guard: you may only step out when the guard says WALK. */
export const CROSSINGS = [
  { name: 'MAPLE AVE', d0: 62, d1: 67.5, lanes: [63.4, 66.1] },
  { name: 'PUDDLE LN', d0: 128, d1: 133.5, lanes: [129.4, 132.1] },
];

/** Jinu's shiny rocks for his collection, put where getting them is a little bit brave. */
export const ROCKS = [
  [5, 15.5], [-2, 20.5], [4, 25.5], [-5.5, 30.5],
  [-3, 40], [3, 47], [0, 54],
  [5, 71], [-5, 75], [1, 82.5],
  [-5.5, 101], [5.5, 109], [0, 117],
  [-4, 139], [4.5, 145],
].map(([x, d]) => ({ x, d }));
export const HEART = { x: 0, d: 92.5 };

/** Distance from point p to the segment a-b, and how far along it (0 at a, 1 at b). */
export function segDist(px, pd, ax, ad, bx, bd) {
  const vx = bx - ax, vd = bd - ad, l2 = vx * vx + vd * vd;
  const s = l2 > 1e-9 ? Math.max(0, Math.min(1, ((px - ax) * vx + (pd - ad) * vd) / l2)) : 0;
  return { dist: Math.hypot(px - (ax + vx * s), pd - (ad + vd * s)), s };
}
/** Do the segments a-b and c-e cross? */
export function segsCross(a, b, c, e) {
  const o = (p, q, r) => Math.sign((q.x - p.x) * (r.d - p.d) - (q.d - p.d) * (r.x - p.x));
  return o(a, b, c) * o(a, b, e) < 0 && o(c, e, a) * o(c, e, b) < 0;
}

/** Keep Jinu on the end of Minu's arm: past `max`, Minu pulls him along (and is pulled back a little). */
export function tether(minu, jinu, max) {
  const dx = jinu.x - minu.x, dd = jinu.d - minu.d, len = Math.hypot(dx, dd);
  if (len <= max || len < 1e-6) return len;
  const over = len - max, ux = dx / len, ud = dd / len;
  jinu.x -= ux * over * 0.8; jinu.d -= ud * over * 0.8;
  minu.x += ux * over * 0.2; minu.d += ud * over * 0.2;
  return max;
}

/** What a mover does to the brothers right now: 'minu' or 'jinu' (bumped into one of them),
 * 'split' (came between their hands), or null. The hand only splits while it is stretched out. */
export function hitTest(p, r, minu, jinu, together) {
  if (Math.hypot(p.x - minu.x, p.d - minu.d) < r + 0.32) return 'minu';
  if (Math.hypot(p.x - jinu.x, p.d - jinu.d) < r + 0.26) return 'jinu';
  if (!together) return null;
  const len = Math.hypot(jinu.x - minu.x, jinu.d - minu.d);
  if (len < SAFE_LINK) return null;
  const { dist, s } = segDist(p.x, p.d, minu.x, minu.d, jinu.x, jinu.d);
  return dist < r * 0.8 && s > 0.12 && s < 0.88 ? 'split' : null;
}
/** A dog's leash: tripping over it, or swinging between the brothers' hands. */
export function leashTest(p, minu, jinu, together) {
  const walker = { x: p.hx, d: p.hd };
  for (const [who, b, rr] of [['minu', minu, 0.3], ['jinu', jinu, 0.24]]) {
    const { dist, s } = segDist(b.x, b.d, walker.x, walker.d, p.x, p.d);
    if (dist < rr && s > 0.08) return who;
  }
  if (together && Math.hypot(jinu.x - minu.x, jinu.d - minu.d) >= SAFE_LINK && segsCross(minu, jinu, walker, p)) return 'split';
  return null;
}

/** Is a spot inside a road crossing? (returns the crossing) */
export const crossingAt = (d) => CROSSINGS.find((c) => d > c.d0 && d < c.d1) || null;

/** The widest gap in a line of movers at one moment (in metres), for checking there's always a way across. */
export function widestGap(m, t) {
  const xs = m.at.map((_, i) => moverAt(m, t, i).x + m.period / 2).sort((a, b) => a - b);
  let best = 0;
  xs.forEach((x, i) => { const nx = i + 1 < xs.length ? xs[i + 1] : xs[0] + m.period; best = Math.max(best, nx - x - m.r * 2); });
  return best;
}

/** The ice-pop cart on the way: walk up to it for two ice pops, and sticky hands. */
export const ICEPOP = { x: -5.4, d: 45 };
/** Seconds the brothers' sticky hands stay stuck together (held tight, but without slowing down). */
export const STICKY = 10;
/** Stars at the end: one for getting home, one for every rock, one for at most one heart lost. */
export const stars = ({ rocks, lost }) => 1 + (rocks >= ROCKS.length ? 1 : 0) + (lost <= 1 ? 1 : 0);
