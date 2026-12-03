// The house for Level 1: the family's floor plans, drawn as a mirror image and seen from the
// driveway side like a dollhouse. Downstairs: the living room (front door on the street side),
// the dining room behind the kitchen, the kitchen and its addition, and the front hall with the
// stairs. Upstairs: Mom and Dad's room, the guest room, our bedroom, the hall, two bathrooms.
// The rooms, walls and doorways come from logic.js, so what you see is what Minu walks in.
import * as THREE from 'three/webgpu';
import { mat, texMat, mesh, box, ball, rod } from '../models.js';
import * as T from '../textures.js';
import { ROOMS, WALLS, CLOSETS, SPOTS, STAIRS, FLOOR_H, BACK_Z, FRONT_Z, MAIN_W, HOUSE_W, WALL_T } from './logic.js';

export const WALL_H = 3.1;
const CUT = 1.35;                                  // inside walls that face the camera are cut down to this
const DOOR_TOP = 2.35;
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

// An invisible box that marks something (handy for picking).
export function hitBox(w, h, d, pos) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
  m.position.set(...pos);
  return m;
}

function spotGroup(name, ...children) {
  const g = new THREE.Group();
  g.userData.target = { kind: 'spot', name };
  children.forEach((c) => g.add(c));
  return g;
}

// Windows in the back walls let the low morning sun pour in (see scenery.js).
export const WINDOWS = [
  { floor: 0, x: 3.9, y: 1.8, w: 1.2, h: 1.4 },
  { floor: 0, x: 5.8, y: 1.8, w: 1.2, h: 1.4 },
  { floor: 1, x: 12.35, y: 1.8, w: 1.4, h: 1.2 },
];
const glass = new THREE.MeshStandardMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false });

// How each room looks: wallpaper and floor.
const LOOKS = {
  'Living room': { wall: ['#86b59a', '#9cc7ad', 'dots'], floor: ['boards', '#a5734a'] },
  'Dining room': { wall: ['#f2d6a2', '#e9c88c', 'stripes'], floor: ['boards', '#9c6a42'] },
  Kitchen: { wall: ['#f5ecd0', '#ded2b0', 'tiles'], floor: ['tiles', '#e9e4d8', '#c9c0ac'] },
  'Front hall': { wall: ['#e9b27c', '#f2c697', 'stripes'], floor: ['boards', '#b07a4a'] },
  "Mom and Dad's room": { wall: ['#c9d8ef', '#b7c9e6', 'stripes'], floor: ['boards', '#a87a52'] },
  'Guest room': { wall: ['#efd9e4', '#e6c6d6', 'dots'], floor: ['boards', '#a87a52'] },
  'Upstairs hall': { wall: ['#e9b27c', '#f2c697', 'stripes'], floor: ['boards', '#b07a4a'] },
  'Our bedroom': { wall: ['#2f4a7a', '#4b679b', 'stars'], floor: ['plain', '#8f6a9e'] },
  Bathroom: { wall: ['#cfeef5', '#b5e0ea', 'tiles'], floor: ['tiles', '#d9eef2', '#bcdbe2'] },
  'Big bathroom': { wall: ['#e8f1f2', '#d3e3e5', 'tiles'], floor: ['tiles', '#eef3f4', '#cfdadc'] },
};
const texCache = new Map();
function wallTex(name) {
  const key = 'w' + name;
  if (!texCache.has(key)) {
    const [a, b, kind] = LOOKS[name].wall;
    const t = T.wallpaper(a, b, kind);
    t.repeat.set(1, 1);
    texCache.set(key, texMat(t, { roughness: 0.9 }));
  }
  return texCache.get(key);
}
function floorMat(name, w, d) {
  const f = LOOKS[name].floor;
  if (f[0] === 'plain') return mat(f[1], { roughness: 0.95 });
  const t = f[0] === 'boards' ? T.floorboards(f[1], [w / 2.4, d / 2.4]) : T.wallpaper(f[1], f[2], 'tiles');
  if (f[0] === 'tiles') t.repeat.set(w / 1.6, d / 1.6);
  return texMat(t, { roughness: 0.7 });
}
const paintMat = mat('#fdf6e8', { roughness: 0.9 });
const capMat = mat('#c98d55', { roughness: 0.7 });
let brickMat = null;
function outsideMat() {
  if (!brickMat) {
    const t = T.brick('#c9a46a', '#e8dcc0');
    t.repeat.set(1, 1);
    brickMat = texMat(t, { roughness: 0.95 });
  }
  return brickMat;
}

// A box whose texture is pinned to the world, so wallpaper and brick line up across pieces.
function wallBox(x0, x1, y0, y1, z0, z1, mats, tile = 2.4) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const along = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i);
    uv.setXY(i, along / tile, Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) / tile : p.getY(i) / tile);
  }
  const m = new THREE.Mesh(g, mats);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// Which room's wallpaper is on a side of a wall at this point.
function roomLook(floor, x, z) {
  for (const r of ROOMS) {
    if (r.floor !== floor) continue;
    for (const q of r.rects) if (x >= q[0] - 0.01 && x <= q[1] + 0.01 && z >= q[2] - 0.01 && z <= q[3] + 0.01) return r.name;
  }
  return null;
}

