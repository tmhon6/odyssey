// Everything that makes the morning feel warm: the street and yards outside, beams of sun
// through the back windows with dust floating in them, and the hidden ceilings that keep
// the sun out of the rooms except through those windows.
import * as THREE from 'three/webgpu';
import { attribute, uniform, vec3, smoothstep, float, positionWorld, cameraPosition, normalize, abs, dot, normalWorld } from 'three/tsl';
import { mat, texMat, mesh, ball, rod, box, pbr } from '../models.js';
import { broadleaf, conifer, shrub, grassTufts, setLeafAmount, setGrassAmount } from '../foliage.js';
import * as T from '../textures.js';
import { SUN_DIR, LAYER_SHADOW_ONLY } from '../render.js';
import { HOUSE_W, MAIN_W, BACK_Z, FRONT_Z, FLOOR_H } from './logic.js';
import { WINDOWS, WALL_H } from './house.js';

// -- the neighborhood ---------------------------------------------------------------
// A made-up tree-lined street: a brick street on the left lined
// with big sycamores, a porch with a red roof and steps down a sloping front lawn, a driveway
// along the side, a deck and a garage out back, brick neighbors and evergreens.
const GROUND = -0.32;

// Trees and shrubs: branches with leaf cards (see foliage.js). Sycamores have pale, patchy bark.
const SYCAMORE = { leaf: 'broad', colours: ['#7d9a4c', '#8ea653', '#a79a4a', '#6f8e46'], bark: { patchy: true }, trunk: 3.6, spread: 2.6, height: 3.6, cards: 16 };
const MAPLE = { leaf: 'maple', colours: ['#9c3328', '#b0432c', '#86302a'], trunk: 0.7, spread: 1.6, height: 1.6, cards: 14 };
const OAK = { leaf: 'broad', colours: ['#5f8240', '#6d8d45', '#557a3c'], trunk: 2.4, spread: 2.2, height: 3.0, cards: 16 };
const leafMeshes = [];
function placed(x, z, made, seed) {
  made.group.position.set(x, GROUND, z);
  made.group.rotation.y = seed * 1.7;
  leafMeshes.push(...made.leaves);
  made.group.userData.crown = made.group;
  made.group.userData.phase = seed * 0.9;
  return made.group;
}
const tree = (x, z, s, seed, kind = OAK) => placed(x, z, broadleaf(s, seed, kind), seed);
const evergreen = (x, z, s, seed) => placed(x, z, conifer(s, seed, { colour: ['#34503a', '#3b5a3a', '#2f4a35'][seed % 3] }), seed);
const bush = (x, z, s, color, seed = 1) => placed(x, z, shrub(s, seed + Math.round(x * 3), color), seed);

function hill(x, z, rx, ry, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { roughness: 1 }));
  m.position.set(x, -0.4, z);
  m.scale.set(rx, ry, rx * 0.45);
  return m;
}

// One baked brick, tinted for each building (the house's own brick is in house.js).
let brickSet = null;
function brickMat(tint, repeat) {
  brickSet ??= T.brickPBR('#a46a52', '#d2c6b2', { rows: 32, seed: 21 });
  return pbr(brickSet, { repeat, color: tint });
}

const windowGlass = mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 });
// A neighbor's brick house with a hip roof.
function neighbor(x, z, w, d, h, brickColor, roofColor, porch = false) {
  const g = new THREE.Group();
  g.position.set(x, GROUND, z);
  g.add(mesh(new THREE.BoxGeometry(w, h, d), brickMat(new THREE.Color(brickColor).lerp(new THREE.Color('#ffffff'), 0.45), [w / 2.4, h / 2.4]), { pos: [0, h / 2, 0] }));
  const roof = new THREE.Mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), mat(roofColor, { roughness: 0.9 }));
  roof.rotation.y = Math.PI / 4;
  roof.scale.set(w + 0.6, 2.6, d + 0.6);
  roof.position.y = h + 1.3;
  roof.castShadow = true;
  g.add(roof);
  for (let i = 0; i < 3; i++) for (const y of [1.6, 4.6]) {
    const x = -w / 3 + (i * w) / 3;
    g.add(box('#ece6da', 1.25, 1.5, 0.08, [x, y, d / 2 + 0.02], { r: 0.01 }));
    g.add(box(windowGlass, 1.05, 1.3, 0.04, [x, y, d / 2 + 0.05], { r: 0.005, shadow: false }));
    g.add(box('#ece6da', 1.05, 0.05, 0.05, [x, y, d / 2 + 0.08], { r: 0.005, shadow: false }));
  }
  if (porch) {
    g.add(box('#5c4038', w * 0.7, 0.2, 2.0, [0, 3.0, d / 2 + 1.0], { r: 0.05 }));
    for (const s of [-1, 1]) g.add(rod('#ece6da', 0.12, 3.0, [s * w * 0.3, 1.5, d / 2 + 1.8]));
  }
  return g;
}

