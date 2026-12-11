// Level 7's side goals: one kid at a time puts a hand up ("Me next!"), and a drawing to that kid adds
// a few seconds before the bell; Bob runs off to fetch a drawing the wind blew onto the floor (twice
// a show and tell); and the end card gives 1-3 stars. Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const WISH_BONUS = 6;     // seconds added when the kid with a hand up gets a drawing
export const WISH_TIME = 12;     // seconds before another kid puts a hand up instead
export const FETCHES = 2;        // drawings Bob fetches back in one show and tell
export const BOB_SPEED = 4.2;    // metres a second, when Bob runs for a drawing

/** Which kid puts a hand up next: one still waiting for a drawing, not the one before. -1 if none. */
export function nextWish(got, before = -1, rnd = Math.random) {
  const waiting = got.map((g, i) => (g ? -1 : i)).filter((i) => i >= 0);
  const pool = waiting.length > 1 ? waiting.filter((i) => i !== before) : waiting;
  return pool.length ? pool[Math.floor(rnd() * pool.length)] : -1;
}

/** Stars at the end: one for every kid having a drawing, one for 3 wishes, one for 2 spare drawings. */
export const stars = ({ wishes, spare }) => 1 + (wishes >= 3 ? 1 : 0) + (spare >= 2 ? 1 : 0);