// One wall from WALLS, with its doorways, doors and windows.
function buildWall(group, w, floor) {
  const alongX = w.a[1] === w.b[1];
  const H = w.ext || !alongX ? WALL_H : CUT;
  const [p0, p1] = alongX ? [w.a[0], w.b[0]] : [w.a[1], w.b[1]];
  const c = alongX ? w.a[1] : w.a[0];
  const h = WALL_T / 2;
  // Where other walls meet this one: the wallpaper changes there.
  const cuts = WALLS.filter((o) => o !== w && o.floor === floor).flatMap((o) => [o.a, o.b])
    .filter((pt) => (alongX ? Math.abs(pt[1] - c) < 0.01 : Math.abs(pt[0] - c) < 0.01))
    .map((pt) => (alongX ? pt[0] : pt[1])).filter((v) => v > p0 + 0.01 && v < p1 - 0.01);
  // The two faces: BoxGeometry faces are +x, -x, +y, -y, +z, -z.
  const sideMat = (at, dx, dz) => {
    const name = alongX ? roomLook(floor, at, c + dz * 0.3) : roomLook(floor, c + dx * 0.3, at);
    if (!name) return w.ext ? outsideMat() : paintMat;
    return w.ext || H === WALL_H ? wallTex(name) : paintMat;
  };
  const matsAt = (at) => (alongX
    ? [paintMat, paintMat, capMat, paintMat, sideMat(at, 0, 1), sideMat(at, 0, -1)]
    : [sideMat(at, 1, 0), sideMat(at, -1, 0), capMat, paintMat, paintMat, paintMat]);
  const piece = (s0, s1, y0, y1) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
    const edges = [s0, ...cuts.filter((v) => v > s0 && v < s1).sort((u, v) => u - v), s1];
    for (let i = 0; i < edges.length - 1; i++) {
      const [e0, e1] = [edges[i], edges[i + 1]];
      const mats = matsAt((e0 + e1) / 2);
      group.add(alongX ? wallBox(e0, e1, y0, y1, c - h, c + h, mats) : wallBox(c - h, c + h, y0, y1, e0, e1, mats));
    }
  };
  const holes = [
    ...(w.open || []).map(([a, b]) => ({ a, b, y0: 0, y1: H === CUT ? H : DOOR_TOP, kind: 'open' })),
    ...(w.shut || []).map(([a, b]) => ({ a, b, y0: 0, y1: DOOR_TOP, kind: 'shut' })),
    ...(w.ext && alongX && c === BACK_Z ? WINDOWS.filter((q) => q.floor === floor && q.x > p0 && q.x < p1)
      .map((q) => ({ a: q.x - q.w / 2, b: q.x + q.w / 2, y0: q.y - q.h / 2, y1: q.y + q.h / 2, kind: 'window', q })) : []),
  ].filter((o) => !(o.kind === 'shut' && H === CUT)).sort((a, b) => a.a - b.a);
  let s = p0;
  for (const o of holes) {
    piece(s, o.a, 0, H);
    piece(o.a, o.b, 0, o.y0);
    piece(o.a, o.b, o.y1, H);
    s = o.b;
    if (o.kind === 'window') windowFrame(group, o.q);
  }
  piece(s, p1, 0, H);
}

function windowFrame(group, q) {
  const frame = mat('#fdf6e8');
  const z = BACK_Z + WALL_T / 2 + 0.01;
  group.add(mesh(new THREE.PlaneGeometry(q.w, q.h), glass, { pos: [q.x, q.y, BACK_Z], shadow: false }));
  group.add(box(frame, q.w + 0.2, 0.12, 0.12, [q.x, q.y + q.h / 2, z + 0.04], { r: 0.03 }));
  group.add(box(frame, q.w + 0.3, 0.12, 0.25, [q.x, q.y - q.h / 2, z + 0.08], { r: 0.03 }));
  for (const s of [-1, 1]) group.add(box(frame, 0.12, q.h, 0.12, [q.x + (s * q.w) / 2, q.y, z + 0.04], { r: 0.03 }));
  group.add(box(frame, 0.05, q.h, 0.05, [q.x, q.y, z + 0.03], { r: 0.02, shadow: false }));
}

// A window painted on an outside side wall (x = wallX), looking out at the bright morning.
let skyM = null;
function skyMat() {
  if (!skyM) {
    const t = T.sky();
    skyM = new THREE.MeshStandardMaterial({ map: t, emissive: '#fff2d0', emissiveMap: t, emissiveIntensity: 0.9, roughness: 0.2 });
  }
  return skyM;
}
function sideWindow(group, wallX, z, y, w, h, inward) {
  const x = wallX + inward * (WALL_T / 2 + 0.012);
  const rot = [0, inward > 0 ? Math.PI / 2 : -Math.PI / 2, 0];
  group.add(mesh(new THREE.PlaneGeometry(w, h), skyMat(), { pos: [x, y, z], rot, shadow: false }));
  const frame = mat('#fdf6e8');
  const fx = x + inward * 0.04;
  group.add(box(frame, 0.12, 0.12, w + 0.2, [fx, y + h / 2, z], { r: 0.03 }));
  group.add(box(frame, 0.25, 0.12, w + 0.3, [fx + inward * 0.04, y - h / 2, z], { r: 0.03 }));
  for (const s of [-1, 1]) group.add(box(frame, 0.12, h, 0.12, [fx, y, z + (s * w) / 2], { r: 0.03 }));
  group.add(box(frame, 0.05, h, 0.05, [fx, y, z], { r: 0.02, shadow: false }));
}

