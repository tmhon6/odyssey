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

test('the overview has a card for every level: what kind of game, how it plays, a picture', async () => {
  const { KINDS } = await import('../src/levelpick.js');
  const { existsSync } = await import('node:fs');
  for (const l of DAY) {
    assert.ok(KINDS[l.n]?.kind && KINDS[l.n]?.play, `level ${l.n} needs a kind and a line`);
    assert.ok(KINDS[l.n].play.length <= 60, `level ${l.n}'s line is short enough for a phone card`);
    assert.ok(existsSync(new URL(`../public/cards/level${l.n}.webp`, import.meta.url)), `level ${l.n} has a picture`);
  }
});

test('every level page puts the overview on its title card and pause card', async () => {
  const { readFileSync } = await import('node:fs');
  const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url), 'utf8');
  for (const [page, js] of [['index.html', 'src/main.js'], ['level12.html', 'src/level12/main.js'], ['level17.html', 'src/level17/main.js'], ['level18.html', 'src/level18/main.js']]) {
    assert.match(read(page), /id="titlelevels"/, `${page} title card`);
    assert.match(read(js), /mountLevelPicker\(/, `${js} pause card`);
  }
  assert.match(read('src/kit/kit.js'), /mountLevelPicker\(\{[^}]*title:/, 'kit levels');
});
