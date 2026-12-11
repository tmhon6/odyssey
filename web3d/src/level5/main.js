// Level 5: Lotus Eaters, 9 am, nap time at kindergarten. A side-scrolling platformer over pillow
// hills: Jinu must stay awake and reach his drawing at the far end. Cozy pillows, the snuggly blanket
// and the floating notes of a sleepy song make him drowsy (slower, and the screen dims); juice boxes
// wake him up. Seven crayons are hidden along the way, and he colors his drawing with the ones he finds.
// Bob the plush cat hops along behind him with tips, and pokes him awake if he nods off.
// The course itself is in course.js; the toys in props.js; the room in naproom.js.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, THREE, animateKid, mat, clamp, lerp, turnTo, audio } from '../kit/kit.js';
import { buildNapRoom, pillowMesh, softFabric, fabricLite, juiceBox, drawingTexture } from './naproom.js';
import { blanket, bouncer, wagon, crayon, musicBox, puffs } from './props.js';
import * as C from './course.js';
import { dress, outfitLook } from '../level4/clothes.js';
import { coarse } from '../stage.js';

const { END } = C;
const LULLABY = { beat: 0.5, lead: 'sine', volume: 0.16, bass: [48, 43, 45, 41], melody: [[72, 2], [69, 2], [67, 2], [69, 2], [72, 1], [74, 1], [72, 2], [67, 4]] };

// a big slow yawn (bumping a sleepy note or a cozy pillow)
audio.addSounds(({ tone }) => ({
  yawn: (t) => { tone(520, t, 0.5, { type: 'sine', slide: -260, vol: 0.18 }); tone(390, t + 0.35, 0.55, { type: 'triangle', slide: -150, vol: 0.12 }); },
}));