// Floors, walls and closets for one storey.
function shell(group, floor, floors) {
  for (const r of ROOMS.filter((q) => q.floor === floor)) {
    for (const q of r.rects) {
      const w = q[1] - q[0], d = q[3] - q[2];
      const f = mesh(new THREE.PlaneGeometry(w, d), floorMat(r.name, w, d), { rot: [-Math.PI / 2, 0, 0], pos: [(q[0] + q[1]) / 2, 0.001, (q[2] + q[3]) / 2], shadow: false });
      f.userData.floor = true;
      floors.push(f);
      group.add(f);
    }
  }
  // plain floor under the closets, stairs and corners
  const extra = CLOSETS.filter((c) => c.floor === floor).map((c) => c.r);
  if (floor === 0) extra.push(STAIRS.base);
  if (floor === 1) extra.push([6.0, 6.4, 4.9, 7.2]);
  for (const q of extra) {
    group.add(mesh(new THREE.PlaneGeometry(q[1] - q[0], q[3] - q[2]), mat('#b07a4a', { roughness: 0.8 }), { rot: [-Math.PI / 2, 0, 0], pos: [(q[0] + q[1]) / 2, 0.0005, (q[2] + q[3]) / 2], shadow: false }));
  }
  // Upstairs: the slab between the floors, seen at the cut-away front.
  if (floor === 1) {
    const hole = STAIRS.hole;
    for (const q of [[0, MAIN_W, BACK_Z, hole[2]], [0, hole[0], hole[2], FRONT_Z], [hole[1], MAIN_W, hole[2], FRONT_Z]]) {
      group.add(box('#e8dcc6', q[1] - q[0], 0.26, q[3] - q[2], [(q[0] + q[1]) / 2, -0.16, (q[2] + q[3]) / 2], { r: 0.02 }));
    }
  }
  for (const w of WALLS.filter((q) => q.floor === floor)) buildWall(group, w, floor);
  // Closets: tall cupboards with doors.
  for (const c of CLOSETS.filter((q) => q.floor === floor)) {
    const [x0, x1, z0, z1] = c.r;
    const hgt = 2.3;
    group.add(box('#f3e9d6', x1 - x0 - 0.06, hgt, z1 - z0 - 0.06, [(x0 + x1) / 2, hgt / 2, (z0 + z1) / 2], { r: 0.04 }));
    group.add(box('#e3d3b8', x1 - x0, 0.08, z1 - z0, [(x0 + x1) / 2, hgt + 0.04, (z0 + z1) / 2], { r: 0.02 }));
  }
}

