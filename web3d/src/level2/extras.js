// Level 2's side goals: a hot streak of quick answers earns Bob an extra hint, paper planes glide
// across the classroom now and then (tap one to catch it and get a sticker), and the end card gives
// 1-3 stars. Kept apart from the 3D page so tests can check the rules.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const STREAK = 3;        // quick right answers in a row for a hot streak
export const MAX_HINTS = 5;     // Bob can hold this many hints at most
export const QUICK = 0.5;       // "quick" = answered while at least half the fuse is left
export const PLANES = 5;        // paper planes that fly over in one class
export const STICKERS = 3;      // stickers caught for the third star

/** A fresh streak tracker. */
export const newStreak = () => ({ run: 0, best: 0 });

/**
 * Count an answered problem. right: was the first pick right? left: share of the fuse left (0..1).
 * Returns true when this answer completes a hot streak (and Bob earns a hint).
 */
export function countAnswer(s, right, left) {
  if (!right || left < QUICK) { s.run = 0; return false; }
  s.run++;
  s.best = Math.max(s.best, s.run);
  return s.run % STREAK === 0;
}

/** One more hint for Bob, up to the most he can hold. */
export const addHint = (hints) => Math.min(MAX_HINTS, hints + 1);

/** Seconds until the next paper plane, with a little randomness. */
export const planeGap = (rnd = Math.random) => 9 + rnd() * 6;

/** Stars on the end card: one for finishing, one for the gold star, one for the stickers. */
export function stars({ right, gold, stickers }) {
  return 1 + (right >= gold ? 1 : 0) + (stickers >= STICKERS ? 1 : 0);
}
