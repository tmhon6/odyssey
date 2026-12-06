// Level 10: Wandering Rocks, 3 pm. School is out, and it's costume day: Minu (in a chicken suit) and
// Jinu (a little chick) cross six busy streets home, hop by hop, in the road-crossing arcade style.
// Buses, bikes and crowds of kids all move at once. Minu has 3 lives: a car, bus or bike flattens him
// like a pancake (cartoon style, with stars) and he starts again from the last sidewalk; with no lives
// left, it's Try again. A crowd only bumps him back. Power-ups on the road: a bubble shield, a slow-mo
// clock, an extra heart, and corn to collect.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, clamp } from '../kit/kit.js';
import { makeBus } from '../cast.js';

const ROW = 1.6, HALF = 9;
// bottom to top: s = sidewalk, r = road lane (speed, kind), c = crowd of kids
const ROWS = [
  ['s', 'SCHOOL'], ['r', 2.2, 'bus'], ['r', -3.2, 'car'], ['s'], ['c', 1.4], ['r', -4.2, 'bike'], ['r', 2.8, 'car'], ['s', 'GUARD'],
  ['r', 3.4, 'car'], ['r', -2.4, 'bus'], ['r', 4.6, 'bike'], ['s'], ['c', -1.8], ['r', -3.6, 'car'], ['s'],
  ['r', 4.8, 'car'], ['r', -3.0, 'bus'], ['r', 5.2, 'bike'], ['r', -4.4, 'car'], ['s'], ['c', 2.0], ['r', 3.8, 'bus'], ['r', -5.4, 'bike'], ['r', 4.2, 'car'], ['s', 'HOME'],
];
const STREETS = ROWS.filter((r, i) => i > 0 && r[0] === 's').length;

