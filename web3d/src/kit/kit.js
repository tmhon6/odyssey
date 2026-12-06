// A small kit for the levels between the big ones: one call builds the page (title card, HUD, pause,
// the "well done" card that leads to the next level), the 3D stage with soft daylight, and the
// controls (left thumb stick, A and B buttons on the right, taps; WASD or arrows, Space and Shift on
// a computer). Each level then only brings its own scene and rules.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createStage, fullScreen, saveMemory, loadMemory, screenOf, params, coarse } from '../stage.js';
import { makeKid, animateKid as animateFullKid, makeBob, makeYellowy, makeRhino } from '../characters.js';
import { makeDad } from '../cast.js';
import * as audio from '../audio.js';
import { mountMute } from '../switch.js';
import '../sfx.js';
import { DAY, levelInfo, nextLevel } from './chain.js';
import { mountLevelPicker } from '../levelpick.js';
import './kit.css';

export { THREE, audio, screenOf };

const COPY = '© 2026 TM Hong. All rights reserved. Free to play for personal use.';
const el = (tag, attrs = {}, html = '') => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  e.innerHTML = html;
  return e;
};

/** The cast, dressed the same way as in the other levels. The main characters are the full, detailed
 * models (about 25k triangles each); everyone in the background (classmates, crowds, riders) is a light
 * figure (`kid`) so that a busy scene still runs smoothly on a phone or tablet. */
export const cast = {
  minu: () => makeKid({ shirt: '#3d7fd9', pants: '#2f3e66', shoes: '#e23b3b', style: 'minu' }),
  jinu: () => makeKid({ shirt: '#5f8a56', pants: '#4f4a62', hair: '#2a1d16', shoes: '#d9b44a', style: 'jinu', scale: 0.86 }),
  hero: (shirt, opts = {}) => makeKid({ shirt, pants: opts.pants || '#3a3f55', hair: opts.hair || '#2a1d16', skin: opts.skin || '#eabf9b', shoes: opts.shoes || '#e0e0e0', style: opts.style || 'minu', scale: opts.scale || 1 }),
  kid: (shirt, opts = {}) => lightKid({ shirt, pants: opts.pants || '#3a3f55', hair: opts.hair || '#2a1d16', skin: opts.skin || '#eabf9b', shoes: opts.shoes || '#e0e0e0', scale: opts.scale || 1, small: opts.style === 'jinu' }),
  dad: makeDad, bob: makeBob, yellowy: makeYellowy, rhino: makeRhino,
};

