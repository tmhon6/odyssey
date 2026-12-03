// The house for Level 1: four rooms in a row, open at the front like a dollhouse.
import * as THREE from 'three/webgpu';
import { mat, texMat, mesh, box, ball, rod } from '../models.js';
import * as T from '../textures.js';
import { ROOM_W, HOUSE_W, BACK_Z, DOOR, SPOTS } from './logic.js';

export const WALL_H = 3.6;
const WALL_T = 0.2;
const FRONT_Z = 3;
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

// An invisible box that makes something easy to tap with a finger.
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

function windowOn(group, x, y, w, h) {
  const frame = mat('#fdf6e8');
  const z = BACK_Z + WALL_T / 2 + 0.01;
  group.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: T.sky() }), { pos: [x, y, z], shadow: false }));
  group.add(box(frame, w + 0.2, 0.12, 0.12, [x, y + h / 2, z + 0.04], { r: 0.03 }));
  group.add(box(frame, w + 0.3, 0.12, 0.25, [x, y - h / 2, z + 0.08], { r: 0.03 }));
  for (const s of [-1, 1]) group.add(box(frame, 0.12, h, 0.12, [x + (s * w) / 2, y, z + 0.04], { r: 0.03 }));
  group.add(box(frame, 0.05, h, 0.05, [x, y, z + 0.03], { r: 0.02, shadow: false }));
  // curtains
  for (const s of [-1, 1]) group.add(box('#f7c6c7', 0.3, h + 0.3, 0.06, [x + s * (w / 2 + 0.22), y - 0.05, z + 0.1], { r: 0.03 }));
}

