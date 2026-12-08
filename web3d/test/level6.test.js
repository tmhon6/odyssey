// Level 6: the photo ride round the kindergarten yard.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { MEMORIES, BABAS, judge, loopAt, besidePath, LOOP, LOOP_LEN, SPEED } from '../src/level6/photo.js';

test('Level 6: a photo gets more stars for framing it well and catching the moment', () => {
  assert.equal(judge({ dx: 1.2, dy: 0, size: 0.5, moment: true }), 0, 'out of the frame');
  assert.equal(judge({ dx: 0, dy: 0, size: 0.05, moment: true }), 0, 'too far away to see');
  assert.equal(judge({ dx: 0.8, dy: 0.2, size: 0.2, moment: false }), 1);
  assert.equal(judge({ dx: 0.1, dy: -0.1, size: 0.4, moment: false }), 2);
  assert.equal(judge({ dx: 0.8, dy: 0.2, size: 0.2, moment: true }), 2);
  assert.equal(judge({ dx: 0.1, dy: 0.1, size: 0.4, moment: true }), 3);
});

test('Level 6: memories stand round the loop, in order, off the path and apart from each other', () => {
  assert.equal(MEMORIES.length, 8);
  assert.equal(new Set(MEMORIES.map((m) => m.id)).size, 8);
  for (let i = 1; i < MEMORIES.length; i++) assert.ok(MEMORIES[i].at > MEMORIES[i - 1].at);
  const spots = [...MEMORIES.map((m) => besidePath(m.at, m.side)), ...BABAS.map((b) => besidePath(b.at, b.side, b.off))];
  for (const s of spots) {
    // never on the path: check the nearest point of the loop
    let near = Infinity;
    for (let u = 0; u < 1; u += 0.002) { const p = loopAt(u); near = Math.min(near, Math.hypot(p.x - s.x, p.z - s.z)); }
    assert.ok(near > 3, `${near.toFixed(1)} m from the path`);
  }
  for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) assert.ok(Math.hypot(spots[i].x - spots[j].x, spots[i].z - spots[j].z) > 4.5);
  // a lap is about half a minute or a bit more
  const lap = LOOP_LEN / SPEED;
  assert.ok(lap > 30 && lap < 60, `${lap.toFixed(0)} s a lap`);
  // inside the loop really is inside
  const s = besidePath(0, 1, 3);
  assert.ok((s.x / LOOP.rx) ** 2 + (s.z / LOOP.rz) ** 2 < 1);
});
