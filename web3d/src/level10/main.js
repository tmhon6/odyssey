// Level 10: Wandering Rocks, 3 pm. The bell rings and the whole town moves at once: kids running for
// their rides, scooters, the school band's parade, dogs on long leashes, balls from the park, cars at
// the crossings. Minu has to walk Jinu home holding his hand. Jinu is five, and he collects shiny
// rocks, so he keeps pulling toward every sparkly pebble he sees.
// The hand is the game: hold it tight (A) and nothing can come between them, but Minu walks slower
// and Jinu can't reach any rocks. Let go a little and Jinu wanders off to grab them, but then a
// runner, a scooter or a swinging leash can pass right between their hands and split them up. Bumping
// into something, or being split up, costs a heart (a cartoon bonk with stars); with 3 hearts gone
// it's Try again. Crossing guards at the two road crossings say when it's safe to walk.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, clamp, audio } from '../kit/kit.js';
import { makeDog, animateDog } from '../cast.js';
import { buildTown, makeSchool } from '../level4/town.js';
import { END, HALF_W, LINK, HELD, LIVES, MOVERS, CROSSINGS, ROCKS, HEART, moverAt, parts, tether, hitTest, leashTest, crossingAt, ICEPOP, STICKY, stars } from './walk.js';

const Z0 = 76;                         // the walk is centred on the world's middle (the sky dome)
const Z = (d) => Z0 - d;               // d along the walk -> world z
const ROAD_W = 10;

audio.addSounds(({ tone, noise }) => ({
  whistle: (t) => { for (const k of [0, 0.22]) { tone(2900, t + k, 0.16, { type: 'sine', vol: 0.18 }); tone(3100, t + k + 0.02, 0.12, { type: 'sine', vol: 0.08 }); } },
  drum: (t) => { tone(90, t, 0.12, { type: 'sine', slide: -30, vol: 0.28 }); noise(t, 0.05, 0.08); },
  rock: (t) => { tone(1760, t, 0.05, { type: 'triangle', vol: 0.18 }); tone(2637, t + 0.05, 0.12, { type: 'triangle', vol: 0.16 }); },
}));

