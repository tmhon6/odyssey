// Level 11: the rhythm game has to be won by timing, not by mashing the buttons.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSong, createRun, WINDOW } from '../src/level11/rhythm.js';

const song = buildSong();
const real = song.notes.filter((n) => !n.lure);

// Play the song with a player who taps each real note `off` seconds late (or skips it), holds long
// notes to the end, and also does whatever `extra(t, run)` does every frame.
function play({ skip = () => false, off = () => 0, extra = null, step = 1 / 60 } = {}) {
  const run = createRun(song);
  const events = [];
  for (const n of real) n._tap = skip(n) ? null : n.t + off(n);
  const releases = [];
  for (let t = 0; t < song.end + 1 && !run.over; t += step) {
    for (const n of real) {
      if (n._tap != null && n._tap <= t && !n._done) {
        n._done = true;
        events.push(...run.tap(n.lane, n._tap));
        if (n.hold) releases.push([n.lane, n.t + n.hold + 0.02]);
      }
    }
    for (let i = releases.length - 1; i >= 0; i--) if (releases[i][1] <= t) { events.push(...run.release(releases[i][0], releases[i][1])); releases.splice(i, 1); }
    if (extra) events.push(...extra(t, run));
    events.push(...run.tick(t));
  }
  for (const n of real) delete n._done;
  return { run, events };
}

test('the song has four parts, gets faster, and has long notes, two-at-once notes and game notes', () => {
  assert.equal(song.parts.length, 4);
  assert.ok(song.parts.every((p, i) => i === 0 || p.bpm > song.parts[i - 1].bpm));
  assert.ok(real.some((n) => n.hold > 0));
  assert.ok(real.some((n) => real.some((o) => o !== n && o.t === n.t)));
  assert.ok(song.notes.some((n) => n.lure));
  assert.ok(song.end > 60 && song.end < 100, `song is ${song.end}s`);
  // no game note sits right on top of a real note in its lane
  for (const l of song.notes.filter((n) => n.lure)) {
    assert.ok(!real.some((n) => n.lane === l.lane && Math.abs(n.t - l.t) < 0.4));
  }
});

test('a player on the beat wins with 3 stars', () => {
  const { run } = play();
  assert.ok(run.won);
  assert.equal(run.miss + run.stray + run.lures, 0);
  assert.equal(run.grade().stars, 3);
});

test('a kid who is a bit off and misses some notes still makes it', () => {
  let i = 0;
  const { run } = play({ skip: () => (i++ % 7) === 3, off: (n) => ((n.t * 13) % 0.2) - 0.1 });
  assert.ok(run.won, `attention ${run.attention}`);
});

test('mashing all four buttons loses quickly', () => {
  const { run, events } = play({
    skip: () => true,
    extra: (t, r) => { const out = []; for (let l = 0; l < 4; l++) out.push(...r.tap(l, t)); return out; },
    step: 1 / 12,
  });
  assert.ok(!run.won);
  const fail = events.find((e) => e.kind === 'fail');
  assert.ok(fail);
  assert.ok(run.stray > 5);
});

test('mashing one button loses too', () => {
  const { run } = play({ skip: () => true, extra: (t, r) => r.tap(1, t), step: 1 / 10 });
  assert.ok(!run.won);
});

test('doing nothing loses', () => {
  const { run } = play({ skip: () => true });
  assert.ok(!run.won && run.over);
});

test('tapping on every beat without looking loses', () => {
  const { run } = play({
    skip: () => true,
    extra: (() => { let next = 0; return (t, r) => { const b = song.beats.find((x) => x.t >= next && x.t <= t); if (!b) return []; next = b.t + 0.01; return r.tap(b.beat % 4, b.t); }; })(),
  });
  assert.ok(!run.won);
});

test('timing: on the beat is Perfect, a little off is Good, more off is a miss, nothing near is a stray', () => {
  const n = real[0];
  const r1 = createRun(song); assert.equal(r1.tap(n.lane, n.t + 0.02)[0].kind, 'perfect');
  const r2 = createRun(song); assert.equal(r2.tap(n.lane, n.t - 0.12)[0].kind, 'good');
  const r3 = createRun(song); assert.equal(r3.tap(n.lane, n.t + 0.2)[0].kind, 'miss');
  const r4 = createRun(song); assert.equal(r4.tap(n.lane, n.t - WINDOW.edge - 0.3)[0].kind, 'stray');
  const r5 = createRun(song); assert.equal(r5.tap((n.lane + 1) % 4, n.t)[0].kind, 'stray');
});

test('tapping a game note costs more than a stray tap, and letting it pass helps a little', () => {
  const l = song.notes.find((n) => n.lure);
  const r = createRun(song);
  const before = r.attention;
  assert.equal(r.tap(l.lane, l.t)[0].kind, 'lure');
  assert.ok(before - r.attention > 0.1);
  const r2 = createRun(song);
  const ev = r2.tick(l.t + 1).filter((e) => e.kind === 'dodge');
  assert.ok(ev.length >= 1);
});

test('letting go of a long note too soon breaks the combo', () => {
  const n = real.find((x) => x.hold > 0);
  const r = createRun(song);
  r.tap(n.lane, n.t);
  assert.equal(r.combo, 1);
  assert.equal(r.release(n.lane, n.t + 0.1)[0].kind, 'drop');
  assert.equal(r.combo, 0);
});

test('a bouncy double tap right after a hit is not punished', () => {
  const n = real[0];
  const r = createRun(song);
  r.tap(n.lane, n.t);
  assert.deepEqual(r.tap(n.lane, n.t + 0.05), []);
});