// A light figure for background kids: a few hundred triangles instead of tens of thousands.
const LG = {};
function lightKid({ shirt, pants, hair, skin, shoes, scale, small }) {
  LG.cap ??= new THREE.CapsuleGeometry(0.1, 0.42, 3, 8);
  LG.limb ??= new THREE.CapsuleGeometry(0.06, 0.34, 3, 6);
  LG.head ??= new THREE.SphereGeometry(0.17, 14, 10);
  LG.hair ??= new THREE.SphereGeometry(0.18, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55);
  LG.eye ??= new THREE.SphereGeometry(0.022, 6, 4);
  LG.foot ??= new THREE.BoxGeometry(0.11, 0.07, 0.2);
  const add = (parent, geo, color, pos, sc) => { const m = new THREE.Mesh(geo, mat(color, { rough: 0.8 })); m.position.set(...pos); if (sc) m.scale.set(...sc); m.castShadow = true; parent.add(m); return m; };
  const kid = new THREE.Group();
  const body = new THREE.Group(); kid.add(body);
  const legs = [-1, 1].map((s) => { const hip = new THREE.Group(); hip.position.set(s * 0.09, 0.62, 0); body.add(hip); add(hip, LG.limb, pants, [0, -0.3, 0]); add(hip, LG.foot, shoes, [0, -0.6, 0.04]); return hip; });
  add(body, LG.cap, shirt, [0, 0.9, 0], [1.6, 1, 1.15]);
  const arms = [-1, 1].map((s) => { const sh = new THREE.Group(); sh.position.set(s * 0.21, 1.1, 0); body.add(sh); add(sh, LG.limb, shirt, [0, -0.2, 0], [0.9, 0.85, 0.9]); add(sh, LG.eye, skin, [0, -0.43, 0], [2.6, 2.6, 2.6]); return sh; });
  const head = new THREE.Group(); head.position.set(0, 1.36, 0); body.add(head);
  add(head, LG.head, skin, [0, 0, 0]);
  add(head, LG.hair, hair, [0, 0.03, -0.01]);
  for (const s of [-1, 1]) add(head, LG.eye, '#2a1d16', [s * 0.06, 0.01, 0.155]);
  kid.scale.setScalar(scale * (small ? 0.86 : 1));
  kid.userData = { simple: true, body, legs, arms, head, phase: Math.random() * 6 };
  return kid;
}
/** Animate a kid: the full model's own animation, or a simple walk / cheer for a light figure. */
export function animateKid(kid, dt, moving, carrying, t, how = null) {
  const u = kid.userData;
  if (!u.simple) return animateFullKid(kid, dt, moving, carrying, t, how);
  const speed = how?.speed ?? (moving ? 3 : 0);
  if (moving) u.phase += dt * (speed * 2.2 + 3);
  const sw = moving ? Math.sin(u.phase) * 0.6 : 0;
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
  const cheer = carrying === 'cheer';
  u.arms[0].rotation.x = cheer ? 0 : -sw; u.arms[1].rotation.x = cheer ? 0 : sw;
  u.arms[0].rotation.z = cheer ? Math.PI * 0.9 : 0.08; u.arms[1].rotation.z = cheer ? -Math.PI * 0.9 : -0.08;
  u.body.position.y = moving ? Math.abs(Math.sin(u.phase)) * 0.05 : Math.sin(t * 2 + u.phase) * 0.01;
}

// -- simple materials and shapes ---------------------------------------------------------------------
const mats = new Map();
export function mat(color, { rough = 0.75, metal = 0, emissive = null, glow = 1, opacity = 1 } = {}) {
  const key = `${color}|${rough}|${metal}|${emissive}|${glow}|${opacity}`;
  if (!mats.has(key)) {
    const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: metal });
    if (emissive) { m.emissive = new THREE.Color(emissive); m.emissiveIntensity = glow; }
    if (opacity < 1) { m.transparent = true; m.opacity = opacity; }
    mats.set(key, m);
  }
  return mats.get(key);
}
export function box(w, h, d, color, pos = [0, 0, 0], opts = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color, opts) : color);
  m.position.set(...pos);
  m.castShadow = opts.shadow !== false; m.receiveShadow = true;
  return m;
}
export function ball(r, color, pos = [0, 0, 0], opts = {}) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 16), typeof color === 'string' ? mat(color, opts) : color);
  m.position.set(...pos);
  m.castShadow = opts.shadow !== false; m.receiveShadow = true;
  return m;
}
export function cyl(rt, rb, h, color, pos = [0, 0, 0], opts = {}) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, opts.seg || 24), typeof color === 'string' ? mat(color, opts) : color);
  m.position.set(...pos);
  m.castShadow = opts.shadow !== false; m.receiveShadow = true;
  return m;
}
/** A flat sign or card with text (or an emoji) painted on it. */
export function textPlane(text, { w = 1, h = 0.5, bg = '#ffffff', fg = '#1f2340', font = 'bold 72px Trebuchet MS, sans-serif', px = 256 } = {}) {
  const c = document.createElement('canvas');
  c.width = px * 2; c.height = Math.round(px * 2 * h / w);
  const g = c.getContext('2d');
  const draw = (t) => {
    g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = String(t).split('\n');
    lines.forEach((ln, i) => g.fillText(ln, c.width / 2, c.height / 2 + (i - (lines.length - 1) / 2) * parseInt(font.match(/(\d+)px/)?.[1] || 72, 10) * 1.15));
  };
  draw(text);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, transparent: bg === 'transparent' }));
  m.userData.setText = (t) => { draw(t); tex.needsUpdate = true; };
  return m;
}

