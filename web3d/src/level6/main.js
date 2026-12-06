// Level 6: Hades, 10:30 am. Jinu's friend Leo is moving away today. A memory-match card game on the
// classroom table: each pair is a memory the two of them share. A quiet grey-blue morning, a moving
// truck outside, and Fuzzy the bear drifting by as a friendly ghost with his twin little brothers,
// Happy Baba and Sad Baba.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, textPlane, THREE, animateKid, mat } from '../kit/kit.js';

const MEMORIES = [
  ['🛝', 'racing down the big slide'],
  ['🍪', 'sharing cookies at snack time'],
  ['🦕', 'building a dinosaur out of blocks'],
  ['⚽', 'kicking the ball at recess'],
  ['🎨', 'painting a rainbow together'],
  ['🎂', "singing at Leo's birthday"],
  ['🚂', 'playing trains on the rug'],
  ['🦖', 'roaring like dinosaurs at lunch'],
];
const QUIET = { beat: 0.55, lead: 'sine', volume: 0.14, bass: [45, 41, 43, 40], melody: [[69, 2], [72, 1], [71, 1], [69, 2], [64, 2], [65, 2], [67, 1], [65, 1], [64, 4]] };

level({
  n: 6,
  intro: "Jinu's best friend Leo is moving away today. The moving truck is already outside. Match the cards to remember all the fun they had, then say goodbye.",
  how: ['Tap two cards to turn them over. A pair is a memory!', 'On a computer: arrows to choose a card, Space to turn it.', 'Take your time: there is no clock.'],
  stick: false, a: null, tune: QUIET,
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#aab6c8', sun: 1.6, sunColor: '#dfe7f2', dir: [6, 10, -4], hemi: 1.2, ground: '#6a7486' });
    scene.add(box(14, 0.2, 12, '#9aa3b2', [0, -0.1, 0]));
    scene.add(box(14, 6, 0.2, '#c9d0db', [0, 3, -5]));
    const win = box(4, 2.2, 0.05, mat('#e8f0ff', { emissive: '#e8f0ff', glow: 0.5 }), [2.5, 2.6, -4.88], { shadow: false });
    scene.add(win);
    // the moving truck, seen through the window
    const truck = new THREE.Group();
    truck.add(box(2.2, 1.1, 0.4, '#f2f2f2', [0, 0.55, 0]), box(0.7, 0.8, 0.4, '#e85d5d', [1.45, 0.4, 0]));
    truck.position.set(2, 1.75, -4.83); truck.scale.setScalar(0.8);
    scene.add(truck);
    const table = box(7, 0.2, 5.6, '#c8a27a', [0, 0.8, 0]);
    scene.add(table);
    const jinu = cast.jinu(); jinu.position.set(-1.2, 0, 3); jinu.rotation.y = Math.PI; scene.add(jinu);
    const leo = cast.hero('#e0a35f', { scale: 0.86, style: 'jinu', hair: '#5a3a1a' }); leo.position.set(1.2, 0, 3); leo.rotation.y = Math.PI; scene.add(leo);
    // the friendly ghost bear and his twin brothers
    const ghost = new THREE.Group();
    const gm = mat('#f4efe6', { opacity: 0.55, emissive: '#ffffff', glow: 0.25 });
    const bear = (s, x, eyeShut) => {
      const g = new THREE.Group();
      g.add(ball(0.5, gm, [0, 0, 0]), ball(0.35, gm, [0, 0.62, 0]), ball(0.12, gm, [0.25, 0.92, 0]), ball(0.12, gm, [-0.25, 0.92, 0]));
      g.add(ball(0.05, '#333', [0.12, 0.68, 0.32]));
      g.add(eyeShut ? box(0.1, 0.02, 0.02, '#333', [-0.12, 0.68, 0.33]) : ball(0.05, '#333', [-0.12, 0.68, 0.32]));
      g.scale.setScalar(s); g.position.x = x;
      g.traverse((m) => { m.castShadow = false; });
      return g;
    };
    ghost.add(bear(1, 0, false), bear(0.5, 1.0, false), bear(0.5, -1.0, true));
    scene.add(ghost);

    // the cards
    const W = 1.0, H = 1.15;
    const back = () => { const p = textPlane('★', { w: W, h: H, bg: '#3d5a99', fg: '#ffd23f', font: 'bold 200px sans-serif' }); p.rotation.x = -Math.PI / 2; p.position.y = 0.011; return p; };
    const cards = [];
    function deal() {
      for (const c of cards) scene.remove(c.obj);
      cards.length = 0;
      const deck = [...MEMORIES.keys(), ...MEMORIES.keys()].sort(() => Math.random() - 0.5);
      deck.forEach((m, i) => {
        const g = new THREE.Group();
        g.add(box(W, 0.02, H, '#ffffff', [0, 0, 0]));
        g.add(back());
        const face = textPlane(MEMORIES[m][0], { w: W, h: H, bg: '#fffaf0', font: '220px sans-serif' });
        face.rotation.x = Math.PI / 2; face.rotation.z = Math.PI; face.position.y = -0.011;
        g.add(face);
        const col = i % 4, row = Math.floor(i / 4);
        g.position.set(-2.1 + col * 1.4, 0.93, -1.95 + row * 1.3);
        scene.add(g);
        cards.push({ obj: g, m, up: false, done: false, turn: 0 });
      });
    }
    const hl = box(W + 0.15, 0.01, H + 0.15, mat('#ffd23f', { emissive: '#ffd23f', glow: 1.2 }), [0, 0.91, 0], { shadow: false });
    scene.add(hl);
    let open, wait, found, cursor, tries;
    function flip(c) {
      if (!c || c.up || c.done || wait > 0 || open.length >= 2) return;
      c.up = true; open.push(c); k.play('tap');
      if (open.length === 2) {
        tries++;
        const [a, b] = open;
        if (a.m === b.m) {
          a.done = b.done = true; found++;
          k.play('deliver');
          k.say(`Leo: "Remember ${MEMORIES[a.m][1]}?"`, 2.8);
          k.score(`Memories ${found} / ${MEMORIES.length}`);
          open = [];
          if (found === MEMORIES.length) {
            k.goal('Say goodbye');
            setTimeout(() => k.win(`Jinu and Leo remembered all ${MEMORIES.length} things. Leo gives Jinu a hug and waves from the truck: "Bye, Jinu! I'll send you a picture!"`, 'Goodbye, Leo'), 1600);
          }
        } else wait = 0.8;
      }
    }
    return {
      reset() { deal(); open = []; wait = 0; found = 0; cursor = 0; tries = 0; truck.position.x = 2; k.goal('Find the pairs of memories'); k.score(`Memories 0 / ${MEMORIES.length}`); },
      update(dt, t, mode) {
        if (mode === 'play') {
          let tap;
          while ((tap = input.tap())) { const hit = k.pick(tap, cards.map((c) => c.obj)); if (hit) { cursor = cards.findIndex((c) => c.obj === hit.obj); flip(cards[cursor]); } }
          const d = input.dir();
          const N = cards.length;
          if (d === 'left') cursor = (cursor + N - 1) % N; else if (d === 'right') cursor = (cursor + 1) % N;
          else if (d === 'up') cursor = (cursor + N - 4) % N; else if (d === 'down') cursor = (cursor + 4) % N;
          if (input.pressA()) flip(cards[cursor]);
          if (wait > 0 && (wait -= dt) <= 0) { for (const c of open) c.up = false; open = []; k.play('back'); }
        }
        for (const c of cards) {
          c.turn += ((c.up || c.done ? 1 : 0) - c.turn) * Math.min(1, dt * 10);
          c.obj.rotation.z = c.turn * Math.PI;
          c.obj.position.y = 0.93 + Math.sin(c.turn * Math.PI) * 0.4;
          if (c.done) c.obj.scale.setScalar(1 + Math.sin(t * 3 + c.m) * 0.02);
        }
        const cur = cards[cursor];
        if (cur) { hl.position.x = cur.obj.position.x; hl.position.z = cur.obj.position.z; }
        ghost.position.set(Math.sin(t * 0.15) * 5, 3 + Math.sin(t * 0.9) * 0.25, -3.6);
        ghost.rotation.y = Math.sin(t * 0.3) * 0.3;
        if (mode === 'won') truck.position.x += dt * 0.6;
        animateKid(jinu, dt, false, mode === 'won' ? 'cheer' : null, t);
        animateKid(leo, dt, false, mode === 'won' ? 'cheer' : null, t);
        camera.position.set(0, 6.2, 4.6);
        camera.lookAt(0, 0.6, -0.3);
        if (camera.aspect < 1) { camera.position.set(0, 13, 4.2); camera.lookAt(0, 0.6, -0.4); }
      },
    };
  },
});
