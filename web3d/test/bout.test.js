// Level 12's boxing rules (the same rules as the 8-bit version).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newBout, step, ROUND_TIME, BOB } from '../src/level12/bout.js';

const fixed = (...vals) => { let i = 0; return () => vals[i++ % vals.length]; };
const idle = () => ({ 0: { held: new Set(), pressed: new Set() } });
const press = (...names) => ({ 0: { held: new Set(), pressed: new Set(names) } });
const run = (st, secs, inputs = idle, dt = 1 / 30) => { for (let t = 0; t < secs; t += dt) step(st, inputs(), dt); };
const fight = (rnd) => { const st = newBout({ rnd }); run(st, 2.6); return st; };

test('the bout opens with the round card, then the bell', () => {
  const st = newBout({ rnd: fixed(0.5) });
  assert.equal(st.phase, 'intro');
  run(st, 2.6);
  assert.equal(st.phase, 'fight');
});

test('ducking the haymaker leaves Sy open, and punches land', () => {
  const st = fight(fixed(0.1));               // 0.1: always the haymaker
  run(st, 1.6);                                // Sy winds up
  assert.equal(st.sy.mode, 'tell');
  assert.equal(st.sy.atk, 'haymaker');
  while (st.sy.t > 0.3) step(st, idle(), 1 / 30);
  step(st, press('down'), 1 / 30);             // duck, just before the swing
  run(st, 0.5);
  assert.equal(st.sy.mode, 'open');
  const before = st.sy.stam;
  step(st, press('a'), 1 / 30);
  assert.ok(st.sy.stam < before, 'the punch lands');
});

test('a perfectly timed duck earns a star, and a star punch spends it', () => {
  const st = fight(fixed(0.1));
  for (let i = 0; i < 200 && !(st.sy.mode === 'tell' && st.sy.t < 0.2); i++) step(st, idle(), 1 / 30);
  step(st, press('down'), 1 / 30);
  run(st, 0.5);
  assert.equal(st.stars, 1);
  assert.equal(st.f[0].state, 'idle');
  const before = st.sy.stam;
  step(st, { 0: { held: new Set(['up']), pressed: new Set(['a']) } }, 1 / 30);
  assert.equal(st.stars, 0);
  assert.equal(before - st.sy.stam, 25);
});

test('three knock-downs lose the bout, with a friendly retry', () => {
  const st = fight(fixed(0.1));
  for (let i = 0; i < 20000 && st.phase !== 'lose'; i++) step(st, idle(), 1 / 30);
  assert.equal(st.phase, 'lose');
  assert.equal(st.downs, 3);
});

test('Rhino charges in once and bumps Sy', () => {
  const st = fight(fixed(0.5));
  step(st, press('tag'), 1 / 30);
  assert.equal(st.rhino, 0);
  run(st, 1.0);
  assert.equal(st.sy.stam, 80);
  step(st, press('tag'), 1 / 30);
  run(st, 2);
  assert.equal(st.sy.stam, 80, 'only once');
});

test('Cerberus sits for a treat, and that earns a star', () => {
  const st = fight(fixed(0.5));
  st.dog.at = 0;
  for (let i = 0; i < 600 && st.dog.state !== 'bark'; i++) step(st, idle(), 1 / 30);
  assert.equal(st.dog.state, 'bark');
  step(st, { 0: { held: new Set(['down']), pressed: new Set(['b']) } }, 1 / 30);
  assert.equal(st.dog.state, 'sit');
  assert.equal(st.treat, true);
  assert.equal(st.stars, 1);
});

test('lasting three rounds wins on time, with a rest between rounds', () => {
  const st = fight(fixed(0.5));
  st.f[0].hp = 1e9;                            // can't be knocked down
  st.clock = 0.01;
  step(st, idle(), 1 / 30);
  assert.equal(st.phase, 'corner');
  assert.equal(st.round, 2);
  step(st, press('a'), 1.6);
  step(st, press('a'), 1 / 30);
  assert.equal(st.phase, 'intro');
  run(st, 2.6);
  st.clock = 0.01; step(st, idle(), 1 / 30);   // round 2 ends
  st.phase = 'fight'; st.round = 3; st.clock = 0.01;
  step(st, idle(), 1 / 30);
  assert.equal(st.phase, 'win');
  assert.equal(st.result, 'time');
  assert.equal(ROUND_TIME, 180);
});

test('knocking Sy down twice is a knockout', () => {
  const st = fight(fixed(0.5));
  st.sy.mode = 'open'; st.sy.t = 9; st.sy.stam = 1;
  step(st, press('a'), 1 / 30);
  assert.equal(st.phase, 'sydown');
  run(st, 5);
  assert.equal(st.phase, 'fight', 'he gets up the first time');
  assert.equal(st.sy.stam, 45);
  st.sy.mode = 'open'; st.sy.t = 9; st.sy.stam = 1; st.f[0].state = 'idle'; st.f[0].st = 0;
  step(st, press('b'), 1 / 30);
  run(st, 8);
  assert.equal(st.phase, 'win');
  assert.equal(st.result, 'ko');
});

test('Minu and Jinu box as a tag team', () => {
  const st = fight(fixed(0.5));
  assert.deepEqual(st.f.map((f) => f.kind), ['minu', 'jinu']);
  step(st, press('swap'), 1 / 30);
  assert.equal(st.act, 1, 'Jinu is in');
  step(st, press('swap'), 1 / 30);
  assert.equal(st.act, 1, 'a short wait before tagging back');
  run(st, 1.3);
  st.sy.mode = 'open'; st.sy.t = 1;
  const before = st.sy.stam;
  step(st, press('a'), 1 / 30);
  assert.equal(before - st.sy.stam, 5, "Jinu's punch");
});

test('when one brother goes down, the other jumps in', () => {
  const st = fight(fixed(0.1));
  for (let i = 0; i < 20000 && st.downs < 1; i++) step(st, idle(), 1 / 30);
  assert.equal(st.act, 0);
  run(st, 3.2);
  assert.equal(st.act, 1);
  assert.equal(st.phase, 'fight');
});

test('Bob helps twice a bout, more than Rhino', () => {
  const st = fight(fixed(0.5));
  assert.ok(st.bob > st.rhino);
  st.f[0].hp = 40;
  const before = st.sy.stam;
  step(st, press('bob'), 1 / 30);
  assert.equal(st.bob, 1);
  assert.equal(st.f[0].hp, 40 + BOB.heal);
  assert.equal(st.stars, 1);
  assert.equal(before - st.sy.stam, BOB.stam);
  assert.equal(st.sy.mode, 'open');
  // then he calls out Sy's next move
  for (let i = 0; i < 300 && st.sy.mode !== 'tell'; i++) step(st, idle(), 1 / 30);
  assert.match(st.msg, /^Bob: /);
  step(st, press('bob'), 1 / 30);
  step(st, press('bob'), 1 / 30);
  assert.equal(st.bob, 0, 'only twice');
});
