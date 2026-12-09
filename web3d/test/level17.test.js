// Level 17's text adventure (the same story as the 8-bit version).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Level17, STEPS, BATH_STEP, questions } from '../src/level17/logic.js';

test('brushing, then a bath, lead to the bedroom, then four questions end the night', () => {
  const lv = new Level17();
  for (const [[v, w]] of STEPS) assert.equal(lv.act(v, w), true);
  assert.equal(lv.part, 2);
  for (let i = 0; i < 4; i++) lv.answer(0);
  assert.equal(lv.done, true);
  assert.ok(lv.takeEvents().some((e) => e.type === 'done'));
});

test('typing works too, with friendly words', () => {
  const lv = new Level17();
  lv.typed('grab the toothbrush');
  lv.typed('squeeze paste');
  lv.typed("brush jinu's teeth");
  lv.typed('count twenty');
  lv.typed('fill water');
  lv.typed('hand it to jinu');
  assert.equal(lv.part, 1, 'bath time first');
  lv.typed('run the bath');
  lv.typed('bathe jinu');
  lv.typed('wash jinu');
  lv.typed('count to twenty');
  lv.typed('dry jinu');
  assert.equal(lv.part, 2);
  lv.typed('2');
  assert.equal(lv.qi, 1);
});

test('two wrong tries bring a hint from Bob', () => {
  const lv = new Level17();
  lv.act('FILL', 'BATHTUB');
  lv.act('COUNT', 'JINU');
  assert.equal(lv.log.at(-1).text, 'Bob: Try TAKE + BRUSH.');
  assert.equal(lv.step, 0);
});

test("Appa's questions remember the day", () => {
  const q = questions({ l1_time_left: 42, l12_result: 'ko', l12_treat: true });
  const proud = q[3][1].map((a) => a[0]);
  assert.ok(proud.includes('We made the bus with 42s to spare.'));
  assert.ok(proud.includes('I stood up to Sy, and we shook hands.'));
  assert.ok(proud.includes('I gave Cerberus a treat.'));
  assert.equal(questions({ l1_attempts: 2 })[1][1][0][0], 'The bus left us the first time!');
});

test('Jinu has to have a bath after his teeth, and not before', () => {
  const lv = new Level17();
  lv.act('FILL', 'BATHTUB');
  assert.equal(lv.step, 0);
  assert.ok(lv.log.some((l) => l.text === 'Teeth first, then the bath!'));
  for (const [[v, w]] of STEPS.slice(0, BATH_STEP)) lv.act(v, w);
  assert.equal(lv.part, 1);
  assert.ok(lv.log.some((l) => l.text === 'BATH TIME'));
  for (const [[v, w]] of STEPS.slice(BATH_STEP)) assert.equal(lv.act(v, w), true);
  assert.equal(lv.part, 2);
});

test('Jinu answers everything Minu types, in his own words, and never repeats a rude word', () => {
  const lv = new Level17();
  const jinuAfter = (cmd) => { const n = lv.log.length; lv.typed(cmd); return lv.log.slice(n).filter((l) => l.kind === 'jinu').map((l) => l.text); };
  const said = ['I like dinosaurs', 'can we have waffles', 'where is dad', 'banana', 'you are stupid', 'take brush', 'hello jinu'].map(jinuAfter);
  for (const lines of said) assert.equal(lines.length, 1, 'one Jinu line for each thing typed');
  assert.match(said[0][0], /RAWR|Dino|dino/);
  assert.match(said[1][0], /waffles/);
  assert.match(said[2][0], /Appa/);
  assert.match(said[3][0], /Banana/);
  assert.ok(!/stupid/i.test(said[4][0]));
  const all = said.map((l) => l[0]);
  assert.equal(new Set(all).size, all.length, 'no line twice');
  assert.equal(lv.step, 1, 'the story still moves on');
});
