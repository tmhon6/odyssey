// The things that make the rooms feel lived in: curtains at the windows, paintings in frames,
// moulding round the tops of the walls, potted plants, books, and warm lamps that really light the
// room around them. Nothing here is solid or part of the game; it only dresses the house.
// Positions are in the rules' coordinates (see logic.js), so it flips with the rest of the house.
import * as THREE from 'three/webgpu';
import { mat, mesh, box, rod, ball, pbr } from '../models.js';
import { turned } from '../furniture.js';
import * as T from '../textures.js';
import { ROOMS, BACK_Z, MAIN_W, WALL_T, FLOOR_H } from './logic.js';
import { WINDOWS, WALL_H, wood } from './house.js';

const roomAt = (floor, x, z) => ROOMS.find((r) => r.floor === floor && r.rects.some((q) => x >= q[0] && x <= q[1] && z >= q[2] && z <= q[3]))?.name;

// -- curtains -----------------------------------------------------------------------------
const CURTAIN = {
  'Living room': '#b8863e', 'Dining room': '#e6d9bd', "Mom and Appa's room": '#e9e1d2',
  'Guest room': '#7f8f6c', 'Our bedroom': '#c9a03e',
};
// A drape: a plane hung in soft vertical folds, gathered at the rod and caught back by a tieback
// partway down, so it pulls aside from the window and swells out below. `side` is -1 or 1: which way
// the drape is pulled (its outer edge stays straight).
function drapeGeometry(w, h, folds, side) {
  const g = new THREE.PlaneGeometry(w, h, folds * 8, 24);
  const p = g.attributes.position;
  const tie = 0.4;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = (y + h / 2) / h;                       // 0 at the hem, 1 at the rod
    const pinch = t > tie ? 0.42 + 0.48 * Math.pow((t - tie) / (1 - tie), 0.8) : 0.42 + 0.5 * Math.pow((tie - t) / tie, 0.7);
    const amp = 0.03 + 0.03 * (1 - pinch);
    p.setZ(i, Math.sin((x / w) * folds * Math.PI * 2) * amp + (1 - pinch) * 0.05);
    p.setX(i, x * pinch + side * (1 - pinch) * w * 0.5);
  }
  g.computeVertexNormals();
  return g;
}
// The pelmet over the rod: a padded valance with a scalloped hem.
function valanceGeometry(w, h) {
  const g = new THREE.PlaneGeometry(w, h, 48, 6);
  const p = g.attributes.position;
  const swags = Math.max(2, Math.round(w / 0.5));
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const t = (y + h / 2) / h;
    const phase = ((x / w + 0.5) * swags) % 1;
    const sag = Math.sin(phase * Math.PI);
    p.setY(i, y - (1 - t) * sag * h * 0.45);
    p.setZ(i, sag * 0.04 * (1 - t) + 0.01);
  }
  g.computeVertexNormals();
  return g;
}
const curtainMats = {};
function curtains(group, q, room) {
  const colour = CURTAIN[room];
  if (!colour) return;
  const cloth = curtainMats[colour] ??= pbr(T.fabricPBR(colour, 17), { repeat: [3, 3], side: THREE.DoubleSide });
  const top = q.y + q.h / 2 + 0.22, bottom = q.y - q.h / 2 - 0.3;
  const z = BACK_Z + WALL_T / 2 + 0.1;
  const brass = mat('#b08d4a', { metalness: 0.85, roughness: 0.3 });
  group.add(rod(brass, 0.016, q.w + 0.9, [q.x, top, z], { rot: [0, 0, Math.PI / 2] }));
  for (const s of [-1, 1]) group.add(ball(brass, 0.035, [q.x + s * (q.w / 2 + 0.45), top, z]));
  const dw = 0.62, dh = top - bottom;
  const tassel = curtainMats.tassel ??= mat('#c9a04a', { roughness: 0.6 });
  for (const s of [-1, 1]) {
    group.add(mesh(drapeGeometry(dw, dh, 3, s), cloth, { pos: [q.x + s * (q.w / 2 + 0.1), bottom + dh / 2, z] }));
    // the tieback cord and its tassel
    const tx = q.x + s * (q.w / 2 + 0.26), ty = bottom + dh * 0.4;
    group.add(mesh(new THREE.TorusGeometry(0.07, 0.008, 6, 16), tassel, { pos: [tx, ty, z + 0.02], scale: [1.5, 0.5, 1] }));
    group.add(ball(tassel, 0.022, [tx + s * 0.1, ty - 0.03, z + 0.06]));
    group.add(mesh(new THREE.ConeGeometry(0.03, 0.12, 10), tassel, { pos: [tx + s * 0.1, ty - 0.1, z + 0.06], rot: [Math.PI, 0, 0] }));
  }
  group.add(mesh(valanceGeometry(q.w + 1.0, 0.3), cloth, { pos: [q.x, top + 0.02, z + 0.05] }));
}

