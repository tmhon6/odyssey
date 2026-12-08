// Level 8: Lestrygonians, 12:15 pm, the cafeteria. Jinu has to carry his lunch tray all the way across
// a big, loud lunchroom to the quiet window seat Bob saved for him. The lunch is a wobbly stack that
// leans like a real one: speed up, stop or turn too fast and it sways; the giant big kids' stomps shake
// it; and it gets taller (and wobblier) at every food cart. Whatever falls off, a big kid gobbles up.
// Bring at least 5 things to the window seat. Holding STEADY = two hands and slow steps.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, clamp, turnTo } from '../kit/kit.js';
import { FOODS, START, NEED, still, stepLean, shake, lean, tip, stompAt, stars } from './tray.js';

const HALF = 8, BACK = 5, END = -44;
const SEAT = { x: -3.5, z: -40.5 };
// rows of long lunch tables (with their benches), leaving gaps that wind back and forth
const TABLES = [
  [-4.6, -7, 5.2], [4.6, -7, 5.2],
  [0, -13.5, 9],
  [-5, -20, 5], [3, -20, 5],
  [1.8, -27, 9.2],
  [-4.4, -33.5, 5.4], [4.4, -33.5, 5.4],
];
const STOPS = [
  ['pizza', 6.9, -3], ['carrots', -7, -10.2], ['apple', 7, -17], ['pudding', -7, -24], ['orange', 7, -30.5], ['cookie', 6.9, -37.5],
];
// the giant big kids walk across the aisles between the rows
const GIANTS = [[-10.2, 1.5, '#c94f4f'], [-16.8, 1.9, '#5f6fc9'], [-23.6, 1.6, '#d08a2e'], [-30.4, 2.1, '#3f8f6e'], [-37, 1.4, '#8a4fc9']];

function checkerFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = (x + y) % 2 ? '#d8d1bf' : '#b9c4c0';
    g.fillRect(x * 64, y * 64, 64, 64);
    g.fillStyle = 'rgba(0,0,0,0.04)';
    for (let i = 0; i < 40; i++) g.fillRect(x * 64 + Math.random() * 64, y * 64 + Math.random() * 64, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(HALF / 2, (BACK - END) / 4);
  return tex;
}

/** Each lunch thing, made of a few simple shapes, sitting on y = 0 and about h tall. */
function makeFood(kind) {
  const g = new THREE.Group();
  const h = FOODS[kind].h;
  if (kind === 'sandwich') {
    g.add(box(0.3, 0.045, 0.22, '#e3b778', [0, 0.022, 0]), box(0.29, 0.035, 0.21, '#7cae4a', [0, 0.062, 0]), box(0.3, 0.045, 0.22, '#e3b778', [0, 0.103, 0]));
  } else if (kind === 'milk') {
    g.add(box(0.12, 0.15, 0.12, '#f6f6f2', [0, 0.075, 0]), box(0.12, 0.05, 0.085, '#4f8fd9', [0, 0.17, 0]));
  } else if (kind === 'apple') {
    g.add(ball(0.075, '#c93a35', [0, 0.075, 0], { rough: 0.35 }), cyl(0.008, 0.008, 0.05, '#5a3b22', [0, 0.16, 0]));
  } else if (kind === 'pizza') {
    const p = cyl(0.17, 0.17, 0.035, '#f2c14a', [0, 0.02, 0], { seg: 3 }); g.add(p);
    for (const [x, z] of [[0.04, 0.02], [-0.05, 0.04], [0, -0.06]]) g.add(cyl(0.025, 0.025, 0.012, '#b8402f', [x, 0.042, z]));
  } else if (kind === 'carrots') {
    g.add(cyl(0.07, 0.06, 0.1, '#f4f2ea', [0, 0.05, 0]));
    for (let i = 0; i < 5; i++) { const s = cyl(0.012, 0.012, 0.12, '#f28c28', [Math.cos(i * 1.3) * 0.03, 0.12, Math.sin(i * 1.3) * 0.03]); s.rotation.z = Math.cos(i) * 0.2; g.add(s); }
  } else if (kind === 'pudding') {
    g.add(cyl(0.07, 0.055, 0.1, '#e9e2d0', [0, 0.05, 0]), cyl(0.066, 0.066, 0.012, '#8a5a32', [0, 0.1, 0]));
  } else if (kind === 'orange') {
    g.add(ball(0.07, '#f2962b', [0, 0.07, 0], { rough: 0.6 }));
  } else {
    g.add(cyl(0.09, 0.09, 0.035, '#b07a3e', [0, 0.018, 0]));
    for (const [x, z] of [[0.03, 0.02], [-0.03, -0.02], [0.01, -0.05]]) g.add(ball(0.012, '#4a2c18', [x, 0.04, z]));
  }
  g.userData = { kind, h };
  return g;
}

