// Level 15: Circe, 8:15 pm. Too much cake at the party, and the house goes silly: Jinu has bunny ears,
// the stuffed animals walk about, the colours glitch, and the game changes every few seconds, like a
// rapid-fire microgame collection. Win six little games to get both brothers into their pajamas.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, THREE, animateKid, mat, clamp } from '../kit/kit.js';

const NEED = 5;
const GAMES = ['pajamas', 'sock', 'pillow', 'brush', 'lights', 'cake'];
const SAYS = { pajamas: 'PAJAMAS ON!<small>Tap A fast!</small>', sock: 'CATCH THE SOCK!<small>Move under it</small>', pillow: 'DODGE THE PILLOWS!<small>Move left and right</small>', brush: 'BRUSH!<small>Left, right, left, right!</small>', lights: 'LIGHTS OFF!<small>Tap A when the lamp is RED</small>', cake: 'NO MORE CAKE!<small>Don\'t touch A!</small>' };

level({
  n: 15,
  intro: 'Way too much cake at the party! Now the house has gone silly: Jinu has bunny ears and the stuffed animals are walking around. Win quick little games to get both brothers into their pajamas.',
  how: ['Every few seconds there\'s a new tiny game. Read the big words and go!', 'Move: drag on the left or arrows. <b>A</b>: the button or Space.', 'Win 5 games. Lose one? No problem, the next one is already coming.'],
  a: 'A', tune: { beat: 0.17, lead: 'square', volume: 0.09, bass: [48, 53, 55, 50], melody: [[72, 1], [76, 1], [79, 1], [76, 1], [84, 2], [79, 2], [77, 1], [74, 1], [71, 1], [74, 1], [79, 2], [0, 2]] },
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#ffd6f0', sun: 2.3, dir: [3, 10, 7], hemi: 1.3, ground: '#c0a0c0' });
    scene.add(box(14, 0.2, 10, '#c8a0e0', [0, -0.1, 0]), box(14, 6, 0.2, '#a0e0c8', [0, 3, -4]), box(0.2, 6, 10, '#e0d0a0', [-7, 3, 0]));
    scene.add(box(3, 0.9, 1.2, '#e85d5d', [-4, 0.45, -3]), box(3, 1.2, 0.3, '#e85d5d', [-4, 1, -3.5]));   // sofa
    const lamp = new THREE.Group(); lamp.add(cyl(0.05, 0.05, 1.6, '#555', [0, 0.8, 0]));
    const shade = cyl(0.3, 0.45, 0.45, mat('#ffe066', { emissive: '#ffe066', glow: 1 }), [0, 1.75, 0]); lamp.add(shade);
    lamp.position.set(4.5, 0, -3); scene.add(lamp);
    const minu = cast.minu(); scene.add(minu);
    const jinu = cast.jinu(); jinu.position.set(-2.4, 0, 0.5); scene.add(jinu);
    for (const s of [-1, 1]) { const ear = box(0.1, 0.5, 0.05, '#ffffff', [s * 0.1, 0.35, 0]); ear.rotation.z = s * 0.2; jinu.userData.head.add(ear); }
    const bob = cast.bob(), rhino = cast.rhino(); bob.scale.setScalar(2); rhino.scale.setScalar(2); scene.add(bob, rhino);
    const props = new THREE.Group(); scene.add(props);
    const canvas = document.getElementById('view');

    let i, wins, round, gT, state, mx, data, speed, lastResult, ready = 0;
    function begin() {
      const g = GAMES[round % GAMES.length];
      props.clear();
      state = { g, ok: g === 'pillow' || g === 'cake', done: false };
      data = {};
      if (g === 'pajamas') { data.taps = 0; data.pj = box(0.9, 0.9, 0.5, '#8fb8e0', [0, 4, 0]); props.add(data.pj); }
      if (g === 'sock') { data.x = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 2); data.sock = box(0.3, 0.12, 0.5, '#ff9ec7', [0, 5, 0]); props.add(data.sock); }
      if (g === 'pillow') { data.p = [0, 1].map((j) => { const p = box(0.9, 0.5, 0.6, '#ffffff', [0, 1, 0]); props.add(p); return { p, side: j ? 1 : -1, t: -j * 1.2 }; }); }
      if (g === 'brush') { data.n = 0; data.last = null; data.brush = box(0.06, 0.06, 0.5, '#5ab0ff', [0, 1.6, 0.4]); props.add(data.brush); }
      if (g === 'lights') { data.red = false; data.flip = 0.4; data.waited = false; }
      if (g === 'cake') { data.cake = cyl(0.5, 0.5, 0.5, '#f5d0e0', [0, 1.1, 1.3]); props.add(data.cake, ball(0.08, '#e85d5d', [0, 1.4, 1.3])); }
      gT = 5.5 / speed;
      ready = 1.4;                       // read the instruction first: the clock waits
      input.clear();
      k.big(SAYS[g], 1.6);
      // glitch: new colours each game
      canvas.style.filter = `hue-rotate(${Math.floor(Math.random() * 360)}deg) saturate(1.3)`;
      k.play('select');
    }
    function finish(ok) {
      if (state.done) return;
      state.done = true; state.ok = ok;
      if (ok) { wins++; k.play('star'); k.big('✔ YES!', 0.7); } else { k.play('wrong'); k.big('✘ Oops!', 0.7); }
      lastResult = 0.9;
      k.score(`Pajama points ${wins} / ${NEED}`);
    }
    function reset() { wins = 0; round = 0; speed = 1; mx = 0; lastResult = 0; canvas.style.filter = ''; k.goal('Get into your pajamas!'); k.score(`Pajama points 0 / ${NEED}`); begin(); }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (mode !== 'play' && mode !== 'paused') canvas.style.filter = mode === 'won' ? '' : canvas.style.filter;
        if (run) {
          mx = clamp(mx + input.x * dt * 7, -5, 5);
          if (lastResult > 0) {
            lastResult -= dt;
            if (lastResult <= 0) {
              if (wins >= NEED) { canvas.style.filter = ''; k.remember({ level15: true }); k.win('Both brothers are in their pajamas. The house slowly stops being silly… mostly. Jinu still has the bunny ears.', 'Pajamas on!'); return; }
              round++; if (round % GAMES.length === 0) { speed *= 1.08; k.say('A little faster!', 1); }
              begin();
            }
          } else if (ready > 0) {
            ready -= dt;
            if (ready <= 0) input.clear();
          } else {
            gT -= dt;
            const g = state.g;
            if (g === 'pajamas') {
              if (input.pressA()) { data.taps++; k.play('tap'); }
              data.pj.position.set(minu.position.x, 4 - data.taps * 0.33, 0);
              if (data.taps >= 7) finish(true);
            }
            if (g === 'sock') {
              const k1 = 1 - gT / (5.5 / speed);
              data.sock.position.set(data.x, 5 - k1 * 4.2, 0); data.sock.rotation.z = t * 8;
              if (k1 > 0.82) finish(Math.abs(mx - data.x) < 1.3);
            }
            if (g === 'pillow') {
              for (const p of data.p) {
                p.t += dt * speed;
                const x = p.side * (7 - p.t * 4.2);
                p.p.position.set(x, 1, 0); p.p.rotation.z = t * 6;
                if (p.t > 0 && Math.abs(x - mx) < 0.55 && p.t < 3.4) { finish(false); }
                if (p.t > 3.4) { p.t = -0.8; p.side *= -1; }
              }
            }
            if (g === 'brush') {
              let d;
              while ((d = input.dir())) if ((d === 'left' || d === 'right') && d !== data.last) { data.last = d; data.n++; k.play('tap'); }
              if (Math.abs(input.x) > 0.6) { const d2 = input.x > 0 ? 'right' : 'left'; if (d2 !== data.last) { data.last = d2; data.n++; k.play('tap'); } }
              data.brush.position.set(minu.position.x + (data.last === 'left' ? -0.12 : 0.12), 1.5, 0.35);
              if (data.n >= 6) finish(true);
            }
            if (g === 'lights') {
              data.flip -= dt;
              if (data.flip <= 0) { data.red = !data.red; data.flip = data.red ? 1.3 / speed : 0.6 + Math.random() * 0.8; }
              shade.material = data.red ? mat('#ff3030', { emissive: '#ff3030', glow: 2 }) : mat('#ffe066', { emissive: '#ffe066', glow: 1 });
              if (input.pressA()) { if (data.red) finish(true); else k.say('Not yet! Wait for RED.', 0.9); }
            } else shade.material = mat('#ffe066', { emissive: '#ffe066', glow: 1 });
            if (g === 'cake') { data.cake.rotation.y = t * 3; if (input.pressA()) finish(false); }
            if (gT <= 0) finish(state.g === 'pillow' || state.g === 'cake');
          }
        }
        minu.position.x = mx;
        animateKid(minu, dt, Math.abs(input.x) > 0.1 && run, null, t);
        animateKid(jinu, dt, true, null, t, { speed: 2 });
        jinu.position.set(Math.sin(t * 0.8) * 4, Math.abs(Math.sin(t * 6)) * 0.3, 1.2); jinu.rotation.y = Math.cos(t * 0.8) > 0 ? Math.PI / 2 : -Math.PI / 2;
        bob.position.set(-5 + Math.sin(t) * 0.5, 0, -1); bob.rotation.y = t;
        rhino.position.set(5, 0, -0.5 + Math.sin(t * 1.4)); rhino.rotation.y = Math.sin(t * 1.4) > 0 ? 0 : Math.PI;
        const portrait = camera.aspect < 1;
        camera.position.set(0, portrait ? 4.5 : 3.6, portrait ? 13 : 8.5);
        camera.lookAt(0, 1.2, 0);
        camera.rotateZ(Math.sin(t * 2.3) * 0.04);
      },
    };
  },
});
