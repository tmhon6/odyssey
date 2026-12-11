// Level 12 in smooth 3D: the boxing bout in the park, seen from just behind whichever brother is
// in the ring. Minu and Jinu are a tag team; the one resting cheers from the ropes.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createStage, fullScreen, saveMemory, screenOf, params, $, coarse } from '../stage.js';
import { createSky, createLights } from '../render.js';
import { makeKid, animateKid, makeBob, makeYellowy, makeRhino } from '../characters.js';
import { makeSy, syVisor, gloveUp, boxPose, makeDog, animateDog, makeVisorProp, makeTreat } from '../cast.js';
import { buildPark, RING } from './park.js';
import { newBout, step, mad, FIGHTERS, ROUNDS, CORNER, cornerPick } from './bout.js';
import * as audio from '../audio.js';
import { mountSwitch, mountMute } from '../switch.js';
import { mountLevelPicker } from '../levelpick.js';
import { TUNES } from '../sfx.js';

const MINU_Z = 0.42, SY_Z = -0.42;

async function start() {
  const stage = await createStage({
    canvas: $('view'), fov: 46,
    onQuality: (q) => { lights?.setShadowSize(q.shadow); park?.setLeaves(q.leaves); $('quality').textContent = `Picture: ${q.label}`; },
  });
  const { scene, camera, renderer } = stage;
  const sky = createSky(scene, renderer);
  var lights = createLights(scene);
  lights.follow(0, 0, 0);
  var park = buildPark();
  scene.add(park.group);
  stage.applyQuality(stage.qName);
  audio.setTune(TUNES.bout);

  // -- the people ------------------------------------------------------------------------------
  const minu = gloveUp(makeKid({ shirt: '#3f6aa0', pants: '#3a4150', hair: '#1f1712', shoes: '#b8362f' }), '#2f62c8');
  minu.position.set(0, 0.12, MINU_Z);
  minu.rotation.y = Math.PI;
  scene.add(minu);
  const sy = makeSy();
  sy.position.set(0, 0.12, SY_Z);
  scene.add(sy);
  // Jinu boxes too: the brothers tag in and out, and the one resting cheers by the ropes
  const jinu = gloveUp(makeKid({ shirt: '#5f8a56', pants: '#4f4a62', hair: '#2a1d16', shoes: '#d9b44a', style: 'jinu', scale: 0.86 }), '#3f9a4a');
  const BENCH = new THREE.Vector3(-RING - 0.4, 0, -1.5);      // outside the ropes, where we can see him
  const BENCH_FACE = Math.atan2(-BENCH.x, -BENCH.z + MINU_Z);
  jinu.position.copy(BENCH);
  jinu.rotation.y = BENCH_FACE;
  scene.add(jinu);
  const KIDS = { minu, jinu };
  const inRing = () => KIDS[st.f[st.act].kind] ?? minu;
  // the stuffies wait on the corner stool, and Rhino charges in when called
  const bob = makeBob(), yellowy = makeYellowy(), rhinoSeat = makeRhino();
  const STOOL = new THREE.Vector3(RING + 0.75, 0.51, RING - 0.1);
  bob.position.set(STOOL.x - 0.22, STOOL.y, STOOL.z + 0.05); bob.rotation.y = -2.2;
  yellowy.position.set(STOOL.x + 0.05, STOOL.y, STOOL.z - 0.08); yellowy.rotation.y = -2.4;
  rhinoSeat.position.set(STOOL.x + 0.2, STOOL.y, STOOL.z + 0.15); rhinoSeat.rotation.y = -2.0;
  for (const toy of [bob, yellowy, rhinoSeat]) { toy.scale.setScalar(1.4); scene.add(toy); }
  const rhino = makeRhino();
  rhino.scale.setScalar(3.2);
  rhino.visible = false;
  scene.add(rhino);
  // Cerberus
  const dog = makeDog();
  dog.visible = false;
  scene.add(dog);
  const treat = makeTreat();
  treat.visible = false;
  scene.add(treat);
  // dizzy stars round Sy's head when he's wobbly
  const dizzy = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const s = makeYellowy();
    s.scale.setScalar(0.25);
    s.traverse((m) => { m.castShadow = false; });
    dizzy.add(s);
  }
  dizzy.visible = false;
  scene.add(dizzy);
  const visorOnGround = makeVisorProp();
  visorOnGround.visible = false;
  visorOnGround.position.set(0.9, 0.16, -0.2);
  visorOnGround.rotation.set(-1.3, 0.4, 0);
  scene.add(visorOnGround);

  // -- the bout --------------------------------------------------------------------------------
  let st = newBout();
  let mode = 'title';            // title, play, paused, corner, win, lose
  let shake = 0;
  const headAt = new THREE.Vector3();

  function anchor(name) {
    if (name === 'sy' || name === 'syL' || name === 'syR') {
      sy.userData.head.getWorldPosition(headAt);
      const x = name === 'syL' ? -0.35 : name === 'syR' ? 0.35 : 0;
      return [headAt.x + x, headAt.y - (name === 'sy' ? -0.1 : 0.45), headAt.z];
    }
    if (name === 'dog') return [dog.position.x, 1.0, dog.position.z];
    inRing().userData.head.getWorldPosition(headAt);
    return [headAt.x, headAt.y + 0.3, headAt.z];
  }

  // -- input -----------------------------------------------------------------------------------
  const held = new Set();
  let pressed = new Set();
  const press = (name) => {
    audio.unlock();
    if (mode === 'corner' && (name === 'a' || name === 'start')) { $('ready').click(); return; }
    if (mode !== 'play') return;
    if (name === 'star') { held.add('up'); pressed.add('a'); pressed.add('starkey'); return; }
    if (name === 'treat') { held.add('down'); pressed.add('b'); pressed.add('treatkey'); return; }
    pressed.add(name);
  };
  for (const b of document.querySelectorAll('.bx')) {
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      press(b.dataset.in);
      b.classList.add('lit');
      setTimeout(() => b.classList.remove('lit'), 120);
    });
  }
  const KEYMAP = {
    arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right', arrowdown: 'down', s: 'down',
    j: 'a', z: 'a', k: 'b', x: 'b', l: 'star', w: 'star', arrowup: 'star', t: 'treat', r: 'tag', c: 'tag', g: 'bob', o: 'bob', f: 'swap', e: 'swap', q: 'swap',
  };
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.repeat) return;
    if (mode === 'title' && (k === 'enter' || k === ' ')) { begin(); return; }
    if (mode === 'paused' && ['enter', 'p', 'escape'].includes(k)) { $('resume').click(); return; }
    if (mode === 'corner' && ['enter', ' ', 'j', 'z'].includes(k)) { $('ready').click(); return; }
    if (mode === 'lose' && ['enter', ' '].includes(k)) { $('retry').click(); return; }
    if (mode === 'win' && k === 'enter') { location.href = $('next').href; return; }
    if (mode !== 'play') return;
    if (k === '?' || k === '/' || k === 'h') { flashKeys(); return; }
    if (['enter', 'p', 'escape'].includes(k)) { $('pause').click(); return; }
    if (KEYMAP[k]) { e.preventDefault(); press(KEYMAP[k]); }
  });
  function takeInput() {
    const inp = { 0: { held: new Set(held), pressed } };
    pressed = new Set();
    held.delete('up'); held.delete('down');
    return inp;
  }

  // -- screens ---------------------------------------------------------------------------------
  const screens = ['title', 'paused', 'corner', 'win', 'lose'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = id === 'title';
  }
  const goFull = fullScreen($('full'));
  mountLevelPicker({ into: document.querySelector('#paused .card'), current: 12, before: document.getElementById('gfx') });
  mountSwitch({ level: 12, into: document.querySelector('#hud .top'), before: $('full') });
  mountMute({ into: document.querySelector('#hud .top'), before: $('full'), audio });
  $('gfx').textContent = `Graphics: ${stage.gpuName}`;
  function begin() {
    goFull();
    audio.unlock();
    audio.music(true);
    mode = 'play';
    show(null);
    if (!coarse) setTimeout(flashKeys, 1500);
  }
  $('play').onclick = begin;
  $('pause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('paused'); audio.music(false); } };
  $('resume').onclick = () => { mode = 'play'; show(null); audio.music(true); };
  $('restart').onclick = () => { restart(); };
  $('again').onclick = () => { restart(); };
  $('retry').onclick = () => { restart(); };
  $('ready').onclick = () => {
    if (mode !== 'corner') return;
    st.phase = 'intro'; st.pt = 0;
    mode = 'play'; show(null); audio.music(true);
  };
  $('sound').onclick = () => audio.setMuted(!audio.isMuted());
  $('quality').onclick = () => stage.nextQuality();
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') $('pause').click(); });
  function restart() {
    st = newBout();
    sy.userData.visor.group.visible = true;
    visorOnGround.visible = false;
    mode = 'play';
    show(null);
    audio.music(true);
  }
  const keyhint = $('keyhint');
  let keyTimer = 0;
  function flashKeys() {
    keyhint.classList.add('show', 'keys');
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => keyhint.classList.remove('show'), 7000);
  }

  // -- HUD -------------------------------------------------------------------------------------
  const popEls = new Map();
  let lastPhase = '';
  function hud() {
    const f = st.f[st.act];
    $('myname').textContent = FIGHTERS[f.kind][0].toUpperCase();
    $('hp').style.width = `${f.hp}%`;
    $('hp').parentElement.classList.toggle('low', f.hp <= 30);
    $('en').style.width = `${f.en}%`;
    $('en').parentElement.classList.toggle('low', f.en < 25);
    $('systam').style.width = `${st.sy.stam}%`;
    $('systam').parentElement.classList.toggle('mad', mad(st));
    const secs = Math.ceil(st.clock);
    $('clock').textContent = `Round ${st.round} · ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    $('stars').textContent = '★'.repeat(st.stars) + '☆'.repeat(3 - st.stars);
    $('downs').textContent = st.downs ? `Down ${st.downs} of 3` : '';
    $('starbtn').disabled = st.stars === 0;
    $('starbtn').classList.toggle('ready', st.stars > 0);
    $('treatbtn').hidden = st.dog.state !== 'bark';
    const fighting = mode === 'play' && !['win', 'lose', 'corner'].includes(st.phase);
    $('dodgepad').hidden = !fighting;
    $('punchpad').hidden = !fighting;
    $('rhinobtn').disabled = st.rhino === 0 || st.rx >= 0;
    $('bobbtn').disabled = st.bob === 0 || st.phase !== 'fight';
    $('bobleft').textContent = st.bob ? `BOB ×${st.bob}` : 'BOB';
    const other = st.f[(st.act + 1) % st.f.length];
    $('tagbtn').hidden = st.f.length < 2;
    $('tagbtn').disabled = st.tagcool > 0 || ['hit', 'down'].includes(f.state);
    $('tagwho').textContent = FIGHTERS[other.kind][0].toUpperCase();
    const sayOn = st.mt > 0 && st.msg && ['fight', 'sydown', 'fdown'].includes(st.phase);
    $('say').hidden = !sayOn;
    if (sayOn) $('say').textContent = st.msg;
    // the big words in the middle
    let big = '';
    if (st.phase === 'intro') big = st.pt > 1.2 ? `ROUND ${st.round}\n<small>FIGHT!</small>` : `ROUND ${st.round}`;
    else if (st.phase === 'sydown') big = st.sy.count ? String(st.sy.count) : '';
    else if (st.phase === 'fdown') big = `${Math.floor(st.pt) + 1}...`;
    $('bigtext').hidden = !big;
    if (big) $('bigtext').innerHTML = big;
    // the POW!s, floating where they happened
    const live = new Set();
    for (const p of st.pops) {
      live.add(p.id);
      let el = popEls.get(p.id);
      if (!el) {
        el = document.createElement('div');
        el.className = `pop ${p.color}`;
        el.textContent = p.text;
        $('pops').appendChild(el);
        popEls.set(p.id, el);
      }
      const [x, y, z] = anchor(p.at);
      const s = screenOf(camera, stage.W, stage.H, x, y, z);
      el.style.left = `${s.x}px`;
      el.style.top = `${s.y - p.rise * 40}px`;
    }
    for (const [id, el] of popEls) if (!live.has(id)) { el.remove(); popEls.delete(id); }
  }

  // -- how everyone moves ------------------------------------------------------------------------
  function poseKids(dt, t) {
    for (const [i, f] of st.f.entries()) {
      const kid = KIDS[f.kind];
      if (!kid) continue;
      if (i === st.act) poseBoxer(kid, f, dt, t);
      else poseBench(kid, dt, t);
    }
  }
  // the brother who is resting: back by the ropes, jumping and cheering
  function poseBench(kid, dt, t) {
    const k = Math.min(1, dt * 7);
    kid.position.x += (BENCH.x - kid.position.x) * k;
    kid.position.z += (BENCH.z - kid.position.z) * k;
    const near = Math.hypot(kid.position.x - BENCH.x, kid.position.z - BENCH.z) < 0.3;
    kid.position.y = near && st.phase !== 'lose' ? Math.abs(Math.sin(t * 5)) * 0.12 : 0;
    kid.rotation.x += (0 - kid.rotation.x) * k;
    kid.rotation.y += (BENCH_FACE - kid.rotation.y) * k;
    animateKid(kid, dt, !near, st.phase === 'lose' ? false : 'cheer', t);
  }
  function poseBoxer(minu, f, dt, t) {
    const s = f.state;
    const p = { l: 0, r: 0, crouch: 0.12, lean: 0, twist: 0, up: 0 };
    let x = 0, rotX = 0, y = 0.12;
    if (s === 'punchL') { p.l = 1; p.twist = -0.18; }
    if (s === 'punchR') { p.r = 1; p.twist = 0.18; }
    if (s === 'star') { p.l = 1; p.r = 1; p.up = 0.4; y += 0.15; }
    if (s === 'dodgeL') { p.lean = 1; x = -0.55; }
    if (s === 'dodgeR') { p.lean = -1; x = 0.55; }
    if (s === 'duck') p.crouch = 1;
    if (s === 'hit') { x = Math.sin(t * 40) * 0.06; p.lean = Math.sin(t * 30) * 0.3; }
    if (s === 'down') { rotX = -1.35; y = 0.2; }
    if (st.phase === 'win') { p.l = 0.6; p.r = 0; p.crouch = 0; }
    const bounce = s === 'idle' && st.phase === 'fight' ? Math.abs(Math.sin(t * 5)) * 0.03 : 0;
    boxPose(minu, p, dt, 22);
    // a brother who has just tagged in climbs through the ropes to the middle
    const entering = Math.abs(minu.position.z - MINU_Z) > 0.15;
    minu.position.x += (x - minu.position.x) * Math.min(1, dt * (entering ? 6 : 16));
    minu.position.z += (MINU_Z - minu.position.z) * Math.min(1, dt * 6);
    minu.position.y = entering ? (Math.abs(minu.position.x) < RING ? 0.12 : 0) : y + bounce;
    minu.rotation.x += (rotX - minu.rotation.x) * Math.min(1, dt * 6);
    minu.rotation.y += (Math.PI - minu.rotation.y) * Math.min(1, dt * 8);
  }
  function poseSy(dt, t) {
    const s = st.sy;
    const p = { l: 0, r: 0, crouch: 0.08, lean: 0, twist: 0, up: 0 };
    let y = 0.12, rotX = 0, z = SY_Z, x = 0;
    const tell = s.mode === 'tell';
    if (tell && s.atk === 'haymaker') { p.r = -1; p.up = 0.5; p.twist = -0.5; p.lean = 0.2; z -= 0.12; }
    if (tell && s.atk === 'belly') { y += Math.abs(Math.sin(t * 18)) * 0.08; p.l = -0.4; p.r = -0.4; }
    if (tell && s.atk === 'fake') { p.twist = Math.sin(t * 12) * 0.15; }
    if (s.mode === 'recover' && s.atk === 'haymaker') { p.r = 1; p.twist = 0.7; p.crouch = 0.3; }
    if (s.mode === 'recover' && s.atk === 'belly') { rotX = 0.25; z += 0.25; p.l = -0.3; p.r = -0.3; }
    if (s.mode === 'open') { p.l = -0.2; p.r = -0.2; p.lean = Math.sin(t * 3) * 0.4; p.crouch = 0.2; }
    if (s.flash > 0) { z -= 0.08; p.lean = (Math.random() - 0.5) * 0.4; }
    if (s.mode === 'down') { rotX = -1.45; y = 0.22; z = SY_Z - 0.4; }
    const win = st.phase === 'win';
    if (win) { p.l = 0; p.r = 0.6; p.crouch = 0; rotX = 0; y = 0.12; z = SY_Z; }
    if (!tell && !win && s.mode !== 'down') y += Math.abs(Math.sin(t * 4)) * 0.025;
    boxPose(sy, p, dt, tell ? 10 : 20);
    sy.position.y = y;
    sy.position.z += (z - sy.position.z) * Math.min(1, dt * 10);
    sy.position.x += (x - sy.position.x) * Math.min(1, dt * 10);
    sy.rotation.x += (rotX - sy.rotation.x) * Math.min(1, dt * (s.mode === 'down' ? 4 : 10));
    syVisor(sy, s.mode, s.atk, t);
    // dizzy stars when he's wide open or down
    dizzy.visible = s.mode === 'open' || s.mode === 'down';
    if (dizzy.visible) {
      sy.userData.head.getWorldPosition(headAt);
      dizzy.position.copy(headAt).add(new THREE.Vector3(0, 0.32, 0));
      dizzy.children.forEach((c, i) => {
        const a = t * 4 + (i * Math.PI * 2) / 3;
        c.position.set(Math.cos(a) * 0.28, Math.sin(a * 2) * 0.03, Math.sin(a) * 0.28);
        c.rotation.y = a * 2;
      });
    }
  }
  function poseDog(dt, t) {
    const d = st.dog;
    const on = !['none', 'gone'].includes(d.state) || st.phase === 'win';
    dog.visible = on;
    if (!on) return;
    let state = d.state === 'run' || d.state === 'leave' ? 'run' : d.state === 'bark' ? 'bark' : 'sit';
    let x = 0.6 + d.x * 5, z = 0.1, face = -Math.PI / 2 - 0.4;
    if (d.state === 'leave') face = Math.PI / 2;
    if (st.phase === 'win') { x = 0.85; z = 0.9; face = -Math.PI * 0.85; state = 'lick'; }
    dog.position.set(x, 0.12, z);
    dog.rotation.y += (face - dog.rotation.y) * Math.min(1, dt * 6);
    animateDog(dog, state, dt, t);
    treat.visible = d.state === 'sit' && st.phase !== 'win';
    if (treat.visible) treat.position.set(x + 0.05, 0.15, z + 0.35);
  }
  function poseRhino(dt, t) {
    rhino.visible = st.rx >= 0;
    rhinoSeat.visible = !rhino.visible;
    if (!rhino.visible) return;
    rhino.position.set(-4.5 + st.rx * 9, 0.12 + Math.abs(Math.sin(t * 16)) * 0.08, -0.05);
    rhino.rotation.set(0, Math.PI / 2, Math.sin(t * 16) * 0.05);
  }

  // -- the camera: just behind Minu's shoulder, like the classic boxing games ------------------------
  const camAt = new THREE.Vector3(), camLook = new THREE.Vector3(), want = new THREE.Vector3(), wantLook = new THREE.Vector3();
  let camFresh = true;
  function placeCamera(dt, t) {
    const portrait = camera.aspect < 1;
    const phase = st.phase;
    if (mode === 'title') {
      const a = t * 0.08;
      want.set(Math.sin(a) * 6.5, 2.6, Math.cos(a) * 6.5);
      wantLook.set(0, 1.1, 0);
    } else if (phase === 'corner') {
      want.set(STOOL.x - 1.9, 1.5, STOOL.z - 1.4);
      wantLook.set(STOOL.x, 0.75, STOOL.z);
    } else if (phase === 'win') {
      want.set(portrait ? 1.6 : 2.0, 1.55, portrait ? 3.6 : 2.5);
      wantLook.set(0.35, 0.95, 0.1);
    } else {
      // high enough to see Sy's face over Minu's head, a little to Minu's left
      const back = portrait ? 4.2 : 2.9;
      const me = inRing();
      want.set(0.42 + THREE.MathUtils.clamp(me.position.x, -0.6, 0.6) * 0.35, portrait ? 2.75 : 2.45, MINU_Z + back);
      wantLook.set(0.1 + THREE.MathUtils.clamp(me.position.x, -0.6, 0.6) * 0.15, portrait ? 1.25 : 1.45, SY_Z);
      if (phase === 'sydown') wantLook.set(0, 0.7, SY_Z - 0.4);
    }
    if (params.has('cam')) { const c = params.get('cam').split(',').map(Number); want.set(c[0], c[1], c[2]); wantLook.set(c[3], c[4], c[5]); camFresh = true; }
    if (camFresh) { camAt.copy(want); camLook.copy(wantLook); camFresh = false; }
    camAt.lerp(want, Math.min(1, dt * (mode === 'title' ? 1 : 4)));
    camLook.lerp(wantLook, Math.min(1, dt * 5));
    camera.position.copy(camAt);
    if (shake > 0) {
      camera.position.x += (Math.random() - 0.5) * shake * 0.12;
      camera.position.y += (Math.random() - 0.5) * shake * 0.08;
      shake = Math.max(0, shake - dt * 3);
    }
    camera.lookAt(camLook);
    stage.post?.setFocus?.(camera.position.distanceTo(camLook));
    sky.position.copy(camera.position);
  }

  // -- the loop --------------------------------------------------------------------------------------
  stage.run((dt, t) => {
    if (mode === 'play') {
      if (!params.has('freeze')) step(st, takeInput(), dt);
      for (const name of st.fx) {
        audio.play(name);
        if (name === 'hit') shake = 1;
        if (name === 'starpunch') shake = 0.7;
      }
      st.fx = [];
      if (st.phase === 'corner' && lastPhase !== 'corner') {
        mode = 'corner';
        audio.music(false);
        $('cornerround').textContent = `Round ${st.round} of ${ROUNDS} is next`;
        $('tip').textContent = st.tip;
        // the corner bag: pick one thing to help in the next round
        $('baghead').textContent = 'Pick one thing from the corner bag:';
        $('bag').innerHTML = '';
        for (const [kind, c] of Object.entries(CORNER)) {
          const b = document.createElement('button');
          b.innerHTML = `${c.label}<small>${c.what}</small>`;
          b.onclick = () => {
            if (!cornerPick(st, kind)) return;
            b.classList.add('picked');
            for (const o of $('bag').children) o.disabled = true;
            $('baghead').textContent = `${c.label}: ${c.what}!`;
            audio.play('pick');
          };
          $('bag').append(b);
        }
        setTimeout(() => { if (mode === 'corner') show('corner'); }, 700);
      }
      if (st.phase === 'win' && lastPhase !== 'win') {
        audio.music(false);
        const m = saveMemory({ l12_result: st.result, l12_treat: st.treat, l12_stars: st.maxStars, l12_coop: st.f.map((f) => f.kind) });
        void m;
        $('winkicker').textContent = st.result === 'ko' ? 'Knockout!' : 'Time!';
        $('winline').textContent = st.result === 'ko' ? 'Sy: "OK, OK. Good fight. You two can go home."' : 'Sy: "I\'m too tired to go on. Good fight!"';
        $('winstats').textContent = (st.treat ? 'Cerberus got a treat, and licks your hand. ' : '') + `Most stars at once: ${st.maxStars}. Best combo: ${st.bestCombo} punches in a row.`;
        setTimeout(() => { sy.userData.visor.group.visible = false; visorOnGround.visible = true; }, 900);
        setTimeout(() => { mode = 'win'; show('win'); }, 3200);
      }
      if (st.phase === 'lose' && lastPhase !== 'lose') {
        audio.music(false);
        setTimeout(() => { mode = 'lose'; show('lose'); }, 1200);
      }
      lastPhase = st.phase;
    }
    if (mode !== 'paused') {
      poseKids(dt, t);
      poseSy(dt, t);
      poseDog(dt, t);
      poseRhino(dt, t);
      for (const [i, seat] of park.seats.entries()) seat.rotation.x = Math.sin(t * 1.1 + i * 2) * 0.12;
      yellowy.rotation.z = Math.sin(t * 2) * 0.06;
      park.animate(t);
    }
    placeCamera(dt, t);
    hud();
  }, { busy: () => mode === 'play' });

  stage.resize();
  if (params.has('shots')) window.__odyssey = { stage, st: () => st, set: (s) => { st = s; }, minu, jinu, sy, dog, rhino, begin, park };
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