export function buildOutdoors() {
  const g = new THREE.Group();
  g.add(mesh(new THREE.PlaneGeometry(300, 300), pbr(T.lawnPBR([75, 75])), { rot: [-Math.PI / 2, 0, 0], pos: [HOUSE_W / 2, GROUND, 0], shadow: false }));
  // tufts of grass where the lawn is close to the camera
  const grass = grassTufts([[-6, -1, 7.6, 22], [-1, 34, 10.4, 22], [HOUSE_W + 0.2, 34, 0.6, 7.7], [-6, -0.3, -14, 7.6]], 16000, 5, GROUND);
  g.add(grass);
  // the brick street, the curb strip and the sidewalk, along the left (street) side
  g.add(mesh(new THREE.PlaneGeometry(7, 140), brickMat('#8f7a70', [1.5, 30]), { rot: [-Math.PI / 2, 0, 0], pos: [-13.5, GROUND + 0.01, 0], shadow: false }));
  g.add(box('#cfc6b4', 0.3, 0.15, 140, [-9.85, GROUND + 0.06, 0], { r: 0.03, shadow: false }));
  g.add(mesh(new THREE.PlaneGeometry(1.4, 140), mat('#d6d0c4', { roughness: 0.95 }), { rot: [-Math.PI / 2, 0, 0], pos: [-6.6, GROUND + 0.015, 0], shadow: false }));
  // the front lawn slopes up to the house, covered in ground ivy, with a low stone wall
  const slope = mesh(new THREE.PlaneGeometry(5.4, 13), texMat(T.ivy([4, 10])), { rot: [-Math.PI / 2, 0.12, 0], pos: [-2.95, GROUND + 0.18, -0.5], shadow: false });
  g.add(slope);
  g.add(box('#a8a092', 0.5, 0.5, 13, [-5.7, GROUND + 0.2, -0.5], { r: 0.08 }));
  // the porch: a red roof over the front door, and steps down to the walk
  g.add(box('#b9ad98', 1.8, 0.34, 3.0, [-0.9, -0.15, 3.1], { r: 0.04 }));
  for (let i = 0; i < 4; i++) g.add(box('#b9ad98', 0.45, 0.32 - i * 0.08, 1.6, [-2.0 - i * 0.45, GROUND + (0.32 - i * 0.08) / 2, 3.1], { r: 0.03 }));
  g.add(mesh(new THREE.PlaneGeometry(1.4, 4.4), mat('#d6d0c4', { roughness: 0.95 }), { rot: [-Math.PI / 2, 0, Math.PI / 2], pos: [-4.4, GROUND + 0.4, 3.1], shadow: false }));
  for (const z of [1.75, 4.45]) g.add(rod('#f3e3c0', 0.07, 2.5, [-1.6, 1.25, z]));
  const pr = box('#7e3a30', 2.2, 0.16, 3.5, [-0.9, 2.62, 3.1], { r: 0.05 });
  pr.rotation.z = -0.18;
  g.add(pr);
  g.add(box('#2b2b2b', 0.04, 0.9, 0.04, [-1.6, 0.6, 1.75], { r: 0.01 }));
  // the driveway along the side, back to the garage
  g.add(mesh(new THREE.PlaneGeometry(52, 2.6), mat('#c9c3b6', { roughness: 0.95 }), { rot: [-Math.PI / 2, 0, 0], pos: [16.5, GROUND + 0.012, 9.0], shadow: false }));
  // the deck off the dining room
  const deck = pbr(T.woodFloorPBR('#7d3c30', { rows: 10, seed: 9 }), { repeat: [3, 3] });
  g.add(box(deck, 9.4, 0.3, 7.4, [MAIN_W + 4.7, -0.16, -3.3], { r: 0.03 }));
  for (const [x0, z0, x1, z1] of [[MAIN_W, -7.0, MAIN_W + 9.4, -7.0], [MAIN_W + 9.4, -7.0, MAIN_W + 9.4, 0.4]]) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const r = box('#7a2f27', x1 === x0 ? 0.1 : len, 0.1, x1 === x0 ? len : 0.1, [(x0 + x1) / 2, 0.85, (z0 + z1) / 2], { r: 0.03 });
    g.add(r);
    for (let k = 0; k <= len; k += 0.9) g.add(rod('#7a2f27', 0.04, 0.85, [x0 + ((x1 - x0) * k) / len, 0.42, z0 + ((z1 - z0) * k) / len]));
  }
  // the garage at the end of the driveway
  const gar = new THREE.Group();
  gar.position.set(40, GROUND, 6.5);
  gar.add(mesh(new THREE.BoxGeometry(12, 3.2, 6.5), brickMat('#e8d6c0', [5, 1.3]), { pos: [0, 1.6, 0] }));
  gar.add(box('#5b5f6b', 12.6, 0.3, 7.1, [0, 3.35, 0], { r: 0.05 }));
  gar.add(box('#f3ead8', 0.1, 2.4, 4.0, [-6.05, 1.2, 1.0], { r: 0.03 }));
  g.add(gar);
  // neighbors behind and beyond
  g.add(neighbor(8.5, -16.5, 13, 9, 6.6, '#a4533b', '#4e5361', true));
  g.add(neighbor(-24, -14, 12, 10, 6.4, '#9c4a36', '#55463f'));
  g.add(neighbor(-24, 6, 11, 10, 6.2, '#b0603e', '#4e5361', true));
  // far hills, softened by the haze
  for (const [x, z, rx, ry, c] of [
    [-30, -80, 45, 16, '#768f5c'], [25, -95, 60, 22, '#7f9563'], [70, -85, 40, 14, '#738a58'],
    [-70, -60, 35, 12, '#7a9160'], [95, -55, 30, 10, '#829866'],
  ]) g.add(hill(x, z, rx, ry, c));
  const trees = [];
  const add = (t) => { trees.push(t); g.add(t); };
  // sycamores along the curb
  [[-8.2, -8, 1.25], [-8.2, 2.5, 1.35], [-8.4, 14, 1.2], [-8.2, -22, 1.3]].forEach(([x, z, s], i) => add(tree(x, z, s, i + 1, SYCAMORE)));
  // a red Japanese maple by the front corner, and some leafy trees
  add(tree(-3.4, 6.6, 1.0, 5, MAPLE));
  [[22.5, -12, 1.4], [30, -16, 1.6], [-3, -11, 1.2], [26, 1.5, 1.1]].forEach(([x, z, s], i) => add(tree(x, z, s, i + 9)));
  // evergreens in the back yards
  [[29, -6, 1.4], [32, -10, 1.6], [35, -3, 1.3], [24.5, -16, 1.5], [37, -14, 1.7], [-6.5, -18, 1.6]].forEach(([x, z, s], i) => add(evergreen(x, z, s, i)));
  for (const [x, z, s, c] of [[-1.0, -7.6, 1, '#4d6b38'], [-1.2, 6.2, 0.9, '#58753d'], [MAIN_W + 0.8, -7.8, 1.1, '#526f3a'], [HOUSE_W + 0.9, 6.4, 1, '#58753d']]) g.add(bush(x, z, s, c));
  return {
    group: g,
    setLeaves(f) { setLeafAmount(leafMeshes, f); setGrassAmount(grass, f); },
    animate(t) {
      for (const tr of trees) {
        const p = tr.userData.phase;
        tr.userData.crown.rotation.z = Math.sin(t * 0.7 + p) * 0.008;
        tr.userData.crown.rotation.x = Math.sin(t * 0.5 + p * 1.3) * 0.006;
      }
    },
  };
}

