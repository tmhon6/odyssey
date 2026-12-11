// Level 9: Scylla and Charybdis, 1:30 pm, the school library. A paddle game in the quiet reading
// room: Minu and a big kid bat a cartoon spiky ball (like the top of a flail) back and forth with
// two big books, between the tall bookshelves. It's a friendly debate about the story they read:
// every point Minu wins, he makes his case. Turn your book with the arrow keys (or the ↺ ↻
// buttons) to send the ball off at an angle. The librarian pushes her cart up and down the aisle
// and shushes; the giggling kids at the reading table make the ball wobble.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, THREE, animateKid, mat, clamp } from '../kit/kit.js';
import { bounceOff, MAX_TILT } from './paddle.js';
import { bulbSpot, bulbGap, catchesBulb, stars, SHRINK, RALLY } from './extras.js';

const W = 7, L = 12, WIN = 5, PW = 1.5;
const POINTS = [
  'Minu: "The hero is like a kid waiting for his dad to come home!"',
  'Minu: "And the ghost is just the dad, wanting to be remembered."',
  'Minu: "So the whole story is really about a family."',
  'Minu: "Everybody in it is a little bit of the writer!"',
  'Minu: "That\'s my idea, and I\'m sticking to it."',
];
const SHUSH = ['Librarian: <b>"SHHHH!"</b>', 'Librarian: <b>"Inside voices, please!"</b>', 'Librarian: <b>"Shh! People are reading."</b>', 'Librarian: <b>"SHHH! Gently with the books!"</b>'];
const BOOKS = ['#a33b3b', '#3b5ea3', '#c9a03a', '#3f8a55', '#7a55a3', '#c9743a', '#2f6f78', '#8a3a5e', '#5a4a3a'];

// A tall bookshelf, full of books: one InstancedMesh for all the books on every shelf.
function shelfUnit(scene, { x, z, len, h = 3.2, rows = 5, along = 'z', face = 1, books }) {
  const deep = 0.55;
  const wood = '#5a3620';
  const [sx, sz] = along === 'z' ? [deep, len] : [len, deep];
  scene.add(box(sx, h, sz, wood, [x, h / 2, z], { rough: 0.7 }));
  // shelves' fronts are open: a darker back and the books sticking out toward `face`
  const n = Math.floor(len / 0.2);
  for (let r = 0; r < rows; r++) {
    const y = 0.22 + r * (h - 0.3) / rows;
    for (let i = 0; i < n; i++) {
      if ((i * 13 + r * 7) % 17 === 0) continue;   // a gap here and there
      const bh = 0.34 + ((i * 7 + r * 3) % 5) * 0.035;
      const bw = 0.12 + ((i * 5 + r) % 3) * 0.03;
      const lean = (i * 11 + r * 5) % 23 === 0 ? 0.25 : 0;
      const p = -len / 2 + 0.12 + i * (len - 0.24) / n;
      books.push({
        x: along === 'z' ? x + face * (deep / 2 + 0.02) : x + p,
        z: along === 'z' ? z + p : z + face * (deep / 2 + 0.02),
        y: y + bh / 2, w: bw, h: bh, d: 0.3, along, lean,
        color: BOOKS[(i * 3 + r * 5 + Math.floor(x + z)) % BOOKS.length],
      });
    }
  }
}

// One of the big books Minu and the big kid bat the ball with: covers, a spine, and cream pages.
function bookPaddle(cover) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.add(box(PW, 0.5, 0.06, cover, [0, 0.4, 0.13], { rough: 0.55 }));
  body.add(box(PW, 0.5, 0.06, cover, [0, 0.4, -0.13], { rough: 0.55 }));
  body.add(box(PW - 0.08, 0.46, 0.22, '#f3e7c8', [0.02, 0.4, 0], { rough: 0.9 }));
  body.add(box(0.06, 0.5, 0.32, cover, [-PW / 2, 0.4, 0], { rough: 0.55 }));
  body.add(box(0.04, 0.06, 0.33, '#e8c25a', [-PW / 2 - 0.01, 0.55, 0], { metal: 0.6, rough: 0.3 }));
  return g;
}

