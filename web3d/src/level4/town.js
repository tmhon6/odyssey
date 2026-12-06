// Level 4's made-up neighbourhood on the way to Lantern Hill School: a painted asphalt street with
// kerbs and pavements, little gabled houses with porches, big leafy trees, grass on the verges,
// the school at the end, and the bedroom Jinu gets dressed in. The same sky, haze, warm low sun,
// grass and trees as Levels 1, 3 and 12. Nothing here is a real place.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createSky, createLights } from '../render.js';
import { mat, mesh, box, rod, pbr, roundedBox } from '../models.js';
import { broadleaf, conifer, shrub, grassTufts, setLeafAmount, setGrassAmount } from '../foliage.js';
import * as T from '../textures.js';

const OAK = { leaf: 'broad', colours: ['#5f8240', '#6d8d45', '#557a3c', '#7f9a4a'], trunk: 2.4, spread: 2.4, height: 3.2, cards: 16 };
const LINDEN = { leaf: 'broad', colours: ['#86a04c', '#9aae55', '#b0a44a'], trunk: 2.8, spread: 2.0, height: 3.4, cards: 16 };
const MAPLE = { leaf: 'maple', colours: ['#c0562c', '#d0742e', '#a8442a', '#d99a3a'], trunk: 1.6, spread: 2.0, height: 2.4, cards: 14 };

