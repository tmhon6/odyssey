// Side goals added to levels 14 and 15: the rules behind them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { GAMES, tooFast, starsToCatch, catches, STAGE } from '../src/level15/rules.js';

test('L15: the two new microgames are in the bag', () => {
  assert.ok(GAMES.includes('tiptoe') && GAMES.includes('stars'));
  assert.equal(new Set(GAMES).size, GAMES.length);
});

test('L15: tiptoeing needs slow taps, a bit quicker in later stages', () => {
  assert.ok(tooFast(0.1, 0));
  assert.ok(!tooFast(0.4, 0));
  assert.ok(!tooFast(0.25, STAGE * 2), 'faster games allow quicker steps');
});

test('L15: more sleepy stars fall in later stages, and Minu must be under them', () => {
  assert.equal(starsToCatch(0), 3);
  assert.equal(starsToCatch(STAGE * 2), 5);
  assert.ok(catches(1, 1.5));
  assert.ok(!catches(1, 2.5));
});