// The ball: a cartoon iron ball with stubby spikes, like the head of a flail, trailing a bit of chain.
function flailHead() {
  const g = new THREE.Group();
  const iron = mat('#5a6270', { metal: 0.75, rough: 0.32 });
  const head = new THREE.Group(); g.add(head);
  head.add(ball(0.26, iron));
  const spikeGeo = new THREE.ConeGeometry(0.07, 0.2, 10);
  const spikeMat = mat('#c9ced8', { metal: 0.8, rough: 0.25 });
  // spikes spread evenly over the ball (a golden-spiral pattern)
  const N = 14;
  for (let i = 0; i < N; i++) {
    const yy = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - yy * yy), a = i * 2.39996;
    const dir = new THREE.Vector3(Math.cos(a) * r, yy, Math.sin(a) * r);
    const s = new THREE.Mesh(spikeGeo, spikeMat);
    s.position.copy(dir).multiplyScalar(0.31);
    s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    s.castShadow = true;
    head.add(s);
  }
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.022, 8, 16), iron);
  g.add(ring);
  // a short bit of chain, and the wooden handle's end
  const linkGeo = new THREE.TorusGeometry(0.06, 0.018, 6, 12);
  const links = [];
  for (let i = 0; i < 5; i++) { const l = new THREE.Mesh(linkGeo, iron); l.castShadow = true; g.add(l); links.push(l); }
  const grip = cyl(0.05, 0.05, 0.24, '#7a4a28', [0, 0, 0], { rough: 0.6 });
  grip.rotation.order = 'YXZ';
  g.add(grip);
  g.userData = { head, ring, links, grip };
  return g;
}

