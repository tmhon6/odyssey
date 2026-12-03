// The house for Level 1, after the family's floor plans, simplified: two floors seen
// from the front like a dollhouse. Downstairs: kitchen, hall with the stairs, living
// room with the front door. Upstairs: Minu and Jinu's bedroom, the hall, the bathroom.
import * as THREE from 'three/webgpu';
import { mat, texMat, mesh, box, ball, rod } from '../models.js';
import * as T from '../textures.js';
import { ROOMS, HOUSE_W, BACK_Z, DOOR, SPOTS, STAIRS, FLOOR_H } from './logic.js';

export const WALL_H = 3.1;
const WALL_T = 0.2;
const FRONT_Z = 3;
const LOW = 0.9;                                  // the low front part of the side walls
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

// An invisible box that marks something (kept from tap controls; also handy for picking).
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

// Real openings in the back walls, so the low morning sun pours in.
export const WINDOWS = [
  { floor: 0, x: 6.7, y: 1.95, w: 1.6, h: 1.2 },
  { floor: 0, x: 18.4, y: 1.75, w: 2.0, h: 1.3 },
  { floor: 1, x: 7.0, y: 1.8, w: 1.4, h: 1.2 },
  { floor: 1, x: 12.1, y: 1.85, w: 1.0, h: 1.1 },
  { floor: 1, x: 19.4, y: 2.1, w: 1.0, h: 0.8 },
];
const glass = new THREE.MeshStandardMaterial({ color: '#e6f4ff', transparent: true, opacity: 0.12, roughness: 0.05, metalness: 0, depthWrite: false });

// One piece of a back wall, with the wallpaper lined up across the pieces.
function wallPiece(group, x0, x1, y0, y1, roomX0, roomW, wm) {
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, WALL_T);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, BACK_Z);
  const p = g.attributes.position, uvs = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uvs.setXY(i, (p.getX(i) - roomX0) / roomW, p.getY(i) / WALL_H);
  const m = new THREE.Mesh(g, wm);
  m.castShadow = true;
  m.receiveShadow = true;
  group.add(m);
}

function backWall(group, floor, r, wm) {
  const w = r.x1 - r.x0;
  const holes = WINDOWS.filter((h) => h.floor === floor && h.x > r.x0 && h.x < r.x1).sort((a, b) => a.x - b.x);
  let x = r.x0;
  for (const h of holes) {
    const a = h.x - h.w / 2, b = h.x + h.w / 2;
    wallPiece(group, x, a, 0, WALL_H, r.x0, w, wm);
    wallPiece(group, a, b, 0, h.y - h.h / 2, r.x0, w, wm);
    wallPiece(group, a, b, h.y + h.h / 2, WALL_H, r.x0, w, wm);
    x = b;
  }
  wallPiece(group, x, r.x1, 0, WALL_H, r.x0, w, wm);
}

function windowOn(group, x, y, w, h) {
  const frame = mat('#fdf6e8');
  const z = BACK_Z + WALL_T / 2 + 0.01;
  group.add(mesh(new THREE.PlaneGeometry(w, h), glass, { pos: [x, y, BACK_Z], shadow: false }));
  group.add(box(frame, w + 0.2, 0.12, 0.12, [x, y + h / 2, z + 0.04], { r: 0.03 }));
  group.add(box(frame, w + 0.3, 0.12, 0.25, [x, y - h / 2, z + 0.08], { r: 0.03 }));
  for (const s of [-1, 1]) group.add(box(frame, 0.12, h, 0.12, [x + (s * w) / 2, y, z + 0.04], { r: 0.03 }));
  group.add(box(frame, 0.05, h, 0.05, [x, y, z + 0.03], { r: 0.02, shadow: false }));
  for (const s of [-1, 1]) group.add(box('#f7c6c7', 0.3, h + 0.3, 0.06, [x + s * (w / 2 + 0.22), y - 0.05, z + 0.1], { r: 0.03 }));
}

