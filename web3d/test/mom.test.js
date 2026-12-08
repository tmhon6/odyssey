// Level 1: Mom answers what Minu types.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { momSays, busIn } from '../src/level1/mom.js';
import { Level1, SPOTS } from '../src/level1/logic.js';

const ctx = { hint: 'Jinu wants a glass of milk.', clock: 200, packed: ['lunchbox'], cross: false };

test('Mom answers what was typed, and points at what Jinu needs', () => {
  assert.match(momSays('where is jinu', ctx).mom, /glass of milk/);
  assert.match(momSays('I dont want to help', ctx).mom, /glass of milk/);
  assert.match(momSays('when is the bus', ctx).mom, /4 minutes/);
  assert.match(momSays('is my backpack ready', ctx).mom, /homework, Bob, Yellowy and Rhino/);
  assert.match(momSays('i am hungry', ctx).mom, /waffles/);
  assert.match(momSays('when is dad coming home', ctx).mom, /tonight/);
  assert.match(momSays('i like trains', ctx).mom, /^You like trains\?/);
  assert.equal(momSays('ok mom', ctx).end, true);
  assert.equal(momSays('bye', ctx).end, true);
  assert.equal(momSays('', ctx).end, true);
  assert.equal(busIn(20), 'The bus is almost HERE!');
});

test('a rude word is never shown, and Mom tells Minu off', () => {
  const r = momSays('you are stupid', ctx);
  assert.equal(r.said, '...');
  assert.match(r.mom, /do NOT talk like that/);
  assert.equal(r.end, true);
  assert.equal(r.scold, 'rude');                // then she comes over for a big telling-off
  assert.equal(momSays('no thanks', ctx).scold, undefined);
});

test('pressing A by Mom opens the talk box, and the morning holds still while they talk', () => {
  const lv = new Level1();
  lv.place(SPOTS.mom.x + 0.9, SPOTS.mom.z, 1);
  lv.useSpot('mom');
  assert.ok(lv.events.some((e) => e.type === 'momchat' && /help him/.test(e.line)));
  lv.chatting = true;
  const c = lv.clock;
  lv.update(1);
  assert.equal(lv.clock, c);
  lv.chatting = false;
  lv.update(1);
  assert.ok(lv.clock < c);
});
