// Odyssey in smooth 3D. © 2026 TM Hong. All rights reserved. Free to play for personal use.
//
// three.js draws with WebGPU where the phone or browser has it, and falls back
// to WebGL 2 everywhere else. Add ?webgl to the address to force WebGL 2.
import * as THREE from 'three/webgpu';
import { Level1View } from './level1/view.js';
import { layoutForDay } from './level1/layouts.js';
import { ITEMS, PACK, DEMAND_SHORT, DEMANDS, ROOMS, SPOTS, FLOOR_H, BUS_TIME, roomAt } from './level1/logic.js';
import * as audio from './audio.js';
import { addPoints } from './points.js';
import { createSky, createLights, createPipeline, pixelRatioFor, useWebGL, QUALITY, QUALITY_ORDER } from './render.js';
import { mountSwitch, mountMute } from './switch.js';
import { mountLevelPicker, levelHref } from './levelpick.js';
import { DAY } from './kit/chain.js';
import { upgradeTextures } from './textures.js';
import { mountMomChat } from './level1/momchat.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const canvas = $('view');

const EMOJI = { lunchbox: '🍱', homework: '📄', bob: '🐱', yellowy: '⭐', rhino: '🦏' };
const ASK = { glass: '🥛', hotwaffle: '🧇', shirt: '🎽', socks: '🧦', sneakers: '👟' };

