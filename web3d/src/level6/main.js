// Level 6: Hades, 10:30 am. Jinu's best friend Leo is moving away today. For one last ride the
// teacher pulls the two of them slowly round the kindergarten yard in the class wagon (a quiet
// procession, like the carriage ride in Joyce's chapter), and Fuzzy, the friendly ghost bear, shows
// Jinu the pale shades of all the fun they had there: the slide, the swings, the giant puddle...
// Jinu takes a photo of each memory to make Leo a goodbye album. A photographed memory fills back in
// with colour. Catching its big moment, framed well, gives the most stars. Fuzzy's twin little
// brothers, Happy Baba and Sad Baba, hide in the yard for bonus photos. An on-rails photo ride:
// no clock and no way to lose; if a memory is missed, the wagon simply goes round again.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, cyl, THREE, animateKid, mat, audio, clamp } from '../kit/kit.js';
import { addPoints } from '../points.js';
import { dress, outfitLook } from '../level4/clothes.js';
import { MEMORIES, BABAS, CRITTERS, SPEED, loopAt, besidePath, judge, praise, peek } from './photo.js';
import { buildMemory, ghostBear } from './scenes.js';
import { buildYard, OAK, TRUCK } from './yard.js';

const QUIET = { beat: 0.55, lead: 'sine', volume: 0.14, bass: [45, 41, 43, 40], melody: [[69, 2], [72, 1], [71, 1], [69, 2], [64, 2], [65, 2], [67, 1], [65, 1], [64, 4]] };
const PLACE = { slide: 'the slide', swings: 'the swings', sand: 'the sandbox', ball: 'the ball field', puddle: 'the big puddle', cookie: 'the bench', roar: 'the big tree', seesaw: 'the seesaw' };
const START = -0.04;   // the wagon starts just before the gate's end of the loop

audio.addSounds(({ tone, noise }) => ({
  shutter: (t) => { noise(t, 0.025, 0.3); tone(1500, t, 0.02, { type: 'square', vol: 0.08 }); noise(t + 0.08, 0.04, 0.22); },
}));

const css = document.createElement('style');
css.textContent = `
  #vf { position: fixed; pointer-events: none; z-index: 1; transform: translate(-50%, -50%); }
  #vf i { position: absolute; width: 22%; height: 26%; border: 0 solid rgba(255,255,255,0.92); filter: drop-shadow(0 0 3px rgba(0,0,0,0.6)); }
  #vf i:nth-child(1) { left: 0; top: 0; border-width: 4px 0 0 4px; border-radius: 8px 0 0 0; }
  #vf i:nth-child(2) { right: 0; top: 0; border-width: 4px 4px 0 0; border-radius: 0 8px 0 0; }
  #vf i:nth-child(3) { left: 0; bottom: 0; border-width: 0 0 4px 4px; border-radius: 0 0 0 8px; }
  #vf i:nth-child(4) { right: 0; bottom: 0; border-width: 0 4px 4px 0; border-radius: 0 0 8px 0; }
  #vf b { position: absolute; left: 50%; top: 50%; width: 14px; height: 14px; margin: -7px 0 0 -7px; border: 2px solid rgba(255,255,255,0.8); border-radius: 50%; }
  #vf.ready b { border-color: #ffd23f; background: rgba(255,210,63,0.25); }
  #flash { position: fixed; inset: 0; background: #fff; opacity: 0; pointer-events: none; z-index: 1; }
  #album { position: absolute; left: calc(10px + var(--safe-l)); bottom: calc(14px + var(--safe-b)); display: grid; grid-template-columns: repeat(4, 38px); gap: 5px; pointer-events: none; }
  #album span { width: 38px; height: 44px; background: rgba(255,255,255,0.28); border: 2px dashed rgba(255,255,255,0.7); border-radius: 4px; display: grid; place-items: center; font-size: 18px; color: rgba(255,255,255,0.8); line-height: 1; }
  #album span.got { background: #fffaf0; border: 0; border-bottom: 9px solid #fffaf0; box-shadow: 0 2px 6px rgba(0,0,0,0.35); animation: kpop 0.4s; }
  #album span small { display: block; font-size: 8px; letter-spacing: -1px; color: #d49a00; text-align: center; }
  #album span.new { transform: rotate(-4deg); }
`;
document.head.append(css);

