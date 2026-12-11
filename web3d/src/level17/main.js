// Level 17 in smooth 3D: a text adventure played over the picture. The words drive what you see:
// the toothbrush comes off the counter, the toothpaste goes on, Jinu scrubs, the cup fills. Then in
// the bedroom, Appa sits on the edge of the bunk and asks about the day. In between, Jinu has a
// bath: the tub fills with bubbles, he gets a bubble beard, and comes out wrapped in a towel.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createStage, fullScreen, loadMemory, params, $, coarse } from '../stage.js';
import { animateKid } from '../characters.js';
import { buildNight, BATH, BED, sitPose, lieDown } from '../night/rooms.js';
import { Level17, VERBS, WHATS, BATH_STEP, FUN } from './logic.js';
import * as audio from '../audio.js';
import { mountSwitch, mountMute } from '../switch.js';
import { mountLevelPicker } from '../levelpick.js';
import { TUNES } from '../sfx.js';

async function start() {
  let night = null;
  const stage = await createStage({
    canvas: $('view'), fov: 42, exposure: 1.15,
    onQuality: (q) => { $('quality').textContent = `Picture: ${q.label}`; },
    onResize: (s) => frame(s),
  });
  const { scene, camera, renderer } = stage;
  scene.background = new THREE.Color('#05060f');
  night = buildNight();
  scene.add(night.group);
  night.setEnvironment(scene, renderer);
  night.setLamp(true);
  audio.setTune(TUNES.night);
  const { minu, jinu, dad, bob, yellowy, rhino, brush, paste, cup, blob, stream } = night;
  const handOf = (kid, i) => kid.userData.elbows[i].children.find((c) => c.isGroup);

  // -- the bath: water, a mountain of bubbles, a bubble beard and a towel ------------------------------
  const TUB = new THREE.Vector3(BATH.x - 1.7 + 0.42, 0, -0.2);       // the middle of the tub
  const bathWater = new THREE.Group();
  bathWater.position.copy(TUB);
  const water = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.02, 1.55),
    new THREE.MeshPhysicalMaterial({ color: '#a9dcef', roughness: 0.05, transparent: true, opacity: 0.85, clearcoat: 1 }));
  water.position.y = 0.565;
  bathWater.add(water);
  const foam = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#cfe6ff', emissiveIntensity: 0.15 });
  const bubbleGeo = new THREE.SphereGeometry(1, 14, 10);
  let bseed = 7;
  const brnd = () => ((bseed = (bseed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 64; i++) {
    const b = new THREE.Mesh(bubbleGeo, foam);
    const r = 0.035 + brnd() * 0.05;
    b.scale.setScalar(r);
    b.position.set((brnd() - 0.5) * 0.55, 0.57, (brnd() - 0.5) * 1.45);
    b.userData.dy = brnd() * 0.05;
    b.castShadow = false;
    bathWater.add(b);
  }
  bathWater.visible = false;
  scene.add(bathWater);
  const beard = new THREE.Group();          // bubbles on Jinu's chin and head
  for (const [x, y, z, r] of [[0, -0.12, 0.13, 0.06], [0.05, -0.15, 0.11, 0.05], [-0.05, -0.15, 0.11, 0.05], [0, 0.17, 0, 0.09], [0.08, 0.2, -0.02, 0.07], [-0.07, 0.21, 0.02, 0.07], [0, 0.28, -0.01, 0.06]]) {
    const b = new THREE.Mesh(bubbleGeo, foam);
    b.scale.setScalar(r); b.position.set(x, y, z); b.castShadow = false;
    beard.add(b);
  }
  beard.visible = false;
  jinu.userData.head.add(beard);
  const towel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.56, 20, 1, true),
    new THREE.MeshStandardMaterial({ color: '#f2c94c', roughness: 0.95, side: THREE.DoubleSide }));
  towel.position.y = 0.78;
  towel.visible = false;
  jinu.add(towel);
  function bathReset() {
    bathWater.visible = false; beard.visible = false; towel.visible = false;
    for (const d of night.ducks) d.position.y = 0.56;
  }
  function jinuInTub() {
    jinu.position.set(TUB.x, 0.5 - 0.71 * jinu.scale.y, TUB.z - 0.45);
    jinu.rotation.set(0, 0, 0);
  }

  // -- where everyone starts -------------------------------------------------------------------
  const STOOL = night.stool.getWorldPosition(new THREE.Vector3());
  function bathroomPlaces() {
    bathReset();
    jinu.position.set(STOOL.x, 0.22, STOOL.z);
    jinu.rotation.set(0, 0.95, 0);
    minu.position.set(STOOL.x + 0.78, 0, STOOL.z + 0.3);
    minu.rotation.set(0, -1.25, 0);
    dad.visible = false;
    for (const toy of [bob, yellowy, rhino]) toy.visible = false;
  }
  function bedroomPlaces() {
    lieDown(jinu, night.bunkAt('high', 0.32), { sleepy: 0.3 });
    lieDown(minu, night.bunkAt('low', 0.45), { sleepy: 0 });
    minu.userData.head.rotation.set(-0.5, 0.35, 0);
    dad.visible = true;
    dad.position.copy(night.bunkAt('low', 0.05, 0.5));
    dad.position.y = 0.6 - 0.71 * dad.scale.y;          // his seat on the edge of the mattress
    dad.rotation.set(0, -0.7, 0);
    sitPose(dad, { arms: 0.5, knees: 2.1 });
    for (const toy of [bob, yellowy, rhino]) toy.visible = true;
    const at = night.bunkAt('low');
    bob.position.set(at.x + 0.75, at.y + 0.08, at.z - 0.25); bob.rotation.y = 0.4; bob.scale.setScalar(1.2);
    yellowy.position.set(at.x + 0.35, at.y + 0.16, at.z - 0.38); yellowy.rotation.set(-0.3, 0.2, 0); yellowy.scale.setScalar(1.1);
    rhino.position.set(at.x + 0.98, at.y + 0.08, at.z + 0.18); rhino.rotation.y = -0.9; rhino.scale.setScalar(1.2);
    brush.visible = false;
  }

  // -- the story -------------------------------------------------------------------------------
  let lv, room, brushAt, cupAt, act, actT;
  function reset() {
    lv = new Level17(loadMemory());
    room = 'bath';
    brushAt = 'counter'; cupAt = 'counter';
    act = 'idle'; actT = 0;
    blob.visible = false; stream.visible = false; brush.visible = true;
    resetProp(brush); resetProp(cup);
    night.setLamp(true);
    bathroomPlaces();
    $('scenebadge').textContent = 'BATHROOM · 9:15 PM';
    shownText = 0; renderedLines = 0;
    $('log').innerHTML = '';
    selVerb = null;
    renderMenu();
  }
  // props start on the counter; remember where, to put them back
  const home = new Map();
  for (const p of [brush, cup]) home.set(p, { parent: p.parent, pos: p.position.clone(), rot: p.rotation.clone() });
  function resetProp(p) {
    const h = home.get(p);
    h.parent.attach(p);
    p.position.copy(h.pos);
    p.rotation.copy(h.rot);
  }
  function holdIn(prop, kid, i, pos, rot) {
    const hand = handOf(kid, i);
    hand.add(prop);
    prop.position.set(...pos);
    prop.rotation.set(...rot);
  }

  function onEvent(e) {
    if (e.type === 'step') {
      audio.play('pack');
      actT = 0;
      if (e.step === 0) { holdIn(brush, minu, 0, [0, -0.06, 0.05], [0, 0, -1.4]); act = 'take'; }
      if (e.step === 1) { blob.visible = true; act = 'squeeze'; }
      if (e.step === 2) { holdIn(brush, jinu, 0, [0, -0.07, 0.04], [0, 0, -1.4]); act = 'brush'; }
      if (e.step === 3) { act = 'count'; }
      if (e.step === 4) { resetProp(brush); blob.visible = false; act = 'fill'; holdIn(cup, minu, 0, [0, -0.1, 0.05], [0, 0, 0]); }
      if (e.step === 5) { holdIn(cup, jinu, 0, [0, -0.1, 0.05], [0, 0, 0]); stream.visible = false; act = 'rinse'; audio.play('splash'); }
      if (e.step === BATH_STEP) { resetProp(cup); bathWater.visible = true; act = 'tubfill'; audio.play('splash'); }
      if (e.step === BATH_STEP + 1) { jinuInTub(); act = 'inbath'; audio.play('splash'); }
      if (e.step === BATH_STEP + 2) { beard.visible = true; act = 'soap'; }
      if (e.step === BATH_STEP + 3) { act = 'splash'; audio.play('splash'); }
      if (e.step === BATH_STEP + 4) {
        beard.visible = false; towel.visible = true; bathWater.visible = false; act = 'towel';
        jinu.position.set(TUB.x + 0.75, 0, TUB.z + 0.35); jinu.rotation.set(0, 0.9, 0);
      }
    }
    if (e.type === 'wrong') audio.play('wrong');
    if (e.type === 'fun') audio.play(e.first ? 'star' : 'boing');
    if (e.type === 'look') { audio.play('blip'); lookAt = e.what; lookT = 3; }
    if (e.type === 'bedroom') {
      audio.play('deliver');
      setTimeout(() => {
        fadeTo(() => { room = 'bed'; resetProp(cup); bedroomPlaces(); $('scenebadge').textContent = 'BEDROOM · 9:30 PM'; });
      }, 1400);
    }
    if (e.type === 'answer') audio.play('select');
    if (e.type === 'done') {
      setTimeout(() => { audio.play('click'); night.setLamp(false); audio.fadeMusic(3); }, 1600);
      setTimeout(() => { mode = 'done'; $('donefun').textContent = lv.fun.size ? `✨ Fun things found: ${lv.fun.size} of ${Object.keys(FUN).length}` : '✨ Psst: next time, try PLAY with the ducks, the mirror or the towel.'; show('done'); }, 4200);
    }
    renderMenu();
  }
  let lookAt = null, lookT = 0;
  function fadeTo(change) {
    const veil = document.createElement('div');
    veil.className = 'veil';
    document.body.appendChild(veil);
    veil.style.transition = 'opacity 0.6s';
    requestAnimationFrame(() => { veil.style.opacity = '1'; });
    setTimeout(() => { change(); camFresh = true; veil.style.opacity = '0'; setTimeout(() => veil.remove(), 700); }, 700);
  }

  // -- the words: a log typed out a letter at a time, and the menus ----------------------------------
  let shownText = 0, renderedLines = 0, typeAcc = 0;
  const logEl = $('log');
  function typeOut(dt) {
    // finish lines already on screen, then type the next one
    if (renderedLines > lv.log.length) { logEl.innerHTML = ''; renderedLines = 0; shownText = 0; }
    if (renderedLines >= lv.log.length) return;
    const line = lv.log[renderedLines];
    let p = logEl.lastElementChild;
    if (!p || p.dataset.i !== String(renderedLines)) {
      p = document.createElement('p');
      p.dataset.i = String(renderedLines);
      p.className = line.kind;
      logEl.appendChild(p);
      shownText = 0;
    }
    const speed = line.kind === 'me' ? 400 : 70;
    typeAcc += dt * speed;
    const before = shownText;
    while (typeAcc >= 1 && shownText < line.text.length) { shownText++; typeAcc--; }
    if (Math.floor(shownText / 3) !== Math.floor(before / 3) && line.kind !== 'me') audio.play('type');
    p.textContent = line.text.slice(0, shownText) || ' ';
    p.classList.toggle('cursor', shownText < line.text.length);
    if (shownText >= line.text.length) { renderedLines++; typeAcc = 0; p.classList.remove('cursor'); }
    logEl.scrollTop = logEl.scrollHeight;
  }
  const typing = () => renderedLines < lv.log.length;

  let selVerb = null;
  function chip(label, on, click, extra = '') {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `chip${on ? ' on' : ''}`;
    b.innerHTML = extra + label;
    b.addEventListener('click', (e) => { e.preventDefault(); audio.unlock(); click(); });
    return b;
  }
  function renderMenu() {
    const words = $('words'), answers = $('answers');
    words.hidden = lv.part !== 1;
    answers.hidden = lv.part !== 2 || lv.done;
    $('typeform').hidden = lv.done;
    if (lv.part === 1) {
      const vr = $('verbs'), wr = $('whats');
      vr.querySelectorAll('.chip').forEach((c) => c.remove());
      wr.querySelectorAll('.chip').forEach((c) => c.remove());
      for (const v of VERBS) vr.appendChild(chip(v, selVerb === v, () => { selVerb = selVerb === v ? null : v; audio.play('blip'); renderMenu(); }));
      for (const w of WHATS) {
        wr.appendChild(chip(w, false, () => {
          if (!selVerb) { audio.play('back'); flashRow('verbs'); return; }
          const v = selVerb;
          selVerb = null;
          lv.act(v, w);
          drain();
        }));
      }
    } else if (!lv.done) {
      answers.innerHTML = '';
      lv.answers().forEach(([text, icon], i) => answers.appendChild(chip(text, false, () => { lv.answer(i); drain(); }, `<span class="n">${i + 1}</span>${icon} `)));
    }
  }
  function flashRow(id) {
    const r = $(id);
    r.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 260 });
  }
  function drain() { for (const e of lv.takeEvents()) onEvent(e); renderMenu(); }
  $('typeform').addEventListener('submit', (e) => {
    e.preventDefault();
    const v = $('typein').value;
    $('typein').value = '';
    audio.unlock();
    if (v.trim()) { lv.typed(v); drain(); }
  });
  window.addEventListener('keydown', (e) => {
    if (mode === 'title' && e.key === 'Enter') { begin(); e.preventDefault(); return; }
    if (mode !== 'play') {
      if (mode === 'paused' && e.key === 'Escape') $('resume').click();
      return;
    }
    if (e.key === 'Escape') { $('pause').click(); return; }
    const empty = !$('typein').value;
    if (lv.part === 2 && empty && /^[1-4]$/.test(e.key) && Number(e.key) <= lv.answers().length) {
      e.preventDefault();
      lv.answer(Number(e.key) - 1);
      drain();
      return;
    }
    if (document.activeElement !== $('typein') && e.key.length === 1 && /[a-z0-9 ]/i.test(e.key)) $('typein').focus();
  });

  // -- screens ---------------------------------------------------------------------------------
  let mode = 'title';
  const screens = ['title', 'paused', 'done'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = id === 'title';
  }
  const goFull = fullScreen($('full'));
  mountLevelPicker({ into: document.querySelector('#paused .card'), current: 17, before: document.getElementById('gfx') });
  mountSwitch({ level: 17, into: document.querySelector('#hud .term-top'), before: $('full') });
  mountMute({ into: document.querySelector('#hud .term-top'), before: $('full'), audio });
  $('gfx').textContent = `Graphics: ${stage.gpuName}`;
  function begin() {
    goFull();
    audio.unlock();
    audio.music(true);
    mode = 'play';
    show(null);
    fadeTo(() => {});
    if (!coarse) $('typein').focus();
  }
  $('play').onclick = begin;
  $('pause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('paused'); audio.music(false); } };
  $('resume').onclick = () => { mode = 'play'; show(null); audio.music(true); };
  $('restart').onclick = () => { reset(); mode = 'play'; show(null); audio.music(true); camFresh = true; };
  $('again').onclick = () => { reset(); mode = 'play'; show(null); audio.setTune(TUNES.night); audio.music(true); camFresh = true; };
  $('sound').onclick = () => audio.setMuted(!audio.isMuted());
  $('quality').onclick = () => stage.nextQuality();

  // -- how things move ----------------------------------------------------------------------------
  function animate(dt, t) {
    actT += dt;
    if (room === 'bath') {
      animateKid(minu, dt, false, false, t);
      animateKid(jinu, dt, false, false, t);
      const mu = minu.userData, ju = jinu.userData;
      // Minu holds things up a little to show them
      if (brushAt === 'minu' || ['take', 'squeeze', 'fill'].includes(act)) {
        mu.arms[0].rotation.x = -0.9; mu.elbows[0].rotation.x = -1.2; mu.arms[0].rotation.z = 0.25;
      }
      if (act === 'squeeze') {
        mu.arms[1].rotation.x = -0.9; mu.elbows[1].rotation.x = -1.1; mu.arms[1].rotation.z = -0.25;
      }
      if (act === 'brush' || act === 'count') {
        // scrub scrub scrub
        ju.arms[0].rotation.x = -1.25 + Math.sin(t * 16) * 0.1;
        ju.arms[0].rotation.z = 0.55;
        ju.elbows[0].rotation.x = -1.7 + Math.sin(t * 16) * 0.12;
        ju.head.rotation.set(0, 0, 0);
      }
      if (act === 'fill') {
        // hold the cup under the tap
        mu.arms[0].rotation.x = -1.2; mu.elbows[0].rotation.x = -0.4; mu.arms[0].rotation.z = 0.15;
        stream.visible = actT < 1.6;
      }
      if (act === 'rinse') {
        const k = Math.min(1, actT * 2);
        ju.arms[0].rotation.x = -1.4 * k; ju.elbows[0].rotation.x = -1.5 * k; ju.arms[0].rotation.z = 0.5 * k;
        ju.head.rotation.x = actT > 1.2 && actT < 2 ? 0.4 : -0.15;
      }
      // in the tub: sitting in the bubbles, splashing
      if (['inbath', 'soap', 'splash'].includes(act)) {
        sitPose(jinu, { arms: act === 'splash' ? 1.2 + Math.sin(t * 14) * 0.5 : 0.6, knees: 0.3 });
        jinu.position.y = 0.5 - 0.71 * jinu.scale.y + (act === 'splash' ? Math.abs(Math.sin(t * 7)) * 0.02 : 0);
        ju.head.rotation.set(-0.15, Math.sin(t * 0.9) * 0.3, 0);
      }
      if (act === 'towel') { ju.arms[0].rotation.x = -0.2; ju.arms[1].rotation.x = -0.2; ju.arms[0].rotation.z = 0.05; ju.arms[1].rotation.z = -0.05; }
      if (bathWater.visible) {
        const k = act === 'tubfill' ? Math.min(1, actT / 1.5) : 1;
        water.position.y = 0.48 + 0.085 * k;
        bathWater.children.forEach((b, i) => { if (i) b.position.y = 0.5 + 0.07 * k + b.userData.dy + Math.sin(t * 1.5 + i) * 0.006; });
        for (const [i, d] of night.ducks.entries()) d.position.y = 0.5 + 0.07 * k + Math.sin(t * 1.3 + i * 2) * 0.01;
      }
      // a yawn from Jinu now and then
      if (act === 'idle') ju.head.rotation.x = Math.sin(t * 0.7) * 0.1;
      for (const [i, d] of night.ducks.entries()) d.rotation.z = Math.sin(t * 1.3 + i) * 0.05;
    } else {
      // Appa talks with his hands a little; Jinu drifts off up top
      const du = dad.userData;
      du.arms[1].rotation.x = -0.6 + Math.sin(t * 1.7) * 0.15;
      du.elbows[1].rotation.x = -0.9 + Math.sin(t * 2.3) * 0.2;
      du.head.rotation.set(0.15, -0.5 + Math.sin(t * 0.5) * 0.06, 0);
      for (const lid of jinu.userData.lids) lid.rotation.x = -0.5 + Math.min(1, 0.4 + t * 0.01) * 1.6;
      yellowy.rotation.z = Math.sin(t * 0.8) * 0.05;
    }
  }

  // -- the camera ----------------------------------------------------------------------------------
  const camAt = new THREE.Vector3(), camLook = new THREE.Vector3(), want = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let camFresh = true;
  function frame(s) {
    // keep the picture clear of the words: above them on a tall phone, left of them on a wide one
    const short = s.H < 500 && s.W > s.H;
    const cam = s.camera;
    if (s.W < s.H) cam.setViewOffset(s.W, s.H, 0, s.H * 0.22, s.W, s.H);
    else if (short) cam.setViewOffset(s.W, s.H, s.W * 0.18, 0, s.W, s.H);
    else cam.setViewOffset(s.W, s.H, 0, s.H * 0.16, s.W, s.H);
  }
  function placeCamera(dt, t) {
    const portrait = camera.aspect < 1;
    const fov = portrait ? 64 : 46;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    const k = 1;
    if (mode === 'title') {
      want.set(BED.x + 1.3 + Math.sin(t * 0.1) * 0.4, 1.5, 2.6);
      wantLook.set(BED.x - 0.5, 1.0, -1.2);
    } else if (room === 'bath') {
      want.set(BATH.x + 1.05, 1.6, 1.45);
      wantLook.set(BATH.x - 0.15, 1.0, -0.9);
      if (portrait) { want.set(BATH.x + 0.45, 1.85, 1.6); wantLook.set(STOOL.x + 0.4, 1.0, STOOL.z); }
      if (['take', 'squeeze'].includes(act) && actT < 3) { want.set(BATH.x + 0.85, 1.45, 0.75); wantLook.set(BATH.x + 0.1, 1.05, -1.0); }
      if (['brush', 'count', 'rinse'].includes(act) && actT < 4) { want.set(BATH.x + 1.1, 1.45, 1.35); wantLook.set(STOOL.x + 0.3, 1.15, STOOL.z); if (portrait) want.set(BATH.x + 0.5, 1.6, 1.5); }
      if (act === 'fill' && actT < 2.5) { want.set(BATH.x + 0.9, 1.4, 0.6); wantLook.set(BATH.x + 0.15, 0.95, -1.4); }
      if (['tubfill', 'inbath', 'soap', 'splash'].includes(act)) {
        want.set(BATH.x - 0.2, 1.55, 1.25); wantLook.set(TUB.x, 0.75, TUB.z - 0.3);
        if (portrait) want.set(BATH.x - 0.6, 1.8, 1.6);
      }
      if (act === 'towel' && actT < 4) { want.set(BATH.x + 0.3, 1.45, 1.5); wantLook.set(TUB.x + 0.75, 0.9, TUB.z + 0.35); }
      if (lookT > 0) {
        lookT -= dt;
        if (lookAt === 'BATHTUB') { want.set(BATH.x + 0.2, 1.5, 1.1); wantLook.set(BATH.x - 1.3, 0.55, -0.2); }
      }
    } else {
      want.set(BED.x + 0.95, 1.5, 1.6);
      wantLook.set(BED.x - 0.55, 1.0, -1.15);
      if (lv.done) { want.set(BED.x + 0.3, 1.2, 1.3); wantLook.set(BED.x - 0.85, 0.75, -1.25); }
    }
    if (camFresh) { camAt.copy(want); camLook.copy(wantLook); camFresh = false; }
    camAt.lerp(want, Math.min(1, dt * 1.8));
    camLook.lerp(wantLook, Math.min(1, dt * 2.2));
    camera.position.copy(camAt);
    camera.position.x += Math.sin(t * 0.3) * 0.03;
    camera.position.y += Math.sin(t * 0.23) * 0.02;
    camera.lookAt(camLook);
    stage.post?.setFocus?.(camera.position.distanceTo(camLook));
  }

  reset();
  stage.run((dt, t) => {
    if (mode === 'play' || mode === 'done') typeOut(dt);
    animate(dt, t);
    placeCamera(dt, t);
    $('term').classList.toggle('busy', typing());
  }, { busy: () => mode === 'play' });
  stage.resize();
  if (params.has('shots')) {
    window.__odyssey = {
      stage, begin, lv: () => lv,
      run(cmds) { for (const c of cmds) { lv.typed(c); drain(); } },
    };
  }
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
