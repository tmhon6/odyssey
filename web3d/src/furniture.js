// Properly modelled furniture and props, all made in code: padded and buttoned upholstery with piping,
// turned wooden legs, panelled cabinets, tablecloths that hang in folds, china and glass.
// Every piece is built at the origin, standing on the floor (y = 0), facing +z.
// The way the upholstery is made (a finely divided box rounded like a pillow, then pressed in at the
// buttons, darker down in each dimple) follows golden-line's saloon (MIT, © StarKnightt); the code
// here is our own.
import * as THREE from 'three/webgpu';
import * as T from './textures.js';

// -- materials --------------------------------------------------------------------------------
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const lighter = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);
const tiled = (set, n) => {
  const out = {};
  for (const k of Object.keys(set)) { out[k] = set[k].clone(); out[k].repeat.set(n, n); }
  return out;
};

// Velvet and soft wool: a sheen at the edges where the pile catches the light.
export const velvet = (c) => once('vel' + c, () => {
  const set = tiled(T.fabricPBR(c, 31), 3);
  const m = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', map: set.map, normalMap: set.normalMap, roughness: 0.9, metalness: 0,
    sheen: 1, sheenColor: lighter(c, 0.45), sheenRoughness: 0.45, vertexColors: true,
  });
  m.normalScale.set(0.6, 0.6);
  return m;
});
export const leather = (c) => once('lea' + c, () => new THREE.MeshPhysicalMaterial({
  color: c, roughness: 0.5, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.45, vertexColors: true,
}));
export const linen = (c = '#f3eee4') => once('lin' + c, () => {
  const set = tiled(T.fabricPBR(c, 33), 3);
  return new THREE.MeshStandardMaterial({ color: '#ffffff', map: set.map, normalMap: set.normalMap, roughness: 0.95, vertexColors: true, side: THREE.DoubleSide });
});
// French-polished wood: grain under a glossy coat.
export const polished = (c) => once('pol' + c, () => {
  const set = T.woodPBR(c, 13);
  return new THREE.MeshPhysicalMaterial({
    map: set.map, normalMap: set.normalMap, roughness: 0.42, metalness: 0, clearcoat: 0.85, clearcoatRoughness: 0.12,
  });
});
export const paintedWood = (c) => once('pw' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.3 }));
export const brass = () => once('brass', () => new THREE.MeshStandardMaterial({ color: '#c9a050', metalness: 0.95, roughness: 0.28 }));
export const china = () => once('china', () => new THREE.MeshPhysicalMaterial({ color: '#f7f4ee', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
export const glassMat = () => once('glass', () => new THREE.MeshPhysicalMaterial({
  color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.22, envMapIntensity: 2.5, depthWrite: false,
}));

function put(group, geo, material, { pos = [0, 0, 0], rot = [0, 0, 0], scale = null, cast = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  m.position.set(...pos);
  m.rotation.set(...rot);
  if (scale) m.scale.set(...scale);
  m.castShadow = cast;
  m.receiveShadow = true;
  group.add(m);
  return m;
}

// -- shapes ----------------------------------------------------------------------------------------
// A padded block: a finely divided box rounded like a pillow. `tufts` presses buttons into its front
// (+z) or top (+y) face in a diamond pattern, and darkens the pile down in each dimple.
// `crown` lifts the middle of the top edge into an arch; `puff` makes the faces bulge a little.
const softCache = new Map();
export function soft(w, h, d, r, { step = 0.05, tufts = null, crown = 0, puff = 0.012 } = {}) {
  const key = [w, h, d, r, step, JSON.stringify(tufts), crown, puff].join();
  if (softCache.has(key)) return softCache.get(key);
  const n = (v) => Math.max(3, Math.ceil(v / step));
  const g = new THREE.BoxGeometry(w, h, d, n(w), n(h), n(d));
  const pos = g.attributes.position, nor = g.attributes.normal;
  const rad = Math.min(r, w * 0.499, h * 0.499, d * 0.499);
  const half = [w / 2, h / 2, d / 2];
  const buttons = [];
  if (tufts) {
    const { cols, rows, face = 'z' } = tufts;
    const [U, V] = face === 'z' ? [w, h] : [w, d];
    for (let j = 0; j < rows; j++) {
      const n2 = j % 2 ? cols - 1 : cols;
      for (let i = 0; i < n2; i++) buttons.push([((i + 0.5 + (j % 2) * 0.5) / cols - 0.5) * U * 0.86, ((j + 0.5) / rows - 0.5) * V * 0.8]);
    }
  }
  const sigma = tufts ? Math.min(w / tufts.cols, (tufts.face === 'z' ? h : d) / tufts.rows) * 0.32 : 1;
  const depth = tufts?.depth ?? 0.035;
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const p = [pos.getX(i), pos.getY(i), pos.getZ(i)];
    for (let k = 0; k < 3; k++) { const t = p[k] / half[k]; p[k] = Math.sign(t) * Math.abs(t) ** 0.7 * half[k]; }
    const c = p.map((v, k) => Math.max(-(half[k] - rad), Math.min(half[k] - rad, v)));
    const e = [p[0] - c[0], p[1] - c[1], p[2] - c[2]];
    const l = Math.hypot(...e);
    let q = p, nn = [nor.getX(i), nor.getY(i), nor.getZ(i)];
    if (l > 1e-6) { nn = e.map((v) => v / l); q = c.map((v, k) => v + nn[k] * rad); }
    // a little bulge in the middle of each face
    const bul = puff * (1 - (q[0] / half[0]) ** 2) * (1 - (q[1] / half[1]) ** 2) * (1 - (q[2] / half[2]) ** 2);
    q = q.map((v, k) => v + nn[k] * bul * 4);
    if (crown) q[1] += crown * Math.max(0, (q[1] + half[1]) / (2 * half[1])) * (1 - (q[0] / half[0]) ** 2);
    let shade = 1;
    if (tufts) {
      const face = tufts.face === 'z' ? 2 : 1;
      if (nn[face] > 0.3) {
        const [u, v] = face === 2 ? [q[0], q[1]] : [q[0], -q[2]];
        let dimple = 0;
        for (const [bx, by] of buttons) dimple += Math.exp(-((u - bx) ** 2 + (v - by) ** 2) / (2 * sigma * sigma));
        dimple = Math.min(1.2, dimple) * nn[face];
        q[face] -= dimple * depth;
        shade = 1 - 0.45 * Math.min(1, dimple);
      }
    }
    pos.setXYZ(i, q[0], q[1], q[2]);
    colors[i * 3] = colors[i * 3 + 1] = colors[i * 3 + 2] = shade;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.computeVertexNormals();
  g.userData.buttons = buttons;
  softCache.set(key, g);
  return g;
}

// A turned piece (a leg, a lamp base, a cup): `profile` is [radius, height] pairs from the bottom up.
export function turned(profile, seg = 20) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0005), y));
  return new THREE.LatheGeometry(pts, seg);
}
// A turned furniture leg of height h: a ring, a vase shape, then a taper to a small foot.
const legCache = new Map();
export function turnedLeg(h, r = 0.03) {
  const key = h + ':' + r;
  if (!legCache.has(key)) {
    legCache.set(key, turned([
      [r * 0.55, 0], [r * 0.7, 0.02 * h], [r * 0.55, 0.05 * h], [r * 0.65, 0.3 * h], [r * 1.05, 0.55 * h],
      [r * 1.1, 0.62 * h], [r * 0.7, 0.7 * h], [r * 1.15, 0.74 * h], [r * 1.15, 0.78 * h], [r * 0.85, 0.8 * h],
      [r * 0.9, 0.98 * h], [r * 0.95, h],
    ], 14));
  }
  return legCache.get(key);
}
// Piping: a thin cord following a path of points.
export function cord(points, r = 0.009) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
  return new THREE.TubeGeometry(curve, Math.max(8, points.length * 8), r, 6, false);
}
// A rolled arm: a padded roll lying front to back.
function roll(group, mat, x, y, z, len, rad) {
  put(group, new THREE.CylinderGeometry(rad, rad, len, 20, 1), mat, { pos: [x, y, z], rot: [Math.PI / 2, 0, 0] });
  for (const s of [-1, 1]) put(group, new THREE.SphereGeometry(rad, 20, 10), mat, { pos: [x, y, z + (s * len) / 2], scale: [1, 1, 0.35] });
}
function buttonsOn(group, geo, pos, face = 'z', r = 0.012) {
  const g = new THREE.SphereGeometry(r, 8, 6);
  const mat = once('button', () => new THREE.MeshStandardMaterial({ color: '#000000', roughness: 0.6, transparent: true, opacity: 0.55 }));
  for (const [u, v] of geo.userData.buttons) {
    const p = face === 'z' ? [pos[0] + u, pos[1] + v, pos[2]] : [pos[0] + u, pos[1], pos[2] - v];
    put(group, g, mat, { pos: p, cast: false });
  }
}