export function buildHouse() {
  const house = new THREE.Group();
  const floors = [];
  const storeys = [new THREE.Group(), new THREE.Group()];
  storeys[1].position.y = FLOOR_H;
  house.add(...storeys);
  const [down, up] = storeys;

  // the foundation the house stands on
  house.add(box('#d8ccb4', MAIN_W + 0.5, 0.36, FRONT_Z - BACK_Z + 0.4, [MAIN_W / 2, -0.2, 0], { r: 0.06 }));
  house.add(box('#d8ccb4', HOUSE_W - MAIN_W + 0.3, 0.36, FRONT_Z - 0.8 + 0.2, [(MAIN_W + HOUSE_W) / 2 + 0.1, -0.2, (FRONT_Z + 0.8) / 2], { r: 0.06 }));

  shell(down, 0, floors);
  shell(up, 1, floors);

  const spots = {};
  const parts = { storeys };

  // == Downstairs ==============================================================
  // -- Living room: the couch under the back windows, the front door on the street side --
  {
    const couch = new THREE.Group();
    couch.position.set(4.2, 0, -6.45);
    couch.add(box('#7a4fa0', 2.8, 0.45, 0.95, [0, 0.25, 0], { r: 0.12 }));
    couch.add(box('#8e62b5', 2.8, 0.75, 0.3, [0, 0.75, -0.35], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#7a4fa0', 0.3, 0.7, 0.95, [s * 1.4, 0.4, 0], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#a07ac4', 1.2, 0.14, 0.75, [s * 0.62, 0.5, 0.05], { r: 0.07 }));
    down.add(couch);
    down.add(mesh(new THREE.CircleGeometry(1.5, 40), texMat(T.rug()), { rot: [-Math.PI / 2, 0, 0], pos: [4.2, 0.01, -4.1], scale: [1.3, 1, 1], shadow: false }));
    const ct = new THREE.Group();
    ct.position.set(4.2, 0, -4.2);
    ct.add(box('#d39565', 1.5, 0.08, 0.85, [0, 0.44, 0], { r: 0.04 }));
    for (const a of [-0.65, 0.65]) for (const b of [-0.34, 0.34]) ct.add(rod('#b5764a', 0.04, 0.42, [a, 0.21, b]));
    down.add(ct);
    // an armchair by the bay window
    const arm = new THREE.Group();
    arm.position.set(1.2, 0, -1.4);
    arm.rotation.y = Math.PI / 2;
    arm.add(box('#e0a458', 1.0, 0.45, 0.9, [0, 0.25, 0], { r: 0.12 }));
    arm.add(box('#e9b46a', 1.0, 0.7, 0.25, [0, 0.7, -0.33], { r: 0.12 }));
    down.add(arm);
    // floor lamp and plant
    down.add(rod('#333', 0.03, 1.6, [7.6, 0.8, -6.6]));
    down.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf70', emissiveIntensity: 0.8, side: THREE.DoubleSide }), { pos: [7.6, 1.7, -6.6] }));
    down.add(rod('#c96f4a', 0.22, 0.4, [0.7, 0.2, -6.6]));
    for (let i = 0; i < 6; i++) {
      down.add(ball('#4f9a4a', [0.12, 0.35, 0.06], [0.7 + Math.cos(i) * 0.12, 0.65, -6.6 + Math.sin(i) * 0.12], { rot: [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5], lo: true }));
    }
    // the bay window on the street side
    sideWindow(down, 0, -3.0, 1.7, 1.8, 1.5, 1);
    // the front door, with a little arched window
    const fd = new THREE.Group();
    fd.position.set(0.12, 0, 3.1);
    fd.add(box('#8a3b2a', 0.1, 2.3, 1.25, [0, 1.15, 0], { r: 0.04 }));
    fd.add(mesh(new THREE.CircleGeometry(0.28, 20, 0, Math.PI), skyMat(), { pos: [0.06, 1.75, 0], rot: [0, Math.PI / 2, 0], shadow: false }));
    fd.add(ball('#ffd23f', 0.07, [0.1, 1.1, -0.45], { mat: { metalness: 0.6, roughness: 0.3 } }));
    down.add(fd);
    down.add(box('#8a6a4a', 0.8, 0.03, 1.3, [0.6, 0.015, 3.1], { r: 0.015, shadow: false }));
  }

  // -- Dining room: the table, a sideboard, and glass doors out to the deck --
  {
    const table = new THREE.Group();
    table.position.set(12.8, 0, -3.2);
    table.add(box('#9c6a42', 2.8, 0.1, 1.3, [0, 0.78, 0], { r: 0.04 }));
    for (const a of [-1.2, 1.2]) for (const b of [-0.5, 0.5]) table.add(rod('#7a5236', 0.05, 0.76, [a, 0.38, b]));
    down.add(table);
    for (const [x, z, ry] of [[11.9, -4.3, 0], [13.7, -4.3, 0], [11.9, -2.1, Math.PI], [13.7, -2.1, Math.PI], [10.9, -3.2, Math.PI / 2], [14.7, -3.2, -Math.PI / 2]]) {
      const ch = new THREE.Group();
      ch.position.set(x, 0, z);
      ch.rotation.y = ry;
      ch.add(box('#c98d55', 0.5, 0.08, 0.5, [0, 0.48, 0], { r: 0.03 }));
      ch.add(box('#c98d55', 0.5, 0.6, 0.08, [0, 0.8, -0.22], { r: 0.03 }));
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) ch.add(rod('#7a5236', 0.03, 0.46, [a, 0.23, b]));
      down.add(ch);
    }
    down.add(box('#7a5236', 2.2, 0.9, 0.5, [12.8, 0.45, -6.8], { r: 0.05 }));
    down.add(ball('#f2f2f2', [0.18, 0.25, 0.18], [12.3, 1.12, -6.8]));
    for (let i = 0; i < 5; i++) down.add(ball(['#e85d5d', '#ffd23f', '#ff8fb1'][i % 3], 0.08, [12.3 + Math.cos(i * 1.3) * 0.1, 1.42 + (i % 2) * 0.06, -6.8 + Math.sin(i * 1.3) * 0.1], { lo: true }));
    // glass doors to the deck
    const fr = mat('#fdf6e8');
    for (const z of [-3.62, -2.08]) {
      down.add(box(fr, 0.08, 2.3, 1.5, [MAIN_W - 0.05, 1.15, z], { r: 0.02 }));
      down.add(mesh(new THREE.PlaneGeometry(1.2, 1.9), skyMat(), { pos: [MAIN_W - 0.1, 1.2, z], rot: [0, -Math.PI / 2, 0], shadow: false }));
    }
  }

  // -- Kitchen: counters along the back, the fridge in its nook, a table in the addition --
  {
    down.add(box('#7fd3e8', 4.8, 0.9, 0.8, [14.0, 0.45, 1.75], { r: 0.05 }));
    down.add(box('#fdf6e8', 4.9, 0.08, 0.9, [14.0, 0.92, 1.77], { r: 0.03 }));
    // the stove
    down.add(box('#e9eef2', 1.0, 0.9, 0.8, [14.9, 0.45, 1.75], { r: 0.04, mat: { metalness: 0.4, roughness: 0.35 } }));
    for (const [a, b] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) down.add(rod('#333', 0.12, 0.02, [14.9 + a, 0.92, 1.75 + b]));
    // the sink counter at the front
    down.add(box('#7fd3e8', 3.3, 0.9, 0.7, [14.75, 0.45, 6.75], { r: 0.05 }));
    down.add(box('#fdf6e8', 3.4, 0.08, 0.8, [14.75, 0.92, 6.75], { r: 0.03 }));
    down.add(box('#c9ced6', 1.2, 0.05, 0.5, [14.75, 0.95, 6.7], { r: 0.03, mat: { metalness: 0.7, roughness: 0.25 }, shadow: false }));
    down.add(rod('#c9ced6', 0.03, 0.35, [14.75, 1.12, 7.0], { mat: { metalness: 0.7, roughness: 0.25 } }));

    const fr = new THREE.Group();
    fr.position.set(9.05, 0, SPOTS.fridge.z);
    fr.rotation.y = Math.PI / 2;
    fr.add(box('#fbfbf8', 1.05, 2.3, 0.8, [0, 1.15, 0], { r: 0.1 }));
    fr.add(box('#dcdcd8', 1.0, 0.03, 0.02, [0, 1.45, 0.41], { r: 0.01, shadow: false }));
    fr.add(box('#9aa3ad', 0.06, 0.45, 0.06, [0.38, 1.8, 0.44], { r: 0.03 }));
    fr.add(box('#9aa3ad', 0.06, 0.6, 0.06, [0.38, 0.95, 0.44], { r: 0.03 }));
    for (const [c, x, y] of [['#e85d5d', -0.2, 1.9], ['#3d7fd9', 0.05, 1.7], ['#ffd23f', -0.25, 1.1]]) {
      fr.add(box(c, 0.2, 0.2, 0.03, [x, y, 0.41], { r: 0.02, shadow: false }));
    }
    spots.fridge = spotGroup('fridge', fr);
    down.add(spots.fridge);

    const fz = new THREE.Group();
    fz.position.set(SPOTS.freezer.x + 0.2, 0, SPOTS.freezer.z);
    fz.rotation.y = -Math.PI / 2;
    fz.add(box('#e9f4fb', 1.1, 0.9, 0.85, [0, 0.45, 0], { r: 0.08 }));
    fz.add(box('#bfe3f5', 1.14, 0.12, 0.89, [0, 0.9, 0], { r: 0.05 }));
    fz.add(mesh(new THREE.PlaneGeometry(0.6, 0.24), texMat(T.label('ICE', { bg: '#e9f4fb', fg: '#3d7fd9' })), { pos: [0, 0.55, 0.43], shadow: false }));
    spots.freezer = spotGroup('freezer', fz);
    down.add(spots.freezer);

    const table = new THREE.Group();
    table.position.set(19.1, 0, 3.6);
    table.add(rod('#d39565', 0.75, 0.08, [0, 0.78, 0]));
    table.add(rod('#b5764a', 0.08, 0.76, [0, 0.38, 0]));
    table.add(rod('#b5764a', 0.35, 0.04, [0, 0.02, 0]));
    down.add(table);
    for (const s of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(19.1, 0, 3.6 + s * 1.15);
      ch.add(box('#e85d5d', 0.5, 0.08, 0.5, [0, 0.48, 0], { r: 0.03 }));
      ch.add(box('#e85d5d', 0.5, 0.6, 0.08, [0, 0.8, s * 0.22], { r: 0.03 }));
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) ch.add(rod('#b5764a', 0.03, 0.46, [a, 0.23, b]));
      down.add(ch);
    }
    sideWindow(down, HOUSE_W, 3.6, 1.8, 1.4, 1.2, -1);
    // the back door of the addition
    down.add(box('#fdf6e8', 1.3, 2.3, 0.08, [18.8, 1.15, 0.85], { r: 0.03 }));
    down.add(mesh(new THREE.PlaneGeometry(0.8, 0.9), skyMat(), { pos: [18.8, 1.6, 0.9], shadow: false }));

    const toaster = new THREE.Group();
    toaster.position.set(SPOTS.toaster.x, 0.96, SPOTS.toaster.z);
    toaster.add(box('#c9ced6', 0.55, 0.36, 0.34, [0, 0.18, 0], { r: 0.1, mat: { metalness: 0.6, roughness: 0.3 } }));
    for (const s of [-1, 1]) toaster.add(box('#333', 0.2, 0.02, 0.06, [s * 0.12, 0.365, 0], { r: 0.01, shadow: false }));
    const lever = box('#333', 0.06, 0.06, 0.06, [0.3, 0.26, 0], { r: 0.02 });
    toaster.add(lever);
    const glow = mesh(new THREE.BoxGeometry(0.42, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: '#ff6a2a' }), { pos: [0, 0.37, 0], shadow: false });
    glow.visible = false;
    toaster.add(glow);
    parts.toasterGlow = glow;
    parts.toasterLever = lever;
    spots.toaster = spotGroup('toaster', toaster);
    down.add(spots.toaster);
  }

  // -- Front hall and the stairs: up toward the kitchen side, the basement steps under them --
  {
    const n = 12;
    const run = (STAIRS.x1 - STAIRS.x0) / n;
    const depth = STAIRS.z1 - STAIRS.z0;
    const zc = (STAIRS.z0 + STAIRS.z1) / 2;
    for (let i = 0; i < n; i++) {
      const h = ((i + 1) * FLOOR_H) / n;
      down.add(box('#c98d55', run + 0.01, h, depth, [STAIRS.x0 + run * (i + 0.5), h / 2, zc], { r: 0.02 }));
      down.add(box('#8a5a34', run + 0.02, 0.05, depth + 0.02, [STAIRS.x0 + run * (i + 0.5), h, zc], { r: 0.01, shadow: false }));
    }
    // banister along the room side of the stairs
    const len = Math.hypot(STAIRS.x1 - STAIRS.x0, FLOOR_H);
    const rail = box('#fdf6e8', len, 0.08, 0.08, [0, 0, 0], { r: 0.03 });
    rail.position.set((STAIRS.x0 + STAIRS.x1) / 2, FLOOR_H / 2 + 0.85, STAIRS.z0 - 0.05);
    rail.rotation.z = Math.atan2(FLOOR_H, STAIRS.x1 - STAIRS.x0);
    down.add(rail);
    for (let i = 1; i < n; i += 2) {
      const x = STAIRS.x0 + run * (i + 0.5);
      const h = ((i + 1) * FLOOR_H) / n;
      down.add(rod('#fdf6e8', 0.025, 0.85, [x, h + 0.42, STAIRS.z0 - 0.05]));
    }
    down.add(rod('#b5764a', 0.07, 1.0, [STAIRS.x0 - 0.05, 0.5, STAIRS.z0 - 0.05]));
    // the basement steps, going down into the dark
    down.add(box('#3a2c22', 11.5 - STAIRS.x1 - 0.1, 0.02, 2.2, [(11.5 + STAIRS.x1) / 2, 0.012, 5.95], { r: 0.01, shadow: false }));
    down.add(box('#c95b7a', 1.6, 0.03, 1.4, [4.4, 0.015, 5.95], { r: 0.015, shadow: false }));
    // coat hooks on the closet
    for (let i = 0; i < 3; i++) down.add(rod('#c98d55', 0.03, 0.2, [2.95, 1.7, 5.4 + i * 0.5], { rot: [0, 0, Math.PI / 2] }));
    down.add(box('#e85d5d', 0.12, 0.7, 0.4, [3.02, 1.3, 5.4], { r: 0.1 }));
  }

  // == Upstairs ================================================================
  // -- Our bedroom: the bunk bed by the window, the dresser, the laundry pile --
  {
    const bed = new THREE.Group();
    bed.position.set(16.35, 0, 2.6);
    bed.rotation.y = Math.PI / 2;
    for (const sx of [-1.05, 1.05]) for (const sz of [-0.55, 0.55]) bed.add(box('#c98d55', 0.14, 2.6, 0.14, [sx, 1.3, sz], { r: 0.04 }));
    for (const [y, blanket] of [[0.45, '#e85d5d'], [1.65, '#3d7fd9']]) {
      bed.add(box('#c98d55', 2.3, 0.14, 1.2, [0, y - 0.05, 0], { r: 0.04 }));
      bed.add(box('#fdfdf6', 2.1, 0.16, 1.05, [0, y + 0.08, 0], { r: 0.07 }));
      bed.add(box(blanket, 1.5, 0.08, 1.1, [-0.3, y + 0.17, 0], { r: 0.04 }));
      bed.add(box('#ffffff', 0.45, 0.14, 0.7, [0.78, y + 0.22, 0], { r: 0.07 }));
    }
    bed.add(box('#c98d55', 2.3, 0.14, 0.1, [0, 2.0, -0.55], { r: 0.04 }));
    for (let i = 0; i < 4; i++) bed.add(box('#c98d55', 0.5, 0.06, 0.08, [-0.85, 0.5 + i * 0.35, -0.62], { r: 0.02 }));
    up.add(bed);

    const dresser = new THREE.Group();
    dresser.position.set(SPOTS.dresser.x, 0, 1.25);
    dresser.add(box('#b5764a', 1.5, 1.15, 0.7, [0, 0.6, 0], { r: 0.06 }));
    for (let i = 0; i < 3; i++) {
      dresser.add(box('#d39565', 1.32, 0.3, 0.06, [0, 0.27 + i * 0.35, 0.36], { r: 0.04 }));
      dresser.add(ball('#ffd23f', 0.05, [0, 0.27 + i * 0.35, 0.41], { mat: { metalness: 0.5, roughness: 0.3 } }));
    }
    dresser.add(box('#3d7fd9', 0.3, 0.4, 0.3, [-0.45, 1.38, 0], { r: 0.12 }));
    dresser.add(ball('#ffd23f', 0.13, [0.45, 1.32, 0], { mat: { emissive: '#ffb800', emissiveIntensity: 0.3 } }));
    spots.dresser = spotGroup('dresser', dresser);
    up.add(spots.dresser);

    const pile = new THREE.Group();
    pile.position.set(SPOTS.laundry.x, 0, SPOTS.laundry.z);
    const cloth = ['#3d7fd9', '#e85d5d', '#6cc070', '#ffffff', '#ffd23f', '#c78ad9', '#f27b2c', '#7fd3e8'];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, rr = 0.15 + (i % 5) * 0.12;
      pile.add(ball(cloth[i % cloth.length], [0.32, 0.13, 0.24], [Math.cos(a) * rr, 0.1 + (i / 16) * 0.55 * (1 - rr), Math.sin(a) * rr * 0.6], { rot: [0, a, 0.2 * Math.sin(i)], lo: true }));
    }
    spots.laundry = spotGroup('laundry', pile);
    parts.laundryPieces = [...pile.children];
    up.add(spots.laundry);
    up.add(mesh(new THREE.CircleGeometry(1.1, 32), texMat(T.rug()), { rot: [-Math.PI / 2, 0, 0], pos: [14.2, 0.01, 4.6], shadow: false }));
    sideWindow(up, MAIN_W, 5.3, 1.8, 1.2, 1.2, -1);
    // a little desk by the front
    up.add(box('#d39565', 1.4, 0.08, 0.7, [13.0, 0.75, 6.5], { r: 0.03 }));
    for (const a of [-0.6, 0.6]) up.add(box('#b5764a', 0.06, 0.74, 0.6, [13.0 + a, 0.37, 6.5], { r: 0.02 }));
  }

  // -- Upstairs hall: the stairwell, a clock, and Jinu's door --
  {
    const [h0, h1, hz0] = STAIRS.hole;
    up.add(box('#fdf6e8', h1 - h0, 0.08, 0.08, [(h0 + h1) / 2, 0.9, hz0], { r: 0.03 }));
    for (let x = h0 + 0.3; x < h1; x += 0.45) up.add(rod('#fdf6e8', 0.025, 0.9, [x, 0.45, hz0]));
    up.add(rod('#b5764a', 0.07, 1.0, [h1, 0.5, hz0]));
    up.add(rod('#b5764a', 0.07, 1.0, [h0, 0.5, hz0]));
    up.add(box('#c95b7a', 1.0, 0.03, 1.6, [7.2, 0.015, 3.6], { r: 0.015, shadow: false }));

    // the clock on the hall closet
    up.add(mesh(new THREE.CircleGeometry(0.36, 32), texMat(T.clockFace()), { pos: [8.8, 1.85, 1.84], shadow: false }));
    up.add(mesh(new THREE.TorusGeometry(0.37, 0.05, 8, 32), mat('#3d7fd9'), { pos: [8.8, 1.85, 1.84] }));

    // Jinu's door, on the wall between the hall and the bathroom
    const dx = SPOTS.door.x;
    const d0 = 3.15, d1 = 4.65;
    for (const z of [d0, d1]) up.add(box('#fdf6e8', 0.16, 2.45, 0.12, [dx + 0.06, 1.22, z], { r: 0.04 }));
    up.add(box('#fdf6e8', 0.16, 0.14, d1 - d0 + 0.12, [dx + 0.06, DOOR_TOP + 0.05, (d0 + d1) / 2], { r: 0.04 }));
    const hinge = new THREE.Group();
    hinge.position.set(dx + 0.06, 0, d0 + 0.08);
    hinge.rotation.y = -Math.PI / 2;
    const panel = new THREE.Group();
    panel.add(box('#b5764a', 1.32, 2.3, 0.09, [0.66, 1.16, 0], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.8, 0.05, [0.66, 1.65, -0.05], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.8, 0.05, [0.66, 0.65, -0.05], { r: 0.03 }));
    panel.add(ball('#ffd23f', 0.07, [1.15, 1.1, -0.09], { mat: { metalness: 0.6, roughness: 0.3 } }));
    panel.add(mesh(new THREE.PlaneGeometry(0.6, 0.22), texMat(T.label('BATH', { bg: '#7fd3e8', fg: '#1b3d5c' })), { pos: [0.66, 2.0, -0.08], rot: [0, Math.PI, 0], shadow: false }));
    // a light strip under the door: someone is in there!
    panel.add(mesh(new THREE.PlaneGeometry(1.1, 0.04), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), { pos: [0.66, 0.03, -0.06], rot: [0, Math.PI, 0], shadow: false }));
    hinge.add(panel);
    const doorWrap = new THREE.Group();
    doorWrap.add(hinge);
    spots.door = spotGroup('door', doorWrap);
    parts.doorHinge = hinge;
    up.add(spots.door);
  }

  // -- Bathroom: Jinu is locked in, getting ready --
  {
    const tub = new THREE.Group();
    tub.position.set(4.4, 0, 3.15);
    tub.add(box('#ffffff', 2.4, 0.7, 1.1, [0, 0.35, 0], { r: 0.2 }));
    tub.add(box('#bfe9f5', 2.1, 0.05, 0.85, [0, 0.62, 0], { r: 0.02, shadow: false }));
    tub.add(rod('#c9ced6', 0.04, 0.3, [-1.0, 0.85, -0.3], { mat: { metalness: 0.6, roughness: 0.3 } }));
    for (let i = 0; i < 5; i++) tub.add(ball('#ffffff', 0.12 + (i % 2) * 0.05, [-0.6 + i * 0.3, 0.68, (i % 3) * 0.15 - 0.15], { lo: true, shadow: false }));
    tub.add(ball('#ffd23f', [0.12, 0.1, 0.1], [0.5, 0.72, 0.1]));
    up.add(tub);
    const sink = new THREE.Group();
    sink.position.set(3.25, 0, 5.6);
    sink.rotation.y = Math.PI / 2;
    sink.add(box('#fdf6e8', 0.9, 0.85, 0.6, [0, 0.43, 0], { r: 0.06 }));
    sink.add(box('#ffffff', 0.7, 0.08, 0.5, [0, 0.88, 0.02], { r: 0.04 }));
    sink.add(box('#c9ced6', 0.6, 0.8, 0.05, [0, 1.75, -0.22], { r: 0.03, mat: { metalness: 0.8, roughness: 0.1 } }));
    sink.add(rod('#3d7fd9', 0.03, 0.18, [0.25, 1.0, 0.05]));
    sink.add(rod('#6cc070', 0.03, 0.18, [0.32, 1.0, 0.05]));
    up.add(sink);
    const loo = new THREE.Group();
    loo.position.set(5.4, 0, 6.6);
    loo.rotation.y = Math.PI;
    loo.add(rod('#ffffff', 0.25, 0.42, [0, 0.21, 0.15]));
    loo.add(box('#ffffff', 0.55, 0.6, 0.25, [0, 0.6, -0.15], { r: 0.06 }));
    loo.add(rod('#ffffff', 0.27, 0.05, [0, 0.44, 0.15]));
    up.add(loo);
    up.add(box('#7fd3e8', 1.4, 0.03, 0.9, [4.4, 0.015, 4.8], { r: 0.015, shadow: false }));
  }

  // -- The big bathroom, Mom and Dad's room, the guest room --
  {
    const loo = new THREE.Group();
    loo.position.set(0.45, 0, 4.4);
    loo.rotation.y = Math.PI / 2;
    loo.add(rod('#ffffff', 0.25, 0.42, [0, 0.21, 0.15]));
    loo.add(box('#ffffff', 0.55, 0.6, 0.25, [0, 0.6, -0.15], { r: 0.06 }));
    up.add(loo);
    up.add(box('#fdf6e8', 0.6, 0.85, 0.9, [0.45, 0.43, 3.2], { r: 0.06 }));
    up.add(box('#d8eef3', 2.4, 0.08, 1.6, [1.4, 0.05, 6.3], { r: 0.03 }));
    up.add(box('#e6f4ff', 0.05, 2.0, 1.6, [2.6, 1.0, 6.3], { r: 0.01, mat: { transparent: true, opacity: 0.35 }, shadow: false }));
    sideWindow(up, 0, 4.6, 1.9, 0.9, 0.8, 1);

    const big = new THREE.Group();
    big.position.set(4.0, 0, -5.6);
    big.add(box('#c98d55', 2.6, 1.1, 0.14, [0, 0.55, -1.25], { r: 0.05 }));
    big.add(box('#c98d55', 2.5, 0.3, 2.4, [0, 0.2, 0], { r: 0.05 }));
    big.add(box('#fdfdf6', 2.4, 0.22, 2.3, [0, 0.45, 0], { r: 0.09 }));
    big.add(box('#7aa0d9', 2.45, 0.1, 1.5, [0, 0.58, 0.4], { r: 0.05 }));
    for (const s of [-1, 1]) big.add(box('#ffffff', 0.9, 0.16, 0.5, [s * 0.6, 0.62, -0.85], { r: 0.08 }));
    for (const s of [-1, 1]) big.add(box('#b5764a', 0.6, 0.6, 0.5, [s * 1.7, 0.3, -1.0], { r: 0.05 }));
    up.add(big);
    up.add(mesh(new THREE.CircleGeometry(1.3, 32), texMat(T.rug()), { rot: [-Math.PI / 2, 0, 0], pos: [4.0, 0.01, -2.9], shadow: false }));
    sideWindow(up, 0, -3.0, 1.8, 1.3, 1.3, 1);
    sideWindow(up, 0, -0.2, 1.8, 1.0, 1.2, 1);

    const guest = new THREE.Group();
    guest.position.set(14.6, 0, -5.4);
    guest.add(box('#e0a458', 2.0, 0.9, 0.14, [0, 0.45, -1.15], { r: 0.05 }));
    guest.add(box('#fdfdf6', 1.9, 0.4, 2.2, [0, 0.25, 0], { r: 0.08 }));
    guest.add(box('#e6a0b8', 1.95, 0.1, 1.4, [0, 0.47, 0.35], { r: 0.05 }));
    guest.add(box('#ffffff', 0.9, 0.16, 0.45, [0, 0.52, -0.75], { r: 0.08 }));
    up.add(guest);
    up.add(box('#b5764a', 1.3, 1.0, 0.55, [10.0, 0.5, -6.8], { r: 0.05 }));
    sideWindow(up, MAIN_W, -3.4, 1.8, 1.3, 1.3, -1);
  }

  // -- the roof over the kitchen addition (part of the upstairs, so it hides with it) --
  {
    const w = HOUSE_W - MAIN_W + 0.4, d = FRONT_Z - 0.8 + 0.4;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), mat('#5b5f6b', { roughness: 0.9 }));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w, 1.1, d);
    roof.position.set((MAIN_W + HOUSE_W) / 2, 0.55 - (FLOOR_H - WALL_H), (FRONT_Z + 0.8) / 2);
    roof.castShadow = true;
    roof.receiveShadow = true;
    up.add(roof);
  }

  return { house, floors, spots, parts };
}
