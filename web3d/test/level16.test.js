// Level 16: spotting Appa's car, the late-snack run, Appa's tall tales, the sleepy eyes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as R from '../src/level16/rules.js';
function rng(seed) { let s = seed; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

test('Appa never comes before both clues are out, then comes within a few cars', () => {
  for (let seed = 1; seed < 40; seed++) {
    const rand = rng(seed);
    const dad = R.pickDadCar(rand);
    const w = { carsSeen: 0, cluesOut: 0, sinceClues: 0, dadDue: 2 };
    let seen = null;
    for (let i = 0; i < 20 && seen == null; i++) {
      const car = R.nextCar(rand, dad, w);
      if (car.dad) { seen = i; assert.ok(w.cluesOut >= 2); assert.ok(R.isDad(car, dad)); break; }
      assert.ok(!R.isDad(car, dad), 'a stranger never looks exactly like Appa\'s ride');
      w.carsSeen++;
      if (w.cluesOut >= 2) w.sinceClues++;
      if (w.carsSeen === R.COLOR_CLUE_AT) w.cluesOut = 1;
      if (w.carsSeen === R.ROOF_CLUE_AT) { w.cluesOut = 2; w.sinceClues = 0; }
    }
    assert.ok(seen != null && seen <= R.ROOF_CLUE_AT + 2);
  }
});

test('most strangers are look-alikes that share one clue, so one clue is not enough', () => {
  const rand = rng(5);
  const dad = { color: 'green', roof: 'sign' };
  let alike = 0;
  for (let i = 0; i < 200; i++) if (R.matches(R.nextCar(rand, dad, { cluesOut: 0 }), dad) === 1) alike++;
  assert.ok(alike > 140);
  assert.ok(R.carSpeed(8) > R.carSpeed(0));
});

test('Mung Mung only snatches food, and only after staying close', () => {
  let s = { close: 0 };
  s = R.sniff(0, 0.4, 0.5, 'glass');
  assert.equal(s.snatch, false);
  let c = 0, snatched = false;
  for (let i = 0; i < 20 && !snatched; i++) { const r = R.sniff(c, 0.5, 0.1, 'cookies'); c = r.close; snatched = r.snatch; }
  assert.ok(snatched);
  assert.equal(R.sniff(0.5, 2, 0.1, 'cookies').snatch, false);
});

test('toast and milk have a right moment', () => {
  assert.equal(R.toastResult(0.3), 'pale');
  assert.equal(R.toastResult(0.7), 'golden');
  assert.equal(R.toastResult(1.3), 'burnt');
  assert.equal(R.pourResult(0.5), 'low');
  assert.equal(R.pourResult(0.85), 'good');
  assert.equal(R.pourResult(1.05), 'spill');
});

test('six tales: three true, three fibs, one of them silly', () => {
  for (let seed = 1; seed < 20; seed++) {
    const tales = R.pickTales(rng(seed));
    assert.equal(tales.length, R.TALE_COUNT);
    assert.equal(tales.filter((t) => t.fib).length, 3);
    assert.equal(tales.filter((t) => t.silly).length, 1);
    assert.equal(new Set(tales).size, 6);
  }
  const fib = R.TALES.find((t) => t.fib);
  assert.ok(R.judgeTale(fib, false) && !R.judgeTale(fib, true));
});

test('eyes close faster with each tale; stars run 1 to 3', () => {
  assert.ok(R.sleepRate(5) > R.sleepRate(0));
  assert.equal(R.stars({ wrongCars: 2, snackLeft: 1, talesRight: 1 }), 1);
  assert.equal(R.stars({ wrongCars: 0, snackLeft: 30, talesRight: 6 }), 3);
});