const LOOKS = {
  Kitchen: { wall: () => T.wallpaper('#f5ecd0', '#ded2b0', 'tiles'), floor: () => T.wallpaper('#e9e4d8', '#c9c0ac', 'tiles') },
  'Downstairs hall': { wall: () => T.wallpaper('#e9b27c', '#f2c697', 'stripes'), floor: () => T.floorboards('#b07a4a', [1.4, 1.5]) },
  'Living room': { wall: () => T.wallpaper('#86b59a', '#9cc7ad', 'dots'), floor: () => T.floorboards('#a5734a', [2, 1.5]) },
  Bedroom: { wall: () => T.wallpaper('#2f4a7a', '#4b679b', 'stars'), floor: null, color: '#8f6a9e' },
  'Upstairs hall': { wall: () => T.wallpaper('#e9b27c', '#f2c697', 'stripes'), floor: () => T.floorboards('#b07a4a', [1.6, 1.5]) },
  Bathroom: { wall: () => T.wallpaper('#cfeef5', '#b5e0ea', 'tiles'), floor: null, color: '#d9eef2' },
};

// Floors, back walls and side walls for one storey.
function shell(group, floor, floors) {
  const sideMat = mat('#fdf6e8', { roughness: 0.9 });
  const rooms = ROOMS.filter((r) => r.floor === floor);
  for (const r of rooms) {
    const w = r.x1 - r.x0, cx = (r.x0 + r.x1) / 2;
    const L = LOOKS[r.name];
    const fm = L.floor ? texMat(L.floor(), { roughness: 0.7 }) : mat(L.color, { roughness: 0.95 });
    // Upstairs, the hall floor stops at the stairwell.
    const parts = r.name === 'Upstairs hall'
      ? [[r.x0, STAIRS.x1, STAIRS.holeZ, FRONT_Z], [STAIRS.x1, r.x1, BACK_Z, FRONT_Z]]
      : [[r.x0, r.x1, BACK_Z, FRONT_Z]];
    for (const [a, b, z0, z1] of parts) {
      const f = mesh(new THREE.PlaneGeometry(b - a, z1 - z0), fm, { rot: [-Math.PI / 2, 0, 0], pos: [(a + b) / 2, 0.001, (z0 + z1) / 2], shadow: false });
      f.userData.floor = true;
      floors.push(f);
      group.add(f);
      if (floor === 1) {
        // the slab between the floors, seen from the front
        group.add(box('#e8dcc6', b - a, 0.26, z1 - z0, [(a + b) / 2, -0.13, (z0 + z1) / 2], { r: 0.02 }));
      }
    }
    const wm = texMat(L.wall(), { roughness: 0.9 });
    backWall(group, floor, r, wm);
    group.add(box('#fdf6e8', w, 0.18, 0.06, [cx, 0.09, BACK_Z + 0.13], { r: 0.02, shadow: false }));
  }
  // Inside walls with doorways near the front, and the two outside walls.
  const a = DOOR.z - DOOR.half, b = DOOR.z + DOOR.half;
  const xs = [0, ...rooms.map((r) => r.x1)];
  xs.forEach((x, i) => {
    const outer = i === 0 || i === xs.length - 1;
    const closed = !outer && (!rooms[i - 1].open || !rooms[i].open);
    if (closed) {
      // the bathroom wall: tall all the way, with Jinu's door
      const d0 = SPOTS.door.z - 0.7, d1 = SPOTS.door.z + 0.7;
      group.add(box(sideMat, WALL_T, WALL_H, d0 - BACK_Z, [x, WALL_H / 2, (d0 + BACK_Z) / 2], { r: 0.04 }));
      group.add(box(sideMat, WALL_T, WALL_H, 0.4, [x, WALL_H / 2, d1 + 0.2], { r: 0.04 }));
      group.add(box(sideMat, WALL_T, LOW, FRONT_Z - d1 - 0.4, [x, LOW / 2, (FRONT_Z + d1 + 0.4) / 2], { r: 0.04 }));
      group.add(box(sideMat, WALL_T, WALL_H - 2.45, d1 - d0, [x, 2.45 + (WALL_H - 2.45) / 2, SPOTS.door.z], { r: 0.04 }));
      return;
    }
    const back = outer ? a : a;
    group.add(box(sideMat, WALL_T, WALL_H, back - BACK_Z, [x, WALL_H / 2, (back + BACK_Z) / 2], { r: 0.04 }));
    // The front part is only a low wall, so the camera can see into each room.
    group.add(box(sideMat, WALL_T, LOW, FRONT_Z - (outer ? a : b), [x, LOW / 2, (FRONT_Z + (outer ? a : b)) / 2], { r: 0.04 }));
  });
}

