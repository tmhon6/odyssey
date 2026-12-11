// Level 11 rules, kept apart from the 3D so they can be tested: the song chart and the judge.
// The song has four parts that get faster and busier. Notes are judged by time: right on the beat is
// Perfect, close is Good, and a tap with nothing to hit (or a tap on a 🎮 game note) costs Jinu's
// attention, so mashing the buttons does not work. When attention runs out, Jinu sits back down.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

/** Seconds from the note's time: Perfect, Good, and the outer edge where a tap still counts (as a miss). */
export const WINDOW = { perfect: 0.075, good: 0.15, edge: 0.24 };
/** Attention (0..1) changes. */
export const GAIN = { perfect: 0.035, good: 0.022, hold: 0.02, dodge: 0.01 };
export const LOSS = { miss: 0.065, stray: 0.05, lure: 0.12, drop: 0.035 };
export const START_ATTENTION = 0.6;
/** A second tap on the same button this soon after a hit is let off (a bouncy finger, not mashing). */
export const BOUNCE = 0.1;
export const COUNT_IN = 4;

// [name, beats per minute, chords for 4 bars (repeated), what the part teaches]
export const PARTS = [
  { name: 'Warm-up', bpm: 92, chords: [0, 5, 3, 4], tip: 'Tap when a note reaches the line!' },
  { name: 'Groove', bpm: 100, chords: [3, 4, 0, 5], tip: 'Hold the long notes. Don\'t tap the 🎮 game notes!' },
  { name: 'Two at once', bpm: 108, chords: [5, 3, 0, 4], tip: 'Two notes together: tap both!' },
  { name: 'Big finish', bpm: 116, chords: [0, 4, 5, 3], tip: 'Big finish: keep the beat!' },
];
const BARS = 8;
// chord roots (as steps above C) for scale degrees I, ii, iii, IV, V, vi; and whether each is minor
const ROOT = [0, 2, 4, 5, 7, 9];
const MINOR = [false, true, true, false, false, true];

/** The four lanes play the chord's notes, low to high: root, third, fifth, octave. */
export function lanePitch(chord, lane) {
  const root = 60 + ROOT[chord];
  return root + [0, MINOR[chord] ? 3 : 4, 7, 12][lane];
}

// Each bar is a list of [beat in the bar, lane or lanes, hold beats]. 'L' marks a 🎮 game note.
const BAR_PATTERNS = [
  // 0 Warm-up: half notes, then quarters
  [[[0, 0], [2, 1]], [[0, 2], [2, 1]], [[0, 0], [2, 3]], [[0, 2], [2, 0]],
    [[0, 0], [1, 1], [2, 2], [3, 1]], [[0, 3], [1, 2], [2, 1], [3, 2]], [[0, 0], [1, 2], [2, 1], [3, 3]], [[0, 2], [2, 0, 2]]],
  // 1 Groove: quarters, eighth pairs, long notes, first game notes
  [[[0, 0], [1, 1], [2, 2], [2.5, 2], [3, 1]], [[0, 3], [1, 'L'], [2, 0, 2]], [[0, 1], [1, 2], [1.5, 2], [2, 3], [3, 2]], [[0, 0, 2], [2, 'L'], [3, 3]],
    [[0, 2], [0.5, 2], [1, 1], [2, 0], [3, 'L']], [[0, 3], [1, 2], [2, 1, 2]], [[0, 0], [1, 1], [1.5, 1], [2, 'L'], [3, 3]], [[0, 2], [1, 1], [2, 0, 2]]],
  // 2 Two at once: chords on the downbeat, off-beats
  [[[0, [0, 2]], [1, 1], [2, 3], [3, 'L']], [[0, [1, 3]], [1.5, 2], [2, 0], [3, 1]], [[0, [0, 3]], [1, 'L'], [2, 2], [2.5, 1], [3, 0]], [[0, [1, 2], 2], [2, 3], [3, 0]],
    [[0, [0, 2]], [0.5, 1], [1, 'L'], [2, 3], [3, 2]], [[0, 1], [1, [0, 3]], [2, 'L'], [3, 2]], [[0, [2, 3]], [1, 1], [1.5, 0], [2, 'L'], [3, 1]], [[0, [0, 3], 2], [2, 1], [3, 2]]],
  // 3 Big finish: runs and everything together
  [[[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 'L'], [3, 2]], [[0, [0, 2]], [1, 1], [1.5, 1], [2, 3], [3, 'L']], [[0, 3], [0.5, 2], [1, 1], [1.5, 0], [2, [1, 3]], [3, 'L']], [[0, [0, 3], 2], [2, 1], [2.5, 2], [3, 'L']],
    [[0, 2], [0.5, 'L'], [1, 0], [2, [1, 2]], [3, 3]], [[0, 0], [0.5, 1], [1, 2], [1.5, 3], [2, 'L'], [3, [0, 2]]], [[0, 'L'], [1, [1, 3]], [2, 0], [2.5, 1], [3, 2]], [[0, [0, 3], 3]]],
];

