// Odyssey in smooth 3D. © 2026 TM Hong. All rights reserved. Free to play for personal use.
//
// three.js draws with WebGPU where the phone or browser has it, and falls back
// to WebGL 2 everywhere else. Add ?webgl to the address to force WebGL 2.
import * as THREE from 'three/webgpu';
import { Level1View } from './level1/view.js';
import { layoutForDay } from './level1/layouts.js';
import { ITEMS, PACK, DEMAND_SHORT, DEMANDS, ROOMS, SPOTS, FLOOR_H, roomAt } from './level1/logic.js';
import * as audio from './audio.js';
import { createSky, createLights, createPipeline, QUALITY, QUALITY_ORDER } from './render.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const canvas = $('view');

const EMOJI = { lunchbox: '🍱', homework: '📄', bob: '🐱', yellowy: '⭐', rhino: '🦏' };

async function start() {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: params.has('webgl') });
  // If WebGPU stops working (some phones and older drivers), start again with WebGL 2.
  const fallBack = () => {
    if (params.has('webgl')) return;
    params.set('webgl', '1');
    location.replace(`${location.pathname}?${params}`);
  };
  renderer.onDeviceLost = fallBack;
  await renderer.init();
  if (renderer.backend.isWebGPUBackend) {
    renderer.backend.device?.addEventListener?.('uncapturederror', (e) => {
      console.warn('WebGPU error, switching to WebGL 2:', e.error?.message);
      fallBack();
    });
  }
  const gpuName = renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2';
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);
  // A golden morning: the sky (which also lights the rooms a little), a low warm sun behind the house.
  const skyDome = createSky(scene, renderer);
  const lights = createLights(scene);

  // -- which morning it is: each win moves on to the next day, and the next house layout ---------
  // ?day=N picks a day, ?layout=A|mirrored|shuffled picks a layout.
  let day = 0;
  try { day = Number(localStorage.getItem('odyssey-day')) || 0; } catch { /* fine */ }
  if (params.has('day')) day = Number(params.get('day')) || 0;
  const pickLayout = () => layoutForDay(day, params.get('layout'));
  const DAY_NOTES = { A: 'The house is just as you left it.', mirrored: 'The house is flipped, like in a mirror!', shuffled: 'Things have moved around. Look carefully!' };
  function showDay(layout) {
    $('daynote').hidden = layout.day === 0 && layout.kind === 'A';
    $('daynote').textContent = `Morning ${layout.day + 1}. ${DAY_NOTES[layout.kind]}`;
  }
  const view = new Level1View(scene, camera, pickLayout());
  showDay(view.layout);

  // -- picture quality: phones start on Medium, computers on High; slow frames step down --------
  const coarse = matchMedia('(pointer: coarse)').matches;
  let qName = params.get('q');
  if (!QUALITY[qName]) {
    try { qName = localStorage.getItem('odyssey-quality'); } catch { qName = null; }
  }
  if (!QUALITY[qName]) qName = params.has('low') ? 'low' : coarse ? 'medium' : 'high';
  let quality = QUALITY[qName];
  let post = null;                    // the bloom and grade, when the quality level has them
  let pixelRatio = 1;
  function applyQuality(name, remember = false) {
    qName = name;
    quality = QUALITY[name];
    if (remember) { try { localStorage.setItem('odyssey-quality', name); } catch { /* fine */ } }
    post?.dispose();
    post = null;
    if (quality.post) {
      try { post = createPipeline(renderer, scene, camera, quality.samples, quality.ao); } catch (err) { console.warn('No post effects:', err.message); }
    }
    lights.setShadowSize(quality.shadow);
    view.beams.setDust(quality.motes > 0);
    view.outdoors.setLeaves(quality.leaves);
    pixelRatio = Math.min(window.devicePixelRatio || 1, quality.ratio);
    renderer.setPixelRatio(pixelRatio);
    $('quality').textContent = `Picture: ${quality.label}`;
    resize();
  }

  // -- sizing and camera ------------------------------------------------------
  let W = 1, H = 1, viewW = 10;
  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    renderer.setSize(W, H, false);
    camera.aspect = W / H;
    // Show about one room across on a phone held upright, a bit more on wide screens.
    viewW = camera.aspect < 1 ? 7.4 : Math.min(12.8, 9 + camera.aspect * 2);
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);
  applyQuality(qName);

  // The view angle. Dragging on the right side of the screen turns it (yaw) and tilts it (pitch).
  const look = { yaw: 0, pitch: 0, yawGoal: 0, pitchGoal: 0 };
  const YAW_MAX = THREE.MathUtils.degToRad(38);
  const PITCH_MIN = THREE.MathUtils.degToRad(-14), PITCH_MAX = THREE.MathUtils.degToRad(28);
  const dir = new THREE.Vector3();
  const topView = params.has('top') ? Number(params.get('top')) || 0 : null;
  if (topView !== null) { view.forceUp = topView; camera.far = 400; scene.fog = null; }
  if (params.has('wide')) view.forceUp = 0;
  function placeCamera(dt) {
    look.yaw += (look.yawGoal - look.yaw) * Math.min(1, dt * 12);
    look.pitch += (look.pitchGoal - look.pitch) * Math.min(1, dt * 12);
    // Look down a little more on a tall phone screen, so the floor fills it.
    const elev = Math.atan(camera.aspect < 1 ? 0.8 : 0.5) + look.pitch;
    dir.set(Math.sin(look.yaw) * Math.cos(elev), Math.sin(elev), Math.cos(look.yaw) * Math.cos(elev));
    const { x, y, z } = view.cameraFocus(dt, viewW);
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
    const dW = viewW / 2 / Math.tan(hfov / 2);
    const dH = (camera.aspect < 1 ? 4.2 : 3.3) / Math.tan(vfov / 2);
    const d = Math.max(dW, dH);
    const target = new THREE.Vector3(x, y + (camera.aspect < 1 ? 1.1 : 1.3), z);
    camera.position.copy(target).addScaledVector(dir, d);
    camera.lookAt(target);
    // On a phone held upright the controls take the bottom of the screen, so lift the picture.
    if (camera.aspect < 1) camera.setViewOffset(W, H, 0, H * 0.16, W, H);
    else camera.clearViewOffset();
    lights.follow(x, y, z);
    // ?top=0 or ?top=1: look straight down on one floor, to check the layout against the plan.
    if (topView !== null) {
      camera.fov = 9;
      camera.clearViewOffset();
      camera.updateProjectionMatrix();
      camera.position.set(10.5, topView * FLOOR_H + 140, 0.001);
      camera.lookAt(10.5, topView * FLOOR_H, 0);
      lights.follow(10.5, topView * FLOOR_H, 0);
    }
    // ?wide: a picture of the whole house and the street around it.
    if (params.has('wide')) {
      camera.clearViewOffset();
      camera.position.set(-17, 17, 26);
      camera.lookAt(9, 0, -3);
      lights.follow(9, 0, 0);
    }
    skyDome.position.copy(camera.position);
  }

  // -- HUD ----------------------------------------------------------------------
  const ui = {
    bus: $('bus'), room: $('room'), jinu: $('jinu'), toast: $('toast'), bubble: $('bubble'),
    hint: $('hint'), hinttext: $('hinttext'), hands: $('hands'), wants: $('wants'), bag: $('bag'),
    drop: $('drop'), pack: $('pack'), edge: $('edge'), use: $('use'), doing: $('doing'),
  };
  ui.bag.innerHTML = PACK.map((p) => `<span data-id="${p}" title="${ITEMS[p]}">${EMOJI[p]}</span>`).join('');
  const cache = {};
  const set = (el, key, val, prop = 'textContent') => {
    if (cache[key] !== val) { cache[key] = val; el[prop] = val; }
  };

  function updateHud() {
    const lv = view.lv;
    const secs = Math.ceil(lv.clock);
    set(ui.bus, 'bus', `🚌 ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
    ui.bus.classList.toggle('warn', secs <= 30 && lv.state === 'play');
    set(ui.room, 'room', view.roomName);
    set(ui.jinu, 'jinu', `Jinu ${lv.delivered.length}/5`);
    set(ui.hands, 'hands', lv.minu.holding ? ITEMS[lv.minu.holding] : 'empty');
    const wants = lv.active.map((i) => DEMAND_SHORT[DEMANDS[i][0]]).join(', ');
    set(ui.wants, 'wants', `Jinu wants: ${wants || 'nothing right now'}`);
    for (const s of ui.bag.children) s.classList.toggle('in', lv.packed.includes(s.dataset.id));
    ui.drop.disabled = !lv.minu.holding;
    ui.pack.classList.toggle('pulse', PACK.includes(lv.minu.holding));
    // Say what A will do, so it's clear what is close enough to use.
    const word = lv.busy() ? null : lv.actionWord();
    ui.doing.hidden = !word;
    if (word) set(ui.doing, 'doing', word);
    ui.use.classList.toggle('ready', !!word && !!lv.nearest());

    ui.toast.hidden = !(lv.msgT > 0 && lv.msg);
    if (!ui.toast.hidden) set(ui.toast, 'toast', lv.msg);
    ui.hint.hidden = !(lv.hintT > 0 && lv.hint);
    if (!ui.hint.hidden) set(ui.hinttext, 'hint', `Bob: ${lv.hint}`);

    // Jinu's voice, from behind the bathroom door.
    const talking = lv.jinuT > 0 && lv.state !== 'win' && view.parts.storeys[1].visible;
    const p = talking ? view.screenOf(view.jinu.position.x, FLOOR_H + 1.75, view.jinu.position.z, W, H) : null;
    if (p && p.y > 0 && p.y < H) {
      ui.bubble.hidden = false;
      set(ui.bubble, 'bubble', `<b>Jinu:</b> ${lv.jinuSay}`, 'innerHTML');
      ui.bubble.style.left = `${Math.max(Math.min(150, W / 2), Math.min(W - Math.min(150, W / 2), p.x))}px`;
      ui.bubble.style.top = `${Math.max(110, p.y)}px`;
    } else {
      ui.bubble.hidden = true;
    }

    // When the next thing to do is in another room, point the way.
    const tg = view.guideTarget;
    const gp = tg && !tg.pack ? view.screenOf(tg.x, tg.floor * FLOOR_H + 1, tg.z, W, H) : null;
    if (gp && !gp.on && lv.state === 'play') {
      const right = gp.x > W / 2;
      ui.edge.hidden = false;
      ui.edge.className = right ? 'right' : 'left';
      const name = tg.stairs ? `Stairs ${tg.stairs === 'up' ? '⬆' : '⬇'}` : ROOMS[roomAt(tg.x, tg.z, tg.floor)].name;
      set(ui.edge, 'edge', right ? `${name} ▶` : `◀ ${name}`);
    } else {
      ui.edge.hidden = true;
    }
  }

  // -- screens ----------------------------------------------------------------------
  let mode = 'title';    // title, play, paused, bag, honk, win
  const screens = ['title', 'paused', 'bag-open', 'honk', 'win'];
  function show(id) {
    for (const s of screens) $(s).hidden = s !== id;
    $('hud').hidden = id === 'title';
  }
  show('title');
  $('gfx').textContent = `Graphics: ${gpuName}`;

  function begin() {
    goFull();
    audio.unlock();
    audio.music(true);
    mode = 'play';
    show(null);
  }
  $('play').onclick = begin;
  $('pause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('paused'); audio.music(false); } };
  $('resume').onclick = () => { mode = 'play'; show(null); audio.music(true); };
  $('restart').onclick = () => { view.reset(); mode = 'play'; show(null); audio.music(true); };
  $('sound').onclick = () => {
    audio.setMuted(!audio.isMuted());
    $('sound').textContent = `Sound: ${audio.isMuted() ? 'off' : 'on'}`;
  };
  $('quality').onclick = () => {
    const i = QUALITY_ORDER.indexOf(qName);
    applyQuality(QUALITY_ORDER[(i + 1) % QUALITY_ORDER.length], true);
  };
  $('retry').onclick = () => { view.lv.retry(); mode = 'play'; show(null); audio.music(true); };
  $('again').onclick = () => { view.setLayout(pickLayout()); showDay(view.layout); mode = 'play'; show(null); audio.music(true); };
  $('bagclose').onclick = () => { mode = 'play'; show(null); };
  $('drop').onclick = () => { if (mode === 'play') view.lv.drop(); };
  $('pack').onclick = () => {
    if (mode !== 'play') return;
    if (view.lv.pack() === 'open') openBag();
  };
  function openBag() {
    const lv = view.lv;
    $('baglist').innerHTML = PACK.map((p) => {
      const ok = lv.packed.includes(p);
      return `<li>${EMOJI[p]} ${ITEMS[p]}<span class="st ${ok ? 'yes' : 'no'}">${ok ? 'packed' : 'missing'}</span></li>`;
    }).join('');
    audio.play('blip');
    mode = 'bag';
    show('bag-open');
  }

  $('use').onclick = () => { if (mode === 'play') view.lv.actNearest(); };

  // -- full screen, like Legend of Octo: the first tap asks for it, ⛶ toggles it -------------
  const canFull = !!(document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen);
  if (!canFull) $('full').hidden = true;     // iPhone: use Share > Add to Home Screen instead
  function goFull() {
    if (!canFull || document.fullscreenElement || !matchMedia('(pointer: coarse)').matches) return;
    const el = document.documentElement;
    const req = el.requestFullscreen || el.webkitRequestFullscreen;
    Promise.resolve(req.call(el)).then(() => screen.orientation?.lock?.('landscape').catch(() => {})).catch(() => {});
  }
  $('full').onclick = () => {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else if (canFull) {
      const el = document.documentElement;
      (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    }
  };

  // -- the walking stick: a thumb anywhere on the left half, drag to walk ---------------------
  const STICK_R = 50;                 // how far the knob can travel, in CSS pixels
  const zone = $('stickzone'), stickEl = $('stick'), knob = $('knob');
  let stick = null;                   // { id, bx, by } where the thumb landed (it follows a long drag)
  const stickVec = { x: 0, z: 0 };
  zone.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || stick) return;
    audio.unlock();
    zone.setPointerCapture?.(e.pointerId);
    stick = { id: e.pointerId, bx: e.clientX, by: e.clientY };
    stickEl.hidden = false;
    $('stickhint').hidden = true;
    moveStick(e);
  });
  zone.addEventListener('pointermove', (e) => { if (stick && e.pointerId === stick.id) moveStick(e); });
  const endStick = (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    stick = null;
    stickEl.hidden = true;
    stickVec.x = stickVec.z = 0;
  };
  zone.addEventListener('pointerup', endStick);
  zone.addEventListener('pointercancel', endStick);
  function moveStick(e) {
    let vx = e.clientX - stick.bx, vy = e.clientY - stick.by;
    let d = Math.hypot(vx, vy);
    if (d > STICK_R) {                // dragged past the rim: the base follows the thumb
      stick.bx = e.clientX - (vx / d) * STICK_R;
      stick.by = e.clientY - (vy / d) * STICK_R;
      vx = (vx / d) * STICK_R; vy = (vy / d) * STICK_R; d = STICK_R;
    }
    stickEl.style.left = `${stick.bx}px`;
    stickEl.style.top = `${stick.by}px`;
    knob.style.transform = `translate(${vx}px, ${vy}px)`;
    if (d < 6) { stickVec.x = stickVec.z = 0; return; }
    const k = Math.min(1, Math.max(0.45, d / STICK_R));   // a light push still walks at a fair pace
    stickVec.x = (vx / d) * k;
    stickVec.z = (vy / d) * k;
  }

  // -- the view: a thumb anywhere on the right (away from the buttons), drag to turn -------------
  const lookZone = $('lookzone');
  let looking = null;                 // { id, x, y, yaw, pitch, t }
  let lastLookTap = 0;
  lookZone.addEventListener('pointerdown', (e) => {
    if (mode !== 'play' || looking) return;
    lookZone.setPointerCapture?.(e.pointerId);
    looking = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: look.yawGoal, pitch: look.pitchGoal, moved: false };
    $('lookhint').hidden = true;
  });
  lookZone.addEventListener('pointermove', (e) => {
    if (!looking || e.pointerId !== looking.id) return;
    const dx = e.clientX - looking.x, dy = e.clientY - looking.y;
    if (Math.hypot(dx, dy) > 6) looking.moved = true;
    const k = 2.2 / Math.max(320, Math.min(W, H) * 1.6);
    look.yawGoal = THREE.MathUtils.clamp(looking.yaw - dx * k, -YAW_MAX, YAW_MAX);
    look.pitchGoal = THREE.MathUtils.clamp(looking.pitch + dy * k * 0.7, PITCH_MIN, PITCH_MAX);
  });
  const endLook = (e) => {
    if (!looking || e.pointerId !== looking.id) return;
    // A quick double tap puts the view back to straight on.
    if (!looking.moved) {
      const now = performance.now();
      if (now - lastLookTap < 350) { look.yawGoal = 0; look.pitchGoal = 0; }
      lastLookTap = now;
    }
    looking = null;
  };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);

  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (e.repeat && !k.startsWith('arrow')) return;
    keys.add(k);
    if (mode === 'title' && (k === 'enter' || k === ' ')) { begin(); return; }
    if (mode === 'honk' && (k === 'enter' || k === ' ' || k === 'x')) { $('retry').click(); return; }
    if (mode === 'win' && (k === 'enter' || k === ' ')) { $('again').click(); return; }
    if (mode === 'bag' && ['b', 'z', 'j', 'escape', 'enter', ' ', 'x'].includes(k)) { $('bagclose').click(); return; }
    if (mode === 'paused' && ['enter', 'p', 'escape'].includes(k)) { $('resume').click(); return; }
    if (mode !== 'play') return;
    if ([' ', 'z', 'k'].includes(k)) { audio.unlock(); view.lv.actNearest(); e.preventDefault(); }
    if (['b', 'j'].includes(k)) $('pack').click();
    if (['x', 'q'].includes(k)) view.lv.drop();
    if (['enter', 'p', 'escape'].includes(k)) $('pause').click();
    if (k === 'r') { look.yawGoal = 0; look.pitchGoal = 0; }
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') $('pause').click(); });

  function steer(dt) {
    const k = (a, b) => keys.has(a) || keys.has(b);
    // Keyboard: E and F (or [ and ]) turn the view.
    const turn = (k('e', '[') ? 1 : 0) - (k('f', ']') ? 1 : 0);
    if (turn) look.yawGoal = THREE.MathUtils.clamp(look.yawGoal + turn * dt * 1.2, -YAW_MAX, YAW_MAX);
    const x = (k('arrowright', 'd') ? 1 : 0) - (k('arrowleft', 'a') ? 1 : 0);
    const z = (k('arrowdown', 's') ? 1 : 0) - (k('arrowup', 'w') ? 1 : 0);
    const ix = x || z ? x : stickVec.x;
    const iz = x || z ? z : stickVec.z;
    // "Up" on the stick always walks away from the camera, however the view is turned.
    const c = Math.cos(look.yaw), sn = Math.sin(look.yaw);
    const sx = ix * c + iz * sn;
    const sz = -ix * sn + iz * c;
    // The rules don't know the house may be drawn flipped, so flip the stick's left and right too.
    const rx = view.layout.flip ? -sx : sx;
    if (rx !== view.lv.steer.x || sz !== view.lv.steer.z) view.lv.setSteer(rx, sz);
  }

  // -- the loop ------------------------------------------------------------------------
  let last = performance.now();
  let t = 0;
  let slow = 0, frames = 0, checkT = 0, gpuErrors = 0;
  renderer.setAnimationLoop((now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if (mode === 'play') {
      steer(dt);
      view.update(dt, t);
      const st = view.lv.state;
      if (st === 'honk') { mode = 'honk'; audio.music(false); setTimeout(() => show('honk'), 600); }
      if (st === 'win') {
        mode = 'win';
        audio.music(false);
        const m = view.lv.memory();
        $('winstats').textContent = `You made the bus with ${Math.floor(m.l1_time_left / 60)}:${String(m.l1_time_left % 60).padStart(2, '0')} to spare` +
          (m.l1_attempts > 1 ? ` (try ${m.l1_attempts}).` : '!');
        try { sessionStorage.setItem('odyssey-memory', JSON.stringify(m)); } catch { /* fine */ }
        day += 1;
        try { localStorage.setItem('odyssey-day', String(day)); } catch { /* fine */ }
      }
    } else if (mode === 'win') {
      view.update(dt, t);
      if (view.winT > 3.2 && $('win').hidden) show('win');
    } else if (mode === 'title') {
      view.update(0, t);
    }
    placeCamera(dt);
    updateHud();
    try {
      view.ambient(t);
      if (post) post.render(); else renderer.render(scene, camera);
    } catch (err) {
      console.error(err);
      if (renderer.backend.isWebGPUBackend && ++gpuErrors > 2) fallBack();
    }

    // If the phone struggles, draw fewer pixels.
    frames++; checkT += dt;
    if (dt > 0.024) slow++;
    if (checkT > 3) {
      if (slow / frames > 0.4 && mode === 'play') {
        if (pixelRatio > 1) {
          pixelRatio = Math.max(1, pixelRatio - 0.25);
          renderer.setPixelRatio(pixelRatio);
          resize();
        } else if (qName !== 'low' && !params.has('q')) {
          applyQuality(QUALITY_ORDER[QUALITY_ORDER.indexOf(qName) + 1]);
        }
      }
      slow = frames = checkT = 0;
    }
  });
  window.__odyssey = { view, renderer, gpuName, begin, look, lights, scene, quality: () => qName };
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
