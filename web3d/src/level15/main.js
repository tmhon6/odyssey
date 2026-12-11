// Level 15: Circe, 8:15 pm. Too much cake at the party, and the house goes silly: Jinu has bunny ears,
// the stuffed animals walk about, the colours glitch, and the game changes every few seconds, like a
// rapid-fire microgame collection. Twelve little games come in a shuffled order and speed up every
// five wins; four hearts, so the level can be lost; the last game is a bedtime boss.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, audio, animateKid, mat, clamp } from '../kit/kit.js';
import { NEED, LIVES, makeBag, newRun, scoreGame, stageOf, speedOf, isBoss, tapsNeeded, brushesNeeded, makeArrows, copyArrow, nearestCup, tossLands, tooFast, starsToCatch, catches } from './rules.js';

const TUNE = { beat: 0.17, lead: 'square', volume: 0.09, bass: [48, 53, 55, 50], melody: [[72, 1], [76, 1], [79, 1], [76, 1], [84, 2], [79, 2], [77, 1], [74, 1], [71, 1], [74, 1], [79, 2], [0, 2]] };
const ARROW = { left: '⬅️', up: '⬆️', right: '➡️', down: '⬇️' };
const rand = (a, b) => a + Math.random() * (b - a);

// Bob spins round to look (the "freeze" game)
audio.addSounds(({ tone }) => ({
  peek: (t) => { tone(500, t, 0.12, { type: 'triangle', slide: 400, vol: 0.25 }); tone(1200, t + 0.12, 0.1, { type: 'triangle', vol: 0.2 }); },
}));

