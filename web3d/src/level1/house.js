// The house for Level 1: a made-up two-storey brick house, seen from the driveway side like a
// dollhouse. Downstairs: the living room (front door on the street side),
// the dining room behind the kitchen, the kitchen and its addition, and the front hall with the
// stairs. Upstairs: Mom and Appa's room, the guest room, our bedroom, the hall, two bathrooms.
// The basement, down the steps from the kitchen: a den, the laundry room, a pantry, a storage
// closet and an unfinished part.
// The rooms, walls and doorways come from logic.js, so what you see is what Minu walks in.
import * as THREE from 'three/webgpu';
import { mat, texMat, mesh, box as roundBox, ball, rod, pbr } from '../models.js';
import * as T from '../textures.js';
import * as F from '../furniture.js';
import { ROOMS, WALLS, CLOSETS, SPOTS, STAIRS, CELLAR_STAIRS, FLOOR_H, BACK_Z, FRONT_Z, MAIN_W, HOUSE_W, WALL_T } from './logic.js';

export const WALL_H = 3.1;
// Real furniture has crisp edges: keep the bevels small.
const box = (c, w, h, d, pos, o = {}) => roundBox(c, w, h, d, pos, { ...o, r: (o.r ?? 0.05) * 0.4 });
// Baked surfaces are slow to make, so each one is made once.
const bakes = new Map();
const baked = (key, make) => { if (!bakes.has(key)) bakes.set(key, make()); return bakes.get(key); };
const surf = {
  oak: (c = '#9a6e48') => baked('oak' + c, () => T.woodFloorPBR(c)),
  plaster: (c) => baked('pl' + c, () => T.plasterPBR(c)),
  tile: (c, g, o = {}) => baked('tile' + c + g + JSON.stringify(o), () => T.tilePBR(c, g, o)),
  fabric: (c) => baked('fab' + c, () => T.fabricPBR(c)),
  wood: (c) => baked('wd' + c, () => T.woodPBR(c)),
  concrete: (c) => baked('cc' + c, () => T.concretePBR(c)),
  brick: () => baked('brick', () => T.brickPBR('#8f4f3a', '#c4b8a4', { rows: 32 })),
};
const matCache = new Map();
const cached = (key, make) => { if (!matCache.has(key)) matCache.set(key, make()); return matCache.get(key); };
export const fabric = (c, o = {}) => cached('f' + c, () => pbr(surf.fabric(c), { repeat: [2, 2], ...o }));
export const wood = (c, o = {}) => cached('w' + c, () => pbr(surf.wood(c), o));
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
  { floor: 0, x: 3.9, y: 1.75, w: 1.2, h: 1.5 },
  { floor: 0, x: 5.8, y: 1.75, w: 1.2, h: 1.5 },
  { floor: 0, x: 11.4, y: 1.75, w: 1.2, h: 1.5 },
  { floor: 0, x: 14.2, y: 1.75, w: 1.2, h: 1.5 },
  { floor: 1, x: 2.3, y: 1.8, w: 1.1, h: 1.3 },
  { floor: 1, x: 5.9, y: 1.8, w: 1.1, h: 1.3 },
  { floor: 1, x: 11.2, y: 1.8, w: 1.2, h: 1.3 },
  { floor: 1, x: 14.6, y: 1.8, w: 1.2, h: 1.3 },
];
const glass = new THREE.MeshStandardMaterial({ color: '#dfe9ee', transparent: true, opacity: 0.16, roughness: 0.03, metalness: 0.1, envMapIntensity: 2.5, depthWrite: false });

