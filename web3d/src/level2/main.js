// Level 2: Nestor, 9 am. Math against the clock in Mrs. L's class, like a quick math-puzzle site:
// twelve problems that climb from easy sums to powers, factorials and logs, a fuse on each one, and Bob turns his cube to clear a wrong answer.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, textPlane, THREE, animateKid, mat } from '../kit/kit.js';
import { makeProblem, ROUNDS, fuseFor, mathParts } from './problems.js';
import { newStreak, countAnswer, addHint, planeGap, stars, STREAK, PLANES, STICKERS } from './extras.js';

const STAR = ROUNDS - 1;

// The chalkboard: one big line for the problem (with real superscripts and subscripts, so 2¹⁰ and
// log₂ read clearly on a phone) and a smaller tip line under it when new notation shows up.
function makeBoard(w, h) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = Math.round(1024 * h / w);
  const g = c.getContext('2d');
  const FONT = 'Trebuchet MS, sans-serif';
  const line = (text, size, y, color) => {
    const parts = mathParts(text);
    let px = size, width;
    const measure = () => parts.reduce((sum, q) => { g.font = `bold ${q.sup || q.sub ? Math.round(px * 0.6) : px}px ${FONT}`; return sum + g.measureText(q.t).width; }, 0);
    while ((width = measure()) > c.width * 0.76 && px > 20) px -= 6;
    let x = (c.width - width) / 2;
    g.fillStyle = color; g.textAlign = 'left'; g.textBaseline = 'middle';
    for (const q of parts) {
      const small = q.sup || q.sub;
      g.font = `bold ${small ? Math.round(px * 0.6) : px}px ${FONT}`;
      g.fillText(q.t, x, y + (q.sup ? -px * 0.36 : q.sub ? px * 0.26 : 0));
      x += g.measureText(q.t).width;
    }
  };
  const draw = (text, tip) => {
    g.fillStyle = '#24412f'; g.fillRect(0, 0, c.width, c.height);
    line(text, 150, c.height * (tip ? 0.4 : 0.5), '#f4f4ee');
    if (tip) line(tip, 56, c.height * 0.82, '#ffe9a8');
  };
  draw('', '');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
  m.userData.setText = (text, tip = '') => { draw(text, tip); tex.needsUpdate = true; };
  return m;
}

