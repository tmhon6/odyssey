import test from 'node:test';
import assert from 'node:assert/strict';
import { levelHref } from '../src/levelpick.js';
import { DAY } from '../src/kit/chain.js';

test('the level picker links to every level page', () => {
  assert.equal(DAY.length, 18);
  assert.equal(levelHref(DAY[0]), './index.html');
  assert.equal(levelHref(DAY[11]), './level12.html');
});

test('the level picker keeps picture settings but not test switches', () => {
  assert.equal(levelHref(DAY[3], '?q=low&auto&shots&v=abc'), './level4.html?q=low');
  assert.equal(levelHref(DAY[3], '?webgl&q=medium'), './level4.html?q=medium&webgl');
});