// How each room looks: the paper, paint or tile on the walls, the floor, and whether the lower wall
// has painted wood panelling (wainscot).
const LOOKS = {
  'Living room': { wall: ['paper', '#6f7d5e', '#7f8c6b', 'damask'], floor: ['oak', '#9a6a42'], wainscot: '#ede5d4' },
  'Dining room': { wall: ['paper', '#7d4538', '#884e40', 'stripes'], floor: ['oak', '#9a6a42'], wainscot: '#5a3826' },
  Kitchen: { wall: ['plaster', '#efe4cc'], floor: ['tile', '#a95f42', '#8c7b68', { tiles: 8 }] },
  'Front hall': { wall: ['paper', '#c79f5c', '#d1ad70', 'stripes'], floor: ['oak', '#9a6a42'], wainscot: '#ede5d4' },
  "Mom and Appa's room": { wall: ['paper', '#5f7590', '#6c8199', 'damask'], floor: ['oak', '#a07450'], wainscot: '#ece6da' },
  'Guest room': { wall: ['paper', '#c69a8c', '#d2aa9c', 'leaves'], floor: ['oak', '#a07450'] },
  'Upstairs hall': { wall: ['paper', '#c79f5c', '#d1ad70', 'stripes'], floor: ['oak', '#a07450'], wainscot: '#ede5d4' },
  'Our bedroom': { wall: ['paper', '#355a6e', '#d9c27a', 'stars'], floor: ['oak', '#a98058'], wainscot: '#e9e3d6' },
  Bathroom: { wall: ['tile', '#dfe9e4', '#b9c6c0', { tiles: 16, aspect: 2, brick: true }], floor: ['tile', '#dfe2df', '#8d918b', { tiles: 16 }] },
  'Big bathroom': { wall: ['tile', '#efede6', '#cbc7bc', { tiles: 16, aspect: 2, brick: true }], floor: ['tile', '#2f3336', '#8f918c', { tiles: 10 }] },
  'Laundry room': { wall: ['plaster', '#e3e0d6'], floor: ['tile', '#bdb8ad', '#8f8a80', { tiles: 6 }] },
  Pantry: { wall: ['plaster', '#e8e1d0'], floor: ['tile', '#bdb8ad', '#8f8a80', { tiles: 6 }] },
  'Storage closet': { wall: ['tile', '#a8a397', '#c4bfb3', { tiles: 6, aspect: 2, brick: true }], floor: ['concrete', '#958f86'] },
  'Basement den': { wall: ['paper', '#8a6a4a', '#957556', 'leaves'], floor: ['oak', '#8f6a48'], wainscot: '#e9e1d0' },
  // poured concrete underfoot, bare concrete block walls
  'Unfinished basement': { wall: ['tile', '#a29d92', '#bfbaae', { tiles: 6, aspect: 2, brick: true }], floor: ['concrete', '#8e8a82'] },
};
function surface([kind, a, b, o]) {
  if (kind === 'paper') return baked('paper' + a + b + o, () => T.wallpaperPBR(a, b, o));
  return kind === 'oak' ? surf.oak(a) : kind === 'plaster' ? surf.plaster(a) : kind === 'concrete' ? surf.concrete(a) : surf.tile(a, b, o);
}
function wallTex(name) {
  const paper = LOOKS[name].wall[0] === 'paper';
  return cached('wall' + name, () => pbr(surface(LOOKS[name].wall), { normalScale: 0.6, repeat: paper ? [2, 2] : null }));
}
function wainscotMat(name) {
  const c = LOOKS[name]?.wainscot;
  return c ? cached('wains' + c, () => pbr(baked('wains' + c, () => T.wainscotPBR(c)))) : null;
}
function floorMat(name, w, d) {
  return pbr(surface(LOOKS[name].floor), { repeat: [w / 2.4, d / 2.4] });
}
// A woven carpet with a border and a medallion; its pile shades the light softly.
function carpetMat(field, border, accent) {
  return cached('carpet' + field + border + accent, () => {
    const set = baked('carpet' + field + border + accent, () => T.carpetPBR(field, border, accent));
    return pbr(set, { roughness: 1 });
  });
}
const porcelain = mat('#f4f3ef', { roughness: 0.15 });
const trimMat = mat('#f4f0e8', { roughness: 0.4 });
const paintMat = mat('#efe9df', { roughness: 0.7 });
const ceilMat = mat('#f3eee5', { roughness: 0.9, emissive: '#6e655a' });
const capMat = mat('#4a3529', { roughness: 0.55 });          // the cut tops of the walls, like dark wood
function outsideMat() {
  return cached('brick', () => pbr(surf.brick()));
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
    if (!name) return w.ext && !(w.side && dz < 0) ? outsideMat() : paintMat;   // the stairwell side is painted inside
    return wallTex(name);
  };
  const matsAt = (at) => (alongX
    ? [paintMat, paintMat, capMat, paintMat, sideMat(at, 0, 1), sideMat(at, 0, -1)]
    : [sideMat(at, 1, 0), sideMat(at, -1, 0), capMat, paintMat, paintMat, paintMat]);
  let upper = false;                               // building the top of a cut-down wall (see below)
  const piece = (s0, s1, y0, y1) => {
    if (s1 - s0 < 0.01 || y1 - y0 < 0.01) return;
    const edges = [s0, ...cuts.filter((v) => v > s0 && v < s1).sort((u, v) => u - v), s1];
    for (let i = 0; i < edges.length - 1; i++) {
      const [e0, e1] = [edges[i], edges[i + 1]];
      const mats = matsAt((e0 + e1) / 2);
      const wm = alongX ? wallBox(e0, e1, y0, y1, c - h, c + h, mats) : wallBox(c - h, c + h, y0, y1, e0, e1, mats);
      wm.userData.wall = true;                     // the camera looks for walls between it and Minu
      if (w.side || upper) wm.userData.keep = wm.userData.side = true;   // shown only while the camera is inside, never see-through
      group.add(wm);
      // a painted baseboard along the bottom of the wall
      if (y0 === 0) {
        const b = h + 0.015, bh = 0.11;
        const m = alongX ? wallBox(e0, e1, 0, bh, c - b, c + b, trimMat) : wallBox(c - b, c + b, 0, bh, e0, e1, trimMat);
        m.castShadow = false;
        group.add(m);
        // panelling on the lower wall, with a rail on top, for the rooms that have it
        const top = Math.min(y1, 0.9);
        for (const sgn of [1, -1]) {
          const at = (e0 + e1) / 2;
          const name = alongX ? roomLook(floor, at, c + sgn * 0.3) : roomLook(floor, c + sgn * 0.3, at);
          const wm = name ? wainscotMat(name) : null;
          if (!wm || top < 0.3) continue;
          const t0 = h + 0.004, t1 = h + 0.022;
          const [a0, a1] = sgn > 0 ? [c + t0, c + t1] : [c - t1, c - t0];
          const faces = alongX ? [trimMat, trimMat, trimMat, trimMat, sgn > 0 ? wm : trimMat, sgn > 0 ? trimMat : wm]
            : [sgn > 0 ? wm : trimMat, sgn > 0 ? trimMat : wm, trimMat, trimMat, trimMat, trimMat];
          const pnl = alongX ? wallBox(e0, e1, 0, top, a0, a1, faces, 1.2) : wallBox(a0, a1, 0, top, e0, e1, faces, 1.2);
          pnl.castShadow = false;
          group.add(pnl);
          if (top > 0.85) {
            const [r0, r1] = sgn > 0 ? [c + h, c + h + 0.045] : [c - h - 0.045, c - h];
            const rail = alongX ? wallBox(e0, e1, top - 0.05, top, r0, r1, trimMat) : wallBox(r0, r1, top - 0.05, top, e0, e1, trimMat);
            rail.castShadow = false;
            group.add(rail);
          }
        }
      }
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
  // Inside walls that face the dollhouse camera are cut down so it can see in. From inside the
  // house, though, they go all the way up: the top part is shown only while the camera is inside
  // (like the cut-away side), with the doorways still open up to the door frames.
  if (H === CUT) {
    upper = true;
    let u = p0;
    for (const o of holes) {
      piece(u, o.a, CUT, WALL_H);
      piece(o.a, o.b, DOOR_TOP, WALL_H);
      u = o.b;
    }
    piece(u, p1, CUT, WALL_H);
    upper = false;
  }
}

function windowFrame(group, q) {
  const frame = mat('#f1ece3', { roughness: 0.5 });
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
    const t = T.outsideView();
    skyM = new THREE.MeshStandardMaterial({ map: t, emissive: '#ffffff', emissiveMap: t, emissiveIntensity: 1.1, roughness: 0.05, envMapIntensity: 1.5 });
  }
  return skyM;
}
function sideWindow(group, wallX, z, y, w, h, inward) {
  const x = wallX + inward * (WALL_T / 2 + 0.012);
  const rot = [0, inward > 0 ? Math.PI / 2 : -Math.PI / 2, 0];
  group.add(mesh(new THREE.PlaneGeometry(w, h), skyMat(), { pos: [x, y, z], rot, shadow: false }));
  const frame = mat('#f1ece3', { roughness: 0.5 });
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
  if (floor === -1) extra.push(CELLAR_STAIRS.base);
  for (const q of extra) {
    group.add(mesh(new THREE.PlaneGeometry(q[1] - q[0], q[3] - q[2]), pbr(surf.oak('#b3875a'), { repeat: [(q[1] - q[0]) / 2.4, (q[3] - q[2]) / 2.4] }), { rot: [-Math.PI / 2, 0, 0], pos: [(q[0] + q[1]) / 2, 0.0005, (q[2] + q[3]) / 2], shadow: false }));
  }
  // Upstairs: the slab between the floors, seen at the cut-away front.
  if (floor === 1) {
    const hole = STAIRS.hole;
    for (const q of [[0, MAIN_W, BACK_Z, hole[2]], [0, hole[0], hole[2], FRONT_Z], [hole[1], MAIN_W, hole[2], FRONT_Z]]) {
      group.add(box('#ddd5c6', q[1] - q[0], 0.26, q[3] - q[2], [(q[0] + q[1]) / 2, -0.16, (q[2] + q[3]) / 2], { r: 0.02 }));
    }
  }
  // Ceilings on every floor: they face down only, so they close the rooms in when the camera
  // is inside (no sky or yard over the tops of the walls) but are invisible from above, so the
  // bird's-eye view still looks straight in. Open over the stairs. The view also hides them
  // whenever the camera films from outside (see showSideWalls).
  {
    const [h0, h1, hz0, hz1] = floor === 0 ? STAIRS.hole : floor === -1 ? CELLAR_STAIRS.base : [0, 0, FRONT_Z, FRONT_Z];
    const parts = [[0, MAIN_W, BACK_Z, hz0], [0, h0, hz0, hz1], [h1, MAIN_W, hz0, hz1], [h0, h1, hz1, FRONT_Z]];
    if (floor === 0) parts.push([MAIN_W, HOUSE_W, 0.8, FRONT_Z]);
    for (const q of parts) {
      if (q[1] - q[0] < 0.01 || q[3] - q[2] < 0.01) continue;
      const c = mesh(new THREE.PlaneGeometry(q[1] - q[0], q[3] - q[2]), ceilMat, { rot: [Math.PI / 2, 0, 0], pos: [(q[0] + q[1]) / 2, WALL_H, (q[2] + q[3]) / 2], shadow: false });
      c.castShadow = c.receiveShadow = false;
      c.userData.ceiling = true;
      group.add(c);
    }
  }
  // Looking up the stairwell from downstairs (the upstairs is hidden then): its walls and
  // ceiling, not the sky. They face inward and show only while Minu is downstairs.
  if (floor === 0) {
    const [h0, h1, hz0, hz1] = STAIRS.hole;
    const shaft = new THREE.Group();
    shaft.name = 'stairShaft';
    const top = FLOOR_H + WALL_H, y0 = WALL_H - 0.02;
    const plane = (w, h, pos, ry) => {
      const c = mesh(new THREE.PlaneGeometry(w, h), ceilMat, { rot: [0, ry, 0], pos, shadow: false });
      c.receiveShadow = false;
      c.userData.ceiling = true;
      shaft.add(c);
      return c;
    };
    plane(h1 - h0, top - y0, [(h0 + h1) / 2, (top + y0) / 2, hz1], Math.PI);           // the cut-away side
    plane(h1 - h0, top - y0, [(h0 + h1) / 2, (top + y0) / 2, hz0], 0);                 // the back
    plane(hz1 - hz0, top - y0, [h0, (top + y0) / 2, (hz0 + hz1) / 2], Math.PI / 2);    // the bottom end
    plane(hz1 - hz0, top - y0, [h1, (top + y0) / 2, (hz0 + hz1) / 2], -Math.PI / 2);   // the top end
    const lid = plane(h1 - h0, hz1 - hz0, [(h0 + h1) / 2, top, (hz0 + hz1) / 2], 0);
    lid.rotation.set(Math.PI / 2, 0, 0);
    group.add(shaft);
  }
  for (const w of WALLS.filter((q) => q.floor === floor)) buildWall(group, w, floor);
  // Closets: tall cupboards with doors.
  for (const c of CLOSETS.filter((q) => q.floor === floor)) {
    const [x0, x1, z0, z1] = c.r;
    const hgt = 2.3;
    const cm = box(paintMat, x1 - x0 - 0.06, hgt, z1 - z0 - 0.06, [(x0 + x1) / 2, hgt / 2, (z0 + z1) / 2], { r: 0.04 });
    cm.userData.wall = true;
    group.add(cm);
    group.add(box(capMat, x1 - x0, 0.08, z1 - z0, [(x0 + x1) / 2, hgt + 0.04, (z0 + z1) / 2], { r: 0.02 }));
  }
}

// A light switch on a wall: a plate and a little toggle (named `${name}Nub`, flipped by the view).
function lightSwitch(name, x, z, ry) {
  const g = new THREE.Group();
  g.position.set(x, 1.2, z);
  g.rotation.y = ry;
  g.add(box('#f7f4ec', 0.12, 0.18, 0.02, [0, 0, 0], { r: 0.01, shadow: false }));
  const nub = box('#e2ddd0', 0.035, 0.07, 0.03, [0, 0, 0.02], { r: 0.008, shadow: false });
  nub.name = `${name}Nub`;
  g.add(nub);
  return spotGroup(name, g);
}