/** A strip along the curve between two offsets from its middle, at height y (v counts metres along). */
function ribbon(samples, tangents, a, b, y, vScale = 1) {
  const pos = [], uv = [], idx = [];
  let dist = 0;
  samples.forEach((pt, i) => {
    if (i) dist += pt.distanceTo(samples[i - 1]);
    const t = tangents[i], sx = -t.z, sz = t.x;
    pos.push(pt.x + sx * a, y, pt.z + sz * a, pt.x + sx * b, y, pt.z + sz * b);
    uv.push(0, dist * vScale, 1, dist * vScale);
    if (i < samples.length - 1) { const v = i * 2; idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  if (g.attributes.normal.getY(0) < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx); g.computeVertexNormals();
  }
  return g;
}
/** The upright face of a kerb along the curve, at offset a, from the road up to height h. */
function kerbFace(samples, tangents, a, h, facing) {
  const pos = [], idx = [];
  samples.forEach((pt, i) => {
    const t = tangents[i], sx = -t.z, sz = t.x;
    pos.push(pt.x + sx * a, 0.03, pt.z + sz * a, pt.x + sx * a, h, pt.z + sz * a);
    if (i < samples.length - 1) { const v = i * 2; idx.push(v, v + 2, v + 1, v + 1, v + 2, v + 3); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  // make the face look in toward the road
  const n = new THREE.Vector3().fromBufferAttribute(g.attributes.normal, 0), t0 = tangents[0];
  if ((n.x * -t0.z + n.z * t0.x) * facing < 0) {
    for (let i = 0; i < idx.length; i += 3) [idx[i + 1], idx[i + 2]] = [idx[i + 2], idx[i + 1]];
    g.setIndex(idx); g.computeVertexNormals();
  }
  return g;
}

// A little gabled house, facing `face` (radians), about 5 m wide: painted siding or brick walls,
// a shingle roof, white-trimmed windows, a front door with a step and a porch light, a chimney.
const WALLS = ['#e8dcc4', '#c9d6e0', '#e6c9a8', '#d8e2c8', '#f0e6d6', '#c97f62'];
const ROOFS = ['#5a4a44', '#4e5361', '#6a3a30', '#3f4a3e'];
const DOORS = ['#2f5d8a', '#8a2f3a', '#3f6a3f', '#5a3a2a', '#c9a040'];
let houseSets = null;
function house(x, z, face, i) {
  houseSets ??= {
    siding: T.tilePBR('#f2ede4', '#b8b2a6', { tiles: 1, seed: 9, aspect: 12 }),
    brick: T.brickPBR('#a46a52', '#d2c6b2', { rows: 24, seed: 21 }),
    glass: mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 }),
  };
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = face;
  const w = 5, d = 4.4, h = 2.9;
  const isBrick = i % 4 === 3;
  const wallMat = pbr(isBrick ? houseSets.brick : houseSets.siding, { repeat: isBrick ? [w / 2.4, h / 2.4] : [w / 2, h / 2], color: new THREE.Color(isBrick ? '#d8b8a8' : WALLS[i % WALLS.length]) });
  g.add(mesh(new THREE.BoxGeometry(w, h, d), wallMat, { pos: [0, h / 2, 0] }));
  // gable roof: a prism, plus the gable ends in the wall colour
  const roofCol = ROOFS[i % ROOFS.length];
  const shape = new THREE.Shape([new THREE.Vector2(-d / 2 - 0.35, 0), new THREE.Vector2(d / 2 + 0.35, 0), new THREE.Vector2(0, 1.9)]);
  const roof = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: w + 0.5, bevelEnabled: false }), mat(roofCol, { roughness: 0.85 }));
  roof.rotation.y = Math.PI / 2; roof.position.set(-(w + 0.5) / 2, h, 0); roof.castShadow = true; roof.receiveShadow = true;
  g.add(roof);
  const gable = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(0, 1.6)]);
  for (const s of [-1, 1]) {
    const ge = new THREE.Mesh(new THREE.ExtrudeGeometry(gable, { depth: 0.05, bevelEnabled: false }), mat(isBrick ? '#e8dcc4' : WALLS[i % WALLS.length], { roughness: 0.8 }));
    ge.rotation.y = Math.PI / 2; ge.position.set(s * (w / 2 - 0.03), h, 0); g.add(ge);
  }
  g.add(box('#8a6a5a', 0.5, 1.4, 0.5, [w * 0.25, h + 1.3, -d * 0.15], { r: 0.02 }));        // chimney
  // the front (toward +z): door, step, porch light, windows with white frames
  const fz = d / 2;
  g.add(box('#f4f1ea', 1.15, 2.1, 0.08, [0, 1.05, fz + 0.02], { r: 0.01, shadow: false }));
  g.add(box(DOORS[i % DOORS.length], 0.95, 1.95, 0.06, [0, 1.0, fz + 0.05], { r: 0.01, shadow: false }));
  g.add(box('#d9c27a', 0.06, 0.06, 0.06, [0.36, 1.0, fz + 0.1], { r: 0.01, mat: { metalness: 0.8, roughness: 0.3 }, shadow: false }));
  g.add(box('#bdb6aa', 1.6, 0.16, 0.8, [0, 0.08, fz + 0.4], { r: 0.02 }));
  g.add(box('#fff2c8', 0.14, 0.22, 0.1, [0.75, 1.9, fz + 0.06], { r: 0.03, mat: { emissive: new THREE.Color('#ffd890'), emissiveIntensity: 0.6 }, shadow: false }));
  for (const sx of [-1, 1]) {
    g.add(box('#f4f1ea', 1.15, 1.25, 0.08, [sx * 1.6, 1.55, fz + 0.02], { r: 0.01, shadow: false }));
    g.add(box(houseSets.glass, 0.95, 1.05, 0.04, [sx * 1.6, 1.55, fz + 0.05], { r: 0.005, shadow: false }));
    g.add(box('#f4f1ea', 0.95, 0.05, 0.05, [sx * 1.6, 1.55, fz + 0.08], { r: 0.005, shadow: false }));
    g.add(box('#f4f1ea', 1.3, 0.08, 0.16, [sx * 1.6, 0.9, fz + 0.08], { r: 0.01, shadow: false }));
    // a window on each side wall too
    g.add(box(houseSets.glass, 0.05, 1.0, 0.9, [sx * (w / 2 + 0.02), 1.55, 0], { r: 0.005, shadow: false }));
  }
  return g;
}

/**
 * Build the town round the road. curve: the road's centre line; samples: points along it;
 * ROAD_W: its width. obstacles: where to put houses (r > 2) and trees (r < 1), filled by the caller.
 * Returns { group, lights, follow(x, z), setQuality(q), animate(t), school }.
 */