export function buildHouse() {
  const house = new THREE.Group();
  const floors = [];
  const storeys = [new THREE.Group(), new THREE.Group()];
  storeys[1].position.y = FLOOR_H;
  house.add(...storeys);
  const [down, up] = storeys;

  house.add(box('#e8dcc6', HOUSE_W + 0.6, 0.3, FRONT_Z - BACK_Z + 0.4, [HOUSE_W / 2, -0.16, 0], { r: 0.08 }));
  // a path from the front door
  house.add(box('#d8cbb2', 1.6, 0.04, 6, [HOUSE_W + 1.5, -0.3, 0.6], { r: 0.02, shadow: false }));

  shell(down, 0, floors);
  shell(up, 1, floors);

  const spots = {};
  const parts = { storeys };

  // == Downstairs ==============================================================
  // -- Kitchen --
  {
    const fz = new THREE.Group();
    fz.position.set(SPOTS.freezer.x, 0, -2.35);
    fz.add(box('#e9f4fb', 1.1, 0.9, 0.85, [0, 0.45, 0], { r: 0.08 }));
    fz.add(box('#bfe3f5', 1.14, 0.12, 0.89, [0, 0.9, 0], { r: 0.05 }));
    fz.add(mesh(new THREE.PlaneGeometry(0.6, 0.24), texMat(T.label('ICE', { bg: '#e9f4fb', fg: '#3d7fd9' })), { pos: [0, 0.55, 0.43], shadow: false }));
    spots.freezer = spotGroup('freezer', fz);
    down.add(spots.freezer);

    const fr = new THREE.Group();
    fr.position.set(SPOTS.fridge.x, 0, -2.45);
    fr.add(box('#fbfbf8', 1.05, 2.3, 0.8, [0, 1.15, 0], { r: 0.1 }));
    fr.add(box('#dcdcd8', 1.0, 0.03, 0.02, [0, 1.45, 0.41], { r: 0.01, shadow: false }));
    fr.add(box('#9aa3ad', 0.06, 0.45, 0.06, [0.38, 1.8, 0.44], { r: 0.03 }));
    fr.add(box('#9aa3ad', 0.06, 0.6, 0.06, [0.38, 0.95, 0.44], { r: 0.03 }));
    for (const [c, x, y] of [['#e85d5d', -0.2, 1.9], ['#3d7fd9', 0.05, 1.7], ['#ffd23f', -0.25, 1.1]]) {
      fr.add(box(c, 0.2, 0.2, 0.03, [x, y, 0.41], { r: 0.02, shadow: false }));
    }
    spots.fridge = spotGroup('fridge', fr);
    down.add(spots.fridge);

    const table = new THREE.Group();
    table.position.set(4.2, 0, 0.5);
    table.add(rod('#d39565', 0.75, 0.08, [0, 0.78, 0]));
    table.add(rod('#b5764a', 0.08, 0.76, [0, 0.38, 0]));
    table.add(rod('#b5764a', 0.35, 0.04, [0, 0.02, 0]));
    down.add(table);
    for (const s of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(4.2 + s * 1.15, 0, 0.5);
      ch.add(box('#e85d5d', 0.5, 0.08, 0.5, [0, 0.48, 0], { r: 0.03 }));
      ch.add(box('#e85d5d', 0.08, 0.6, 0.5, [s * 0.22, 0.8, 0], { r: 0.03 }));
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) ch.add(rod('#b5764a', 0.03, 0.46, [a, 0.23, b]));
      down.add(ch);
    }

    down.add(box('#7fd3e8', 2.5, 0.9, 0.85, [6.7, 0.45, -2.5], { r: 0.05 }));
    down.add(box('#fdf6e8', 2.6, 0.08, 0.95, [6.7, 0.92, -2.48], { r: 0.03 }));
    const toaster = new THREE.Group();
    toaster.position.set(SPOTS.toaster.x, 0.96, -2.5);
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
    windowOn(down, 6.7, 1.95, 1.6, 1.2);
  }

  // -- Downstairs hall and the stairs --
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
    // banister along the front of the stairs
    const len = Math.hypot(STAIRS.x1 - STAIRS.x0, FLOOR_H);
    const rail = box('#fdf6e8', len, 0.08, 0.08, [0, 0, 0], { r: 0.03 });
    rail.position.set((STAIRS.x0 + STAIRS.x1) / 2, FLOOR_H / 2 + 0.85, STAIRS.z1 + 0.05);
    rail.rotation.z = Math.atan2(FLOOR_H, STAIRS.x1 - STAIRS.x0);
    down.add(rail);
    for (let i = 1; i < n; i += 2) {
      const x = STAIRS.x0 + run * (i + 0.5);
      const h = ((i + 1) * FLOOR_H) / n;
      down.add(rod('#fdf6e8', 0.025, 0.85, [x, h + 0.42, STAIRS.z1 + 0.05]));
    }
    down.add(rod('#b5764a', 0.07, 1.0, [STAIRS.x0 + 0.05, 0.5, STAIRS.z1 + 0.05]));
    down.add(box('#c95b7a', 1.0, 0.03, 0.8, [8.8, 0.015, -1.95], { r: 0.015, shadow: false }));
    down.add(box('#e9b27c', 0.6, 0.45, 0.05, [10.8, 2.6, BACK_Z + 0.13], { r: 0.02 }));
  }

  // -- Living room and the front door --
  {
    const couch = new THREE.Group();
    couch.position.set(16, 0, -2.3);
    couch.add(box('#7a4fa0', 2.6, 0.45, 0.95, [0, 0.25, 0], { r: 0.12 }));
    couch.add(box('#8e62b5', 2.6, 0.75, 0.3, [0, 0.75, -0.35], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#7a4fa0', 0.3, 0.7, 0.95, [s * 1.3, 0.4, 0], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#a07ac4', 1.1, 0.14, 0.75, [s * 0.58, 0.5, 0.05], { r: 0.07 }));
    down.add(couch);

    const ct = new THREE.Group();
    ct.position.set(18.4, 0, 0.2);
    ct.add(box('#d39565', 1.4, 0.08, 0.8, [0, 0.44, 0], { r: 0.04 }));
    for (const a of [-0.6, 0.6]) for (const b of [-0.32, 0.32]) ct.add(rod('#b5764a', 0.04, 0.42, [a, 0.21, b]));
    down.add(ct);

    // the front door, on the right-hand outside wall
    const fd = new THREE.Group();
    fd.position.set(HOUSE_W - WALL_T / 2 - 0.05, 0, -0.95);
    fd.add(box('#3d7fd9', 0.1, 2.4, 1.3, [0, 1.2, 0], { r: 0.04 }));
    fd.add(mesh(new THREE.PlaneGeometry(0.5, 0.6), new THREE.MeshBasicMaterial({ map: T.sky() }), { pos: [-0.06, 1.85, 0], rot: [0, -Math.PI / 2, 0], shadow: false }));
    fd.add(ball('#ffd23f', 0.07, [-0.1, 1.1, 0.45], { mat: { metalness: 0.6, roughness: 0.3 } }));
    down.add(fd);
    down.add(box('#8a6a4a', 0.8, 0.03, 1.4, [HOUSE_W - 0.6, 0.015, -0.95], { r: 0.015, shadow: false }));
    down.add(rod('#333', 0.03, 1.6, [14.0, 0.8, -2.5]));
    down.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf70', emissiveIntensity: 0.8, side: THREE.DoubleSide }), { pos: [14.0, 1.7, -2.5] }));
    down.add(rod('#c96f4a', 0.22, 0.4, [20.3, 0.2, -2.5]));
    for (let i = 0; i < 6; i++) {
      down.add(ball('#4f9a4a', [0.12, 0.35, 0.06], [20.3 + Math.cos(i) * 0.12, 0.65, -2.5 + Math.sin(i) * 0.12], { rot: [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5], lo: true }));
    }
    windowOn(down, 18.4, 1.75, 2.0, 1.3);
  }

  // == Upstairs ================================================================
  // -- Bedroom --
  {
    const bed = new THREE.Group();
    bed.position.set(1.9, 0, -2.05);
    for (const sx of [-1.05, 1.05]) for (const sz of [-0.55, 0.55]) bed.add(box('#c98d55', 0.14, 2.6, 0.14, [sx, 1.3, sz], { r: 0.04 }));
    for (const [y, blanket] of [[0.45, '#e85d5d'], [1.65, '#3d7fd9']]) {
      bed.add(box('#c98d55', 2.3, 0.14, 1.2, [0, y - 0.05, 0], { r: 0.04 }));
      bed.add(box('#fdfdf6', 2.1, 0.16, 1.05, [0, y + 0.08, 0], { r: 0.07 }));
      bed.add(box(blanket, 1.5, 0.08, 1.1, [0.3, y + 0.17, 0], { r: 0.04 }));
      bed.add(box('#ffffff', 0.45, 0.14, 0.7, [-0.78, y + 0.22, 0], { r: 0.07 }));
    }
    bed.add(box('#c98d55', 2.3, 0.14, 0.1, [0, 2.0, 0.55], { r: 0.04 }));
    for (let i = 0; i < 4; i++) bed.add(box('#c98d55', 0.5, 0.06, 0.08, [0.85, 0.5 + i * 0.35, 0.62], { r: 0.02 }));
    up.add(bed);

    const dresser = new THREE.Group();
    dresser.position.set(SPOTS.dresser.x, 0, -2.5);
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

    windowOn(up, 7.0, 1.8, 1.4, 1.2);
    windowOn(up, 12.1, 1.85, 1.0, 1.1);
    up.add(mesh(new THREE.CircleGeometry(1.1, 32), texMat(T.rug()), { rot: [-Math.PI / 2, 0, 0], pos: [3.6, 0.01, 0.6], shadow: false }));
  }

  // -- Upstairs hall: the stairwell, and Jinu's door --
  {
    const z = BACK_Z + WALL_T / 2;
    // railing around the stairwell
    up.add(box('#fdf6e8', STAIRS.x1 - 8, 0.08, 0.08, [(8 + STAIRS.x1) / 2, 0.9, STAIRS.holeZ], { r: 0.03 }));
    for (let x = 8.4; x < STAIRS.x1; x += 0.5) up.add(rod('#fdf6e8', 0.025, 0.9, [x, 0.45, STAIRS.holeZ]));
    up.add(rod('#b5764a', 0.07, 1.0, [STAIRS.x1, 0.5, STAIRS.holeZ]));
    up.add(box('#c95b7a', 1.0, 0.03, 1.2, [13.65, 0.015, -1.95], { r: 0.015, shadow: false }));

    up.add(mesh(new THREE.CircleGeometry(0.42, 32), texMat(T.clockFace()), { pos: [10.4, 2.2, z + 0.03], shadow: false }));
    up.add(mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 32), mat('#3d7fd9'), { pos: [10.4, 2.2, z + 0.03] }));
    for (let i = 0; i < 2; i++) up.add(rod('#c98d55', 0.03, 0.2, [13.8 + i * 0.5, 1.9, z + 0.1], { rot: [Math.PI / 2, 0, 0] }));
    up.add(box('#e85d5d', 0.4, 0.7, 0.12, [13.8, 1.5, z + 0.2], { r: 0.1 }));

    // Jinu's door, on the wall between the hall and the bathroom
    const dx = SPOTS.door.x + 0.04;
    const dz = SPOTS.door.z;
    for (const s of [-1, 1]) up.add(box('#fdf6e8', 0.16, 2.5, 0.16, [dx - 0.06, 1.25, dz + s * 0.73], { r: 0.04 }));
    up.add(box('#fdf6e8', 0.16, 0.16, 1.62, [dx - 0.06, 2.5, dz], { r: 0.04 }));
    up.add(mesh(new THREE.PlaneGeometry(1.3, 2.4), mat('#1c1428'), { pos: [dx + 0.08, 1.2, dz], rot: [0, -Math.PI / 2, 0], shadow: false }));
    const hinge = new THREE.Group();
    hinge.position.set(dx - 0.1, 0, dz - 0.65);
    hinge.rotation.y = -Math.PI / 2;
    const panel = new THREE.Group();
    panel.add(box('#b5764a', 1.3, 2.38, 0.09, [0.65, 1.2, 0], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.8, 0.05, [0.65, 1.7, 0.05], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.85, 0.05, [0.65, 0.65, 0.05], { r: 0.03 }));
    panel.add(ball('#ffd23f', 0.07, [1.15, 1.15, 0.09], { mat: { metalness: 0.6, roughness: 0.3 } }));
    panel.add(mesh(new THREE.PlaneGeometry(0.6, 0.22), texMat(T.label('BATH', { bg: '#7fd3e8', fg: '#1b3d5c' })), { pos: [0.65, 2.0, 0.08], shadow: false }));
    // a light strip under the door: someone is in there!
    panel.add(mesh(new THREE.PlaneGeometry(1.1, 0.04), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), { pos: [0.65, 0.03, 0.06], shadow: false }));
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
    tub.position.set(19.4, 0, -2.2);
    tub.add(box('#ffffff', 2.4, 0.7, 1.1, [0, 0.35, 0], { r: 0.2 }));
    tub.add(box('#bfe9f5', 2.1, 0.05, 0.85, [0, 0.62, 0], { r: 0.02, shadow: false }));
    tub.add(rod('#c9ced6', 0.04, 0.3, [-1.0, 0.85, -0.3], { mat: { metalness: 0.6, roughness: 0.3 } }));
    for (let i = 0; i < 5; i++) tub.add(ball('#ffffff', 0.12 + (i % 2) * 0.05, [-0.6 + i * 0.3, 0.68, (i % 3) * 0.15 - 0.15], { lo: true, shadow: false }));
    tub.add(ball('#ffd23f', [0.12, 0.1, 0.1], [0.5, 0.72, 0.1]));
    up.add(tub);
    const sink = new THREE.Group();
    sink.position.set(16.3, 0, -2.5);
    sink.add(box('#fdf6e8', 0.9, 0.85, 0.6, [0, 0.43, 0], { r: 0.06 }));
    sink.add(box('#ffffff', 0.7, 0.08, 0.5, [0, 0.88, 0.02], { r: 0.04 }));
    sink.add(box('#c9ced6', 0.6, 0.8, 0.05, [0, 1.75, -0.22], { r: 0.03, mat: { metalness: 0.8, roughness: 0.1 } }));
    sink.add(rod('#3d7fd9', 0.03, 0.18, [0.25, 1.0, 0.05]));
    sink.add(rod('#6cc070', 0.03, 0.18, [0.32, 1.0, 0.05]));
    up.add(sink);
    const loo = new THREE.Group();
    loo.position.set(17.7, 0, -2.45);
    loo.add(rod('#ffffff', 0.25, 0.42, [0, 0.21, 0.15]));
    loo.add(box('#ffffff', 0.55, 0.6, 0.25, [0, 0.6, -0.15], { r: 0.06 }));
    loo.add(rod('#ffffff', 0.27, 0.05, [0, 0.44, 0.15]));
    up.add(loo);
    up.add(box('#7fd3e8', 1.6, 0.03, 0.9, [17.8, 0.015, 0.2], { r: 0.015, shadow: false }));
    windowOn(up, 19.4, 2.1, 1.0, 0.8);
  }

  return { house, floors, spots, parts };
}