export function buildHouse() {
  const house = new THREE.Group();
  const floors = [];
  const storeys = [new THREE.Group(), new THREE.Group()];
  storeys[1].position.y = FLOOR_H;
  house.add(...storeys);
  const [down, up] = storeys;

  // the foundation the house stands on
  const foundation = new THREE.Group();
  house.add(foundation);
  foundation.add(box('#a29c90', MAIN_W + 0.5, 0.36, FRONT_Z - BACK_Z + 0.4, [MAIN_W / 2, -0.2, 0], { r: 0.06 }));
  foundation.add(box('#a29c90', HOUSE_W - MAIN_W + 0.3, 0.36, FRONT_Z - 0.8 + 0.2, [(MAIN_W + HOUSE_W) / 2 + 0.1, -0.2, (FRONT_Z + 0.8) / 2], { r: 0.06 }));

  shell(down, 0, floors);
  shell(up, 1, floors);

  // The basement sits a storey down, under the main house. It shows only while Minu is in it.
  const basement = new THREE.Group();
  basement.position.y = -FLOOR_H;
  basement.visible = false;
  house.add(basement);
  shell(basement, -1, floors);

  const spots = {};
  const parts = { storeys, basement, foundation };

  // == Downstairs ==============================================================
  // -- Living room: the couch under the back windows, the front door on the street side --
  // The furniture of a room that can swap with another sits in its own group (rooms.*), so a
  // shuffled morning can move it all at once (see arrange in logic.js).
  const rooms = { living: new THREE.Group(), dining: new THREE.Group(), bedroom: new THREE.Group(), guest: new THREE.Group() };
  down.add(rooms.living, rooms.dining);
  up.add(rooms.bedroom, rooms.guest);
  parts.rooms = rooms;
  {
    const living = rooms.living;
    const couch = new THREE.Group();
    couch.position.set(4.2, 0, -6.45);
    couch.add(F.sofa({ w: 2.8, d: 0.96, colour: '#4f5f70', cushions: ['#c9a24a', '#e8dcc0'] }));
    living.add(couch);
    living.add(mesh(new THREE.PlaneGeometry(3.6, 2.6), carpetMat('#7a2e2a', '#e8d9b8', '#2f3f52'), { rot: [-Math.PI / 2, 0, 0], pos: [4.2, 0.01, -4.1], shadow: false }));
    const ct = new THREE.Group();
    ct.position.set(4.2, 0, -4.2);
    ct.add(F.coffeeTable({ w: 1.5, d: 0.85, wood: '#4a2c1c' }));
    F.placeSetting(ct, -0.35, 0.46, 0.05, 0.4);
    F.flowers(ct, 0.4, 0.46, -0.05);
    living.add(ct);
    // an armchair by the bay window
    const arm = new THREE.Group();
    arm.position.set(1.2, 0, -1.4);
    arm.rotation.y = Math.PI / 2;
    arm.add(F.armchair({ material: F.leather('#7a3f22') }));
    living.add(arm);
    parts.armchair = arm;
    // floor lamp and plant
    living.add(rod('#2b2723', 0.015, 1.6, [7.6, 0.8, -6.6], { mat: { metalness: 0.7, roughness: 0.35 } }));
    living.add(rod('#2b2723', 0.16, 0.03, [7.6, 0.015, -6.6], { mat: { metalness: 0.7, roughness: 0.35 } }));
    living.add(mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.36, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#f4ead6', emissive: '#ffcf8a', emissiveIntensity: 0.5, roughness: 0.9, side: THREE.DoubleSide }), { pos: [7.6, 1.7, -6.6] }));
    living.add(rod('#c96f4a', 0.22, 0.4, [0.7, 0.2, -6.6]));
    for (let i = 0; i < 6; i++) {
      living.add(ball('#4f9a4a', [0.12, 0.35, 0.06], [0.7 + Math.cos(i) * 0.12, 0.65, -6.6 + Math.sin(i) * 0.12], { rot: [Math.sin(i) * 0.5, i, Math.cos(i) * 0.5], lo: true }));
    }
    // the upright piano, against the long wall next to the dining room
    {
      const pn = new THREE.Group();
      pn.position.set(8.5 - 0.1, 0, SPOTS.piano.z);
      pn.rotation.y = -Math.PI / 2;                 // the keys face into the living room (-x)
      const lacquer = mat('#1b1412', { roughness: 0.18, metalness: 0.05 });
      pn.add(box(lacquer, 1.52, 1.28, 0.56, [0, 0.64, 0.28], { r: 0.02 }));
      pn.add(box(lacquer, 1.52, 0.1, 0.32, [0, 0.66, 0.72], { r: 0.01 }));           // the key bed
      pn.add(box('#f6f2ea', 1.36, 0.03, 0.15, [0, 0.725, 0.78], { r: 0.005, mat: { roughness: 0.3 } }));
      for (let i = 0; i < 36; i++) {
        if ([1, 2, 4, 5, 6].includes(i % 7) && i < 35) pn.add(box('#111', 0.022, 0.025, 0.09, [-0.68 + (i + 0.5) * (1.36 / 36) + 0.0, 0.75, 0.75], { r: 0.003, shadow: false }));
      }
      pn.add(box(lacquer, 0.08, 0.5, 0.32, [-0.72, 0.5, 0.71], { r: 0.01 }));         // cheek blocks and legs
      pn.add(box(lacquer, 0.08, 0.5, 0.32, [0.72, 0.5, 0.71], { r: 0.01 }));
      pn.add(box(lacquer, 0.9, 0.3, 0.02, [0, 1.02, 0.58], { r: 0.005, rot: [-0.2, 0, 0] }));   // music stand
      pn.add(mesh(new THREE.PlaneGeometry(0.5, 0.26), texMat(T.label('♪ ♫ ♪', { bg: '#f4efe2', fg: '#333', w: 192, h: 96, font: 'bold 48px' })), { pos: [0, 1.04, 0.6], rot: [-0.2, 0, 0], shadow: false, text: true }));
      for (const s of [-0.3, 0.3]) pn.add(rod('#c9a24a', 0.015, 0.02, [s, 0.06, 0.62], { rot: [Math.PI / 2, 0, 0], mat: { metalness: 0.9, roughness: 0.3 } }));   // pedals
      pn.add(box(lacquer, 0.85, 0.06, 0.36, [0, 0.48, 1.25], { r: 0.02 }));           // the bench
      for (const a of [-0.36, 0.36]) for (const b of [1.1, 1.4]) pn.add(box(lacquer, 0.05, 0.46, 0.05, [a, 0.23, b]));
      spots.piano = spotGroup('piano', pn);
      down.add(spots.piano);
    }
    // the bay window on the street side
    sideWindow(down, 0, -3.0, 1.7, 1.8, 1.5, 1);
    // the front door, with a little arched window
    const fd = new THREE.Group();
    fd.position.set(0.12, 0, 3.1);
    fd.add(box(mat('#4f2620', { roughness: 0.45 }), 0.1, 2.3, 1.25, [0, 1.15, 0], { r: 0.04 }));
    fd.add(mesh(new THREE.CircleGeometry(0.28, 20, 0, Math.PI), skyMat(), { pos: [0.06, 1.75, 0], rot: [0, Math.PI / 2, 0], shadow: false }));
    fd.add(ball('#c9a24a', 0.06, [0.1, 1.1, -0.45], { mat: { metalness: 0.6, roughness: 0.3 } }));
    down.add(fd);
    down.add(box(fabric('#5d5448'), 0.8, 0.02, 1.3, [0.6, 0.015, 3.1], { r: 0.015, shadow: false }));
  }

  // -- Dining room: the table, a sideboard, and glass doors out to the deck --
  {
    const table = new THREE.Group();
    table.position.set(12.8, 0, -3.2);
    table.add(F.table({ w: 2.8, d: 1.3, wood: '#4a2c1c', cloth: '#f2ece0' }));
    for (const [x, z, ry] of [[-0.9, -0.42, 0], [0.9, -0.42, 0], [-0.9, 0.42, Math.PI], [0.9, 0.42, Math.PI], [-1.2, 0, Math.PI / 2], [1.2, 0, -Math.PI / 2]]) F.placeSetting(table, x, 0.765, z, ry);
    F.flowers(table, 0, 0.765, 0);
    rooms.dining.add(table);
    for (const [x, z, ry] of [[11.9, -4.3, 0], [13.7, -4.3, 0], [11.9, -2.1, Math.PI], [13.7, -2.1, Math.PI], [10.9, -3.2, Math.PI / 2], [14.7, -3.2, -Math.PI / 2]]) {
      const ch = new THREE.Group();
      ch.position.set(x, 0, z);
      ch.rotation.y = ry;
      ch.add(F.diningChair({ colour: '#7a2e2a', wood: '#4a2c1c' }));
      rooms.dining.add(ch);
    }
    const sb = F.cabinet({ w: 2.2, h: 0.88, d: 0.48, wood: '#4a2c1c', doors: 3 });
    sb.position.set(12.8, 0, -6.8);
    rooms.dining.add(sb);
    F.flowers(rooms.dining, 12.3, 0.88, -6.8);
    // glass doors to the deck
    const fr = mat('#f1ece3', { roughness: 0.5 });
    for (const z of [-3.62, -2.08]) {
      down.add(box(fr, 0.08, 2.3, 1.5, [MAIN_W - 0.05, 1.15, z], { r: 0.02 }));
      down.add(mesh(new THREE.PlaneGeometry(1.2, 1.9), skyMat(), { pos: [MAIN_W - 0.1, 1.2, z], rot: [0, -Math.PI / 2, 0], shadow: false }));
    }
  }

  // -- Kitchen: counters along the back, the fridge in its nook, a table in the addition --
  {
    const cab = mat('#e9e6de', { roughness: 0.55 }), top = wood('#a87a4c');
    down.add(box(cab, 4.8, 0.88, 0.62, [14.0, 0.46, 1.65], { r: 0.02 }));
    down.add(box('#2f2c29', 4.8, 0.1, 0.56, [14.0, 0.05, 1.62], { r: 0.01 }));
    for (let i = 0; i < 7; i++) down.add(box(cab, 0.56, 0.7, 0.03, [11.95 + i * 0.6, 0.5, 1.97], { r: 0.02 }));
    for (let i = 0; i < 7; i++) down.add(box('#8c8880', 0.1, 0.015, 0.02, [11.95 + i * 0.6, 0.78, 2.0], { r: 0.005, mat: { metalness: 0.8, roughness: 0.3 }, shadow: false }));
    // the last cupboard door swings open (see the view)
    {
      const hinge = new THREE.Group();
      hinge.name = 'cupboardDoor';
      hinge.position.set(16.15 - 0.28, 0, 1.97);
      hinge.add(box(cab, 0.56, 0.7, 0.03, [0.28, 0.5, 0], { r: 0.02 }));
      hinge.add(box('#8c8880', 0.1, 0.015, 0.02, [0.28, 0.78, 0.03], { r: 0.005, mat: { metalness: 0.8, roughness: 0.3 }, shadow: false }));
      down.add(box('#5a524a', 0.5, 0.6, 0.02, [16.15, 0.5, 1.4], { r: 0.01, shadow: false }));   // the dark inside
      spots.cupboard = spotGroup('cupboard', hinge);
      down.add(spots.cupboard);
    }
    down.add(box(top, 4.9, 0.05, 0.68, [14.0, 0.92, 1.68], { r: 0.01 }));
    // the stove
    down.add(box('#c9ccce', 0.76, 0.92, 0.66, [14.9, 0.46, 1.66], { r: 0.02, mat: { metalness: 0.75, roughness: 0.3 } }));
    down.add(box('#1d1c1b', 0.7, 0.02, 0.6, [14.9, 0.93, 1.66], { r: 0.005, mat: { roughness: 0.15 }, shadow: false }));
    for (const [a, b] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) down.add(rod('#3a3836', 0.09, 0.02, [14.9 + a * 0.8, 0.945, 1.66 + b], { mat: { metalness: 0.5, roughness: 0.5 } }));
    // the sink counter at the front
    down.add(box(cab, 3.3, 0.88, 0.62, [14.75, 0.46, 6.8], { r: 0.02 }));
    down.add(box(top, 3.4, 0.05, 0.7, [14.75, 0.92, 6.78], { r: 0.01 }));
    down.add(box('#c9ced6', 1.2, 0.05, 0.5, [14.75, 0.95, 6.7], { r: 0.03, mat: { metalness: 0.7, roughness: 0.25 }, shadow: false }));
    down.add(rod('#c9ced6', 0.03, 0.35, [14.75, 1.12, 7.0], { mat: { metalness: 0.7, roughness: 0.25 } }));
    // the spout, and the water that runs from it while the tap is on
    down.add(box('#c9ced6', 0.05, 0.05, 0.26, [14.75, 1.29, 6.88], { r: 0.02, mat: { metalness: 0.7, roughness: 0.25 } }));
    const water = mesh(new THREE.CylinderGeometry(0.022, 0.03, 0.3, 10, 1, true), new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.6, roughness: 0.05, emissive: '#6fa8d8', emissiveIntensity: 0.3 }), { pos: [14.75, 1.12, 6.77], shadow: false });
    water.name = 'tapWater';
    water.visible = false;
    down.add(water);
    spots.sink = spotGroup('sink');
    down.add(spots.sink);

    const fr = new THREE.Group();
    fr.position.set(9.05, 0, SPOTS.fridge.z);
    fr.rotation.y = Math.PI / 2;
    fr.add(box(mat('#c6cacd', { metalness: 0.7, roughness: 0.32 }), 1.0, 2.2, 0.76, [0, 1.1, 0], { r: 0.06 }));
    fr.add(box('#77797c', 0.98, 0.012, 0.02, [0, 1.45, 0.41], { r: 0.01, shadow: false }));
    fr.add(box('#9aa3ad', 0.06, 0.45, 0.06, [0.38, 1.8, 0.44], { r: 0.03 }));
    fr.add(box('#9aa3ad', 0.06, 0.6, 0.06, [0.38, 0.95, 0.44], { r: 0.03 }));
    for (const [c, x, y] of [['#c9584a', -0.2, 1.9], ['#4a6f9a', 0.05, 1.7], ['#e0b54a', -0.25, 1.1]]) {
      fr.add(box(c, 0.12, 0.12, 0.015, [x, y, 0.41], { r: 0.02, shadow: false }));
    }
    spots.fridge = spotGroup('fridge', fr);
    down.add(spots.fridge);

    const fz = new THREE.Group();
    fz.position.set(SPOTS.freezer.x + 0.2, 0, SPOTS.freezer.z);
    fz.rotation.y = -Math.PI / 2;
    fz.add(box(mat('#efeeea', { roughness: 0.4 }), 1.1, 0.9, 0.8, [0, 0.45, 0], { r: 0.06 }));
    fz.add(box(mat('#dcdbd6', { roughness: 0.4 }), 1.12, 0.06, 0.82, [0, 0.9, 0], { r: 0.05 }));
    fz.add(mesh(new THREE.PlaneGeometry(0.6, 0.24), texMat(T.label('ICE', { bg: '#efeeea', fg: '#4a6f9a' })), { pos: [0, 0.55, 0.43], shadow: false, text: true }));
    spots.freezer = spotGroup('freezer', fz);
    down.add(spots.freezer);

    const table = new THREE.Group();
    table.position.set(19.1, 0, 3.6);
    table.add(F.table({ w: 1.5, h: 0.76, wood: '#8a5a36', round: true }));
    F.flowers(table, 0, 0.76, 0, ['#f2c14a', '#f4ede0']);
    down.add(table);
    for (const sg of [-1, 1]) {
      const ch = F.diningChair({ colour: '#7f8f6c', wood: '#8a5a36' });
      ch.position.set(19.1, 0, 3.6 + sg * 1.0);
      ch.rotation.y = sg > 0 ? Math.PI : 0;
      down.add(ch);
    }
    sideWindow(down, HOUSE_W, 3.6, 1.8, 1.4, 1.2, -1);
    // the back door of the addition
    down.add(box(paintMat, 1.3, 2.3, 0.08, [18.8, 1.15, 0.85], { r: 0.03 }));
    down.add(mesh(new THREE.PlaneGeometry(0.8, 0.9), skyMat(), { pos: [18.8, 1.6, 0.9], shadow: false }));

    // the microwave (its spot is still called 'toaster' in the rules)
    const toaster = new THREE.Group();
    toaster.position.set(SPOTS.toaster.x, 0.95, 1.6);
    toaster.add(box('#e9e9e6', 0.62, 0.36, 0.42, [0, 0.18, 0], { r: 0.03, mat: { roughness: 0.35 } }));
    toaster.add(box('#1c2024', 0.4, 0.26, 0.01, [-0.08, 0.18, 0.212], { r: 0.01, mat: { roughness: 0.1 }, shadow: false }));   // the window
    toaster.add(box('#2b2f33', 0.12, 0.26, 0.01, [0.22, 0.18, 0.212], { r: 0.01, shadow: false }));                             // the keypad
    for (let i = 0; i < 6; i++) toaster.add(box('#9aa0a6', 0.025, 0.02, 0.006, [0.2 + (i % 2) * 0.045, 0.24 - Math.floor(i / 2) * 0.04, 0.218], { r: 0.004, shadow: false }));
    toaster.add(box('#5ad16f', 0.07, 0.025, 0.006, [0.22, 0.29, 0.218], { r: 0.004, shadow: false }));                      // the clock
    const glow = mesh(new THREE.PlaneGeometry(0.36, 0.22), new THREE.MeshBasicMaterial({ color: '#ffd98a', transparent: true, opacity: 0.75 }), { pos: [-0.08, 0.18, 0.219], shadow: false });
    glow.visible = false;
    toaster.add(glow);
    parts.toasterGlow = glow;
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
      const step = box(paintMat, run + 0.01, h, depth, [STAIRS.x0 + run * (i + 0.5), h / 2, zc], { r: 0.02 });
      step.userData.wall = true;            // the stairs can hide Minu too
      step.userData.keep = true;            // but never fade: a see-through staircase with floating treads looks broken
      down.add(step);
      down.add(box(pbr(surf.oak('#b3875a'), { repeat: [0.3, 1] }), run + 0.04, 0.04, depth + 0.02, [STAIRS.x0 + run * (i + 0.5), h, zc], { r: 0.01, shadow: false }));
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
    down.add(box(wood('#5e3d28'), 0.09, 1.0, 0.09, [STAIRS.x0 - 0.05, 0.5, STAIRS.z0 - 0.05]));
    // the basement steps, going down into the dark
    down.add(box('#3a2c22', 11.5 - STAIRS.x1 - 0.1, 0.02, 2.2, [(11.5 + STAIRS.x1) / 2, 0.012, 5.95], { r: 0.01, shadow: false }));
    down.add(box(fabric('#7a4a3e'), 1.6, 0.015, 1.0, [4.4, 0.01, 5.95], { r: 0.015, shadow: false }));
    // coat hooks on the closet
    for (let i = 0; i < 3; i++) down.add(rod('#8c8880', 0.015, 0.15, [2.95, 1.7, 5.4 + i * 0.5], { rot: [0, 0, Math.PI / 2], mat: { metalness: 0.8, roughness: 0.3 } }));
    down.add(box(fabric('#9c3b32'), 0.12, 0.75, 0.42, [3.02, 1.28, 5.4], { r: 0.15 }));
  }

  // == Upstairs ================================================================
  // -- Our bedroom: the bunk bed by the window, the dresser, the laundry pile --
  {
    const bed = new THREE.Group();
    bed.position.set(16.35, 0, 2.6);
    bed.rotation.y = Math.PI / 2;
    const pine = wood('#b8936a');
    for (const sx of [-1.05, 1.05]) for (const sz of [-0.55, 0.55]) bed.add(box(pine, 0.1, 2.6, 0.1, [sx, 1.3, sz], { r: 0.04 }));
    for (const [y, blanket] of [[0.45, '#9c4a3a'], [1.65, '#3f5670']]) {
      bed.add(box(pine, 2.2, 0.12, 1.15, [0, y - 0.05, 0], { r: 0.04 }));
      bed.add(box(fabric('#ebe7df'), 2.1, 0.16, 1.05, [0, y + 0.08, 0], { r: 0.07 }));
      bed.add(box(fabric(blanket), 1.5, 0.06, 1.1, [-0.3, y + 0.17, 0], { r: 0.1 }));
      bed.add(box(fabric('#f1eee8'), 0.42, 0.12, 0.66, [0.78, y + 0.22, 0], { r: 0.25 }));
    }
    bed.add(box(pine, 2.2, 0.1, 0.06, [0, 2.0, -0.55], { r: 0.04 }));
    for (let i = 0; i < 4; i++) bed.add(box(pine, 0.5, 0.05, 0.06, [-0.85, 0.5 + i * 0.35, -0.62], { r: 0.02 }));
    rooms.bedroom.add(bed);

    const dresser = new THREE.Group();
    dresser.position.set(SPOTS.dresser.x, 0, 1.25);
    dresser.add(box(wood('#7a5638'), 1.5, 1.1, 0.6, [0, 0.6, 0], { r: 0.03 }));
    for (let i = 0; i < 3; i++) {
      dresser.add(box(wood('#86603f'), 1.38, 0.3, 0.03, [0, 0.27 + i * 0.35, 0.36], { r: 0.04 }));
      dresser.add(ball('#c9a24a', 0.03, [0, 0.27 + i * 0.35, 0.33], { mat: { metalness: 0.8, roughness: 0.3 } }));
    }
    dresser.add(box('#4a6f9a', 0.24, 0.32, 0.18, [-0.45, 1.31, 0], { r: 0.1 }));
    dresser.add(ball('#f0e2b8', 0.11, [0.45, 1.27, 0], { mat: { emissive: '#ffcf80', emissiveIntensity: 0.4 } }));
    spots.dresser = spotGroup('dresser', dresser);
    rooms.bedroom.add(spots.dresser);

    const pile = new THREE.Group();
    pile.position.set(SPOTS.laundry.x, 0, SPOTS.laundry.z);
    const cloth = ['#4a6f9a', '#a8483c', '#6f8f5a', '#ebe7df', '#d6b24c', '#7d6a8f', '#c8692f', '#8fb3bf'];
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4, rr = 0.15 + (i % 5) * 0.12;
      pile.add(ball(fabric(cloth[i % cloth.length]), [0.32, 0.13, 0.24], [Math.cos(a) * rr, 0.1 + (i / 16) * 0.55 * (1 - rr), Math.sin(a) * rr * 0.6], { rot: [0, a, 0.2 * Math.sin(i)], lo: true }));
    }
    spots.laundry = spotGroup('laundry', pile);
    parts.laundryPieces = [...pile.children];
    rooms.bedroom.add(spots.laundry);
    rooms.bedroom.add(mesh(new THREE.PlaneGeometry(2.4, 1.7), carpetMat('#2f4a5e', '#e4d6b4', '#a8483c'), { rot: [-Math.PI / 2, 0, 0], pos: [14.2, 0.01, 4.6], shadow: false }));
    sideWindow(up, MAIN_W, 5.3, 1.8, 1.2, 1.2, -1);
    // a little desk by the front
    rooms.bedroom.add(box(wood('#b8936a'), 1.4, 0.04, 0.65, [13.0, 0.74, 6.5], { r: 0.03 }));
    for (const a of [-0.6, 0.6]) rooms.bedroom.add(box(wood('#b8936a'), 0.04, 0.72, 0.6, [13.0 + a, 0.37, 6.5], { r: 0.02 }));
  }

  // -- Upstairs hall: the stairwell, a clock, and Jinu's door --
  {
    const [h0, h1, hz0] = STAIRS.hole;
    up.add(box('#fdf6e8', h1 - h0, 0.08, 0.08, [(h0 + h1) / 2, 0.9, hz0], { r: 0.03 }));
    for (let x = h0 + 0.3; x < h1; x += 0.45) up.add(rod('#fdf6e8', 0.025, 0.9, [x, 0.45, hz0]));
    up.add(box(wood('#5e3d28'), 0.09, 1.0, 0.09, [h1, 0.5, hz0]));
    up.add(box(wood('#5e3d28'), 0.09, 1.0, 0.09, [h0, 0.5, hz0]));
    up.add(box(fabric('#7a4a3e'), 1.0, 0.015, 1.6, [7.2, 0.01, 3.6], { r: 0.015, shadow: false }));

    // the clock on the hall closet
    up.add(mesh(new THREE.CircleGeometry(0.36, 32), texMat(T.clockFace()), { pos: [8.8, 1.85, 1.84], shadow: false, text: true }));
    up.add(mesh(new THREE.TorusGeometry(0.37, 0.03, 8, 32), mat('#2b2723', { metalness: 0.6, roughness: 0.35 }), { pos: [8.8, 1.85, 1.84] }));

    // Jinu's door, on the wall between the hall and the bathroom
    const dx = SPOTS.door.x;
    const d0 = 3.15, d1 = 4.65;
    for (const z of [d0, d1]) up.add(box('#fdf6e8', 0.16, 2.45, 0.12, [dx + 0.06, 1.22, z], { r: 0.04 }));
    up.add(box('#fdf6e8', 0.16, 0.14, d1 - d0 + 0.12, [dx + 0.06, DOOR_TOP + 0.05, (d0 + d1) / 2], { r: 0.04 }));
    const hinge = new THREE.Group();
    hinge.position.set(dx + 0.06, 0, d0 + 0.08);
    hinge.rotation.y = -Math.PI / 2;
    const panel = new THREE.Group();
    const doorPaint = mat('#ece6dc', { roughness: 0.45 });
    panel.add(box(doorPaint, 1.32, 2.3, 0.05, [0.66, 1.16, 0], { r: 0.02 }));
    panel.add(box(doorPaint, 0.95, 0.8, 0.03, [0.66, 1.65, -0.05], { r: 0.03 }));
    panel.add(box(doorPaint, 0.95, 0.8, 0.03, [0.66, 0.65, -0.05], { r: 0.03 }));
    panel.add(ball('#c9a24a', 0.06, [1.15, 1.1, -0.09], { mat: { metalness: 0.6, roughness: 0.3 } }));
    panel.add(mesh(new THREE.PlaneGeometry(0.42, 0.16), texMat(T.label('BATH', { bg: '#e9e2d4', fg: '#3f5670' })), { pos: [0.66, 2.0, -0.08], rot: [0, Math.PI, 0], shadow: false, text: true }));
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
    tub.add(box(porcelain, 2.4, 0.6, 1.1, [0, 0.3, 0], { r: 0.25 }));
    tub.add(box(mat('#bcd3d6', { roughness: 0.05, transparent: true, opacity: 0.8 }), 2.1, 0.03, 0.85, [0, 0.55, 0], { r: 0.02, shadow: false }));
    tub.add(rod('#c9ced6', 0.04, 0.3, [-1.0, 0.85, -0.3], { mat: { metalness: 0.6, roughness: 0.3 } }));
    for (let i = 0; i < 5; i++) tub.add(ball('#ffffff', 0.12 + (i % 2) * 0.05, [-0.6 + i * 0.3, 0.6, (i % 3) * 0.15 - 0.15], { lo: true, shadow: false }));
    tub.add(ball('#ffd23f', [0.12, 0.1, 0.1], [0.5, 0.72, 0.1]));
    up.add(tub);
    const sink = new THREE.Group();
    sink.position.set(3.25, 0, 5.6);
    sink.rotation.y = Math.PI / 2;
    sink.add(box(wood('#6e5542'), 0.9, 0.82, 0.55, [0, 0.42, 0], { r: 0.03 }));
    sink.add(box(porcelain, 0.92, 0.05, 0.58, [0, 0.855, 0.0], { r: 0.03 }));
    sink.add(box(mat('#dfe6e8', { metalness: 1, roughness: 0.03 }), 0.6, 0.8, 0.02, [0, 1.6, -0.27], { r: 0.01 }));
    sink.add(rod('#3d7fd9', 0.03, 0.18, [0.25, 1.0, 0.05]));
    sink.add(rod('#6cc070', 0.03, 0.18, [0.32, 1.0, 0.05]));
    up.add(sink);
    const loo = new THREE.Group();
    loo.position.set(5.4, 0, 6.6);
    loo.rotation.y = Math.PI;
    loo.add(rod(porcelain, 0.25, 0.42, [0, 0.21, 0.15]));
    loo.add(box(porcelain, 0.55, 0.6, 0.25, [0, 0.6, -0.15], { r: 0.06 }));
    loo.add(rod(porcelain, 0.27, 0.05, [0, 0.44, 0.15]));
    up.add(loo);
    up.add(box(fabric('#9fb0b3'), 1.2, 0.015, 0.7, [4.4, 0.01, 4.8], { r: 0.015, shadow: false }));
  }

  // -- The big bathroom, Mom and Appa's room, the guest room --
  {
    const loo = new THREE.Group();
    loo.position.set(0.45, 0, 4.4);
    loo.rotation.y = Math.PI / 2;
    loo.add(rod(porcelain, 0.25, 0.42, [0, 0.21, 0.15]));
    loo.add(box(porcelain, 0.55, 0.6, 0.25, [0, 0.6, -0.15], { r: 0.06 }));
    up.add(loo);
    up.add(box(wood('#6e5542'), 0.55, 0.82, 0.9, [0.45, 0.42, 3.2], { r: 0.03 }));
    up.add(box(porcelain, 2.4, 0.08, 1.6, [1.4, 0.05, 6.3], { r: 0.03 }));
    up.add(box(glass, 0.02, 2.0, 1.6, [2.6, 1.0, 6.3], { r: 0.01, shadow: false }));
    sideWindow(up, 0, 4.6, 1.9, 0.9, 0.8, 1);
    // the shower head, and the water that pours while the shower is on
    up.add(rod('#c9ced6', 0.07, 0.04, [0.8, 2.0, 6.3], { mat: { metalness: 0.7, roughness: 0.25 } }));
    up.add(box('#c9ced6', 0.6, 0.03, 0.03, [0.5, 2.05, 6.3], { r: 0.01, mat: { metalness: 0.7, roughness: 0.25 } }));
    const rain = new THREE.Group();
    rain.name = 'showerWater';
    rain.visible = false;
    const drop = new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.55, roughness: 0.05, emissive: '#6fa8d8', emissiveIntensity: 0.3 });
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4, r = 0.04 + (i % 4) * 0.035;
      rain.add(mesh(new THREE.CylinderGeometry(0.008, 0.008, 1.9, 4), drop, { pos: [0.8 + Math.cos(a) * r, 0, 6.3 + Math.sin(a) * r], shadow: false }));
    }
    up.add(rain);
    spots.toilet = spotGroup('toilet');
    spots.shower = spotGroup('shower');
    up.add(spots.toilet, spots.shower);

    const big = new THREE.Group();
    big.position.set(4.0, 0, -5.6);
    { const bd = F.bed({ w: 2.3, len: 2.3, head: '#5f7590', duvet: '#f2efe8', throwColour: '#c9a24a', pillows: 2 }); bd.position.z = -0.05; big.add(bd); }
    for (const sx of [-1, 1]) { const ns = F.cabinet({ w: 0.55, h: 0.6, d: 0.45, wood: '#4a2c1c', drawers: 2, legs: true }); ns.position.set(sx * 1.7, 0, -1.0); big.add(ns); }
    up.add(big);
    up.add(mesh(new THREE.PlaneGeometry(3.0, 2.0), carpetMat('#3f5670', '#e6dcc4', '#9a6a3e'), { rot: [-Math.PI / 2, 0, 0], pos: [4.0, 0.01, -2.9], shadow: false }));
    sideWindow(up, 0, -3.0, 1.8, 1.3, 1.3, 1);
    sideWindow(up, 0, -0.2, 1.8, 1.0, 1.2, 1);

    const guest = new THREE.Group();
    guest.position.set(14.6, 0, -5.4);
    guest.add(F.bed({ w: 1.8, len: 2.15, frame: '#6b4a32', head: '#b88f7e', duvet: '#f4efe6', throwColour: '#7f8f6c', pillows: 2 }));
    rooms.guest.add(guest);
    parts.guestDresser = new THREE.Group();          // its middle is 0.5 up (arrangeRooms places it)
    parts.guestDresser.position.set(10.0, 0.5, -6.8);
    { const c = F.cabinet({ w: 1.3, h: 1.0, d: 0.5, wood: '#6b4a32', drawers: 3 }); c.position.y = -0.5; parts.guestDresser.add(c); }
    rooms.guest.add(parts.guestDresser);
    sideWindow(up, MAIN_W, -3.4, 1.8, 1.3, 1.3, -1);
  }

  // == The basement ==============================================================
  buildBasement(basement);
  // light switches (see SWITCHES in logic.js)
  down.add(spots.lightLiving = lightSwitch('lightLiving', 8.39, -0.2, -Math.PI / 2));
  down.add(spots.lightKitchen = lightSwitch('lightKitchen', 8.61, 2.5, Math.PI / 2));
  basement.add(spots.lightBasement = lightSwitch('lightBasement', 17.09, 3.0, -Math.PI / 2));

  // -- the roof over the kitchen addition (part of the upstairs, so it hides with it) --
  {
    const w = HOUSE_W - MAIN_W + 0.4, d = FRONT_Z - 0.8 + 0.4;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), mat('#4d4f55', { roughness: 0.85 }));
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(w, 1.1, d);
    roof.position.set((MAIN_W + HOUSE_W) / 2, 0.55 - (FLOOR_H - WALL_H), (FRONT_Z + 0.8) / 2);
    roof.castShadow = true;
    roof.receiveShadow = true;
    up.add(roof);
  }

  return { house, floors, spots, parts };
}