export function buildTown({ scene, renderer, curve, samples, ROAD_W, spots }) {
  const g = new THREE.Group();
  createSky(scene, renderer);
  const lights = createLights(scene);
  const NS = samples.length - 1;
  const tangents = samples.map((_, i) => curve.getTangentAt(i / NS));

  // the ground: a lawn under everything
  const lawn = mesh(new THREE.PlaneGeometry(700, 700), pbr(T.lawnPBR([140, 140])), { rot: [-Math.PI / 2, 0, 0], pos: [150, -0.02, -200], shadow: false });
  g.add(lawn);

  // the street: painted asphalt, then a kerb and a pavement on each side
  const asphalt = pbr(T.asphaltPBR(), { repeat: [1, 1] });
  asphalt.map.repeat.set(1, 1);
  const road = mesh(ribbon(samples, tangents, -ROAD_W / 2, ROAD_W / 2, 0.03, 1 / 6), asphalt, { shadow: false });
  g.add(road);
  const paving = pbr(T.tilePBR('#c9c4ba', '#a8a298', { tiles: 2, seed: 12 }), { repeat: [1, 1] });
  const kerbM = mat('#b8b4ac', { roughness: 0.9 });
  for (const s of [-1, 1]) {
    const a = s * (ROAD_W / 2), b = s * (ROAD_W / 2 + 0.25), c = s * (ROAD_W / 2 + 2.1);
    g.add(mesh(ribbon(samples, tangents, a, b, 0.14, 1), kerbM, { shadow: false }));
    g.add(mesh(kerbFace(samples, tangents, a, 0.14, -s), kerbM, { shadow: false }));
    g.add(mesh(ribbon(samples, tangents, b, c, 0.12, 1 / 1.6), paving, { shadow: false }));
  }

  // grass along the verges, beyond the pavements (little patches all the way along)
  const patches = [];
  for (let i = 0; i < NS; i += 6) {
    const pt = samples[i], t = tangents[i];
    for (const s of [-1, 1]) {
      const d = ROAD_W / 2 + 4.2, cx = pt.x - t.z * s * d, cz = pt.z + t.x * s * d;
      if (samples.some((q) => (q.x - cx) ** 2 + (q.z - cz) ** 2 < (ROAD_W / 2 + 3.5) ** 2)) continue;
      patches.push([cx - 1.6, cx + 1.6, cz - 1.6, cz + 1.6]);
    }
  }
  const grass = patches.length ? grassTufts(patches, 9000, 13, 0) : null;
  if (grass) g.add(grass);

  // houses and trees where the caller marked them
  const leaves = [], trees = [];
  let hi = 0;
  for (const sp of spots) {
    if (sp.kind === 'house') g.add(house(sp.x, sp.z, sp.face, hi++));
    else {
      const kind = [OAK, LINDEN, OAK, MAPLE][sp.i % 4];
      const made = sp.i % 7 === 3 ? conifer(1.1, sp.i, { colour: '#34503a' }) : broadleaf(1.1 + (sp.i % 3) * 0.15, sp.i + 1, kind);
      made.group.position.set(sp.x, 0, sp.z); made.group.rotation.y = sp.i * 1.3;
      leaves.push(...made.leaves); trees.push(made.group); g.add(made.group);
    }
  }
  // bushes by some of the houses
  spots.filter((s) => s.kind === 'house').forEach((s, i) => {
    for (const k of [-1, 1]) {
      const made = shrub(0.9, 60 + i * 2 + k, ['#4d6b38', '#58753d', '#526f3a'][i % 3]);
      made.group.position.set(s.x + Math.cos(s.face) * k * 2.2 + Math.sin(s.face) * 2.8, 0, s.z - Math.sin(s.face) * k * 2.2 + Math.cos(s.face) * 2.8);
      leaves.push(...made.leaves); g.add(made.group);
    }
  });

  scene.add(g);
  let qualFor = null;
  return {
    group: g, lights, road,
    follow(x, z) { lights.follow(x, 0, z); },
    setQuality(q) {
      if (qualFor === q) return;
      qualFor = q;
      lights.setShadowSize(Math.min(2048, q.shadow));
      setLeafAmount(leaves, q.leaves * 0.85);
      if (grass) setGrassAmount(grass, q.leaves);
    },
    animate(t) { for (const tr of trees) tr.rotation.z = Math.sin(t * 0.7 + tr.position.x) * 0.008; },
  };
}