// -- seating ----------------------------------------------------------------------------------
// A deep-buttoned sofa with rolled arms, piping, loose seat cushions and turned feet.
export function sofa({ w = 2.6, d = 0.95, colour = '#5b6b7a', wood = '#3b2618', cushions = ['#c9a24a', '#e8dcc0'] } = {}) {
  const g = new THREE.Group();
  const cloth = velvet(colour);
  const seatH = 0.44, armW = 0.2, backD = 0.22;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(0.12, 0.028), polished(wood), { pos: [sx * (w / 2 - 0.1), 0, sz * (d / 2 - 0.1)] });
  put(g, soft(w, 0.2, d, 0.05), cloth, { pos: [0, 0.22, 0] });                                  // the base
  const back = soft(w - 0.1, 0.55, backD, 0.07, { tufts: { cols: 8, rows: 3 }, crown: 0.05 });
  put(g, back, cloth, { pos: [0, 0.6, -d / 2 + backD / 2] });
  buttonsOn(g, back, [0, 0.6, -d / 2 + backD - 0.03]);
  for (const s of [-1, 1]) {
    put(g, soft(armW, 0.36, d, 0.06), cloth, { pos: [s * (w / 2 - armW / 2), 0.47, 0] });
    roll(g, cloth, s * (w / 2 - armW / 2), 0.66, 0.02, d - 0.04, armW * 0.62);
    put(g, cord([[s * (w / 2 - armW / 2), 0.32, d / 2 + 0.005], [s * (w / 2 - armW / 2 - 0.08), 0.55, d / 2 + 0.01], [s * (w / 2 - armW / 2), 0.78, d / 2 - 0.02], [s * (w / 2 - armW / 2 + 0.11), 0.66, d / 2 - 0.02]]), cloth);
  }
  const inner = w - 2 * armW - 0.02, n = inner > 1.6 ? 3 : 2;
  for (let i = 0; i < n; i++) {
    const cw = inner / n;
    put(g, soft(cw - 0.01, 0.15, d - backD - 0.02, 0.06, { puff: 0.02 }), cloth, { pos: [-inner / 2 + cw * (i + 0.5), seatH, backD / 2 - 0.01] });
  }
  put(g, cord([[-w / 2 + 0.05, 0.33, d / 2 + 0.012], [w / 2 - 0.05, 0.33, d / 2 + 0.012]], 0.008), cloth);
  // scatter cushions, leaning back
  cushions.forEach((c, i) => {
    const s = i % 2 ? 1 : -1;
    put(g, soft(0.42, 0.42, 0.13, 0.1, { puff: 0.03 }), velvet(c), { pos: [s * (inner / 2 - 0.3), 0.72, -d / 2 + backD + 0.1], rot: [-0.25, s * -0.15, s * 0.08] });
  });
  return g;
}

