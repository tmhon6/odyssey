// Level 18 in smooth 3D: the dream. The game plays itself, like an arcade "attract mode": Minu
// drifts off in the bottom bunk with Bob, Yellowy and Rhino, Jinu snores up top, the things of the
// day float through the moonlight, and Dad asks one last question. The player types Minu's answer
// (or lets him say the book's "yes"), and Dad answers back.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createStage, fullScreen, screenOf, params, $ } from '../stage.js';
import { buildNight, BED, lieDown } from '../night/rooms.js';
import { makeItem } from '../models.js';
import { makeBus, makeToothbrush, makeTreat, makeVisorProp, makeDog, animateDog } from '../cast.js';
import { makeMom, makePillow, createScold, BONK_LINE } from '../momscold.js';
import * as audio from '../audio.js';
import { mountSwitch, mountMute } from '../switch.js';
import { mountLevelPicker } from '../levelpick.js';
import { TUNES } from '../sfx.js';
import { respond, chat, BOOK_YES, MAX_ANSWER, MAX_CHATS } from './answer.js';

export const THOUGHTS = [
  'jinu in the bathroom again and the bus coming',
  'hot waffles hot ones he said',
  'the dino socks were on the floor the whole time',
  'rhino crashing right through the laundry',
  'the visor flashing red and me ducking down low',
  'cerberus licking my hand his tail going wag wag',
  'bob turning his cube and yellowy glowing',
  'jinu counting to twenty but he skipped fourteen',
  'dad smells like airplanes',
  'tomorrow is another day maybe pancakes',
];
export const YES = ['yes', 'yes', 'I', 'said', 'yes', 'I', 'will', 'yes'];
// ask: the dream waits here for the player's answer; reply: Dad answers back.
export const T = { thoughts: 5, dad: 70, ask: 72.5, yes: 76, reply: 80, fade: 86, end: 91 };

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
    floaters.push({ obj, start: 2 + i * 4.4, y: 1.05 + rnd() * 1.1, z: -0.3 + rnd() * 1.2, speed: 0.11 + rnd() * 0.05, spin: (rnd() - 0.5) * 0.8, wob: rnd() * 6, size: 0.9 + rnd() * 0.5, dog: i % KINDS.length === 3 });
  }
  // a soft glow that drifts with the dream
  const dreamLight = new THREE.PointLight('#9fa8ff', 0.0, 4, 2);
  scene.add(dreamLight);

  // -- Mom: if Minu says no to Dad, she bursts in for a big (cartoon) telling-off --------------------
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
  // After the first answer Minu and Dad can keep talking: ut is the time since Minu last spoke.
  let ut = 0, chats = 0, talkDone = false, pendingMom = false;
  const REPLY_AT = 4, NEXT_AT = 7.5;
  const FIRST_LABEL = $('asklabel').innerHTML;
  const box = $('answer'), field = $('answerfield');
  field.maxLength = MAX_ANSWER;
  function askDad(again = false) {
    if (box.hidden === false) return;
    $('asklabel').innerHTML = again ? 'Say something else to Dad:' : FIRST_LABEL;
    $('justyes').textContent = again ? 'Goodnight, Dad' : 'Just say yes';
    box.hidden = false;
    field.value = '';
    // On a computer the cursor is ready in the box; on a phone a tap opens the keyboard.
    setTimeout(() => field.focus({ preventScroll: true }), 300);
  }
  function giveAnswer(text) {
    if (box.hidden) return;              // only while Dad is waiting for an answer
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
  function reset() {
    t = 0;
    answer = null;
    ut = 0; chats = 0; talkDone = false; pendingMom = false; scold.stop(); mom.visible = false;
    box.hidden = true;
    veil.style.transition = 'none'; veil.style.opacity = '0';
    yesEl.style.opacity = '0';
    thoughtEl.style.opacity = '0';
    requestAnimationFrame(() => { veil.style.transition = ''; });
    audio.setTune(TUNES.lullaby);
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
    if (t >= T.dad && t < T.yes) { line = 'Dad: Are you going to be a good boy?'; a = Math.min(1, t - T.dad); dadLine = true; }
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
    let momLine = '';
    if (scold.on) { momLine = momText; line = momLine; a = 1; dadLine = false; }
    thoughtEl.classList.toggle('mom', !!momLine);
    if (thoughtEl.textContent !== line) thoughtEl.textContent = line;
    thoughtEl.style.opacity = String(a);
    thoughtEl.classList.toggle('dad', dadLine);
    $('demo').style.visibility = Math.floor(t) % 2 === 0 && t < T.dad ? 'visible' : 'hidden';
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
      el.style.opacity = asleep && t < T.fade ? String(Math.sin(ph * Math.PI) * 0.9) : '0';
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
      const on = age >= 0 && x > BED.x - 2.4 && t < T.fade + 2;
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
  function placeCamera() {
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
    camera.lookAt(look);
    stage.post?.setFocus?.(camera.position.distanceTo(look));
  }

  // -- screens -----------------------------------------------------------------------------------
  const screens = ['title', 'paused', 'end'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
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
    if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) begin();
    else if (mode === 'play' && e.key === 'Escape') $('pause').click();
    else if (mode === 'paused' && e.key === 'Escape') $('resume').click();
  });

  let faded = false, momText = '';
  stage.run((dt) => {
    if (mode === 'play') {
      // the dream holds still while Dad waits for an answer
      if (t >= T.ask && !answer) { t = T.ask; askDad(); }
      else if (scold.on || (pendingMom && answer && ut >= REPLY_AT + 2.2)) {
        // Mom heard Minu say no: the dream holds still while she tells him off
        if (!scold.on) { pendingMom = false; startMom(); ut = REPLY_AT + 2.2; }
      } else if (answer && !talkDone) {
        // hold the dream still while they talk; after Dad answers, Minu can say something else
        ut += dt;
        if (ut >= NEXT_AT) askDad(true);
      } else { t += dt; ut += dt; }
      momText = updateMom(dt);
      text();
      if (t >= T.fade - 1 && !faded) { faded = true; audio.fadeMusic(4); }
      if (t >= T.end) { mode = 'end'; audio.music(false); show('end'); faded = false; }
    }
    animate(dt);
    placeCamera();
    zees();
  }, { busy: () => mode === 'play' });
  stage.resize();
  if (params.has('shots')) window.__odyssey = { stage, begin, night, setT: (v) => { t = v; }, say: (v) => { askDad(); giveAnswer(v); }, dbg: () => ({ t, ut, momT: scold.t, pendingMom, mode, talkDone }), setUT: (v) => { ut = v; }, momAt: (v) => { scold.t = v; mom.visible = v >= 0; } };
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