/** Lantern Hill School: a brick school with white trim, tall windows, steps and columns at the
 * door, a flagpole, a low fence, and the gate where the race finishes (faces +z). */
export function makeSchool(ROAD_W, sign) {
  const g = new THREE.Group();
  const brick = pbr(T.brickPBR('#a46a52', '#d2c6b2', { rows: 32, seed: 21 }), { repeat: [24 / 2.4, 8 / 2.4] });
  const w = 24, h = 8, d = 9, z0 = -8;
  g.add(mesh(new THREE.BoxGeometry(w, h, d), brick, { pos: [0, h / 2, z0] }));
  g.add(box('#ece6da', w + 0.4, 0.45, d + 0.4, [0, h + 0.22, z0], { r: 0.03 }));
  g.add(box('#ece6da', w + 0.1, 0.25, 0.2, [0, h / 2, z0 + d / 2 + 0.06], { r: 0.02 }));
  const glass = mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 });
  for (let i = 0; i < 8; i++) for (const y of [2.1, 6.0]) {
    const x = -w / 2 + 1.8 + i * ((w - 3.6) / 7);
    if (Math.abs(x) < 2.5 && y < 3) continue;
    g.add(box('#ece6da', 1.7, 2.3, 0.08, [x, y, z0 + d / 2 + 0.03], { r: 0.01, shadow: false }));
    g.add(box(glass, 1.5, 2.1, 0.04, [x, y, z0 + d / 2 + 0.07], { r: 0.005, shadow: false }));
    g.add(box('#ece6da', 0.06, 2.1, 0.05, [x, y, z0 + d / 2 + 0.1], { r: 0.005, shadow: false }));
  }
  // the entrance: steps, columns, a little pediment, double doors
  for (let s = 0; s < 3; s++) g.add(box('#d8d2c6', 5.5 - s * 0.4, 0.18, 1.6 - s * 0.4, [0, 0.09 + s * 0.18, z0 + d / 2 + 0.9 - s * 0.2], { r: 0.02 }));
  for (const x of [-2, -0.7, 0.7, 2]) g.add(rod('#f4f1ea', 0.16, 3.6, [x, 2.3, z0 + d / 2 + 1.1]));
  g.add(box('#f4f1ea', 5, 0.4, 1.4, [0, 4.25, z0 + d / 2 + 0.8], { r: 0.03 }));
  g.add(box('#3f5a7a', 2.2, 2.7, 0.08, [0, 1.85, z0 + d / 2 + 0.06], { r: 0.02, shadow: false }));
  sign.position.set(0, 4.9, z0 + d / 2 + 1.52); g.add(sign);
  // the flagpole and its flag
  g.add(rod('#d0d6e0', 0.06, 9, [-7, 4.5, z0 + d / 2 + 3], { mat: { metalness: 0.8, roughness: 0.3 } }));
  const flag = box('#3f7fd9', 1.6, 1.0, 0.03, [-6.15, 8.3, z0 + d / 2 + 3], { r: 0.005 });
  g.add(flag);
  g.userData.flag = flag;
  // a low fence either side of the gate, and the gate posts
  for (const s of [-1, 1]) {
    for (let i = 0; i < 9; i++) g.add(box('#e8e4dc', 0.08, 1.1, 0.08, [s * (ROAD_W / 2 + 1.2 + i * 0.9), 0.55, 0.3], { r: 0.02 }));
    g.add(box('#e8e4dc', 8.2, 0.08, 0.06, [s * (ROAD_W / 2 + 4.8), 0.95, 0.3], { r: 0.01 }));
    g.add(box('#e8e4dc', 8.2, 0.08, 0.06, [s * (ROAD_W / 2 + 4.8), 0.45, 0.3], { r: 0.01 }));
    g.add(mesh(roundedBox(0.6, 2.6, 0.6, 0.05), pbr(T.brickPBR('#a46a52', '#d2c6b2', { rows: 32, seed: 21 }), { repeat: [0.3, 1] }), { pos: [s * (ROAD_W / 2 + 0.6), 1.3, 0.3] }));
    g.add(box('#ece6da', 0.75, 0.15, 0.75, [s * (ROAD_W / 2 + 0.6), 2.67, 0.3], { r: 0.03 }));
  }
  return g;
}