level({
  n: 6,
  intro: "Leo, Jinu's best friend, is moving away today. For one last ride, the teacher pulls them round the yard in the class wagon, and Fuzzy the friendly ghost bear shows Jinu the shimmering memories of all their fun there. Take a photo of each memory to make Leo a goodbye album!",
  how: ['Tap a glowing memory to take its photo. Or drag to aim the frame and tap <b>SNAP</b>.', 'On a computer: arrows or WASD move the frame, Space takes the photo.', 'Catch the big moment (the top of the swing, the splash!) with the memory in the middle for ⭐⭐⭐. Missed one? The wagon goes round again.', 'Fuzzy\'s twin little brothers, Happy Baba and Sad Baba, are hiding in the yard. Can you get their photos too?'],
  stick: false, a: 'SNAP', tune: QUIET, fov: 55,
  setup(k) {
    const { scene, camera, input, stage } = k;
    const yard = buildYard(scene, stage.renderer);
    yard.setQuality(stage.quality);
    const ctx = { OAK, leaves: yard.leaves };

    // the memories round the loop, and the two hidden ghost bears
    const mems = MEMORIES.map((m) => { const mm = buildMemory(m, besidePath(m.at, m.side), ctx); scene.add(mm.group); return mm; });
    const babas = BABAS.map((b) => {
      const s = besidePath(b.at, b.side, b.off);
      const bear = ghostBear(0.42, b.id === 'sad' ? 'sad' : 'happy');
      bear.position.set(s.x, b.y, s.z); bear.rotation.y = s.face;
      scene.add(bear);
      return { ...b, bear, home: bear.position.clone(), found: false, centre: new THREE.Vector3(), height: 0.8 };
    });
    // a branch for Happy Baba to sit on
    { const s = besidePath(BABAS[0].at, BABAS[0].side, BABAS[0].off); const br = cyl(0.07, 0.1, 1.6, mat('#5b4634', { rough: 0.95 }), [s.x, BABAS[0].y - 0.35, s.z - 0.3]); br.rotation.z = Math.PI / 2; scene.add(br); }

    // surprise critters that peek out for a moment: a squirrel, a robin and a butterfly
    const critters = CRITTERS.map((c) => {
      const g = new THREE.Group();
      if (c.id === 'squirrel') {
        const fur = mat('#9a5a2e', { rough: 0.9 });
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), fur); body.scale.set(1, 1.25, 0.9); body.position.y = 0.2; g.add(body);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 8), fur).translateY(0.44).translateZ(0.04));
        for (const sx of [-1, 1]) g.add(new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.08, 6), fur).translateX(sx * 0.06).translateY(0.55));
        for (const sx of [-1, 1]) g.add(new THREE.Mesh(new THREE.SphereGeometry(0.018, 6, 4), mat('#111')).translateX(sx * 0.045).translateY(0.46).translateZ(0.13));
        const tail = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 8), mat('#b06a36', { rough: 1 })); tail.scale.set(0.8, 1.7, 0.7); tail.position.set(0, 0.36, -0.2); tail.rotation.x = -0.4; g.add(tail);
      } else if (c.id === 'robin') {
        const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), mat('#6a5a4a', { rough: 0.8 })); body.scale.set(1, 0.95, 1.3); g.add(body);
        const breast = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), mat('#e2622f', { rough: 0.8 })); breast.position.set(0, -0.02, 0.07); g.add(breast);
        g.add(new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 8), mat('#5a4a3a')).translateY(0.12).translateZ(0.1));
        g.add(new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.08, 6), mat('#e8b23a')).rotateX(Math.PI / 2).translateY(0.2).translateZ(-0.12));
        // a fence post to sit on
        const post = cyl(0.06, 0.06, 0.9, mat('#c9b08a', { rough: 0.9 }), [0, -0.58, 0]); g.add(post);
      } else {
        const wingM = mat('#ffb347', { rough: 0.6, emissive: '#ff8a2a', glow: 0.25 }); wingM.side = THREE.DoubleSide;
        const wings = [-1, 1].map((sx) => { const w = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), wingM); w.scale.set(1, 1.3, 1); w.position.x = sx * 0.15; const pv = new THREE.Group(); pv.add(w); g.add(pv); return pv; });
        g.add(cyl(0.015, 0.015, 0.22, mat('#2a2018'), [0, 0, 0]));
        g.userData.wings = wings;
      }
      const s = besidePath(c.at, c.side, c.off);
      g.position.set(s.x, c.y, s.z); g.rotation.y = s.face;
      g.scale.setScalar(2);
      g.visible = false;
      scene.add(g);
      return { ...c, g, home: g.position.clone(), got: false, out: 0, centre: new THREE.Vector3(), height: 0.9 };
    });

    // the class wagon: Jinu and Leo sit in the back, the teacher pulls it along
    const wagon = new THREE.Group();
    const red = mat('#a8402f', { rough: 0.55 }), tyre = mat('#22242a', { rough: 0.85 }), wood = mat('#8a6040', { rough: 0.8 });
    wagon.add(box(1.05, 0.08, 1.7, wood, [0, 0.36, 0]));
    for (const [w, d, x, z] of [[1.1, 0.06, 0, 0.85], [1.1, 0.06, 0, -0.85], [0.06, 1.7, 0.53, 0], [0.06, 1.7, -0.53, 0]]) wagon.add(box(w, 0.42, d, red, [x, 0.6, z]));
    const wheels = [];
    for (const z of [-0.6, 0.6]) for (const x of [-0.58, 0.58]) { const wh = cyl(0.2, 0.2, 0.08, tyre, [x, 0.2, z]); wh.rotation.z = Math.PI / 2; wagon.add(wh); wheels.push(wh); }
    const handle = new THREE.Group(); handle.position.set(0, 0.3, 0.85);
    handle.add(cyl(0.025, 0.025, 1.3, mat('#2f3238', { rough: 0.4, metal: 0.6 }), [0, 0.3, 0.6]).rotateX(1.1));
    wagon.add(handle);
    const jinu = cast.jinu(); dress(jinu, outfitLook(k.memory.jinu_outfit));
    jinu.position.set(-0.24, 0.0, -0.15); wagon.add(jinu);
    const leo = cast.hero('#e0a35f', { scale: 0.86, style: 'jinu', hair: '#5a3a1a', pants: '#3a4f7a' });
    leo.position.set(0.24, 0.0, -0.15); wagon.add(leo);
    // Jinu's little camera
    const cam = new THREE.Group();
    cam.add(box(0.16, 0.1, 0.06, mat('#2a2c33', { rough: 0.4 }), [0, 0, 0]), cyl(0.035, 0.035, 0.05, mat('#111', { rough: 0.2 }), [0, 0, 0.05]).rotateX(Math.PI / 2));
    cam.position.set(-0.24, 0.95, 0.18); wagon.add(cam);
    const teacher = cast.kid('#7b6aa8', { pants: '#3b3a48', hair: '#3a2a20', scale: 1.3 });
    teacher.position.set(0, 0, 2.3); wagon.add(teacher);
    scene.add(wagon);
    const fuzzy = ghostBear(0.55, 'happy');
    scene.add(fuzzy);

    // the viewfinder, the camera flash and the album, on top of the picture
    const hud = document.getElementById('khud');
    const vfEl = document.createElement('div'); vfEl.id = 'vf'; vfEl.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
    const flash = document.createElement('div'); flash.id = 'flash';
    const albumEl = document.createElement('div'); albumEl.id = 'album';
    albumEl.innerHTML = MEMORIES.map(() => '<span>?</span>').join('');
    hud.append(vfEl, flash, albumEl);
    const vf = { x: 0, y: 0, w: 200, h: 150 };
    function frameSize() {
      vf.h = Math.min(stage.H * 0.42, stage.W * 0.5 * 0.75); vf.w = vf.h * 4 / 3;
      vfEl.style.width = `${vf.w}px`; vfEl.style.height = `${vf.h}px`;
    }
    const centreFrame = () => { vf.x = stage.W * 0.5; vf.y = stage.H * 0.5; };

    // touch: the frame follows your finger, and letting go takes the photo (so a tap snaps right there)
    let finger = null;
    const view = document.getElementById('view');
    view.addEventListener('pointerdown', (e) => { if (k.mode() !== 'play') return; finger = e.pointerId; vf.x = e.clientX; vf.y = e.clientY; });
    view.addEventListener('pointermove', (e) => { if (e.pointerId === finger) { vf.x = e.clientX; vf.y = e.clientY; } });
    const lift = (e) => { if (e.pointerId !== finger) return; finger = null; if (k.mode() === 'play') snap(); };
    view.addEventListener('pointerup', lift);
    view.addEventListener('pointercancel', (e) => { if (e.pointerId === finger) finger = null; });

    let u, lap, cool, flashT, hinted, endT, sadSmile;
    const v = new THREE.Vector3();
    /** How one thing looks through the frame right now: { dx, dy, size } or null if behind us. */
    function look(centre, height) {
      v.copy(centre).project(camera);
      if (v.z > 1 || v.z < -1) return null;
      const sx = (v.x + 1) / 2 * stage.W, sy = (1 - v.y) / 2 * stage.H;
      v.copy(centre); v.y += height / 2; v.project(camera); const top = (1 - v.y) / 2 * stage.H;
      v.copy(centre); v.y -= height / 2; v.project(camera); const bot = (1 - v.y) / 2 * stage.H;
      return { dx: (sx - vf.x) / (vf.w / 2), dy: (sy - vf.y) / (vf.h / 2), size: Math.abs(bot - top) / vf.h };
    }
    function stars(n) { return '⭐'.repeat(n); }
    function updateAlbum() {
      [...albumEl.children].forEach((s, i) => {
        const m = mems[i];
        s.className = m.captured ? `got${i % 2 ? '' : ' new'}` : '';
        s.innerHTML = m.captured ? `${m.m.icon}<small>${stars(m.stars)}</small>` : '?';
      });
      const got = mems.filter((m) => m.captured).length, st = mems.reduce((a, m) => a + m.stars, 0);
      const bears = babas.filter((b) => b.found).length;
      const crit = critters.filter((c) => c.got);
      k.score(`📷 ${got}/8 · 🌟 ${st}${bears ? ` · 🧸 ${bears}/2` : ''}${crit.length ? ` · ${crit.map((c) => c.icon).join('')}` : ''}`);
    }

    function snap() {
      if (cool > 0 || endT >= 0) return;
      cool = 0.45; flashT = 1;
      k.play('shutter');
      // the best thing in the frame
      let best = null;
      for (const m of mems) {
        const l = look(m.centre, m.height);
        if (!l) continue;
        const s = judge({ ...l, moment: m.moment });
        if (s && (!best || s > best.s || (s === best.s && Math.hypot(l.dx, l.dy) < best.d))) best = { m, s, d: Math.hypot(l.dx, l.dy) };
      }
      for (const c of critters) {
        if (c.out < 0.5) continue;
        const l = look(c.centre, c.height);
        if (!l) continue;
        if (judge({ ...l, moment: true }) >= 1 && (!best || Math.hypot(l.dx, l.dy) < best.d)) best = { c, s: 3, d: Math.hypot(l.dx, l.dy) };
      }
      for (const b of babas) {
        const l = look(b.centre, b.height);
        if (!l) continue;
        const s = judge({ ...l, moment: true });
        if (s >= 1 && (!best || Math.hypot(l.dx, l.dy) < best.d)) best = { b, s: 3, d: Math.hypot(l.dx, l.dy) };
      }
      if (!best) { k.say('Whoops, nothing in that one! Put a glowing memory inside the frame.', 2); return; }
      if (best.c) {
        const c = best.c;
        if (c.got) { k.say(`You already have ${c.name}!`, 1.4); return; }
        c.got = true;
        k.play('boing'); addPoints(150, 'surprise!');
        k.big(`${c.icon} Surprise snap!<small>${c.name}</small>`, 1.4);
        k.say(`Leo: "Whoa, ${c.name}! Put it on the last page!"`, 2.4);
        updateAlbum();
        return;
      }
      if (best.b) {
        const b = best.b;
        if (b.found) { k.say(`${b.name} waves again.`, 1.6); return; }
        b.found = true;
        k.play('boing'); addPoints(200, 'ghost bear');
        if (b.id === 'sad') { b.bear.userData.setMood('happy'); sadSmile = 1; k.say('<b>Sad Baba</b> smiles for the photo! Fuzzy: "It\'s OK to feel a little sad and a little happy at the same time."', 4.5); }
        else k.say('<b>Happy Baba</b> giggles and does a loop in the air!', 3);
        k.big('🧸 Ghost bear!<small>bonus photo</small>', 1.4);
        updateAlbum();
        return;
      }
      const m = best.m;
      if (m.captured && best.s <= m.stars) { k.say(`That one's already in the album ${stars(m.stars)}`, 1.8); return; }
      const first = !m.captured;
      m.stars = best.s;
      m.capture();
      k.play(best.s === 3 ? 'star' : 'deliver');
      k.big(`${stars(best.s)}<small>${praise(best.s)}</small>`, 1.3);
      k.say(first ? `Leo: "Remember ${m.m.line}?"` : `Leo: "Even better! ${m.m.line[0].toUpperCase()}${m.m.line.slice(1)}!"`, 3);
      updateAlbum();
      if (mems.every((x) => x.captured)) {
        k.goal('Back to the gate to say goodbye');
        setTimeout(() => { if (endT < 0) k.say('Leo: "That\'s all of them! Let\'s take the album to my truck."', 3); }, 2600);
      }
    }

    /** The next memory along the path that still needs its photo, if it is within `range` of a lap. */
    const nextMemory = (range) => mems.find((m) => { const d = ((m.m.at - u) % 1 + 1.5) % 1 - 0.5; return !m.captured && d > -0.025 && d < range; });
    const camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), want = new THREE.Vector3(), wantLook = new THREE.Vector3();
    let camInit = false;
    function place(dt, snapCam) {
      const p = loopAt(((u % 1) + 1) % 1);
      wagon.position.set(p.x, 0, p.z);
      wagon.rotation.y = Math.atan2(p.dx, p.dz);
      const portrait = camera.aspect < 1;
      const back = portrait ? 8.5 : 6.2, up = portrait ? 5.6 : 3.4;
      if (endT >= 0) {
        // at the gate: turn to look past the wagon toward the truck
        want.set(p.x + 2.5, up + 0.6, p.z + 9.5);
        wantLook.set((p.x + TRUCK.x) / 2, 1.2, (p.z + TRUCK.z) / 2);
      } else {
        want.set(p.x - p.dx * back, up, p.z - p.dz * back);
        wantLook.set(p.x + p.dx * 6, 0.9, p.z + p.dz * 6);
        // lean the view toward the memory coming up (more on a tall phone screen, which sees less to the sides)
        const tgt = nextMemory(0.1);
        if (tgt) { const w = portrait ? 0.55 : 0.3; wantLook.x += (tgt.centre.x - wantLook.x) * w; wantLook.z += (tgt.centre.z - wantLook.z) * w; }
      }
      const r = snapCam || !camInit ? 1 : Math.min(1, dt * 2.5);
      camInit = true;
      camPos.lerp(want, r); camLook.lerp(wantLook, r);
      camera.position.copy(camPos); camera.lookAt(camLook);
      const fov = portrait ? 78 : 55;
      if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = fov; camera.updateProjectionMatrix(); }
      yard.follow(p.x, p.z);
      return p;
    }

    return {
      mems, babas,
      /** (for testing) move the wagon round the loop */
      jump(to) { u = to; },
      reset() {
        u = START; lap = 1; cool = 0; flashT = 0; endT = -1; sadSmile = 0;
        hinted = new Set();
        for (const m of mems) m.reset();
        for (const b of babas) { b.found = false; b.bear.userData.setMood(b.id === 'sad' ? 'sad' : 'happy'); }
        for (const c of critters) c.got = false;
        yard.truck.position.set(TRUCK.x, 0, TRUCK.z);
        frameSize(); centreFrame();
        k.goal('Take a photo of each memory');
        updateAlbum();
        camInit = false;
        place(0, true);
        input.clear();
      },
      update(dt, t, mode) {
        frameSize();
        yard.setQuality(stage.quality);
        input.taps.length = 0;
        if (mode === 'play') {
          if (endT < 0) {
            const all = mems.every((m) => m.captured);
            // the wagon rolls on at an even walking pace (a little quicker once the album is full)
            const a = (((u % 1) + 1) % 1) * Math.PI * 2;
            const dPerU = Math.PI * 2 * Math.hypot(Math.sin(a) * 15, Math.cos(a) * 10);
            u += (SPEED * (all ? 1.8 : 1) * dt) / dPerU;
            if (u >= lap) {
              if (all) { endT = 0; u = lap; k.goal('Say goodbye to Leo'); k.play('chime'); }
              else {
                lap++; hinted.clear();
                const left = mems.filter((m) => !m.captured).length;
                k.say(`Leo: "Let's go round once more! ${left === 1 ? 'One memory still needs' : `${left} memories still need`} a photo."`, 3.2);
              }
            }
            // Fuzzy points out the next memory that still needs a photo
            const ahead = mems.find((m) => !m.captured && !hinted.has(m.m.id) && ((m.m.at - (u % 1) + 1) % 1) < 0.075);
            if (ahead) { hinted.add(ahead.m.id); k.say(`Fuzzy: "Psst! A memory by ${PLACE[ahead.m.id]}!"`, 2.4); }
            // keyboard: the arrows (or WASD) move the frame
            vf.x = clamp(vf.x + input.x * stage.H * 0.9 * dt, vf.w * 0.3, stage.W - vf.w * 0.3);
            vf.y = clamp(vf.y + input.y * stage.H * 0.9 * dt, vf.h * 0.3 + 40, stage.H - vf.h * 0.3);
            if (input.pressA()) snap();
          } else {
            endT += dt;
            if (endT > 2.6 && endT < 100) {
              endT = 100;
              const st = mems.reduce((x, m) => x + m.stars, 0), bears = babas.filter((b) => b.found).length;
              k.win(`Jinu gives Leo the album: all 8 memories, with ${st} of 24 stars${bears ? `, and ${bears === 2 ? 'both ghost bears' : 'a ghost bear'} too` : ''}. Leo hugs him and climbs into the truck. "Bye, Jinu! I'll keep it forever!" Fuzzy waves goodbye with his twin brothers.${critters.some((c) => c.got) ? `<br>Surprise snaps on the last page: ${critters.filter((c) => c.got).map((c) => c.icon).join(' ')}` : ''}`, 'Goodbye, Leo');
            }
          }
          cool -= dt;
        }
        const p = place(dt, false);
        // the memories play on; the frame's dot turns gold when a memory in it is at its big moment
        let ready = false;
        for (const m of mems) {
          m.update(t);
          if (!ready && m.moment && mode === 'play') { const l = look(m.centre, m.height); ready = !!l && Math.abs(l.dx) < 1 && Math.abs(l.dy) < 1 && l.size > 0.1; }
        }
        vfEl.classList.toggle('ready', ready);
        vfEl.style.left = `${vf.x}px`; vfEl.style.top = `${vf.y}px`;
        vfEl.hidden = mode !== 'play' || endT >= 0;
        albumEl.hidden = false;
        if (flashT > 0) { flashT = Math.max(0, flashT - dt * 5); flash.style.opacity = String(flashT * 0.7); }
        // the surprise critters pop up, peek, and duck away
        critters.forEach((c, i) => {
          c.out = peek(t, i);
          c.g.visible = c.out > 0.02;
          c.g.position.copy(c.home);
          if (c.id === 'squirrel') c.g.position.y -= (1 - c.out) * 1.2;
          else if (c.id === 'robin') { c.g.position.y -= (1 - c.out) * 2.2; c.g.rotation.z = Math.sin(t * 9) * 0.05 * c.out; }
          else { c.g.position.y += Math.sin(t * 3) * 0.2; c.g.position.x += Math.sin(t * 0.7) * 0.5; c.g.userData.wings.forEach((w, j) => { w.rotation.y = (j ? -1 : 1) * Math.abs(Math.sin(t * 14)) * 1.1; }); c.g.scale.setScalar(2 * c.out); }
          c.g.localToWorld(c.centre.set(0, c.id === 'robin' ? 0.05 : 0.25, 0));
        });
        // the ghost bears
        babas.forEach((b, i) => {
          const hide = b.found ? 0 : 1;
          b.bear.position.copy(b.home);
          b.bear.position.y += Math.sin(t * 1.6 + i * 2) * 0.12 * hide;
          if (b.id === 'happy' && b.found && b.loop === undefined) b.loop = t;
          if (b.loop !== undefined && t - b.loop < 1.2) b.bear.rotation.x = (t - b.loop) / 1.2 * Math.PI * 2; else b.bear.rotation.x = 0;
          b.bear.userData.material.opacity = 0.55 + Math.sin(t * 2 + i) * 0.1;
          b.bear.localToWorld(b.centre.set(0, 0.2, 0));
        });
        if (sadSmile > 0) { sadSmile = Math.max(0, sadSmile - dt); babas[1].bear.position.y += Math.sin((1 - sadSmile) * Math.PI) * 0.4; }
        // Fuzzy floats beside the wagon, drifting toward the memory he is pointing out
        const tgt = nextMemory(0.1);
        const side = new THREE.Vector3(p.dz, 0, -p.dx);   // the left of the wagon (inside the loop)
        let fx = p.x + side.x * 2.4 - p.dx * 0.5, fz = p.z + side.z * 2.4 - p.dz * 0.5;
        if (tgt && endT < 0) { fx += (tgt.centre.x - fx) * 0.12; fz += (tgt.centre.z - fz) * 0.12; }
        if (endT >= 0) { fx = p.x + 2.5; fz = p.z + 1.5; }
        fuzzy.position.x += (fx - fuzzy.position.x) * Math.min(1, dt * 1.5);
        fuzzy.position.z += (fz - fuzzy.position.z) * Math.min(1, dt * 1.5);
        fuzzy.position.y = 2.9 + Math.sin(t * 1.3) * 0.18;
        fuzzy.lookAt(camera.position.x, fuzzy.position.y, camera.position.z);
        fuzzy.userData.material.opacity = 0.5 + Math.sin(t * 1.8) * 0.08;
        // the wagon's riders and puller
        const rolling = mode === 'play' && endT < 0;
        for (const w of wheels) if (rolling) w.rotation.x -= dt * SPEED / 0.2;
        const cheer = endT >= 0 || mode === 'won';
        animateKid(jinu, dt, false, cheer ? 'cheer' : true, t, { sit: true, speed: 0 });
        animateKid(leo, dt, false, cheer ? 'cheer' : null, t, { sit: true, speed: 0 });
        cam.visible = !cheer;
        animateKid(teacher, dt, rolling, null, t, { speed: rolling ? 1.6 : 0 });
        if (mode === 'won') yard.truck.position.z -= dt * Math.min(6, (yard.truck.position.z - TRUCK.z) * -1.5 + 0.8);
        yard.animate(t);
        
      },
    };
  },
});