level({
  n: 15,
  intro: 'Way too much cake at the party! Now the house has gone silly: Jinu has bunny ears and the stuffed animals are walking around. Win quick little games to get both brothers into their pajamas before bedtime.',
  how: ['Every few seconds there\'s a new tiny game. Read the big words and go! The bar at the top is your time.', 'Move: drag on the left, or arrows. Arrow games: flick your thumb that way, or press the arrow keys. <b>A</b>: the button or Space.', `Win ${NEED} games. Every 5 wins it gets faster. You have ${LIVES} hearts 💖, and the last game is the big bedtime one.`],
  a: 'A', tune: TUNE,
  setup(k) {
    const { scene, camera, input } = k;
    const canvas = document.getElementById('view');

    // -- the living room at night -------------------------------------------------------------------
    k.light({ sky: '#1b1838', sun: 1.7, sunColor: '#ffd9b0', dir: [3, 10, 7], hemi: 1.15, ground: '#6a4a3a' });
    scene.add(box(14, 0.2, 16, '#9c7656', [0, -0.1, 3], { rough: 0.6 }));                         // wood floor
    scene.add(box(14, 8, 0.2, '#d9c7a6', [0, 4, -4]), box(0.2, 8, 16, '#cdb894', [-7, 4, 3]), box(0.2, 8, 16, '#cdb894', [7, 4, 3]));
    scene.add(box(14, 0.25, 0.1, '#f2ead8', [0, 0.12, -3.85]));                                  // skirting board
    const rug = cyl(3.2, 3.2, 0.03, '#7a4f8f', [0, 0.015, 0.3], { rough: 1 }); rug.scale.z = 0.55; scene.add(rug);
    // window with the night outside and a moon
    scene.add(box(2.6, 1.9, 0.08, '#f2ead8', [1.2, 3.4, -3.88]), box(2.3, 1.6, 0.1, mat('#22305e', { emissive: '#1a2550', glow: 0.6 }), [1.2, 3.4, -3.84]));
    scene.add(ball(0.22, mat('#fff6d6', { emissive: '#fff1c0', glow: 1.5 }), [1.8, 3.8, -3.78]), box(0.06, 1.6, 0.12, '#f2ead8', [1.2, 3.4, -3.8]));
    // sofa with cushions
    scene.add(box(3.2, 0.5, 1.2, '#8a3b3b', [-4, 0.45, -3]), box(3.2, 1.1, 0.35, '#7a3333', [-4, 1, -3.5]), box(0.3, 0.8, 1.2, '#7a3333', [-5.6, 0.7, -3]), box(0.3, 0.8, 1.2, '#7a3333', [-2.4, 0.7, -3]));
    scene.add(box(0.7, 0.6, 0.2, '#e8c35a', [-4.9, 1.0, -3.15]), box(0.7, 0.6, 0.2, '#5aa0c8', [-3.2, 1.0, -3.15]));
    // bookshelf
    scene.add(box(1.4, 2.6, 0.5, '#5e4130', [-1.7, 1.3, -3.6]));
    ['#c8553d', '#3d7fd9', '#e8c35a', '#5f8a56', '#9a6fb0'].forEach((c, i) => scene.add(box(0.18, 0.5, 0.35, c, [-2.2 + i * 0.24, 0.55 + (i % 2) * 1.0, -3.45])));
    // the lamp (it goes red in "Lights off") with a soft warm glow
    const lamp = new THREE.Group(); lamp.add(cyl(0.05, 0.05, 1.6, '#555', [0, 0.8, 0]), cyl(0.3, 0.3, 0.05, '#555', [0, 0.02, 0]));
    const lampOn = mat('#ffe066', { emissive: '#ffd25a', glow: 1.2 }), lampRed = mat('#ff3030', { emissive: '#ff3030', glow: 2.2 });
    const shade = cyl(0.3, 0.45, 0.45, lampOn, [0, 1.75, 0]); lamp.add(shade);
    const glow = new THREE.PointLight('#ffcf8a', 6, 9, 1.6); glow.position.set(0, 1.6, 0.3); lamp.add(glow);
    lamp.position.set(4.6, 0, -3); scene.add(lamp);

    const minu = cast.minu(); scene.add(minu);
    const jinu = cast.jinu(); scene.add(jinu);
    for (const s of [-1, 1]) { const ear = box(0.1, 0.5, 0.05, '#ffffff', [s * 0.1, 0.35, 0]); ear.rotation.z = s * 0.2; jinu.userData.head.add(ear); }
    const bob = cast.bob(), rhino = cast.rhino(), yellowy = cast.yellowy();
    bob.scale.setScalar(2); rhino.scale.setScalar(2); yellowy.scale.setScalar(1.6);
    scene.add(bob, rhino, yellowy);

    // -- the props for every game, made once and shown when needed ----------------------------------
    const P = {};
    const group = (...items) => { const g = new THREE.Group(); g.add(...items); g.visible = false; scene.add(g); return g; };
    P.pj = group(box(0.62, 0.55, 0.36, '#8fb8e0'), box(0.95, 0.16, 0.3, '#8fb8e0', [0, 0.18, 0]), ball(0.05, '#ffffff', [0, 0.1, 0.19]), ball(0.05, '#ffffff', [0, -0.1, 0.19]));
    P.sock = group(box(0.25, 0.5, 0.18, '#ff9ec7', [0, 0.1, 0]), box(0.25, 0.15, 0.4, '#ff9ec7', [0, -0.12, 0.1]), box(0.27, 0.1, 0.2, '#ffffff', [0, 0.33, 0]));
    P.sockShadow = group(cyl(0.4, 0.4, 0.01, mat('#000000', { opacity: 0.3 }), [0, 0.02, 0], { shadow: false }));
    P.pillows = [0, 1, 2, 3, 4].map(() => group(box(1.0, 0.35, 0.7, '#f4f1ea', [0, 0, 0], { rough: 0.95 })));
    P.marks = P.pillows.map(() => group(cyl(0.6, 0.6, 0.01, mat('#ff4060', { opacity: 0.45, emissive: '#ff4060', glow: 0.6 }), [0, 0.02, 0], { shadow: false })));
    P.brush = group(box(0.05, 0.05, 0.42, '#5ab0ff'), box(0.07, 0.08, 0.1, '#ffffff', [0, 0.05, 0.2]));
    P.cake = group(cyl(0.55, 0.55, 0.45, '#f5d0e0', [0, 0, 0]), cyl(0.56, 0.56, 0.08, '#e85d9b', [0, 0.2, 0]), ball(0.09, '#e83d3d', [0, 0.33, 0]), cyl(0.04, 0.04, 0.25, '#7fc8ff', [0.2, 0.35, 0.1]), cyl(0.7, 0.4, 0.06, '#ffffff', [0, -0.25, 0]));
    const decoy = textPlane('TAP A!', { w: 1.2, h: 0.6, bg: '#ffd23f', fg: '#c8203a', font: 'bold 120px Trebuchet MS, sans-serif' });
    P.decoy = group(decoy, cyl(0.03, 0.03, 0.9, '#8a6a4a', [0, -0.6, -0.02]));
    P.cups = [0, 1, 2].map(() => group(cyl(0.45, 0.6, 0.9, '#c8553d', [0, 0.45, 0], { rough: 0.5 }), cyl(0.12, 0.12, 0.12, '#e8a33d', [0, 0.95, 0])));
    P.bed = group(box(2.2, 0.45, 1.3, '#6b4a33', [0, 0.22, 0]), box(2.1, 0.22, 1.2, '#f4f1ea', [0, 0.55, 0]), box(2.1, 0.08, 0.8, '#6aa0d8', [0, 0.68, 0.2]));
    P.toss = group(box(0.9, 0.3, 0.6, '#ffd6e8', [0, 0, 0], { rough: 0.95 }));
    P.goal = group(cyl(0.9, 0.9, 0.02, mat('#5fd38a', { opacity: 0.6, emissive: '#5fd38a', glow: 0.8 }), [0, 0.02, 0], { shadow: false }), textPlane('🛏️', { w: 0.9, h: 0.9, bg: 'transparent', font: '160px sans-serif' }));
    P.goal.children[1].position.set(0, 1.2, 0);
    const bubbleMat = mat('#bfe8ff', { opacity: 0.45, rough: 0.05, emissive: '#7fc8ff', glow: 0.3 });
    P.bubbles = [0, 1, 2, 3, 4].map(() => group(ball(0.4, bubbleMat, [0, 0, 0], { shadow: false })));
    const starMat = mat('#ffe066', { emissive: '#ffc400', glow: 1.6, rough: 0.4 });
    P.stars = [0, 1, 2, 3, 4].map(() => group(new THREE.Mesh(new THREE.OctahedronGeometry(0.28), starMat)));
    P.zzz = group(textPlane('💤', { w: 0.9, h: 0.9, bg: 'transparent', font: '180px sans-serif' }));
    // confetti for a win: one InstancedMesh, so a burst costs one draw call
    const CONF = 48;
    const confetti = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 0.09, 0.02), new THREE.MeshStandardMaterial({ roughness: 0.6 }), CONF);
    const cbits = Array.from({ length: CONF }, (_, i) => { confetti.setColorAt(i, new THREE.Color().setHSL(i / CONF, 0.8, 0.6)); return { p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: Math.random() * 6 }; });
    confetti.frustumCulled = false; scene.add(confetti);
    const tmp = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1);
    function burst(x, y, z) { for (const b of cbits) { b.p.set(x, y, z); b.v.set(rand(-3, 3), rand(3, 7), rand(-1.5, 2)); } }

    // -- the timer bar ------------------------------------------------------------------------------
    document.getElementById('ksay').style.top = 'calc(80px + var(--safe-t, 0px))';      // under the timer bar
    const fuse = document.createElement('div');
    fuse.style.cssText = 'position:fixed;left:50%;top:calc(var(--safe-t,0px) + 56px);transform:translateX(-50%);width:min(60vw,420px);height:12px;border-radius:8px;background:rgba(31,35,64,.6);border:2px solid #fff;overflow:hidden;pointer-events:none;z-index:5;display:none';
    const fuseFill = document.createElement('i');
    fuseFill.style.cssText = 'display:block;height:100%;width:100%;background:#5fd38a;transition:background .2s';
    fuse.append(fuseFill); document.body.append(fuse);

    // -- state --------------------------------------------------------------------------------------
    let run, next, g, gT, gMax, ready, after, d, mx, my, vy, moveRate, shakeT, punchT, roll, owned, pendingStart = true;
    const minuAt = () => minu.position;
    const hide = () => { for (const v of Object.values(P)) for (const o of [].concat(v)) o.visible = false; };
    const hud = () => {
      const hearts = '💖'.repeat(run.lives) + '🤍'.repeat(Math.max(0, LIVES - run.lives));
      k.score(`${hearts} · 🌙 ${run.wins}/${NEED}${run.streak >= 2 ? ` · 🔥${run.streak}` : ''}`);
    };

    // Each game: say (the big words), goal (top bar), time (seconds at speed 1), survive (win when the
    // time runs out), start(), update(dt, t) → true / false to finish early.
    const S = () => stageOf(run.wins), V = () => speedOf(run.wins);
    const G = {
      pajamas: {
        say: 'PAJAMAS ON!<small>Tap A super fast!</small>', goal: 'Tap A to pull the pajamas on', time: 4,
        start() { d.taps = 0; d.need = tapsNeeded(run.wins); P.pj.visible = true; P.pj.position.set(mx, 4, 0.05); },
        update() {
          if (input.pressA()) { d.taps++; k.play('tap'); punchT = 0.08; }
          P.pj.position.set(mx, 1.05 + 3 * (1 - d.taps / d.need), 0.05);
          k.say(`👕 ${d.taps} / ${d.need}`, 0.3);
          if (d.taps >= d.need) return true;
        },
      },
      sock: {
        say: 'CATCH THE SOCK!<small>Move under it</small>', goal: 'Move under the falling sock', time: 3.6,
        start() {
          let x; do x = rand(-4.5, 4.5); while (Math.abs(x - mx) < 3);
          d.x0 = x; d.fall = 2.4 / V(); d.e = 0; P.sock.visible = P.sockShadow.visible = true;
          P.sock.position.set(x, 5, 0.2); P.sockShadow.position.set(x, 0, 0.2); P.sockShadow.scale.setScalar(0.5);
        },
        update(dt, t) {
          d.e += dt;
          const f = Math.min(1, d.e / d.fall);
          d.x = clamp(d.x0 + (S() ? Math.sin(d.e * 3) * 1.6 : 0), -5, 5);
          P.sock.position.set(d.x, 5 - f * 4, 0.2); P.sock.rotation.z = t * 7;
          P.sockShadow.position.set(d.x, 0, 0.2); P.sockShadow.scale.setScalar(0.5 + f);
          if (f >= 1) return Math.abs(mx - d.x) < 1.0;
        },
      },
      pillow: {
        say: 'DODGE THE PILLOWS!<small>Watch for the red spots</small>', goal: 'Move away from the red spots', time: 4.2, survive: true,
        start() {
          d.n = 3 + S(); d.e = 0;
          d.drops = Array.from({ length: d.n }, (_, i) => ({ at: 0.2 + i * 0.85 / V(), x: 0, y: 9, aimed: false, fell: false }));
        },
        update(dt) {
          d.e += dt;
          for (let i = 0; i < d.n; i++) {
            const p = d.drops[i], o = P.pillows[i], mk = P.marks[i];
            if (d.e < p.at) continue;
            if (!p.aimed) { p.aimed = true; p.x = clamp(mx + rand(-0.8, 0.8), -5, 5); mk.visible = o.visible = true; }
            const f = (d.e - p.at) / (0.75 / V());              // a short warning, then it drops
            p.y = f < 1 ? 7 : Math.max(0.2, 7 - (f - 1) * 22);
            o.position.set(p.x, p.y, 0); o.rotation.y = p.x;
            mk.position.set(p.x, 0, 0); mk.scale.setScalar(0.6 + Math.min(1, f) * 0.5);
            if (p.y > 0.2 && p.y < 1.6 && Math.abs(p.x - mx) < 0.75) { d.why = 'Bonk! A pillow got you.'; return false; }
            if (p.y <= 0.2 && !p.fell) { p.fell = true; mk.visible = false; k.play('drop'); }
          }
        },
      },
      brush: {
        say: 'BRUSH YOUR TEETH!<small>Left, right, left, right!</small>', goal: 'Left, right, left, right!', time: 4.5,
        start() { d.n = 0; d.need = brushesNeeded(run.wins); d.last = null; P.brush.visible = true; P.brush.position.set(mx + 0.1, 1.32, 0.3); },
        update() {
          const step = (dir) => { if ((dir === 'left' || dir === 'right') && dir !== d.last) { d.last = dir; d.n++; k.play('tap'); } };
          let dir; while ((dir = input.dir())) step(dir);
          if (Math.abs(input.x) > 0.6) step(input.x > 0 ? 'right' : 'left');
          P.brush.position.set(mx + (d.last === 'left' ? -0.1 : 0.1), 1.32, 0.3);
          minu.rotation.y = d.last === 'left' ? -0.25 : 0.25;
          k.say(`🪥 ${d.n} / ${d.need}`, 0.3);
          if (d.n >= d.need) return true;
        },
      },
      lights: {
        say: 'LIGHTS OFF!<small>Tap A only when the lamp is RED</small>', goal: 'Wait for RED, then tap A', time: 4.5,
        start() { d.red = false; d.flip = rand(0.6, 2.0) / V(); },
        update(dt) {
          d.flip -= dt;
          if (d.flip <= 0) { d.red = !d.red; d.flip = d.red ? 0.85 / V() : rand(0.5, 1.1); if (d.red) k.play('click'); }
          shade.material = d.red ? lampRed : lampOn;
          glow.color.set(d.red ? '#ff4040' : '#ffcf8a');
          if (input.pressA()) { if (d.red) return true; d.why = 'Too soon! The lamp was still yellow.'; return false; }
        },
        end() { shade.material = lampOn; glow.color.set('#ffcf8a'); },
      },
      cake: {
        say: 'NO MORE CAKE!<small>Don\'t touch A!</small>', goal: 'Don\'t tap A!', time: 3.2, survive: true,
        start() { P.cake.visible = true; P.cake.position.set(mx, 1.1, 1.2); d.e = 0; },
        update(dt, t) {
          d.e += dt;
          P.cake.position.set(mx + Math.sin(t * 3) * 0.4, 1.1 + Math.sin(t * 5) * 0.1, 1.2); P.cake.rotation.y = t * 3;
          // later on Jinu tries to trick you with a sign
          P.decoy.visible = S() > 0 && d.e > 0.6 && Math.sin(d.e * 9) > -0.3;
          P.decoy.position.set(jinu.position.x, 2.4, jinu.position.z + 0.1);
          if (input.pressA()) { d.why = 'Oh no, one more bite of cake!'; return false; }
        },
      },
      hop: {
        say: 'JUMP OVER RHINO!<small>Tap A to jump</small>', goal: 'Tap A to jump over Rhino', time: 6, survive: true,
        start() { d.side = Math.random() < 0.5 ? -1 : 1; d.passes = 1 + (S() > 0 ? 1 : 0); d.x = d.side * 8; d.wait = 0.3; owned.rhino = true; rhino.position.set(d.x, 0, 0); rhino.rotation.y = -d.side * Math.PI / 2; k.play('rhino'); },
        update(dt, t) {
          if (input.pressA() && my <= 0) { vy = 7.5; k.play('jump'); }
          if (d.wait > 0) { d.wait -= dt; return; }
          d.x -= d.side * dt * 9 * V();
          rhino.position.set(d.x, Math.abs(Math.sin(t * 14)) * 0.12, 0); rhino.rotation.y = -d.side * Math.PI / 2;
          if (Math.abs(d.x - mx) < 0.8 && my < 0.55) { d.why = 'Boing! Rhino bumped you.'; k.play('boing'); return false; }
          if (Math.abs(d.x) > 8.2) {
            if (--d.passes <= 0) return true;
            d.side = -d.side; d.wait = 0.4; k.play('rhino');
          }
        },
      },
      arrows: {
        say: 'BOB\'S PUZZLE!<small>Copy the arrows</small>', goal: 'Press the arrows in order', time: 5,
        start() { d.seq = makeArrows(run.wins); d.at = 0; owned.bob = true; bob.position.set(mx + 1.4, 0, 0.6); bob.rotation.y = -0.4; gT += d.seq.length * 0.35; gMax = gT; },
        update(dt, t) {
          k.say(d.seq.map((a, i) => `<span style="opacity:${i < d.at ? 0.3 : 1}">${ARROW[a]}</span>`).join(' '), 0.3);
          bob.position.set(mx + 1.4, Math.max(0, Math.sin(t * 10)) * 0.1, 0.6);
          let dir;
          while ((dir = input.dir())) {
            const r = copyArrow(d, dir);
            if (r === 'wrong') { d.why = `Bob wanted ${ARROW[d.seq[d.at]]}`; return false; }
            k.play('tap');
            if (r === 'done') return true;
          }
        },
      },
      cups: {
        say: 'WHERE\'S YELLOWY?<small>Watch the cups!</small>', goal: 'Stand by Yellowy\'s cup, tap A', time: 4.5,
        start() {
          d.x = [-3, 0, 3]; d.star = Math.floor(Math.random() * 3); d.e = 0;
          d.swaps = 2 + 2 * S(); d.dur = 0.55 / V(); d.swap = null; d.done = 0;
          d.show = 0.9; gT += d.show + d.swaps * d.dur; gMax = gT;
          P.cups.forEach((c, i) => { c.visible = true; c.position.set(d.x[i], i === d.star ? 1.2 : 0, 1.1); }); owned.yellowy = true;
          yellowy.position.set(d.x[d.star], 0.35, 1.1); yellowy.rotation.y = 0;
        },
        update(dt) {
          d.e += dt;
          const cupY = d.e < d.show * 0.75 ? 1.2 : 0;
          if (d.e > d.show && d.done < d.swaps) {
            if (!d.swap) { const a = Math.floor(Math.random() * 3); d.swap = { a, b: (a + 1 + Math.floor(Math.random() * 2)) % 3, t: 0, xa: d.x[a], xb: d.x[(a + 1) % 3] }; d.swap.xb = d.x[d.swap.b]; k.play('whoosh'); }
            d.swap.t += dt / d.dur;
            const f = Math.min(1, d.swap.t), e = f * f * (3 - 2 * f);
            d.x[d.swap.a] = d.swap.xa + (d.swap.xb - d.swap.xa) * e;
            d.x[d.swap.b] = d.swap.xb + (d.swap.xa - d.swap.xb) * e;
            d.lift = Math.sin(f * Math.PI) * 0.5;
            if (f >= 1) { d.swap = null; d.done++; d.lift = 0; }
          }
          P.cups.forEach((c, i) => {
            const swapping = d.swap && (i === d.swap.a || i === d.swap.b);
            c.position.set(d.x[i], i === d.star ? cupY : 0, 1.1 + (swapping ? (i === d.swap.a ? 0.6 : -0.6) * (d.lift || 0) : 0));
          });
          yellowy.position.set(d.x[d.star], 0.35, 1.1); yellowy.visible = cupY > 0 || d.reveal;
          if (d.done >= d.swaps && !d.asked) { d.asked = true; k.say('Which cup? Stand by it and tap A', 1.5); input.clear(); }
          if (d.asked && input.pressA()) {
            const pick = nearestCup(d.x, mx);
            d.reveal = true; P.cups[pick].position.y = 1.2;
            if (pick === d.star) return true;
            d.why = 'Not that cup! Yellowy was over here.'; P.cups[d.star].position.y = 1.2; return false;
          }
        },
        end() { yellowy.visible = true; },
      },
      toss: {
        say: 'PILLOW ON THE BED!<small>Tap A to drop it</small>', goal: 'Tap A when the pillow is over the bed', time: 4,
        start() { d.bed = rand(-3.5, 3.5); d.e = 0; d.drop = null; P.bed.visible = P.toss.visible = true; P.bed.position.set(d.bed, 0, -1.6); P.toss.position.set(0, 3.4, -1.6); },
        update(dt) {
          d.e += dt;
          if (d.drop === null) {
            d.px = Math.sin(d.e * 2.4 * V()) * 4.5;
            P.toss.position.set(d.px, 3.4, -1.6);
            if (input.pressA()) { d.drop = 0; k.play('whoosh'); }
          } else {
            d.drop += dt;
            P.toss.position.y = Math.max(0.95, 3.4 - d.drop * d.drop * 30);
            if (P.toss.position.y <= 0.95) {
              if (tossLands(d.px, d.bed, run.wins)) return true;
              d.why = 'It missed the bed!'; return false;
            }
          }
        },
      },
      freeze: {
        say: 'FREEZE WHEN BOB LOOKS!<small>Walk to the bed 🛏️</small>', goal: 'Walk right, but freeze when Bob turns!', time: 6.5,
        start() {
          mx = -5; moveRate = 3.2 * V(); d.phase = 'away'; d.pt = rand(0.8, 1.4) / V(); d.grace = 0;
          owned.bob = true; bob.position.set(5.9, 0, -1.4); P.goal.visible = true; P.goal.position.set(4.6, 0, 0);
        },
        update(dt) {
          d.pt -= dt;
          if (d.pt <= 0) {
            if (d.phase === 'away') { d.phase = 'turn'; d.pt = 0.3; }
            else if (d.phase === 'turn') { d.phase = 'look'; d.pt = 1.1; d.grace = 0.15; k.play('peek'); }
            else { d.phase = 'away'; d.pt = rand(0.7, 1.3) / V(); }
          }
          bob.rotation.y = d.phase === 'away' ? Math.PI / 2 : d.phase === 'turn' ? Math.PI / 2 - (1 - d.pt / 0.3) * Math.PI : -Math.PI / 2;
          if (d.phase === 'look') {
            d.grace -= dt;
            k.say('👀 Bob is looking!', 0.2);
            if (d.grace <= 0 && Math.abs(input.x) > 0.2) { d.why = 'Bob saw you move!'; return false; }
          }
          if (mx >= 4.4) return true;
        },
      },
      bubbles: {
        say: 'POP THE BUBBLES!<small>Move under one, tap A</small>', goal: 'Pop every bubble before it floats away', time: 6,
        start() {
          d.n = 3 + S(); d.e = 0; d.popped = 0;
          d.b = Array.from({ length: d.n }, (_, i) => ({ x: rand(-4.5, 4.5), at: i * 0.7 / V(), y: 0.4, on: false, gone: false }));
        },
        update(dt, t) {
          d.e += dt;
          for (let i = 0; i < d.n; i++) {
            const b = d.b[i], o = P.bubbles[i];
            if (b.gone || d.e < b.at) continue;
            if (!b.on) { b.on = true; o.visible = true; }
            b.y += dt * 0.75 * V();
            o.position.set(b.x + Math.sin(t * 2 + i) * 0.25, b.y, 0.4);
            if (b.y > 4.6) { d.why = 'A bubble floated away!'; return false; }
          }
          if (input.pressA()) {
            const hit = d.b.find((b) => b.on && !b.gone && Math.abs(b.x - mx) < 1.0 && b.y < 3.2);
            if (hit) { hit.gone = true; P.bubbles[d.b.indexOf(hit)].visible = false; d.popped++; k.play('pop'); burst(hit.x, hit.y, 0.4); }
            else k.play('tap');
          }
          if (d.popped >= d.n) return true;
        },
      },
      tiptoe: {
        say: 'TIPTOE PAST RHINO!<small>Tap A slowly… step… step…</small>', goal: 'Tap A to tiptoe to bed. Not too fast!', time: 6.5,
        start() {
          mx = -5; moveRate = 0; d.e = 0; d.last = -9;
          owned.rhino = true; rhino.position.set(0.2, 0, 0.9); rhino.rotation.y = 0;
          P.goal.visible = true; P.goal.position.set(4.6, 0, 0); P.zzz.visible = true;
        },
        update(dt, t) {
          d.e += dt;
          rhino.scale.y = rhino.scale.x * (1 + Math.sin(t * 2.2) * 0.04);
          P.zzz.position.set(0.6 + Math.sin(t) * 0.1, 1.5 + (t % 1.5) * 0.3, 0.9);
          if (input.pressA()) {
            if (tooFast(d.e - d.last, run.wins)) { d.why = 'Too fast! Rhino woke up. SNORT!'; k.play('rhino'); return false; }
            d.last = d.e; mx = Math.min(4.6, mx + 0.95); k.play('tap'); punchT = 0.05;
          }
          if (mx >= 4.4) return true;
        },
        end() { rhino.scale.y = rhino.scale.x; },
      },
      stars: {
        say: 'CATCH THE SLEEPY STARS!<small>Move under each one</small>', goal: 'Catch every falling star', time: 5.5,
        start() {
          d.n = starsToCatch(run.wins); d.e = 0; d.caught = 0;
          d.s = Array.from({ length: d.n }, (_, i) => ({ x: rand(-4.5, 4.5), at: 0.2 + i * 0.95 / V(), y: 5, on: false, done: false }));
        },
        update(dt, t) {
          d.e += dt;
          for (let i = 0; i < d.n; i++) {
            const s = d.s[i], o = P.stars[i];
            if (s.done || d.e < s.at) continue;
            if (!s.on) { s.on = true; o.visible = true; }
            s.y -= dt * 2.6 * V();
            o.position.set(s.x, s.y, 0.3); o.rotation.y = t * 4;
            if (s.y <= 1.2) {
              if (!catches(mx, s.x)) { d.why = 'A sleepy star landed on the floor!'; return false; }
              s.done = true; o.visible = false; d.caught++; k.play('pick'); burst(s.x, 1.2, 0.3);
            }
          }
          if (d.caught >= d.n) return true;
        },
      },
      // the boss, always last: tuck in all three stuffed animals
      tuck: {
        say: 'BEDTIME!<small>Tuck in Bob, Yellowy and Rhino: stand by each, tap A</small>', goal: 'Tuck in all three!', time: 8,
        start() {
          owned.bob = owned.rhino = owned.yellowy = true;
          const xs = [-4, 0, 4].sort(() => Math.random() - 0.5);
          d.toys = [bob, yellowy, rhino].map((o, i) => ({ o, x0: xs[i], x: xs[i], f: rand(1, 2), tucked: 0 }));
          d.left = 3; P.bed.visible = true; P.bed.position.set(-4, 0, -2.6);
          for (const toy of d.toys) toy.o.position.set(toy.x, toy.o === yellowy ? 0.6 : 0, 0.3);
        },
        update(dt, t) {
          for (const toy of d.toys) {
            if (toy.tucked) { toy.tucked = Math.min(1, toy.tucked + dt * 2); toy.o.position.lerp(tmp.set(-4.6 + d.toys.indexOf(toy) * 0.6, 0.75, -2.6), toy.tucked); continue; }
            toy.x = clamp(toy.x0 + Math.sin(t * toy.f * V()) * 1.8, -5, 5);
            toy.o.position.set(toy.x, toy.o === yellowy ? 0.6 + Math.sin(t * 4) * 0.2 : Math.abs(Math.sin(t * 8)) * 0.15, 0.3);
            toy.o.rotation.y = Math.cos(t * toy.f) > 0 ? Math.PI / 2 : -Math.PI / 2;
          }
          k.say(`🧸 ${3 - d.left} / 3 tucked in`, 0.3);
          if (input.pressA()) {
            const toy = d.toys.find((x) => !x.tucked && Math.abs(x.x - mx) < 1.1);
            if (toy) { toy.tucked = 0.01; d.left--; k.play('deliver'); burst(toy.x, 1, 0.3); }
          }
          if (d.left <= 0) return true;
        },
      },
    };

    function begin() {
      hide();
      owned = {}; d = { why: null };
      moveRate = 7; my = 0; vy = 0; minu.rotation.y = 0;
      const name = isBoss(run.wins) ? 'tuck' : next();
      g = G[name]; g.name = name;
      gT = gMax = g.time / V();
      g.start();
      ready = (S() === 0 ? 1.3 : 1.0) * (isBoss(run.wins) ? 1.5 : 1);
      after = 0;
      input.clear();
      k.big(g.say, ready + 0.2);
      k.goal(g.goal);
      canvas.style.filter = `hue-rotate(${Math.floor(rand(-70, 70) * (1 + S() * 0.4))}deg) saturate(${1.1 + S() * 0.1})`;   // the house goes a bit sillier each stage
      roll = (Math.random() < 0.5 ? -1 : 1) * (0.1 + S() * 0.05);
      fuse.style.display = 'block';
      k.play('select');
    }
    function finish(ok) {
      if (after > 0) return;
      g.end?.();
      const r = scoreGame(run, ok);
      hud();
      after = 0.85;
      fuse.style.display = 'none';
      if (ok) {
        k.play('star'); punchT = 0.35;
        k.big(r.hot ? `🔥 ${run.streak} IN A ROW!` : ['✔ YES!', '✔ NICE!', '✔ GOT IT!'][run.wins % 3], 0.8);
        burst(mx, 1.4 + my, 0.3);
      } else {
        k.play('wrong'); shakeT = 0.45;
        k.big('✘ Oops!', 0.8);
        if (d.why) k.say(d.why, 1.2);
      }
      if (r.won) after = 1.1;
      d.result = r;
    }
    function setTempo() {
      audio.setTune({ ...TUNE, beat: TUNE.beat / V() });
      if (k.mode() === 'play') audio.music(true);
    }
    function reset() {
      run = newRun(); if (!next?.forced) next = makeBag();
      mx = 0; my = 0; vy = 0; moveRate = 7; shakeT = punchT = 0; roll = 0; d = {};
      canvas.style.filter = ''; fuse.style.display = 'none';
      hide(); owned = {}; yellowy.visible = true; shade.material = lampOn; glow.color.set('#ffcf8a');
      audio.setTune(TUNE);
      k.goal('Get into your pajamas!');
      hud();
      g = null; after = 0; ready = 0;
      pendingStart = true;          // the first game starts on the first frame of play
    }

    // for screenshots and checks: ?shots lets a script pick the next game
    if (new URLSearchParams(location.search).has('shots')) window.__l15 = { force: (name) => { next = () => name; next.forced = true; }, run: () => run, game: () => g?.name, d: () => d, mx: () => mx, phase: () => (after > 0 ? 'after' : ready > 0 ? 'ready' : 'play') };
    return {
      reset,
      update(dt, t, mode) {
        const run_ = mode === 'play';
        if (mode === 'won' || mode === 'lost' || mode === 'title') { canvas.style.filter = ''; fuse.style.display = 'none'; }
        if (run_ && pendingStart) { pendingStart = false; begin(); }
        if (run_ && g) {
          if (!(ready > 0 && g.name === 'freeze')) mx = clamp(mx + input.x * dt * moveRate, -5, 5);
          if (after > 0) {
            after -= dt;
            if (after <= 0) {
              const r = d.result;
              if (r.won) { canvas.style.filter = ''; k.remember({ level15: true }); k.win(`Both brothers are in their pajamas and everyone is tucked in. The house slowly stops being silly… mostly. Jinu still has the bunny ears. Best streak: ${run.best} in a row!`, 'Pajamas on!'); return; }
              if (r.lost) { canvas.style.filter = ''; k.lose(`The house got too silly and Minu fell asleep in his clothes. You won ${run.wins} of ${NEED} games. Have another go!`, 'Too silly!'); return; }
              if (r.faster) { setTempo(); k.big(`⚡ FASTER! ⚡<small>${S() === 2 ? 'Super silly speed!' : 'Here we go!'}</small>`, 1.1); k.play('boing'); after = 1.1; d.result = { ...r, faster: false }; return; }
              begin();
            }
          } else if (ready > 0) {
            ready -= dt;
            if (ready <= 0) { input.clear(); k.play('tap'); }
          } else {
            gT -= dt;
            const res = g.update(dt, t);
            if (res === true || res === false) finish(res);
            else if (gT <= 0) { if (!g.survive && !d.why) d.why = 'Time\'s up!'; finish(!!g.survive); }
            // the ticking clock in the last second and a half
            const was = Math.ceil((gT + dt) * 2), now = Math.ceil(gT * 2);
            if (after <= 0 && gT < 1.5 && now !== was) k.play('tap');
          }
          const f = clamp(gT / gMax, 0, 1);
          fuseFill.style.width = `${(ready > 0 ? 1 : f) * 100}%`;
          fuseFill.style.background = f < 0.3 ? '#ff5a5a' : f < 0.6 ? '#ffd23f' : '#5fd38a';
        }
        // Minu (jumps only in Jump over Rhino)
        if (run_) { vy -= 22 * dt; my = Math.max(0, my + vy * dt); if (my === 0) vy = 0; }
        minu.position.set(mx, my, 0);
        if (!(g && g.name === 'brush' && after <= 0)) minu.rotation.y = Math.abs(input.x) > 0.1 && run_ ? (input.x > 0 ? 0.6 : -0.6) : 0;
        animateKid(minu, dt, Math.abs(input.x) > 0.1 && run_, after > 0 && d.result && d.result.hot ? 'cheer' : null, t);
        // the silly house: Jinu hops about, the stuffed animals wander when no game needs them
        animateKid(jinu, dt, true, null, t, { speed: 2 });
        jinu.position.set(Math.sin(t * 0.8) * 4, Math.abs(Math.sin(t * 6)) * 0.3, -1.8); jinu.rotation.y = Math.cos(t * 0.8) > 0 ? Math.PI / 2 : -Math.PI / 2;
        if (!owned?.bob) { bob.position.set(-5 + Math.sin(t) * 0.5, 0, -1.6); bob.rotation.y = t; }
        if (!owned?.rhino) { rhino.position.set(5.4, 0, -1.2 + Math.sin(t * 1.4) * 0.6); rhino.rotation.y = Math.sin(t * 1.4) > 0 ? 0 : Math.PI; }
        if (!owned?.yellowy) { yellowy.position.set(Math.sin(t * 0.6) * 3, 3.6 + Math.sin(t * 2) * 0.3, -2.6); yellowy.rotation.y = t * 2; }
        // confetti
        for (let i = 0; i < CONF; i++) {
          const b = cbits[i];
          if (b.p.y > -5) { b.v.y -= 12 * dt; b.p.addScaledVector(b.v, dt); b.r += dt * 8; }
          q4.setFromEuler(e4.set(b.r, b.r * 0.7, 0));
          confetti.setMatrixAt(i, m4.compose(b.p, q4, one));
        }
        confetti.instanceMatrix.needsUpdate = true;
        // the camera: a slow silly roll, a shake on a miss, a little punch-in on a win
        shakeT = Math.max(0, (shakeT || 0) - dt); punchT = Math.max(0, (punchT || 0) - dt);
        const portrait = camera.aspect < 1;
        const zoom = 1 - punchT * 0.15;
        // a phone held upright sees less of the room, so the camera follows Minu more
        const cx = mx * (portrait ? 0.7 : 0.15);
        camera.position.set(cx + (Math.random() - 0.5) * shakeT * 0.6, (portrait ? 5 : 3.6) + (Math.random() - 0.5) * shakeT * 0.4, (portrait ? 13.5 : 8.5) * zoom);
        camera.lookAt(cx * (portrait ? 1 : 0.6), portrait ? 1.9 : 1.3, 0);
        camera.rotateZ(Math.sin(t * 2.3) * 0.04 + (roll || 0) * Math.sin(t * 1.1));
      },
    };
  },
});
