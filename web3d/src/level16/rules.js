// Level 16 rules, kept apart from the 3D so they can be tested: which car is Appa's, the late-snack
// run (Mung Mung snatches food, the toast and the milk), Appa's tall tales, and Minu's sleepy eyes.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

// -- part 1: watch for Appa's car ----------------------------------------------------------------------
export const COLORS = [
  { id: 'red', name: 'RED', hex: '#b8322c' },
  { id: 'blue', name: 'BLUE', hex: '#2f5fa8' },
  { id: 'green', name: 'GREEN', hex: '#3d7a4a' },
  { id: 'white', name: 'WHITE', hex: '#e8e6e0' },
];
export const ROOFS = [
  { id: 'sign', name: 'a glowing TAXI sign' },
  { id: 'box', name: 'a big roof box' },
  { id: 'bikes', name: 'two bikes' },
  { id: 'none', name: 'nothing' },
];
export const PAWS = 3;               // wrong cars (or missing Appa) before Mung Mung is all barked out
export const COLOR_CLUE_AT = 2;      // Appa's text about the colour comes after this many cars
export const ROOF_CLUE_AT = 4;       // ...and about the roof after this many

/** Appa's ride tonight: a random colour and roof. */
export function pickDadCar(rand) {
  return { color: COLORS[Math.floor(rand() * COLORS.length)].id, roof: ROOFS[Math.floor(rand() * ROOFS.length)].id };
}
export const isDad = (car, dad) => !!car && car.color === dad.color && car.roof === dad.roof;
/** How many of Appa's clues match this car (0, 1 or 2). */
export const matches = (car, dad) => (car.color === dad.color ? 1 : 0) + (car.roof === dad.roof ? 1 : 0);

/**
 * The next car down the street. Before both clues are out, it is never Appa. After that Appa comes
 * within a few cars (sooner each time he goes round the block); the others are look-alikes that
 * share one of his two things, so one clue alone is not enough.
 * w: { carsSeen, cluesOut, sinceClues, dadDue }
 */
export function nextCar(rand, dad, w) {
  if (w.cluesOut >= 2 && w.sinceClues >= w.dadDue) return { ...dad, dad: true };
  const other = (list, not) => { const rest = list.filter((x) => x.id !== not); return rest[Math.floor(rand() * rest.length)].id; };
  const r = rand();
  // a look-alike most of the time; now and then a car that is nothing like Appa's
  if (r < 0.45) return { color: dad.color, roof: other(ROOFS, dad.roof), dad: false };
  if (r < 0.85) return { color: other(COLORS, dad.color), roof: dad.roof, dad: false };
  return { color: other(COLORS, dad.color), roof: other(ROOFS, dad.roof), dad: false };
}
/** Cars go faster as the night goes on (metres a second). */
export const carSpeed = (carsSeen) => Math.min(11, 5.5 + carsSeen * 0.45);

// -- part 3: the late snack ------------------------------------------------------------------------
// Each snack has three things to bring to the table; one of them needs a little skill on the way.
export const SNACKS = {
  cookies: { label: 'Milk and cookies 🍪', steps: ['glass', 'cookies', 'milk'] },
  toast: { label: 'Toast with jam 🍞', steps: ['plate', 'bread', 'jam'] },
};
export const FOOD = new Set(['cookies', 'milk', 'bread', 'toast', 'jam', 'treat']);   // what Mung Mung wants
export const SNACK_TIME = 80;        // seconds before Appa's tummy gives up and he dozes off
export const SNATCH_NEAR = 0.85;     // how close Mung Mung has to be...
export const SNATCH_TIME = 0.9;      // ...and for how long, to snatch what Minu is carrying
export const SIT_TIME = 3.5;         // "Sit!" keeps him sitting this long
export const SIT_COOL = 2.5;         // ...and then he needs this long before he'll listen again
export const TREAT_TIME = 14;        // a treat in his bowl keeps him busy this long