/**
 * Build the whole song. Returns { notes, beats, parts, end }.
 * notes: { t, lane, hold (seconds), lure, pitch, part } sorted by time.
 * beats: { t, part, bar, beat, chord } for the music, count-in included (part -1).
 */
export function buildSong() {
  const notes = [], beats = [], parts = [];
  let t = 0;
  const spb0 = 60 / PARTS[0].bpm;
  for (let b = 0; b < COUNT_IN; b++) beats.push({ t: b * spb0, part: -1, bar: -1, beat: b, chord: 0 });
  t = COUNT_IN * spb0;
  PARTS.forEach((part, pi) => {
    const spb = 60 / part.bpm;
    parts.push({ t, name: part.name, tip: part.tip, bpm: part.bpm });
    for (let bar = 0; bar < BARS; bar++) {
      const chord = part.chords[bar % 4];
      const barT = t + bar * 4 * spb;
      for (let b = 0; b < 4; b++) beats.push({ t: barT + b * spb, part: pi, bar, beat: b, chord });
      for (const [at, lanes, hold = 0] of BAR_PATTERNS[pi][bar]) {
        const nt = barT + at * spb;
        if (lanes === 'L') {
          // a game note goes in a lane with no note near it
          const lane = [3, 0, 2, 1, 1, 3, 0, 2][(bar + pi) % 8];
          notes.push({ t: nt, lane, hold: 0, lure: true, pitch: 0, part: pi });
          continue;
        }
        for (const lane of [].concat(lanes)) notes.push({ t: nt, lane, hold: hold * spb, lure: false, pitch: lanePitch(chord, lane), part: pi });
      }
    }
    t += BARS * 4 * spb;
  });
  // keep game notes clear of real notes in the same lane (move them to a free lane, or drop them)
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
  const clear = (n, lane) => !notes.some((o) => o !== n && !o.lure && o.lane === lane && o.t - 0.45 < n.t && n.t < o.t + o.hold + 0.45);
  for (let i = notes.length - 1; i >= 0; i--) {
    const n = notes[i];
    if (!n.lure || clear(n, n.lane)) continue;
    const free = [0, 1, 2, 3].find((l) => clear(n, l));
    if (free == null) notes.splice(i, 1); else n.lane = free;
  }
  // golden star notes: now and then a plain note is Yellowy's gold one (hit it for a big boost)
  let plain = 0;
  for (const n of notes) if (!n.lure && !n.hold && n.part >= 0 && ++plain % GOLD_EVERY === 0) n.gold = true;
  return { notes, beats, parts, end: t + 1 };
}

/** Every GOLD_EVERY-th plain note is a golden star note; hitting one gives GOLD_GAIN attention. */
export const GOLD_EVERY = 11;
export const GOLD_GAIN = 0.06;

/**
 * One play of the song: feed it taps, releases and the clock; it says what happened.
 * Every method returns a list of events: { kind, lane, note?, early? }.
 * kinds: perfect, good, miss (late or a bad tap on a note), stray (nothing to tap), lure (tapped a game
 * note), dodge (let a game note pass), holdDone, drop (let go of a long note too soon), fail, done.
 */
