// Level 13: Nausicaa, 6:30 pm, fun night on the school field. An aim-and-launch game in the dark:
// Jinu lost a shoe, and every firework Minu sends up lights a patch of the field for a moment. A kind
// classmate, Kasper, helps look, and Yellowy the star glows to point the way.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, THREE, animateKid, mat, rng, clamp } from '../kit/kit.js';
import { LOST, lostSpots, lit, stars, FEW } from './extras.js';

const FIELD = 16;

level({
  n: 13,
  intro: 'Fun night at school! But in all the running around, Jinu lost a shoe somewhere on the dark field. Launch fireworks to light it up and find the shoe.',
  how: ['Tap anywhere on the field to send a firework there.', 'On a computer: move the target with the arrows, Space to launch.', 'If you look a while, Yellowy glows and points the way.', '🎆 Tap <b>BIG</b> (or B) once for a giant firework that lights up a much bigger patch.', `🧢 Other kids lost things too! Light them up for the lost-and-found. Find the shoe in ${FEW} fireworks or fewer for a star.`],
  stick: false, a: null, b: 'BIG<small>×1</small>', tune: { beat: 0.4, lead: 'sine', volume: 0.12, bass: [45, 41, 48, 43], melody: [[76, 2], [74, 1], [72, 1], [74, 2], [69, 2], [72, 2], [71, 1], [69, 1], [67, 4]] },
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#070a1c', sun: 0.25, sunColor: '#8090ff', dir: [-4, 10, 4], hemi: 0.12, ground: '#101018', size: 26 });
    k.ground(80, 80, '#2f4a2a');
    // field lines, goals, a few bits of fun-night stuff (and things that look like a shoe from far off)
    scene.add(box(0.15, 0.02, FIELD * 2, '#e8e8e8', [0, 0.02, 0], { shadow: false }));
    for (const s of [-1, 1]) { const g = new THREE.Group(); g.add(cyl(0.06, 0.06, 2, '#e8e8e8', [-1.5, 1, 0]), cyl(0.06, 0.06, 2, '#e8e8e8', [1.5, 1, 0]), box(3.1, 0.12, 0.12, '#e8e8e8', [0, 2, 0])); g.position.set(0, 0, s * FIELD); scene.add(g); }
    const r = rng(Math.floor(Math.random() * 1000) + 1);
    for (let i = 0; i < 22; i++) {
      const kind = i % 4;
      const p = [(r() - 0.5) * FIELD * 1.8, (r() - 0.5) * FIELD * 1.8];
      if (kind === 0) scene.add(ball(0.25, ['#e85d5d', '#5ab0ff', '#ffd23f'][i % 3], [p[0], 0.25, p[1]]));
      else if (kind === 1) scene.add(cyl(0.04, 0.22, 0.5, '#ff7b39', [p[0], 0.25, p[1]]));
      else if (kind === 2) scene.add(box(0.5, 0.15, 0.3, '#5a5a6a', [p[0], 0.08, p[1]]));
      else scene.add(box(0.4, 0.3, 0.4, '#c9a46a', [p[0], 0.15, p[1]]));
    }
    // the shoe
    const shoe = new THREE.Group();
    shoe.add(box(0.5, 0.18, 0.22, '#d9b44a', [0, 0.09, 0]), box(0.22, 0.2, 0.22, '#d9b44a', [-0.14, 0.24, 0]), box(0.52, 0.04, 0.24, '#ffffff', [0, 0.02, 0]));
    scene.add(shoe);
    // the other lost things: a cap, a mitten and a water bottle
    const lostObjs = LOST.map((l) => {
      const g = new THREE.Group();
      if (l.id === 'cap') { const c = ball(0.2, '#d94f3d', [0, 0.05, 0]); c.scale.set(1, 0.6, 1); g.add(c, box(0.22, 0.03, 0.18, '#d94f3d', [0, 0.03, 0.2])); }
      else if (l.id === 'mitten') { g.add(box(0.22, 0.06, 0.3, '#5ab0ff', [0, 0.04, 0]), box(0.08, 0.06, 0.12, '#ffffff', [0.14, 0.04, 0.06]), box(0.24, 0.07, 0.06, '#ffffff', [0, 0.04, -0.16])); }
      else { const b = cyl(0.08, 0.08, 0.36, '#3a7fd9', [0, 0.08, 0], { metal: 0.4, rough: 0.3 }); b.rotation.z = Math.PI / 2; g.add(b, cyl(0.05, 0.05, 0.06, '#e8e8e8', [0.21, 0.08, 0]).rotateZ(Math.PI / 2)); }
      g.scale.setScalar(1.6);
      scene.add(g);
      return { ...l, g, got: false };
    });
    // a soft glow ring that marks a lost thing once a firework has lit it up
    const glowGeo = new THREE.RingGeometry(0.35, 0.55, 24);
    lostObjs.forEach((o) => { const r = new THREE.Mesh(glowGeo, mat('#ffd23f', { emissive: '#ffd23f', glow: 2, opacity: 0.8 })); r.rotation.x = -Math.PI / 2; r.position.y = 0.03; r.visible = false; o.g.add(r); o.ring = r; });
    const minu = cast.minu(), jinu = cast.jinu(), ruby = cast.hero('#c77dff', { hair: '#3a2210', scale: 0.98 });
    scene.add(minu, jinu, ruby);
    const yellowy = cast.yellowy(); yellowy.scale.setScalar(1.6); scene.add(yellowy);
    const ylight = new THREE.PointLight('#ffd23f', 0, 5, 2); yellowy.add(ylight);
    // the crosshair
    const aim = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.65, 32), mat('#ffd23f', { emissive: '#ffd23f', glow: 2, opacity: 0.8 }));
    aim.rotation.x = -Math.PI / 2; aim.position.y = 0.05; scene.add(aim);
    // fireworks
    const rockets = [], bursts = [];
    const spark = new THREE.SphereGeometry(0.09, 6, 4);
    const m4 = new THREE.Matrix4();
    const pool = [0, 1].map(() => { const l = new THREE.PointLight('#ffffff', 0, 16, 1.6); scene.add(l); return l; });
    let tries, found, aimP, hintOn, walkT, bigLeft, bigNext, lostGot;
    function launch(p) {
      if (rockets.length > 2) return;
      const m = ball(0.12, mat('#ffffff', { emissive: '#ffffff', glow: 3 }), [minu.position.x, 1, minu.position.z], { shadow: false });
      scene.add(m);
      rockets.push({ m, from: minu.position.clone().setY(1), to: new THREE.Vector3(p.x, 9, p.z), t: 0, big: bigNext });
      if (bigNext) { m.scale.setScalar(2.2); bigNext = false; }
      k.play('whoosh');
    }
    function burst(at, big = false) {
      const color = ['#ff6a5a', '#5ab0ff', '#8fe07a', '#ffd23f', '#c77dff'][tries % 5];
      // lights are made once up front: adding one mid-game makes every material rebuild (a stutter)
      const light = pool.find((l) => !l.userData.busy) || pool[0];
      light.userData.busy = true; light.color.set(color);
      light.position.copy(at).setY(6);
      // all the sparks of one burst are a single instanced mesh: one draw instead of forty
      const inst = new THREE.InstancedMesh(spark, mat(color, { emissive: color, glow: 3 }), 40);
      inst.frustumCulled = false;
      scene.add(inst);
      const sparks = Array.from({ length: 40 }, () => ({ p: at.clone(), v: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.3, Math.random() - 0.5).normalize().multiplyScalar((3 + Math.random() * 2) * (big ? 2 : 1)) }));
      bursts.push({ light, inst, sparks, t: 0, big });
      // lost things the burst lights up
      let gotNow = 0;
      for (const o of lostObjs) {
        if (o.got || !lit(at, o.g.position, big)) continue;
        o.got = true; o.ring.visible = true; lostGot++; gotNow++;
        k.play('chime');
        k.say(`💡 ${o.name[0].toUpperCase()}${o.name.slice(1)}! Kasper: "That's ${o.owner}'s! I'll take it to the lost-and-found."`, 2.6);
      }
      k.play('starpunch');
      tries++;
      const d = Math.hypot(at.x - shoe.position.x, at.z - shoe.position.z);
      if (lit(at, shoe.position, big) && !found) {
        found = true; walkT = 0;
        k.big('There it is!');
        k.say('Kasper: "I see it! Over there, by the light!"', 2.6);
        k.goal('Kasper runs to get the shoe');
      } else if (!found && !gotNow) {
        k.say(d < 5 ? 'Close! Something yellow glinted nearby…' : tries % 2 ? 'Nothing here. Try another spot!' : 'Kasper: "Not here. Let\'s try over there!"', 1.8);
        if (tries >= 7 && !hintOn) { hintOn = true; k.say('Yellowy starts to glow… follow the star!', 2.4); k.play('chime'); }
      }
    }
    function reset() {
      for (const b of bursts) { b.light.intensity = 0; b.light.userData.busy = false; scene.remove(b.inst); b.inst.dispose(); }
      bursts.length = 0;
      for (const rk of rockets) scene.remove(rk.m);
      rockets.length = 0;
      tries = 0; found = false; hintOn = false; walkT = -1;
      const a = Math.random() * Math.PI * 2, d = 6 + Math.random() * 7;
      shoe.position.set(Math.cos(a) * d, 0, clamp(Math.sin(a) * d, -FIELD + 1, FIELD - 1));
      shoe.rotation.y = Math.random() * 6;
      minu.position.set(0, 0, FIELD * 0.7); jinu.position.set(-1, 0, FIELD * 0.7 + 0.5); ruby.position.set(1.2, 0, FIELD * 0.7 - 0.3);
      aimP = new THREE.Vector3(0, 0, 0);
      bigLeft = 1; bigNext = false; lostGot = 0; input.setB('BIG<small>×1</small>');
      lostSpots(shoe.position, FIELD).forEach((p, i) => { const o = lostObjs[i]; o.g.position.set(p.x, 0, p.z); o.g.rotation.y = Math.random() * 6; o.got = false; o.ring.visible = false; });
      k.goal('Find Jinu\'s shoe 👟'); k.score(`Fireworks 0 · 🧢 0 / ${LOST.length}`);
    }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (run && !found) {
          aimP.x = clamp(aimP.x + input.x * dt * 9, -FIELD, FIELD);
          aimP.z = clamp(aimP.z + input.y * dt * 9, -FIELD, FIELD);
          let tap;
          while ((tap = input.tap())) { const g = k.tapGround(tap); if (g) { aimP.set(clamp(g.x, -FIELD, FIELD), 0, clamp(g.z, -FIELD, FIELD)); launch(aimP); } }
          if (input.pressA()) launch(aimP);
          if (input.pressB()) {
            if (bigLeft > 0 && !bigNext) { bigLeft--; bigNext = true; input.setB('BIG<small>ready!</small>'); k.say('🎆 The BIG one is loaded! Tap the field to launch it.', 2); k.play('pop'); }
            else if (!bigLeft) k.say('That was the only big one!', 1.2);
          }
        }
        aim.position.set(aimP.x, 0.05, aimP.z);
        aim.visible = !found;
        aim.scale.setScalar(bigNext ? 2 : 1);
        for (const o of lostObjs) if (o.ring.visible) o.ring.scale.setScalar(1 + Math.sin(t * 4) * 0.15);
        for (let i = rockets.length - 1; i >= 0; i--) {
          const rk = rockets[i];
          rk.t += dt * 1.4;
          rk.m.position.lerpVectors(rk.from, rk.to, Math.min(1, rk.t));
          if (rk.t >= 1) { scene.remove(rk.m); rockets.splice(i, 1); burst(rk.to, rk.big); if (rk.big) input.setB('BIG<small>×0</small>'); k.score(`Fireworks ${tries} · 🧢 ${lostGot} / ${LOST.length}`); }
        }
        for (let i = bursts.length - 1; i >= 0; i--) {
          const b = bursts[i];
          b.t += dt;
          b.light.intensity = (b.big ? 320 : 120) * Math.max(0, 1 - b.t / 2.6);
          const size = Math.max(0.01, 1 - b.t / 2);
          b.sparks.forEach((s, j) => { s.v.y -= dt * 2; s.p.addScaledVector(s.v, dt); m4.makeScale(size, size, size).setPosition(s.p); b.inst.setMatrixAt(j, m4); });
          b.inst.instanceMatrix.needsUpdate = true;
          if (b.t > 2.6) { b.light.intensity = 0; b.light.userData.busy = false; scene.remove(b.inst); b.inst.dispose(); bursts.splice(i, 1); }
        }
        // Yellowy floats by Minu; once hinting, she drifts toward the shoe and glows
        const home = minu.position.clone().add(new THREE.Vector3(0.6, 2.4, 0));
        const target = hintOn || found ? shoe.position.clone().add(new THREE.Vector3(0, 2 + Math.sin(t * 3) * 0.2, 0)) : home;
        yellowy.position.lerp(hintOn && !found ? home.clone().lerp(target, 0.5 + Math.sin(t) * 0.15) : target, Math.min(1, dt * 1.5));
        yellowy.rotation.y = t;
        ylight.intensity = hintOn || found ? 6 + Math.sin(t * 5) * 3 : 1.5;
        // Kasper runs to the shoe and brings it back
        if (found && walkT >= 0) {
          walkT += dt;
          const there = shoe.position.clone().add(new THREE.Vector3(0.5, 0, 0.5));
          const back = jinu.position.clone().add(new THREE.Vector3(1, 0, -0.5));
          const k1 = clamp(walkT / 2.2, 0, 1), k2 = clamp((walkT - 2.6) / 2.2, 0, 1);
          ruby.position.copy(k2 > 0 ? there.clone().lerp(back, k2) : ruby.position.clone().lerp(there, Math.min(1, dt * 2.2 / Math.max(0.1, 1 - k1 + 0.05))));
          ruby.lookAt(k2 > 0 ? back : there);
          if (walkT > 2.6) shoe.position.copy(ruby.position).setY(0.9);
          if (walkT > 5) {
            walkT = -1;
            const st = stars({ tries, found: lostGot });
            k.remember({ level13: { tries, lost: lostGot, stars: st } });
            k.win(`Kasper found the shoe with Minu's ${tries} firework${tries === 1 ? '' : 's'}. Jinu hops on one foot, then puts it on: "Thanks, Kasper!"<br>🧢 Lost things found: ${lostGot} of ${LOST.length}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Found it!');
          }
        }
        animateKid(minu, dt, false, rockets.length ? 'cheer' : null, t);
        animateKid(jinu, dt, false, null, t);
        animateKid(ruby, dt, found && walkT >= 0, null, t);
        minu.rotation.y = Math.atan2(aimP.x - minu.position.x, aimP.z - minu.position.z);
        const portrait = camera.aspect < 1;
        camera.position.set(0, portrait ? 30 : 17, FIELD + (portrait ? 14 : 10));
        camera.lookAt(0, 0, portrait ? 0 : -1);
      },
    };
  },
});