// -- paintings ------------------------------------------------------------------------------
// Little oil paintings made in code: soft brushy shapes on a canvas.
function painting(kind, seed = 1) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const g = c.getContext('2d');
  let s = seed * 9301 + 49297;
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const sky = (top, bottom) => {
    const gr = g.createLinearGradient(0, 0, 0, 192);
    gr.addColorStop(0, top); gr.addColorStop(1, bottom);
    g.fillStyle = gr; g.fillRect(0, 0, 256, 192);
  };
  const dabs = (n, x, y, w, h, colours, size = 6) => {
    for (let i = 0; i < n; i++) {
      g.fillStyle = colours[Math.floor(r() * colours.length)];
      g.globalAlpha = 0.5 + r() * 0.5;
      g.beginPath();
      g.ellipse(x + r() * w, y + r() * h, size * (0.6 + r()), size * (0.3 + r() * 0.5), r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  };
  if (kind === 'sea') {
    // a ship with a square sail on a dark wine-coloured sea, under a gold sky
    sky('#e9c88a', '#f3dcb0');
    dabs(60, 0, 10, 256, 70, ['#f6e2b8', '#e8b977', '#fff0cf'], 10);
    g.fillStyle = '#4a2a3a'; g.fillRect(0, 118, 256, 74);
    dabs(220, 0, 118, 256, 74, ['#5b2f42', '#3b2233', '#6f3b4a', '#8a5a52'], 6);
    g.fillStyle = '#3a2a22';
    g.beginPath(); g.moveTo(92, 120); g.quadraticCurveTo(128, 138, 170, 120); g.lineTo(160, 112); g.lineTo(100, 112); g.closePath(); g.fill();
    g.fillRect(129, 58, 3, 56);
    g.fillStyle = '#efe1c2'; g.fillRect(112, 62, 36, 40);
    g.fillStyle = '#b24a32'; g.fillRect(112, 74, 36, 6);
  } else if (kind === 'hills') {
    sky('#9fb7cf', '#f2d6a6');
    dabs(40, 0, 0, 256, 60, ['#c6d4e0', '#f1e2c4', '#dbc9a8'], 12);
    const hill = (y, col, amp) => {
      g.fillStyle = col; g.beginPath(); g.moveTo(0, 192);
      for (let x = 0; x <= 256; x += 8) g.lineTo(x, y + Math.sin(x * 0.03 + amp) * 14 + Math.sin(x * 0.011) * 10);
      g.lineTo(256, 192); g.fill();
    };
    hill(100, '#8a9a78', 1); hill(122, '#6f8452', 2); hill(150, '#b59a4e', 3);
    dabs(120, 0, 150, 256, 42, ['#c9a956', '#a98a3e', '#d8bf70'], 5);
    for (let i = 0; i < 5; i++) { const x = 30 + i * 50 + r() * 20; g.fillStyle = '#3f5536'; g.beginPath(); g.ellipse(x, 125, 7, 16, 0, 0, 7); g.fill(); }
  } else if (kind === 'flowers') {
    sky('#3c3a34', '#2a2622');
    dabs(30, 0, 0, 256, 192, ['#4a463c', '#36332c'], 20);
    g.fillStyle = '#7d8a9a'; g.fillRect(110, 120, 36, 60);
    dabs(70, 70, 40, 116, 90, ['#d9553f', '#f2c14a', '#efe6d4', '#c9406a', '#e8884a'], 9);
    dabs(40, 70, 70, 116, 70, ['#4f6a3a', '#6f8a4a'], 7);
  } else if (kind === 'rocket') {
    // a poster for our bedroom: a rocket over a starry night
    sky('#1d2b4a', '#3d4f7a');
    for (let i = 0; i < 60; i++) { g.fillStyle = '#fff5d0'; g.fillRect(r() * 256, r() * 192, 2, 2); }
    g.fillStyle = '#e9e2d0'; g.beginPath(); g.ellipse(128, 90, 16, 46, 0, 0, 7); g.fill();
    g.fillStyle = '#d24a3a'; g.beginPath(); g.moveTo(112, 110); g.lineTo(100, 140); g.lineTo(118, 130); g.fill();
    g.beginPath(); g.moveTo(144, 110); g.lineTo(156, 140); g.lineTo(138, 130); g.fill();
    g.fillStyle = '#5aa0d8'; g.beginPath(); g.arc(128, 80, 7, 0, 7); g.fill();
    dabs(30, 110, 135, 36, 40, ['#f6c04a', '#f08a3a', '#fff0b0'], 6);
  } else {
    // a soft abstract of warm colour fields
    sky('#d9c7a6', '#c9b08a');
    dabs(18, 0, 0, 256, 192, ['#a8563e', '#d39a52', '#7d8a6a', '#efe2c8'], 40);
  }
  // varnish: a faint warm glaze and canvas weave
  g.globalAlpha = 0.08;
  for (let y = 0; y < 192; y += 2) { g.fillStyle = y % 4 ? '#000' : '#fff'; g.fillRect(0, y, 256, 1); }
  g.globalAlpha = 1;
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
const gilt = () => mat('#a8843f', { metalness: 0.8, roughness: 0.35 });
const darkFrame = () => wood('#3a2a20');
// A framed picture on a wall. `nx`, `nz` is the way the wall faces (into the room).
function framed(group, kind, seed, { x, y, z, w, h, nx = 0, nz = 1, frame = 'gilt' }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = Math.atan2(nx, nz);
  const fm = frame === 'gilt' ? gilt() : darkFrame();
  const t = 0.06;
  g.add(box(fm, w + t * 2, t, 0.04, [0, h / 2 + t / 2, 0.02], { r: 0.01 }));
  g.add(box(fm, w + t * 2, t, 0.04, [0, -h / 2 - t / 2, 0.02], { r: 0.01 }));
  for (const s of [-1, 1]) g.add(box(fm, t, h, 0.04, [s * (w / 2 + t / 2), 0, 0.02], { r: 0.01 }));
  const art = new THREE.MeshStandardMaterial({ map: painting(kind, seed), roughness: 0.55, metalness: 0 });
  g.add(mesh(new THREE.PlaneGeometry(w, h), art, { pos: [0, 0, 0.012], shadow: false, text: true }));
  group.add(g);
}

// -- lamps --------------------------------------------------------------------------------------
const LAMP_LIGHT = new THREE.Color('#ffb466');
function shadeMat(colour = '#f1e4c8') {
  return new THREE.MeshStandardMaterial({ color: colour, emissive: '#ffbf73', emissiveIntensity: 1.6, roughness: 0.9, side: THREE.DoubleSide });
}
// A table lamp: a turned vase base on a brass stem, and a pleated fabric shade with a fringe, glowing.
const shadeGeo = new Map();
function pleatedShade(rTop, rBot, h) {
  const key = [rTop, rBot, h].join();
  if (!shadeGeo.has(key)) {
    const g = new THREE.CylinderGeometry(rTop, rBot, h, 96, 1, true);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i), a = Math.atan2(z, x), k = 1 + Math.sin(a * 48) * 0.025;
      p.setX(i, x * k); p.setZ(i, z * k);
    }
    g.computeVertexNormals();
    shadeGeo.set(key, g);
  }
  return shadeGeo.get(key);
}
let fringeTex = null;
function fringeMat(colour) {
  if (!fringeTex) {
    const c = document.createElement('canvas');
    c.width = 256; c.height = 32;
    const g = c.getContext('2d');
    g.fillStyle = '#fff'; g.fillRect(0, 0, 256, 6);
    for (let x = 0; x < 256; x += 4) { g.fillRect(x, 6, 2, 20 + (x % 12 === 0 ? 4 : 0)); }
    fringeTex = new THREE.CanvasTexture(c);
    fringeTex.wrapS = THREE.RepeatWrapping;
    fringeTex.repeat.set(3, 1);
  }
  return new THREE.MeshStandardMaterial({ color: colour, alphaMap: fringeTex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: '#ffbf73', emissiveIntensity: 0.4, roughness: 0.8 });
}
function tableLamp(group, x, y, z, { base = '#6d5a48', shade = '#f1e4c8', size = 1 } = {}) {
  const k = size;
  const vase = turned([[0, 0], [0.07, 0], [0.075, 0.015], [0.05, 0.03], [0.09, 0.12], [0.08, 0.18], [0.03, 0.24], [0.025, 0.26], [0, 0.26]].map(([r, h]) => [r * k, h * k]), 28);
  group.add(mesh(vase, mat(base, { roughness: 0.25, metalness: 0.05 }), { pos: [x, y, z] }));
  group.add(rod(mat('#a8843f', { metalness: 0.85, roughness: 0.3 }), 0.01, 0.16 * k, [x, y + 0.33 * k, z]));
  group.add(mesh(pleatedShade(0.1 * k, 0.17 * k, 0.2 * k), shadeMat(shade), { pos: [x, y + 0.48 * k, z], shadow: false }));
  group.add(mesh(new THREE.CylinderGeometry(0.172 * k, 0.172 * k, 0.04 * k, 48, 1, true), fringeMat('#c9a04a'), { pos: [x, y + 0.37 * k, z], shadow: false }));
  return [x, y + 0.45 * k, z];
}
// A little brass chandelier over the dining table.
function chandelier(group, x, y, z) {
  const brass = mat('#b08d4a', { metalness: 0.85, roughness: 0.3 });
  group.add(rod(brass, 0.008, WALL_H - y, [x, (WALL_H + y) / 2, z]));
  group.add(mesh(new THREE.TorusGeometry(0.32, 0.015, 8, 32), brass, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0] }));
  const bulb = new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 3.6, 2) });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2, bx = x + Math.cos(a) * 0.32, bz = z + Math.sin(a) * 0.32;
    group.add(rod(brass, 0.02, 0.06, [bx, y + 0.03, bz]));
    group.add(mesh(new THREE.SphereGeometry(0.03, 10, 6), bulb, { pos: [bx, y + 0.09, bz], scale: [1, 1.6, 1], shadow: false }));
  }
  return [x, y + 0.1, z];
}