level({
  n: 2,
  intro: 'Mrs. L has twelve problems on the board. They start easy and climb all the way to powers, factorials and logs! Answer each one before its fuse burns down.',
  how: ['Tap the right answer (or press 1, 2, 3).', 'Bob can clear a wrong answer: tap <b>Bob</b> (or B). He helps three times.', `🔥 Get ${STREAK} right in a row, quickly, and Bob earns another hint.`, '✈️ Paper planes glide across the class. Tap one to catch it for a sticker!', `Get ${STAR} or more right for a gold star. Gold star + ${STICKERS} stickers = 3 stars.`],
  stick: false, a: null, b: 'Bob<small>HINT</small>',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#f4ead8', sun: 2.2, dir: [-5, 9, 6], hemi: 1.2, ground: '#a08060' });
    // the room
    scene.add(box(12, 0.2, 12, '#b98a5a', [0, -0.1, 0], { rough: 0.6 }));
    scene.add(box(12, 4, 0.2, '#e9dfc8', [0, 2, -4]));
    scene.add(box(0.2, 4, 12, '#efe6d2', [-6, 2, 2]));
    scene.add(box(0.2, 4, 12, '#efe6d2', [6, 2, 2]));
    for (const z of [-1, 1.5, 4]) { const w = box(0.1, 1.6, 1.8, '#cfe8ff', [5.9, 2, z], { emissive: '#dff0ff', glow: 0.6 }); scene.add(w); }
    const board = makeBoard(5.6, 2.2);
    board.position.set(0, 2.2, -3.88);
    scene.add(board, box(5.9, 2.5, 0.08, '#7a5534', [0, 2.2, -3.93]));
    scene.add(textPlane('MRS. L · CLASS 4', { w: 2.2, h: 0.35, bg: '#ffd23f', font: 'bold 60px Trebuchet MS, sans-serif' }).translateX(0).translateY(3.65).translateZ(-3.85));
    // desks in rows
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
      const x = -3.3 + c * 2.2, z = 0.3 + r * 1.8;
      scene.add(box(1.2, 0.08, 0.7, '#d9b07a', [x, 0.75, z]), box(0.08, 0.75, 0.6, '#6a6f90', [x, 0.37, z]));
      if (!(r === 1 && c === 1)) { const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0'][(r + c) % 4]); kid.position.set(x, 0, z + 0.55); kid.rotation.y = Math.PI; kid.scale.setScalar(0.85); scene.add(kid); }
    }
    const minu = cast.minu();
    minu.position.set(-1.1, 0, 2.65); minu.rotation.y = Math.PI; minu.scale.setScalar(0.85);
    scene.add(minu);
    const bob = cast.bob();
    bob.position.set(-0.75, 0.8, 2.05); bob.scale.setScalar(0.7); bob.rotation.y = 0.4;
    scene.add(bob);
    const teacher = cast.kid('#b5446e', { pants: '#2f2f3a', hair: '#6b3e26', scale: 1.3 });
    teacher.position.set(3.4, 0, -3); teacher.rotation.y = -0.4;
    scene.add(teacher);
    // the fuse under the board
    const fuse = box(5.4, 0.08, 0.05, mat('#ff7b39', { emissive: '#ff7b39', glow: 1.5 }), [0, 0.98, -3.85], { shadow: false });
    scene.add(fuse);
    // a paper plane, folded from one sheet: two wings in a shallow V and a keel
    const plane = new THREE.Group();
    {
      const paper = mat('#bcd8ff', { rough: 0.85 }); paper.side = THREE.DoubleSide;
      const wing = new THREE.BufferGeometry();
      wing.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.35, 0, 0, -0.3, 0.2, 0.03, -0.3, 0, 0, 0.35, 0, 0, -0.3, -0.2, 0.03, -0.3, 0, 0, 0.35, 0, 0, -0.3, 0, -0.08, -0.25], 3));
      wing.computeVertexNormals();
      const m = new THREE.Mesh(wing, paper); m.castShadow = true;
      plane.add(m);
      plane.scale.setScalar(1.1);
    }
    plane.visible = false;
    scene.add(plane);
    const fly = { on: false, t: 0, wait: 0, dir: 1, z: 1, y: 2.6, n: 0 };
    camera.position.set(-1.1, 2.55, 5.4);
    camera.lookAt(0, 1.9, -3.9);

    const box3 = document.createElement('div');
    box3.className = 'kchoices l2';
    // The answers sit low, in one row along the bottom, so the board with the question stays clear on
    // phones (sideways too). Bob's button moves to the bottom-right corner beside them, and sound
    // captions sit just above the answers.
    const css = document.createElement('style');
    css.textContent = `
      .kchoices.l2 { left: calc(12px + var(--safe-l)); right: calc(100px + var(--safe-r)); bottom: calc(16px + var(--safe-b));
        transform: none; width: auto; max-width: 640px; flex-wrap: nowrap; }
      .kchoices.l2 button { flex: 1 1 0; min-width: 0; min-height: 60px; }
      @media (min-width: 900px) { .kchoices.l2 { left: 50%; right: auto; width: 640px; transform: translateX(-50%); } }
      #kpad .kbtn.b { right: 0; }
      #kcc { bottom: calc(92px + var(--safe-b)) !important; }`;
    document.head.append(css);
    document.getElementById('khud').append(box3);
    let p, i, right, fuseT, fuse0, hints, wait, answered, missed, streak, stickers;
    function next() {
      if (i >= ROUNDS) {
        const star = right >= STAR;
        const st = stars({ right, gold: STAR, stickers });
        k.remember({ level2: { right, stickers, stars: st } });
        k.win(`${right} of ${ROUNDS} right${star ? '. Mrs. L gives Minu a <b>gold star</b> ⭐' : '. Mrs. L says: "Great effort!"'}<br>✈️ Stickers: ${stickers} · 🔥 Best streak: ${streak.best}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, star ? 'Gold star!' : 'Class dismissed!');
        plane.visible = false; fly.on = false;
        box3.innerHTML = '';
        return;
      }
      p = makeProblem(i, Math.random);
      board.userData.setText(p.text, p.tip);
      fuse0 = fuseT = fuseFor(i); answered = false; missed = false;
      box3.innerHTML = '';
      p.choices.forEach((c, j) => {
        const b = document.createElement('button');
        b.textContent = c;
        b.onclick = () => choose(j);
        box3.append(b);
      });
      k.goal(`Problem ${i + 1} of ${ROUNDS}`);
    }
    function choose(j) {
      if (answered || k.mode() !== 'play') return;
      const b = box3.children[j];
      if (!b || b.classList.contains('wrong')) return;
      if (p.choices[j] === p.answer) {
        answered = true; right++; b.classList.add('right'); k.play('deliver'); wait = 0.9; i++;
        if (countAnswer(streak, !missed, fuseT / fuse0)) {
          const more = addHint(hints) > hints;
          hints = addHint(hints); input.setB(`Bob<small>HINT ×${hints}</small>`);
          k.big(`🔥 Hot streak!<small>${more ? 'Bob earns another hint' : 'Bob\'s hint pocket is full'}</small>`, 1.4); k.play('star');
        } else k.big(streak.run > 1 ? `Yes! 🔥${streak.run}` : 'Yes!');
      } else {
        missed = true; countAnswer(streak, false, 0);
        b.classList.add('wrong'); k.play('wrong'); fuseT -= 4; k.say('Not that one. Try again!', 1.4);
      }
      showScore();
    }
    window.addEventListener('keydown', (e) => { if (/^[1-4]$/.test(e.key)) choose(+e.key - 1); });
    function showScore() { k.score(`✔ ${right}${streak.run > 1 ? ` · 🔥${streak.run}` : ''} · ✈️ ${stickers}`); }
    // paper planes: one glides across the room every so often, a few in each class
    function updatePlane(dt, t) {
      if (!fly.on) {
        plane.visible = false;
        if (fly.n >= PLANES || i >= ROUNDS) return;
        if ((fly.wait -= dt) > 0) return;
        Object.assign(fly, { on: true, t: 0, dir: Math.random() < 0.5 ? 1 : -1, z: 1.2 + Math.random() * 1.8, y: 3.05 + Math.random() * 0.35 });
        fly.n++;
        k.play('whoosh');
      }
      fly.t += dt;
      const x = fly.dir * (-6.5 + fly.t * 2.6);
      plane.visible = true;
      plane.position.set(x, fly.y + Math.sin(fly.t * 2.2) * 0.25, fly.z + Math.sin(fly.t * 1.3) * 0.4);
      plane.rotation.set(0, fly.dir * Math.PI / 2, Math.sin(fly.t * 2.2) * 0.3);
      if (Math.abs(x) > 6.6 && fly.t > 1) { fly.on = false; fly.wait = planeGap(); }
      void t;
    }
    function tapPlane(tap) {
      if (!fly.on) return false;
      const s = k.worldToScreen(plane.position);
      if (Math.hypot(s.x - tap.x, s.y - tap.y) > Math.max(56, k.stage.W * 0.06)) return false;
      fly.on = false; fly.wait = planeGap(); stickers++;
      k.play('pop'); k.say(`You caught a paper plane! Inside: a sticker ⭐ (${stickers})`, 1.6);
      showScore();
      return true;
    }

    return {
      jump(n) { i = n; answered = false; next(); }, // for screenshots (?shots)
      reset() { i = 0; right = 0; hints = 3; wait = 0; stickers = 0; streak = newStreak(); Object.assign(fly, { on: false, wait: 5 + Math.random() * 3, n: 0 }); showScore(); input.setB(`Bob<small>HINT ×${hints}</small>`); next(); },
      plane: () => { fly.wait = 0; fly.on = false; }, // for screenshots (?shots): send a plane now
      update(dt, t, mode) {
        animateKid(teacher, dt, false, null, t);
        animateKid(minu, dt, false, null, t);
        bob.rotation.y = 0.4 + Math.sin(t * 2) * 0.15;
        if (mode !== 'play') return;
        updatePlane(dt, t);
        for (let tap; (tap = input.tap());) tapPlane(tap);
        if (input.pressB() && hints > 0 && !answered) {
          const bad = [...box3.children].findIndex((b, j) => p.choices[j] !== p.answer && !b.classList.contains('wrong'));
          if (bad >= 0) { box3.children[bad].classList.add('wrong'); hints--; k.play('pop'); k.say('Bob turns his cube: <b>not that one!</b>', 1.6); input.setB(`Bob<small>HINT ×${hints}</small>`); bob.rotation.z = 0.5; }
        }
        bob.rotation.z *= 0.92;
        if (answered) { if ((wait -= dt) <= 0) next(); return; }
        fuseT -= dt;
        fuse.scale.x = Math.max(0.001, fuseT / fuse0);
        fuse.position.x = -2.7 * (1 - fuse.scale.x);
        if (fuseT <= 0) { answered = true; countAnswer(streak, false, 0); showScore(); k.say(`Time! It was <b>${p.answer}</b>.`, 1.6); k.play('wrong'); wait = 1.6; i++; }
      },
    };
  },
});