// A wingback armchair: tall buttoned back with an arched top, wings, rolled arms, turned legs.
export function armchair({ colour = '#7a2e2a', wood = '#3b2618', material = null } = {}) {
  const g = new THREE.Group();
  const cloth = material ?? velvet(colour);
  const w = 0.86, d = 0.86;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(0.16, 0.026), polished(wood), { pos: [sx * 0.34, 0, sz * 0.33] });
  put(g, soft(w, 0.2, d, 0.05), cloth, { pos: [0, 0.26, 0] });
  put(g, soft(w - 0.26, 0.14, d - 0.24, 0.06, { puff: 0.02 }), cloth, { pos: [0, 0.42, 0.08] });
  const back = soft(w - 0.12, 0.78, 0.2, 0.08, { tufts: { cols: 4, rows: 4 }, crown: 0.08 });
  put(g, back, cloth, { pos: [0, 0.78, -d / 2 + 0.12], rot: [-0.1, 0, 0] });
  for (const s of [-1, 1]) {
    put(g, soft(0.12, 0.62, 0.42, 0.06), cloth, { pos: [s * (w / 2 - 0.06), 0.9, -d / 2 + 0.24], rot: [0, s * 0.25, 0] });   // the wings
    put(g, soft(0.14, 0.28, d - 0.1, 0.05), cloth, { pos: [s * (w / 2 - 0.07), 0.48, 0.03] });
    roll(g, cloth, s * (w / 2 - 0.07), 0.62, 0.05, d - 0.16, 0.085);
  }
  return g;
}

