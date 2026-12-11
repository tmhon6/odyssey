// Level 18 in smooth 3D: the dream. The game plays itself, like an arcade "attract mode": Minu
// drifts off in the bottom bunk with Bob, Yellowy and Rhino, Jinu snores up top, the things of the
// day float through the moonlight, and Appa asks one last question. The player types Minu's answer
// (or lets him say the book's "yes"), and Appa answers back.
// Before Appa comes in, the camera rises to the top bunk: Jinu is dreaming too. His dream is a game
// you play: "Go Away!", a toy tower defense on a giant bedroom floor (see goaway.js, dreamworld.js).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createStage, fullScreen, screenOf, params, saveMemory, $ } from '../stage.js';
import { buildNight, BED, lieDown } from '../night/rooms.js';
import { makeItem } from '../models.js';
import { makeBus, makeToothbrush, makeTreat, makeVisorProp, makeDog, animateDog } from '../cast.js';
import { makeMom, makePillow, createScold, BONK_LINE } from '../momscold.js';
import * as audio from '../audio.js';
import { mountSwitch, mountMute } from '../switch.js';
import { mountLevelPicker } from '../levelpick.js';
import { TUNES } from '../sfx.js';
import { respond, chat, BOOK_YES, MAX_ANSWER, MAX_CHATS } from './answer.js';
import { buildDream } from './dreamworld.js';
import * as GA from './goaway.js';
import { MEMORY_LINES, nearestTap, memoryLine } from './memories.js';

export const THOUGHTS = [
  'jinu in the bathroom again and the bus coming',
  'hot waffles hot ones he said',
  'the dino socks were on the floor the whole time',
  'rhino crashing right through the laundry',
  'the visor flashing red and me ducking down low',
  'cerberus licking my hand his tail going wag wag',
  'bob turning his cube and yellowy glowing',
  'jinu counting to twenty but he skipped fourteen',
  'appa smells like airplanes',
  'tomorrow is another day maybe pancakes',
];
export const YES = ['yes', 'yes', 'I', 'said', 'yes', 'I', 'will', 'yes'];
// ask: the dream waits here for the player's answer; reply: Appa answers back.
// jinu: the camera goes up to the top bunk and Jinu's dream begins (the clock waits while it plays).
export const T = { thoughts: 5, jinu: 68.5, dad: 74, ask: 76.5, yes: 80, reply: 84, fade: 90, end: 95 };
// A bouncy music-box tune for Jinu's dream.
const GO_AWAY_TUNE = {
  beat: 0.2, lead: 'triangle', volume: 0.13, bass: [48, 45, 41, 43],
  melody: [[72, 1], [76, 1], [79, 1], [76, 1], [77, 2], [74, 2], [72, 1], [74, 1], [76, 1], [72, 1], [71, 2], [0, 2],
    [69, 1], [72, 1], [76, 1], [72, 1], [74, 2], [77, 2], [76, 1], [74, 1], [72, 1], [71, 1], [72, 2], [0, 2]],
};