// -- ceilings that only cast shadows ---------------------------------------------------
// Without them, the low sun would light every room through the open top of the dollhouse.
export function shadowCeilings(group) {
  const rects = [
    [0, MAIN_W, BACK_Z, FRONT_Z, WALL_H + 0.1],
    [MAIN_W, HOUSE_W, 0.8, FRONT_Z, WALL_H + 0.1],
    [0, MAIN_W, BACK_Z, FRONT_Z, FLOOR_H + WALL_H + 0.1],
    [0, MAIN_W, BACK_Z, FRONT_Z, -FLOOR_H + WALL_H + 0.1],      // over the basement
  ];
  for (const [x0, x1, z0, z1, y] of rects) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 + 0.3, 0.2, z1 - z0 + 0.2), new THREE.MeshBasicMaterial());
    m.position.set((x0 + x1) / 2, y, (z0 + z1) / 2);
    m.castShadow = true;
    m.layers.set(LAYER_SHADOW_ONLY);
    group.add(m);
  }
}

// -- sunbeams ------------------------------------------------------------------------------
// Each beam runs from a window to the patch of sun it makes on the floor.
const BEAM_COLOR = new THREE.Color('#ffd9a0');
const beamStrength = uniform(0.3);

function beamMaterial() {
  const m = new THREE.MeshBasicNodeMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
  });
  const a = attribute('beam', 'vec2');               // x: 0 at the window, 1 at the floor; y: across the face
  const along = float(1).sub(a.x.mul(0.65));
  const edges = smoothstep(0, 0.3, a.y).mul(smoothstep(1, 0.7, a.y));
  const toEye = normalize(cameraPosition.sub(positionWorld));
  const face = abs(dot(normalWorld, toEye));          // fade where we look along a face, so no hard lines
  m.colorNode = vec3(BEAM_COLOR.r, BEAM_COLOR.g, BEAM_COLOR.b);
  m.opacityNode = beamStrength.mul(along).mul(edges).mul(face.mul(face));
  return m;
}