level({
  n: 10,
  intro: 'The bell rings! It\'s costume day, so Minu is a chicken 🐔 and Jinu is a little chick 🐤. Now they have to cross six busy streets to get home. Why did the chicken cross the road? To get home for snack!',
  how: ['Flick on the left, or tap the arrow keys, to hop one step. <b>A</b> hops forward.', 'Buses, cars, bikes and crowds all move at once. Watch the gaps.', 'Hop onto power-ups: 🫧 a bubble shield takes one hit, ⏱️ slows the traffic, ❤️ gives an extra life, and 🌽 is corn to collect.', 'You have 3 lives ❤️. A car, bus or bike bonks you flat and you lose one, then start again from the last sidewalk. Lose all 3 and you try the level again!'],
  a: 'HOP',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#bcdcf5', fog: [22, 60, '#cfe4f5'], sun: 2.7, dir: [5, 14, 7], size: 26 });
    k.ground(80, 130, '#7fae5a');
    const z = (i) => -i * ROW;
    const movers = [];
    ROWS.forEach((r, i) => {
      const isRoad = r[0] === 'r';
      scene.add(box(HALF * 2 + 14, 0.1, ROW, isRoad ? '#4a4c52' : r[0] === 'c' ? '#d8cbb0' : '#c9c4b8', [0, 0.05, z(i)], { rough: 0.95, shadow: false }));
      if (isRoad && ROWS[i + 1]?.[0] === 'r') for (let x = -HALF - 6; x < HALF + 6; x += 2) scene.add(box(1, 0.02, 0.1, '#f2f2f2', [x, 0.11, z(i) - ROW / 2], { shadow: false }));
      if (r[0] === 'r') {
        const n = r[2] === 'bus' ? 2 : r[2] === 'car' ? 4 : 4;
        for (let j = 0; j < n; j++) {
          const obj = makeMover(r[2]);
          obj.rotation.y = r[1] > 0 ? 0 : Math.PI;
          scene.add(obj);
          movers.push({ obj, row: i, speed: r[1], x: -HALF + j * (HALF * 2 / n) + i, len: r[2] === 'bus' ? 3.4 : r[2] === 'car' ? 2 : 1.1 });
        }
      }
      if (r[0] === 'c') {
        for (let j = 0; j < 2; j++) {
          const g = new THREE.Group();
          for (let q = 0; q < 3; q++) { const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0'][(q + j) % 4], { scale: 0.75 }); kid.position.set(q * 0.6 - 0.6, 0, (q % 2) * 0.3 - 0.15); kid.rotation.y = r[1] > 0 ? Math.PI / 2 : -Math.PI / 2; g.add(kid); }
          scene.add(g);
          movers.push({ obj: g, row: i, speed: r[1], x: j * HALF, len: 2.2, crowd: true });
        }
      }
      if (r[1] === 'GUARD') {
        const guard = cast.kid('#ff7b39', { scale: 1.3, hair: '#3a2a1a' }); guard.position.set(-2.5, 0, z(i)); scene.add(guard);
        const sign = cyl(0.35, 0.35, 0.05, '#d94040', [0.6, 1.9, 0]); sign.rotation.x = Math.PI / 2; guard.add(sign);
      }
    });
    // school at the start, home at the end (a made-up little house)
    const ss = textPlane('SCHOOL ▸ HOME', { w: 2.4, h: 0.6, bg: '#ffd23f', font: 'bold 64px Trebuchet MS, sans-serif' }); ss.position.set(-4, 1.8, 0.2); scene.add(ss, cyl(0.05, 0.05, 1.6, '#8a8f9a', [-4, 0.8, 0.15]));
    const home = new THREE.Group();
    home.add(box(6, 3, 4, '#e8d8b8', [0, 1.5, 0]), box(6.4, 0.3, 4.4, '#7a3b2a', [0, 3.1, 0]), box(1, 2, 0.1, '#5a7a9a', [0, 1, 2.01]));
    home.position.set(0, 0, z(ROWS.length) - 1); scene.add(home);
    // trees along the sides
    for (let i = 0; i < ROWS.length; i += 2) for (const s of [-1, 1]) {
      scene.add(cyl(0.15, 0.2, 1.6, '#5a4636', [s * (HALF + 3), 0.8, z(i)]), ball(1, '#4f7f3a', [s * (HALF + 3), 2.2, z(i)]));
    }
    // Minu in a chicken suit, Jinu as a little chick (our own simple designs)
    const minu = makeChicken(false), jinu = makeChicken(true);
    scene.add(minu, jinu);
    const flap = (c, moving, t) => { c.userData.wings.forEach((w, i) => { w.rotation.z = (i ? -1 : 1) * (moving ? 0.6 + Math.sin(t * 30) * 0.5 : 0.1); }); };
    // power-ups: [emoji, kind], placed on road lanes; picked up by hopping onto them
    const PU = { shield: '🫧', slow: '⏱️', life: '❤️', corn: '🌽' };
    const pups = [];
    const laneRows = ROWS.map((r, i) => (r[0] === 'r' ? i : -1)).filter((i) => i > 0);
    const kinds = ['corn', 'corn', 'shield', 'corn', 'slow', 'corn', 'life', 'corn', 'shield', 'corn', 'slow', 'corn'];
    kinds.forEach((kind, j) => {
      const m = textPlane(PU[kind], { w: 0.9, h: 0.9, bg: 'transparent', font: 'bold 360px sans-serif' });
      scene.add(m);
      pups.push({ m, kind, row: laneRows[(j * 5 + 2) % laneRows.length], x: 0, got: false });
    });
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 14), new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.35, roughness: 0.1, emissive: '#3aa0d0', emissiveIntensity: 0.3 }));
    bubble.visible = false; scene.add(bubble);

    // dizzy stars that spin over Minu's head after a bonk
    const stars = new THREE.Group();
    for (let q = 0; q < 4; q++) { const st = ball(0.11, mat('#ffd23f', { emissive: '#ffd23f', glow: 1.2 }), [Math.cos(q * Math.PI / 2) * 0.45, 0, Math.sin(q * Math.PI / 2) * 0.45], { shadow: false }); stars.add(st); }
    stars.visible = false; scene.add(stars);
    const LIVES = 3;
    let cx, row, safeRow, hopT, from, bumps, best, lives, ouch, shield, slowT, corn;
    const pos = new THREE.Vector3();
    function reset() { cx = 0; row = 0; safeRow = 0; hopT = 1; bumps = 0; best = 0; lives = LIVES; ouch = 0; shield = false; slowT = 0; corn = 0; minu.scale.set(1, 1, 1); stars.visible = false;
      pups.forEach((p, j) => { p.got = false; p.m.visible = true; p.x = Math.round(((j * 7.3) % (HALF * 2 - 2)) - HALF + 1); }); from = new THREE.Vector3(0, 0, 0); minu.position.set(0, 0, 0); jinu.position.set(-0.7, 0, 0.6); k.goal('Cross to home 🏠'); }
    const street = () => Math.min(STREETS, 1 + ROWS.slice(0, row + 1).filter((r, i) => i > 0 && r[0] === 's').length);
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        for (const m of movers) {
          m.x += m.speed * dt * 1.45 * (slowT > 0 ? 0.4 : 1);
          if (m.x > HALF + 4) m.x -= HALF * 2 + 8;
          if (m.x < -HALF - 4) m.x += HALF * 2 + 8;
          m.obj.position.set(m.x, 0, z(m.row));
          if (m.crowd) m.obj.children.forEach((kid, q) => animateKid(kid, dt, true, null, t + q, { speed: 2 }));
        }
        if (run) {
          let d = input.dir();
          if (input.pressA()) d = 'up';
          if (ouch > 0) {
            // flat as a pancake, seeing stars
            ouch -= dt;
            const f = clamp(ouch / 0.3, 0, 1);
            minu.scale.set(1 + 0.6 * Math.min(1, ouch), Math.max(0.1, 1 - Math.min(1, ouch * 2) * 0.9), 1 + 0.6 * Math.min(1, ouch));
            stars.visible = true; stars.position.set(minu.position.x, 0.75 + (1 - f) * 0.6, minu.position.z); stars.rotation.y += dt * 7;
            if (ouch <= 0) {
              stars.visible = false; minu.scale.set(1, 1, 1);
              if (lives <= 0) { k.lose(`Flattened! Out of lives on street ${street()} of ${STREETS}. Look both ways and try again!`, 'Oh no!'); }
              else { row = safeRow; from = minu.position.clone(); hopT = 0; input.clear(); }
            }
            d = null;
          }
          if (d && hopT >= 1) {
            from = minu.position.clone();
            if (d === 'up' && row < ROWS.length - 1) row++;
            if (d === 'down' && row > 0) row--;
            if (d === 'left') cx = clamp(cx - 1.2, -HALF + 1, HALF - 1);
            if (d === 'right') cx = clamp(cx + 1.2, -HALF + 1, HALF - 1);
            hopT = 0; k.play('jump');
            minu.rotation.y = d === 'up' ? Math.PI : d === 'down' ? 0 : d === 'left' ? -Math.PI / 2 : Math.PI / 2;
          }
          hopT = Math.min(1, hopT + dt * 6);
          if (hopT >= 1 && ROWS[row][0] === 's') {
            if (row > safeRow) { safeRow = row; if (row < ROWS.length - 1) { k.play('star'); k.say(row === 7 ? 'Crossing guard: "Nice and careful, chickens!"' : 'Safe on the sidewalk!', 1.6); } }
          }
          k.score(`Street ${street()} of ${STREETS} · ${'❤️'.repeat(Math.max(0, lives))}${'🖤'.repeat(Math.max(0, LIVES - lives))}${shield ? ' 🫧' : ''}${corn ? ` · 🌽${corn}` : ''}`);
          slowT -= dt;
          // power-ups
          if (hopT >= 1 && ouch <= 0) for (const p of pups) {
            if (!p.got && p.row === row && Math.abs(p.x - cx) < 0.7) {
              p.got = true; p.m.visible = false; k.play('deliver');
              if (p.kind === 'corn') { corn++; k.say(`Corn! 🌽 ${corn}`, 1); }
              if (p.kind === 'shield') { shield = true; k.big('Bubble shield! 🫧<small>It takes one hit</small>', 1.2); }
              if (p.kind === 'slow') { slowT = 5; k.big('Slow-mo! ⏱️<small>Traffic slows down</small>', 1.2); }
              if (p.kind === 'life') { lives = Math.min(5, lives + 1); k.big('Extra life! ❤️', 1.2); }
            }
          }
          best = Math.max(best, row);
          // bumps
          if (hopT >= 1 && ouch <= 0) {
            for (const m of movers) {
              if (m.row === row && Math.abs(m.x - cx) < m.len / 2 + 0.3) {
                bumps++;
                if (m.crowd) {
                  k.play('boing'); k.say('Oof, a crowd of kids! Back to the sidewalk.', 1.8);
                  row = safeRow; from = minu.position.clone(); hopT = 0;
                } else if (shield) {
                  shield = false; k.play('boing'); k.big('POP! 🫧<small>The bubble saved you</small>', 1.2);
                  row = safeRow; from = minu.position.clone(); hopT = 0;
                } else {
                  lives--; ouch = 1.3; k.play('hit'); k.play('honk');
                  k.big(lives > 0 ? `SPLAT! 🥞<small>${lives} ${lives === 1 ? 'life' : 'lives'} left</small>` : 'SPLAT! 🥞<small>No lives left</small>', 1.3);
                }
                break;
              }
            }
          }
          if (row === ROWS.length - 1 && hopT >= 1 && ouch <= 0) { k.remember({ level10: { bumps, corn } }); k.win(`The chicken and the chick made it home across ${STREETS} streets${bumps ? '' : ' without a single bump'}${corn ? `, with ${corn} corn 🌽` : ''}. Jinu: "Bawk! Again! Again!"`, 'Home safe!'); }
        }
        pos.set(cx, 0, z(row));
        if (ouch <= 0) {
          minu.position.lerpVectors(from, pos, hopT);
          minu.position.y = Math.sin(hopT * Math.PI) * 0.4;
        }
        // Jinu follows a step behind, holding on
        const behind = minu.position.clone().add(new THREE.Vector3(-0.6, 0, 0.7));
        jinu.position.lerp(behind, Math.min(1, dt * 5)); jinu.position.y = Math.max(0, minu.position.y - 0.1);
        jinu.rotation.y = minu.rotation.y;
        flap(minu, hopT < 1, t); flap(jinu, hopT < 1, t + 0.3);
        bubble.visible = !!shield; if (shield) { bubble.position.set(minu.position.x, minu.position.y + 0.55, minu.position.z); bubble.scale.setScalar(1 + Math.sin(t * 4) * 0.04); }
        pups.forEach((p, j) => { if (!p.got) { p.m.position.set(p.x, 0.75 + Math.sin(t * 3 + j) * 0.12, z(p.row)); p.m.quaternion.copy(camera.quaternion); } });
        const portrait = camera.aspect < 1;
        camera.position.lerp(new THREE.Vector3(minu.position.x * 0.5, portrait ? 13 : 9, minu.position.z + (portrait ? 9 : 7.5)), Math.min(1, dt * 4));
        camera.lookAt(minu.position.x * 0.5, 0, minu.position.z - 2.5);
      },
    };
  },
});