// The basement: the steps down from the kitchen, the den, the laundry room, the pantry, the
// storage closet and the unfinished part, with earth all around (cut away at the front, like
// the rest of the dollhouse). Footprints match FURNITURE in logic.js.
// The unfinished part of the basement: bare joists, a beam on steel posts, ducts and pipes
// overhead, a furnace and a water heater, a workbench, small high windows with dusty light
// coming through them, stains on the concrete and cobwebs in the corners. Everything
// overhead is marked like a ceiling, so it shows only while the camera is inside the house
// and the bird's-eye view still looks straight down.
function unfinished(g) {
  const X0 = 0, X1 = 8.65, Z0 = BACK_Z, Z1 = 0.7, top = WALL_H;
  const over = new THREE.Group();
  over.userData.ceiling = true;
  g.add(over);
  const joistWood = wood('#b08a5e');
  // the subfloor of the kitchen above, seen between the joists
  const sub = mesh(new THREE.PlaneGeometry(X1 - X0, Z1 - Z0), pbr(surf.wood('#9c7a52'), { repeat: [3, 3] }), { rot: [Math.PI / 2, 0, 0], pos: [(X0 + X1) / 2, top - 0.004, (Z0 + Z1) / 2], shadow: false });
  sub.receiveShadow = false;
  over.add(sub);
  // joists every 40 cm, one mesh for all of them
  const nJ = Math.floor((X1 - X0) / 0.4);
  const joists = new THREE.InstancedMesh(new THREE.BoxGeometry(0.05, 0.24, Z1 - Z0), joistWood, nJ);
  const mtx = new THREE.Matrix4();
  for (let i = 0; i < nJ; i++) joists.setMatrixAt(i, mtx.makeTranslation(X0 + 0.25 + i * 0.4, top - 0.12, (Z0 + Z1) / 2));
  joists.castShadow = true;
  over.add(joists);
  // the main beam across the joists, on two steel posts
  over.add(box(wood('#8f6a44'), X1 - X0, 0.28, 0.2, [(X0 + X1) / 2, top - 0.38, -3.2], { r: 0.01 }));
  for (const x of [2.9, 5.8]) {
    g.add(rod('#4a4d52', 0.06, top - 0.52, [x, (top - 0.52) / 2, -3.2], { mat: { metalness: 0.6, roughness: 0.5 } }));
    g.add(box('#4a4d52', 0.2, 0.02, 0.2, [x, top - 0.52, -3.2], { r: 0.005, mat: { metalness: 0.6, roughness: 0.5 } }));
    g.add(box('#4a4d52', 0.22, 0.02, 0.22, [x, 0.01, -3.2], { r: 0.005, mat: { metalness: 0.6, roughness: 0.5 } }));
  }
  // a big sheet-metal duct from the furnace, with branches up through the floor
  const tin = mat('#b9bcc0', { metalness: 0.75, roughness: 0.38 });
  over.add(box(tin, 0.5, 0.3, 4.2, [0.7, top - 0.42, -0.7], { r: 0.01 }));
  over.add(box(tin, 6.4, 0.26, 0.4, [3.6, top - 0.4, -2.6], { r: 0.01 }));
  for (let x = 0.9; x < 7; x += 0.6) over.add(box('#9a9da2', 0.02, 0.27, 0.41, [x, top - 0.4, -2.6], { r: 0.002, shadow: false }));   // seams
  for (const x of [2.2, 4.6, 6.6]) over.add(rod(tin, 0.1, 0.3, [x, top - 0.22, -2.2]));
  // pipes: copper water lines and a grey drain pipe, along the joists
  const copper = mat('#b87048', { metalness: 0.8, roughness: 0.32 });
  for (const [x, r] of [[1.6, 0.018], [1.7, 0.018]]) over.add(mesh(new THREE.CylinderGeometry(r, r, Z1 - Z0, 8), copper, { pos: [x, top - 0.28, (Z0 + Z1) / 2], rot: [Math.PI / 2, 0, 0] }));
  over.add(mesh(new THREE.CylinderGeometry(0.05, 0.05, Z1 - Z0, 10), mat('#8c8f8a', { roughness: 0.6 }), { pos: [7.6, top - 0.3, (Z0 + Z1) / 2], rot: [Math.PI / 2, 0, 0] }));
  // wires stapled along a joist
  over.add(mesh(new THREE.CylinderGeometry(0.006, 0.006, Z1 - Z0, 4), mat('#e8e2d0'), { pos: [4.27, top - 0.2, (Z0 + Z1) / 2], rot: [Math.PI / 2, 0, 0], shadow: false }));

  // the furnace and the water heater, by the nook
  const furn = new THREE.Group();
  furn.position.set(0.65, 0, 2.15);
  furn.add(box(mat('#d8d6d0', { roughness: 0.5, metalness: 0.2 }), 0.95, 1.5, 1.15, [0, 0.75, 0], { r: 0.02 }));
  furn.add(box('#bcbab4', 0.02, 0.6, 0.9, [0.48, 0.5, 0], { r: 0.005 }));
  for (let i = 0; i < 6; i++) furn.add(box('#7a7870', 0.025, 0.02, 0.6, [0.49, 1.05 + i * 0.05, 0], { r: 0.003, shadow: false }));   // vents
  furn.add(box(tin, 0.5, top - 1.5 - 0.5, 0.5, [0, 1.5 + (top - 2.0) / 2, 0], { r: 0.01 }));
  furn.add(mesh(new THREE.CircleGeometry(0.04, 12), mat('#ff8a3a', { emissive: '#ff6a1a', emissiveIntensity: 1.5 }), { pos: [0.49, 0.32, 0.25], rot: [0, Math.PI / 2, 0], shadow: false }));   // the pilot light
  g.add(furn);
  const heater = new THREE.Group();
  heater.position.set(1.72, 0, 2.4);
  heater.add(rod(mat('#e9e8e2', { roughness: 0.4 }), 0.3, 1.45, [0, 0.725, 0]));
  heater.add(rod('#cfcdc6', 0.31, 0.04, [0, 1.47, 0]));
  heater.add(rod(copper, 0.02, top - 1.5, [0.12, 1.5 + (top - 1.5) / 2, 0]));
  heater.add(rod(copper, 0.02, top - 1.5, [-0.12, 1.5 + (top - 1.5) / 2, 0]));
  heater.add(box('#c9584a', 0.12, 0.16, 0.04, [0, 0.35, -0.3], { r: 0.01, shadow: false }));
  g.add(heater);

  // a workbench with a pegboard of tools, and paint cans
  const bench = new THREE.Group();
  bench.position.set(4.2, 0, -6.9);
  bench.add(box(wood('#a07a52'), 2.0, 0.06, 0.6, [0, 0.9, 0], { r: 0.01 }));
  for (const [x, z] of [[-0.95, -0.25], [0.95, -0.25], [-0.95, 0.25], [0.95, 0.25]]) bench.add(box(wood('#7a5638'), 0.07, 0.9, 0.07, [x, 0.45, z], { r: 0.01 }));
  bench.add(box(wood('#7a5638'), 1.9, 0.03, 0.5, [0, 0.2, 0], { r: 0.01 }));
  bench.add(box(mat('#b49a74', { roughness: 0.8 }), 1.8, 0.9, 0.02, [0, 1.6, -0.29], { r: 0.005 }));
  for (let i = 0; i < 7; i++) {
    const tx = -0.75 + i * 0.25, c = ['#c9584a', '#3d7fd9', '#7a7a7a', '#e0b54a'][i % 4];
    bench.add(box('#5a5a5a', 0.03, 0.22, 0.02, [tx, 1.65, -0.26], { r: 0.008, rot: [0, 0, (i % 3 - 1) * 0.2] }));
    bench.add(box(c, 0.06, 0.09, 0.03, [tx, 1.52, -0.26], { r: 0.01, shadow: false }));
  }
  bench.add(box('#3d7fd9', 0.45, 0.2, 0.22, [0.5, 1.03, 0.05], { r: 0.02 }));                 // a toolbox
  bench.add(rod('#8c8f93', 0.04, 0.12, [-0.5, 0.99, 0.1], { mat: { metalness: 0.6 } }));       // a jar of screws
  g.add(bench);
  for (const [x, z, c] of [[5.55, -5.9, '#e8e0c8'], [5.85, -5.95, '#7a9a4a'], [5.7, -5.65, '#c9584a']]) {
    g.add(rod(mat('#b9bcc0', { metalness: 0.7, roughness: 0.4 }), 0.12, 0.26, [x, 0.13, z]));
    g.add(rod(c, 0.121, 0.04, [x, 0.18, z], { shadow: false }));
  }

  // small high windows into window wells, and the dusty light that comes through them
  const wellMat = new THREE.MeshStandardMaterial({ color: '#d9e4cc', emissive: '#c9d8b4', emissiveIntensity: 0.9, roughness: 0.4 });
  const shaftMat = new THREE.MeshBasicMaterial({ color: '#ffe6b8', transparent: true, opacity: 0.07, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
  const moteMat = new THREE.MeshBasicMaterial({ color: '#fff1d0', transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  for (const x of [1.9, 6.9]) {
    const wz = BACK_Z + 0.11;
    g.add(mesh(new THREE.PlaneGeometry(0.85, 0.38), wellMat, { pos: [x, 2.62, wz], shadow: false }));
    g.add(box('#8e8a82', 1.0, 0.06, 0.2, [x, 2.4, wz + 0.05], { r: 0.01 }));                    // the sill
    g.add(box('#f1ece3', 0.04, 0.38, 0.05, [x, 2.62, wz + 0.01], { r: 0.005, shadow: false }));  // the middle bar
    // the shaft: a slanted beam of light down to a soft patch on the floor
    const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 2.9), shaftMat);
    shaft.position.set(x, 1.45, wz + 1.15);
    shaft.rotation.x = -0.88;
    shaft.renderOrder = 2;
    over.add(shaft);
    over.add(mesh(new THREE.PlaneGeometry(0.9, 0.6), new THREE.MeshBasicMaterial({ color: '#ffe2a8', transparent: true, opacity: 0.12, depthWrite: false, blending: THREE.AdditiveBlending }), { rot: [-Math.PI / 2, 0, 0], pos: [x, 0.012, wz + 2.3], shadow: false }));
    const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.008, 4, 3), moteMat, 18);
    for (let i = 0; i < 18; i++) {
      const t = (i * 0.618) % 1;
      motes.setMatrixAt(i, mtx.makeTranslation(x + Math.sin(i * 2.3) * 0.35, 2.4 - t * 1.9, wz + 0.4 + t * 1.6 + Math.cos(i * 1.7) * 0.15));
    }
    motes.name = 'dust';
    over.add(motes);
  }

  // the floor: an oil stain, damp rings, and a drain
  const stain = (x, z, r, c, o) => g.add(mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: o, roughness: 0.6, depthWrite: false }), { rot: [-Math.PI / 2, 0, 0], pos: [x, 0.004, z], shadow: false }));
  stain(6.2, -4.6, 0.45, '#3a3630', 0.35);
  stain(1.6, 1.2, 0.6, '#4a463e', 0.25);
  stain(3.8, -1.0, 0.3, '#2e2b27', 0.3);
  g.add(mesh(new THREE.CircleGeometry(0.12, 20), mat('#2b2b2b', { metalness: 0.5, roughness: 0.5 }), { rot: [-Math.PI / 2, 0, 0], pos: [4.4, 0.006, -4.0], shadow: false }));
  for (let i = -2; i <= 2; i++) g.add(box('#4a4a4a', 0.2, 0.004, 0.012, [4.4, 0.009, -4.0 + i * 0.04], { r: 0.001, shadow: false }));

  // cobwebs in the corners up by the joists
  const web = new THREE.MeshBasicMaterial({ color: '#f2f0ea', transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
  for (const [x, z, ry] of [[0.02, BACK_Z + 0.02, 0], [X1 - 0.1, BACK_Z + 0.02, Math.PI / 2], [0.02, 0.6, -Math.PI / 2]]) {
    const tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0.6, 0, 0), new THREE.Vector3(0, -0.5, 0.6)]);
    const w = new THREE.Mesh(tri, web);
    w.position.set(x, top - 0.25, z);
    w.rotation.y = ry;
    over.add(w);
  }
}