// A dining chair: turned front legs, an upholstered seat and a carved, arched open back.
export function diningChair({ colour = '#a8875a', wood = '#4a2c1c' } = {}) {
  const g = new THREE.Group();
  const wd = polished(wood);
  for (const s of [-1, 1]) put(g, turnedLeg(0.45, 0.022), wd, { pos: [s * 0.19, 0, 0.18] });
  // back legs run on up into the back posts, raked a little
  for (const s of [-1, 1]) put(g, new THREE.BoxGeometry(0.04, 0.98, 0.04), wd, { pos: [s * 0.19, 0.49, -0.2], rot: [-0.06, 0, 0] });
  put(g, new THREE.BoxGeometry(0.44, 0.07, 0.42), wd, { pos: [0, 0.43, 0] });
  put(g, soft(0.46, 0.08, 0.44, 0.035, { puff: 0.02 }), velvet(colour), { pos: [0, 0.49, 0.01] });
  // the carved back: an arched rail with a pierced vase-shaped splat
  const shape = new THREE.Shape();
  shape.moveTo(-0.19, 0); shape.lineTo(0.19, 0); shape.lineTo(0.19, 0.42);
  shape.quadraticCurveTo(0, 0.52, -0.19, 0.42); shape.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-0.15, 0.06); hole.lineTo(-0.05, 0.06); hole.bezierCurveTo(-0.03, 0.2, -0.1, 0.25, -0.05, 0.36);
  hole.lineTo(-0.15, 0.36); hole.closePath();
  const hole2 = new THREE.Path();
  hole2.moveTo(0.15, 0.06); hole2.lineTo(0.15, 0.36); hole2.lineTo(0.05, 0.36);
  hole2.bezierCurveTo(0.1, 0.25, 0.03, 0.2, 0.05, 0.06); hole2.closePath();
  shape.holes.push(hole, hole2);
  const back = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2, curveSegments: 10 });
  put(g, back, wd, { pos: [0, 0.55, -0.23], rot: [-0.08, 0, 0] });
  return g;
}

