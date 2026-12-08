// Level 7: the fan's wind and the flight of a thrown drawing, kept apart from the 3D page so tests can
// check that the level is fair: a throw in a calm moment reaches any kid in the circle from the rug,
// and a throw in a gust gets blown away.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const KIDS = 8;          // kids in the circle
export const R = 4.6;           // radius of the circle they sit in
export const RUG = 1.7;         // Jinu has to stay on the show-and-tell rug in the middle
export const DRAWINGS = 12;     // drawings in Jinu's stack: one for each kid and 4 spares
export const TIME = 75;         // seconds of show and tell before the bell
export const SPEED = 7;         // how fast a drawing flies
export const LIFE = 1.6;        // how long a drawing flies before it floats down
export const CATCH = 0.75;      // how close a drawing must come for a kid to catch it
export const PERIOD = 3.4;      // one calm moment and one gust

const smooth = (x) => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };

/** How much of each wind cycle is calm: lots at first, less as more kids have a drawing. */
export const calmPart = (given) => 0.45 - Math.min(given, 7) * 0.03;

/**
 * The fan's wind at time t: { x, z } (where it pushes, per second), its strength, and whether it is
 * calm now. The fan swings left and right; it blows in calm moments and gusts, and the gusts get
 * stronger as more drawings are handed out.
 */
export function windAt(t, given) {
  const ang = Math.sin(t * 0.5) * 0.7;
  const calm = calmPart(given);
  const ph = ((t / PERIOD) % 1 + 1) % 1;
  // calm, then 0.4 s to build up, the gust, and 0.4 s to die down at the end of the cycle
  const ramp = 0.4 / PERIOD;
  const g = ph < calm ? 0 : Math.min(smooth((ph - calm) / ramp), smooth((1 - ph) / ramp));
  const gust = 4.5 + Math.min(given, 7) * 0.35;
  const power = 0.4 + (gust - 0.4) * g;
  return { x: Math.cos(ang) * power, z: -Math.sin(ang) * power, power, ang, calm: g < 0.15, gust: g };
}

/** Seconds until the next calm moment starts (0 while it is calm). */
export function untilCalm(t, given) {
  if (windAt(t, given).calm) return 0;
  const ph = ((t / PERIOD) % 1 + 1) % 1;
  return (1 - ph) * PERIOD;
}

/** Seconds of calm left before the next gust builds (0 if it is not calm now). */
export function untilGust(t, given) {
  if (!windAt(t, given).calm) return 0;
  const ph = ((t / PERIOD) % 1 + 1) % 1;
  return Math.max(0, calmPart(given) - ph) * PERIOD;
}

/** Move a flying drawing { x, z, vx, vz } on by dt seconds in the wind at time t. */
export function step(f, t, dt, given) {
  const w = windAt(t, given);
  f.x += (f.vx + w.x) * dt;
  f.z += (f.vz + w.z) * dt;
}

/** A new drawing thrown from (x, z) toward a point (tx, tz). */
export function launch(x, z, tx, tz) {
  const dx = tx - x, dz = tz - z, d = Math.hypot(dx, dz) || 1;
  return { x, z, vx: (dx / d) * SPEED, vz: (dz / d) * SPEED, life: LIFE };
}

/** The kid seats around the circle. */
export const seats = () => Array.from({ length: KIDS }, (_, i) => {
  const a = (i / KIDS) * Math.PI * 2 + 0.2;
  return { x: Math.cos(a) * R, z: Math.sin(a) * R };
});

/** Simulate one throw from (x, z) at kid seat s, thrown at time t0: does that kid catch it? */
export function reaches(x, z, s, t0, given, dt = 1 / 60) {
  const f = launch(x, z, s.x, s.z);
  for (let t = t0; f.life > 0; t += dt) {
    f.life -= dt;
    step(f, t, dt, given);
    if (Math.hypot(f.x - s.x, f.z - s.z) < CATCH) return true;
  }
  return false;
}

/** The try is over: no drawings left in the stack or in the air, and some kids still have none. */
export const outOfDrawings = (left, inAir, given) => left <= 0 && inAir === 0 && given < KIDS;