// -- the controls -----------------------------------------------------------------------------------
function makeInput(hud, def) {
  const input = { x: 0, y: 0, a: false, b: false, taps: [], _a: 0, _b: 0, _dirs: [] };
  const keys = new Set();
  const stick = { id: null, ox: 0, oy: 0, x: 0, y: 0 };
  const arrowsMove = def.arrows !== 'turn';
  const DIRS = { ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    keys.add(e.code);
    if (DIRS[e.code]) input._dirs.push(DIRS[e.code]);
    if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyJ') { input._a++; e.preventDefault(); }
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight' || e.code === 'KeyK' || e.code === 'KeyB') input._b++;
  });
  window.addEventListener('keyup', (e) => keys.delete(e.code));
  window.addEventListener('blur', () => keys.clear());

  if (def.stick !== false) {
    const zone = el('div', { id: 'kstick' });
    const ring = el('div', { class: 'kring' }, '<i></i>');
    const tip = el('div', { class: 'ktip' }, coarse ? 'Drag here to move' : arrowsMove ? 'WASD or arrows to move' : 'A and D to move');
    zone.append(ring, tip);
    hud.append(zone);
    zone.addEventListener('pointerdown', (e) => {
      if (stick.id !== null) return;
      stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.y = 0;
      ring.style.left = `${e.clientX}px`; ring.style.top = `${e.clientY}px`; ring.classList.add('on');
      tip.hidden = true;
      zone.setPointerCapture(e.pointerId);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId !== stick.id) return;
      let dx = (e.clientX - stick.ox) / 50, dy = (e.clientY - stick.oy) / 50;
      const len = Math.hypot(dx, dy);
      if (len > 1) { dx /= len; dy /= len; }
      const was = Math.hypot(stick.x, stick.y);
      stick.x = dx; stick.y = dy;
      if (was < 0.6 && Math.hypot(dx, dy) >= 0.6) input._dirs.push(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
      ring.firstChild.style.transform = `translate(${dx * 40}px, ${dy * 40}px)`;
    });
    const end = (e) => {
      if (e.pointerId !== stick.id) return;
      stick.id = null; stick.x = stick.y = 0;
      ring.classList.remove('on'); ring.firstChild.style.transform = '';
    };
    zone.addEventListener('pointerup', end);
    zone.addEventListener('pointercancel', end);
  }
  const pad = el('div', { id: 'kpad' });
  hud.append(pad);
  const btn = (cls, label, key) => {
    const b = el('button', { class: `kbtn ${cls}`, type: 'button' }, label);
    if (label.replace(/<[^>]+>.*$/, '').length > 3) b.style.fontSize = '19px';
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); input[key] = true; input[`_${key}`]++; b.classList.add('lit'); });
    const up = () => { input[key] = false; b.classList.remove('lit'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
    pad.append(b);
    return b;
  };
  input.aBtn = def.a !== null ? btn('a', def.a ?? 'A', 'a') : null;
  input.bBtn = def.b ? btn('b', def.b, 'b') : null;
  input.setA = (label) => { if (input.aBtn) input.aBtn.innerHTML = label; };
  input.setB = (label) => { if (input.bBtn) { input.bBtn.innerHTML = label; input.bBtn.hidden = !label; } };

  // taps anywhere else on the screen (for levels you play by tapping things)
  document.getElementById('view').addEventListener('pointerdown', (e) => input.taps.push({ x: e.clientX, y: e.clientY }));
  if (def.stick === false) hud.addEventListener('pointerdown', (e) => { if (e.target === hud) input.taps.push({ x: e.clientX, y: e.clientY }); });

  input.poll = () => {
    let kx = 0, ky = 0;
    if ((arrowsMove && keys.has('ArrowLeft')) || keys.has('KeyA')) kx -= 1;
    if ((arrowsMove && keys.has('ArrowRight')) || keys.has('KeyD')) kx += 1;
    // def.arrows 'turn': the left and right arrows turn something instead of moving (input.turn)
    input.turn = arrowsMove ? 0 : (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
    if (keys.has('ArrowUp') || keys.has('KeyW')) ky -= 1;
    if (keys.has('ArrowDown') || keys.has('KeyS')) ky += 1;
    input.x = Math.max(-1, Math.min(1, kx + stick.x));
    input.y = Math.max(-1, Math.min(1, ky + stick.y));
    input.aHeld = input.a || keys.has('Space') || keys.has('Enter') || keys.has('KeyJ');
    input.bHeld = input.b || keys.has('ShiftLeft') || keys.has('ShiftRight') || keys.has('KeyK');
  };
  /** true once for each press of A (or B). */
  input.pressA = () => { const p = input._a > 0; input._a = 0; return p; };
  input.pressB = () => { const p = input._b > 0; input._b = 0; return p; };
  /** The next direction pressed or flicked ('up', 'down', 'left', 'right'), or null. */
  input.dir = () => input._dirs.shift() || null;
  input.tap = () => input.taps.shift() || null;
  input.clear = () => { input._a = input._b = 0; input._dirs.length = 0; input.taps.length = 0; };
  return input;
}

// -- the page ---------------------------------------------------------------------------------------
function buildPage(def, info) {
  const next = nextLevel(def.n);
  document.title = `Odyssey 3D: Level ${def.n}`;
  const hud = el('div', { id: 'khud', hidden: '' });
  hud.innerHTML = `
    <div class="ktop">
      <span class="pill kbadge">L${def.n} · ${info.name.toUpperCase()}</span>
      <span class="pill kgoal" id="kgoal"></span>
      <span class="pill kscore" id="kscore" hidden></span>
      <button id="kfull" class="round" aria-label="Full screen">⛶</button>
      <button id="kpause" class="round" aria-label="Pause">❚❚</button>
    </div>
    <div id="ksay" class="ksay" hidden></div>
    <div id="kbig" class="kbig" hidden></div>`;
  const nav = DAY.map((l) => (l.n === def.n ? `<b>${l.n}</b>` : l.soon ? `<span title="coming soon" style="opacity:.4">${l.n}</span>` : `<a href="./${l.page}" title="${l.name}">${l.n}</a>`)).join(' ');
  const title = el('div', { id: 'ktitle', class: 'screen' }, `
    <div class="card">
      <div class="kicker">Odyssey · Level ${def.n} of 18 · ${info.who}</div>
      <h1>${info.name}<br /><small>${info.time}</small></h1>
      <p>${def.intro}</p>
      <ul class="how">${(def.how || []).map((h) => `<li>${h}</li>`).join('')}</ul>
      <button id="kplay" class="go">Start</button>
      <p class="small knav">Levels: ${nav}</p>
      <p class="small"><a href="../">Choose another version</a></p>
      <p class="copy">${COPY}</p>
    </div>`);
  const paused = el('div', { id: 'kpaused', class: 'screen', hidden: '' }, `
    <div class="card">
      <h2>Paused</h2>
      <button id="kresume" class="go">Keep playing</button>
      <button id="ksound" class="plain">Sound: on</button>
      <button id="kquality" class="plain">Picture</button>
      <button id="krestart" class="plain">Start this level over</button>
    </div>`);
  const done = el('div', { id: 'kdone', class: 'screen soft', hidden: '' }, `
    <div class="card">
      <div class="kicker" id="kdonekick">Level ${def.n} done</div>
      <h1 id="kdonetitle">Well done!</h1>
      <p id="kdonetext"></p>
      <a class="go" id="knext" href="./${next.page}">${next.n === 1 ? 'A new day: Level 1' : `${next.time}: Level ${next.n}, ${next.name}`} ▶</a>
      <button id="kagain" class="plain">Play this level again</button>
    </div>`);
  const fail = el('div', { id: 'kfail', class: 'screen', hidden: '' }, '<div class="card"><h2>Oops</h2><p id="kfailmsg"></p></div>');
  mountLevelPicker({ into: paused.querySelector('.card'), current: def.n });
  document.body.append(hud, title, paused, done, fail);
  return hud;
}

/**
 * Make a level. def: { n, intro, how: [], a: 'A' label or null, b: label, stick: false to hide it,
 *   arrows: 'turn' (left/right arrows give input.turn instead of moving),
 *   tune, exposure, fov, setup(k) → { reset(), update(dt, t), skip?() } }
 * k (what setup gets): scene, camera, stage, input, light, ground(), goal(), score(), say(), big(),
 *   win(text), lose(text), play(sound), memory, pick(tap, objects), worldToScreen().
 */
export async function level(def) {
  const info = levelInfo(def.n);
  const canvas = el('canvas', { id: 'view' });
  document.body.prepend(canvas);
  const hud = buildPage(def, info);
  const $ = (id) => document.getElementById(id);
  try {
    const stage = await createStage({
      canvas, fov: def.fov || 50, exposure: def.exposure || 1.2,
      onQuality: (q) => { $('kquality').textContent = `Picture: ${q.label}`; },
    });
    const { scene, camera } = stage;
    // These levels are made to run light: on a touch screen they start without the post effects
    // (unless a picture setting was chosen in the pause menu).
    let picked = null;
    try { picked = localStorage.getItem('odyssey-quality'); } catch { /* fine */ }
    if (coarse && !params.has('q') && !picked) stage.applyQuality('low');
    // ambient occlusion and lens blur ("High") cost a lot and add little to these simple scenes
    else if (stage.qName === 'high' && !params.has('q')) stage.applyQuality('medium');
    const input = makeInput(hud, def);
    let mode = 'title', sayT = 0, bigT = 0, t = 0;

    const k = {
      THREE, scene, camera, stage, input, info, mode: () => mode,
      memory: loadMemory(),
      remember: (more) => saveMemory(more),
      play: (name) => audio.play(name),
      goal: (text) => { $('kgoal').innerHTML = text; },
      score: (text) => { $('kscore').hidden = text == null; $('kscore').innerHTML = text ?? ''; },
      say: (text, secs = 2.5) => { $('ksay').innerHTML = text; $('ksay').hidden = false; sayT = secs; },
      big: (text, secs = 1.6) => { $('kbig').innerHTML = text; $('kbig').hidden = false; bigT = secs; },
      win: (text, titleText = 'Well done!') => {
        if (mode !== 'play') return;
        mode = 'won';
        audio.play('win');
        saveMemory({ [`level${def.n}`]: text || true });
        setTimeout(() => {
          $('kdonekick').textContent = `Level ${def.n} done`;
          $('knext').hidden = false;
          $('kagain').textContent = 'Play this level again'; $('kagain').className = 'plain';
          $('kdonetitle').innerHTML = titleText;
          $('kdonetext').innerHTML = text || '';
          show('kdone');
          audio.music(false);
        }, 1400);
      },
      /** The try is over (only for levels with lives): a friendly card with a big Try again button. */
      lose: (text, titleText = 'Try again!') => {
        if (mode !== 'play') return;
        mode = 'lost';
        audio.play('lose');
        setTimeout(() => {
          $('kdonekick').textContent = `Level ${def.n}`;
          $('knext').hidden = true;
          $('kagain').textContent = 'Try again ↻'; $('kagain').className = 'go';
          $('kdonetitle').innerHTML = titleText;
          $('kdonetext').innerHTML = text || '';
          show('kdone');
          audio.music(false);
        }, 1400);
      },
      /** Bright, soft daylight (or night, with sky: '#0b1030', sun: 0.4). */
      light({ sky = '#a9cdf2', fog = null, sun = 2.6, sunColor = '#fff1dc', hemi = 1.1, ground = '#8a7a5e', dir = [6, 12, 6], size = 14 } = {}) {
        scene.background = new THREE.Color(sky);
        if (fog) scene.fog = new THREE.Fog(fog[2] || sky, fog[0], fog[1]);
        const h = new THREE.HemisphereLight('#ffffff', ground, hemi);
        const s = new THREE.DirectionalLight(sunColor, sun);
        s.position.set(...dir);
        s.castShadow = true;
        s.shadow.mapSize.setScalar(Math.min(2048, (stage.quality?.shadow || 2048) / 2));
        Object.assign(s.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 0.5, far: 80 });
        s.shadow.bias = -0.0004; s.shadow.normalBias = 0.02;
        scene.add(h, s, s.target);
        k.sun = s; k.hemi = h;
        return { hemi: h, sun: s };
      },
      ground(w, d, color = '#7fae5a', y = 0) {
        const g = box(w, 0.2, d, color, [0, y - 0.1, 0], { rough: 0.95 });
        g.castShadow = false;
        scene.add(g);
        return g;
      },
      worldToScreen: (v) => screenOf(camera, stage.W, stage.H, v.x, v.y, v.z),
      /** The nearest of `objects` under a tap, or null. */
      pick(tap, objects) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(tap.x / stage.W * 2 - 1, -(tap.y / stage.H) * 2 + 1), camera);
        const hit = ray.intersectObjects(objects, true)[0];
        if (!hit) return null;
        let o = hit.object;
        while (o && !objects.includes(o)) o = o.parent;
        return o ? { obj: o, point: hit.point } : null;
      },
      /** Where a tap meets the flat ground at height y. */
      tapGround(tap, y = 0) {
        const ray = new THREE.Raycaster();
        ray.setFromCamera(new THREE.Vector2(tap.x / stage.W * 2 - 1, -(tap.y / stage.H) * 2 + 1), camera);
        const p = new THREE.Vector3();
        return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -y), p) ? p : null;
      },
    };
    if (def.tune) audio.setTune(def.tune);
    const game = await def.setup(k);

    const screens = ['ktitle', 'kpaused', 'kdone', 'kfail'];
    function show(id) {
      for (const s of screens) $(s).hidden = s !== id;
      hud.hidden = id === 'ktitle';
    }
    const goFull = fullScreen($('kfull'));
    mountMute({ into: $('kfull').parentNode, before: $('kfull'), audio });
    $('kgfx')?.remove();
    function begin() {
      goFull();
      audio.unlock();
      input.clear();
      $('ksay').hidden = true; $('kbig').hidden = true;
      t = 0;
      game.reset?.();
      mode = 'play';
      show(null);
      audio.music(def.music !== false);
    }
    $('kplay').onclick = begin;
    $('kagain').onclick = begin;
    $('krestart').onclick = begin;
    $('kpause').onclick = () => { if (mode === 'play') { mode = 'paused'; show('kpaused'); audio.music(false); } };
    $('kresume').onclick = () => { mode = 'play'; show(null); input.clear(); audio.music(def.music !== false); };
    $('ksound').onclick = () => { audio.setMuted(!audio.isMuted()); $('ksound').textContent = `Sound: ${audio.isMuted() ? 'off' : 'on'}`; };
    $('kquality').onclick = () => stage.nextQuality();
    window.addEventListener('keydown', (e) => {
      if (mode === 'title' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); begin(); }
      else if (mode === 'play' && (e.key === 'Escape' || e.key === 'p')) $('kpause').click();
      else if (mode === 'paused' && e.key === 'Escape') $('kresume').click();
    });

    game.reset?.();
    stage.run((dt) => {
      input.poll();
      if (mode === 'play') t += dt;
      if (sayT > 0 && (sayT -= dt) <= 0) $('ksay').hidden = true;
      if (bigT > 0 && (bigT -= dt) <= 0) $('kbig').hidden = true;
      game.update(dt, t, mode);
    }, { busy: () => mode === 'play' });
    stage.resize();
    if (params.has('auto')) begin();
    if (params.has('shots')) window.__odyssey = { stage, k, game, begin };
    return k;
  } catch (err) {
    console.error(err);
    $('ktitle').hidden = true;
    $('kfail').hidden = false;
    $('kfailmsg').textContent = `This browser could not start the 3D view (${err.message}). Try updating it.`;
    return null;
  }
}

/** Move a group toward a target angle, the short way round. */
export function turnTo(obj, angle, dt, rate = 10) {
  let d = angle - obj.rotation.y;
  d = Math.atan2(Math.sin(d), Math.cos(d));
  obj.rotation.y += d * Math.min(1, dt * rate);
}
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, k) => a + (b - a) * k;
/** A repeatable random number source. */
export function rng(seed = 1) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) / 2147483647);
}