// -- plants and books ---------------------------------------------------------------------------
let leafTex = null;
function pottedPlant(group, x, z, s = 1, pot = '#b5653e') {
  leafTex ??= T.foliage('broad', 57);
  group.add(mesh(new THREE.CylinderGeometry(0.17 * s, 0.13 * s, 0.32 * s, 20), mat(pot, { roughness: 0.7 }), { pos: [x, 0.16 * s, z] }));
  group.add(mesh(new THREE.CylinderGeometry(0.16 * s, 0.16 * s, 0.02, 20), mat('#3a2a1e', { roughness: 1 }), { pos: [x, 0.31 * s, z], shadow: false }));
  const leaf = new THREE.MeshStandardMaterial({ map: leafTex, color: '#5e8a46', alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.6 });
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, h = (0.55 + (i % 3) * 0.18) * s;
    group.add(mesh(new THREE.PlaneGeometry(0.55 * s, 0.55 * s), leaf, { pos: [x + Math.cos(a) * 0.08, 0.3 * s + h * 0.6, z + Math.sin(a) * 0.08], rot: [0.3 * Math.sin(i), a, 0.2] }));
  }
}
function bookshelf(group, x, z, ry, w = 1.2, h = 1.9) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = ry;
  const wd = wood('#4a3326');
  const d = 0.32;
  g.add(box(wd, w, h, 0.03, [0, h / 2, -d / 2 + 0.015], { r: 0.005 }));
  for (const s of [-1, 1]) g.add(box(wd, 0.04, h, d, [s * (w / 2 - 0.02), h / 2, 0], { r: 0.01 }));
  const shelves = 5;
  const spines = ['#7a2e2a', '#2f4a5e', '#6d7a4a', '#c9a24a', '#e8dcc0', '#4a3a5a', '#a8563e', '#2a2a2a', '#8a6a3e'];
  let s = Math.floor(x * 31 + z * 17);
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i <= shelves; i++) {
    const y = 0.06 + (i * (h - 0.1)) / shelves;
    g.add(box(wd, w - 0.06, 0.03, d - 0.02, [0, y, 0], { r: 0.005 }));
    if (i === shelves) break;
    let bx = -w / 2 + 0.06;
    while (bx < w / 2 - 0.12) {
      const bw = 0.025 + r() * 0.03, bh = 0.2 + r() * 0.12;
      if (r() < 0.08) { bx += 0.08; continue; }
      g.add(box(mat(spines[Math.floor(r() * spines.length)], { roughness: 0.7 }), bw, bh, 0.2 + r() * 0.05, [bx + bw / 2, y + 0.015 + bh / 2, 0.02], { r: 0.004, rot: [0, 0, r() < 0.1 ? 0.15 : 0] }));
      bx += bw + 0.003;
    }
  }
  group.add(g);
}

