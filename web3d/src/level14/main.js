// Level 14: Oxen of the Sun, 7:30 pm. Visiting the neighbour's new baby, told as a little tour of game
// history, as the chapter runs through the history of English prose: first a text game on a black
// screen (don't wake the baby), then a blocky space-shooter (Jinu's grumpy clouds march down and rain
// on Minu, and he cheers them up with hearts), then smooth modern 3D, where Minu rocks the baby to
// sleep while Jinu keeps asking for high-fives. Each part can be lost, and a retry starts at that part.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, THREE, animateKid, mat, clamp, audio, textPlane } from '../kit/kit.js';
import { SOUND_CAPTIONS } from '../captions.js';
import {
  TEXT, SLEEP, choose, shuffled, ROWS, COLS, CLOUDS, UMBRELLAS, MAX_HEARTS, REACH,
  marchEvery, rainEvery, marchTurns, rockStep, ZONE, JINU_AT, JINU_WINDOW, JINU_MISS_FUSS,
} from './logic.js';

// this level's own sounds (the march and the hearts happen too often to caption)
audio.addSounds(({ tone, noise }) => ({
  heart: (t) => { tone(880, t, 0.06, { type: 'square', vol: 0.1, slide: 500 }); },
  march: (t) => tone(55 + (Math.floor(t * 10) % 4) * 6, t, 0.09, { type: 'square', vol: 0.18 }),
  drip: (t) => { tone(1200, t, 0.12, { type: 'sine', slide: -800, vol: 0.3 }); noise(t + 0.05, 0.15, 0.1); },
  fuss: (t) => { tone(520, t, 0.25, { type: 'triangle', slide: 120, vol: 0.18 }); tone(600, t + 0.3, 0.3, { type: 'triangle', slide: -150, vol: 0.15 }); },
  cry: (t) => { for (let i = 0; i < 3; i++) tone(700, t + i * 0.45, 0.4, { type: 'sawtooth', slide: -250, vol: 0.12 }); },
  coo: (t) => { tone(660, t, 0.3, { type: 'sine', slide: 200, vol: 0.2 }); tone(880, t + 0.3, 0.35, { type: 'sine', slide: -200, vol: 0.18 }); },
  wake: (t) => [784, 659, 523].forEach((f, i) => tone(f, t + i * 0.1, 0.12, { type: 'square', vol: 0.12 })),
}));
Object.assign(SOUND_CAPTIONS, {
  drip: '💧 Drip! Minu gets rained on',
  fuss: '👶 The baby stirs',
  cry: '👶 Waaah! The baby cries',
  coo: '👶 The baby coos',
});

// a slow original lullaby, a note for each gentle rock in the sweet spot
const LULLABY = [67, 64, 67, 72, 71, 67, 69, 67, 64, 62, 64, 67, 65, 64, 62, 60];
const hz = (n) => 440 * 2 ** ((n - 69) / 12);