function buildBasement(g) {
  const S = CELLAR_STAIRS;
  // the earth around the basement walls, and under it
  const soil = pbr(surf.plaster('#6b5039'), { repeat: [6, 3] });
  const grass = mat('#5f7d3c', { roughness: 0.95 });
  const D = FLOOR_H + 0.2;
  for (const [x0, x1, z0, z1] of [[-9, -0.1, -16, FRONT_Z], [MAIN_W + 0.1, 30, -16, FRONT_Z], [-0.1, MAIN_W + 0.1, -16, BACK_Z - 0.1]]) {
    const earth = box(soil, x1 - x0, D, z1 - z0, [(x0 + x1) / 2, FLOOR_H - D / 2, (z0 + z1) / 2], { r: 0.01, shadow: false });
    earth.userData.wall = true;
    g.add(earth);
    g.add(box(grass, x1 - x0, 0.06, z1 - z0, [(x0 + x1) / 2, FLOOR_H + 0.03, (z0 + z1) / 2], { r: 0.01, shadow: false }));
  }
  g.add(box(soil, 40, 0.6, 24, [MAIN_W / 2, -0.32, -4], { r: 0.01, shadow: false }));

  // the steps up to the kitchen, under the main stairs
  const n = 16, run = (S.x1 - S.x0) / n, zc = (S.z0 + S.z1) / 2, depth = S.z1 - S.z0;
  const tread = pbr(surf.wood('#8a6a4a'), { repeat: [0.3, 1] });
  for (let i = 0; i < n; i++) {
    const h = ((i + 1) * FLOOR_H) / n;
    const step = box(paintMat, run + 0.01, h, depth, [S.x0 + run * (i + 0.5), h / 2, zc], { r: 0.02 });
    step.userData.wall = true;            // the stairs can hide Minu too
    step.userData.keep = true;            // but never fade (see the main stairs)
    g.add(step);
    g.add(box(tread, run + 0.04, 0.04, depth + 0.02, [S.x0 + run * (i + 0.5), h, zc], { r: 0.01, shadow: false }));
  }
  // a wall along the open side of the steps, with a handrail
  g.add(box(paintMat, S.x1 - S.x0, 1.0, 0.1, [(S.x0 + S.x1) / 2, 0.5, S.base[2] + 0.05], { r: 0.02 }));
  const len = Math.hypot(S.x1 - S.x0, FLOOR_H);
  const rail = box(wood('#5e3d28'), len, 0.06, 0.06, [0, 0, 0], { r: 0.03 });
  rail.position.set((S.x0 + S.x1) / 2, FLOOR_H / 2 + 0.9, S.base[2] + 0.05);
  rail.rotation.z = Math.atan2(FLOOR_H, S.x1 - S.x0);
  g.add(rail);

  // -- the den: a sofa facing the TV, a rug, a lamp
  const sofa = new THREE.Group();
  sofa.position.set(5.62, 0, 3.3);
  sofa.rotation.y = -Math.PI / 2;                  // facing the TV on the nook wall
  const cloth = fabric('#5c6b5a');
  sofa.add(box(cloth, 2.0, 0.3, 0.85, [0, 0.27, 0], { r: 0.1 }));
  sofa.add(box(cloth, 1.9, 0.55, 0.2, [0, 0.66, -0.33], { r: 0.2 }));
  for (const sx of [-1, 1]) sofa.add(box(cloth, 0.18, 0.55, 0.85, [sx * 0.92, 0.36, 0], { r: 0.15 }));
  for (const sx of [-1, 1]) sofa.add(box(cloth, 0.85, 0.14, 0.65, [sx * 0.43, 0.48, 0.05], { r: 0.15 }));
  sofa.add(box(fabric('#c9a24a'), 0.4, 0.36, 0.12, [-0.55, 0.7, -0.18], { r: 0.3, rot: [-0.2, 0, 0.1] }));
  g.add(sofa);
  g.add(box(wood('#4e3324'), 0.4, 0.5, 1.4, [3.35, 0.25, 3.3], { r: 0.03 }));
  const tv = box(mat('#111214', { roughness: 0.2, metalness: 0.3 }), 0.06, 0.75, 1.25, [3.4, 0.95, 3.3], { r: 0.01 });
  tv.name = 'tv';                       // its screen lights up when Minu flips it on
  tv.material = tv.material.clone();    // (its own material, so only the TV glows)
  g.add(tv);
  g.add(mesh(new THREE.PlaneGeometry(1.15, 0.65), mat('#1f2a3a', { roughness: 0.1, emissive: '#3a5a8a', emissiveIntensity: 0.25 }), { pos: [3.44, 0.95, 3.3], rot: [0, Math.PI / 2, 0], shadow: false }));
  g.add(mesh(new THREE.PlaneGeometry(2.4, 1.8), carpetMat('#6a3a2a', '#dccaa4', '#3f5636'), { rot: [-Math.PI / 2, 0, 0], pos: [4.4, 0.01, 3.3], shadow: false }));
  // a game controller left on the rug
  g.add(box('#2b2b2e', 0.16, 0.04, 0.1, [4.3, 0.03, 3.6], { r: 0.4, rot: [0, 0.6, 0] }));

  // -- the bar by the steps, with two stools
  g.add(box(wood('#5e3d28'), 2.3, 1.0, 0.6, [10.15, 0.5, 4.35], { r: 0.03 }));
  g.add(box(wood('#7a5638'), 2.45, 0.05, 0.7, [10.15, 1.03, 4.33], { r: 0.02 }));
  for (const x of [9.6, 10.7]) {
    g.add(rod('#2b2723', 0.02, 0.7, [x, 0.35, 3.8], { mat: { metalness: 0.7, roughness: 0.35 } }));
    g.add(rod(fabric('#9c3b32'), 0.18, 0.06, [x, 0.72, 3.8]));
  }

  // -- the laundry room: washer, dryer, a sink, the boiler, a drying rack, a basket
  const white = mat('#eeeeea', { roughness: 0.35 });
  const steel = mat('#c9ced6', { metalness: 0.7, roughness: 0.3 });
  const dark = mat('#20262c', { roughness: 0.1 });
  for (const x of [12.3, 13.6]) {
    const wg = new THREE.Group();               // the first one is the washer, which can dance
    wg.position.set(x, 0, 6.75);
    if (x === 12.3) wg.name = 'washer';
    wg.add(box(white, 1.2, 1.0, 0.8, [0, 0.5, 0], { r: 0.05 }));
    wg.add(mesh(new THREE.CircleGeometry(0.3, 28), dark, { pos: [0, 0.5, -0.41], rot: [0, Math.PI, 0], shadow: false }));
    wg.add(mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 28), steel, { pos: [0, 0.5, -0.41] }));
    wg.add(box('#d8d8d2', 1.15, 0.12, 0.05, [0, 0.9, -0.42], { r: 0.02, shadow: false }));
    g.add(wg);
  }
  g.add(box(white, 0.75, 0.85, 0.6, [14.8, 0.45, 6.85], { r: 0.05 }));
  g.add(rod('#c9ced6', 0.025, 0.35, [14.8, 1.05, 7.05], { mat: { metalness: 0.7, roughness: 0.25 } }));
  const boiler = new THREE.Group();
  boiler.position.set(16.6, 0, 6.4);
  boiler.add(rod('#8c8f93', 0.45, 1.7, [0, 0.85, 0], { mat: { metalness: 0.5, roughness: 0.45 } }));
  boiler.add(rod('#b0603a', 0.06, 1.6, [0.3, 2.5, 0.2], { mat: { metalness: 0.6, roughness: 0.4 } }));
  boiler.add(rod('#b0603a', 0.06, 1.6, [-0.25, 2.5, 0.25], { mat: { metalness: 0.6, roughness: 0.4 } }));
  boiler.add(box('#c9584a', 0.2, 0.1, 0.05, [0, 1.1, 0.46], { r: 0.2, shadow: false }));
  g.add(boiler);
  const basket = new THREE.Group();
  basket.position.set(15.4, 0, 3.8);
  basket.add(rod(fabric('#c9b48a'), 0.32, 0.4, [0, 0.2, 0]));
  for (let i = 0; i < 6; i++) basket.add(ball(fabric(['#4a6f9a', '#a8483c', '#ebe7df', '#6f8f5a'][i % 4]), [0.22, 0.09, 0.16], [Math.cos(i) * 0.12, 0.42 + (i % 3) * 0.04, Math.sin(i) * 0.12], { rot: [0, i, 0.3] }));
  g.add(basket);

  // -- shelves: jars in the pantry, boxes in the storage closet, boxes and an old bike out back
  const shelfWood = wood('#a07a52');
  const shelf = (x0, x1, z0, z1, fill) => {
    const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const y of [0.05, 0.6, 1.15, 1.7]) g.add(box(shelfWood, w, 0.04, d, [cx, y, cz], { r: 0.01 }));
    for (const [px, pz] of [[x0 + 0.03, z0 + 0.03], [x1 - 0.03, z0 + 0.03], [x0 + 0.03, z1 - 0.03], [x1 - 0.03, z1 - 0.03]]) g.add(box('#7a5638', 0.04, 1.75, 0.04, [px, 0.875, pz]));
    for (const y of [0.07, 0.62, 1.17, 1.72]) fill(y, x0, x1, z0, z1);
  };
  const jarCols = ['#c9584a', '#e0b54a', '#7a9a4a', '#c87a3a', '#e7e0cc', '#8a4a6a'];
  shelf(16.6, 17.1, -7.1, -2.65, (y, x0, x1, z0, z1) => {
    for (let z = z0 + 0.2, i = 0; z < z1 - 0.1; z += 0.28, i++) {
      g.add(rod(mat(jarCols[(i + Math.round(y * 10)) % jarCols.length], { roughness: 0.3 }), 0.08, 0.2, [(x0 + x1) / 2, y + 0.1, z]));
    }
  });
  const cardboard = mat('#b48a5a', { roughness: 0.9 });
  shelf(8.8, 12.95, -7.15, -6.65, (y, x0, x1, z0, z1) => {
    for (let x = x0 + 0.35, i = 0; x < x1 - 0.3; x += 0.75, i++) if ((i + Math.round(y * 10)) % 4 !== 3) g.add(box(cardboard, 0.6, 0.4, 0.42, [x, y + 0.21, (z0 + z1) / 2], { r: 0.02 }));
  });
  for (const [x, y, z, w, h, d, r] of [[0.9, 0, -6.4, 1.0, 0.7, 0.8, 0.1], [1.9, 0, -6.5, 0.8, 0.6, 0.7, -0.2], [1.3, 0.7, -6.4, 0.7, 0.5, 0.6, 0.3], [1.0, 0, -5.5, 0.9, 0.5, 0.7, 0]]) {
    g.add(box(cardboard, w, h, d, [x, y + h / 2, z], { r: 0.02, rot: [0, r, 0] }));
  }
  const bike = new THREE.Group();
  bike.position.set(6.6, 0, -6.7);
  for (const sx of [-0.55, 0.55]) bike.add(mesh(new THREE.TorusGeometry(0.33, 0.03, 8, 28), mat('#202124', { roughness: 0.7 }), { pos: [sx, 0.35, 0] }));
  bike.add(box('#3d7fd9', 1.0, 0.05, 0.05, [0, 0.62, 0], { r: 0.3, rot: [0, 0, 0.15] }));
  bike.add(box('#3d7fd9', 0.05, 0.4, 0.05, [-0.25, 0.48, 0], { r: 0.3, rot: [0, 0, 0.3] }));
  bike.add(box('#202124', 0.25, 0.06, 0.1, [-0.3, 0.72, 0], { r: 0.3 }));
  bike.add(box('#8c8f93', 0.05, 0.05, 0.45, [0.5, 0.85, 0], { r: 0.3 }));
  g.add(bike);

  unfinished(g);

  // bare bulbs, and the warm light they give
  for (const [x, z] of [[5.5, 3.0], [12.5, 2.5], [4.5, -1.6], [3.0, -5.2], [15.0, -4.8], [10.9, -4.8]]) {
    g.add(rod('#2b2723', 0.008, 0.4, [x, WALL_H - 0.2, z]));
    g.add(ball(mat('#fff4d6', { emissive: '#ffd99a', emissiveIntensity: 2.2 }), 0.07, [x, WALL_H - 0.42, z], { shadow: false }));
    g.add(rod('#b8a888', 0.003, 0.35, [x + 0.04, WALL_H - 0.62, z]));   // the pull chain
  }
  for (const [x, z, i] of [[5.2, 3.2, 9], [12.6, 2.4, 9], [4.2, -2.2, 7], [13.0, -4.8, 5]]) {
    const l = new THREE.PointLight('#ffd9a8', i, 9, 1.6);
    l.position.set(x, WALL_H - 0.6, z);
    g.add(l);
  }
}