/** The bedroom Jinu gets dressed in: wood floor, papered walls with a white skirting, a rug, the
 * bed with a blanket and pillow, a dresser and a little table. */
export function makeBedroom() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.BoxGeometry(12, 0.1, 9), pbr(T.woodFloorPBR('#b08458', { rows: 12, repeat: [2, 1.5] })), { pos: [0, 0.05, 0], shadow: false }));
  g.add(mesh(new THREE.PlaneGeometry(5.5, 3.6), pbr(T.carpetPBR('#3f5a7a', '#e8d9b8', '#c9a040')), { rot: [-Math.PI / 2, 0, 0], pos: [0.5, 0.11, 0.3], shadow: false }));
  const paper = pbr(T.wallpaperPBR('#cfdbe6', '#e4ecf2', 'stars', 22), { repeat: [5, 0.6] });
  const walls = [[12, 1.2, 0.2, 0, -4.5], [0.2, 1.2, 9, -6, 0], [0.2, 1.2, 3.5, 6, -2.75], [0.2, 1.2, 3.5, 6, 2.75]];
  for (const [w, h, d, x, z] of walls) {
    g.add(mesh(new THREE.BoxGeometry(w, h, d), paper, { pos: [x, h / 2, z] }));
    g.add(box('#f4f1ea', w + 0.02, 0.12, d + 0.02, [x, 0.06, z], { r: 0.01, shadow: false }));
  }
  g.add(box('#efe1c8', 12, 0.3, 0.2, [0, 0.15, 4.5], { r: 0.02 }));
  // the bed: frame, mattress, blanket, pillow
  const blanket = pbr(T.fabricPBR('#5e8ad0', 7));
  g.add(box('#8a5a3a', 2.5, 0.3, 3.5, [-4.4, 0.15, -2.4], { r: 0.04 }));
  g.add(box('#f4f1ea', 2.3, 0.22, 3.3, [-4.4, 0.4, -2.4], { r: 0.08 }));
  g.add(box(blanket, 2.4, 0.12, 2.4, [-4.4, 0.53, -1.95], { r: 0.06 }));
  g.add(box('#ffffff', 1.6, 0.18, 0.7, [-4.4, 0.6, -3.65], { r: 0.09 }));
  g.add(box('#8a5a3a', 2.5, 1.0, 0.12, [-4.4, 0.5, -4.15], { r: 0.03 }));
  // dresser with drawers and knobs
  g.add(box('#a06a42', 1.6, 0.8, 0.8, [2.5, 0.4, -4], { r: 0.03 }));
  for (const y of [0.22, 0.55]) {
    g.add(box('#b07a52', 1.45, 0.28, 0.04, [2.5, y, -3.6], { r: 0.02, shadow: false }));
    g.add(box('#d9c27a', 0.12, 0.04, 0.04, [2.5, y, -3.57], { r: 0.01, shadow: false }));
  }
  // the little table
  g.add(box('#d9b07a', 1.6, 0.08, 1.2, [-1, 0.68, 3], { r: 0.02 }));
  for (const [dx, dz] of [[-0.7, -0.5], [0.7, -0.5], [-0.7, 0.5], [0.7, 0.5]]) g.add(box('#b08458', 0.08, 0.66, 0.08, [-1 + dx, 0.33, 3 + dz], { r: 0.02 }));
  // the driveway
  g.add(mesh(new THREE.PlaneGeometry(14, 5), pbr(T.tilePBR('#bdb8ae', '#9a958c', { tiles: 3, seed: 14 }), { repeat: [2.5, 1] }), { rot: [-Math.PI / 2, 0, 0], pos: [13, 0.035, 0], shadow: false }));
  return g;
}