function corners(w) {
  const z = BACK_Z + 0.1;
  const x0 = w.x - w.w / 2, x1 = w.x + w.w / 2, y0 = w.y - w.h / 2, y1 = w.y + w.h / 2;
  return [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map((p) => new THREE.Vector3(...p));
}
// The sun's direction in the house's own coordinates (its x turns round when the house is drawn flipped).
const sunLocal = SUN_DIR.clone();
const toFloor = (p) => p.clone().addScaledVector(sunLocal, p.y / -sunLocal.y);

function beamGeometry(w) {
  const near = corners(w);
  const far = near.map(toFloor);
  const pos = [], uv = [], idx = [];
  const STEPS = 6;
  // the four long sides of the beam
  for (let s = 0; s < 4; s++) {
    const a = s, b = (s + 1) % 4;
    const base = pos.length / 3;
    for (let i = 0; i <= STEPS; i++) {
      const t = i / STEPS;
      for (const [k, u] of [[a, 0], [b, 1]]) {
        const p = near[k].clone().lerp(far[k], t);
        pos.push(p.x, p.y, p.z);
        uv.push(t, u);
      }
    }
    for (let i = 0; i < STEPS; i++) {
      const q = base + i * 2;
      idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('beam', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Dust that drifts slowly, lit only where it floats through a beam.
function motes(w, count) {
  const near = corners(w);
  const far = near.map(toFloor);
  const m = new THREE.InstancedMesh(
    new THREE.SphereGeometry(1, 6, 4),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(1.8, 1.5, 1.05), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
    count,
  );
  m.frustumCulled = false;
  const seeds = [];
  let s = Math.floor(w.x * 100 + w.floor * 7);
  const r = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  for (let i = 0; i < count; i++) {
    const u = 0.15 + r() * 0.7, v = 0.15 + r() * 0.7, t = 0.08 + r() * 0.8;
    const lerp = (q) => q[0].clone().lerp(q[1], u).lerp(q[3].clone().lerp(q[2], u), v);
    const p = lerp(near).lerp(lerp(far), t);
    seeds.push({ p, ph: r() * 6.28, sp: 0.2 + r() * 0.35, size: 0.005 + r() * 0.009 });
  }
  const dummy = new THREE.Object3D();
  return {
    mesh: m,
    animate(time) {
      for (let i = 0; i < count; i++) {
        const d = seeds[i];
        const k = time * d.sp + d.ph;
        dummy.position.set(d.p.x + Math.sin(k) * 0.18, d.p.y + Math.sin(k * 0.7 + 1) * 0.12, d.p.z + Math.cos(k * 0.8) * 0.15);
        dummy.scale.setScalar(d.size * (0.7 + 0.3 * Math.sin(k * 3)));
        dummy.updateMatrix();
        m.setMatrixAt(i, dummy.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    },
  };
}

// Beams and dust for every window; `dust` scales how many motes (0 for none).
export function buildSunbeams(storeys, dust = 1, flip = false) {
  sunLocal.set(flip ? -SUN_DIR.x : SUN_DIR.x, SUN_DIR.y, SUN_DIR.z);
  const mat = beamMaterial();
  const dusts = [];
  const made = [];
  for (const w of WINDOWS) {
    const beam = new THREE.Mesh(beamGeometry(w), mat);
    beam.renderOrder = 2;
    beam.castShadow = false;
    beam.receiveShadow = false;
    storeys[w.floor].add(beam);
    made.push(beam);
    const n = Math.round(40 * dust * w.w);
    if (n > 0) {
      const d = motes(w, n);
      storeys[w.floor].add(d.mesh);
      dusts.push(d);
      made.push(d.mesh);
    }
  }
  return {
    dusts,
    animate(t) {
      beamStrength.value = 0.3 + Math.sin(t * 0.6) * 0.025 + Math.sin(t * 1.7) * 0.012;
      for (const d of dusts) if (d.mesh.parent?.visible !== false) d.animate(t);
    },
    setDust(on) { for (const d of dusts) d.mesh.visible = on; },
    dispose() { for (const m of made) { m.removeFromParent(); m.geometry.dispose(); } },
  };
}
