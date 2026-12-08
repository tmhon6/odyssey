// Level 7: the fan makes the level losable but fair.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { windAt, reaches, seats, RUG, PERIOD, KIDS, DRAWINGS, outOfDrawings, untilCalm, untilGust, calmPart } from '../src/level7/wind.js';

// spots on the rug Jinu can throw from: the middle and around its edge
const spots = [[0, 0], ...Array.from({ length: 8 }, (_, i) => [Math.cos(i * 0.785) * RUG, Math.sin(i * 0.785) * RUG])];

test('a throw at the start of a calm moment reaches every kid from anywhere on the rug', () => {
  for (const given of [0, 3, 7]) {
    for (let cycle = 0; cycle < 12; cycle++) {
      const t0 = cycle * PERIOD + 0.05;
      assert.ok(windAt(t0, given).calm);
      for (const [x, z] of spots) {
        for (const s of seats()) {
          // only kids Jinu would aim at: not straight across a crowded rug from the far edge
          if (Math.hypot(s.x - x, s.z - z) > 5) continue;
          assert.ok(reaches(x, z, s, t0, given), `calm throw from ${x.toFixed(1)},${z.toFixed(1)} given ${given}`);
        }
      }
    }
  }
});

test('a throw in the middle of a gust gets blown away most of the time', () => {
  for (const given of [0, 4, 7]) {
    let hits = 0, tries = 0;
    for (let cycle = 0; cycle < 12; cycle++) {
      const t0 = (cycle + (calmPart(given) + 1) / 2) * PERIOD;
      assert.ok(!windAt(t0, given).calm);
      for (const [x, z] of spots) for (const s of seats()) { tries++; if (reaches(x, z, s, t0, given)) hits++; }
    }
    assert.ok(hits / tries < 0.35, `gust hit rate ${(hits / tries).toFixed(2)} with ${given} given`);
  }
});

test('calm moments get shorter, gusts stronger, as more kids have a drawing', () => {
  assert.ok(calmPart(7) < calmPart(0));
  assert.ok(windAt(PERIOD * 0.8, 7).power > windAt(PERIOD * 0.8, 0).power);
  for (let t = 0; t < 40; t += 0.37) {
    const w = untilCalm(t, 0);
    assert.ok(w >= 0 && w <= PERIOD);
    if (w > 0) assert.ok(windAt(t + w + 0.01, 0).calm);
  }
});

test('the try ends only when the stack is empty, nothing is in the air and kids still wait', () => {
  assert.ok(DRAWINGS > KIDS);
  assert.ok(outOfDrawings(0, 0, 5));
  assert.ok(!outOfDrawings(0, 1, 5));
  assert.ok(!outOfDrawings(1, 0, 5));
  assert.ok(!outOfDrawings(0, 0, KIDS));
});

test('a throw while the calm still has a moment left reaches the kids in front of Jinu', () => {
  for (const given of [0, 4, 7]) {
    for (let t = 0; t < PERIOD * 6; t += 0.05) {
      if (untilGust(t, given) <= 0.35) continue;
      for (const s of seats()) {
        // Jinu at the rug's edge nearest the kid, as a player walks up to throw
        const d = Math.hypot(s.x, s.z), x = (s.x / d) * RUG, z = (s.z / d) * RUG;
        assert.ok(reaches(x, z, s, t, given), `t ${t.toFixed(2)} given ${given}`);
      }
    }
  }
});
