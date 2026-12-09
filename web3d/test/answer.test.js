// Level 18: Appa's reply to the typed answer.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { respond, tidy, BOOK_YES, MAX_ANSWER } from '../src/level18/answer.js';

test('yes, no and maybe each get a kind reply', () => {
  assert.equal(respond('Yes!').kind, 'yes');
  assert.equal(respond('yeah I will').kind, 'yes');
  assert.equal(respond('nope').kind, 'no');
  assert.equal(respond("I don't know").kind, 'maybe');
  assert.equal(respond('I love pancakes').kind, 'other');
  assert.equal(respond('Yes!').big, 'Yes!');
});

test('saying nothing gives the answer from the book', () => {
  const r = respond('   ');
  assert.equal(r.said, BOOK_YES);
  assert.equal(r.big, 'yes');
});

test('rude words are never shown', () => {
  for (const w of ['you are stupid', 'SHUT UP', 'poop', 'f***']) {
    const r = respond(w);
    assert.equal(r.kind, 'oops', w);
    assert.ok(!r.said.toLowerCase().includes(w.split(' ').pop().toLowerCase().replace(/\*/g, '')) || r.said === '...');
    assert.equal(r.big, 'goodnight');
  }
  // ...but ordinary words that only contain one are fine
  assert.equal(respond('I will pass the class').kind, 'yes');
  assert.equal(respond('hello dad').kind, 'other');
});

test('long answers are cut, and odd characters removed', () => {
  assert.equal(tidy('x'.repeat(200)).length, MAX_ANSWER);
  assert.equal(tidy('<b>hi</b>\n there'), 'b hi /b there');
  assert.equal(respond('yes I will be a really really good boy tomorrow').big, 'yes');
});

test("Appa's reply is about what was typed", () => {
  assert.match(respond('I want pancakes').dad, /Pancakes\?/);
  assert.match(respond('yes, and Bob helped me').dad, /Bob/);
  assert.match(respond('i like trains').dad, /You like trains\?/);
  assert.match(respond('Where did you go?').dad, /airplane/);
  assert.match(respond('I was scared').dad, /scary|scared/);
});

test('Minu can keep talking, and goodnight ends it', async () => {
  const { chat } = await import('../src/level18/answer.js');
  assert.equal(chat('tell me about jinu').end, false);
  assert.match(chat('tell me about jinu').dad, /Jinu/);
  assert.equal(chat('goodnight dad').end, true);
  assert.equal(chat('you are dumb').said, '...');
});