// -- moulding ----------------------------------------------------------------------------------
// A crown moulding round the tops of the outside walls, on the inside.
function crown(group, floor) {
  const trim = mat('#f4f0e8', { roughness: 0.45 });
  const y = WALL_H - 0.06, t = WALL_T / 2;
  const add = (w, d, x, z) => { const m = box(trim, w, 0.12, d, [x, y, z], { r: 0.02 }); m.castShadow = false; group.add(m); };
  add(MAIN_W - 0.2, 0.08, MAIN_W / 2, BACK_Z + t + 0.04);
  add(0.08, 14.2, t + 0.04, 0);
  if (floor === 1) add(0.08, 14.2, MAIN_W - t - 0.04, 0);
  else add(0.08, 7.8, MAIN_W - t - 0.04, -3.2);
}

// -- putting it all in ------------------------------------------------------------------------
export function decorate(storeys, basement = null, parts = {}) {
  const [down, up] = storeys;
  const rooms = parts.rooms ?? { living: storeys[0], dining: storeys[0], bedroom: storeys[1], guest: storeys[1] };
  // Each lamp remembers what it stands on (a storey, or a room's furniture that can move on a
  // shuffled morning), so its light follows it.
  const lamps = [];                 // { floor, on, at: [x, y, z] in `on`'s coordinates, power }
  const anchorOf = { 0: storeys[0], 1: storeys[1], '-1': basement };
  const lamp = (floor, at, power = 1, on = anchorOf[floor], sw = null) => lamps.push({ floor, on, at, power, sw: sw ?? (floor === -1 ? 'basement' : null) });

  for (const q of WINDOWS) curtains(storeys[q.floor], q, roomAt(q.floor, q.x, BACK_Z + 0.5));
  crown(down, 0);
  crown(up, 1);

  // downstairs
  framed(down, 'hills', 2, { x: 0.13, y: 1.75, z: -5.6, w: 0.9, h: 0.65, nx: 1, nz: 0 });
  framed(down, 'abstract', 3, { x: 0.13, y: 1.75, z: -1.15, w: 0.6, h: 0.8, nx: 1, nz: 0, frame: 'dark' });
  framed(down, 'sea', 1, { x: 8.37, y: 1.75, z: -5.8, w: 1.1, h: 0.8, nx: -1, nz: 0 });
  framed(down, 'flowers', 4, { x: 8.63, y: 1.7, z: -5.8, w: 0.7, h: 0.9, nx: 1, nz: 0 });
  framed(down, 'hills', 5, { x: 17.07, y: 1.75, z: -5.9, w: 0.8, h: 0.6, nx: -1, nz: 0, frame: 'dark' });
  lamp(0, tableLamp(rooms.living, 1.95, 0.55, -6.7, { base: '#2f4a5e' }), 1, rooms.living, 'living');
  rooms.living.add(box(wood('#4a3326'), 0.5, 0.55, 0.45, [1.95, 0.275, -6.7], { r: 0.02 }));
  lamp(0, [7.6, 1.55, -6.6], 1.1, rooms.living, 'living');                   // the floor lamp by the couch
  lamp(0, chandelier(rooms.dining, 12.8, 2.25, -3.2), 1.5, rooms.dining, 'living');
  lamp(0, tableLamp(rooms.dining, 13.7, 0.88, -6.8, { base: '#e9e2d0', size: 0.9 }), 0.8, rooms.dining, 'living');
  // the kitchen's ceiling lights (no shades drawn: they would hang in front of the camera)
  lamp(0, [13.0, 2.4, 1.9], 0.9, down, 'kitchen');
  lamp(0, [15.2, 2.4, 1.9], 0.9, down, 'kitchen');
  bookshelf(down, 0.3, -2.2 + 2.6, Math.PI / 2, 1.3, 1.9);
  pottedPlant(down, 7.9, -0.9, 1.3, '#8a7a66');
  pottedPlant(down, 16.6, -6.6, 1.2);

  // upstairs
  framed(up, 'hills', 6, { x: 4.0, y: 1.8, z: BACK_Z + 0.13, w: 1.2, h: 0.7 });
  framed(up, 'flowers', 7, { x: 8.07, y: 1.7, z: -3.8, w: 0.7, h: 0.9, nx: -1, nz: 0, frame: 'dark' });
  framed(up, 'abstract', 8, { x: 8.33, y: 1.7, z: -3.8, w: 0.9, h: 0.7, nx: 1, nz: 0 });
  framed(up, 'rocket', 9, { x: 11.73, y: 1.65, z: 4.4, w: 0.7, h: 0.95, nx: 1, nz: 0, frame: 'dark' });
  framed(up, 'sea', 10, { x: 6.13, y: 1.65, z: 0.2, w: 0.6, h: 0.45, nx: 1, nz: 0 });
  lamp(1, tableLamp(up, 2.3, 0.6, -6.65, { base: '#e9e2d0', size: 0.9 }), 0.8);
  lamp(1, tableLamp(up, 5.7, 0.6, -6.65, { base: '#e9e2d0', size: 0.9 }), 0.8);
  if (parts.guestDresser) lamp(1, tableLamp(parts.guestDresser, 0.35, 0.5, 0, { base: '#7a2e2a' }), 0.9, parts.guestDresser);
  lamp(1, [13.6 + 0.45, 1.3, 1.25], 0.8, rooms.bedroom);             // the round lamp on the dresser
  lamp(1, tableLamp(rooms.bedroom, 12.55, 0.76, 6.6, { base: '#c9a03e', size: 0.8 }), 0.7, rooms.bedroom);
  bookshelf(rooms.bedroom, 12.0, 6.95, Math.PI, 1.0, 1.5);
  pottedPlant(up, 7.6, -1.0, 1.1, '#3f5670');
  pottedPlant(up, 16.7, -6.7, 1.0);

  // the basement: a lamp by the den sofa, bare ceiling lights in the rest
  if (basement) {
    basement.add(box(wood('#4a3326'), 0.45, 0.5, 0.45, [6.05, 0.25, 1.75], { r: 0.02 }));
    lamp(-1, tableLamp(basement, 6.05, 0.5, 1.75, { base: '#b5653e' }), 1);
    lamp(-1, [12.9, 2.5, 2.3], 0.9);
    lamp(-1, [10.9, 2.5, -4.8], 0.6);
    lamp(-1, [15.1, 2.5, -4.8], 0.6);
    lamp(-1, [4.5, 2.5, -1.6], 0.6);
    lamp(-1, [3.0, 2.5, -5.2], 0.5);
  }

  // A small pool of lights, always the same number (so nothing rebuilds), handed each frame
  // to the lamps nearest the camera on the floors that are showing.
  const pool = new THREE.Group();
  let lights = [];
  const near = new THREE.Vector3();
  return {
    group: pool,
    setLamps(n) {
      lights.forEach((l) => l.removeFromParent());
      lights = Array.from({ length: n }, () => {
        const l = new THREE.PointLight(LAMP_LIGHT, 0, 7, 2);
        pool.add(l);
        return l;
      });
    },
    // `floor` is the storey showing on top (-1 basement, 0 downstairs, 1 upstairs).
    // `switched`: { living, kitchen, basement }, false where a light switch turned the lamps off.
    update(floor, focus, switched = {}) {
      if (!lights.length) return;
      const list = lamps.filter((l) => l.floor === floor && l.on && (!l.sw || switched[l.sw] !== false)).map((l) => {
        const p = l.on.localToWorld(near.set(...l.at));
        pool.parent?.worldToLocal(p);
        return { l, p: p.clone(), d: (p.x - focus.x) ** 2 + (p.z - focus.z) ** 2 };
      }).sort((a, b) => a.d - b.d);
      lights.forEach((light, i) => {
        const pick = list[i];
        if (!pick) { light.intensity = 0; return; }
        light.position.copy(pick.p);
        light.intensity = 2.2 * pick.l.power;
      });
    },
  };
}