// a round, friendly chicken (big = Minu in a chicken suit, small = Jinu the chick)
function makeChicken(chick) {
  const g = new THREE.Group();
  const body = chick ? '#ffd84a' : '#fbfaf5';
  g.add(ball(0.38, body, [0, 0.5, 0]));                                             // body
  g.add(ball(0.24, body, [0, 0.98, 0.12]));                                         // head
  g.add(box(0.12, 0.08, 0.16, '#f29a2e', [0, 0.95, 0.38]));                         // beak
  g.add(ball(0.04, '#1d1d1f', [0.11, 1.04, 0.3]), ball(0.04, '#1d1d1f', [-0.11, 1.04, 0.3]));   // eyes
  if (!chick) {
    g.add(ball(0.08, '#e23d3d', [0, 1.24, 0.1]), ball(0.07, '#e23d3d', [0, 1.22, -0.03]), ball(0.06, '#e23d3d', [0, 1.2, 0.2]));  // comb
    g.add(ball(0.05, '#e23d3d', [0, 0.84, 0.36]));                                   // wattle
    g.add(box(0.14, 0.18, 0.1, '#fbfaf5', [0, 0.62, -0.38]));                        // tail
  }
  const wings = [-1, 1].map((sx) => { const w = new THREE.Group(); w.position.set(sx * 0.36, 0.62, 0); const f = ball(0.2, body, [sx * 0.05, -0.12, 0]); f.scale.set(0.45, 1, 0.8); w.add(f); g.add(w); return w; });
  for (const sx of [-0.13, 0.13]) g.add(cyl(0.03, 0.03, 0.18, '#f29a2e', [sx, 0.09, 0]), box(0.12, 0.03, 0.16, '#f29a2e', [sx, 0.015, 0.04]));
  g.userData.wings = wings;
  if (chick) g.scale.setScalar(0.7);
  else g.scale.setScalar(1.25);
  return g;
}