// -- tables -----------------------------------------------------------------------------------------
// A table with a moulded top on turned legs; `cloth` lays a tablecloth that hangs down in folds.
export function table({ w = 2.6, d = 1.2, h = 0.76, wood = '#4a2c1c', cloth = null, round = false } = {}) {
  const g = new THREE.Group();
  const wd = polished(wood);
  if (round) {
    put(g, new THREE.CylinderGeometry(w / 2, w / 2 - 0.02, 0.045, 48), wd, { pos: [0, h - 0.022, 0] });
    put(g, turned([[0.22, 0], [0.24, 0.03], [0.08, 0.08], [0.05, 0.2], [0.09, 0.42], [0.05, 0.6], [0.06, h - 0.05], [0.12, h - 0.04]], 24), wd);
  } else {
    put(g, soft(w, 0.045, d, 0.02, { step: 0.08, puff: 0 }), wd, { pos: [0, h - 0.022, 0] });
    put(g, new THREE.BoxGeometry(w - 0.2, 0.1, d - 0.2), wd, { pos: [0, h - 0.1, 0] });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(h - 0.045, 0.04), wd, { pos: [sx * (w / 2 - 0.12), 0, sz * (d / 2 - 0.12)] });
  }
  if (cloth) {
    const drop = 0.26;
    const cw = w + 2 * drop, cd = d + 2 * drop;
    const geo = new THREE.PlaneGeometry(cw, cd, 80, 48);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      let x = p.getX(i), z = p.getZ(i), y = 0;
      const ox = Math.max(0, Math.abs(x) - w / 2), oz = Math.max(0, Math.abs(z) - d / 2);
      const over = Math.max(ox, oz);
      if (over > 0) {
        // fold down over the edge, with soft waves along the hem
        const t = Math.min(1, over / 0.03);
        y = -Math.max(0, over - 0.015) * 1.05;
        const along = ox > oz ? z : x;
        const wave = Math.sin(along * 22) * 0.012 * Math.min(1, over / drop);
        if (ox > oz) x = Math.sign(x) * (w / 2 + 0.012 * t + wave); else z = Math.sign(z) * (d / 2 + 0.012 * t + wave);
      }
      p.setXYZ(i, x, y, z);
    }
    geo.computeVertexNormals();
    const cols = new Float32Array(p.count * 3).fill(1);
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    put(g, geo, linen(cloth), { pos: [0, h + 0.004, 0] });
  }
  return g;
}

// An oval coffee table with a shelf underneath.
export function coffeeTable({ w = 1.3, d = 0.7, wood = '#4a2c1c' } = {}) {
  const g = new THREE.Group();
  const wd = polished(wood);
  put(g, new THREE.CylinderGeometry(0.5, 0.49, 0.04, 40), wd, { pos: [0, 0.44, 0], scale: [w, 1, d] });
  put(g, new THREE.CylinderGeometry(0.45, 0.45, 0.025, 32), wd, { pos: [0, 0.12, 0], scale: [w, 1, d] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(0.42, 0.024), wd, { pos: [sx * w * 0.32, 0, sz * d * 0.28] });
  return g;
}

// -- cabinets ---------------------------------------------------------------------------------------
// A panelled cabinet: a plinth, doors or drawers with raised panels, brass knobs, a moulded top.
export function cabinet({ w = 2.0, h = 0.86, d = 0.48, wood = '#4a2c1c', doors = 3, drawers = 0, legs = false } = {}) {
  const g = new THREE.Group();
  const wd = polished(wood);
  const base = legs ? 0.14 : 0.06;
  if (legs) for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(base + 0.01, 0.024), wd, { pos: [sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06)] });
  else put(g, new THREE.BoxGeometry(w - 0.04, base, d - 0.04), wd, { pos: [0, base / 2, 0] });
  const bodyH = h - base - 0.04;
  put(g, new THREE.BoxGeometry(w, bodyH, d), wd, { pos: [0, base + bodyH / 2, 0] });
  put(g, soft(w + 0.06, 0.04, d + 0.05, 0.015, { step: 0.1, puff: 0 }), wd, { pos: [0, h - 0.02, 0.01] });
  const knob = brass();
  const front = d / 2;
  const rows = drawers > 0 ? drawers : 1, cols = drawers > 0 ? 1 : doors;
  const pw = w / cols, ph = bodyH / rows;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const cx = -w / 2 + pw * (i + 0.5), cy = base + ph * (j + 0.5);
      put(g, soft(pw - 0.04, ph - 0.04, 0.025, 0.006, { step: 0.12, puff: 0 }), wd, { pos: [cx, cy, front + 0.008] });
      put(g, soft(pw - 0.16, ph - 0.14, 0.02, 0.012, { step: 0.12, puff: 0.004 }), wd, { pos: [cx, cy, front + 0.02] });
      const kx = drawers > 0 ? [cx - pw * 0.25, cx + pw * 0.25] : [cx + (i % 2 ? -1 : 1) * (pw / 2 - 0.07)];
      for (const x of kx) put(g, new THREE.SphereGeometry(0.018, 12, 8), knob, { pos: [x, cy, front + 0.04] });
    }
  }
  return g;
}