async function start() {
  const renderer = new THREE.WebGPURenderer({ canvas, antialias: true, forceWebGL: useWebGL(params) });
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
  renderer.toneMappingExposure = 1.3;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  // A fairly wide lens close in, so near things loom and far things shrink: the rooms feel deep.
  const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 140);
  // A golden morning: the sky (which also lights the rooms a little), a low warm sun behind the house.
  const skyDome = createSky(scene, renderer);
  const lights = createLights(scene);

  // -- which morning it is: each win moves on to the next day, and the next house layout ---------
  // ?day=N picks a day, ?layout=A|mirrored|shuffled picks a layout.
  let day = 0;
  try { day = Number(localStorage.getItem('odyssey-day')) || 0; } catch { /* fine */ }
  if (params.has('day')) day = Number(params.get('day')) || 0;
  const pickLayout = () => layoutForDay(day, params.get('layout'));
  const DAY_NOTES = { A: 'The house is just as you left it.', mirrored: 'The house is flipped, like in a mirror!', shuffled: 'Rooms and things have moved around. Look carefully!' };
  function showDay(layout) {
    $('daynote').hidden = layout.day === 0 && layout.kind === 'A';
    $('daynote').textContent = `Morning ${layout.day + 1}. ${DAY_NOTES[layout.kind]}`;
  }
  // Let the title card paint (with its spinner) before the house is built.
  await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
  const view = new Level1View(scene, camera, pickLayout());
  if (params.has('shots')) window.__odyssey = { view };   // for screenshot tools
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
      try { post = createPipeline(renderer, scene, camera, quality.samples, quality.ao, quality.dof); } catch (err) { console.warn('No post effects:', err.message); }
    }
    lights.setShadowSize(quality.shadow);
    view.beams.setDust(quality.motes > 0);
    view.outdoors.setLeaves(quality.leaves);
    view.decor.setLamps(quality.lamps);
    pixelRatio = pixelRatioFor(quality);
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
    viewW = camera.aspect < 1 ? 6.8 : Math.min(11.2, 8 + camera.aspect * 1.6);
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
  // Camera views, picked with the number keys 1 to 5. "Follow" (the first) is a third-person
  // camera like in adventure games: it sits behind Minu, swings round gently as Minu walks, and
  // can be turned, tilted and zoomed by hand.
  const CAMERAS = ['follow', 'dollhouse', 'close', 'above', 'movie'];
  const CAMERA_NAMES = { follow: '1  Follow', dollhouse: '2  Dollhouse', close: '3  Close up', above: "4  Bird's-eye", movie: '5  Movie' };
  let camMode = 'follow';
  const camSmooth = { pos: new THREE.Vector3(), at: new THREE.Vector3(), yaw: 0, fresh: true };
  let boom = null;
  const input = { x: 0, z: 0 };         // the stick or keys this frame (x right, z down the screen)                      // how far back the follow camera is, after walls pull it in
  let camYaw = 0;                       // which way the camera faces, so the stick walks "away from the camera"
  let steerYaw = 0;                     // the camera direction the stick is read against (see steer)
  const minuAt = new THREE.Vector3(), minuDir = new THREE.Vector3();
  // Zoom: pinch, the mouse wheel, or + and -. 1 is the normal distance.
  const ZOOM_MIN = 0.45, ZOOM_MAX = 2.2;
  const zoom = { v: 1, goal: 1 };
  const setZoom = (z) => { zoom.goal = THREE.MathUtils.clamp(z, ZOOM_MIN, ZOOM_MAX); };
  const ease = (rate, dt) => 1 - Math.exp(-rate * dt);   // smooth, and the same at any frame rate
  const yawLimit = () => (camMode === 'dollhouse' ? YAW_MAX : Infinity);
  const behindMinu = () => { view.minu.getWorldDirection(minuDir); return Math.atan2(minuDir.x, minuDir.z) + Math.PI; };
  function setCamera(name) {
    if (!CAMERAS.includes(name)) return;
    camMode = name;
    camSmooth.fresh = true;
    // The follow camera keeps looking the way it was; the others start straight on.
    const yaw = name === 'follow' ? camYaw : 0;
    look.yaw = look.yawGoal = yaw;
    look.pitch = look.pitchGoal = 0;
    flashLabel(CAMERA_NAMES[name]);
  }
  function resetView() {
    look.yawGoal = camMode === 'follow' ? behindMinu() : 0;
    look.pitchGoal = 0;
    setZoom(1);
  }
  // Walls (and stairs) between the camera and Minu fade away, in every camera.
  const eye = new THREE.Vector3(), eye2 = new THREE.Vector3();
  // -- the film camera -----------------------------------------------------------------
  // Two touches that make the view feel filmed rather than bolted on. On Play, an opening crane
  // shot: the camera starts wide and low beside the house and sweeps round and in to where the
  // game's camera wants to be, with black film bars that slide away as it lands (any key or tap
  // skips it). And all the time, a very gentle drift, like a camera held by a steady hand.
  const intro = { t: 0, len: 3.6, from: null };
  const stillMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const drift = new THREE.Vector3(), rel = new THREE.Vector3();
  const smoother = (k) => k * k * k * (k * (k * 6 - 15) + 10);
  function startIntro() {
    if (stillMotion || topView !== null || params.has('wide') || params.has('shots')) return;
    intro.t = intro.len;
    intro.from = null;
    document.body.classList.add('bars');
  }
  function endIntro() {
    intro.t = 0;
    document.body.classList.remove('bars');
  }
  function filmCamera(dt, target) {
    if (intro.t > 0) {
      intro.t = Math.max(0, intro.t - dt);
      // Work round the target in spherical terms, so the camera arcs rather than cutting across.
      rel.subVectors(camera.position, target);
      const end = { r: rel.length(), yaw: Math.atan2(rel.x, rel.z), el: Math.asin(THREE.MathUtils.clamp(rel.y / rel.length(), -1, 1)) };
      intro.from ??= { r: end.r * 3.2 + 8, yaw: end.yaw - 1.25, el: 0.2 };
      const k = smoother(1 - intro.t / intro.len);
      let dy = end.yaw - intro.from.yaw;
      dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const r = THREE.MathUtils.lerp(intro.from.r, end.r, k);
      const yaw = intro.from.yaw + dy * k;
      const el = THREE.MathUtils.lerp(intro.from.el, end.el, k);
      camera.position.set(target.x + Math.sin(yaw) * Math.cos(el) * r, target.y + Math.sin(el) * r, target.z + Math.cos(yaw) * Math.cos(el) * r);
      if (intro.t < 0.9) document.body.classList.remove('bars');
      if (intro.t === 0) endIntro();
      return;
    }
    if (stillMotion || topView !== null || params.has('shots')) return;
    // A slow, small wander made of a few unrelated waves: never a repeating wobble.
    const s = performance.now() / 1000;
    const d = camera.position.distanceTo(target) * 0.0045;
    drift.set(
      Math.sin(s * 0.31) * 0.6 + Math.sin(s * 0.73 + 1.3) * 0.3,
      Math.sin(s * 0.27 + 2.1) * 0.5 + Math.sin(s * 0.61) * 0.25,
      Math.sin(s * 0.19 + 0.7) * 0.4,
    ).multiplyScalar(d);
    camera.position.add(drift);
  }

  const spot = new THREE.Vector3(), spot2 = new THREE.Vector3(), spot3 = new THREE.Vector3();
  // Inside the house's outside walls (main house plus the kitchen addition), `pad` in from them.
  const houseAt = (x, z, pad = 0) => z > -7.2 + pad && z < 7.2 - pad && x > pad && (x < 17.2 - pad || (x < 21 - pad && z > 0.8 + pad));
  function placeCamera(dt) {
    // Turning and tilting ease in, so the view never jumps.
    look.yaw += (look.yawGoal - look.yaw) * ease(18, dt);
    look.pitch += (look.pitchGoal - look.pitch) * ease(18, dt);
    zoom.v += (zoom.goal - zoom.v) * ease(10, dt);
    const { x, y, z } = view.cameraFocus(dt, viewW * zoom.v);
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    let target = new THREE.Vector3(x, y + (camera.aspect < 1 ? 1.1 : 1.3), z);
    view.minu.getWorldPosition(minuAt);
    view.showSideWalls(camera.position);   // the outside wall by the stairs, when the camera is inside the house
    if (camMode === 'dollhouse') {
      // Look down a little more on a tall phone screen, so the floor fills it.
      const elev = Math.atan(camera.aspect < 1 ? 0.72 : 0.42) + look.pitch;
      dir.set(Math.sin(look.yaw) * Math.cos(elev), Math.sin(elev), Math.cos(look.yaw) * Math.cos(elev));
      const hfov = 2 * Math.atan(Math.tan(vfov / 2) * camera.aspect);
      const dW = (viewW * zoom.v) / 2 / Math.tan(hfov / 2);
      const dH = ((camera.aspect < 1 ? 4.2 : 3.3) * zoom.v) / Math.tan(vfov / 2);
      camera.position.copy(target).addScaledVector(dir, Math.max(dW, dH));
      camYaw = look.yaw;
    } else if (camMode === 'follow') {
      // Swing round behind Minu while walking, unless a thumb or the arrows are turning the view.
      // Walking toward the camera doesn't spin it round: it only follows within about 110°.
      const lv = view.lv;
      // Only while heading mostly away from the camera: pushing sideways should walk Minu across
      // the screen, not send the camera (and so the controls) round in a circle.
      const ahead = input.z < -0.2 && Math.abs(input.x) < -input.z * 0.8;
      if (lv.minu.moving && !looking && !turnHeld && !lv.stairs && (ahead || lv.route)) {
        let d = behindMinu() - look.yawGoal;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        if (Math.abs(d) < 1.9) look.yawGoal += d * Math.min(1, dt * 1.1);
      }
      const want = minuAt.clone().add(new THREE.Vector3(0, 1.15 - view.lv.minu.y * 0.3, 0));
      if (camSmooth.fresh) { camSmooth.at.copy(want); camSmooth.fresh = false; }
      camSmooth.at.lerp(want, ease(9, dt));
      target = camSmooth.at;
      // A little lower and closer than before, so Minu is big on the screen and the rooms feel
      // like places to be in rather than a model to look down on.
      let pitch = THREE.MathUtils.clamp(0.38 + look.pitch, -0.05, 1.4);
      const d = (camera.aspect < 1 ? 5.4 : 4.4) * zoom.v;
      // Indoors the camera stays under the ceiling: it tilts down less rather than rising
      // through it (from above the ceiling you would see the room below the floor upstairs).
      const inHouse = view.root.worldToLocal(spot.copy(target));
      if (!lv.stairs && inHouse.x > -0.1 && inHouse.x < 21.1 && inHouse.z > -7.2 && inHouse.z < 7.2) {
        const room = Math.max(0.2, Math.floor((minuAt.y + 0.4) / FLOOR_H) * FLOOR_H + 3.1 - 0.35 - target.y);
        pitch = Math.min(pitch, Math.asin(Math.min(1, room / d)));
      }
      dir.set(Math.sin(look.yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(look.yaw) * Math.cos(pitch));
      // Never film through a wall: if one is between Minu and where the camera wants to be, the
      // camera slides in to this side of it (quickly), and back out again (gently) when clear.
      const hit = view.wallHit(target, dir, d);
      const want2 = hit === null ? d : Math.max(1.3, hit - 0.3);
      boom = boom === null ? want2 : want2 < boom ? want2 : boom + (want2 - boom) * ease(2.5, dt);
      camera.position.copy(target).addScaledVector(dir, boom);
      // An inside wall that close just fades, but never let the camera out through an outside
      // wall while Minu is indoors (that showed the yard from inside the kitchen).
      const c = view.root.worldToLocal(spot.copy(camera.position));
      const mIn = view.root.worldToLocal(spot2.copy(minuAt));
      if (houseAt(mIn.x, mIn.z) && !houseAt(c.x, c.z)) {
        // walk back from the camera toward Minu until it is inside, a little off the wall
        for (let k = 0.05; k <= 1; k += 0.05) {
          const q = spot3.copy(c).lerp(mIn, k);
          if (houseAt(q.x, q.z, 0.25)) { camera.position.copy(view.root.localToWorld(q.setY(c.y))); break; }
        }
      }
      camYaw = look.yaw;
    } else {
      let yaw = look.yaw, elev = 0.5, d = 7, lift = 1.1;
      if (camMode === 'close') { elev = 0.42; d = 3.6; lift = 1.15; }
      else if (camMode === 'above') { elev = 1.32; d = 15; lift = 0.5; }
      else if (camMode === 'movie') { yaw = look.yaw + Math.sin(performance.now() / 9000) * 0.9; elev = 0.42 + Math.sin(performance.now() / 7000) * 0.12; d = 9; }
      elev += look.pitch;
      d *= zoom.v;
      target = minuAt.clone().add(new THREE.Vector3(0, lift, 0));
      dir.set(Math.sin(yaw) * Math.cos(elev), Math.sin(elev), Math.cos(yaw) * Math.cos(elev));
      const want = target.clone().addScaledVector(dir, d);
      if (camSmooth.fresh) { camSmooth.pos.copy(want); camSmooth.at.copy(target); camSmooth.fresh = false; }
      camSmooth.pos.lerp(want, ease(6, dt));
      camSmooth.at.lerp(target, ease(9, dt));
      camera.position.copy(camSmooth.pos);
      target = camSmooth.at;
      camYaw = Math.atan2(camera.position.x - target.x, camera.position.z - target.z);
    }
    filmCamera(dt, target);
    // See-through walls: anything between the camera and Minu's head or middle fades out.
    if (topView === null) {
      eye.copy(minuAt); eye.y += 1.3;
      eye2.copy(minuAt); eye2.y += 0.6;
      view.fadeWalls(camera.position, [eye, eye2], dt);
    }
    camera.lookAt(target);
    post?.setFocus?.(camera.position.distanceTo(target));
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
    bus: $('bus'), room: $('room'), toast: $('toast'), bubble: $('bubble'),
    hint: $('hint'), hinttext: $('hinttext'), wants: $('wants'), bag: $('bag'),
    edge: $('edge'), use: $('use'), useword: $('useword'), tag: $('tag'), marbles: $('marbles'),
  };
  ui.bag.innerHTML = '🎒 ' + PACK.map((p) => `<span data-id="${p}" title="${ITEMS[p]}">${EMOJI[p]}</span>`).join('');
  const cache = {};
  const set = (el, key, val, prop = 'textContent') => {
    if (cache[key] !== val) { cache[key] = val; el[prop] = val; }
  };
  // The room's name shows for a moment each time Minu walks into a new room.
  let roomShown = '', roomTimer = 0;
  function showRoom(name) {
    if (name === roomShown) return;
    roomShown = name;
    ui.room.textContent = name;
    ui.room.classList.add('show');
    clearTimeout(roomTimer);
    roomTimer = setTimeout(() => ui.room.classList.remove('show'), 1600);
  }
  // A short word for the A button itself (the label over the thing says the rest).
  const shortWord = (w) => (w ? w.split(' ')[0].toUpperCase() : 'USE');

  function updateHud() {
    const lv = view.lv;
    const secs = Math.ceil(lv.clock);
    set(ui.bus, 'bus', `🚌 ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`);
    ui.bus.classList.toggle('warn', secs <= 30 && lv.state === 'play');
    if (mode === 'play' && !lv.stairs) showRoom(view.roomName);
    const wants = lv.active.map((i) => DEMANDS[i][0]);
    set(ui.wants, 'wants', wants.length ? wants.map((w) => `<span class="ask" title="${DEMAND_SHORT[w]}">${ASK[w]}</span>`).join('') : '<span class="ask">🚿</span>', 'innerHTML');
    for (const s of ui.bag.children) s.classList.toggle('in', lv.packed.includes(s.dataset.id));
    const mtext = `${lv.found}/${lv.marbles.length}`;
    if (cache.marbles !== mtext) { ui.marbles.classList.remove('pop'); void ui.marbles.offsetWidth; ui.marbles.classList.add('pop'); }
    set(ui.marbles, 'marbles', mtext);
    // all the marbles: the Golden Marble Kart is unlocked for the Level 4 race (kept on this device)
    if (lv.found === lv.marbles.length && !cache.golden) { cache.golden = true; addPoints(2000, 'All marbles!'); try { localStorage.setItem('odyssey-golden-kart', '1'); } catch { /* fine */ } }
    // Say what A will do, so it's clear what is close enough to use.
    const word = lv.busy() ? null : lv.actionWord();
    set(ui.useword, 'useword', shortWord(word));
    ui.use.classList.toggle('ready', !!word);
    const canThrow = !!lv.minu.holding && !lv.busy();
    if (cache.canThrow !== canThrow) { cache.canThrow = canThrow; $('throw').hidden = !canThrow; }

    // Mom telling Minu off (see momscold.js): her lines take over the toast, in red.
    const scold = view.scoldLine;
    ui.toast.hidden = !scold && !(lv.msgT > 0 && lv.msg);
    if (!ui.toast.hidden) set(ui.toast, 'toast', scold || lv.msg);
    ui.toast.classList.toggle('mom', !!scold);
    ui.hint.hidden = !(lv.hintT > 0 && lv.hint);
    if (!ui.hint.hidden) set(ui.hinttext, 'hint', `Bob: ${lv.hint}`);

    // Jinu's voice, from behind the bathroom door.
    const talking = lv.jinuT > 0 && lv.state !== 'win' && view.parts.storeys[1].visible;
    const p = talking ? view.screenOf(view.jinu.position.x, FLOOR_H + 1.75, view.jinu.position.z, W, H) : null;
    if (p && p.y > 0 && p.y < H) {
      ui.bubble.hidden = false;
      set(ui.bubble, 'bubble', `<b>Jinu:</b> ${lv.jinuSay}`, 'innerHTML');
      ui.bubble.classList.toggle('mad', lv.madT > 0);
      // Kept clear of the buttons in the bottom corner.
      ui.bubble.style.left = `${Math.max(Math.min(150, W / 2), Math.min(W - Math.min(150, W / 2) - (camera.aspect > 1 ? 120 : 0), p.x))}px`;
      ui.bubble.style.top = `${Math.min(H * 0.55, Math.max(110, p.y))}px`;
    } else {
      ui.bubble.hidden = true;
    }

    // When the next thing to do is in another room, point the way.
    const tg = view.guideTarget;
    const gy = tg ? tg.floor * FLOOR_H + 1 : 0;
    const gp = tg && !tg.pack ? view.screenOf(tg.x, gy, tg.z, W, H) : null;
    if (tg && !tg.pack && !gp?.on && lv.state === 'play') {
      // Off screen, or behind the camera: a pill on that side of the screen points the way.
      const right = gp ? gp.x > W / 2 : view.sideOf(tg.x, gy, tg.z) > 0;
      ui.edge.hidden = false;
      ui.edge.className = right ? 'right' : 'left';
      ui.edge.style.top = `${gp ? Math.max(H * 0.22, Math.min(H * 0.62, gp.y)) : H * 0.4}px`;
      const name = tg.stairs ? `Stairs ${tg.stairs === 'up' ? '⬆' : '⬇'}` : ROOMS[roomAt(tg.x, tg.z, tg.floor)].name;
      set(ui.edge, 'edge', right ? `${name} ▶` : `◀ ${name}`);
    } else {
      ui.edge.hidden = true;
    }

    // Over the thing Minu is next to, a little label says what A will do to it.
    const near = word ? lv.nearest() : null;
    const at = near && (near.kind === 'spot' ? SPOTS[near.name] : lv.item(near.uid));
    const tp = at && lv.state === 'play' ? view.screenOf(at.x, at.floor * FLOOR_H + 1.25, at.z, W, H) : null;
    if (tp?.on) {
      ui.tag.hidden = false;
      set(ui.tag, 'tag', `<b>A</b> ${word}`, 'innerHTML');
      ui.tag.style.left = `${Math.max(70, Math.min(W - 70, tp.x))}px`;
      ui.tag.style.top = `${Math.max(90, tp.y)}px`;
    } else {
      ui.tag.hidden = true;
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
    if (!coarse) setTimeout(showKeys, 1200);
    goFull();
    audio.unlock();
    audio.music(true);
    mode = 'play';
    show(null);
    startIntro();
  }
  $('play').onclick = begin;
  // Play is ready as soon as the house has been drawn once (drawing it gets the shaders ready).
  // The surfaces were baked small to be quick, and sharpen a little at a time once play starts.
  const ready = () => { $('play').disabled = false; $('play').textContent = 'Play'; };
  Promise.race([
    (renderer.compileAsync ? renderer.compileAsync(scene, camera) : Promise.resolve()).catch(() => {}),
    new Promise((r) => setTimeout(r, 1500)),
  ]).then(() => requestAnimationFrame(() => requestAnimationFrame(ready)));
  // Any key, tap or click lands the opening shot straight away.
  for (const ev of ['keydown', 'pointerdown']) addEventListener(ev, () => { if (intro.t > 0 && intro.t < intro.len - 0.3) endIntro(); }, true);
  $('pause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('paused'); audio.music(false); } };
  $('resume').onclick = () => { mode = 'play'; show(null); audio.music(true); };
  $('restart').onclick = () => { view.reset(); mode = 'play'; show(null); audio.music(true); };
  $('sound').onclick = () => audio.setMuted(!audio.isMuted());
  $('quality').onclick = () => {
    const i = QUALITY_ORDER.indexOf(qName);
    applyQuality(QUALITY_ORDER[(i + 1) % QUALITY_ORDER.length], true);
  };
  $('retry').onclick = () => { view.lv.retry(); mode = 'play'; show(null); audio.music(true); };
  $('again').onclick = () => { view.setLayout(pickLayout()); showDay(view.layout); mode = 'play'; show(null); audio.music(true); };
  $('bagclose').onclick = () => { mode = 'paused'; show('paused'); };
  $('showbag').onclick = () => { if (mode === 'paused') openBag(); };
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

  // A and JUMP answer the moment a thumb touches them (no waiting for the finger to lift).
  const press = (id, fn) => $(id).addEventListener('pointerdown', (e) => {
    e.preventDefault(); e.stopPropagation();
    if (mode !== 'play') return;
    audio.unlock();
    fn();
  });
  press('use', () => view.lv.actNearest());
  press('jump', () => view.lv.jump());
  press('throw', () => view.lv.throwIt());

  // -- switch to the 8-bit version (button in the top bar, or Tab) -------------------------
  mountLevelPicker({ into: document.querySelector('#paused .card'), current: 1, before: document.getElementById('gfx') });
  // The title card's level links: every level of the day (not just the first-built ones).
  const tl = document.getElementById('titlelevels');
  if (tl) tl.innerHTML = 'Go to level: ' + DAY.map((l) => l.n === 1 ? '<b>1</b>' : `<a href="${levelHref(l, location.search)}" title="Level ${l.n}: ${l.name}">${l.n}</a>`).join(' · ') + ' · <a href="../">Choose another version</a>';
  mountSwitch({ level: 1, into: document.querySelector('#hud .top'), before: $('pause') });
  mountMute({ into: document.querySelector('#hud .top'), before: $('pause'), audio });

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
    // A mouse turns the view wherever it drags (WASD walks); only fingers use the stick.
    if (e.pointerType === 'mouse') { startLook(e, zone); return; }
    if (mode !== 'play' || stick) return;
    audio.unlock();
    zone.setPointerCapture?.(e.pointerId);
    stick = { id: e.pointerId, bx: e.clientX, by: e.clientY, x0: e.clientX, y0: e.clientY, t0: performance.now(), far: 0 };
    stickEl.hidden = false;
    $('stickhint').hidden = true;
    moveStick(e);
  });
  zone.addEventListener('pointermove', (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    stick.far = Math.max(stick.far, Math.hypot(e.clientX - stick.x0, e.clientY - stick.y0));
    moveStick(e);
  });
  const endStick = (e) => {
    if (!stick || e.pointerId !== stick.id) return;
    // A quick tap (no drag) walks Minu to the place, or the thing, under the finger.
    const tap = stick.far < 10 && performance.now() - stick.t0 < 350 && !pinch;
    stick = null;
    if (tap && e.type === 'pointerup') tapGo(e.clientX, e.clientY);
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
  lookZone.addEventListener('pointerdown', (e) => startLook(e, lookZone));
  function startLook(e, el) {
    if (mode !== 'play' || looking) return;
    el.setPointerCapture?.(e.pointerId);
    looking = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: look.yawGoal, pitch: look.pitchGoal, moved: false, t0: performance.now() };
    $('lookhint').hidden = true;
  }
  const moveLook = (e) => {
    if (!looking || e.pointerId !== looking.id || pinch) return;
    const dx = e.clientX - looking.x, dy = e.clientY - looking.y;
    if (Math.hypot(dx, dy) > 6) looking.moved = true;
    const k = 4.2 / Math.max(320, Math.min(W, H) * 1.6);
    const yawMax = yawLimit();
    look.yawGoal = THREE.MathUtils.clamp(looking.yaw - dx * k, -yawMax, yawMax);
    look.pitchGoal = THREE.MathUtils.clamp(looking.pitch + dy * k * 0.7, PITCH_MIN, PITCH_MAX);
  };
  lookZone.addEventListener('pointermove', moveLook);
  zone.addEventListener('pointermove', moveLook);
  const endLook = (e) => {
    if (!looking || e.pointerId !== looking.id) return;
    // A quick double tap puts the view back to straight on.
    if (!looking.moved) {
      const now = performance.now();
      if (now - lastLookTap < 350) resetView();
      else if (e.type === 'pointerup' && now - looking.t0 < 350) tapGo(e.clientX, e.clientY);
      lastLookTap = now;
    }
    looking = null;
  };
  lookZone.addEventListener('pointerup', endLook);
  lookZone.addEventListener('pointercancel', endLook);
  zone.addEventListener('pointerup', endLook);
  zone.addEventListener('pointercancel', endLook);

  // -- zoom: two fingers pinch anywhere, or the mouse wheel ------------------------------------
  const touches = new Map();          // every finger on the screen: id -> {x, y}
  let pinch = null;                   // { d, zoom } while two fingers are down
  const spread = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch') return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    // Two fingers both on the right half pinch to zoom. One thumb on the walking stick and the
    // other on the right is walking and looking at the same time, never a pinch.
    const right = [...touches.values()].every((t) => t.x > W * 0.5);
    if (touches.size === 2 && mode === 'play' && !stick && right) {
      pinch = { d: Math.max(20, spread()), zoom: zoom.goal };
      looking = null;
    }
  }, true);
  window.addEventListener('pointermove', (e) => {
    if (!touches.has(e.pointerId)) return;
    touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pinch && touches.size >= 2) setZoom(pinch.zoom * (pinch.d / Math.max(20, spread())));
  }, true);
  const lift = (e) => {
    touches.delete(e.pointerId);
    if (touches.size < 2) pinch = null;
  };
  window.addEventListener('pointerup', lift, true);
  window.addEventListener('pointercancel', lift, true);
  window.addEventListener('wheel', (e) => {
    if (mode !== 'play') return;
    e.preventDefault();
    setZoom(zoom.goal * Math.exp(e.deltaY * 0.0012));
  }, { passive: false });

  // -- tap to go: walk to the place (or the thing) under the finger or the mouse ------------
  const tapRay = new THREE.Raycaster(), tapNdc = new THREE.Vector2(), tapHit = new THREE.Vector3();
  function tapGo(cx, cy) {
    if (mode !== 'play') return;
    const r = canvas.getBoundingClientRect();
    tapNdc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    tapRay.setFromCamera(tapNdc, camera);
    const lv = view.lv, f = lv.minu.floor;
    // a thing first: walk up to it and use it
    const thing = view.pick(tapRay);
    if (thing) {
      const p = thing.kind === 'spot' ? SPOTS[thing.name] : lv.item(thing.uid);
      if (p && p.floor === f) { lv.goTo(p.x, p.z, p.floor, thing); view.showGoal(p.x, p.z, p.floor); return; }
    }
    // else the floor Minu is on
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -f * FLOOR_H);
    if (!tapRay.ray.intersectPlane(plane, tapHit)) return;
    const x = view.worldX(tapHit.x), z = tapHit.z;
    if (lv.goTo(x, z, f)) view.showGoal(x, z, f);
  }
  // Follow the star: walk to the next thing to do and use it (the yellow pill, or G).
  function goStar() {
    if (mode !== 'play') return;
    audio.unlock();
    view.lv.goToGuide();
  }
  ui.edge.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); goStar(); });

  // -- the key help strip and camera names (like the train game) -----------------------------------
  const keyhint = $('keyhint');
  let keyTimer = 0;
  function flashLabel(text, secs = 2.5, withKeys = false) {
    keyhint.querySelector('.label').textContent = text;
    keyhint.classList.toggle('keys', withKeys);
    keyhint.classList.add('show');
    clearTimeout(keyTimer);
    keyTimer = setTimeout(() => keyhint.classList.remove('show'), secs * 1000);
  }
  const KEYS_TEXT = keyhint.querySelector('.keys').textContent;
  function showKeys() {
    keyhint.querySelector('.keys').textContent = mode === 'piano'
      ? 'Play: A S D F G H J K L ; \' (white keys) · W E T Y U O P (black keys) · Esc stand up'
      : KEYS_TEXT;
    flashLabel('', 7, true);
  }

  // -- the piano --------------------------------------------------------------------------------------
  // White keys on the middle letter row, black keys on the row above, like a real keyboard.
  const NOTES = [
    ['a', 60, 'w'], ['w', 61, 'b'], ['s', 62, 'w'], ['e', 63, 'b'], ['d', 64, 'w'], ['f', 65, 'w'], ['t', 66, 'b'],
    ['g', 67, 'w'], ['y', 68, 'b'], ['h', 69, 'w'], ['u', 70, 'b'], ['j', 71, 'w'], ['k', 72, 'w'], ['o', 73, 'b'],
    ['l', 74, 'w'], ['p', 75, 'b'], [';', 76, 'w'], ["'", 77, 'w'],
  ];
  const keyEls = new Map();
  {
    const box = $('pianokeys');
    let whites = 0;
    for (const [key, midi, kind] of NOTES) {
      const el = document.createElement('div');
      el.className = kind;
      el.textContent = key.toUpperCase();
      if (kind === 'b') el.style.left = `calc(${whites} * min(52px, 7.6vw) - min(16px, 2.4vw))`;
      else whites++;
      box.appendChild(el);
      keyEls.set(key, el);
      el.addEventListener('pointerdown', (e) => { e.preventDefault(); playNote(key); });
    }
  }
  let pianoNotes = 0;
  function playNote(key) {
    const n = NOTES.find((q) => q[0] === key);
    if (!n) return;
    audio.unlock();
    audio.piano(440 * Math.pow(2, (n[1] - 69) / 12));
    // every 8 notes Jinu hears it (and has something to say about it)
    if (++pianoNotes % 8 === 0) view.lv.mischief('piano');
    const el = keyEls.get(key);
    el.classList.add('on');
    setTimeout(() => el.classList.remove('on'), 160);
  }
  function enterPiano() {
    if (mode !== 'play') return;
    mode = 'piano';
    view.lv.setSteer(0, 0);
    // sit on the bench, facing the keys
    view.lv.place(SPOTS.piano.x - 0.6, SPOTS.piano.z, 0);
    view.lv.minu.face = Math.PI / 2;
    $('piano').hidden = false;
    $('pad').hidden = true;
    if (!coarse) flashLabel('Play with A S D F G H J K L (and W E T Y U O P)', 4);
    audio.music(false);
  }
  function leavePiano() {
    if (mode !== 'piano') return;
    mode = 'play';
    $('piano').hidden = true;
    $('pad').hidden = false;
    audio.music(true);
  }
  view.onPiano = enterPiano;
  // Talking with Mom: a box to type in. The morning holds still until Minu says bye.
  const momChat = mountMomChat({
    getLevel: () => view.lv, audio, coarse,
    onOpen: () => { if (mode === 'play') mode = 'mom'; },
    onClose: () => { if (mode === 'mom') mode = 'play'; },
  });
  view.onMomChat = (line) => momChat.show(line);
  $('pianoexit').onclick = leavePiano;

  const keys = new Set();
  window.addEventListener('keydown', (e) => {
    const k = e.key.toLowerCase();
    if (mode === 'piano') {
      if (k === 'escape' || k === 'enter') { leavePiano(); return; }
      if (k === '?') { showKeys(); return; }
      if (!e.repeat) playNote(k);
      e.preventDefault();
      return;
    }
    if (mode === 'mom') { if (k === 'escape') momChat.close(); return; }
    if (e.repeat && !k.startsWith('arrow')) return;
    keys.add(k);
    if (mode === 'title' && (k === 'enter' || k === ' ')) { if (!$('play').disabled) begin(); return; }
    if (mode === 'honk' && (k === 'enter' || k === ' ' || k === 'x')) { $('retry').click(); return; }
    if (mode === 'win' && (k === 'enter' || k === ' ')) { $('again').click(); return; }
    if (mode === 'bag' && ['b', 'z', 'j', 'escape', 'enter', ' ', 'x'].includes(k)) { $('bagclose').click(); $('resume').click(); return; }
    if (mode === 'paused' && ['enter', 'p', 'escape'].includes(k)) { $('resume').click(); return; }
    if (mode !== 'play') return;
    if (k.startsWith('arrow') || k === ' ') e.preventDefault();
    if (k === '?' || k === '/' || k === 'h') { showKeys(); return; }
    if (k >= '1' && k <= '5') { setCamera(CAMERAS[Number(k) - 1]); return; }
    // Space: use the thing in reach, or jump if there's nothing. E (or Z, K) always uses.
    if (k === ' ') { audio.unlock(); if (view.lv.actionWord() && view.lv.nearest()) view.lv.actNearest(); else view.lv.jump(); }
    if (['z', 'k', 'e'].includes(k)) { audio.unlock(); view.lv.actNearest(); }
    if (['j', 'c'].includes(k)) { audio.unlock(); view.lv.jump(); }
    if (k === 'b') { mode = 'paused'; openBag(); }
    if (['x', 'q'].includes(k)) view.lv.drop();
    if (k === 't') { audio.unlock(); view.lv.throwIt(); }
    if (['enter', 'p', 'escape'].includes(k)) $('pause').click();
    if (k === 'r') resetView();
    if (k === '+' || k === '=') setZoom(zoom.goal / 1.2);
    if (k === '-' || k === '_') setZoom(zoom.goal * 1.2);
    if (k === 'g') goStar();
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));
  window.addEventListener('blur', () => keys.clear());
  document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') $('pause').click(); });

  let turnHeld = 0;
  function steer(dt) {
    const k = (a, b) => keys.has(a) || keys.has(b);
    // Keyboard, like the two thumbs on a phone: WASD walks (the left side), the arrow keys turn
    // and tilt the view (the right side).
    const turn = (k('arrowleft', '[') ? 1 : 0) - (k('arrowright', ']') ? 1 : 0);
    // Each arrow moves the view the same way as sliding a thumb that way on the right side.
    const tilt = (k('arrowdown', 'arrowdown') ? 1 : 0) - (k('arrowup', 'arrowup') ? 1 : 0);
    const yawMax = yawLimit();
    // Holding an arrow turns quickly at once and a bit faster still the longer it's held.
    turnHeld = turn || tilt ? Math.min(turnHeld + dt, 0.6) : 0;
    const rate = 3.2 + turnHeld * 2.5;
    if (turn) look.yawGoal = THREE.MathUtils.clamp(look.yawGoal + turn * dt * rate, -yawMax, yawMax);
    if (tilt) look.pitchGoal = THREE.MathUtils.clamp(look.pitchGoal + tilt * dt * rate * 0.5, PITCH_MIN, PITCH_MAX);
    view.lv.running = !keys.has('shift');
    const x = (k('d', 'd') ? 1 : 0) - (k('a', 'a') ? 1 : 0);
    const z = (k('s', 's') ? 1 : 0) - (k('w', 'w') ? 1 : 0);
    const ix = x || z ? x : stickVec.x;
    const iz = x || z ? z : stickVec.z;
    input.x = ix; input.z = iz;
    // Walking by itself (tap to go, or following the star) until the stick or keys take over.
    if (!ix && !iz && view.lv.route) { steerYaw = camYaw; return; }
    // "Up" on the stick always walks away from the camera, however the view is turned. In the
    // cameras that swing round behind Minu, the direction is held while the stick is held, so
    // turning Minu doesn't turn the controls under your thumb.
    if (!ix && !iz) steerYaw = camYaw;
    else if (camMode !== 'close' && camMode !== 'movie') steerYaw = camYaw;
    else {
      let d = camYaw - steerYaw;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      steerYaw += d * Math.min(1, dt * 0.4);
    }
    const c = Math.cos(steerYaw), sn = Math.sin(steerYaw);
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
    if (mode === 'play' && intro.t === 0) upgradeTextures(4);   // after the opening shot
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    t += dt;
    if (mode === 'play' || mode === 'piano' || mode === 'mom') {
      if (mode === 'play') steer(dt);
      view.update(dt, t);
      if (mode === 'piano' && view.lv.state !== 'play') leavePiano();
      const st = view.lv.state;
      if (st === 'honk') { mode = 'honk'; audio.music(false); setTimeout(() => show('honk'), 600); }
      if (st === 'win') {
        mode = 'win';
        audio.music(false);
        const m = view.lv.memory();
        if (m.l1_time_left > 0) addPoints(m.l1_time_left * 5, 'Time left!');
        const used = BUS_TIME - m.l1_time_left;
        let best = Infinity;
        try { best = Number(localStorage.getItem('odyssey-l1-best')) || Infinity; } catch { /* fine */ }
        const clock = (n) => `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}`;
        const record = m.l1_attempts === 1 && used < best;
        if (record) { try { localStorage.setItem('odyssey-l1-best', String(used)); } catch { /* fine */ } }
        $('winstats').innerHTML = `Ready in <b>${clock(used)}</b>${record && best < Infinity ? ' — a new record!' : best < Infinity ? ` (best ${clock(best)})` : ''}` +
          (m.l1_attempts > 1 ? ` on try ${m.l1_attempts}.` : '.') +
          `<br>Marbles found: <b>${m.l1_marbles} of ${view.lv.marbles.length}</b>` + (m.l1_marbles === view.lv.marbles.length ? ' 🎉<br>🏆 <b>Golden Marble Kart</b> unlocked for the race!' : '. Find all of them for a prize!');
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
  window.__odyssey = { view, renderer, gpuName, begin, look, zoom, lights, scene, camera, quality: () => qName };
}

start().catch((err) => {
  console.error(err);
  $('title').hidden = true;
  $('fail').hidden = false;
  $('failmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it, or play the 8-bit version.`;
});