level({
  n: 14,
  intro: 'The neighbours have a brand new baby! Minu and Jinu go to meet her. But Jinu is jealous, and the game itself keeps changing, from an old text game to a space shooter to smooth 3D.',
  how: [
    'Text part: tap a choice (or press 1, 2, 3). Quiet choices only: three loud ones wake the baby!',
    'Shooter part: move left and right, tap <b>A</b> (or Space) to send hearts at the grumpy clouds. Dodge their rain: three drips and Minu is soaked. Cheer up the purple cloud for a rainbow and an umbrella back 🌈',
    '3D part: hold <b>A</b> to rock harder, let go to slow down. Keep the dot in the green spot as it moves. When Jinu asks, tap <b>B</b> (or Shift) for a high-five.',
  ],
  a: 'A', b: 'B',
  setup(k) {
    const { scene, camera, input, stage } = k;
    k.light({ sky: '#10131f', sun: 1.8, dir: [3, 10, 6], hemi: 0.9 });
    const hud = document.getElementById('khud');
    const view = () => document.getElementById('view');
    const stickEl = document.getElementById('kstick');

    // -- part 1: the text game --
    const term = document.createElement('div');
    term.style.cssText = 'position:fixed;inset:0;background:#000;color:#4bff7a;font:18px/1.5 "Courier New",monospace;padding:calc(70px + var(--safe-t)) 24px 24px;display:flex;flex-direction:column;gap:12px;align-items:center;pointer-events:auto;z-index:3;overflow:auto;text-shadow:0 0 6px rgba(75,255,122,.6)';
    hud.prepend(term);

    // -- part 2: the shooter: a grid of grumpy clouds over Minu --
    const shooter = new THREE.Group(); shooter.position.set(200, 0, 0); scene.add(shooter);
    shooter.add(box(14, 0.1, 18, '#141834', [0, -0.05, 0]));
    // a few far stars on the floor of space
    for (let i = 0; i < 40; i++) shooter.add(ball(0.05, mat('#ffffff', { emissive: '#ffffff', glow: 1 }), [((i * 37) % 140) / 10 - 7, 0.02, ((i * 53) % 180) / 10 - 9], { shadow: false }));
    const grey = mat('#6a6f90'), happyM = mat('#ffe066', { emissive: '#ffd23f', glow: 0.6 }), dark = mat('#1a1c2a');
    const rainbowM = mat('#c78ae8', { emissive: '#9a5ad0', glow: 0.5 });   // the one rainbow cloud: cheer it up for an umbrella back
    const clouds = [];
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const m = new THREE.Group();
      const puffs = [ball(0.5, grey, [0, 0, 0]), ball(0.38, grey, [0.45, -0.05, 0]), ball(0.38, grey, [-0.45, -0.05, 0])];
      m.add(...puffs);
      // a cross little face: eyes and a frowning brow (the brow goes away when it cheers up)
      const eyes = [box(0.1, 0.1, 0.06, dark, [-0.15, 0.08, 0.47]), box(0.1, 0.1, 0.06, dark, [0.15, 0.08, 0.47])];
      const brow = [box(0.2, 0.05, 0.05, dark, [-0.15, 0.22, 0.46]), box(0.2, 0.05, 0.05, dark, [0.15, 0.22, 0.46])];
      brow[0].rotation.z = -0.4; brow[1].rotation.z = 0.4;
      m.add(...eyes, ...brow);
      shooter.add(m);
      clouds.push({ m, puffs, brow, c, r, happy: false });
    }
    const shooterMinu = cast.minu(); shooter.add(shooterMinu);
    const heartM = mat('#ff6a8a', { emissive: '#ff6a8a', glow: 1.5 });
    const hearts = Array.from({ length: 6 }, () => {
      const h = new THREE.Group();
      h.add(ball(0.14, heartM, [-0.1, 0, -0.05], { shadow: false }), ball(0.14, heartM, [0.1, 0, -0.05], { shadow: false }), box(0.2, 0.12, 0.2, heartM, [0, 0, 0.1], { shadow: false }));
      h.children[2].rotation.y = Math.PI / 4;
      h.visible = false; shooter.add(h);
      return { m: h, on: false, vx: 0 };
    });
    const dropM = mat('#7ec8ff', { emissive: '#3a8fd9', glow: 0.8 });
    const drops = Array.from({ length: 10 }, () => {
      const d = ball(0.13, dropM, [0, 0.8, 0], { shadow: false }); d.scale.set(1, 1, 1.8);
      d.visible = false; shooter.add(d);
      return { m: d, on: false };
    });
    const yellowy = cast.yellowy(); yellowy.scale.setScalar(1.6); yellowy.visible = false; shooter.add(yellowy);

    // -- part 3: the nursery --
    const room = new THREE.Group(); room.position.set(-200, 0, 0); scene.add(room);
    room.add(box(10, 0.2, 10, '#e8d8c0', [0, -0.1, 0]), box(10, 4, 0.2, '#f6e6f0', [0, 2, -4]), box(0.2, 4, 10, '#e6f0f6', [-5, 2, 0]));
    room.add(box(2.2, 0.6, 1.2, '#ffffff', [-2.5, 0.5, -3]), box(2.4, 0.2, 1.4, '#9ad1d4', [-2.5, 0.9, -3]));
    // a window with a night sky and the moon
    room.add(box(1.8, 1.3, 0.05, mat('#1b2a55', { emissive: '#22336a', glow: 0.6 }), [1.8, 2.3, -3.88]));
    room.add(box(1.95, 0.08, 0.1, '#fafafa', [1.8, 2.95, -3.85]), box(1.95, 0.08, 0.1, '#fafafa', [1.8, 1.65, -3.85]));
    room.add(ball(0.16, mat('#fff8e0', { emissive: '#fff2c0', glow: 1 }), [2.3, 2.6, -3.84], { shadow: false }));
    const roomMinu = cast.minu(), roomJinu = cast.jinu(), mum = cast.hero('#d97ab3', { scale: 1.3, hair: '#3a2210' });
    roomMinu.position.set(0, 0, 0.5); roomJinu.position.set(-1.3, 0, 1); mum.position.set(1.6, 0, -0.6); mum.rotation.y = -0.6;
    room.add(roomMinu, roomJinu, mum);
    const baby = new THREE.Group();
    const faceM = mat('#f0c8a8');
    baby.add(ball(0.32, mat('#fff3f8', { rough: 0.9 }), [0, 0, 0]), ball(0.17, faceM, [0, 0.18, 0.2]));
    baby.children[0].scale.set(1, 0.8, 1.4);
    baby.position.set(0, 0.95, 0.8); baby.scale.setScalar(0.7);
    room.add(baby);
    const zzz = [0, 1, 2].map(() => {
      const z = textPlane('z', { w: 0.3, h: 0.3, bg: 'transparent', fg: '#ffffff', font: 'bold 200px Trebuchet MS, sans-serif', px: 128 });
      z.material.depthWrite = false; z.visible = false; room.add(z);
      return z;
    });
    const faceCalm = new THREE.Color('#f0c8a8'), faceCross = new THREE.Color('#f07a7a');

    // the rocking bar: a green spot that moves, the dot, and a red "fussy" bar under it
    const meter = document.createElement('div');
    meter.className = 'kbar';
    meter.style.cssText = 'height:18px;overflow:visible';
    meter.innerHTML = '<span style="position:absolute;top:0;bottom:0;background:rgba(143,224,122,.6);border-radius:6px"></span>'
      + '<b style="position:absolute;top:-2px;bottom:-2px;width:8px;background:#fff;border-radius:4px;box-shadow:0 0 6px #fff"></b>'
      + '<em style="position:absolute;left:0;top:24px;height:6px;width:0;background:#ff6a6a;border-radius:3px"></em>';
    hud.append(meter);
    const [zoneEl, dotEl, fussEl] = meter.children;

    let phase, checkpoint = 'text', retry = false;
    // text
    let txt, typing, typeT, typeAt, typeEl, typeHTML, optsEl;
    // shooter
    let sx, lives, cheered, fireT, marchT, marchDir, rainT, hitT, yelT, yelOn, tripleT, rainbow, losses = 0, fives = 0;
    // rock
    let rs, jinuN, jinuT, noteI, noteT, zT, sayCalm;

    function fail(text, title) { checkpoint = phase; retry = true; losses++; k.lose(text, title); }

    // ---- part 1 ----
    const sleepLine = () => `BABY: ${'💤'.repeat(txt.sleep)}${'·'.repeat(SLEEP - txt.sleep)} ${txt.sleep === SLEEP ? '(fast asleep)' : txt.sleep === 1 ? '(almost awake!)' : '(stirring)'}`;
    function showText(extra = '') {
      const s = TEXT[txt.step];
      term.innerHTML = `<div style="max-width:560px;width:100%;opacity:.8">${sleepLine()}</div><div style="max-width:560px;width:100%"></div>`;
      typeEl = term.lastChild;
      typeHTML = extra ? `${extra}<br><br>${s.say}` : s.say;
      typing = true; typeAt = 0; typeT = 0;
      optsEl = document.createElement('div');
      optsEl.style.cssText = 'display:flex;flex-direction:column;gap:10px;max-width:560px;width:100%;visibility:hidden';
      shuffled(s.opts).forEach(([label, kind, after], i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = `${s.opts.length > 1 ? `${i + 1}. ` : ''}> ${label}`;
        b.style.cssText = 'background:none;border:2px solid #4bff7a;color:#4bff7a;font:inherit;padding:8px 14px;width:100%;text-align:left;text-shadow:inherit';
        b.onclick = (e) => { e.currentTarget.blur(); pick(kind, after); };
        optsEl.append(b);
      });
      term.append(optsEl);
    }
    function pick(kind, after) {
      if (phase !== 'text' || typing || k.mode() !== 'play') return;
      txt = choose(txt, kind);
      if (kind === 'loud') {
        k.play('fuss');
        if (txt.woke) { term.lastChild.style.visibility = 'hidden'; typeEl.innerHTML = `${after}<br><br>The baby wakes up: WAAAH! Too much noise.`; k.play('cry'); fail('Too much noise, and the baby woke up. Quiet choices only: knock softly, think about what a tiny baby likes.', 'Waaah!'); return; }
        showText(`<span style="color:#ff8a8a">${after}</span>`);
      } else if (kind === 'oops') {
        k.play('wrong'); showText(`<span style="color:#ffd23f">${after}</span>`);
      } else {
        k.play('select');
        if (after) k.say(after, 2.6);
        if (txt.step < TEXT.length) showText(); else startShooter();
      }
    }
    function typeUpdate(dt) {
      if (!typing) return;
      typeT += dt;
      const want = Math.floor(typeT * 70);
      if (want <= typeAt) return;
      // skip over tags so they appear whole
      while (typeAt < want && typeAt < typeHTML.length) {
        if (typeHTML[typeAt] === '<') typeAt = typeHTML.indexOf('>', typeAt) + 1; else typeAt++;
      }
      typeEl.innerHTML = typeHTML.slice(0, typeAt) + '<span style="animation:none">▌</span>';
      if (typeAt % 3 === 0) k.play('type');
      if (typeAt >= typeHTML.length) { typing = false; typeEl.innerHTML = typeHTML; optsEl.style.visibility = 'visible'; }
    }
    term.addEventListener('pointerdown', (e) => { if (typing && e.target.tagName !== 'BUTTON') typeT = 999; });
    window.addEventListener('keydown', (e) => {
      if (phase !== 'text' || k.mode() !== 'play') return;
      if (typing && (e.code === 'Space' || e.code === 'Enter')) { typeT = 999; return; }
      const i = Number(e.key) - 1;
      const b = optsEl?.children[i];
      if (b && !typing) b.click();
    });

    // ---- part 2 ----
    function startShooter() {
      phase = 'shoot'; term.hidden = true; meter.hidden = true;
      stage.renderer.setPixelRatio(0.22);           // chunky pixels, like an old arcade
      view().style.imageRendering = 'pixelated';
      rainbow = clouds[Math.floor(Math.random() * clouds.length)];
      for (const c of clouds) {
        c.happy = false; c.m.visible = true;
        c.m.position.set(-5 + c.c * 2, 0.8, -7.5 + c.r * 1.6);
        for (const p of c.puffs) p.material = c === rainbow ? rainbowM : grey;
        for (const b of c.brow) b.visible = true;
      }
      for (const h of hearts) { h.on = false; h.m.visible = false; }
      for (const d of drops) { d.on = false; d.m.visible = false; }
      sx = 0; cheered = 0; fireT = 0; marchT = 0; marchDir = 1; rainT = 2; hitT = 0; lives = UMBRELLAS;
      yelT = 8; yelOn = false; tripleT = 0; yellowy.visible = false;
      input.setA('A'); input.setB(null);
      k.big('1981', 1.4); k.goal('Cheer up the grumpy clouds with hearts! Dodge the rain.');
      shooterScore();
    }
    const shooterScore = () => k.score(`Smiles ${cheered} / ${CLOUDS} &nbsp; ${'☂️'.repeat(lives)}`);
    function fireHeart(x, vx) {
      const h = hearts.find((q) => !q.on);
      if (!h) return;
      h.on = true; h.vx = vx; h.m.visible = true; h.m.position.set(x, 0.8, 6.5);
    }
    function shooterUpdate(dt, t) {
      sx = clamp(sx + input.x * dt * 8, -6, 6);
      fireT -= dt; tripleT -= dt;
      const flying = hearts.filter((h) => h.on).length;
      if (input.pressA() && fireT <= 0 && (tripleT > 0 ? flying <= 3 : flying < MAX_HEARTS)) {
        fireT = 0.15; k.play('heart');
        if (tripleT > 0) { fireHeart(sx - 0.3, -2.5); fireHeart(sx, 0); fireHeart(sx + 0.3, 2.5); } else fireHeart(sx, 0);
      }
      const live = clouds.filter((c) => !c.happy);
      for (const h of hearts) {
        if (!h.on) continue;
        h.m.position.z -= dt * 15; h.m.position.x += h.vx * dt;
        h.m.rotation.y += dt * 6;
        let gone = h.m.position.z < -10;
        for (const c of live) {
          if (!c.happy && Math.abs(c.m.position.x - h.m.position.x) < 0.8 && Math.abs(c.m.position.z - h.m.position.z) < 0.6) {
            c.happy = true; gone = true; cheered++;
            for (const p of c.puffs) p.material = happyM;
            for (const b of c.brow) b.visible = false;
            k.play('star');
            if (c === rainbow) {
              if (lives < UMBRELLAS) { lives++; k.say('🌈 The purple cloud makes a rainbow! You get an umbrella back.', 2.2); }
              else k.say('🌈 The purple cloud makes a rainbow!', 1.8);
              k.play('chime');
            }
            shooterScore();
            break;
          }
        }
        if (yelOn && yellowy.position.distanceTo(h.m.position) < 0.9) {
          gone = true; yelOn = false; yellowy.visible = false; tripleT = 7;
          k.play('chime'); k.say('Yellowy gives you triple hearts!', 2);
        }
        if (gone) { h.on = false; h.m.visible = false; }
      }
      // the grumpy block marches side to side, steps down at each edge, faster as it gets smaller
      const left = live.length;
      marchT -= dt;
      if (left && marchT <= 0) {
        marchT = marchEvery(left);
        k.play('march');
        if (marchTurns(live.map((c) => c.m.position.x), marchDir)) {
          marchDir = -marchDir;
          for (const c of live) c.m.position.z += 0.55;
        } else for (const c of live) c.m.position.x += marchDir * 0.35;
        if (live.some((c) => c.m.position.z > REACH)) {
          fail('The grumpy clouds got all the way down to Minu and rained on everything. Cheer them up faster, the low ones first!', 'Rained out!');
          return;
        }
      }
      for (const c of clouds) if (c.happy && c.m.visible) { c.m.position.y += dt * 2; if (c.m.position.y > 6) c.m.visible = false; }
      // rain from the lowest cloud of a column
      rainT -= dt;
      if (left && rainT <= 0) {
        rainT = rainEvery(left) * (0.7 + Math.random() * 0.6);
        // prefer a cloud near Minu half the time, so standing still isn't safe
        const pool = Math.random() < 0.5 ? live.filter((c) => Math.abs(c.m.position.x - sx) < 2.5) : live;
        const from = (pool.length ? pool : live)[Math.floor(Math.random() * (pool.length || left))];
        const d = drops.find((q) => !q.on);
        if (from && d) { d.on = true; d.m.visible = true; d.m.position.set(from.m.position.x, 0.8, from.m.position.z + 0.5); }
      }
      hitT -= dt;
      for (const d of drops) {
        if (!d.on) continue;
        d.m.position.z += dt * 6.5;
        if (d.m.position.z > 8.5) { d.on = false; d.m.visible = false; continue; }
        if (hitT <= 0 && Math.abs(d.m.position.z - 7.2) < 0.35 && Math.abs(d.m.position.x - sx) < 0.5) {
          d.on = false; d.m.visible = false; lives--; hitT = 1.2;
          k.play('drip'); shooterScore();
          if (lives <= 0) { fail('Minu got soaked by the grumpy rain. Keep moving and dodge the drops!', 'Soaked!'); return; }
          k.say(lives === 1 ? 'One umbrella left!' : 'Drip! Dodge the rain!', 1.4);
        }
      }
      // Yellowy flies across the top now and then: hit her for triple hearts
      yelT -= dt;
      if (!yelOn && yelT <= 0 && cheered >= 4) { yelOn = true; yellowy.visible = true; yellowy.position.set(-7.5, 1, -9); yelT = 14; }
      if (yelOn) {
        yellowy.position.x += dt * 2.6; yellowy.rotation.y += dt * 3;
        yellowy.position.y = 1 + Math.sin(t * 5) * 0.2;
        if (yellowy.position.x > 7.5) { yelOn = false; yellowy.visible = false; }
      }
      if (cheered >= CLOUDS) startRoom();
    }

    // ---- part 3 ----
    function startRoom() {
      phase = 'rock';
      for (const h of hearts) { h.on = false; h.m.visible = false; }
      for (const d of drops) { d.on = false; d.m.visible = false; }
      yellowy.visible = false; term.hidden = true;
      stage.renderer.setPixelRatio(stage.pixelRatio);
      view().style.imageRendering = '';
      meter.hidden = false;
      rs = { rock: 0.3, calm: 0, fuss: 0, jump: 0 };
      jinuN = 0; jinuT = 0; fives = 0; noteI = 0; noteT = 0; zT = 0; sayCalm = 0;
      k.big('Today', 1.4); k.goal('Hold A to rock the baby. Keep the dot in the green!'); k.score('Sleepy 0%');
      input.setA('ROCK'); input.setB(null);
    }
    function rockUpdate(dt, t) {
      rs = rockStep(rs, dt, input.aHeld, t);
      rs.jump *= Math.exp(-dt * 0.25);     // after a fright the sweet spot drifts back to the middle
      // Jinu wants a high-five
      if (jinuT > 0) {
        jinuT -= dt;
        if (input.pressB()) {
          jinuT = 0; input.setB(null); k.play('star'); rs.calm += 0.04; fives++;
          k.say('High-five! Jinu grins: "She\'s kind of cute."', 2);
        } else if (jinuT <= 0) {
          input.setB(null); k.play('mad');
          rs.fuss += JINU_MISS_FUSS; rs.jump = (rs.zc > 0.5 ? -0.22 : 0.22);
          k.say('"HEY! Look at ME!" Jinu yells. The baby startles!', 2.2);
        }
      } else if (jinuN < JINU_AT.length && rs.calm >= JINU_AT[jinuN]) {
        jinuN++; jinuT = JINU_WINDOW; input.pressB();
        input.setB('HIGH 5'); k.say('Jinu holds up his hand… quick, tap <b>B</b> for a high-five!', JINU_WINDOW);
      }
      if (rs.cried) { k.play('cry'); fail('The baby got too fussy and started to cry. Watch the green spot, it moves! And don\'t forget Jinu\'s high-fives.', 'Waaah!'); return; }
      // a lullaby note for each gentle rock in the sweet spot
      noteT -= dt;
      if (rs.inZone && noteT <= 0) { noteT = 0.55; audio.piano(hz(LULLABY[noteI++ % LULLABY.length])); }
      if (!rs.inZone && rs.fuss > 0.5 && sayCalm <= 0) { k.play('fuss'); sayCalm = 3; }
      sayCalm -= dt;
      k.score(`Sleepy ${Math.min(100, Math.round(rs.calm * 100))}%`);
      if (rs.asleep) {
        const st = 1 + (fives >= JINU_AT.length ? 1 : 0) + (losses === 0 ? 1 : 0);
        k.play('coo'); k.remember({ level14: { stars: st, fives, losses } });
        k.win(`The baby yawns and smiles in her sleep. Jinu peeks over and whispers: "Hi, baby. I'm your big friend." Even he is smiling now.<br>✋ High-fives: ${fives} of ${JINU_AT.length} · ${losses ? `Tries: ${losses + 1}` : 'First try!'}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Shhh… she\'s asleep');
      }
    }

    function reset() {
      const from = retry ? checkpoint : 'text';
      retry = false;
      meter.hidden = true; term.hidden = true;
      view().style.imageRendering = '';
      stage.renderer.setPixelRatio(stage.pixelRatio);
      input.setA('A'); input.setB(null);
      if (from === 'shoot') { startShooter(); return; }
      if (from === 'rock') { startRoom(); return; }
      phase = 'text'; checkpoint = 'text'; term.hidden = false; losses = 0;
      txt = { sleep: SLEEP, step: 0 };
      k.goal('A text adventure, 1979'); k.score(null);
      showText();
    }
    meter.hidden = true; term.hidden = true;
    return {
      reset, startRoom, startShooter,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (mode === 'title') term.hidden = true;
        if (stickEl) stickEl.hidden = phase !== 'shoot';     // only the shooter moves
        if (phase === 'text') {
          if (run) { term.hidden = false; typeUpdate(dt); }
          camera.position.set(0, 3, 10); camera.lookAt(0, 0, 0);
        } else if (phase === 'shoot') {
          if (run) shooterUpdate(dt, t);
          shooterMinu.position.set(sx, 0, 7.2); shooterMinu.rotation.y = Math.PI;
          shooterMinu.visible = hitT <= 0 || Math.floor(hitT * 10) % 2 === 0;
          animateKid(shooterMinu, dt, Math.abs(input.x) > 0.1, null, t);
          for (const c of clouds) if (!c.happy) c.m.rotation.z = Math.sin(t * 6 + c.c) * 0.08;
          // a phone held upright sees the same playfield from further up
          if (camera.aspect < 1) camera.position.set(200, 30, 15); else camera.position.set(200, 15, 13);
          camera.lookAt(200, 0, 0.5);
        } else if (phase === 'rock') {
          if (run) rockUpdate(dt, t);
          const zc = rs.zc ?? 0.5;
          zoneEl.style.left = `${(zc - ZONE / 2) * 100}%`; zoneEl.style.width = `${ZONE * 100}%`;
          zoneEl.style.background = rs.inZone ? 'rgba(143,224,122,.85)' : 'rgba(143,224,122,.45)';
          dotEl.style.left = `calc(${rs.rock * 100}% - 4px)`;
          fussEl.style.width = `${Math.min(1, rs.fuss) * 100}%`;
          const fuss = Math.min(1, rs.fuss);
          const speed = 1 + rs.rock * 6;
          baby.rotation.z = Math.sin(t * speed) * 0.25 * rs.rock + Math.sin(t * 23) * 0.05 * fuss;
          baby.position.y = 1.0 + Math.sin(t * speed) * 0.05 * rs.rock;
          faceM.color.copy(faceCalm).lerp(faceCross, fuss);
          // little z's float up while she's in the sweet spot
          zT += dt;
          zzz.forEach((z, i) => {
            const p = (zT * 0.4 + i / 3) % 1;
            z.visible = rs.inZone && rs.calm > 0.1;
            z.position.set(0.2 + p * 0.5, 1.3 + p * 1.1, 0.8);
            z.scale.setScalar(0.6 + p);
            z.lookAt(camera.position);
          });
          animateKid(roomMinu, dt, false, null, t);
          animateKid(roomJinu, dt, false, jinuT > 0 || rs.calm > 0.85 ? 'cheer' : null, t);
          animateKid(mum, dt, false, null, t);
          roomJinu.rotation.y = jinuT > 0 ? 1.2 : rs.calm > 0.85 ? 0.8 : -0.8;
          const portrait = camera.aspect < 1;
          // a slow, gentle drift, like a film camera
          camera.position.set(-200 + 0.6 + Math.sin(t * 0.2) * 0.5, (portrait ? 3.4 : 2.4) + Math.sin(t * 0.13) * 0.1, (portrait ? 6.5 : 4.4) - rs.calm * 0.8);
          camera.lookAt(-200, 1, 0.2);
        }
      },
    };
  },
});