level({
  n: 10,
  intro: 'The bell rings, and the whole town is on the move at once! Minu has to walk Jinu home, holding his hand. But Jinu collects shiny rocks 🪨, and he keeps pulling toward every sparkly one he sees.',
  how: [
    'Drag on the left (or WASD / arrows) to walk. Jinu holds your hand and follows.',
    'Let him wander a little and he grabs the shiny rocks 🪨 for his collection.',
    'Hold <b>HOLD</b> (Space) to keep him tight at your side. Nothing can get between you, but you walk slower and he can\'t reach the rocks.',
    'Runners, scooters, the band, balls and dog leashes are everywhere. If one bumps you, or comes between your hands, you lose a heart ❤️. Lose all 3 and you try again. At the roads, wait for the crossing guard to say WALK.',
    '🍦 Stop at the ice-pop cart on the way! Sticky hands stay stuck together for a while, without slowing you down.',
  ],
  a: 'HOLD',
  setup(k) {
    const { scene, camera, input } = k;

    // -- the street home: closed to cars at going-home time, houses and trees on both sides --
    const curve = new THREE.CatmullRomCurve3([[0, Z(-30)], [0, Z(END + 2)]].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const samples = curve.getSpacedPoints(240);
    const spots = [];
    for (let i = 0; i < 30; i++) {
      const d = -4 + i * 6.2;
      for (const s of [-1, 1]) {
        if (CROSSINGS.some((c) => d > c.d0 - 5 && d < c.d1 + 5)) continue;
        if (d > END - 6 && d < END + 10) continue;
        const house = (i + (s > 0 ? 1 : 0)) % 2 === 0 && d > 6;
        spots.push({ kind: house ? 'house' : 'tree', x: s * (house ? 14 : 9.6 + (i % 3) * 0.6), z: Z(d), i: i * 2 + (s > 0 ? 1 : 0), face: s > 0 ? -Math.PI / 2 : Math.PI / 2 });
      }
    }
    const town = buildTown({ scene, renderer: k.stage.renderer, curve, samples, ROAD_W, spots });
    town.setQuality(k.stage.quality);

    // the school behind, where the walk starts
    const sign = textPlane('LANTERN HILL SCHOOL', { w: 9, h: 1.2, bg: '#1f3a5a', fg: '#ffe7a8', px: 512, font: 'bold 84px Georgia, serif' });
    const school = makeSchool(ROAD_W, sign);
    school.position.set(0, 0, Z(-6)); school.rotation.y = Math.PI;
    scene.add(school);
    const shut = textPlane('SCHOOL STREET\nno cars 3 to 4 pm', { w: 2.6, h: 1.1, bg: '#ffffff', fg: '#c0392b', font: 'bold 64px Trebuchet MS, sans-serif' });
    shut.position.set(-6.2, 2.3, Z(4)); scene.add(shut, cyl(0.05, 0.05, 2.4, '#7a8088', [-6.2, 1.2, Z(4) - 0.05], { metal: 0.7, rough: 0.35 }));

    // the two road crossings: a strip of street across the walk, zebra stripes, cars and a guard
    const cars = [], guards = [];
    const CAR_COLS = ['#3d6fb0', '#b8352f', '#e9e6df', '#4d7a52', '#2d2f36', '#c9a040'];
    CROSSINGS.forEach((c, ci) => {
      const mid = (c.d0 + c.d1) / 2, wid = c.d1 - c.d0;
      scene.add(box(90, 0.04, wid, '#3c3e43', [0, 0.06, Z(mid)], { rough: 0.92, shadow: false }));
      for (let x = -6; x <= 6.01; x += 1.1) scene.add(box(0.55, 0.012, wid - 1, '#efede6', [x, 0.085, Z(mid)], { rough: 0.8, shadow: false }));
      for (const s of [-1, 1]) scene.add(box(90, 0.02, 0.12, '#efede6', [0, 0.08, Z(mid) + s * (wid / 2 - 0.15)], { shadow: false }));
      const st = textPlane(c.name, { w: 2.4, h: 0.55, bg: '#2f7d4f', fg: '#ffffff' });
      st.position.set(7.4, 2.8, Z(c.d0 - 0.6)); scene.add(st, cyl(0.06, 0.06, 2.8, '#7a8088', [7.4, 1.4, Z(c.d0 - 0.6) - 0.05], { metal: 0.7, rough: 0.35 }));
      c.lanes.forEach((ld, li) => {
        const dir = li === 0 ? 1 : -1;
        for (let j = 0; j < 2; j++) {
          const car = makeCar(CAR_COLS[(ci * 4 + li * 2 + j) % CAR_COLS.length]);
          car.rotation.y = dir > 0 ? Math.PI / 2 : -Math.PI / 2;
          scene.add(car);
          cars.push({ obj: car, c, d: ld, dir, x: -dir * (10 + j * 22), speed: 7 + j });
        }
      });
      // the crossing guard (a grown-up in a bright vest) with her stop sign, and a little WALK / WAIT board
      const guard = cast.kid('#ff8a2a', { scale: 1.35, hair: '#5a3a24', pants: '#2c3140' });
      guard.position.set(-7.4, 0, Z(c.d0 - 0.4)); guard.rotation.y = Math.PI / 2; scene.add(guard);
      const pole = new THREE.Group();
      pole.add(cyl(0.025, 0.025, 1.3, '#d0d0d0', [0, 0.65, 0]));
      const plate = cyl(0.33, 0.33, 0.04, '#d33a32', [0, 1.4, 0], { seg: 8 }); plate.rotation.x = Math.PI / 2; pole.add(plate);
      const stopTxt = textPlane('STOP', { w: 0.5, h: 0.2, bg: '#d33a32', fg: '#ffffff', font: 'bold 120px Trebuchet MS, sans-serif' }); stopTxt.position.set(0, 1.4, 0.03); pole.add(stopTxt);
      pole.position.set(0.32, 0.5, 0.1); guard.add(pole);
      const board = textPlane('WAIT ✋', { w: 1.5, h: 0.6, bg: '#1f2340', fg: '#ff9d6b', font: 'bold 96px Trebuchet MS, sans-serif' });
      board.position.set(-6.4, 2.5, Z(c.d0 - 0.7)); scene.add(board, cyl(0.04, 0.04, 2.2, '#5a5f68', [-6.4, 1.1, Z(c.d0 - 0.7) - 0.05]));
      guards.push({ c, guard, pole, board, phase: 'cars', t: 2 + ci, said: 0 });
    });

    // -- everything that moves on its own --
    const KID_SHIRTS = ['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0', '#5fa8d3', '#e5989b', '#c9ada7', '#7bc47f'];
    const things = [];
    MOVERS.forEach((m, mi) => {
      for (let i = 0; i < parts(m); i++) {
        let obj, extra = null;
        if (m.look === 'kid') {
          obj = cast.kid(KID_SHIRTS[(mi * 3 + i) % KID_SHIRTS.length], { scale: 0.78 + ((mi + i) % 3) * 0.06, hair: ['#2a1d16', '#6b4a2a', '#c98e4a'][(mi + i) % 3] });
          obj.add(box(0.3, 0.36, 0.16, ['#3d5a80', '#d94f3d', '#5f8a56', '#e0a43a'][(mi + i) % 4], [0, 0.98, -0.2], { rough: 0.6 }));   // backpack
          obj.rotation.y = m.v > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else if (m.look === 'band') {
          obj = cast.kid('#7a1f2a', { scale: 0.9, pants: '#f1ede4', hair: '#2a1d16' });
          obj.add(cyl(0.15, 0.17, 0.2, '#f1ede4', [0, 1.62, 0], { seg: 16 }), ball(0.05, '#e0b84a', [0, 1.75, 0.05]));   // tall band hat
          if (i % 3 === 0) { const dr = cyl(0.2, 0.2, 0.2, '#f4f1ea', [0, 0.75, 0.22], { seg: 18 }); dr.rotation.x = Math.PI / 2; obj.add(dr, cyl(0.205, 0.205, 0.04, '#3a5a8a', [0, 0.75, 0.22])); }
          else { const horn = cyl(0.03, 0.09, 0.5, mat('#e0b84a', { rough: 0.25, metal: 0.9 }), [0.08, 1.22, 0.3]); horn.rotation.x = Math.PI / 2 - 0.2; obj.add(horn); }
          obj.rotation.y = m.v > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else if (m.look === 'scooter' || m.look === 'bike') {
          obj = new THREE.Group();
          const rider = cast.kid(KID_SHIRTS[(mi * 2 + 3) % KID_SHIRTS.length], { scale: 0.82 });
          if (m.look === 'scooter') {
            obj.add(box(0.16, 0.04, 0.7, '#2b2d33', [0, 0.1, 0]), cyl(0.02, 0.02, 0.82, '#c0c4cc', [0, 0.5, 0.3], { metal: 0.8, rough: 0.3 }), box(0.42, 0.03, 0.03, '#2b2d33', [0, 0.9, 0.3]));
            for (const z of [-0.32, 0.32]) { const w = cyl(0.07, 0.07, 0.05, '#5fd0ff', [0, 0.07, z]); w.rotation.z = Math.PI / 2; obj.add(w); }
            rider.position.set(0, 0.12, -0.08);
          } else {
            for (const z of [-0.45, 0.45]) { const w = cyl(0.33, 0.33, 0.05, '#1d1d1f', [0, 0.34, z]); w.rotation.z = Math.PI / 2; obj.add(w); }
            obj.add(box(0.06, 0.06, 0.9, '#d94f3d', [0, 0.6, 0]));
            rider.position.set(0, 0.18, -0.05);
          }
          obj.add(rider); extra = rider;
          obj.add(ball(0.13, '#e8e8e8', [0, 1.55 + rider.position.y, -0.08]));   // helmet
        } else if (m.look === 'ball') {
          obj = new THREE.Group();
          obj.add(ball(0.3, mat('#f4f4f0', { rough: 0.5 }), [0, 0, 0]));
          for (const [a, b] of [[0, 0], [1.2, 0.6], [2.4, -0.4], [3.6, 0.9], [4.8, -0.9]]) { const p = ball(0.1, '#1d1d1f', [Math.cos(a) * Math.cos(b) * 0.25, Math.sin(b) * 0.25, Math.sin(a) * Math.cos(b) * 0.25], { shadow: false }); obj.add(p); }
          obj.userData.spinner = true;
        } else {
          obj = makeDog(); obj.scale.setScalar(0.85);
          const walker = cast.kid('#6c7a89', { scale: 1.35, hair: '#8a8a8a', pants: '#3a3f55' });
          scene.add(walker);
          const leash = cyl(0.012, 0.012, 1, '#c8262b', [0, 0, 0], { shadow: false });
          scene.add(leash);
          extra = { walker, leash };
        }
        scene.add(obj);
        things.push({ m, i, obj, extra, last: null });
      }
    });

    // -- Jinu's shiny rocks, and a heart --
    const rockGeo = new THREE.IcosahedronGeometry(0.2, 1);
    const rocks = new THREE.InstancedMesh(rockGeo, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.18, metalness: 0.25, emissive: '#ffffff', emissiveIntensity: 0.12 }), ROCKS.length);
    const ROCK_COLS = ['#9fd7ff', '#ffb3c7', '#c7b3ff', '#ffe08a', '#a8f0c8', '#f2f2f2'];
    ROCKS.forEach((_, i) => rocks.setColorAt(i, new THREE.Color(ROCK_COLS[i % ROCK_COLS.length])));
    rocks.castShadow = true;
    scene.add(rocks);
    const glints = ROCKS.map((r) => { const g = textPlane('✨', { w: 0.7, h: 0.7, bg: 'transparent', font: 'bold 360px sans-serif' }); scene.add(g); return g; });
    // the ice-pop cart on the pavement: a little cart with a striped umbrella
    const cart = new THREE.Group();
    cart.add(box(1.3, 0.8, 0.8, '#f4f4f0', [0, 0.65, 0], { rough: 0.5 }));
    cart.add(box(1.32, 0.18, 0.82, '#5fb3c9', [0, 0.95, 0]));
    for (const sx of [-0.5, 0.5]) cart.add(cyl(0.18, 0.18, 0.08, '#333', [sx, 0.18, 0.42]).rotateX(Math.PI / 2));
    cart.add(cyl(0.025, 0.025, 1.4, '#888', [0, 1.6, 0]));
    const umb = new THREE.Mesh(new THREE.ConeGeometry(1.1, 0.45, 12, 1, true), mat('#ff7aa8', { rough: 0.7 })); umb.material.side = THREE.DoubleSide; umb.position.y = 2.35; cart.add(umb);
    const popSign = textPlane('ICE POPS 🍦', { w: 1.2, h: 0.3, bg: '#ffd23f', fg: '#7a2f35', font: 'bold 64px Trebuchet MS, sans-serif' }); popSign.position.set(0, 0.7, 0.41); cart.add(popSign);
    cart.position.set(ICEPOP.x, 0, Z(ICEPOP.d)); cart.rotation.y = Math.PI / 2;
    scene.add(cart);
    // the ice pops in the brothers' free hands
    const popGeo = new THREE.BoxGeometry(0.07, 0.16, 0.035);
    const icepops = [['#ff5a7a', 0.18], ['#5ab0ff', 0.16]].map(([c]) => { const m = new THREE.Mesh(popGeo, mat(c, { rough: 0.3 })); m.visible = false; scene.add(m); return m; });
    const heart = textPlane('❤️', { w: 0.8, h: 0.8, bg: 'transparent', font: 'bold 360px sans-serif' });
    scene.add(heart);

    // -- home, at the end of the walk: a little house with a gate and a mat --
    const home = makeHome(); home.position.set(0, 0, Z(END + 7)); scene.add(home);

    // -- the brothers, and the hand between them --
    const minu = cast.minu(), jinu = cast.jinu();
    scene.add(minu, jinu);
    const armMat = new THREE.MeshStandardMaterial({ color: '#ffd36b', emissive: '#ffb22e', emissiveIntensity: 0.6, transparent: true, opacity: 0.0, roughness: 0.6 });
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 8), armMat);
    arm.castShadow = false; scene.add(arm);
    const stars = new THREE.Group();
    for (let q = 0; q < 5; q++) stars.add(ball(0.08, mat('#ffd23f', { emissive: '#ffd23f', glow: 1.3 }), [Math.cos(q * Math.PI * 0.4) * 0.38, 0, Math.sin(q * Math.PI * 0.4) * 0.38], { shadow: false }));
    stars.visible = false; scene.add(stars);

    // state
    const M = { x: 0, d: 0 }, J = { x: -0.8, d: -0.4 };
    let lives, got, together, held, stunT, safeT, bonked, wantRock, sayT, slips, bumps, heartGot, done, best, speedNow, popGot, stickyT;
    const gotRock = new Array(ROCKS.length).fill(false);
    const v3 = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), dummy = new THREE.Object3D();

    function reset() {
      M.x = 0; M.d = 0; J.x = -0.8; J.d = -0.4;
      lives = LIVES; got = 0; together = true; held = false; stunT = 0; safeT = 0; bonked = null; wantRock = -1; sayT = 0; slips = 0; bumps = 0; heartGot = false; done = false; best = 0; speedNow = 0; popGot = false; stickyT = 0;
      gotRock.fill(false);
      for (const g of guards) { g.phase = 'cars'; g.t = 2 + CROSSINGS.indexOf(g.c); }
      ROCKS.forEach((r, i) => { dummy.position.set(r.x, 0.2, Z(r.d)); dummy.rotation.set(i, i * 2, 0); dummy.scale.setScalar(1); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); glints[i].visible = true; });
      rocks.instanceMatrix.needsUpdate = true;
      heart.visible = true;
      minu.position.set(M.x, 0, Z(M.d)); jinu.position.set(J.x, 0, Z(J.d)); minu.rotation.y = jinu.rotation.y = Math.PI;
      stars.visible = false;
      k.goal('Walk Jinu home 🏠');
      hud();
    }
    function hud() {
      k.score(`${'❤️'.repeat(Math.max(0, lives))}${'🖤'.repeat(Math.max(0, LIVES - lives))} · 🪨 ${got} / ${ROCKS.length} · 🏠 ${Math.round(clamp(M.d / END, 0, 1) * 100)}%`);
    }
    function ouch(who, why) {
      lives--; safeT = 2.2; bonked = who === 'jinu' ? jinu : minu; stunT = 0.9;
      k.play('hit');
      if (why === 'split') {
        slips++; together = false;
        // the runner pushes them apart; Jinu ends up standing where he was, waving
        k.big(`Hands apart! 👐<small>${lives > 0 ? `${lives} ${lives === 1 ? 'heart' : 'hearts'} left. Go get Jinu!` : 'No hearts left'}</small>`, 1.6);
        k.say('Jinu: "Minu! Wait for me!"', 2.2);
      } else {
        bumps++;
        k.big(`BONK! 💫<small>${lives > 0 ? `${lives} ${lives === 1 ? 'heart' : 'hearts'} left` : 'No hearts left'}</small>`, 1.4);
        // knocked back a step, toward school
        const b = who === 'jinu' ? J : M;
        b.d = Math.max(0, b.d - 1.1);
      }
      if (lives <= 0) {
        k.lose(`Out of hearts ${Math.round(M.d / END * 100)}% of the way home, with ${got} shiny ${got === 1 ? 'rock' : 'rocks'}. Hold Jinu's hand tight when things rush by, and try again!`, 'Oh no!');
      }
      hud();
    }

    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        town.setQuality(k.stage.quality);
        town.animate(t);
        const fl = school.userData.flag; fl.rotation.y = Math.sin(t * 2.3) * 0.25;

        // the movers (they keep going on the title card too, so the town looks busy)
        for (const th of things) {
          const p = moverAt(th.m, t, th.i);
          th.obj.position.set(p.x, 0, Z(p.d));
          th.p = p;
          if (th.m.look === 'kid' || th.m.look === 'band') animateKid(th.obj, dt, true, null, t + th.i, { speed: th.m.look === 'band' ? 1.6 : 3.2 });
          else if (th.m.look === 'ball') { th.obj.position.y = 0.3; th.obj.rotation.z -= th.m.v * dt / 0.3; }
          else if (th.m.look === 'dog') {
            const a = th.m.phase + th.m.w * t;
            th.obj.rotation.y = Math.atan2(-Math.sin(a) * Math.sign(th.m.w), Math.cos(a) * Math.sign(th.m.w)) ;
            animateDog(th.obj, 'run', dt, t);
            const w = th.extra.walker;
            w.position.set(p.hx, 0, Z(p.hd)); w.lookAt(p.x, 0, Z(p.d));
            animateKid(w, dt, false, null, t);
            // the leash from the walker's hand to the collar
            const a0 = new THREE.Vector3(p.hx, 1.05, Z(p.hd)), a1 = new THREE.Vector3(p.x, 0.62, Z(p.d));
            const L = th.extra.leash; L.position.copy(a0).add(a1).multiplyScalar(0.5); L.scale.set(1, a0.distanceTo(a1), 1); L.quaternion.setFromUnitVectors(up, v3.copy(a1).sub(a0).normalize());
          } else if (th.extra) animateKid(th.extra, dt, false, null, t);
          if (th.m.kind === 'along') { const e = Math.min(1, (p.d - th.m.d0) / 1.2, (th.m.d1 - p.d) / 1.2); th.obj.scale.setScalar(Math.max(0.01, e)); }
        }
        bandBeat(t);

        // the crossings: cars drive until the guard stops them, then the guard says WALK
        for (const g of guards) {
          g.t -= dt;
          const inside = crossingAt(M.d) === g.c || crossingAt(J.d) === g.c;
          const near = Math.abs((g.c.d0 + g.c.d1) / 2 - M.d) < 12;
          if (g.phase === 'cars' && g.t <= 0) { g.phase = 'stopping'; g.t = 0.5; }
          else if (g.phase === 'stopping') {
            const clear = !cars.some((c) => c.c === g.c && Math.abs(c.x) < 7.6);
            if (clear && g.t <= 0) { g.phase = 'walk'; g.t = 6.5; g.board.userData.setText('WALK 🚶'); if (near && run) { k.play('whistle'); k.say('Crossing guard: "Okay, walk now!"', 1.8); } }
          } else if (g.phase === 'walk' && g.t <= 0 && !inside) { g.phase = 'cars'; g.t = 4.5; g.board.userData.setText('WAIT ✋'); }
          g.pole.rotation.z += ((g.phase === 'walk' ? -1.3 : 0) - g.pole.rotation.z) * Math.min(1, dt * 6);
          animateKid(g.guard, dt, false, null, t);
          g.said -= dt;
        }
        for (const c of cars) {
          const g = guards.find((q) => q.c === c.c);
          let nx = c.x + c.dir * c.speed * dt;
          const before = c.dir * c.x < -7.6;       // still coming up to the crossing
          if (g.phase !== 'cars' && before && c.dir * nx > -7.6 - 2.2) nx = c.x;          // stop at the line
          const ahead = cars.find((o) => o !== c && o.c === c.c && o.d === c.d && c.dir * (o.x - c.x) > 0 && c.dir * (o.x - c.x) < 4.6);
          if (ahead) nx = c.x;
          c.x = nx;
          if (c.dir * c.x > 40) c.x -= c.dir * 80;
          c.obj.position.set(c.x, 0, Z(c.d));
        }

        if (run && !done) {
          // -- Minu walks (slower while holding Jinu tight, and not at all for a moment after a bonk) --
          stickyT -= dt;
          const sticky = together && stickyT > 0;
          held = together && (input.aHeld || sticky);
          stunT -= dt; safeT -= dt;
          // the ice-pop cart
          if (!popGot && Math.hypot(ICEPOP.x - M.x, ICEPOP.d - M.d) < 1.6) {
            popGot = true; stickyT = STICKY; k.play('deliver');
            k.big('🍦 Ice pops!<small>Sticky hands: stuck together for a while!</small>', 1.6);
            k.say('Jinu: "Mmm, cherry! Ew, my hand is all sticky. Now we\'re glued!"', 2.6);
          }
          if (popGot && stickyT <= 0 && stickyT > -dt * 1.5) k.say('The sticky hands come unstuck.', 1.4);
          let vx = input.x, vy = input.y;
          const len = Math.hypot(vx, vy);
          if (len > 1) { vx /= len; vy /= len; }
          const speed = stunT > 0 ? 0 : held && !sticky ? 2.5 : 3.4;
          M.x = clamp(M.x + vx * speed * dt, -HALF_W, HALF_W);
          M.d = clamp(M.d - vy * speed * dt, -1, END + 1);
          speedNow = Math.hypot(vx, vy) * speed;
          if (speedNow > 0.2) minu.rotation.y = Math.atan2(vx, vy);

          // -- Jinu: right at Minu's side, or off after the nearest shiny rock --
          if (together) {
            wantRock = -1;
            if (!held) {
              let bd = 4.2;
              ROCKS.forEach((r, i) => { if (!gotRock[i] && !crossingAt(r.d)) { const dd = Math.hypot(r.x - J.x, r.d - J.d); if (dd < bd) { bd = dd; wantRock = i; } } });
            }
            const side = { x: M.x - 0.75, d: M.d - 0.15 };
            const tgt = wantRock >= 0 ? ROCKS[wantRock] : side;
            const dx = tgt.x - J.x, dd = tgt.d - J.d, dl = Math.hypot(dx, dd);
            const js = held ? 5 : wantRock >= 0 ? 2.6 : 3.6;
            if (dl > 0.05) { const s = Math.min(dl, js * dt) / dl; J.x += dx * s; J.d += dd * s; jinu.rotation.y = Math.atan2(dx, -dd); }
            J.x = clamp(J.x, -HALF_W, HALF_W);
            tether(M, J, held ? HELD : LINK);
            if (wantRock >= 0 && sayT <= 0) { k.say(['Jinu: "Ooh, a shiny one!"', 'Jinu: "Minu, look! A sparkly rock!"', 'Jinu: "That one\'s for my collection!"'][got % 3], 1.6); sayT = 5; }
            // picked up?
            ROCKS.forEach((r, i) => {
              if (!gotRock[i] && Math.hypot(r.x - J.x, r.d - J.d) < 0.45) {
                gotRock[i] = true; got++; k.play('rock'); k.big(`✨ ${got} ✨<small>shiny ${got === 1 ? 'rock' : 'rocks'}</small>`, 0.9);
                dummy.position.set(0, -10, 0); dummy.scale.setScalar(0); dummy.updateMatrix(); rocks.setMatrixAt(i, dummy.matrix); rocks.instanceMatrix.needsUpdate = true; glints[i].visible = false;
                hud();
              }
            });
          } else if (Math.hypot(M.x - J.x, M.d - J.d) < 1.0) {
            together = true; k.play('star'); k.say('Minu: "Got you! Hold on tight."', 1.6);
          }
          sayT -= dt;

          // -- the crossings: the guard won't let them step out until it's WALK --
          for (const g of guards) {
            if (g.phase === 'walk') continue;
            for (const b of [M, J]) {
              if (b.d > g.c.d0 - 0.3 && b.d < g.c.d0 + 1.5) {
                b.d = g.c.d0 - 0.3;
                if (g.said <= 0) { g.said = 3; k.play('whistle'); k.say('Crossing guard: "Wait for my sign, please!"', 2); }
              }
            }
          }
          // the heart
          if (!heartGot && (Math.hypot(HEART.x - M.x, HEART.d - M.d) < 0.7 || Math.hypot(HEART.x - J.x, HEART.d - J.d) < 0.6)) {
            heartGot = true; heart.visible = false; k.play('deliver');
            if (lives < LIVES) { lives++; k.big('Extra heart! ❤️', 1.2); } else k.big('Full of hearts! ❤️', 1.2);
            hud();
          }

          // -- bumps, and things coming between their hands --
          if (safeT <= 0 && lives > 0) {
            for (const th of things) {
              const p = th.p;
              if (Math.abs(p.d - M.d) > 5 && Math.abs(p.d - J.d) > 5) continue;
              if (th.m.kind === 'along' && th.obj.scale.x < 0.5) continue;
              let hit = hitTest(p, th.m.r, M, J, together);
              if (!hit && th.m.kind === 'leash') hit = leashTest(p, M, J, together);
              if (!hit && !together && hitTest(p, th.m.r, M, { x: 99, d: 99 }, false)) hit = 'minu';
              if (hit === 'jinu' && !together) hit = null;   // while apart, Jinu stands still by the side and waits
              if (hit) { ouch(hit, hit); break; }
            }
            for (const c of cars) {
              if (lives <= 0) break;
              for (const [who, b] of [['minu', M], ['jinu', J]]) {
                if (Math.abs(c.d - b.d) < 0.9 && Math.abs(c.x - b.x) < 1.3) { ouch(who, 'car'); break; }
              }
            }
          }
          if (M.d > best + 1) { best = M.d; hud(); }

          // -- home! --
          if (M.d >= END && together && lives > 0) {
            done = true;
            const all = got === ROCKS.length;
            const st = stars({ rocks: got, lost: slips + bumps });
            k.remember({ level10: { rocks: got, slips, bumps, stars: st } });
            k.win(`Minu walked Jinu all the way home${slips ? '' : ' without letting go once'}. Jinu found ${got} of ${ROCKS.length} shiny rocks${all ? ', every single one' : ''} 🪨 and lines them up on the step. Jinu: "This one's for you, Minu."${popGot ? ' (Their hands are still a little sticky.)' : ''}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Home safe!');
          } else if (M.d >= END && !together && sayT <= 0) { k.say('Wait, where\'s Jinu? Go back and get him!', 2); sayT = 3; }
        }

        // -- the picture --
        minu.position.x += (M.x - minu.position.x) * Math.min(1, dt * 14);
        minu.position.z += (Z(M.d) - minu.position.z) * Math.min(1, dt * 14);
        const jv = Math.hypot(J.x - jinu.position.x, Z(J.d) - jinu.position.z) / Math.max(dt, 1e-3);
        jinu.position.x += (J.x - jinu.position.x) * Math.min(1, dt * 14);
        jinu.position.z += (Z(J.d) - jinu.position.z) * Math.min(1, dt * 14);
        animateKid(minu, dt, speedNow > 0.2, null, t, { speed: speedNow });
        animateKid(jinu, dt, jv > 0.3 && together, together ? null : 'cheer', t, { speed: Math.min(4, jv) });
        if (!together) jinu.rotation.y = Math.atan2(M.x - J.x, -(M.d - J.d));
        // the hand: a warm line between them that shows how far it's stretched
        const ha = new THREE.Vector3(minu.position.x, 0.78, minu.position.z), hb = new THREE.Vector3(jinu.position.x, 0.66, jinu.position.z);
        const span = Math.hypot(M.x - J.x, M.d - J.d);
        arm.visible = together;
        if (together) {
          arm.position.copy(ha).add(hb).multiplyScalar(0.5); arm.scale.set(held ? 1.6 : 1, Math.max(0.01, ha.distanceTo(hb)), held ? 1.6 : 1);
          arm.quaternion.setFromUnitVectors(up, v3.copy(hb).sub(ha).normalize());
          const s = clamp((span - 0.9) / (LINK - 0.9), 0, 1);
          armMat.opacity = 0.35 + 0.6 * s;
          armMat.color.set(s > 0.8 ? '#ff7a4a' : held ? '#8fe0ff' : '#ffd36b');
          armMat.emissive.set(s > 0.8 ? '#ff5a2a' : held ? '#4ac0ff' : '#ffb22e');
        }
        // a bonk: flattened for a moment, with stars going round
        if (bonked && safeT > 1.2) {
          const f = (safeT - 1.2);
          bonked.scale.y = bonked === jinu ? 0.86 * (1 - 0.5 * f) : 1 - 0.5 * f;
          stars.visible = true; stars.position.set(bonked.position.x, bonked === jinu ? 1.3 : 1.55, bonked.position.z); stars.rotation.y += dt * 7;
        } else if (bonked) { minu.scale.y = 1; jinu.scale.y = 0.86; stars.visible = false; bonked = null; }
        // rocks twinkle; the heart bobs
        ROCKS.forEach((r, i) => { if (!gotRock[i]) { glints[i].position.set(r.x, 0.45 + Math.sin(t * 3 + i) * 0.08, Z(r.d)); glints[i].quaternion.copy(camera.quaternion); const s = 0.6 + 0.4 * Math.max(0, Math.sin(t * 2.4 + i * 1.7)); glints[i].scale.setScalar(s); } });
        // ice pops in their hands while they last
        icepops.forEach((m, i) => {
          m.visible = popGot && stickyT > -20;
          if (!m.visible) return;
          const who = i ? jinu : minu;
          m.position.set(who.position.x + (i ? -0.32 : 0.32), (i ? 0.75 : 0.9) + Math.sin(t * 3 + i) * 0.02, who.position.z);
        });
        if (heart.visible) { heart.position.set(HEART.x, 0.8 + Math.sin(t * 2.5) * 0.1, Z(HEART.d)); heart.quaternion.copy(camera.quaternion); }

        // the camera: behind and above, looking up the street toward home
        const portrait = camera.aspect < 1;
        const cx = minu.position.x * 0.55;
        const want = new THREE.Vector3(cx, portrait ? 10.5 : 7.2, minu.position.z + (portrait ? 9.5 : 8.6));
        camera.position.lerp(want, Math.min(1, dt * 3));
        camera.lookAt(cx, 0.4, minu.position.z - (portrait ? 5.5 : 4.5));
        town.follow(minu.position.x, minu.position.z - 3);
      },
      // ?shots helpers
      put: (x, d) => { M.x = x; M.d = d; J.x = x - 0.8; J.d = d - 0.2; minu.position.set(M.x, 0, Z(M.d)); jinu.position.set(J.x, 0, Z(J.d)); camera.position.set(x * 0.55, 8, Z(d) + 9); },
      state: () => ({ M: { ...M }, J: { ...J }, lives, got, together, held }),
    };

    function bandBeat(t) {
      // a drum beat from the band when Minu is near the parade
      const near = MOVERS.some((m) => m.look === 'band' && Math.abs(m.d - M.d) < 9);
      const beat = Math.floor(t * 2.2);
      if (near && beat !== bandBeat.last && k.mode() === 'play') { bandBeat.last = beat; k.play('drum'); }
    }
  },
});

// a small family car, side on (front toward +x)
function makeCar(color) {
  const g = new THREE.Group();
  const paint = mat(color, { rough: 0.28, metal: 0.35 });
  g.add(box(2.6, 0.62, 1.35, paint, [0, 0.52, 0]));
  g.add(box(1.4, 0.5, 1.22, paint, [-0.15, 1.05, 0]));
  g.add(box(1.32, 0.4, 1.24, mat('#26303a', { rough: 0.08, metal: 0.3 }), [-0.15, 1.06, 0], { shadow: false }));
  g.add(box(0.06, 0.16, 0.3, mat('#fff6d0', { emissive: '#fff2c0', glow: 0.8 }), [1.3, 0.62, 0.42], { shadow: false }), box(0.06, 0.16, 0.3, mat('#fff6d0', { emissive: '#fff2c0', glow: 0.8 }), [1.3, 0.62, -0.42], { shadow: false }));
  g.add(box(0.06, 0.14, 0.26, mat('#c0281f', { emissive: '#a01810', glow: 0.6 }), [-1.3, 0.62, 0.45], { shadow: false }), box(0.06, 0.14, 0.26, mat('#c0281f', { emissive: '#a01810', glow: 0.6 }), [-1.3, 0.62, -0.45], { shadow: false }));
  for (const [x, z] of [[-0.85, 0.66], [0.85, 0.66], [-0.85, -0.66], [0.85, -0.66]]) { const w = cyl(0.3, 0.3, 0.2, '#1d1d1f', [x, 0.3, z]); w.rotation.x = Math.PI / 2; g.add(w); }
  return g;
}

// home: a little made-up house with a gable roof, a red door, a low gate and a welcome mat (faces +z)
function makeHome() {
  const g = new THREE.Group();
  g.add(box(7, 3.2, 5, '#efe2c8', [0, 1.6, -1], { rough: 0.85 }));
  const shape = new THREE.Shape([new THREE.Vector2(-3.1, 0), new THREE.Vector2(3.1, 0), new THREE.Vector2(0, 2.1)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: 7.6, bevelEnabled: false }), mat('#6a3a30', { rough: 0.85 }));
  roof.rotation.y = Math.PI / 2; roof.position.set(-3.8, 3.2, -1); roof.castShadow = true; g.add(roof);
  g.add(box(1.1, 2.1, 0.08, '#b8352f', [0, 1.05, 1.53], { rough: 0.5 }), box(1.4, 0.16, 0.9, '#bdb6aa', [0, 0.08, 1.95]));
  g.add(box(1.0, 0.02, 0.6, '#7a5a3a', [0, 0.17, 2.0], { shadow: false }), box(1.6, 0.04, 6, '#c9c4ba', [0, 0.03, 5.4], { rough: 0.9, shadow: false }));
  for (const sx of [-1, 1]) {
    g.add(box(1.3, 1.2, 0.06, '#2c3238', [sx * 2.1, 1.7, 1.52], { rough: 0.08 }), box(1.45, 0.1, 0.16, '#f4f1ea', [sx * 2.1, 1.05, 1.58]));
    for (let i = 0; i < 6; i++) g.add(box(0.08, 0.9, 0.08, '#f4f1ea', [sx * (1.1 + i * 0.55), 0.45, 5.2]));
    g.add(box(2.9, 0.07, 0.06, '#f4f1ea', [sx * 2.45, 0.75, 5.2]));
  }
  const mat2 = textPlane('HOME', { w: 1.6, h: 0.5, bg: '#ffd23f', fg: '#1f2340' }); mat2.position.set(0, 2.9, 1.6); g.add(mat2);
  return g;
}