level({
  n: 5,
  intro: 'Nap time! Everyone is drifting off, but Jinu wants to finish his drawing at the far end of the nap room. Stay awake, and find the seven crayons to color it in!',
  how: [
    'Drag left and right on the left (or arrows) to run. Tap <b>A</b> (or Space) to hop; hold it to jump higher.',
    'Land on top of a sleepy music note to pop it and bounce. Bumping into one, or a purple cozy pillow, makes Jinu yawn.',
    'The floor is a blanket! Hop from pillow to pillow, ride the wagon, and bounce on the round cushions.',
    'Grab 🧃 juice boxes to wake up, and find Yellowy for star power. Bob will help.',
    '🤫 Shh! Classmates are napping on the floor. Don\'t land with a big THUMP right next to them!',
  ],
  a: 'JUMP', tune: LULLABY,
  setup(k) {
    const { scene, camera, input } = k;
    const rich = !coarse && k.stage.qName !== 'low';
    fabricLite(!rich);
    // the nap room: wood floor, play mats, papered walls, windows with the sun slanting in
    const room = buildNapRoom(scene, k.stage.renderer, END);
    const sun = k.light({ sky: '#f6e6d8', sun: 2.4, sunColor: '#ffd9a8', dir: [-6, 6, 10], hemi: 0.55, ground: '#c9a27a', size: 12 }).sun;
    scene.environmentIntensity = 0.4;
    const fx = puffs(scene);

    // -- the course -------------------------------------------------------------------------------------
    const plats = [];
    const cotton = ['#ffd6a5', '#cdeccb', '#bfe6f2', '#f6cde6', '#fff1b8'];
    C.pillowBoxes().forEach((b, i) => {
      const obj = pillowMesh(b.w, b.h, b.bot > 0 ? 2.0 : 2.4, softFabric(cotton[i % cotton.length]), { seed: b.x0 });
      obj.position.set((b.x0 + b.x1) / 2, b.bot + b.h / 2, 0); scene.add(obj);
      plats.push({ ...b, obj, kind: 'pillow', sq: 9 });
    });
    for (const x of C.BOUNCERS) {
      const obj = bouncer(); obj.position.set(x, 0, 0); scene.add(obj);
      plats.push({ x0: x - 0.85, x1: x + 0.85, bot: 0, top: C.BOUNCER_TOP, h: C.BOUNCER_TOP, obj, kind: 'bounce', sq: 9 });
    }
    const wagons = C.WAGONS.map((wd, i) => {
      const pil = pillowMesh(wd.w - 0.1, 0.55, 1.3, softFabric(cotton[(i + 2) % 5]), { seed: 70 + i });
      pil.position.y = 0.36 + 0.27;
      const { group, wheels } = wagon(wd.w, pil);
      pil.position.y = 0.36 + 0.27;
      group.position.set(wd.x, 0, 0); scene.add(group);
      const plat = { x0: wd.x - wd.w / 2, x1: wd.x + wd.w / 2, bot: 0, top: wd.top, h: wd.top, obj: group, kind: 'wagon', sq: 9 };
      plats.push(plat);
      return { ...wd, group, wheels, plat, cx: wd.x };
    });
    scene.add(blanket(C.BLANKET.x0, C.BLANKET.x1));
    const cozies = C.COZIES.map((x) => {
      const m = pillowMesh(1.2, 0.8, 1.6, softFabric('#9b7ad8', { velvet: true }), { seam: '#e8d8ff', seed: x });
      m.position.set(x, 0.4, 0); m.rotation.y = Math.sin(x) * 0.15; scene.add(m);
      return { x, obj: m };
    });
    const juices = C.JUICE.map(([x, y]) => { const g = juiceBox(); g.position.set(x, y, 0); scene.add(g); return { x, y, obj: g }; });
    const crayons = C.CRAYONS.map(([x, y, name, color]) => { const g = crayon(color); g.position.set(x, y, 0); scene.add(g); return { x, y, name, color, obj: g }; });

    // the sleepy song's notes: glossy, softly glowing eighth notes. Some hover in place; in the last
    // part more float out of the music box toward Jinu.
    const noteMat = mat('#8a6ae0', { emissive: '#7b5cd6', glow: 0.8, rough: 0.25 });
    const noteHead = new THREE.SphereGeometry(0.18, 16, 12), noteStem = new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8);
    const noteFlag = new THREE.TorusGeometry(0.18, 0.035, 6, 16, Math.PI * 0.7);
    const makeNote = () => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(noteHead, noteMat); head.scale.set(1.25, 0.9, 0.8); head.rotation.z = 0.35;
      const stem = new THREE.Mesh(noteStem, noteMat); stem.position.set(0.19, 0.3, 0);
      const flag = new THREE.Mesh(noteFlag, noteMat); flag.position.set(0.36, 0.5, 0); flag.rotation.z = Math.PI * 0.55;
      g.add(head, stem, flag);
      scene.add(g);
      return g;
    };
    const notes = C.NOTES.map(([x, y]) => ({ x0: x, y0: y, x, y, obj: makeNote(), alive: true, back: 0, drift: false }));
    const stream = Array.from({ length: 8 }, () => ({ x: 0, y: 0, y0: 0, obj: makeNote(), alive: false, drift: true }));
    stream.forEach((n) => { n.obj.visible = false; });

    // Jinu's drawing on a wooden easel at the end, and the music box beside it
    const easel = new THREE.Group();
    const wood = mat('#9a6a42', { rough: 0.6 });
    for (const s of [-1, 1]) { const leg = box(0.08, 2.5, 0.08, wood, [s * 0.6, 1.2, 0]); leg.rotation.z = -s * 0.08; easel.add(leg); }
    const back = box(0.08, 2.4, 0.08, wood, [0, 1.15, -0.5]); back.rotation.x = 0.25; easel.add(back);
    easel.add(box(1.7, 0.08, 0.16, wood, [0, 1.12, 0.04]));
    const drawing = drawingTexture(() => false);
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: drawing, roughness: 0.95 }));
    pic.position.set(0, 1.78, 0.07); pic.rotation.x = -0.06; easel.add(pic);
    easel.add(box(0.3, 0.06, 0.1, '#3a2a1a', [0.4, 1.19, 0.08]));   // his black crayon on the ledge
    easel.position.set(END, 0, -0.4); scene.add(easel);
    const box1 = musicBox(); box1.position.set(END + 3, 0, -1.2); box1.rotation.y = -0.5; scene.add(box1);

    // sleeping classmates on their mats along the back, each with a pillow and a blanket
    const blanketGeo = new THREE.BoxGeometry(1.3, 0.16, 0.9, 10, 1, 6);
    { const p = blanketGeo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = p.getX(i), bz = p.getZ(i); p.setY(i, p.getY(i) + 0.08 * Math.cos(bz * 2.6) - 0.05 * bx * bx); } blanketGeo.computeVertexNormals(); }
    const onBack = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
    const blankCols = ['#e9a1a1', '#9ec9e8', '#f2d48f', '#b6d7a8'];
    for (let i = 0; i < 10; i++) {
      const bx = 10 + i * 11;
      const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0'][i % 4], { scale: 0.8 });
      kid.quaternion.setFromRotationMatrix(onBack); kid.position.set(bx - 0.45, 0.24, -2.6);   // on his back, head on the pillow
      const mattress = pillowMesh(2.2, 0.12, 1.0, softFabric('#a8d8c8'), { seed: i + 40 });
      mattress.position.set(bx - 0.2, 0.08, -2.6);
      const pil = pillowMesh(0.55, 0.16, 0.8, softFabric('#ffffff'), { seed: i + 60 });
      pil.position.set(bx + 0.75, 0.22, -2.6);
      const blank = new THREE.Mesh(blanketGeo, softFabric(blankCols[i % 4]));
      blank.position.set(bx - 0.25, 0.36, -2.6); blank.castShadow = true;
      scene.add(mattress, pil, kid, blank);
    }

    // Jinu (in a wrapper, so he can squash and stretch), Bob and Yellowy
    const jinu = rich ? cast.jinu() : cast.kid('#3f8a55', { pants: '#3f5a86', shoes: '#f2b632', style: 'jinu' });
    dress(jinu, outfitLook(k.memory.jinu_outfit));
    const hero = new THREE.Group(); hero.add(jinu); scene.add(hero);
    const bob = cast.bob(); bob.scale.setScalar(1.7); scene.add(bob);
    const yellowy = cast.yellowy(); yellowy.scale.setScalar(2.2); scene.add(yellowy);

    const dim = document.createElement('div');
    dim.style.cssText = 'position:fixed;inset:0;background:#20103a;opacity:0;pointer-events:none';
    document.body.insertBefore(dim, document.getElementById('khud'));
    const bar = document.createElement('div');
    bar.className = 'kbar';
    bar.innerHTML = '<i style="background:linear-gradient(90deg,#9bf6ff,#7b5cd6)"></i>';
    document.getElementById('khud').append(bar);

    // Bob's tips, each said once when Jinu first gets past x
    const TIPS = [
      [2, 'Hold <b>JUMP</b> to jump high. Tap it for a little hop.'],
      [17.5, 'Land right on top of a sleepy note to pop it. Don\'t bump into it!'],
      [41, 'The floor is a blanket! Hop from pillow to pillow, or you\'ll get sooo sleepy.'],
      [45.8, 'Bounce on the round cushion! Hold <b>JUMP</b> as you land to go extra high.'],
      [55, 'Hop on the wagon and ride it across!'],
      [80.5, 'The music box is playing the sleepy song. Yellowy is up on that tall pillow!'],
    ];

    let px, py, vy, vx, standOn, sleepy, doze, facing, coyote, buf, jumping, awake, got, part, won, wonT, tipAt, cozyCool, spawnT, spawnN, woken;
    // classmates napping on mats on the floor, a little behind the path
    const nappers = C.NAPPERS.map((x, i) => {
      const g = new THREE.Group();
      g.add(box(1.5, 0.06, 0.8, ['#7fb3d9', '#e8a0b4', '#a8d08d', '#f2cc8f'][i % 4], [0, 0.03, 0], { rough: 0.95 }));
      const kid = cast.kid(['#e07a5f', '#9a8fd0', '#5fb3c9', '#d97ab3'][i % 4], { scale: 0.8, style: 'jinu' });
      kid.rotation.set(-Math.PI / 2, 0, Math.PI / 2); kid.position.set(0.55, 0.14, 0);
      g.add(kid);
      g.add(box(0.8, 0.08, 0.62, '#f4ecd8', [-0.15, 0.13, 0], { rough: 1 }));   // a little blanket
      g.position.set(x, 0, -1.35);
      scene.add(g);
      return { x, g, kid, awake: false, sitT: 0 };
    });
    let bobX, bobY, bobVy, bobFace, yelState, camX, camY, landSq, camOver = null;
    /** The highest surface under x that Jinu is above (from height y), or the floor. */
    const floorAt = (x, y) => {
      let best = null;
      for (const p of plats) if (x > p.x0 - 0.15 && x < p.x1 + 0.15 && y >= p.top - 0.25 && (!best || p.top > best.top)) best = p;
      return best;
    };
    const tellBob = (text, secs = 3.2) => k.say(`🐱 <b>Bob:</b> ${text}`, secs);
    function reset() {
      px = 2; py = 0; vy = 0; vx = 0; standOn = null; sleepy = 0; doze = 0; facing = 1; coyote = 0; buf = 0; jumping = false;
      woken = 0; nappers.forEach((n) => { n.awake = false; n.sitT = 0; n.kid.rotation.set(-Math.PI / 2, 0, Math.PI / 2); n.kid.position.set(0.55, 0.14, 0); });
      awake = 0; got = new Set(); part = -1; won = false; wonT = 0; tipAt = 0; cozyCool = 0; spawnT = 1; spawnN = 0;
      bobX = 0.6; bobY = 0; bobVy = 0; bobFace = 1; yelState = 'wait'; camX = 2; camY = 2.9; landSq = 9;
      juices.forEach((j) => { j.obj.visible = true; });
      crayons.forEach((c) => { c.obj.visible = true; });
      notes.forEach((n) => { n.alive = true; n.obj.visible = true; });
      stream.forEach((n) => { n.alive = false; n.obj.visible = false; });
      drawing.userData.redraw(() => false);
      k.goal(C.PARTS[0].goal);
    }
    const yawn = (why) => { k.play('yawn'); k.say(why, 1.3); };
    const pop = (n, x, y) => { n.alive = false; n.obj.visible = false; n.back = 4; fx.burst(x, y, 0.2, 10, 'spark', '#b79cff'); k.play('pop'); };

    return {
      reset,
      goTo(x) { px = x; const f = floorAt(x, 99); py = f ? f.top : 0; vy = 0; bobX = x - 1.3; camX = x; },
      drop(x, y) { px = x; py = y; vy = 0; camX = x; },
      look(p) { camOver = p; },     // ?shots: jump Jinu along the room for pictures
      setSleepy(v) { sleepy = v; },
      state: () => ({ px, py, sleepy, crayons: got.size, awake, standOn: standOn?.kind || null }),
      update(dt, t, mode) {
        dt = Math.min(dt, 1 / 15);
        const run = mode === 'play' && !won;
        let moving = false;
        // the wagons roll back and forth (and carry whoever stands on them)
        for (const w of wagons) {
          const nx = w.cx + Math.sin(t * w.speed) * w.range, dx = nx - w.group.position.x;
          w.group.position.x = nx; w.plat.x0 = nx - w.w / 2; w.plat.x1 = nx + w.w / 2;
          w.wheels.forEach((wh) => { wh.rotation.y += dx / 0.16; });
          if (run && standOn === w.plat && py <= w.plat.top + 0.01) px += dx;
        }
        if (run) {
          // which part of the room are we in?
          const np = C.PARTS.reduce((a, p, i) => (px >= p.x ? i : a), 0);
          if (np > part) { part = np; k.goal(C.PARTS[np].goal); if (np > 0) { k.big(C.PARTS[np].big, 1.8); k.play('whoosh'); } }
          while (tipAt < TIPS.length && px >= TIPS[tipAt][0]) tellBob(TIPS[tipAt++][1]);
          if (doze > 0) {
            doze -= dt;
            vx = 0;
            if (doze <= 0) { sleepy = 0.45; tellBob('<i>poke poke</i> Wake up, Jinu! Your drawing!', 2); k.play('bounce'); }
          } else {
            const held = input.aHeld || input.y < -0.5;
            const onBlanket = py < 0.05 && px > C.BLANKET.x0 && px < C.BLANKET.x1;
            const speed = 5.2 * (1 - sleepy * 0.6) * (awake > 0 ? 1.35 : 1) * (onBlanket ? 0.7 : 1);
            vx = lerp(vx, input.x * speed, Math.min(1, dt * (py > 0.05 && !standOn ? 7 : 14)));
            moving = Math.abs(vx) > 0.3;
            if (input.x > 0.1) facing = 1; else if (input.x < -0.1) facing = -1;
            let nx = clamp(px + vx * dt, 0.5, END + 1);
            // bump into the side of a pillow that is taller than a step
            for (const p of plats) {
              if (py + 1.0 > p.bot && py < p.top - 0.25 && nx > p.x0 - 0.3 && nx < p.x1 + 0.3 && !(px > p.x0 - 0.3 && px < p.x1 + 0.3)) { nx = px; vx = 0; }
            }
            px = nx;
            // jumping: a press counts for a moment before landing, and a moment after stepping off an edge
            if (input.pressA() || input.dir() === 'up') buf = 0.14;
            buf -= dt; coyote -= dt;
            if (buf > 0 && coyote > 0) {
              vy = C.JUMP_V * (1 - sleepy * 0.2) * (awake > 0 ? 1.1 : 1); buf = 0; coyote = 0; jumping = true; standOn = null;
              k.play('jump'); fx.burst(px, py + 0.05, 0.2, 3);
            }
            if (jumping && !held && vy > 2.5) { vy *= 0.5; jumping = false; }   // let go early: a little hop
            const was = py;
            vy -= C.GRAVITY * dt;
            py += vy * dt;
            const f = floorAt(px, was);
            const top = f ? f.top : 0;
            if (py <= top) {
              if (f?.kind === 'bounce' && vy < 0) {
                vy = C.BOUNCE_V + (held ? 1.6 : 0); jumping = false; f.sq = 0; py = top;
                k.play('boing'); fx.burst(px, top, 0.3, 8);
              } else {
                if (vy < -5) {
                  k.play('land'); fx.burst(px, top + 0.05, 0.3, Math.round(-vy)); if (f) f.sq = 0; landSq = 0;
                  // a big THUMP right by a napping classmate wakes them up
                  const n = vy < -9.5 && nappers.find((q) => !q.awake && Math.abs(q.x - px) < C.WAKE_R);
                  if (n) { n.awake = true; n.sitT = 0; woken++; k.play('wrong'); k.say(['😠 "Hey! I was sleeping!"', '😠 "Shhh! Too loud, Jinu!"', '🥱 "Five more minutes…"'][woken % 3], 1.6); }
                }
                py = top; vy = 0; standOn = f; coyote = 0.1; jumping = false;
              }
            } else if (py > top + 0.02 && standOn && floorAt(px, py) !== standOn) standOn = null;
            if (py <= top + 0.001 && vy === 0) coyote = 0.1;
            // cozy pillows: so soft, so warm...
            cozyCool -= dt;
            for (const c of cozies) {
              if (cozyCool <= 0 && Math.abs(c.x - px) < 0.85 && py < 0.75) {
                cozyCool = 0.5; px = c.x - 1.05 * Math.sign(c.x - px || 1); vy = 5; vx = 0;
                if (awake > 0) k.play('boing'); else { sleepy += 0.22; yawn('So cozy… <b>yaaawn</b>'); }
              }
            }
            // sleepy notes: pop them from above, yawn if you bump them
            for (const n of [...notes, ...stream]) {
              if (!n.alive) continue;
              const dx = n.x - px;
              if (Math.abs(dx) < 0.6 && vy < 0 && py > n.y - 0.5 && py < n.y + 0.25) {
                pop(n, n.x, n.y); vy = C.POP_V + (held ? 1.5 : 0); jumping = false;
                k.say(['Pop!', 'Boop!', 'Pop pop!'][Math.floor(t * 7) % 3], 0.8);
              } else if (Math.hypot(dx, n.y - (py + 0.65)) < 0.62) {
                if (awake > 0) pop(n, n.x, n.y);
                else { pop(n, n.x, n.y); sleepy += 0.15; px -= Math.sign(dx || 1) * 0.5; yawn('A sleepy song note… <b>yaaawn</b>'); }
              }
            }
            for (const j of juices) {
              if (j.obj.visible && Math.hypot(j.x - px, j.y - (py + C.MIDDLE)) < 0.85) {
                j.obj.visible = false; sleepy = Math.max(0, sleepy - 0.35); k.play('deliver'); k.say('🧃 Slurp! Wide awake!', 1.2);
                fx.burst(j.x, j.y, 0.2, 10, 'spark', '#ffb347');
              }
            }
            for (const c of crayons) {
              if (c.obj.visible && Math.hypot(c.x - px, c.y - (py + C.MIDDLE)) < C.REACH) {
                c.obj.visible = false; got.add(c.name); k.play('star');
                fx.burst(c.x, c.y, 0.2, 16, 'spark', c.color);
                k.big(`🖍️ ${got.size} / ${crayons.length}`, 1.2);
                k.say(got.size === crayons.length ? 'Every crayon! Now to the drawing!' : `The <b style="color:${c.color}">${c.name}</b> crayon!`, 1.6);
              }
            }
            // Yellowy's star power
            if (yelState === 'wait' && Math.hypot(C.YELLOWY.x - px, C.YELLOWY.y - (py + C.MIDDLE)) < 0.9) {
              yelState = 'with'; awake = C.YELLOWY.secs; sleepy = 0; k.play('chime'); k.big('⭐ Star power! Wide awake!', 1.8);
              fx.burst(px, py + 1, 0.2, 20, 'spark', '#ffd23f');
            }
            if (awake > 0) {
              awake -= dt;
              if (Math.floor(t * 12) !== Math.floor((t - dt) * 12)) fx.burst(px, py + 0.6, 0.1, 1, 'spark', '#ffe27a');
              if (awake <= 0) { yelState = 'gone'; tellBob('Yellowy is tired now. You can do the rest!', 2.4); }
            }
            // the snuggly blanket
            if (onBlanket && awake <= 0) sleepy += dt * 0.3;
            sleepy = awake > 0 ? Math.max(0, sleepy - dt * 0.4) : clamp(sleepy + dt * 0.02, 0, 1);
            if (sleepy >= 1) { doze = 1.8; k.big('Zzz…', 1.8); k.play('lose'); }
            // the music box sends notes floating toward Jinu
            if (px > C.PARTS[2].x && px < END - 5 && (spawnT -= dt) <= 0) {
              spawnT = 1.5;
              const n = stream.find((s) => !s.alive);
              if (n) { Object.assign(n, { x: px + 12, y0: [0.75, 1.45, 2.3][spawnN++ % 3], alive: true }); n.obj.visible = true; }
            }
            if (px >= END - 1.2) {
              won = true; wonT = 0;
              drawing.userData.redraw((name) => got.has(name));
              const all = got.size === crayons.length;
              const st = C.stars({ crayons: got.size, woken });
              k.remember({ level5_crayons: got.size, level5: { woken, stars: st } });
              fx.burst(END, 1.8, 0, 24, 'spark', '#ffd23f');
              k.win((all
                ? 'Every color! Jinu stayed awake and colored his whole drawing: a red house, a yellow sun, green grass, and his dog. He gives it a big smile.'
                : got.size === 0 ? 'Jinu stayed awake all the way to his drawing! It is still only pencil, though. Play again and find the crayons to color it in.'
                  : `Jinu stayed awake and colored his drawing with ${got.size} of ${crayons.length} crayons. Play again to find the rest!`)
                + `<br>🤫 ${woken ? `Nappers woken: ${woken}` : 'Not one napper woken. So quiet!'}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`,
              all ? 'Every color!' : 'Still awake!');
            }
          }
        }
        if (won) wonT += dt;
        // a woken napper sits up, grumbles, then lies back down after a while
        for (const n of nappers) {
          if (!n.awake) continue;
          n.sitT += dt;
          const up = n.sitT < 4 ? Math.min(1, n.sitT * 4) : Math.max(0, 1 - (n.sitT - 4) * 2);
          n.kid.rotation.set(-Math.PI / 2 * (1 - up), 0, Math.PI / 2 * (1 - up));
          n.kid.position.set(0.55 - up * 0.3, 0.14 - up * 0.14, 0);
          if (n.sitT > 4.6) { n.awake = false; n.sitT = 0; }
        }
        // notes hover and drift; popped ones come back after a while
        for (const n of notes) {
          if (!n.alive && (n.back -= dt) <= 0 && Math.abs(n.x0 - px) > 3) { n.alive = true; n.obj.visible = true; }
          n.x = n.x0; n.y = n.y0 + Math.sin(t * 1.6 + n.x0) * 0.15;
          n.obj.position.set(n.x, n.y, 0); n.obj.rotation.y = Math.sin(t + n.x0) * 0.4;
        }
        for (const n of stream) {
          if (!n.alive) continue;
          n.x -= 1.7 * dt; n.y = n.y0 + Math.sin(t * 2.2 + n.x) * 0.3;
          if (n.x < px - 12) { n.alive = false; n.obj.visible = false; }
          n.obj.position.set(n.x, n.y, 0); n.obj.rotation.y = Math.sin(t * 2 + n.x) * 0.5;
        }
        // squishy pillows: a soft wobble when landed on
        let sink = 0;
        for (const p of plats) {
          p.sq += dt;
          const s = p.sq > 1.5 ? 1 : 1 - (p.kind === 'bounce' ? 0.35 : 0.16) * Math.exp(-p.sq * 6) * Math.cos(p.sq * 18);
          if (p.kind === 'bounce') { p.obj.userData.squash.scale.set(2 - s, s, 2 - s); }
          else if (p.kind === 'pillow') { p.obj.scale.y = s; p.obj.position.y = p.bot + p.h / 2 * s; }
          if (p === standOn) sink = p.h * (1 - s);
        }
        juices.forEach((j, i) => { j.obj.rotation.y = t * 2 + i; j.obj.position.y = j.y + Math.sin(t * 2.5 + i) * 0.06; });
        crayons.forEach((c, i) => { c.obj.rotation.y = t * 1.6 + i; c.obj.position.y = c.y + Math.sin(t * 2 + i) * 0.1; });
        box1.userData.drum.rotation.x = t * 1.5; box1.userData.key.rotation.x = -t * 0.8;
        fx.update(dt, t);

        // Jinu: squash on landing, stretch in the air, tip over when he dozes off
        hero.position.set(px, py - sink, 0);
        landSq += dt;
        const air = py > (floorAt(px, py)?.top || 0) + 0.05;
        const st = air ? 1 + clamp(vy * 0.012, -0.08, 0.12) : 1 - 0.14 * Math.exp(-landSq * 10);
        hero.scale.set(1 / Math.sqrt(st), st, 1 / Math.sqrt(st));
        turnTo(jinu, won ? 0 : facing * Math.PI / 2, dt, 14);
        if (doze > 0) jinu.rotation.z = Math.min(1.2, jinu.rotation.z + dt * 2); else jinu.rotation.z *= 0.8;
        animateKid(jinu, dt, moving, won && wonT > 0.6 ? 'cheer' : null, t, { speed: moving ? 3.5 : 0, air, vy });
        room.update(px, t);
        sun.position.set(px - 6, 6, 10); sun.target.position.set(px, 0, 0);

        // Bob hops along behind
        const bt = px - facing * 1.3;
        const bdx = clamp((bt - bobX) * 3, -7, 7) * dt;
        bobX += bdx;
        if (Math.abs(bdx) > 0.002) bobFace = Math.sign(bdx);
        const bf = floorAt(bobX, bobY + 0.3)?.top || 0;
        bobVy -= 18 * dt; bobY += bobVy * dt;
        if (bobY <= bf) { bobY = bf; bobVy = Math.abs(bdx / dt) > 0.6 ? 4 : 0; }
        if (bobY < bf - 0.4) bobY = bf;
        bob.position.set(bobX, bobY, 0.6);
        bob.rotation.y = lerp(bob.rotation.y, won ? 0 : bobFace * Math.PI / 2, Math.min(1, dt * 8));
        // Yellowy waits on the tall pillow, then circles Jinu while the star power lasts
        if (yelState === 'wait') yellowy.position.set(C.YELLOWY.x, C.YELLOWY.y + Math.sin(t * 2) * 0.12 - 0.3, 0);
        else if (yelState === 'with') yellowy.position.set(px + Math.cos(t * 4) * 0.8, py + 1.1 + Math.sin(t * 3) * 0.2, Math.sin(t * 4) * 0.8);
        else yellowy.position.lerp(new THREE.Vector3(END + 3, 1.0, -1.2), Math.min(1, dt * 1.5));
        yellowy.rotation.y = t * 1.5;

        dim.style.opacity = String(sleepy * 0.55 + (doze > 0 ? 0.3 : 0));
        bar.firstChild.style.width = `${sleepy * 100}%`;
        k.score(`🖍️ ${got.size}/${crayons.length} · 😴 ${Math.round(sleepy * 100)}%`);

        // the camera follows, looking a little ahead and rising when Jinu climbs high
        const portrait = camera.aspect < 1;
        camX = lerp(camX, px + facing * (portrait ? 0.6 : 1.8), Math.min(1, dt * 2.5));
        camY = lerp(camY, 2.9 + Math.max(0, py - 0.6) * 0.8, Math.min(1, dt * 3));
        if (won) {
          const e = Math.min(1, wonT / 1.2), ease = e * e * (3 - 2 * e);
          camera.position.set(lerp(camX, END - 0.2, ease), lerp(camY, 1.9, ease), lerp(portrait ? 11 : 8, portrait ? 6.5 : 5, ease));
          camera.lookAt(lerp(camX, END - 0.2, ease), lerp(1.3 + Math.max(0, py - 0.6) * 0.5, 0.8, ease), -0.4 * ease);
        } else {
          // on a phone held upright there is more room above: aim higher so the jumps fit
          camera.position.set(camX, camY + (portrait ? 0.5 : 0), portrait ? 11 : 8);
          camera.lookAt(camX, 1.3 + (portrait ? 0.9 : 0) + Math.max(0, py - 0.6) * 0.5, 0);
        }
        if (camOver) { camera.position.set(px + camOver[0], camOver[1], camOver[2]); camera.lookAt(px + camOver[3], camOver[4], camOver[5]); }
      },
    };
  },
});