// -- beds -------------------------------------------------------------------------------------------
// A bed with a buttoned headboard, a deep mattress, a soft duvet that drapes over the sides, pillows
// and a throw across the foot.
export function bed({ w = 1.9, len = 2.2, frame = '#4a2c1c', head = '#6c7d8f', duvet = '#eef0f2', throwColour = '#7a2e2a', pillows = 2 } = {}) {
  const g = new THREE.Group();
  const wd = polished(frame);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) put(g, turnedLeg(0.18, 0.035), wd, { pos: [sx * (w / 2 - 0.06), 0, -len / 2 + 0.06 + (sz > 0 ? len - 0.12 : 0)] });
  put(g, soft(w, 0.16, len, 0.02, { step: 0.12, puff: 0 }), wd, { pos: [0, 0.26, 0] });
  put(g, soft(w - 0.06, 0.24, len - 0.06, 0.06, { step: 0.08, puff: 0.01 }), linen('#f4f1ea'), { pos: [0, 0.46, 0] });
  const hb = soft(w + 0.1, 0.85, 0.12, 0.06, { tufts: { cols: Math.round(w * 4), rows: 3 }, crown: 0.07, step: 0.045 });
  put(g, hb, velvet(head), { pos: [0, 0.95, -len / 2 - 0.04] });
  buttonsOn(g, hb, [0, 0.95, -len / 2 + 0.02]);
  // the duvet: a thick soft quilt over the lower two thirds, hanging down at the sides
  const dl = len * 0.72;
  const quilt = new THREE.Group();
  put(quilt, soft(w + 0.06, 0.09, dl, 0.045, { step: 0.06, puff: 0.03 }), linen(duvet), { pos: [0, 0.6, len / 2 - dl / 2 + 0.03] });
  for (const s of [-1, 1]) put(quilt, soft(0.05, 0.3, dl, 0.024, { step: 0.08, puff: 0.01 }), linen(duvet), { pos: [s * (w / 2 + 0.03), 0.47, len / 2 - dl / 2 + 0.03] });
  g.add(quilt);
  // the turned-down top of the duvet
  put(g, soft(w + 0.04, 0.06, 0.28, 0.03, { step: 0.06, puff: 0.02 }), linen(duvet), { pos: [0, 0.66, len / 2 - dl + 0.12] });
  // a throw across the foot
  put(g, soft(w + 0.14, 0.04, 0.5, 0.02, { step: 0.06, puff: 0.01 }), velvet(throwColour), { pos: [0, 0.665, len / 2 - 0.35] });
  for (let i = 0; i < pillows; i++) {
    const x = pillows === 1 ? 0 : (i - (pillows - 1) / 2) * (w / pillows);
    put(g, soft(Math.min(0.72, w / pillows - 0.06), 0.16, 0.44, 0.08, { puff: 0.04 }), linen('#fbf9f4'), { pos: [x, 0.66, -len / 2 + 0.3], rot: [-0.35, 0, 0] });
  }
  return g;
}

