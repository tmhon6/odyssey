// Level 15 rules (no 3D here, so they can be tested): which microgame comes next, how fast the
// games get, how many hearts are left, and the checks for the games that need judging.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const NEED = 15;            // games to win; the last one is the bedtime boss
export const LIVES = 4;            // hearts: lose them all and it's Try again
export const STAGE = 5;            // every 5 wins the games speed up
export const GAMES = ['pajamas', 'sock', 'pillow', 'brush', 'lights', 'cake', 'hop', 'arrows', 'cups', 'toss', 'freeze', 'bubbles', 'tiptoe', 'stars'];

/** 0, 1 or 2: how far into the level we are. */
export const stageOf = (wins) => Math.min(2, Math.floor(wins / STAGE));
/** How fast the games run in each stage. */
export const speedOf = (wins) => [1, 1.25, 1.5][stageOf(wins)];
/** The last win is always the boss. */
export const isBoss = (wins) => wins === NEED - 1;

/**
 * A shuffled bag of games: every game comes once before any repeats, and never the same game twice
 * in a row (also across bags).
 */
export function makeBag(random = Math.random, games = GAMES) {
  let bag = [], last = null;
  return () => {
    if (!bag.length) {
      bag = games.slice();
      for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; }
      if (bag[bag.length - 1] === last && bag.length > 1) [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
    last = bag.pop();
    return last;
  };
}

/** The start of a run (or a Try again). */
export function newRun() { return { wins: 0, lives: LIVES, streak: 0, best: 0 }; }

/** One game is over: count it. Returns what happened, for the level to show. */
export function scoreGame(run, ok) {
  const stageBefore = stageOf(run.wins);
  if (ok) {
    run.wins++; run.streak++; run.best = Math.max(run.best, run.streak);
  } else {
    run.lives--; run.streak = 0;
  }
  return {
    won: run.wins >= NEED,
    lost: run.lives <= 0,
    faster: ok && run.wins < NEED && stageOf(run.wins) > stageBefore,
    hot: ok && run.streak >= 3 && run.streak % 3 === 0,
  };
}

/** Taps for "pajamas on" and wiggles for "brush" grow with each stage, so mashing has to be quick. */
export const tapsNeeded = (wins) => 8 + 3 * stageOf(wins);
export const brushesNeeded = (wins) => 8 + stageOf(wins);

/** Bob's puzzle: a row of arrows to copy, one longer each stage. */
export function makeArrows(wins, random = Math.random) {
  const dirs = ['left', 'up', 'right', 'down'];
  return Array.from({ length: 3 + stageOf(wins) }, () => dirs[Math.floor(random() * 4)]);
}
/** Check one pressed arrow: 'next' (right, more to go), 'done' (all copied) or 'wrong'. */
export function copyArrow(state, dir) {
  if (state.seq[state.at] !== dir) return 'wrong';
  state.at++;
  return state.at >= state.seq.length ? 'done' : 'next';
}

/** The cups game: the cup nearest Minu is his pick. */
export function nearestCup(cupXs, x) {
  let best = 0;
  cupXs.forEach((cx, i) => { if (Math.abs(cx - x) < Math.abs(cupXs[best] - x)) best = i; });
  return best;
}

/** Pillow toss: close enough to the bed? The bed gets narrower each stage. */
export const tossLands = (pillowX, bedX, wins) => Math.abs(pillowX - bedX) < 1.0 - 0.15 * stageOf(wins);

/** Tiptoe past Rhino: a step is too loud if it comes sooner than this after the last one. */
export const tooFast = (sinceLast, wins) => sinceLast < 0.28 / speedOf(wins);
/** Sleepy stars: how many fall (more each stage), and whether Minu (at mx) catches one at x. */
export const starsToCatch = (wins) => 3 + stageOf(wins);
export const catches = (mx, x) => Math.abs(mx - x) < 0.95;
