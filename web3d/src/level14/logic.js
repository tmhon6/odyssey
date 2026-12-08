// Level 14 rules, kept apart from the drawing so they can be tested: the text game's scenes and its
// "baby is asleep" meter, the shooter's march and rain, and the 3D rocking with a sweet spot that moves.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

// -- part 1: the text game -------------------------------------------------------------------------
// Each choice is [label, kind, what happens]. kind: 'ok' moves on, 'loud' wakes the baby a little,
// 'oops' is just a gentle "not yet". Three loud choices and the baby wakes up.
export const SLEEP = 3;
export const TEXT = [
  {
    say: 'LO! Unto the house of healing came two brothers, Minu and Jinu, at half past seven of the clock.<br><br><i>(That means: you are at the hospital. Behind a door, the neighbour\'s new baby is asleep.)</i>',
    opts: [
      ['KNOCK SOFTLY', 'ok', 'Tap, tap. "Come in," whispers the neighbour.'],
      ['SHOUT "HELLO, BABY!"', 'loud', 'SHHH! A nurse frowns. Behind the door, the baby stirs.'],
      ['RING THE BELL TEN TIMES', 'loud', 'DING DING DING DING… The baby wriggles. Oops.'],
    ],
  },
  {
    say: 'A small, warm room. A sign on the wall says PLEASE WASH YOUR HANDS. The baby sleeps in a little cot.',
    opts: [
      ['TOUCH THE BABY\'S NOSE', 'oops', 'The neighbour smiles: "Clean hands first, please!"'],
      ['WASH YOUR HANDS', 'ok', 'Splish, splash. Clean hands, ready to say hello.'],
      ['JUMP ON THE BED', 'loud', 'BOING! Not in here! The baby frowns in her sleep.'],
    ],
  },
  {
    say: 'You brought a present. In your bag: a TOY DRUM, a SQUEAKY DUCK and a SOFT STAR BLANKET.',
    opts: [
      ['GIVE THE DRUM', 'loud', 'BOOM, BOOM! That was loud. The baby squirms.'],
      ['GIVE THE DUCK', 'loud', 'SQUEAK! The baby\'s eyes flutter.'],
      ['GIVE THE BLANKET', 'ok', 'The neighbour tucks the soft star blanket around the baby. Perfect.'],
    ],
  },
  {
    say: 'Jinu tugs your sleeve. "Nobody is looking at ME," he grumbles.',
    opts: [
      ['SAY "SHUSH, JINU!"', 'loud', 'Jinu stomps: "HMPH!" The baby whimpers.'],
      ['GIVE JINU A HUG', 'ok', 'Jinu hugs you back… but his grumpy feelings are still inside.'],
      ['IGNORE HIM', 'loud', 'Jinu stamps his foot. Stomp, stomp! The baby kicks her blanket.'],
    ],
  },
  {
    say: 'Jinu\'s grumpy feelings float up like little rain clouds…<br>The screen begins to change…',
    opts: [['CHEER UP JINU ▶', 'ok', '']],
  },
];

/** The text game after one choice: { sleep, step, woke }. */
export function choose(state, kind) {
  if (kind === 'ok') return { ...state, step: state.step + 1 };
  if (kind === 'loud') {
    const sleep = state.sleep - 1;
    return { ...state, sleep, woke: sleep <= 0 };
  }
  return { ...state };
}

/** A copy of the list in a new order, so a choice isn't always in the same place. */
export function shuffled(list, rand = Math.random) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// -- part 2: the shooter ---------------------------------------------------------------------------
export const ROWS = 3, COLS = 6, CLOUDS = ROWS * COLS;
export const UMBRELLAS = 3;      // Minu can be rained on twice; the third time he is soaked
export const MAX_HEARTS = 2;     // hearts in the air at once: aim, don't just mash
export const REACH = 5.4;        // the grumpy rows reaching this line means they got to Minu

/** Seconds between march steps: slow with a full sky, quick with the last few clouds. */
export function marchEvery(left) {
  return 0.12 + 0.5 * (left / CLOUDS);
}
/** Seconds between raindrops: more often as the clouds get fewer and crosser. */
export function rainEvery(left) {
  return 0.55 + 0.9 * (left / CLOUDS);
}
/** Do the clouds turn round at the side? The whole block turns when any cloud would go past the edge. */
export function marchTurns(xs, dir, stepX = 0.35, edge = 6.3) {
  return xs.some((x) => Math.abs(x + dir * stepX) > edge);
}

// -- part 3: rocking the baby ----------------------------------------------------------------------
export const ZONE = 0.2;          // how wide the sweet spot is on the bar (0 to 1)
export const UP = 0.55, DOWN = 0.45;
export const CALM_SECS = 16;      // time in the sweet spot to rock her to sleep

/** Where the sweet spot is: it drifts more as she gets sleepier (babies are like that). */
export function zoneAt(t, calm, jump = 0) {
  const swing = 0.1 + 0.16 * Math.min(1, calm);
  return Math.min(0.85, Math.max(0.15, 0.5 + jump + swing * Math.sin(t * 0.45) + 0.06 * Math.sin(t * 1.3 + 1)));
}

/**
 * One step of rocking. s: { rock, calm, fuss, jump }. Holding A swings harder, letting go slows down.
 * In the sweet spot she calms down; out of it she gets fussy, faster the further out; at fuss 1 she cries.
 */
export function rockStep(s, dt, held, t) {
  const rock = Math.min(1, Math.max(0, s.rock + (held ? UP : -DOWN) * dt));
  const zc = zoneAt(t, s.calm, s.jump);
  const over = Math.max(0, Math.abs(rock - zc) - ZONE / 2);
  const inZone = over === 0;
  const calm = inZone ? s.calm + dt / CALM_SECS : Math.max(0, s.calm - dt / 40);
  const fuss = inZone ? Math.max(0, s.fuss - dt * 0.3) : s.fuss + dt * (0.1 + 2.2 * over);
  return { ...s, rock, calm, fuss, zc, inZone, cried: fuss >= 1, asleep: calm >= 1 };
}

// Jinu wants attention three times while Minu rocks: a quick high-five (B) keeps him happy.
export const JINU_AT = [0.22, 0.5, 0.78];
export const JINU_WINDOW = 2.4;   // seconds to give the high-five
export const JINU_MISS_FUSS = 0.4;
