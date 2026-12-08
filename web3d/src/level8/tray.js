// Level 8's wobbly-tray rules: Jinu carries a stack of lunch on his tray, and the stack leans like a
// real one. Speeding up, stopping and turning push it, big kids' stomps shake it, and the taller the
// stack gets the easier it tips. When the lean goes past the edge, the top thing falls off.
// The lean is a 2D vector in Jinu's own frame: x is sideways, z is forward. 1.0 = the tipping point.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const FOODS = {
  sandwich: { name: 'sandwich', emoji: '🥪', h: 0.13 },
  milk: { name: 'milk', emoji: '🥛', h: 0.2 },
  apple: { name: 'apple', emoji: '🍎', h: 0.15 },
  pizza: { name: 'pizza slice', emoji: '🍕', h: 0.06 },
  carrots: { name: 'carrot sticks', emoji: '🥕', h: 0.16 },
  pudding: { name: 'pudding cup', emoji: '🍮', h: 0.11 },
  orange: { name: 'orange', emoji: '🍊', h: 0.14 },
  cookie: { name: 'cookie', emoji: '🍪', h: 0.04 },
};
export const START = ['sandwich', 'milk'];
export const NEED = 5;

/** A fresh lean: still and upright. */
export const still = () => ({ x: 0, z: 0, vx: 0, vz: 0 });

/** How stiff a stack of n things is: a short stack springs back fast, a tall one is floppy. */
export const stiffness = (n) => 30 / (1 + 0.22 * Math.max(0, n - 1));

/**
 * One step of the lean. ax, az: Jinu's acceleration in his own frame (m/s², forward is +z).
 * steady: Jinu is holding the tray with both hands and slow steps, which calms it down a lot.
 */
export function stepLean(s, ax, az, dt, n, steady = false) {
  const k = stiffness(n);
  const c = steady ? 11 : 3.2;
  const push = (0.04 + 0.022 * n) * k;      // a tall stack leans further for the same push
  // speeding up pushes the top back; slowing down throws it forward (like a real stack)
  const fx = -k * s.x - c * s.vx - ax * push;
  const fz = -k * s.z - c * s.vz - az * push;
  s.vx += fx * dt; s.vz += fz * dt;
  s.x += s.vx * dt; s.z += s.vz * dt;
  return s;
}

/** A shake (a stomp or a bump) from direction (dx, dz) in Jinu's frame, with this strength. */
export function shake(s, dx, dz, strength) {
  const d = Math.hypot(dx, dz) || 1;
  s.vx += (dx / d) * strength; s.vz += (dz / d) * strength;
  return s;
}

export const lean = (s) => Math.hypot(s.x, s.z);

/** If the stack is past the edge, the top thing falls: returns the direction it falls, and calms the rest. */
export function tip(s) {
  const l = lean(s);
  if (l < 1) return null;
  const dir = { x: s.x / l, z: s.z / l };
  s.x *= 0.35; s.z *= 0.35; s.vx *= -0.2; s.vz *= -0.2;
  return dir;
}

/** How a stomp fades with distance (metres) from Jinu. */
export const stompAt = (d) => (d > 7 ? 0 : 3.6 / (1 + d * d * 0.18));

/** Stars for the lunch Jinu brings to his seat. */
export const stars = (count) => (count >= 7 ? 3 : count >= 6 ? 2 : 1);
