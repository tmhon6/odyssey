// Level 9: Scylla and Charybdis, 1:30 pm, the school library. A paddle game: Minu keeps his idea about
// the story bouncing back and forth in a friendly debate with a big kid, between the bookshelves.
// The shushing librarian on one side slows everything down; the giggling big kids on the other side
// make the idea wobble.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, THREE, animateKid, mat, clamp } from '../kit/kit.js';

const W = 7, L = 12, WIN = 5, PW = 1.5;
const POINTS = [
  'Minu: "The hero is like a kid waiting for his dad to come home!"',
  'Minu: "And the ghost is just the dad, wanting to be remembered."',
  'Minu: "So the whole story is really about a family."',
  'Minu: "Everybody in it is a little bit of the writer!"',
  'Minu: "That\'s my idea, and I\'m sticking to it."',
];

level({
  n: 9,
  intro: 'Library time. Minu has a big idea about the story they read, and a big kid wants to argue. Keep the idea bouncing! First to five points wins the debate.',
  how: ['Drag left and right on the left (or arrows / A and D) to move Minu\'s book.', 'Shhh! When the librarian shushes, everything slows down.', 'When the big kids giggle, the idea wobbles.', 'The big kid makes mistakes, more often on fast or slanted shots. Make him stretch!'],
  a: null,
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#e9dcc4', sun: 2.2, dir: [4, 12, 6], hemi: 1.2, ground: '#8a6a4a' });
    scene.add(box(30, 0.2, 30, '#8a5a3a', [0, -0.1, 0], { rough: 0.6 }));
    scene.add(box(W, 0.06, L, '#3f6b4f', [0, 0.03, 0], { rough: 1 }));
    // bookshelves as the side walls
    const books = ['#c94f4f', '#4f6fc9', '#e0b040', '#5fa86a', '#9a6fc9', '#e08a4f'];
    const bookMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.5, 1), mat('#ffffff'), 2 * 26 * 3);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    let bi = 0;
    for (const s of [-1, 1]) {
      scene.add(box(0.6, 2.2, L + 1, '#6b4128', [s * (W / 2 + 0.3), 1.1, 0]));
      for (let i = 0; i < 26; i++) for (let row = 0; row < 3; row++) {
        m4.makeScale(1, 1, 0.18 + (i * 7 % 5) * 0.03).setPosition(s * (W / 2 + 0.05), 0.35 + row * 0.65, -L / 2 + 0.3 + i * 0.46);
        bookMesh.setMatrixAt(bi, m4); bookMesh.setColorAt(bi++, col.set(books[(i + row * 2) % books.length]));
      }
    }
    scene.add(bookMesh);
    const pad = (color) => box(PW, 0.35, 0.3, color, [0, 0.4, 0], { rough: 0.5 });
    const mine = pad('#3d7fd9'), theirs = pad('#c94f4f');
    scene.add(mine, theirs);
    const minu = cast.minu(); scene.add(minu);
    const bigKid = cast.hero('#c94f4f', { scale: 1.25 }); scene.add(bigKid);
    const librarian = cast.kid('#6a5a8a', { scale: 1.3, hair: '#b0b0b0' }); scene.add(librarian);
    const gigglers = [0, 1].map((i) => { const g = cast.kid(['#e0a35f', '#5fb3c9'][i], { scale: 1.15 }); g.position.set(W / 2 + 1.6, 0, -2 + i * 1.4); g.rotation.y = -Math.PI / 2; scene.add(g); return g; });
    const idea = ball(0.28, mat('#ffe066', { emissive: '#ffd23f', glow: 1.6 }), [0, 0.5, 0]);
    const glow = new THREE.PointLight('#ffd23f', 3, 4, 2); idea.add(glow);
    scene.add(idea);

    let b, v, me, them, shush, giggle, serveT, myX, theirX, plan;
    function serve(dir) {
      b = new THREE.Vector3(0, 0.5, 0);
      const a = (Math.random() - 0.5) * 0.9;
      v = new THREE.Vector3(Math.sin(a) * 4, 0, Math.cos(a) * 6 * dir);
      serveT = 1;
      plan = null;
    }
    // Each time the idea heads his way, the big kid makes a plan: how long until he reacts, and how far off
    // he'll be. Sometimes he just misjudges it, more often when the shot is fast or slanted.
    function makePlan() {
      const speed = Math.hypot(v.x, v.z), slant = Math.abs(v.x);
      const missChance = clamp(0.2 + slant * 0.05 + (speed - 7) * 0.04, 0.2, 0.6);
      const miss = Math.random() < missChance;
      const side = Math.random() < 0.5 ? -1 : 1;
      return { wait: 0.18 + Math.random() * 0.25, off: miss ? side * (PW / 2 + 0.5 + Math.random() * 0.6) : (Math.random() - 0.5) * 0.7, miss, said: false };
    }
    function reset() { me = 0; them = 0; myX = 0; theirX = 0; shush = 0; giggle = 0; serve(-1); k.score('Minu 0 · 0 Big kid'); k.goal('Keep the idea bouncing!'); }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (run) {
          const slow = shush > 0 ? 0.45 : 1;
          myX = clamp(myX + input.x * dt * 8 * slow, -W / 2 + PW / 2, W / 2 - PW / 2);
          // the big kid follows the idea, but not perfectly: he reacts late, and sometimes misjudges it
          if (v.z < 0 && serveT <= 0) { if (!plan) plan = makePlan(); } else plan = null;
          let aim = 0, sp = 1.5;                                  // drifting back to the middle
          if (plan) { plan.wait -= dt; if (plan.wait <= 0) { aim = b.x + plan.off; sp = 3.9; } else aim = theirX; }
          theirX += clamp(aim - theirX, -dt * sp * slow, dt * sp * slow);
          if (plan?.miss && !plan.said && b.z < -L / 2 + 0.2) { plan.said = true; k.say(['Big kid: "Whoa, whoa!"', 'Big kid: "Oops!"', 'Big kid: "Hey, no fair!"'][Math.floor(Math.random() * 3)], 1.4); }
          theirX = clamp(theirX, -W / 2 + PW / 2, W / 2 - PW / 2);
          if (serveT > 0) serveT -= dt;
          else {
            const speedUp = 1.15 + (me + them) * 0.06;
            b.addScaledVector(v, dt * slow * speedUp);
            if (giggle > 0) b.x += Math.sin(t * 18) * dt * 2.2;
            if (Math.abs(b.x) > W / 2 - 0.3) { b.x = Math.sign(b.x) * (W / 2 - 0.3); v.x *= -1; k.play('block'); }
            // paddles
            if (v.z > 0 && b.z > L / 2 - 0.6 && b.z < L / 2 && Math.abs(b.x - myX) < PW / 2 + 0.3) {
              v.z = -Math.abs(v.z) * 1.04; v.x += (b.x - myX) * 3; b.z = L / 2 - 0.6; k.play('punch');
            }
            if (v.z < 0 && b.z < -L / 2 + 0.6 && b.z > -L / 2 && Math.abs(b.x - theirX) < PW / 2 + 0.3) {
              v.z = Math.abs(v.z) * 1.02; v.x += (b.x - theirX) * 2.5; b.z = -L / 2 + 0.6; k.play('block');
            }
            v.x = clamp(v.x, -7, 7);
            if (b.z > L / 2 + 0.6) { them++; k.play('wrong'); k.say('Big kid: "Nope, that\'s not it!"', 1.8); serve(-1); }
            if (b.z < -L / 2 - 0.6) { me++; k.play('star'); k.say(POINTS[Math.min(me - 1, POINTS.length - 1)], 2.6); serve(1); }
            k.score(`Minu ${me} · ${them} Big kid`);
            if (me >= WIN) { k.remember({ level9: { me, them } }); k.win('The big kid scratches his head: "Huh. That\'s actually a good idea." The librarian smiles. Shhh!', 'Minu wins the debate!'); }
            else if (them >= WIN) { me = 0; them = 0; k.big('Good try!<small>The debate starts again</small>', 2); }
          }
          // the librarian shushes every so often; the big kids giggle
          if (shush <= 0 && Math.random() < dt * 0.12) { shush = 2.5; k.say('Librarian: <b>"SHHHH!"</b>', 2); k.play('whoosh'); }
          if (giggle <= 0 && Math.random() < dt * 0.1) { giggle = 2; k.say('Hee hee hee!', 1.4); }
          shush -= dt; giggle -= dt;
        }
        mine.position.set(myX, 0.4, L / 2);
        theirs.position.set(theirX, 0.4, -L / 2);
        minu.position.set(myX, 0, L / 2 + 0.7); minu.rotation.y = Math.PI;
        bigKid.position.set(theirX, 0, -L / 2 - 0.8);
        librarian.position.set(-W / 2 - 1.5, 0, Math.sin(t * 0.3) * 4); librarian.rotation.y = Math.PI / 2;
        idea.position.copy(b);
        idea.position.y = 0.5 + Math.abs(Math.sin(t * 6)) * 0.15;
        animateKid(minu, dt, Math.abs(input.x) > 0.1, null, t);
        animateKid(bigKid, dt, true, null, t, { speed: 1.5 });
        animateKid(librarian, dt, false, shush > 0 ? 'cheer' : null, t);
        gigglers.forEach((g) => animateKid(g, dt, false, giggle > 0 ? 'cheer' : null, t));
        const portrait = camera.aspect < 1;
        camera.position.set(0, portrait ? 17 : 10.5, portrait ? 11 : 11);
        camera.lookAt(0, 0, portrait ? 0.5 : 1.2);
      },
    };
  },
});
