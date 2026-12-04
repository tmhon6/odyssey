import test from 'node:test';
import assert from 'node:assert/strict';
import { url8bit } from '../src/switch.js';

test('the 8-bit link carries the level', () => {
  assert.equal(url8bit(1), '../8bit/#level=1');
  assert.equal(url8bit(12), '../8bit/#level=12');
  assert.equal(url8bit(undefined), '../8bit/');
});