level({
  n: 8,
  intro: 'Lunch time! The lunchroom is huge and LOUD, and the big kids stomp around like giants. Bob saved Jinu a quiet seat by the window. Carry the lunch tray all the way there, and pick up more food on the way. Careful: the taller the pile, the wobblier it gets!',
  how: [
    'Walk: drag on the left (or WASD / arrows). Speeding up, stopping and sharp turns make the pile sway.',
    'Hold <b>STEADY</b> (or Space): two hands, slow steps. The pile calms down.',
    'Walk past a food cart to add its food on top. The big kids\' stomps shake your tray, and anything that falls, they gobble up!',
    `Bring at least ${NEED} things to Bob's window seat.`,
  ],
  a: 'STEADY', b: null,
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#efe6d4', sun: 2.5, sunColor: '#ffe9c8', dir: [-10, 14, 5], hemi: 1.25, ground: '#b8a888', size: 12 });
    // the room: checker floor, warm walls, tall sunny windows down the left side
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, BACK - END), new THREE.MeshStandardMaterial({ map: checkerFloor(), roughness: 0.55 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, (BACK + END) / 2); floor.receiveShadow = true;
    scene.add(floor);
    const wallLen = BACK - END, midZ = (BACK + END) / 2;
    scene.add(box(0.3, 4.2, wallLen, '#e9dcc4', [HALF + 0.15, 2.1, midZ]));
    scene.add(box(HALF * 2, 4.2, 0.3, '#e9dcc4', [0, 2.1, END - 0.15]));
    scene.add(box(0.3, 0.9, wallLen, '#e9dcc4', [-HALF - 0.15, 0.45, midZ]));
    for (let z = BACK - 3; z > END; z -= 5) {
      scene.add(box(0.12, 2.6, 3.6, mat('#fff6df', { emissive: '#fff2d2', glow: 0.9 }), [-HALF - 0.2, 2.25, z], { shadow: false }));
      scene.add(box(0.3, 3.4, 1.4, '#e9dcc4', [-HALF - 0.15, 2.5, z - 2.5]));
    }
    scene.add(box(HALF * 2, 0.25, 0.4, '#c9b99c', [0, 0.12, END + 0.05]));
    const sign = textPlane('LUNCHROOM', { w: 4, h: 0.8, bg: '#2f5d7c', fg: '#fff6e0' });
    sign.position.set(HALF - 0.02, 3, -14); sign.rotation.y = -Math.PI / 2; scene.add(sign);
    // the serving counter behind Jinu, where the lunch starts
    scene.add(box(10, 1, 1, '#9fb3bd', [0, 0.5, BACK - 0.6], { metal: 0.4, rough: 0.35 }), box(10.2, 0.08, 1.2, '#cfd8dc', [0, 1.04, BACK - 0.6], { metal: 0.5, rough: 0.3 }));

    // the long tables, their benches, and kids already eating (light figures, so it stays smooth)
    const shirts = ['#d96a6a', '#6a8fd9', '#e0b33f', '#5fae7a', '#b06ad9', '#e08a4f', '#4fb0c0'];
    const eaters = [];
    let si = 0;
    for (const [x, z, w] of TABLES) {
      scene.add(box(w, 0.08, 1, '#8fb0c4', [x, 0.72, z], { rough: 0.4 }), box(w - 0.4, 0.68, 0.3, '#6c7f8a', [x, 0.34, z], { metal: 0.3 }));
      for (const s of [-1, 1]) scene.add(box(w, 0.06, 0.35, '#7d95a5', [x, 0.42, z + s * 0.85]));
      for (let i = 0; i < Math.floor(w / 1.8); i++) {
        const side = (i + si) % 2 ? 1 : -1;
        const kid = cast.kid(shirts[si++ % shirts.length], { hair: si % 3 ? '#2a1d16' : '#8a5a2b', skin: si % 4 ? '#eabf9b' : '#a8714a' });
        kid.position.set(x - w / 2 + 0.9 + i * 1.8, -0.18, z + side * 0.85);
        kid.rotation.y = side > 0 ? Math.PI : 0;
        scene.add(kid); eaters.push(kid);
        scene.add(makeFood(['sandwich', 'pizza', 'apple', 'milk'][si % 4]).translateX(kid.position.x).translateY(0.76).translateZ(z + side * 0.3));
      }
    }
    // Bob's window seat: a little round table in the sun, with Bob on it
    scene.add(cyl(0.6, 0.6, 0.06, '#c9a77a', [SEAT.x, 0.72, SEAT.z]), cyl(0.06, 0.06, 0.7, '#6c7f8a', [SEAT.x, 0.35, SEAT.z]));
    scene.add(cyl(0.28, 0.28, 0.06, '#b5523b', [SEAT.x + 0.9, 0.45, SEAT.z]), cyl(0.04, 0.04, 0.42, '#6c7f8a', [SEAT.x + 0.9, 0.21, SEAT.z]));
    const bob = cast.bob(); bob.scale.setScalar(1.3); bob.position.set(SEAT.x - 0.1, 0.75, SEAT.z - 0.15); bob.rotation.y = 0.5; scene.add(bob);
    const goalRing = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.95, 40), mat('#ffd34a', { emissive: '#ffcf3a', glow: 1.4, opacity: 0.85 }));
    goalRing.rotation.x = -Math.PI / 2; goalRing.position.set(SEAT.x + 0.9, 0.02, SEAT.z + 1); scene.add(goalRing);

    // the food carts along the walls
    const stops = STOPS.map(([kind, x, z]) => {
      const cart = new THREE.Group();
      cart.add(box(1, 0.8, 0.7, '#a7b9c2', [0, 0.45, 0], { metal: 0.4, rough: 0.35 }));
      for (const [cx, cz] of [[-0.4, -0.25], [0.4, -0.25], [-0.4, 0.25], [0.4, 0.25]]) cart.add(ball(0.06, '#333', [cx, 0.06, cz]));
      const show = makeFood(kind); show.scale.setScalar(1.6); show.position.y = 0.86; cart.add(show);
      const tag = textPlane(FOODS[kind].emoji, { w: 0.6, h: 0.6, bg: 'transparent', font: '200px sans-serif' });
      tag.position.y = 1.8; cart.add(tag);
      cart.position.set(x, 0, z);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.72, 32), mat('#7fd97a', { emissive: '#6fe06a', glow: 1.2, opacity: 0.8 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(x - Math.sign(x) * 1.1, 0.02, z);
      scene.add(cart, ring);
      return { kind, x: ring.position.x, z, cart, tag, ring, show, wait: 0 };
    });

    // the giant big kids
    const giants = GIANTS.map(([z, speed, shirt], i) => {
      const g = cast.kid(shirt, { scale: 1.75, pants: '#33384a' });
      g.position.set(i % 2 ? HALF - 1.5 : -HALF + 1.5, 0, z);
      scene.add(g);
      return { g, z, speed, dir: i % 2 ? -1 : 1, step: Math.random() * 0.5, pause: 0 };
    });
    // dust puffs under the stomps (a small pool, never added or removed)
    const puffs = Array.from({ length: 6 }, () => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.42, 24), mat('#fffaf0', { opacity: 0.55 }));
      m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m);
      return { m, t: 0 };
    });
    let puffI = 0;
    const puff = (x, z) => { const p = puffs[puffI++ % puffs.length]; p.t = 0.5; p.m.position.set(x, 0.03, z); p.m.visible = true; };

    // Jinu and his tray
    const jinu = cast.jinu();
    scene.add(jinu);
    const trayRoot = new THREE.Group(); trayRoot.scale.setScalar(1.45); scene.add(trayRoot);
    const plate = new THREE.Group(); trayRoot.add(plate);
    plate.add(box(0.62, 0.035, 0.44, '#d0743a', [0, 0, 0], { rough: 0.45 }), box(0.64, 0.05, 0.02, '#b8622e', [0, 0.02, 0.22]), box(0.64, 0.05, 0.02, '#b8622e', [0, 0.02, -0.22]));
    const stackRoot = new THREE.Group(); trayRoot.add(stackRoot);
    const HAND = new THREE.Vector3(0, 0.74, 0.5);

    let pile, sway, vel, pos, falling, hintT, bobT, wobbleSaid, dropped, refills, bumpT;
    const tmp = new THREE.Vector3();

    function addFood(kind) {
      const f = makeFood(kind);
      stackRoot.add(f); pile.push(f);
    }
    function setScore() {
      const n = pile.length, l = clamp(lean(sway), 0, 1);
      const bars = Math.round(l * 5);
      const col = l > 0.75 ? '#ff6b5a' : l > 0.45 ? '#ffc24a' : '#7fe08a';
      k.score(`🍽️ ${n} / ${NEED} <span style="color:${col};letter-spacing:-2px">${'▮'.repeat(bars)}</span><span style="opacity:.35;letter-spacing:-2px">${'▮'.repeat(5 - bars)}</span>`);
    }
    function layoutPile(t) {
      let y = 0.03;
      const l = clamp(lean(sway), 0, 1.2);
      for (const f of pile) {
        const h = f.userData.h, frac = (y + h / 2) / 0.9;
        f.position.set(sway.x * frac * 0.42, y, sway.z * frac * 0.42);
        f.rotation.set(sway.z * frac * 0.6, f.userData.spin ?? (f.userData.spin = Math.random() * 6), -sway.x * frac * 0.6);
        y += h;
      }
      trayRoot.rotation.set(sway.z * 0.05, 0, -sway.x * 0.05);
      return l;
    }
    function dropTop(dir) {
      const f = pile.pop();
      if (!f) return;
      f.getWorldPosition(tmp);
      stackRoot.remove(f); scene.add(f); f.position.copy(tmp);
      falling.push({ f, vx: dir.x * 2 + vel.x, vz: dir.z * 2 + vel.z, vy: 1.6, t: 0, landed: false });
      dropped++;
      k.play('drop');
      k.big(`Oops! ${FOODS[f.userData.kind].emoji}`, 1);
    }

    function nearGiant(x, z) {
      let best = null, bd = 1e9;
      for (const gi of giants) { const d = Math.hypot(gi.g.position.x - x, gi.g.position.z - z); if (d < bd) { bd = d; best = gi; } }
      return best;
    }

    function collide(p) {
      const r = 0.32;
      p.x = clamp(p.x, -HALF + r, HALF - r);
      p.z = clamp(p.z, END + r + 0.3, BACK - 1.3);
      for (const [x, z, w] of TABLES) {
        const hx = w / 2 + r, hz = 1.05 + r;
        const dx = p.x - x, dz = p.z - z;
        if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
          if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = x + Math.sign(dx) * hx; else p.z = z + Math.sign(dz) * hz;
        }
      }
      for (const [cx, cz, cr] of [[SEAT.x, SEAT.z, 0.6 + r], ...stops.map((s) => [s.cart.position.x, s.cart.position.z, 0.6 + r])]) {
        const dx = p.x - cx, dz = p.z - cz, d = Math.hypot(dx, dz);
        if (d < cr && d > 0) { p.x = cx + dx / d * cr; p.z = cz + dz / d * cr; }
      }
    }

    return {
      peek: () => ({ x: pos.x, z: pos.z, n: pile.length, dropped, refills, lean: lean(sway) }),
      reset() {
        for (const f of pile || []) stackRoot.remove(f);
        for (const fl of falling || []) scene.remove(fl.f);
        pile = []; falling = [];
        for (const kind of START) addFood(kind);
        sway = still(); vel = new THREE.Vector3(); pos = new THREE.Vector3(0, 0, 2.2);
        hintT = 0; bobT = 3; wobbleSaid = 0; dropped = 0; refills = 0; bumpT = 0;
        for (const s of stops) s.wait = 0;
        jinu.position.copy(pos); jinu.rotation.y = Math.PI;
        k.goal('Carry your lunch to Bob\'s window seat');
        setScore();
      },
      update(dt, t, mode) {
        dt = Math.min(dt, 0.05);
        const steady = input.aHeld;
        let moving = false;
        if (mode === 'play') {
          // walking: the speed changes smoothly, and every change pushes the pile
          const top = steady ? 1.35 : 3.1, acc = steady ? 2.4 : 5.2;
          let ix = input.x, iz = input.y;
          const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
          const before = vel.clone();
          tmp.set(ix * top, 0, iz * top).sub(vel);
          const dv = tmp.length(), most = acc * dt;
          if (dv > most) tmp.multiplyScalar(most / dv);
          vel.add(tmp);
          const want = pos.clone().addScaledVector(vel, dt);
          collide(want);
          // bumping into a table stops Jinu short, which jolts the pile
          const real = want.clone().sub(pos).divideScalar(dt);
          if (real.distanceTo(vel) > 0.6) { vel.copy(real); }
          pos.copy(want);
          const ax = clamp((vel.x - before.x) / dt, -12, 12), az = clamp((vel.z - before.z) / dt, -12, 12);
          stepLean(sway, ax, az, dt, pile.length, steady);
          moving = vel.length() > 0.25;
          if (moving) turnTo(jinu, Math.atan2(vel.x, vel.z), dt, 8);
          jinu.position.copy(pos);
          // a little jiggle from walking
          if (moving && !steady) shake(sway, Math.sin(t * 9.1), Math.cos(t * 7.3), vel.length() * 0.05 * dt * 10);

          // the giants walk their aisle, stop now and then, and every step is a STOMP
          for (const gi of giants) {
            const g = gi.g;
            if (gi.pause > 0) gi.pause -= dt;
            else {
              g.position.x += gi.dir * gi.speed * dt;
              if (Math.abs(g.position.x) > HALF - 1.2) { gi.dir *= -1; g.position.x = clamp(g.position.x, -HALF + 1.2, HALF - 1.2); gi.pause = 0.6 + Math.random(); }
              gi.step -= dt;
              if (gi.step <= 0) {
                gi.step = 0.55;
                const dx = pos.x - g.position.x, dz = pos.z - g.position.z, d = Math.hypot(dx, dz);
                const s = stompAt(d) * (0.6 + 0.12 * pile.length);
                if (s > 0) { shake(sway, dx, dz, s); puff(g.position.x, g.position.z); }
                if (d < 4.5) k.play('stomp');
              }
            }
            turnTo(g, gi.pause > 0 ? Math.atan2(pos.x - g.position.x, pos.z - g.position.z) : (gi.dir > 0 ? Math.PI / 2 : -Math.PI / 2), dt, 5);
            // bumping into a giant: Jinu gets pushed back and the pile gets a big shove
            const dx = pos.x - g.position.x, dz = pos.z - g.position.z, d = Math.hypot(dx, dz);
            if (d < 0.85 && bumpT <= 0) {
              bumpT = 1;
              vel.set(dx / d * 3, 0, dz / d * 3);
              shake(sway, dx, dz, 3.2 * (0.6 + 0.12 * pile.length));
              k.play('hit'); k.say('Oof! A big kid bumped into Jinu.', 1.6);
            }
          }
          bumpT -= dt;

          // the pile falls a bit at a time
          const dir = tip(sway);
          if (dir) dropTop(dir);
          if (!pile.length) {
            refills++;
            for (const kind of START) addFood(kind);
            sway = still();
            k.say('The lunch helper hands Jinu a new sandwich and milk. Try STEADY near the big kids!', 3.5);
          }

          // food carts
          for (const s of stops) {
            s.wait -= dt;
            const ready = s.wait <= 0 && pile.length < 8;
            s.ring.visible = ready; s.show.visible = s.wait <= 0;
            if (ready && Math.hypot(pos.x - s.x, pos.z - s.z) < 1) {
              s.wait = 8;
              addFood(s.kind);
              shake(sway, Math.random() - 0.5, Math.random() - 0.5, 0.4);
              k.play('pick'); k.say(`+ ${FOODS[s.kind].emoji} ${FOODS[s.kind].name}`, 1.2);
            }
          }

          // Bob helps from his seat
          bobT -= dt; hintT -= dt;
          const l = lean(sway);
          if (l > 0.72 && hintT <= 0 && wobbleSaid < 4) { hintT = 6; wobbleSaid++; k.say('🐱 Bob: Wobbly! Hold <b>STEADY</b> and take slow steps.', 2.5); }
          else if (bobT <= 0 && pos.z < -2) {
            bobT = 1e9;
            k.say(`🐱 Bob: I saved you a seat by the window! Bring ${NEED} things.`, 3);
          }
          // the window seat
          if (Math.hypot(pos.x - goalRing.position.x, pos.z - goalRing.position.z) < 1.1) {
            if (pile.length >= NEED) {
              const n = pile.length, st = stars(n);
              k.play('deliver');
              k.remember({ level8: { food: n, dropped } });
              k.win(`Jinu sets down his tray in the sun next to Bob: ${pile.map((f) => FOODS[f.userData.kind].emoji).join(' ')}. ${'⭐'.repeat(st)}<br />${dropped ? `The big kids gobbled ${dropped} thing${dropped > 1 ? 's' : ''} that fell, but` : 'Not one thing fell, and'} it's nice and quiet by the window.`, 'Lunch with Bob!');
            } else if (hintT <= 0) {
              hintT = 3;
              k.say(`🐱 Bob: That's only ${pile.length}. We need ${NEED} for a real lunch! Get more at the carts.`, 3);
            }
          }
          setScore();
        }

        // things that fell: they bounce, then the nearest big kid gobbles them up
        for (let i = falling.length - 1; i >= 0; i--) {
          const fl = falling[i];
          fl.t += dt;
          if (!fl.landed) {
            fl.vy -= 9.8 * dt;
            fl.f.position.x += fl.vx * dt; fl.f.position.z += fl.vz * dt; fl.f.position.y += fl.vy * dt;
            fl.f.rotation.x += dt * 6;
            if (fl.f.position.y <= 0) { fl.f.position.y = 0; fl.landed = true; fl.t = 0; }
          } else if (fl.t > 0.5) {
            if (!fl.chomped) {
              fl.chomped = true;
              const g = nearGiant(fl.f.position.x, fl.f.position.z);
              if (g) { g.pause = 0.8; g.g.position.x = clamp(fl.f.position.x, -HALF + 1.2, HALF - 1.2); }
              k.play('pop'); k.say(`CHOMP! A big kid gobbled your ${FOODS[fl.f.userData.kind].name}.`, 1.8);
            }
            fl.f.scale.multiplyScalar(Math.max(0, 1 - dt * 5));
            if (fl.t > 1.2) { scene.remove(fl.f); falling.splice(i, 1); }
          }
        }
        for (const p of puffs) if (p.t > 0) { p.t -= dt; p.m.scale.setScalar(1 + (0.5 - p.t) * 3); p.m.material.opacity = p.t; if (p.t <= 0) p.m.visible = false; }

        // the tray follows Jinu's hands; the pile leans with the sway
        jinu.updateMatrixWorld();
        trayRoot.position.copy(HAND).applyMatrix4(jinu.matrixWorld);
        plate.rotation.y = jinu.rotation.y;
        layoutPile(t);

        animateKid(jinu, dt, moving, mode === 'won' ? 'cheer' : true, t, { speed: vel.length() });
        for (const gi of giants) animateKid(gi.g, dt, gi.pause <= 0, null, t, { speed: gi.speed });
        eaters.forEach((e, i) => { e.userData.arms[i % 2].rotation.x = -1.1 + Math.sin(t * 3 + i) * 0.35; });
        bob.position.y = 0.75 + Math.abs(Math.sin(t * 3)) * (mode === 'won' ? 0.15 : 0.03);
        for (const s of stops) s.tag.quaternion.copy(camera.quaternion);
        goalRing.material.opacity = 0.55 + Math.sin(t * 4) * 0.3;

        // the sun follows Jinu so the shadows stay sharp near him
        k.sun.position.set(pos.x - 10, 14, pos.z + 5); k.sun.target.position.set(pos.x, 0, pos.z);
        const portrait = camera.aspect < 1;
        tmp.set(pos.x * 0.6 + (portrait ? 1.6 : 2.6), portrait ? 6.4 : 4.6, pos.z + (portrait ? 4.6 : 3.6));
        camera.position.lerp(tmp, mode === 'play' ? Math.min(1, dt * 4) : 1);
        camera.lookAt(pos.x * 0.85 + 0.3, 0.6, pos.z - (portrait ? 2 : 1.6));
      },
    };
  },
});
