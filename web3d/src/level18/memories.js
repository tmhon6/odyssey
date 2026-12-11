// Level 18's side goal: while Minu drifts off, the things of the day float past in the moonlight.
// Tap one to catch it as a memory: it pops into sparkles and Minu thinks of that moment. The end card
// says how many he caught. Kept apart from the page for the tests.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

// one line for each kind of floating thing, in the same order as the page's KINDS
export const MEMORY_LINES = [
  'hot waffles! hot ones!',
  'the bus, and we made it',
  'the visor flashing red',
  'cerberus going wag wag',
  'twenty seconds of brushing',
  'a big glass of milk',
  'yellow sneakers, fast ones',
  'dino socks on the floor',
  'a treat for a good dog',
  'my lunchbox, all packed',
  'homework, done!',
];
export const TAP_R = 70;          // how close a tap must be to a floating thing (CSS pixels)

/** The floating thing nearest to a tap (by screen position), or null. things: [{ x, y, on }]. */
export function nearestTap(things, tx, ty, r = TAP_R) {
  let best = null, bd = r;
  things.forEach((s, i) => {
    if (!s.on) return;
    const d = Math.hypot(s.x - tx, s.y - ty);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}

/** What the end card says about the memories caught. */
export function memoryLine(caught, total) {
  if (!caught) return 'Tip: next time, tap the things floating by to catch them as memories.';
  if (caught >= total) return `Minu caught all ${total} memories of the day. What a day!`;
  return `Minu caught ${caught} of ${total} memories of the day.`;
}
