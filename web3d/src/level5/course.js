// Level 5's course, laid out by hand in three parts, with no 3D in it (so the tests can read it):
//  1. Pillow hills: hop up pillows, grab crayons, learn to pop the sleepy notes by landing on them.
//  2. The floor is a blanket! A snuggly blanket covers the floor, so stay up on the pillows, ride the
//     toy wagon and bounce on the big round cushions to reach the crayons up high.
//  3. The music box: a wind-up music box at the far end plays the sleepy song, and its notes float
//     toward Jinu in waves. Yellowy waits on a tall pillow and gives a burst of wide-awake star power.
// Seven crayons are hidden along the way; Jinu colors his drawing with the ones he finds.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const END = 128;

/** Where each part starts, and what the goal line says there. */
export const PARTS = [
  { x: 0, big: 'Pillow hills', goal: 'Reach your drawing ➜ and find the crayons' },
  { x: 41, big: 'The floor is a blanket!', goal: 'Stay on the pillows! The blanket is too snuggly' },
  { x: 81, big: 'The music box', goal: 'Pop the sleepy notes! Your drawing is close ➜' },
];

/** The snuggly blanket over the floor in part 2: standing on it makes Jinu sleepy fast. */
export const BLANKET = { x0: 42.5, x1: 78 };

// Pillows you can stand on: [left x, width, height, stacked on (height of the pillow under it)].
// A stack is two entries: the bottom pillow, then one sitting on top of it.
export const PILLOWS = [
  [6, 3, 0.8], [15, 2.6, 0.7], [15.3, 2, 0.6, 0.7], [27, 3, 1.0], [36, 2.5, 0.8],
  [40, 2.6, 0.9], [44.5, 2.2, 1.0], [51.5, 3, 0.8], [52.1, 1.9, 0.8, 0.8], [63.5, 2.4, 1.2], [69, 2.4, 1.0],
  [74.5, 3.5, 0.75], [74.8, 2.8, 0.65, 0.75],
  [83, 2.6, 0.75], [83.3, 2, 0.65, 0.75], [92, 2.6, 0.9], [99, 3, 1.2], [99.5, 2, 0.7, 1.2], [111, 2.5, 0.9], [120, 3, 1.0],
];
/** Big round bouncy cushions (centre x): land on one and Jinu flies up high. */
export const BOUNCERS = [48.5, 72.5, 116];
/** A toy wagon with a pillow on it, rolling back and forth: centre x, how far each way, speed. */
export const WAGONS = [{ x: 58.5, range: 2.6, speed: 0.9, w: 2.4, top: 0.95 }];
/** Purple velvet cozy pillows on the floor: touching one makes Jinu sleepy. */
export const COZIES = [12, 31.5, 33.2, 89, 96, 106, 107.7];
/** Sleepy notes that hover in one place: [x, y]. Land on top to pop one (and bounce); bump into one and yawn. */
export const NOTES = [[21, 1.3], [24, 1.5], [66.6, 2.1], [86.5, 2.2], [114, 2.4]];
/** Juice boxes: [x, y]. */
export const JUICE = [[7.5, 1.9], [28.5, 2.1], [45.6, 2.1], [64.7, 2.3], [93.3, 2.0], [112.2, 2.0]];
/** The seven crayons: [x, y, color name, color]. Some need a bounce, a note pop or a tall stack to reach. */
export const CRAYONS = [
  [7.5, 3.0, 'red', '#e23b3b'],
  [16.3, 3.6, 'orange', '#f28a1c'],
  [48.5, 4.9, 'yellow', '#f5c518'],
  [66.6, 3.9, 'green', '#3fa34d'],
  [72.5, 4.9, 'blue', '#2f78d4'],
  [96, 2.7, 'purple', '#8a4fd0'],
  [103.6, 4.3, 'brown', '#8a5a2e'],
];
/** Yellowy's star power: where he waits (on top of a stack), and how long it lasts. */
export const YELLOWY = { x: 84.3, y: 1.4 + 0.75, secs: 7 };

// How high Jinu can get (used by the tests, and matches main.js): a jump rises JUMP_V² / (2·GRAVITY);
// a bouncy cushion or a popped note sends him higher. He grabs things within REACH of his middle.
export const GRAVITY = 22, JUMP_V = 8.6, BOUNCE_V = 12.5, POP_V = 9.5, REACH = 0.75, MIDDLE = 0.7;
export const rise = (v) => (v * v) / (2 * GRAVITY);
export const BOUNCER_TOP = 0.55;

/** The pillows as boxes: { x0, x1, bot, top }. */
export function pillowBoxes() {
  return PILLOWS.map(([x, w, h, on = 0]) => ({ x0: x, x1: x + w, bot: on, top: on + h, h, w }));
}

/** Classmates napping on the floor (x). Land hard right next to one and they wake up grumpy. */
export const NAPPERS = [19.5, 34.4, 87.6, 109];
/** How close a hard landing must be to wake a napper. */
export const WAKE_R = 2;
/** Stars at the end: one for the drawing, one for every crayon, one for waking nobody. */
export const stars = ({ crayons, woken }) => 1 + (crayons >= CRAYONS.length ? 1 : 0) + (woken === 0 ? 1 : 0);