function makeMover(kind) {
  if (kind === 'bus') { const b = makeBus(); b.scale.setScalar(3.6); return b; }
  const g = new THREE.Group();
  if (kind === 'car') {
    const c = ['#3d7fd9', '#e85d5d', '#f2f2f2', '#5fa86a'][Math.floor(Math.random() * 4)];
    g.add(box(2, 0.6, 1.1, c, [0, 0.45, 0], { rough: 0.3 }), box(1.1, 0.45, 1, '#2a2d38', [-0.1, 0.95, 0]));
    for (const [x, zz] of [[-0.65, 0.5], [0.65, 0.5], [-0.65, -0.5], [0.65, -0.5]]) { const w = cyl(0.22, 0.22, 0.15, '#1d1d1f', [x, 0.22, zz]); w.rotation.x = Math.PI / 2; g.add(w); }
  } else {
    for (const x of [-0.45, 0.45]) { const w = cyl(0.35, 0.35, 0.06, '#1d1d1f', [x, 0.35, 0]); w.rotation.x = Math.PI / 2; g.add(w); }
    g.add(box(0.9, 0.06, 0.06, '#e85d5d', [0, 0.6, 0]));
    const rider = cast.kid('#ffd23f', { scale: 0.85 }); rider.position.set(0, 0.2, 0); rider.rotation.y = Math.PI / 2; g.add(rider);
  }
  return g;
}