level({
  n: 9,
  arrows: 'turn',
  intro: 'Library time. Minu has a big idea about the story they read, and a big kid wants to argue. Bat the spiky ball back and forth with your book, and keep it bouncing! First to five points wins the debate.',
  how: [
    'Drag left and right on the left (or A and D) to move Minu\'s book.',
    'Turn the book with the ← → arrow keys, or hold the ↺ ↻ buttons. A turned book sends the ball off at an angle.',
    'Shhh! When the librarian shushes, everything slows down.',
    'When the kids at the reading table giggle, the ball wobbles.',
    'The big kid makes mistakes, more often on fast or slanted shots. Make him stretch!',
    '💡 Hit the ball through a glowing idea bulb and the big kid\'s book shrinks until the point is over!',
    `Keep a rally going for ${RALLY} hits for a cheer (and a star).`,
  ],
  a: '↻',
  b: '↺',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#e6d6b8', sun: 1.8, sunColor: '#ffe6c0', dir: [-6, 12, 4], hemi: 1.15, ground: '#7a5a3a', size: 16 });
    scene.background = new THREE.Color('#3a2a1e');

    // the room: wooden floor, panelled walls, tall windows at the far end
    scene.add(box(26, 0.2, 34, '#8a5a36', [0, -0.1, 0], { rough: 0.55 }));
    for (let i = -6; i <= 6; i++) scene.add(box(0.03, 0.01, 34, '#6f452a', [i * 2, 0.005, 0], { rough: 0.6, shadow: false }));
    scene.add(box(26, 6, 0.3, '#c9b48e', [0, 3, -16]));
    scene.add(box(0.3, 6, 34, '#c9b48e', [-13, 3, 0]));
    scene.add(box(0.3, 6, 34, '#c9b48e', [13, 3, 0]));
    for (const x of [-8, 0, 8]) {
      scene.add(box(2.6, 3.4, 0.05, mat('#cfe6ff', { emissive: '#bcd9ff', glow: 0.9 }), [x, 3.4, -15.82], { shadow: false }));
      scene.add(box(2.8, 0.14, 0.2, '#6b4128', [x, 1.65, -15.75]));
      scene.add(box(0.1, 3.5, 0.08, '#6b4128', [x, 3.4, -15.78]));
    }
    // the court: a long reading rug with a border, and a "QUIET PLEASE" sign
    scene.add(box(W + 0.4, 0.03, L + 1.6, '#7a2f35', [0, 0.015, 0], { rough: 1, shadow: false }));
    scene.add(box(W - 0.2, 0.035, L + 1, '#9a3d44', [0, 0.02, 0], { rough: 1, shadow: false }));
    scene.add(box(W - 0.2, 0.04, 0.05, '#e8c25a', [0, 0.03, 0], { rough: 0.8, shadow: false }));

    // bookshelves: low ones along the court, tall ones along the room and the back
    const books = [];
    for (const s of [-1, 1]) {
      shelfUnit(scene, { x: s * (W / 2 + 0.3), z: 0, len: L + 1, h: 1.4, rows: 2, face: -s, books });
      for (const z of [-9, -3, 3, 9]) shelfUnit(scene, { x: s * 11.5, z, len: 5, h: 3.6, rows: 6, face: -s, books });
    }
    for (const x of [-10.5, -4.5, 4.5, 10.5]) shelfUnit(scene, { x, z: -15.4, len: 4.4, h: 3.6, rows: 6, along: 'x', face: 1, books });
    {
      const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat('#ffffff', { rough: 0.7 }), books.length);
      const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), col = new THREE.Color();
      books.forEach((b, i) => {
        e.set(b.along === 'z' ? b.lean : 0, 0, b.along === 'z' ? 0 : b.lean);
        q.setFromEuler(e);
        const sc = b.along === 'z' ? new THREE.Vector3(b.d, b.h, b.w) : new THREE.Vector3(b.w, b.h, b.d);
        m4.compose(new THREE.Vector3(b.x, b.y, b.z), q, sc);
        bm.setMatrixAt(i, m4); bm.setColorAt(i, col.set(b.color));
      });
      bm.castShadow = true; bm.receiveShadow = true;
      scene.add(bm);
    }

    // reading tables with green lamps, and a few chairs
    const lampShade = mat('#2f7a4a', { emissive: '#ffd890', glow: 0.25, rough: 0.35, metal: 0.3 });
    const lampGlow = mat('#fff2c8', { emissive: '#ffe6a0', glow: 2.2 });
    const lamps = [];
    for (const s of [-1, 1]) for (const z of [-5, 3]) {
      const tx = s * 7.3;
      scene.add(box(2.2, 0.08, 3.4, '#7a4a2a', [tx, 0.78, z], { rough: 0.45 }));
      for (const [dx, dz] of [[-0.95, -1.5], [0.95, -1.5], [-0.95, 1.5], [0.95, 1.5]]) scene.add(box(0.08, 0.76, 0.08, '#5a3620', [tx + dx, 0.38, z + dz]));
      for (const dz of [-1, 1]) {
        scene.add(cyl(0.12, 0.14, 0.04, '#c9a03a', [tx, 0.84, z + dz], { metal: 0.7, rough: 0.3 }));
        scene.add(cyl(0.02, 0.02, 0.36, '#c9a03a', [tx, 1.02, z + dz], { metal: 0.7, rough: 0.3 }));
        const shade = cyl(0.06, 0.2, 0.14, lampShade, [tx, 1.22, z + dz]); scene.add(shade);
        scene.add(box(0.26, 0.02, 0.1, lampGlow, [tx, 1.15, z + dz], { shadow: false }));
        lamps.push([tx, z + dz]);
      }
      // an open book and a little stack on each table
      scene.add(box(0.5, 0.03, 0.36, '#f3e7c8', [tx + 0.5, 0.84, z - 0.3], { shadow: false }));
      for (let i = 0; i < 3; i++) scene.add(box(0.36, 0.08, 0.26, BOOKS[(i + z + 9) % BOOKS.length], [tx - 0.55, 0.86 + i * 0.08, z + 0.6], { rough: 0.6 }));
      for (const dz of [-1, 1]) for (const dx of [-1, 1]) {
        const cx = tx + dx * 1.45, cz = z + dz * 0.8;
        scene.add(box(0.5, 0.06, 0.5, '#6b4128', [cx, 0.46, cz]));
        scene.add(box(0.06, 0.55, 0.5, '#6b4128', [cx + dx * 0.24, 0.75, cz]));
      }
    }
    // warm pools of lamp light (two lights only, for phones)
    for (const s of [-1, 1]) { const pl = new THREE.PointLight('#ffd890', 4, 7, 2); pl.position.set(s * 7.3, 1.6, -1); scene.add(pl); }

    // a book cart by the far table
    const cart = new THREE.Group();
    cart.add(box(1.1, 0.06, 0.55, '#4a5a6a', [0, 0.35, 0], { metal: 0.4 }));
    cart.add(box(1.1, 0.06, 0.55, '#4a5a6a', [0, 0.8, 0], { metal: 0.4 }));
    for (const [dx, dz] of [[-0.52, -0.25], [0.52, -0.25], [-0.52, 0.25], [0.52, 0.25]]) {
      cart.add(box(0.04, 0.9, 0.04, '#4a5a6a', [dx, 0.5, dz], { metal: 0.4 }));
      cart.add(ball(0.06, '#222', [dx, 0.06, dz]));
    }
    for (let i = 0; i < 7; i++) {
      cart.add(box(0.11, 0.32, 0.4, BOOKS[i % BOOKS.length], [-0.42 + i * 0.13, 0.54, 0], { rough: 0.6 }));
      cart.add(box(0.11, 0.28, 0.4, BOOKS[(i + 4) % BOOKS.length], [-0.42 + i * 0.13, 0.98, 0], { rough: 0.6 }));
    }
    cart.rotation.y = Math.PI / 2;
    scene.add(cart);
    const cart2 = cart.clone(); cart2.position.set(9.6, 0, 11); cart2.rotation.y = 0.3; scene.add(cart2);

    // the paddles are books
    const mine = bookPaddle('#2f5fae'), theirs = bookPaddle('#a33b3b');
    scene.add(mine, theirs);
    const minu = cast.minu(); scene.add(minu);
    const bigKid = cast.hero('#c94f4f', { scale: 1.25 }); scene.add(bigKid);
    const librarian = cast.kid('#6a5a8a', { scale: 1.3, hair: '#b0b0b0', pants: '#4a4060' }); scene.add(librarian);
    const glasses = box(0.2, 0.04, 0.02, '#222', [0, 0.02, 0.17], { shadow: false });
    librarian.userData.head.add(glasses);
    const shh = new THREE.Group();
    const finger = cyl(0.025, 0.025, 0.14, '#eabf9b', [0, 0, 0]); shh.add(finger);
    shh.position.set(0, -0.06, 0.2); librarian.userData.head.add(shh);
    const gigglers = [0, 1].map((i) => {
      const g = cast.kid(['#e0a35f', '#5fb3c9'][i], { scale: 1.1 });
      g.position.set(7.3 + (i ? 1.45 : -1.45), 0.15, 3 - 0.8);
      g.rotation.y = i ? -Math.PI / 2 : Math.PI / 2;
      scene.add(g); return g;
    });
    // the idea bulb: a glowing glass bulb with a brass base, floating over the court
    const bulb = new THREE.Group();
    bulb.add(ball(0.32, mat('#fff6c8', { emissive: '#ffd84a', glow: 1.8, opacity: 0.92 }), [0, 0.15, 0], { shadow: false }));
    bulb.add(cyl(0.13, 0.13, 0.22, '#c9a03a', [0, -0.25, 0], { metal: 0.7, rough: 0.3, shadow: false }));
    bulb.visible = false; scene.add(bulb);
    const idea = { on: false, wait: 0, x: 0, z: 0, active: false };
    const flail = flailHead();
    flail.scale.setScalar(1.25);
    scene.add(flail);

    let b, v, me, them, shush, giggle, serveT, myX, theirX, myTilt, theirTilt, plan, pageT, rally, best, lost;
    const trail = [];
    function serve(dir) {
      b = new THREE.Vector3(0, 0.5, 0);
      const a = (Math.random() - 0.5) * 0.9;
      v = new THREE.Vector3(Math.sin(a) * 4, 0, Math.cos(a) * 6 * dir);
      serveT = 1;
      plan = null;
      rally = 0;
      if (idea?.active) { idea.active = false; theirs.scale.x = 1; }
      trail.length = 0;
    }
    // Each time the ball heads his way, the big kid makes a plan: how long until he reacts, how far off
    // he'll be, and how he'll turn his book. Sometimes he just misjudges it, more often when the shot
    // is fast or slanted.
    function makePlan() {
      const speed = Math.hypot(v.x, v.z), slant = Math.abs(v.x);
      const missChance = clamp(0.2 + slant * 0.05 + (speed - 7) * 0.04, 0.2, 0.6);
      const miss = Math.random() < missChance;
      const side = Math.random() < 0.5 ? -1 : 1;
      return { wait: 0.18 + Math.random() * 0.25, off: miss ? side * (PW / 2 + 0.5 + Math.random() * 0.6) : (Math.random() - 0.5) * 0.7, tilt: (Math.random() - 0.5) * MAX_TILT, miss, said: false };
    }
    function hitRally() {
      rally++;
      if (rally > best) best = rally;
      if (rally === RALLY) { k.play('star'); k.big(`🏓 ${RALLY}-hit rally!<small>The whole library is watching</small>`, 1.4); }
    }
    function reset() { best = 0; lost = 0; Object.assign(idea, { on: false, wait: bulbGap(), active: false }); me = 0; them = 0; myX = 0; theirX = 0; myTilt = 0; theirTilt = 0; shush = 0; giggle = 0; pageT = 3; serve(-1); k.score('Minu 0 · 0 Big kid'); k.goal('Keep the ball bouncing! ← → turn your book'); }
    return {
      reset,
      bulb: () => { idea.wait = 0; idea.on = false; idea.active = false; }, // for screenshots (?shots)
      update(dt, t, mode) {
        const run = mode === 'play';
        if (run) {
          const slow = shush > 0 ? 0.45 : 1;
          myX = clamp(myX + input.x * dt * 8 * slow, -W / 2 + PW / 2, W / 2 - PW / 2);
          // turn the book: ← (or ↺) turns it to aim left, → (or ↻) to aim right
          const turn = clamp((input.turn || 0) + (input.a ? 1 : 0) - (input.b ? 1 : 0), -1, 1);
          myTilt = clamp(myTilt - turn * dt * 2.6, -MAX_TILT, MAX_TILT);
          // the big kid follows the ball, but not perfectly: he reacts late, and sometimes misjudges it
          if (v.z < 0 && serveT <= 0) { if (!plan) plan = makePlan(); } else plan = null;
          let aim = 0, sp = 1.5;                                  // drifting back to the middle
          if (plan) { plan.wait -= dt; if (plan.wait <= 0) { aim = b.x + plan.off; sp = 3.9; } else aim = theirX; }
          theirX += clamp(aim - theirX, -dt * sp * slow, dt * sp * slow);
          theirTilt += ((plan ? plan.tilt : 0) - theirTilt) * Math.min(1, dt * 3);
          if (plan?.miss && !plan.said && b.z < -L / 2 + 0.2) { plan.said = true; k.say(['Big kid: "Whoa, whoa!"', 'Big kid: "Oops!"', 'Big kid: "Hey, no fair!"'][Math.floor(Math.random() * 3)], 1.4); }
          theirX = clamp(theirX, -W / 2 + PW / 2, W / 2 - PW / 2);
          if (serveT > 0) serveT -= dt;
          else {
            const speedUp = 1.15 + (me + them) * 0.06;
            b.addScaledVector(v, dt * slow * speedUp);
            if (giggle > 0) b.x += Math.sin(t * 18) * dt * 2.2;
            if (Math.abs(b.x) > W / 2 - 0.3) { b.x = Math.sign(b.x) * (W / 2 - 0.3); v.x *= -1; k.play('block'); }
            // the books: the ball bounces off the face, so a turned book sends it off at an angle
            if (v.z > 0 && b.z > L / 2 - 0.6 && b.z < L / 2 && Math.abs(b.x - myX) < PW / 2 + 0.3) {
              const r = bounceOff(v, myTilt, 1, 1.04);
              v.x = r.x + (b.x - myX) * 1.2; v.z = r.z; b.z = L / 2 - 0.6; k.play('clank');
              hitRally();
            }
            if (v.z < 0 && b.z < -L / 2 + 0.6 && b.z > -L / 2 && Math.abs(b.x - theirX) < PW * theirs.scale.x / 2 + 0.3) {
              const r = bounceOff(v, theirTilt, -1, 1.02);
              v.x = r.x + (b.x - theirX) * 1.2; v.z = r.z; b.z = -L / 2 + 0.6; k.play('clank');
              hitRally();
            }
            // the idea bulb
            if (idea.on && catchesBulb(b.x, b.z, v.z, idea)) {
              idea.on = false; idea.active = true; idea.wait = bulbGap(); theirs.scale.x = SHRINK;
              k.play('chime'); k.big('💡 Big idea!<small>The big kid\'s book shrinks!</small>', 1.4);
              k.say('Big kid: "Wait, what? My book!"', 1.6);
            }
            v.x = clamp(v.x, -7, 7);
            if (b.z > L / 2 + 0.6) { them++; lost++; k.play('wrong'); k.say('Big kid: "Nope, that\'s not it!"', 1.8); serve(-1); }
            if (b.z < -L / 2 - 0.6) { me++; k.play('star'); k.say(POINTS[Math.min(me - 1, POINTS.length - 1)], 2.6); serve(1); }
            k.score(`Minu ${me} · ${them} Big kid${rally > 2 ? ` · 🏓 ${rally}` : ''}`);
            if (me >= WIN) {
              const st = stars({ best, lost });
              k.remember({ level9: { me, them, best, stars: st } });
              k.win(`The big kid scratches his head: "Huh. That's actually a good idea." The librarian smiles and puts the books back on the cart. Shhh!<br>🏓 Longest rally: ${best} · Points lost: ${lost}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Minu wins the debate!');
            }
            else if (them >= WIN) { me = 0; them = 0; k.big('Good try!<small>The debate starts again</small>', 2); }
          }
          // the librarian shushes every so often; the kids at the table giggle; pages turn
          if (shush <= 0 && Math.random() < dt * 0.12) { shush = 2.5; k.say(SHUSH[Math.floor(Math.random() * SHUSH.length)], 2); k.play('shush'); }
          if (giggle <= 0 && Math.random() < dt * 0.1) { giggle = 2; k.say('Hee hee hee!', 1.4); }
          pageT -= dt;
          if (pageT <= 0) { pageT = 6 + Math.random() * 6; k.play('page'); }
          shush -= dt; giggle -= dt;
          if (!idea.on && !idea.active && (idea.wait -= dt) <= 0) { Object.assign(idea, bulbSpot(W, L)); idea.on = true; k.play('pop'); }
        }
        mine.position.set(myX, 0, L / 2); mine.rotation.y = myTilt;
        theirs.position.set(theirX, 0, -L / 2); theirs.rotation.y = theirTilt;
        minu.position.set(myX, 0, L / 2 + 0.7); minu.rotation.y = Math.PI;
        bigKid.position.set(theirX, 0, -L / 2 - 0.8);
        // the librarian pushes her cart up and down the aisle, and stops to shush
        const lz = Math.sin(t * 0.25) * 6, ldir = Math.cos(t * 0.25) >= 0 ? 0 : Math.PI;
        librarian.position.set(-W / 2 - 1.6, 0, lz);
        librarian.rotation.y = shush > 0 ? Math.PI / 2 : ldir;
        cart.position.set(-W / 2 - 1.6, 0, lz + (ldir === 0 ? 0.8 : -0.8));
        shh.visible = shush > 0;
        // the flail head bounces along, spinning, its chain trailing behind
        bulb.visible = idea.on;
        if (idea.on) { bulb.position.set(idea.x, 0.7 + Math.sin(t * 3) * 0.12, idea.z); bulb.rotation.y = t; }
        const fy = 0.5 + Math.abs(Math.sin(t * 6)) * 0.15;
        flail.position.set(b.x, fy, b.z);
        const u = flail.userData;
        u.head.rotation.x += dt * v.z * 1.2; u.head.rotation.z -= dt * v.x * 1.2;
        const sp = Math.hypot(v.x, v.z) || 1, dx = -v.x / sp, dz = -v.z / sp;
        u.ring.position.set(dx * 0.36, 0.05, dz * 0.36);
        u.ring.rotation.y = Math.atan2(dx, dz);
        u.links.forEach((l, i) => {
          const d = 0.48 + i * 0.1, sway = Math.sin(t * 9 + i) * 0.04 * i;
          l.position.set(dx * d - dz * sway, 0.05 - i * 0.02, dz * d + dx * sway);
          l.rotation.set(i % 2 ? Math.PI / 2 : 0, Math.atan2(dx, dz), 0);
        });
        const gd = 0.48 + 5 * 0.1 + 0.1;
        u.grip.position.set(dx * gd, -0.04, dz * gd);
        u.grip.rotation.set(Math.PI / 2, Math.atan2(dx, dz), 0);
        animateKid(minu, dt, Math.abs(input.x) > 0.1, null, t);
        animateKid(bigKid, dt, true, null, t, { speed: 1.5 });
        animateKid(librarian, dt, shush <= 0, null, t);
        if (shush > 0 && librarian.userData.arms) { librarian.userData.arms[1].rotation.x = -2.6; librarian.userData.arms[1].rotation.z = 0.3; }
        gigglers.forEach((g) => animateKid(g, dt, false, giggle > 0 ? 'cheer' : null, t));
        const portrait = camera.aspect < 1;
        camera.position.set(0, portrait ? 17 : 10.5, portrait ? 11 : 11);
        camera.lookAt(0, 0, portrait ? 0.5 : 1.2);
      },
    };
  },
});