/** One step of Mung Mung's nose: returns how long he has been close, and whether he snatches. */
export function sniff(close, dist, dt, carrying) {
  if (!carrying || !FOOD.has(carrying) || dist > SNATCH_NEAR) return { close: Math.max(0, close - dt * 2), snatch: false };
  const c = close + dt;
  return c >= SNATCH_TIME ? { close: 0, snatch: true } : { close: c, snatch: false };
}

/** The toast browns from 0 to 1 and past it. Pop it in the golden part. */
export const TOAST_RATE = 0.28;      // browning per second
export function toastResult(brown) {
  if (brown < 0.55) return 'pale';
  if (brown <= 0.85) return 'golden';
  if (brown <= 1) return 'dark';
  return 'burnt';
}
/** Milk fills while A is held. Stop at the line: between GOOD_MIN and 1 is good, over 1 spills. */
export const POUR_RATE = 0.42, GOOD_MIN = 0.72;
export function pourResult(level) {
  if (level > 1) return 'spill';
  return level >= GOOD_MIN ? 'good' : 'low';
}

// -- part 4: Appa's tall tales ------------------------------------------------------------------------
// Appa is a great teaser. Some of his trip stories are true, some are fibs, and when he fibs he tugs
// his ear (and Mung Mung tilts his head). The silly ones are easy; the sneaky ones need the tell.
export const TALES = [
  { text: 'On the plane, the pilot let me see the cockpit. So many buttons!', fib: false },
  { text: 'I ate noodles so long, one noodle went all the way round my plate twice.', fib: false },
  { text: 'There was a dog at the airport wearing a little vest. He was working!', fib: false },
  { text: 'My hotel had a pool on the roof. I could see the whole city from it.', fib: false },
  { text: 'I saw snow on top of the mountains from the plane window.', fib: false },
  { text: 'A man on the train had a parrot that said "Good morning" to everyone.', fib: false },
  { text: 'The plane flew so high, I touched the moon. It was squishy.', fib: true, silly: true },
  { text: 'A whale gave me a ride from the airport. He was very polite.', fib: true, silly: true },
  { text: 'I ate one hundred pancakes for breakfast. Then one more.', fib: true, silly: true },
  { text: 'My boss gave me a medal for being the best at stapling.', fib: true },
  { text: 'I learned to juggle five oranges in the hotel lobby.', fib: true },
  { text: 'I met a famous singer in the elevator. She asked for MY autograph.', fib: true },
];
export const TALE_COUNT = 6;
/** Six tales, three true and three fibs (only one of them silly), in a shuffled order. */
export function pickTales(rand) {
  const shuffle = (a) => { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
  const truths = shuffle(TALES.filter((t) => !t.fib)).slice(0, 3);
  const silly = shuffle(TALES.filter((t) => t.silly)).slice(0, 1);
  const sneaky = shuffle(TALES.filter((t) => t.fib && !t.silly)).slice(0, 2);
  return shuffle([...truths, ...silly, ...sneaky]);
}
/** Did Minu call it right? believe = true for "Really?!", false for "No way!". */
export const judgeTale = (tale, believe) => believe === !tale.fib;

// -- Minu's sleepy eyes (part 4) ---------------------------------------------------------------------
export const DOZES = 3;              // nod off this many times and Appa carries Minu up to bed
/** How fast his eyes close: faster with every tale. */
export const sleepRate = (taleIndex) => 0.11 + taleIndex * 0.022;
export const BLINK = 0.38;           // one tap of A opens the eyes this much

// -- the stars at the end --------------------------------------------------------------------------
/** Up to three stars, one each: Appa found with no wrong cars, the snack with 20 s to spare, five or
 * more of Appa's tales called right. Finishing always earns at least one. */
export function stars({ wrongCars, snackLeft, talesRight }) {
  return Math.max(1, (wrongCars === 0 ? 1 : 0) + (snackLeft >= 20 ? 1 : 0) + (talesRight >= 5 ? 1 : 0));
}