export function createRun(song) {
  const notes = song.notes.map((n) => ({ ...n, judged: null, held: false, finished: !n.hold }));
  const run = {
    notes, attention: START_ATTENTION, combo: 0, best: 0, score: 0,
    perfect: 0, good: 0, miss: 0, stray: 0, lures: 0, golds: 0, over: false, won: false,
    lastHit: [-9, -9, -9, -9], holding: [null, null, null, null],
  };
  const mult = () => 1 + Math.min(3, Math.floor(run.combo / 10));
  run.mult = mult;
  const change = (d) => { run.attention = Math.max(0, Math.min(1, run.attention + d)); };
  const breakCombo = () => { run.combo = 0; };
  function check(out) {
    if (!run.over && run.attention <= 0) { run.over = true; out.push({ kind: 'fail' }); }
    return out;
  }

  run.tap = (lane, t) => {
    const out = [];
    if (run.over) return out;
    // the closest unjudged note in this lane within the outer edge
    let best = null;
    for (const n of notes) {
      if (n.lane !== lane || n.judged) continue;
      if (n.t > t + WINDOW.edge) break;
      if (Math.abs(n.t - t) <= WINDOW.edge && (!best || Math.abs(n.t - t) < Math.abs(best.t - t))) best = n;
    }
    if (!best) {
      if (t - run.lastHit[lane] < BOUNCE) return out;
      run.stray++; breakCombo(); change(-LOSS.stray);
      out.push({ kind: 'stray', lane });
      return check(out);
    }
    const off = Math.abs(best.t - t);
    if (best.lure) {
      best.judged = 'lure'; run.lures++; breakCombo(); change(-LOSS.lure);
      out.push({ kind: 'lure', lane, note: best });
      return check(out);
    }
    if (off <= WINDOW.good) {
      const kind = off <= WINDOW.perfect ? 'perfect' : 'good';
      best.judged = kind; run[kind]++; run.combo++; run.best = Math.max(run.best, run.combo);
      run.score += (kind === 'perfect' ? 300 : 100) * mult();
      change(GAIN[kind]);
      if (best.gold) { run.golds++; run.score += 500; change(GOLD_GAIN); }
      run.lastHit[lane] = t;
      if (best.hold) { best.held = true; run.holding[lane] = best; }
      out.push({ kind, lane, note: best, early: t < best.t });
    } else {
      best.judged = 'miss'; best.finished = true; run.miss++; breakCombo(); change(-LOSS.miss);
      out.push({ kind: 'miss', lane, note: best, early: t < best.t });
    }
    return check(out);
  };

  run.release = (lane, t) => {
    const out = [];
    const n = run.holding[lane];
    if (!n || run.over) return out;
    run.holding[lane] = null;
    n.held = false;
    if (t < n.t + n.hold - WINDOW.good) {
      n.finished = true; breakCombo(); change(-LOSS.drop);
      out.push({ kind: 'drop', lane, note: n });
    } else finishHold(n, out);
    return check(out);
  };

  function finishHold(n, out) {
    n.finished = true; n.held = false;
    if (run.holding[n.lane] === n) run.holding[n.lane] = null;
    run.score += 50 * Math.round(n.hold * 4) * mult();
    change(GAIN.hold);
    out.push({ kind: 'holdDone', lane: n.lane, note: n });
  }

  run.tick = (t) => {
    const out = [];
    if (run.over) return out;
    for (const n of notes) {
      if (n.t > t) break;
      if (!n.judged && t > n.t + WINDOW.edge) {
        if (n.lure) { n.judged = 'dodged'; change(GAIN.dodge); out.push({ kind: 'dodge', lane: n.lane, note: n }); }
        else { n.judged = 'miss'; n.finished = true; run.miss++; breakCombo(); change(-LOSS.miss); out.push({ kind: 'miss', lane: n.lane, note: n }); }
      }
      if (n.held && t >= n.t + n.hold) finishHold(n, out);
    }
    check(out);
    if (!run.over && t >= song.end) { run.over = true; run.won = true; out.push({ kind: 'done' }); }
    return out;
  };

  /** How well it went: 0..1 (Perfect counts full, Good most of it), and 1 to 3 stars. */
  run.grade = () => {
    const total = notes.filter((n) => !n.lure).length;
    const acc = (run.perfect + 0.7 * run.good) / total;
    return { acc, stars: acc >= 0.85 ? 3 : acc >= 0.6 ? 2 : 1 };
  };
  return run;
}
