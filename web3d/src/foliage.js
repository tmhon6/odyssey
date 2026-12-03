// Trees and bushes with real branches and thousands of small leaf cards, instead of blobs.
// Each card is a picture of a spray of leaves with a see-through background. The cards' light
// comes from a round "crown" shape (each card faces out from the middle of the tree), so the
// crown shades softly like a real one: bright on the sunny side, darker inside and underneath.
// Ideas from golden-line's vegetation (MIT, © StarKnightt); the code here is our own.
import * as THREE from 'three/webgpu';
import * as T from './textures.js';
import { pbr } from './models.js';

function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// Shared pictures and materials, made the first time they are needed.
const shared = {};
function leafMat(kind) {
  const key = 'leaf' + kind;
  if (!shared[key]) {
    shared[key] = new THREE.MeshStandardMaterial({
      map: T.foliage(kind), alphaTest: 0.45, vertexColors: true, roughness: 0.8, metalness: 0,
    });
  }
  return shared[key];
}
function barkMat(patchy) {
  const key = patchy ? 'barkP' : 'bark';
  if (!shared[key]) {
    shared[key] = pbr(patchy ? T.barkPBR('#a69c86', { patchy: true }) : T.barkPBR('#4e3d30'), { repeat: [2, 3] });
  }
  return shared[key];
}

// A tapering branch from `a` to `b`.
function limb(geos, a, b, r0, r1) {
  const d = new THREE.Vector3().subVectors(b, a);
  const len = d.length();
  const g = new THREE.CylinderGeometry(r1, r0, len, 7, 1, true);
  g.translate(0, len / 2, 0);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  g.applyQuaternion(q);
  g.translate(a.x, a.y, a.z);
  geos.push(g);
}