export function buildHouse() {
  const house = new THREE.Group();
  const floors = [];

  // Ground outside and the base the house sits on.
  const ground = mesh(new THREE.PlaneGeometry(200, 200), mat('#8cc56a', { roughness: 1 }), { rot: [-Math.PI / 2, 0, 0], pos: [HOUSE_W / 2, -0.32, 0], shadow: false });
  house.add(ground);
  house.add(box('#e8dcc6', HOUSE_W + 0.6, 0.3, FRONT_Z - BACK_Z + 0.4, [HOUSE_W / 2, -0.16, 0], { r: 0.08 }));

  const looks = [
    { floor: '#8f6a9e', wall: T.wallpaper('#2f4a7a', '#4b679b', 'stars'), floorTex: null },
    { floor: '#b07a4a', wall: T.wallpaper('#e9b27c', '#f2c697', 'stripes'), floorTex: T.floorboards('#b07a4a', [2, 1.5]) },
    { floor: '#e8e0d0', wall: T.wallpaper('#f5ecd0', '#ded2b0', 'tiles'), floorTex: T.wallpaper('#e9e4d8', '#c9c0ac', 'tiles') },
    { floor: '#a5734a', wall: T.wallpaper('#86b59a', '#9cc7ad', 'dots'), floorTex: T.floorboards('#a5734a', [2, 1.5]) },
  ];

  for (let r = 0; r < 4; r++) {
    const x0 = r * ROOM_W;
    const cx = x0 + ROOM_W / 2;
    const L = looks[r];
    const fm = L.floorTex ? texMat(L.floorTex, { roughness: 0.7 }) : mat(L.floor, { roughness: 0.95 });
    const f = mesh(new THREE.PlaneGeometry(ROOM_W, FRONT_Z - BACK_Z), fm, { rot: [-Math.PI / 2, 0, 0], pos: [cx, 0.001, 0], shadow: false });
    f.userData.floor = true;
    floors.push(f);
    house.add(f);
    const wm = texMat(L.wall, { roughness: 0.9 });
    house.add(mesh(new THREE.BoxGeometry(ROOM_W, WALL_H, WALL_T), [wm, wm, mat('#fdf6e8'), wm, wm, wm], { pos: [cx, WALL_H / 2, BACK_Z], shadow: false }));
    // skirting board
    house.add(box('#fdf6e8', ROOM_W, 0.18, 0.06, [cx, 0.09, BACK_Z + 0.13], { r: 0.02, shadow: false }));
  }

  // Inside walls with doorways near the front, and the two outside walls.
  const sideMat = mat('#fdf6e8', { roughness: 0.9 });
  const a0 = DOOR.z - DOOR.half;
  for (let i = 0; i <= 4; i++) {
    const x = i * ROOM_W;
    const outer = i === 0 || i === 4;
    if (outer) {
      house.add(box(sideMat, WALL_T, WALL_H, a0 - BACK_Z, [x, WALL_H / 2, (a0 + BACK_Z) / 2], { r: 0.04 }));
      house.add(box(sideMat, WALL_T, 0.9, FRONT_Z - a0, [x, 0.45, (FRONT_Z + a0) / 2], { r: 0.04 }));
      continue;
    }
    const a = DOOR.z - DOOR.half, b = DOOR.z + DOOR.half;
    house.add(box(sideMat, WALL_T, WALL_H, a - BACK_Z, [x, WALL_H / 2, (a + BACK_Z) / 2], { r: 0.04 }));
    // The front part is only a low wall, so the camera can see into each room.
    house.add(box(sideMat, WALL_T, 0.9, FRONT_Z - b, [x, 0.45, (FRONT_Z + b) / 2], { r: 0.04 }));
  }

  const spots = {};
  const parts = {};

  // -- Bedroom --------------------------------------------------------------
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
    house.add(bed);

    const dresser = new THREE.Group();
    dresser.position.set(SPOTS.dresser.x, 0, -2.5);
    dresser.add(box('#b5764a', 1.5, 1.15, 0.7, [0, 0.6, 0], { r: 0.06 }));
    for (let i = 0; i < 3; i++) {
      dresser.add(box('#d39565', 1.32, 0.3, 0.06, [0, 0.27 + i * 0.35, 0.36], { r: 0.04 }));
      dresser.add(ball('#ffd23f', 0.05, [0, 0.27 + i * 0.35, 0.41], { mat: { metalness: 0.5, roughness: 0.3 } }));
    }
    dresser.add(box('#3d7fd9', 0.3, 0.4, 0.3, [-0.45, 1.38, 0], { r: 0.12 }));
    dresser.add(ball('#ffd23f', 0.13, [0.45, 1.32, 0], { mat: { emissive: '#ffb800', emissiveIntensity: 0.3 } }));
    dresser.add(hitBox(1.6, 1.6, 1.2, [0, 0.8, 0.3]));
    spots.dresser = spotGroup('dresser', dresser);
    house.add(spots.dresser);

    const pile = new THREE.Group();
    pile.position.set(SPOTS.laundry.x, 0, SPOTS.laundry.z);
    const cloth = ['#3d7fd9', '#e85d5d', '#6cc070', '#ffffff', '#ffd23f', '#c78ad9', '#f27b2c', '#7fd3e8'];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, rr = 0.15 + (i % 5) * 0.12;
      const piece = ball(cloth[i % cloth.length], [0.32, 0.13, 0.24], [Math.cos(a) * rr, 0.1 + (i / 16) * 0.55 * (1 - rr), Math.sin(a) * rr * 0.6], { rot: [0, a, 0.2 * Math.sin(i)], lo: true });
      pile.add(piece);
    }
    pile.add(hitBox(1.6, 1.2, 1.3, [0, 0.5, 0]));
    spots.laundry = spotGroup('laundry', pile);
    parts.laundryPieces = pile.children.filter((c) => c.material?.visible !== false);
    house.add(spots.laundry);

    windowOn(house, 7.0, 2.3, 1.2, 1.1);
    house.add(mesh(new THREE.CircleGeometry(1.1, 32), texMat(T.rug()), { rot: [-Math.PI / 2, 0, 0], pos: [3.6, 0.01, 0.6], shadow: false }));
  }

  // -- Hallway ----------------------------------------------------------------
  {
    const dx = SPOTS.door.x;
    const z = BACK_Z + WALL_T / 2;
    house.add(mesh(new THREE.PlaneGeometry(1.3, 2.4), mat('#1c1428'), { pos: [dx, 1.2, z + 0.005], shadow: false }));
    for (const s of [-1, 1]) house.add(box('#fdf6e8', 0.16, 2.5, 0.16, [dx + s * 0.73, 1.25, z + 0.05], { r: 0.04 }));
    house.add(box('#fdf6e8', 1.62, 0.16, 0.16, [dx, 2.5, z + 0.05], { r: 0.04 }));
    const hinge = new THREE.Group();
    hinge.position.set(dx - 0.65, 0, z + 0.06);
    const panel = new THREE.Group();
    panel.add(box('#b5764a', 1.3, 2.38, 0.09, [0.65, 1.2, 0], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.8, 0.05, [0.65, 1.7, 0.05], { r: 0.03 }));
    panel.add(box('#c98d55', 0.95, 0.85, 0.05, [0.65, 0.65, 0.05], { r: 0.03 }));
    panel.add(ball('#ffd23f', 0.07, [1.15, 1.15, 0.09], { mat: { metalness: 0.6, roughness: 0.3 } }));
    panel.add(mesh(new THREE.PlaneGeometry(0.6, 0.22), texMat(T.label('BATH', { bg: '#7fd3e8', fg: '#1b3d5c' })), { pos: [0.65, 2.0, 0.08], shadow: false }));
    hinge.add(panel);
    hinge.add(hitBox(1.5, 2.6, 1.2, [0.65, 1.3, 0.4]));
    spots.door = spotGroup('door', hinge);
    parts.doorHinge = hinge;
    house.add(spots.door);
    // a light strip under the door: someone is in there!
    house.add(mesh(new THREE.PlaneGeometry(1.1, 0.04), new THREE.MeshBasicMaterial({ color: '#ffe9a8' }), { pos: [dx, 0.03, z + 0.12], shadow: false }));

    house.add(mesh(new THREE.CircleGeometry(0.42, 32), texMat(T.clockFace()), { pos: [9.6, 2.6, z + 0.03], shadow: false }));
    house.add(mesh(new THREE.TorusGeometry(0.43, 0.05, 8, 32), mat('#3d7fd9'), { pos: [9.6, 2.6, z + 0.03] }));
    for (let i = 0; i < 3; i++) {
      house.add(rod('#c98d55', 0.03, 0.2, [14.2 + i * 0.45, 2.0, z + 0.1], { rot: [Math.PI / 2, 0, 0] }));
    }
    house.add(box('#e85d5d', 0.4, 0.7, 0.12, [14.2, 1.6, z + 0.2], { r: 0.1 }));
    house.add(box('#ffd23f', 0.4, 0.6, 0.12, [15.1, 1.65, z + 0.2], { r: 0.1 }));
    house.add(box('#e9b27c', 0.9, 0.65, 0.05, [10.2, 1.6, z + 0.03], { r: 0.02 }));
    house.add(mesh(new THREE.PlaneGeometry(0.75, 0.5), new THREE.MeshBasicMaterial({ map: T.sky() }), { pos: [10.2, 1.6, z + 0.06], shadow: false }));
    house.add(box('#c95b7a', 3.4, 0.03, 1.1, [12, 0.015, 0.2], { r: 0.015, shadow: false }));
  }

  // -- Kitchen ----------------------------------------------------------------
  {
    const fz = new THREE.Group();
    fz.position.set(SPOTS.freezer.x, 0, -2.35);
    fz.add(box('#e9f4fb', 1.1, 0.9, 0.85, [0, 0.45, 0], { r: 0.08 }));
    fz.add(box('#bfe3f5', 1.14, 0.12, 0.89, [0, 0.9, 0], { r: 0.05 }));
    fz.add(mesh(new THREE.PlaneGeometry(0.6, 0.24), texMat(T.label('ICE', { bg: '#e9f4fb', fg: '#3d7fd9' })), { pos: [0, 0.55, 0.43], shadow: false }));
    fz.add(hitBox(1.2, 1.3, 1.2, [0, 0.6, 0.2]));
    spots.freezer = spotGroup('freezer', fz);
    house.add(spots.freezer);

    const fr = new THREE.Group();
    fr.position.set(SPOTS.fridge.x, 0, -2.45);
    fr.add(box('#fbfbf8', 1.05, 2.3, 0.8, [0, 1.15, 0], { r: 0.1 }));
    fr.add(box('#dcdcd8', 1.0, 0.03, 0.02, [0, 1.45, 0.41], { r: 0.01, shadow: false }));
    fr.add(box('#9aa3ad', 0.06, 0.45, 0.06, [0.38, 1.8, 0.44], { r: 0.03 }));
    fr.add(box('#9aa3ad', 0.06, 0.6, 0.06, [0.38, 0.95, 0.44], { r: 0.03 }));
    for (const [c, x, y] of [['#e85d5d', -0.2, 1.9], ['#3d7fd9', 0.05, 1.7], ['#ffd23f', -0.25, 1.1]]) {
      fr.add(box(c, 0.2, 0.2, 0.03, [x, y, 0.41], { r: 0.02, shadow: false }));
    }
    fr.add(hitBox(1.2, 2.4, 1.2, [0, 1.2, 0.2]));
    spots.fridge = spotGroup('fridge', fr);
    house.add(spots.fridge);

    const table = new THREE.Group();
    table.position.set(20.6, 0, 0.3);
    table.add(rod('#d39565', 0.75, 0.08, [0, 0.78, 0]));
    table.add(rod('#b5764a', 0.08, 0.76, [0, 0.38, 0]));
    table.add(rod('#b5764a', 0.35, 0.04, [0, 0.02, 0]));
    house.add(table);
    for (const s of [-1, 1]) {
      const ch = new THREE.Group();
      ch.position.set(20.6 + s * 1.15, 0, 0.3);
      ch.add(box('#e85d5d', 0.5, 0.08, 0.5, [0, 0.48, 0], { r: 0.03 }));
      ch.add(box('#e85d5d', 0.08, 0.6, 0.5, [s * 0.22, 0.8, 0], { r: 0.03 }));
      for (const a of [-0.18, 0.18]) for (const b of [-0.18, 0.18]) ch.add(rod('#b5764a', 0.03, 0.46, [a, 0.23, b]));
      house.add(ch);
    }

    house.add(box('#7fd3e8', 2.4, 0.9, 0.85, [22.75, 0.45, -2.5], { r: 0.05 }));
    house.add(box('#fdf6e8', 2.5, 0.08, 0.95, [22.75, 0.92, -2.48], { r: 0.03 }));
    const toaster = new THREE.Group();
    toaster.position.set(SPOTS.toaster.x, 0.96, -2.5);
    toaster.add(box('#c9ced6', 0.55, 0.36, 0.34, [0, 0.18, 0], { r: 0.1, mat: { metalness: 0.6, roughness: 0.3 } }));
    for (const s of [-1, 1]) toaster.add(box('#333', 0.2, 0.02, 0.06, [s * 0.12, 0.365, 0], { r: 0.01, shadow: false }));
    const lever = box('#333', 0.06, 0.06, 0.06, [0.3, 0.26, 0], { r: 0.02 });
    toaster.add(lever);
    const glow = mesh(new THREE.BoxGeometry(0.42, 0.02, 0.05), new THREE.MeshBasicMaterial({ color: '#ff6a2a' }), { pos: [0, 0.37, 0], shadow: false });
    glow.visible = false;
    toaster.add(glow);
    toaster.add(hitBox(1, 1, 1, [0, 0.2, 0.3]));
    parts.toasterGlow = glow;
    parts.toasterLever = lever;
    spots.toaster = spotGroup('toaster', toaster);
    house.add(spots.toaster);
    windowOn(house, 22.75, 2.25, 1.4, 1.0);
  }

  // -- Living room --------------------------------------------------------------
  {
    const couch = new THREE.Group();
    couch.position.set(26, 0, -2.3);
    couch.add(box('#7a4fa0', 2.6, 0.45, 0.95, [0, 0.25, 0], { r: 0.12 }));
    couch.add(box('#8e62b5', 2.6, 0.75, 0.3, [0, 0.75, -0.35], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#7a4fa0', 0.3, 0.7, 0.95, [s * 1.3, 0.4, 0], { r: 0.14 }));
    for (const s of [-1, 1]) couch.add(box('#a07ac4', 1.1, 0.14, 0.75, [s * 0.58, 0.5, 0.05], { r: 0.07 }));
    house.add(couch);

    const ct = new THREE.Group();
    ct.position.set(28.7, 0, 0.2);
    ct.add(box('#d39565', 1.4, 0.08, 0.8, [0, 0.44, 0], { r: 0.04 }));
    for (const a of [-0.6, 0.6]) for (const b of [-0.32, 0.32]) ct.add(rod('#b5764a', 0.04, 0.42, [a, 0.21, b]));
    house.add(ct);

    const z = BACK_Z + WALL_T / 2;
    house.add(box('#3d7fd9', 1.3, 2.4, 0.1, [30.9, 1.2, z + 0.05], { r: 0.04 }));
    house.add(mesh(new THREE.PlaneGeometry(0.6, 0.5), new THREE.MeshBasicMaterial({ map: T.sky() }), { pos: [30.9, 1.85, z + 0.11], shadow: false }));
    house.add(ball('#ffd23f', 0.07, [31.35, 1.1, z + 0.14], { mat: { metalness: 0.6, roughness: 0.3 } }));
    house.add(box('#8a6a4a', 1.4, 0.03, 0.8, [30.9, 0.015, -2.0], { r: 0.015, shadow: false }));
    // lamp and plant
    house.add(rod('#333', 0.03, 1.6, [24.8, 0.8, -2.5]));
    house.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#fff2c8', emissive: '#ffcf70', emissiveIntensity: 0.8, side: THREE.DoubleSide }), { pos: [24.8, 1.7, -2.5] }));
    house.add(rod('#c96f4a', 0.22, 0.4, [29.4, 0.2, -2.5]));
    for (let i = 0; i < 6; i++) {
      house.add(ball('#4f9a4a', [0.12, 0.35, 0.06], [29.4 + Math.cos(i) * 0.12, 0.65, -2.5 + Math.sin(i) * 0.12], { rot: [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5], lo: true }));
    }
    windowOn(house, 28.0, 2.3, 1.3, 1.0);
  }

  return { house, floors, spots, parts };
}