async function start() {
  const stage = await createStage({
    canvas: $('view'), fov: 44, exposure: 1.5,
    onQuality: (q) => { $('quality').textContent = `Picture: ${q.label}`; },
  });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#05060f');
  const night = buildNight({ envIntensity: 0.08 });
  scene.add(night.group);
  night.setEnvironment(scene, renderer);
  night.setLamp(false);
  audio.setTune(TUNES.lullaby);
  const { minu, jinu, dad, bob, yellowy, rhino } = night;

  // everyone in bed
  dad.visible = false;
  lieDown(jinu, night.bunkAt('high', 0.32), { sleepy: 1 });
  lieDown(minu, night.bunkAt('low', 0.45), { sleepy: 0.6 });
  const at = night.bunkAt('low');
  // Bob by the pillow, Yellowy hugged close, Rhino keeping watch at the foot of the bed
  bob.position.set(at.x - 0.55, at.y + 0.1, at.z - 0.36); bob.rotation.set(0, 0.5, 0); bob.scale.setScalar(0.85);
  yellowy.position.set(at.x - 0.35, at.y + 0.2, at.z - 0.4); yellowy.rotation.set(-0.5, 0.4, 0.3); yellowy.scale.setScalar(0.75);
  rhino.position.set(at.x + 0.62, at.y + 0.1, at.z - 0.25); rhino.rotation.set(0, -2.3, 0); rhino.scale.setScalar(0.85);

  // -- the things of the day, floating through the moonlight ---------------------------------------
  const KINDS = [
    () => makeItem('hotwaffle'), () => makeBus(), () => makeVisorProp(), () => { const d = makeDog(); d.scale.setScalar(0.45); return d; },
    () => makeToothbrush(), () => makeItem('milk'), () => makeItem('sneakers'), () => makeItem('socks'), () => makeTreat(),
    () => makeItem('lunchbox'), () => makeItem('homework'),
  ];
  let seed = 18;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const floaters = [];
  for (let i = 0; i < 16; i++) {
    const obj = KINDS[i % KINDS.length]();
    obj.traverse((m) => { m.castShadow = false; });
    obj.visible = false;
    scene.add(obj);
    floaters.push({ obj, kind: i % KINDS.length, caught: false, start: 2 + i * 4.4, y: 1.05 + rnd() * 1.1, z: -0.3 + rnd() * 1.2, speed: 0.11 + rnd() * 0.05, spin: (rnd() - 0.5) * 0.8, wob: rnd() * 6, size: 0.9 + rnd() * 0.5, dog: i % KINDS.length === 3 });
  }
  // a soft glow that drifts with the dream
  const dreamLight = new THREE.PointLight('#9fa8ff', 0.0, 4, 2);
  scene.add(dreamLight);

  // -- Mom: if Minu says no to Appa, she bursts in for a big (cartoon) telling-off --------------------
  // The same telling-off as in Level 1 (see momscold.js): a soft pillow bonk, and the points fly out.
  const mom = makeMom(), pillow = makePillow();
  mom.visible = false;
  scene.add(mom, pillow);
  const MOM_LINES = [
    'Mom: MINU!! Did you just say NO to your father?!',
    'Mom: Good boys say YES! Do you hear me, young man?',
    BONK_LINE,
    'Mom: Now. Be. Nice. Goodnight!',
  ];
  const scold = createScold({ mom, pillow, audio });
  const saidNo = (s) => /\b(no+|nope|nah|never|no way)\b/i.test(s || '') && !/\b(yes|yeah|ok|okay)\b/i.test(s || '');
  function startMom() { scold.start(MOM_LINES, 'Mom heard that!'); }
  function updateMom(dt) {
    const head = minu.userData.head.getWorldPosition(new THREE.Vector3());
    return scold.update(dt, { head, screen: () => screenOf(camera, stage.W, stage.H, head.x, head.y + 0.1, head.z) });
  }

  // -- the timeline ------------------------------------------------------------------------------
  let t = 0, mode = 'title';
  let answer = null;                   // what respond() made of the player's answer, once given
  // After the first answer Minu and Appa can keep talking: ut is the time since Minu last spoke.
  let ut = 0, chats = 0, talkDone = false, pendingMom = false;
  const REPLY_AT = 4, NEXT_AT = 7.5;
  const FIRST_LABEL = $('asklabel').innerHTML;
  const box = $('answer'), field = $('answerfield');
  field.maxLength = MAX_ANSWER;
  function askDad(again = false) {
    if (box.hidden === false) return;
    $('asklabel').innerHTML = again ? 'Say something else to Appa:' : FIRST_LABEL;
    $('justyes').textContent = again ? 'Goodnight, Appa' : 'Just say yes';
    box.hidden = false;
    field.value = '';
    // On a computer the cursor is ready in the box; on a phone a tap opens the keyboard.
    setTimeout(() => field.focus({ preventScroll: true }), 300);
  }
  function giveAnswer(text) {
    if (box.hidden) return;              // only while Appa is waiting for an answer
    box.hidden = true;
    field.blur();
    audio.unlock();
    audio.play('chime');
    ut = 0;
    if (saidNo(text)) pendingMom = true;
    if (!answer) {
      answer = respond(text);
      t = T.yes;
      if (answer.kind === 'oops') talkDone = true;
      return;
    }
    answer = chat(text);
    chats += 1;
    if (answer.end || chats >= MAX_CHATS) talkDone = true;
  }
  $('answerform').addEventListener('submit', (e) => { e.preventDefault(); giveAnswer(field.value); });
  $('justyes').onclick = () => giveAnswer(answer ? 'goodnight' : BOOK_YES);
  // typing in the box must never set off the game's own keys
  field.addEventListener('keydown', (e) => e.stopPropagation());
  const thoughtEl = $('thought'), yesEl = $('bigyes'), veil = $('veil');
  // -- catching memories: tap a floating thing and it pops into sparkles --------------------------------
  const memoEl = $('memo');
  let caught = 0;
  const memCss = document.createElement('style');
  memCss.textContent = `
    .memo { position: absolute; left: 50%; top: calc(64px + env(safe-area-inset-top, 0px)); transform: translateX(-50%); background: rgba(20,24,60,.6);
      color: #ffe9a8; font: 700 15px/1 system-ui, sans-serif; padding: 7px 12px; border-radius: 12px; pointer-events: none; }
    .mempop { position: fixed; transform: translate(-50%, -50%); color: #fff6c8; font: italic 600 20px Georgia, serif; text-align: center;
      text-shadow: 0 0 12px rgba(255,220,120,.9); pointer-events: none; transition: transform 1.6s ease-out, opacity 1.6s ease-in; white-space: nowrap; }`;
  document.head.append(memCss);
  function catchMemory(e) {
    if (mode !== 'play' || jd.phase !== 'none' || t >= T.dad - 1 || answer) return false;
    const fp = new THREE.Vector3();
    const spots = floaters.map((f) => {
      if (!f.obj.visible || f.caught) return { on: false };
      f.obj.getWorldPosition(fp);
      const sp = screenOf(camera, stage.W, stage.H, fp.x, fp.y + 0.1, fp.z);
      return { on: sp.on, x: sp.x, y: sp.y };
    });
    const r = canvas.getBoundingClientRect();
    const i = nearestTap(spots, e.clientX - r.left, e.clientY - r.top);
    if (i == null) return false;
    const f = floaters[i];
    f.caught = true; f.obj.visible = false; caught++;
    audio.play('pop');
    const pop = document.createElement('div');
    pop.className = 'mempop';
    pop.innerHTML = `✨<br>${MEMORY_LINES[f.kind]}`;
    pop.style.left = `${e.clientX}px`; pop.style.top = `${e.clientY}px`;
    document.body.append(pop);
    requestAnimationFrame(() => { pop.style.transform = 'translate(-50%, -160%)'; pop.style.opacity = '0'; });
    setTimeout(() => pop.remove(), 1800);
    memoEl.hidden = false;
    memoEl.textContent = `✨ Memories caught: ${caught} of ${floaters.length}`;
    return true;
  }
  function reset() {
    t = 0;
    answer = null;
    for (const f of floaters) f.caught = false;
    caught = 0; memoEl.hidden = true;
    ut = 0; chats = 0; talkDone = false; pendingMom = false; scold.stop(); mom.visible = false;
    box.hidden = true;
    veil.style.transition = 'none'; veil.style.opacity = '0';
    yesEl.style.opacity = '0';
    thoughtEl.style.opacity = '0';
    requestAnimationFrame(() => { veil.style.transition = ''; });
    audio.setTune(TUNES.lullaby);
    jd.reset();
  }
  function text() {
    let line = '', a = 0, dadLine = false;
    if (t >= T.thoughts && t < T.dad - 2) {
      const i = Math.floor((t - T.thoughts) / 6.3);
      if (i < THOUGHTS.length) {
        const local = t - T.thoughts - i * 6.3;
        a = Math.max(0, Math.min(1, local, 6 - local));
        line = THOUGHTS[i];
      }
    }
    if (t >= T.dad && t < T.yes) { line = 'Appa: Are you going to be a good boy?'; a = Math.min(1, t - T.dad); dadLine = true; }
    if (t >= T.yes && answer) {
      const words = answer.said === BOOK_YES ? YES : answer.said.split(' ');
      const step = Math.min(0.9, 3.2 / words.length);
      const n = Math.min(words.length, 1 + Math.floor(ut / step));
      line = words.slice(0, n).join(' ');
      a = 1; dadLine = false;
      if (yesEl.textContent !== answer.big) {
        yesEl.textContent = answer.big;
        const L = answer.big.length;      // a longer answer glows a little smaller, so it fits
        yesEl.style.fontSize = L <= 4 ? '' : `min(${Math.max(8, 26 - L * 1.1).toFixed(1)}vw, ${Math.max(44, 150 - L * 7)}px)`;
        yesEl.style.whiteSpace = 'nowrap';
      }
      yesEl.style.opacity = answer.big && n === words.length && ut < REPLY_AT ? '1' : '0';
      if (ut >= REPLY_AT) { line = answer.dad; dadLine = true; a = Math.min(1, (ut - REPLY_AT) * 1.5); }
    }
    if (jd.phase === 'look') { line = 'up in the top bunk, jinu is dreaming too'; a = Math.min(1, jd.lt * 1.5); dadLine = false; }
    if (jd.phase === 'done' && jd.after > 0 && t < T.dad - 0.5) {
      line = jd.won ? 'up top, jinu smiles in his sleep' : 'up top, jinu rolls over and snores';
      a = Math.min(1, jd.after, 4.5 - (4.5 - jd.after)); dadLine = false;
    }
    let momLine = '';
    if (scold.on) { momLine = momText; line = momLine; a = 1; dadLine = false; }
    thoughtEl.classList.toggle('mom', !!momLine);
    if (thoughtEl.textContent !== line) thoughtEl.textContent = line;
    thoughtEl.style.opacity = String(a);
    thoughtEl.classList.toggle('dad', dadLine);
    $('demo').style.visibility = Math.floor(t) % 2 === 0 && t < T.dad && !jd.inside() ? 'visible' : 'hidden';
    if (!memoEl.hidden && (jd.inside() || t >= T.dad)) memoEl.hidden = true;
    if (caught === 0 && t > 6 && t < 18 && !jd.inside() && memoEl.hidden) { memoEl.hidden = false; memoEl.textContent = '✨ Tap the things floating by to catch a memory'; }
    if (t >= T.fade) veil.style.opacity = '1';
  }

  // sleepy z's over each sleeper
  const zs = $('zs');
  const zEls = [];
  for (let i = 0; i < 6; i++) {
    const z = document.createElement('div');
    z.textContent = 'z';
    z.style.cssText = 'position:absolute;color:#b8c0ff;font:italic bold 22px Georgia,serif;text-shadow:0 0 10px rgba(150,160,255,.8);pointer-events:none';
    zs.appendChild(z);
    zEls.push(z);
  }
  const headAt = new THREE.Vector3();
  function zees() {
    zEls.forEach((el, i) => {
      const kid = i < 3 ? jinu : minu;
      const asleep = kid === jinu || t > 12;
      kid.userData.head.getWorldPosition(headAt);
      const ph = ((t * 0.45 + i * 0.33) % 1);
      const s = screenOf(camera, stage.W, stage.H, headAt.x + 0.1 + ph * 0.25, headAt.y + 0.2 + ph * 0.45, headAt.z);
      el.style.left = `${s.x}px`;
      el.style.top = `${s.y}px`;
      el.style.opacity = asleep && t < T.fade && !jd.inside() ? String(Math.sin(ph * Math.PI) * 0.9) : '0';
      el.style.fontSize = `${14 + ph * 16}px`;
    });
  }

  function animate(dt) {
    // Minu's eyes close, little by little
    const sleepy = Math.min(1, 0.6 + t / 14);
    for (const lid of minu.userData.lids) lid.rotation.x = -0.5 + sleepy * 1.6;
    minu.userData.head.rotation.set(-0.3, -0.75, 0);
    // breathing
    for (const kid of [minu, jinu]) kid.userData.torso.scale.z = 1 + Math.sin(t * 1.2 + (kid === jinu ? 1 : 0)) * 0.03;
    bob.position.y = at.y + 0.1 + Math.sin(t * 1.2) * 0.004;
    yellowy.children[0].material.emissiveIntensity = 0.18 + (Math.sin(t * 0.8) * 0.5 + 0.5) * 0.5;
    // the floating things: they come in through the window side, grow, drift, and shrink away
    let glowAt = null;
    for (const f of floaters) {
      const age = t - f.start;
      const x = BED.x + 2.0 - age * f.speed * 3.2;
      const on = age >= 0 && x > BED.x - 2.4 && t < T.fade + 2 && !f.caught;
      f.obj.visible = on;
      if (!on) continue;
      const life = (BED.x + 2.0 - x) / 4.4;
      const grow = Math.sin(Math.min(1, Math.max(0, life)) * Math.PI);
      f.obj.scale.setScalar(Math.max(0.001, grow * f.size));
      f.obj.position.set(x, f.y + Math.sin(age * 0.8 + f.wob) * 0.08, f.z);
      f.obj.rotation.set(Math.sin(age * 0.3 + f.wob) * 0.4, age * f.spin + f.wob, Math.sin(age * 0.5) * 0.2);
      if (f.dog) animateDog(f.obj, 'walk', dt, t);
      glowAt ??= f.obj.position;
    }
    if (glowAt) { dreamLight.position.copy(glowAt).add(new THREE.Vector3(0, 0.3, 0.6)); dreamLight.intensity = 0.8; }
    else dreamLight.intensity *= 0.98;
  }

  // the camera: a slow dolly from across the room in to Minu's sleeping face
  const look = new THREE.Vector3();
  let momCam = 0;
  const jinuHead = new THREE.Vector3();
  function placeCamera(dt) {
    if (jd.inside()) {
      jd.camK = Math.min(1, jd.camK + dt * 0.45);
      const e = 1 - (1 - jd.camK) ** 3;
      const focus = dream.placeCamera(camera, t + jd.time, e);     // (not inside ?.(): it must always run)
      stage.post?.setFocus?.(focus);
      return;
    }
    const portrait = camera.aspect < 1;
    const fov = portrait ? 62 : 44;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // while Mom is in, the camera steps back so she is in the picture
    momCam += ((scold.on ? 1 : 0) - momCam) * Math.min(1, 1 / 60 * 3);
    const k = (mode === 'title' ? 0 : Math.min(1, t / T.fade)) * (1 - momCam * 0.85);
    const e = k * k * (3 - 2 * k);
    const head = minu.userData.head.getWorldPosition(new THREE.Vector3());
    camera.position.set(BED.x + 1.3 - e * 1.35 + Math.sin(t * 0.07) * 0.1, 1.55 - e * 0.65, 1.75 - e * 1.3);
    look.set(BED.x - 0.2, 1.05, -0.9).lerp(head, e);
    // Jinu's dream is coming: rise up to the top bunk and look at him
    const up = jd.phase === 'look' ? Math.min(1, jd.lt / 2.4) : 0;
    if (up > 0) {
      const u = up * up * (3 - 2 * up);
      jinu.userData.head.getWorldPosition(jinuHead);
      camera.position.lerp(new THREE.Vector3(jinuHead.x + 1.0, jinuHead.y + 0.45, jinuHead.z + 0.9), u);
      look.lerp(jinuHead, u);
    }
    camera.lookAt(look);
    stage.post?.setFocus?.(camera.position.distanceTo(look));
  }

  // -- Jinu's dream: "Go Away!" --------------------------------------------------------------------
  const dream = buildDream();
  scene.add(dream.group);
  const nightBg = scene.background, dreamBg = new THREE.Color('#0d0b22');
  const dreamFog = new THREE.Fog('#16133a', 16, 38);
  const jdEl = $('jd'), menu = $('jd-menu'), sayEl = $('jd-say'), tipEl = $('jd-tip'), card = $('jd-card');
  const jd = {
    phase: 'none',      // none, look (camera up to the bunk), dark, card, play, end, leaving, done
    lt: 0, time: 0, camK: 0, game: null, won: false, after: 0, sel: null, idle: 0, sayT: 0, tipT: 0, shooSound: 0,
    inside() { return ['card', 'play', 'end'].includes(this.phase) || (this.phase === 'leaving' && this.lt < 0.9) || (this.phase === 'dark' && this.lt >= 0.9); },
    holds() { return !['none', 'done'].includes(this.phase); },
    reset() {
      this.phase = 'none'; this.lt = 0; this.time = 0; this.camK = 0; this.after = 0; this.won = false;
      this.game = null; this.sel = null; closeMenu();
      dream.reset(); setWorld(false);
      jdEl.hidden = true; card.hidden = true;
    },
    begin() { this.phase = 'look'; this.lt = 0; },
    key(e) {
      if (this.phase !== 'play') return false;
      const k = e.key.toLowerCase();
      if (k === 'escape' && !menu.hidden) { closeMenu(); return true; }
      if (k === 'g') { doShout(); return true; }
      if (k === 'm') { doMung(); return true; }
      if (k === ' ' || k === 'n') { e.preventDefault(); nextWave(); return true; }
      if (k >= '1' && k <= '4' && this.sel && !GA.toyAt(this.game, this.sel.c, this.sel.r)) { placeToy(GA.TOY_KEYS[+k - 1]); return true; }
      if (k === 'u' && this.sel) { const toy = GA.toyAt(this.game, this.sel.c, this.sel.r); if (toy) { GA.upgrade(this.game, toy); closeMenu(); } return true; }
      return false;
    },
    frame(dt) {
      if (mode !== 'play') return;
      this.lt += dt;
      if (this.phase === 'look' && this.lt > 2.6) {
        this.phase = 'dark'; this.lt = 0;
        veil.style.transition = 'opacity 0.8s'; veil.style.opacity = '1';
      } else if (this.phase === 'dark' && this.lt > 0.9 && !this.game) {
        // behind the dark: swap the bedroom for Jinu's dream
        setWorld(true);
        this.game = GA.createGame({ seed: 1 + Math.floor(Math.random() * 1e6) });
        this.time = 0; this.camK = 0;
        audio.setTune(GO_AWAY_TUNE);
      } else if (this.phase === 'dark' && this.lt > 1.2) {
        this.phase = 'card'; this.lt = 0;
        veil.style.opacity = '0';
        showCard('intro');
      } else if (this.phase === 'leaving' && this.lt > 0.9 && jdEl.hidden === false) {
        jdEl.hidden = true;
        setWorld(false);
        audio.setTune(TUNES.lullaby);
      } else if (this.phase === 'leaving' && this.lt > 1.2) {
        this.phase = 'done'; this.after = 4.5;
        veil.style.opacity = '0';
        setTimeout(() => { veil.style.transition = ''; }, 900);
      }
      if (this.phase === 'done') this.after = Math.max(0, this.after - dt);
      if (!this.inside() || !this.game) return;
      this.time += dt;
      const g = this.game;
      if (this.phase === 'play') {
        GA.step(g, dt);
        // if Jinu just watches, Bob helps: he puts a toy down, then the first wave starts
        if (g.wave === 0) {
          this.idle += dt;
          if (this.idle > 14 && !g.toys.length) { const toy = GA.helperBuild(g); if (toy) tip(`Bob put a ${GA.TOYS[toy.kind].name} down for you. Tap the floor to add more toys!`); }
          if (this.idle > 24) nextWave();
        }
      }
      for (const ev of g.events) sound(ev);
      dream.update(dt, g, g.events, this.time, camera);
      g.events.length = 0;
      hud();
    },
  };
  function setWorld(dreaming) {
    night.group.visible = !dreaming;
    for (const f of floaters) f.obj.visible = f.obj.visible && !dreaming;
    dreamLight.visible = !dreaming;
    dream.group.visible = dreaming;
    scene.background = dreaming ? dreamBg : nightBg;
    scene.fog = dreaming ? dreamFog : null;
  }
  function say(text, secs = 1.4) { sayEl.textContent = text; sayEl.style.opacity = '1'; jd.sayT = secs; }
  function tip(text, secs = 5) { tipEl.textContent = text; tipEl.style.opacity = '1'; jd.tipT = secs; }
  function sound(ev) {
    const g = jd.game;
    switch (ev.type) {
      case 'build': audio.play('select'); break;
      case 'grow': audio.play('star'); break;
      case 'away': audio.play('back'); break;
      case 'fling': audio.play('whoosh'); break;
      case 'charge': audio.play('hit'); break;
      case 'shoo': if (g.time - jd.shooSound > 0.12) { audio.play('pop'); jd.shooSound = g.time; } break;
      case 'reach': audio.play('back'); say('Oh no!', 0.9); break;
      case 'shout': audio.play('boom'); say('GO AWAY!', 1.3); break;
      case 'mung': audio.play('bark'); say('Mung Mung!', 1.1); break;
      case 'caught': audio.play('star'); break;
      case 'falling': tip('A dream star is falling. Tap it to catch it!', 3.5); break;
      case 'wave':
        audio.play('bell');
        say(ev.wave === GA.WAVES ? 'Uh oh...' : `Wave ${ev.wave}`, 1.3);
        if (ev.wave === GA.WAVES) tip('The Big Tickle Monster is coming! Keep him away from Yellowy!', 5);
        else if (ev.wave === 3) tip('Mung Mung can help once every wave: tap the dog button!', 5);
        else if (ev.wave === 1) tip('Tap the floor next to the rug to put a toy down. Tap a toy to make it bigger.', 6);
        break;
      case 'cleared': if (ev.wave < GA.WAVES) { audio.play('chime'); say('Shoo!', 1); } break;
      case 'win': audio.play('chime'); setTimeout(() => showCard('win'), 1200); jd.phase = 'end'; break;
      case 'lose': audio.play('lose'); setTimeout(() => showCard('lose'), 900); jd.phase = 'end'; break;
      default: break;
    }
  }
  function hud() {
    const g = jd.game;
    $('jd-stars').textContent = g.stars;
    $('jd-glow').textContent = g.glow;
    $('jd-glow').parentElement.classList.toggle('low', g.glow <= 3);
    $('jd-wave').textContent = `${g.wave}/${GA.WAVES}`;
    const next = $('jd-next');
    next.hidden = g.over || (g.active && g.wave >= GA.WAVES);
    next.disabled = g.active;
    const label = g.wave === 0 ? 'Start wave 1' : g.active ? `Wave ${g.wave}...` : `Next wave now (+${Math.round(g.breakT * 2)}✨)`;
    if (next.textContent !== label) next.textContent = label;
    $('jd-mung').hidden = !GA.mungReady(g);
    const sh = $('jd-shout');
    sh.disabled = g.shoutT > 0 || jd.phase !== 'play';
    $('jd-shoutfill').style.height = `${(g.shoutT / GA.SHOUT_RECHARGE) * 100}%`;
    jd.sayT -= 1 / 60; jd.tipT -= 1 / 60;
    if (jd.sayT <= 0) sayEl.style.opacity = '0';
    if (jd.tipT <= 0) tipEl.style.opacity = '0';
    if (jd.sel && !menu.hidden) placeMenu();
  }
  function showCard(kind) {
    const g = jd.game;
    card.hidden = false; jdEl.hidden = false;
    closeMenu();
    if (kind === 'intro') {
      $('jd-kicker').textContent = 'Up in the top bunk';
      $('jd-title').innerHTML = "Jinu's dream<br /><small>Go Away!</small>";
      $('jd-text').textContent = `Bad dreams are sneaking out of the closet: dust bunnies, lost socks, grumpy broccoli... They want to march down the rug to Jinu's bed and make Yellowy stop glowing. Tap the floor beside the rug to put Jinu's toys there, and they'll shoo the bad dreams away. Shout GO AWAY! when it gets busy. ${GA.WAVES} waves, then Jinu can sleep.`;
      $('jd-go').textContent = 'Go away, bad dreams!';
      $('jd-alt').textContent = "Skip Jinu's dream";
    } else if (kind === 'win') {
      $('jd-kicker').textContent = 'All the bad dreams are gone';
      $('jd-title').innerHTML = 'Go away,<br /><small>and stay away!</small>';
      $('jd-text').textContent = `Jinu shooed away ${g.shooed} bad dreams, and Yellowy is still glowing ${'💛'.repeat(Math.max(1, Math.ceil(g.glow / 2)))}. Jinu turns over and smiles in his sleep.`;
      $('jd-go').textContent = "Back to Minu's dream";
      $('jd-alt').textContent = 'Play Jinu’s dream again';
      jd.won = true;
      saveMemory({ jinuDream: { won: true, glow: g.glow } });
    } else {
      $('jd-kicker').textContent = `Wave ${g.wave}`;
      $('jd-title').innerHTML = 'Yellowy’s light went out<br /><small>The bad dreams got to the bed</small>';
      $('jd-text').textContent = 'Jinu rolls over and mumbles "go away..." Try again? Put more toys down near the rug, make them bigger, and save the GO AWAY! shout for when lots of critters are close.';
      $('jd-go').textContent = 'Try again';
      $('jd-alt').textContent = 'Let Jinu sleep';
    }
    card.dataset.kind = kind;
  }
  function startPlay() {
    card.hidden = true;
    if (card.dataset.kind === 'lose') {
      dream.reset(); jd.game = GA.createGame({ seed: 1 + Math.floor(Math.random() * 1e6) });
    }
    jd.phase = 'play'; jd.idle = 0;
    audio.unlock();
    tip('Tap the floor next to the rug to put a toy down.', 5);
  }
  function leaveDream() {
    card.hidden = true; closeMenu();
    jd.phase = 'leaving'; jd.lt = 0;
    veil.style.transition = 'opacity 0.8s'; veil.style.opacity = '1';
  }
  $('jd-go').onclick = () => {
    const kind = card.dataset.kind;
    if (kind === 'win') leaveDream();
    else startPlay();
  };
  $('jd-alt').onclick = () => {
    const kind = card.dataset.kind;
    if (kind === 'win') { card.dataset.kind = 'lose'; startPlay(); jd.won = true; }
    else leaveDream();
  };
  $('jd-skip').onclick = () => leaveDream();
  function nextWave() { if (jd.phase === 'play' && GA.sendWave(jd.game)) closeMenu(); }
  function doShout() { if (jd.phase === 'play') GA.shout(jd.game); }
  function doMung() { if (jd.phase === 'play') GA.callMung(jd.game); }
  $('jd-next').onclick = nextWave;
  $('jd-shout').onclick = doShout;
  $('jd-mung').onclick = doMung;

  // tapping the floor: catch a star, open a toy's menu, or choose a toy for an empty square
  const canvas = $('view');
  function ndc(e) { const r = canvas.getBoundingClientRect(); return [((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1]; }
  canvas.addEventListener('pointerdown', (e) => {
    if (catchMemory(e)) return;
    if (jd.phase !== 'play') return;
    const g = jd.game;
    // a falling star close to the tap?
    for (const [, sm] of dream.starMeshes) {
      const p = sm.m.getWorldPosition(new THREE.Vector3());
      const sp = screenOf(camera, stage.W, stage.H, p.x, p.y, p.z);
      if (Math.hypot(sp.x - e.clientX, sp.y - e.clientY) < 48) { GA.catchStar(g, sm.s.id); return; }
    }
    const [x, y] = ndc(e);
    const cell = dream.cellAt(x, y, camera);
    if (!cell || cell.c < 0 || cell.r < 0 || cell.c >= GA.COLS || cell.r >= GA.ROWS) { closeMenu(); return; }
    if (jd.sel && jd.sel.c === cell.c && jd.sel.r === cell.r && !menu.hidden) { closeMenu(); return; }
    const toy = GA.toyAt(g, cell.c, cell.r);
    if (toy) openMenu(cell, toy);
    else if (GA.canBuild(g, cell.c, cell.r)) openMenu(cell, null);
    else { closeMenu(); tip('That’s the rug. The bad dreams walk there! Put toys next to it.', 3); dream.highlight(cell, false); setTimeout(() => { if (!jd.sel) dream.highlight(null); }, 500); }
  });
  canvas.addEventListener('pointermove', (e) => {
    if (jd.phase !== 'play' || e.pointerType !== 'mouse' || jd.sel) return;
    const [x, y] = ndc(e);
    const cell = dream.cellAt(x, y, camera);
    const ok = cell && GA.canBuild(jd.game, cell.c, cell.r);
    dream.highlight(cell && cell.c >= 0 && cell.r >= 0 && cell.c < GA.COLS && cell.r < GA.ROWS ? cell : null, !!ok || !!(cell && GA.toyAt(jd.game, cell.c, cell.r)));
  });
  function openMenu(cell, toy) {
    const g = jd.game;
    jd.sel = cell;
    dream.highlight(cell, true);
    dream.showSpots(!toy);
    if (toy) {
      const d = GA.TOYS[toy.kind];
      menu.innerHTML = `<h3>${d.name}${toy.l ? ' (big)' : ''}</h3><p>${d.what}</p>`
        + `<button data-act="up" ${toy.l || g.stars < d.up ? 'disabled' : ''}><b>${toy.l ? 'As big as it gets' : 'Make it bigger'}</b><em>${toy.l ? '' : `${d.up} ✨`}</em><small>${toy.l ? '' : 'Stronger and reaches further'}</small></button>`
        + `<button data-act="away"><b>Put it away</b><em>+${GA.refund(toy)} ✨</em><small>Get some stars back</small></button>`
        + '<button class="close" data-act="close">Close</button>';
    } else {
      menu.innerHTML = '<h3>Put a toy here</h3>' + GA.TOY_KEYS.map((k, i) => {
        const d = GA.TOYS[k];
        return `<button data-toy="${k}" ${g.stars < d.cost ? 'disabled' : ''}><b>${i + 1}. ${d.name}</b><em>${d.cost} ✨</em><small>${d.what}</small></button>`;
      }).join('') + '<button class="close" data-act="close">Close</button>';
    }
    menu.hidden = false;
    placeMenu();
  }
  function placeMenu() {
    const p = dream.worldOf(jd.sel.c + 0.5, jd.sel.r + 0.5);
    const sp = screenOf(camera, stage.W, stage.H, p.x, p.y, p.z);
    const w = menu.offsetWidth, h = menu.offsetHeight;
    const x = Math.max(8, Math.min(stage.W - w - 8, sp.x - w / 2));
    const below = sp.y + 30 + h < stage.H - 100;
    const y = below ? sp.y + 30 : Math.max(60, sp.y - h - 30);
    menu.style.left = `${x}px`; menu.style.top = `${y}px`;
  }
  function closeMenu() { menu.hidden = true; jd.sel = null; dream.highlight(null); dream.showSpots(false); }
  function placeToy(kind) {
    if (!jd.sel) return;
    if (GA.build(jd.game, kind, jd.sel.c, jd.sel.r)) closeMenu();
  }
  menu.addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (!b || b.disabled) return;
    const g = jd.game;
    if (b.dataset.toy) placeToy(b.dataset.toy);
    else if (b.dataset.act === 'close') closeMenu();
    else {
      const toy = GA.toyAt(g, jd.sel.c, jd.sel.r);
      if (toy && b.dataset.act === 'up') GA.upgrade(g, toy);
      if (toy && b.dataset.act === 'away') GA.putAway(g, toy);
      closeMenu();
    }
  });

  // -- screens -----------------------------------------------------------------------------------
  const screens = ['title', 'paused', 'end'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    jdEl.style.visibility = id ? 'hidden' : '';     // Jinu's dream hides behind the pause card
    $('hud').hidden = id === 'title';
  }
  const goFull = fullScreen($('full'));
  mountLevelPicker({ into: document.querySelector('#paused .card'), current: 18, before: document.getElementById('gfx') });
  mountSwitch({ level: 18, into: document.querySelector('#hud .term-top'), before: $('full') });
  mountMute({ into: document.querySelector('#hud .term-top'), before: $('full'), audio });
  $('gfx').textContent = `Graphics: ${stage.gpuName}`;
  function begin() {
    goFull();
    audio.unlock();
    reset();
    audio.music(true);
    audio.play('chime');
    mode = 'play';
    show(null);
  }
  $('play').onclick = begin;
  $('again').onclick = begin;
  $('pause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('paused'); audio.music(false); } };
  $('resume').onclick = () => { mode = 'play'; show(null); audio.music(true); };
  $('restart').onclick = begin;
  $('sound').onclick = () => audio.setMuted(!audio.isMuted());
  $('quality').onclick = () => stage.nextQuality();
  window.addEventListener('keydown', (e) => {
    if (e.target?.closest?.('input')) return;
    if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) begin();
    else if (mode === 'play' && jd.key(e)) { /* Jinu's dream used the key */ }
    else if (mode === 'play' && e.key === 'Escape') $('pause').click();
    else if (mode === 'paused' && e.key === 'Escape') $('resume').click();
  });

  let faded = false, momText = '';
  stage.run((dt) => {
    if (mode === 'play') {
      // the dream holds still while Appa waits for an answer
      if (t >= T.jinu && jd.phase === 'none') jd.begin();
      if (jd.holds()) { /* Jinu's dream is playing: the bedroom clock waits */ }
      else if (t >= T.ask && !answer) { t = T.ask; askDad(); }
      else if (scold.on || (pendingMom && answer && ut >= REPLY_AT + 2.2)) {
        // Mom heard Minu say no: the dream holds still while she tells him off
        if (!scold.on) { pendingMom = false; startMom(); ut = REPLY_AT + 2.2; }
      } else if (answer && !talkDone) {
        // hold the dream still while they talk; after Appa answers, Minu can say something else
        ut += dt;
        if (ut >= NEXT_AT) askDad(true);
      } else { t += dt; ut += dt; }
      momText = updateMom(dt);
      text();
      if (t >= T.fade - 1 && !faded) { faded = true; audio.fadeMusic(4); }
      if (t >= T.end) { mode = 'end'; audio.music(false); $('endmem').textContent = `✨ ${memoryLine(caught, floaters.length)}`; saveMemory({ l18_memories: caught }); show('end'); faded = false; }
    }
    if (!jd.inside()) animate(dt);
    jd.frame(dt);
    placeCamera(dt);
    zees();
  }, { busy: () => mode === 'play' });
  stage.resize();
  if (params.has('shots')) window.__odyssey = { stage, begin, night, jd, GA, dream, setT: (v) => { t = v; }, say: (v) => { askDad(); giveAnswer(v); }, dbg: () => ({ t, ut, momT: scold.t, pendingMom, mode, talkDone }), setUT: (v) => { ut = v; }, momAt: (v) => { scold.t = v; mom.visible = v >= 0; } };
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