function merge(geos) {
  // a small merge, so each tree's wood is one draw
  let n = 0, idx = 0;
  for (const g of geos) { n += g.attributes.position.count; idx += g.index.count; }
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), index = new Uint32Array(idx);
  let o = 0, oi = 0;
  for (const g of geos) {
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    uv.set(g.attributes.uv.array, o * 2);
    const gi = g.index.array;
    for (let i = 0; i < gi.length; i++) index[oi + i] = gi[i] + o;
    o += g.attributes.position.count; oi += gi.length;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

// Leaf cards. `cards` is a list of { p: centre, x: one edge direction * half size, y: the other,
// n: the light direction, c: colour }. Each card is drawn on both sides with the same light.
function cardMesh(cards, material) {
  const n = cards.length;
  const pos = new Float32Array(n * 8 * 3), nor = new Float32Array(n * 8 * 3), uv = new Float32Array(n * 8 * 2), col = new Float32Array(n * 8 * 3);
  const index = new Uint32Array(n * 12);
  const corners = [[-1, -1, 0, 0], [1, -1, 1, 0], [1, 1, 1, 1], [-1, 1, 0, 1]];
  cards.forEach((c, i) => {
    for (let side = 0; side < 2; side++) {
      const base = i * 8 + side * 4;
      corners.forEach(([a, b, u, v], k) => {
        const j = base + k;
        pos[j * 3] = c.p.x + c.x.x * a + c.y.x * b;
        pos[j * 3 + 1] = c.p.y + c.x.y * a + c.y.y * b;
        pos[j * 3 + 2] = c.p.z + c.x.z * a + c.y.z * b;
        nor[j * 3] = c.n.x; nor[j * 3 + 1] = c.n.y; nor[j * 3 + 2] = c.n.z;
        uv[j * 2] = u; uv[j * 2 + 1] = v;
        col[j * 3] = c.c.r; col[j * 3 + 1] = c.c.g; col[j * 3 + 2] = c.c.b;
      });
      const t = i * 12 + side * 6;
      const q = [base, base + 1, base + 2, base, base + 2, base + 3];
      if (side) q.reverse();
      index.set(q, t);
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  g.computeBoundingSphere();
  const m = new THREE.Mesh(g, material);
  m.castShadow = true;
  m.receiveShadow = true;
  m.userData.cards = n;
  return m;
}

// Shuffle, so drawing only the first part of the cards still covers the whole tree evenly.
function shuffle(list, r) {
  for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
  return list;
}

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
function randomCard(r, size) {
  // a random tilt, mostly facing sideways or up, like leaves on a twig
  const e = new THREE.Euler(r() * Math.PI * 2, r() * Math.PI * 2, r() * Math.PI * 2);
  const q = new THREE.Quaternion().setFromEuler(e);
  return { x: v3(size, 0, 0).applyQuaternion(q), y: v3(0, size, 0).applyQuaternion(q) };
}

// Colours from a hex with a little variety, kept a bit brighter because the leaf picture is mid-grey-green.
function leafColour(hex, r, shade, gain = 1.35) {
  const c = new THREE.Color(hex);
  const k = (0.82 + r() * 0.3) * shade * gain;
  return new THREE.Color(c.r * k * (0.95 + r() * 0.1), c.g * k, c.b * k * (0.95 + r() * 0.1));
}

// A broadleaf tree. `kind`: { leaf: 'broad' | 'maple', colours: [...], bark: { patchy }, trunk,
// spread, height }. `s` scales the whole tree.
export function broadleaf(s, seed, kind) {
  const r = rng(seed + 1);
  const group = new THREE.Group();
  const wood = [];
  const trunkH = kind.trunk * s;
  const top = v3((r() - 0.5) * 0.3 * s, trunkH, (r() - 0.5) * 0.3 * s);
  limb(wood, v3(0, 0, 0), top, 0.24 * s, 0.17 * s);
  // the crown: big limbs from the top of the trunk, smaller ones off them, leaves at the tips
  const spread = kind.spread * s, height = kind.height * s;
  const centre = v3(top.x, trunkH + height * 0.5, top.z);
  const tips = [];
  const nLimbs = 5 + Math.floor(r() * 3);
  for (let i = 0; i < nLimbs; i++) {
    const a = (i / nLimbs) * Math.PI * 2 + r() * 0.6;
    const up = 0.5 + r() * 0.5;
    const len = (0.55 + r() * 0.35) * Math.hypot(spread, height * 0.6);
    const dir = v3(Math.cos(a), up, Math.sin(a)).normalize();
    const start = top.clone().addScaledVector(v3(0, -1, 0), r() * trunkH * 0.2);
    const end = start.clone().addScaledVector(dir, len);
    limb(wood, start, end, 0.12 * s, 0.05 * s);
    tips.push(end);
    for (let k = 0; k < 3; k++) {
      const from = start.clone().lerp(end, 0.4 + r() * 0.5);
      const b = (r() - 0.5) * 1.6 + a;
      const d2 = v3(Math.cos(b), 0.3 + r() * 0.8, Math.sin(b)).normalize();
      const e2 = from.clone().addScaledVector(d2, len * (0.3 + r() * 0.3));
      limb(wood, from, e2, 0.05 * s, 0.02 * s);
      tips.push(e2);
    }
  }
  group.add(Object.assign(new THREE.Mesh(merge(wood), barkMat(kind.bark?.patchy)), { castShadow: true, receiveShadow: true }));

  // leaves: clusters round every tip, plus filler inside the crown's outer shell
  const cards = [];
  const size = (kind.leaf === 'maple' ? 0.45 : 0.55) * Math.sqrt(s);
  const per = kind.cards || 16;
  const add = (p) => {
    const out = p.clone().sub(centre);
    const h = (p.y - (centre.y - height * 0.6)) / (height * 1.2);     // 0 at the bottom of the crown, 1 at the top
    const reach = Math.min(1, out.length() / Math.max(spread, height * 0.5));
    const n = out.clone().normalize().multiplyScalar(0.8).add(v3(0, 0.45, 0)).normalize();
    const shade = 0.5 + 0.3 * Math.max(0, Math.min(1, h)) + 0.25 * reach;   // darker inside and underneath
    cards.push({ p, ...randomCard(r, size * (0.75 + r() * 0.5)), n, c: leafColour(kind.colours[Math.floor(r() * kind.colours.length)], r, shade) });
  };
  for (const t of tips) {
    for (let k = 0; k < per; k++) {
      const off = v3(r() - 0.5, r() - 0.4, r() - 0.5).normalize().multiplyScalar(Math.cbrt(r()) * 0.9 * s);
      add(t.clone().add(off));
    }
  }
  for (let k = 0; k < tips.length * per * 0.5; k++) {
    const d = v3(r() - 0.5, (r() - 0.35) * 0.9, r() - 0.5).normalize();
    const p = centre.clone().add(v3(d.x * spread, d.y * height * 0.6, d.z * spread).multiplyScalar(0.65 + r() * 0.35));
    add(p);
  }
  const leaves = cardMesh(shuffle(cards, r), leafMat(kind.leaf));
  group.add(leaves);
  return { group, leaves: [leaves] };
}

// A tall fir or spruce: tiers of drooping needle sprays round a straight trunk.
export function conifer(s, seed, { colour = '#3b5a3a', height = 7 } = {}) {
  const r = rng(seed + 7);
  const group = new THREE.Group();
  const H = height * s;
  const wood = [];
  limb(wood, v3(0, 0, 0), v3(0, H, 0), 0.18 * s, 0.03 * s);
  group.add(Object.assign(new THREE.Mesh(merge(wood), barkMat(false)), { castShadow: true, receiveShadow: true }));
  const cards = [];
  const tiers = 16;
  for (let i = 0; i < tiers; i++) {
    const t = i / tiers;
    const y = H * (0.12 + t * 0.86);
    const radius = (1 - t) * 1.9 * s + 0.25 * s;
    const n = Math.max(4, Math.round(12 * (1 - t) + 4));
    for (let k = 0; k < n; k++) {
      const a = (k / n) * Math.PI * 2 + r() * 0.5 + i * 0.7;
      const out = v3(Math.cos(a), 0, Math.sin(a));
      const len = radius * (0.8 + r() * 0.3);
      const droop = 0.25 + r() * 0.25 + t * 0.2;
      const along = out.clone().multiplyScalar(Math.cos(droop)).add(v3(0, -Math.sin(droop), 0));
      const sideways = v3(-out.z, 0, out.x);
      const roll = (r() - 0.5) * 0.8;
      const across = sideways.clone().multiplyScalar(Math.cos(roll)).add(v3(0, Math.sin(roll), 0)).multiplyScalar(len * 0.32);
      const p = v3(0, y, 0).addScaledVector(along, len * 0.55);
      const lightDir = out.clone().multiplyScalar(0.75).add(v3(0, 0.55, 0)).normalize();
      const shade = 0.55 + t * 0.35 + r() * 0.1;
      cards.push({ p, x: across, y: along.clone().multiplyScalar(len * 0.55), n: lightDir, c: leafColour(colour, r, shade, 1.5) });
    }
  }
  const leaves = cardMesh(shuffle(cards, r), leafMat('needle'));
  group.add(leaves);
  return { group, leaves: [leaves] };
}

// A low rounded shrub.
export function shrub(s, seed, colour = '#55743c') {
  const r = rng(seed + 3);
  const group = new THREE.Group();
  const cards = [];
  const centre = v3(0, 0.35 * s, 0);
  for (let k = 0; k < 90; k++) {
    const d = v3(r() - 0.5, r() * 0.8, r() - 0.5).normalize();
    const p = v3(d.x * 0.9 * s, d.y * 0.75 * s, d.z * 0.75 * s).multiplyScalar(0.6 + r() * 0.4);
    const n = p.clone().sub(centre).normalize().add(v3(0, 0.4, 0)).normalize();
    cards.push({ p, ...randomCard(r, 0.32 * s * (0.8 + r() * 0.4)), n, c: leafColour(colour, r, 0.6 + (p.y / s) * 0.5) });
  }
  const leaves = cardMesh(shuffle(cards, r), leafMat('broad'));
  group.add(leaves);
  return { group, leaves: [leaves] };
}

// Draw only part of each tree's leaves on slower phones (the cards are shuffled, so the tree
// just gets a little thinner).
export function setLeafAmount(meshes, f) {
  for (const m of meshes) m.geometry.setDrawRange(0, Math.max(12, Math.round(m.userData.cards * f)) * 12);
}

// Grass tufts: crossed cards of blades, scattered where the lawn shows.
export function grassTufts(areas, count, seed = 5, y = 0) {
  const r = rng(seed);
  const tex = T.grassBlades();
  const material = new THREE.MeshStandardMaterial({ map: tex, alphaTest: 0.5, roughness: 0.95, color: '#ffffff' });
  const geo = new THREE.BufferGeometry();
  const pos = [], uv = [], nor = [], idx = [];
  for (let k = 0; k < 2; k++) {
    const a = k * Math.PI / 2, cx = Math.cos(a) * 0.16, cz = Math.sin(a) * 0.16, b = pos.length / 3;
    pos.push(-cx, 0, -cz, cx, 0, cz, cx, 0.2, cz, -cx, 0.2, -cz);
    uv.push(0, 0, 1, 0, 1, 1, 0, 1);
    nor.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    idx.push(b, b + 1, b + 2, b, b + 2, b + 3, b + 2, b + 1, b, b + 3, b + 2, b);   // both sides, both lit from above
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  const m = new THREE.InstancedMesh(geo, material, count);
  const dummy = new THREE.Object3D();
  const total = areas.reduce((t, q) => t + (q[1] - q[0]) * (q[3] - q[2]), 0);
  const col = new THREE.Color();
  for (let i = 0; i < count; i++) {
    let pick = r() * total, q = areas[0];
    for (const a of areas) { const ar = (a[1] - a[0]) * (a[3] - a[2]); if (pick < ar) { q = a; break; } pick -= ar; }
    dummy.position.set(q[0] + r() * (q[1] - q[0]), y, q[2] + r() * (q[3] - q[2]));
    dummy.rotation.set(0, r() * Math.PI, 0);
    dummy.scale.setScalar(0.7 + r() * 0.8);
    dummy.updateMatrix();
    m.setMatrixAt(i, dummy.matrix);
    m.setColorAt(i, col.setHSL(0.19 + r() * 0.04, 0.28, 0.62 + r() * 0.12));
  }
  m.receiveShadow = true;
  return m;
}