// -- props ----------------------------------------------------------------------------------------------
export function plate(r = 0.13) {
  return turned([[0, 0], [r * 0.55, 0], [r * 0.6, 0.006], [r * 0.7, 0.008], [r, 0.02], [r * 1.02, 0.022], [r * 0.98, 0.024], [r * 0.7, 0.012], [0, 0.012]], 32);
}
export function cup() {
  return turned([[0, 0], [0.025, 0], [0.03, 0.005], [0.04, 0.04], [0.045, 0.065], [0.043, 0.066], [0.038, 0.04], [0.025, 0.01], [0, 0.01]], 24);
}
export function wineGlass() {
  return turned([[0, 0], [0.035, 0], [0.036, 0.003], [0.006, 0.006], [0.004, 0.09], [0.02, 0.1], [0.038, 0.14], [0.034, 0.19], [0.032, 0.19], [0.035, 0.14], [0.018, 0.105], [0, 0.1]], 24);
}
// A place setting: plate with a folded napkin, cup and saucer, glass, knife and fork.
export function placeSetting(group, x, y, z, ry = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = ry;
  const rim = once('rim', () => new THREE.MeshStandardMaterial({ color: '#c9a050', metalness: 0.9, roughness: 0.3 }));
  put(g, plate(0.13), china(), { cast: false });
  put(g, new THREE.TorusGeometry(0.118, 0.003, 4, 40), rim, { pos: [0, 0.021, 0], rot: [Math.PI / 2, 0, 0], cast: false });
  put(g, soft(0.11, 0.02, 0.16, 0.008, { step: 0.03, puff: 0.004 }), linen('#efe6d4'), { pos: [0, 0.025, 0], rot: [0, 0.3, 0], cast: false });
  put(g, plate(0.07), china(), { pos: [0.2, 0, -0.1], cast: false });
  put(g, cup(), china(), { pos: [0.2, 0.012, -0.1], cast: false });
  put(g, wineGlass(), glassMat(), { pos: [-0.17, 0, -0.14], cast: false });
  const steel = once('steel', () => new THREE.MeshStandardMaterial({ color: '#d8d8d8', metalness: 1, roughness: 0.2 }));
  put(g, new THREE.BoxGeometry(0.012, 0.004, 0.2), steel, { pos: [0.16, 0.002, 0.03], cast: false });
  put(g, new THREE.BoxGeometry(0.014, 0.004, 0.19), steel, { pos: [-0.16, 0.002, 0.03], cast: false });
  group.add(g);
  return g;
}
// A vase of flowers.
export function flowers(group, x, y, z, colours = ['#d9553f', '#f2c14a', '#f4ede0', '#c9406a']) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  put(g, turned([[0, 0], [0.05, 0], [0.075, 0.06], [0.07, 0.14], [0.035, 0.2], [0.04, 0.23], [0.035, 0.23]], 24), china());
  const stem = once('stem', () => new THREE.MeshStandardMaterial({ color: '#4f6a3a', roughness: 0.8 }));
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, rr = 0.03 + (i % 3) * 0.03, hgt = 0.33 + (i % 4) * 0.05;
    const tip = [Math.cos(a) * rr * 2, hgt, Math.sin(a) * rr * 2];
    put(g, cord([[0, 0.15, 0], [tip[0] * 0.5, hgt * 0.7, tip[2] * 0.5], tip], 0.004), stem, { cast: false });
    const petal = once('pet' + colours[i % colours.length], () => new THREE.MeshStandardMaterial({ color: colours[i % colours.length], roughness: 0.7 }));
    for (let k = 0; k < 5; k++) {
      const pa = (k / 5) * Math.PI * 2;
      put(g, new THREE.SphereGeometry(0.022, 8, 6), petal, { pos: [tip[0] + Math.cos(pa) * 0.02, tip[1], tip[2] + Math.sin(pa) * 0.02], scale: [1, 0.45, 0.7], rot: [0, -pa, 0.4] });
    }
  }
  group.add(g);
  return g;
}
