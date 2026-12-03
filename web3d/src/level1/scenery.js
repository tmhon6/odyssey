// Everything that makes the morning feel warm: the garden and hills outside, beams of sun
// through the back windows with dust floating in them, and the hidden ceilings that keep
// the sun out of the rooms except through those windows.
import * as THREE from 'three/webgpu';
import { attribute, uniform, vec3, smoothstep, float, positionWorld, cameraPosition, normalize, abs, dot, normalWorld } from 'three/tsl';
import { mat, texMat, mesh, ball, rod } from '../models.js';
import * as T from '../textures.js';
import { SUN_DIR, LAYER_SHADOW_ONLY } from '../render.js';
import { HOUSE_W, BACK_Z, FLOOR_H } from './logic.js';
import { WINDOWS, WALL_H } from './house.js';

const FRONT_Z = 3;

// -- the garden ---------------------------------------------------------------------
function tree(x, z, s, seed) {
  const g = new THREE.Group();
  g.position.set(x, -0.32, z);
  g.add(rod('#7a5236', 0.18 * s, 2.2 * s, [0, 1.1 * s, 0]));
  const greens = ['#5f9e48', '#6fb052', '#4f8a3e', '#7cbc5a'];
  const crown = new THREE.Group();
  crown.position.y = 2.4 * s;
  for (let i = 0; i < 5; i++) {
    const a = seed * 1.7 + i * 1.3;
    const r = (0.9 + ((i * 7 + seed) % 3) * 0.25) * s;
    crown.add(ball(greens[(i + seed) % greens.length], r, [Math.cos(a) * 0.7 * s, (i % 3) * 0.5 * s + 0.4 * s, Math.sin(a) * 0.5 * s], { lo: true }));
  }
  g.add(crown);
  g.userData.crown = crown;
  g.userData.phase = seed * 0.9;
  return g;
}

function bush(x, z, s, color) {
  const g = new THREE.Group();
  g.position.set(x, -0.32, z);
  for (let i = 0; i < 3; i++) g.add(ball(color, [0.5 * s, 0.42 * s, 0.45 * s], [(i - 1) * 0.45 * s, 0.3 * s, (i % 2) * 0.2 * s], { lo: true }));
  return g;
}

function hill(x, z, rx, ry, color) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat(color, { roughness: 1 }));
  m.position.set(x, -0.4, z);
  m.scale.set(rx, ry, rx * 0.45);
  return m;
}

export function buildOutdoors() {
  const g = new THREE.Group();
  const lawn = mesh(new THREE.PlaneGeometry(260, 260), texMat(T.grass([52, 52]), { roughness: 1 }), { rot: [-Math.PI / 2, 0, 0], pos: [HOUSE_W / 2, -0.32, 0], shadow: false });
  g.add(lawn);
  // far hills, softened by the haze
  for (const [x, z, rx, ry, c] of [
    [-30, -80, 45, 16, '#7fae6a'], [25, -95, 60, 22, '#8bb87a'], [70, -85, 40, 14, '#7aa865'],
    [-70, -60, 35, 12, '#86b070'], [95, -55, 30, 10, '#8fb878'],
  ]) g.add(hill(x, z, rx, ry, c));
  const trees = [];
  const spots = [
    [-4.5, -6, 1.2], [-7, -11, 1.4], [2.5, -15, 1.5], [9, -18, 1.3], [16, -15, 1.6], [24, -12, 1.4],
    [27, -6, 1.2], [-9, -20, 1.6], [31, -18, 1.5], [-5, 6, 1.1], [27, 7, 1.0], [-12, -2, 1.3], [33, 0, 1.4],
  ];
  spots.forEach(([x, z, s], i) => { const t = tree(x, z, s, i + 1); trees.push(t); g.add(t); });
  for (const [x, z, s, c] of [[-1.6, 3.4, 1, '#5e9c4a'], [22.4, 3.6, 0.9, '#6aa853'], [-2.2, -1, 1.1, '#5a9446'], [23, -2.8, 1, '#5e9c4a']]) g.add(bush(x, z, s, c));
  // a few flowers by the front
  const petals = ['#ffd23f', '#ff8fb1', '#ffffff', '#e85d5d', '#c78ad9'];
  for (let i = 0; i < 26; i++) {
    const x = -1.2 + (i * 0.93) % (HOUSE_W + 2.4), z = FRONT_Z + 0.5 + ((i * 37) % 10) / 14;
    g.add(ball(petals[i % petals.length], 0.07, [x, -0.2, z], { lo: true, shadow: false }));
  }
  return {
    group: g,
    animate(t) {
      for (const tr of trees) {
        const p = tr.userData.phase;
        tr.userData.crown.rotation.z = Math.sin(t * 0.7 + p) * 0.035;
        tr.userData.crown.rotation.x = Math.sin(t * 0.5 + p * 1.3) * 0.02;
      }
    },
  };
}

// -- ceilings that only cast shadows ---------------------------------------------------
// Without them, the low sun would light every room through the open top of the dollhouse.
export function shadowCeilings(group) {
  const geo = new THREE.BoxGeometry(HOUSE_W + 0.4, 0.2, FRONT_Z - BACK_Z + 0.2);
  for (const y of [WALL_H + 0.1, FLOOR_H + WALL_H + 0.1]) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial());
    m.position.set(HOUSE_W / 2, y, (FRONT_Z + BACK_Z) / 2);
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
const toFloor = (p) => p.clone().addScaledVector(SUN_DIR, p.y / -SUN_DIR.y);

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
    new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 2.0, 1.4), transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }),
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
    seeds.push({ p, ph: r() * 6.28, sp: 0.2 + r() * 0.35, size: 0.008 + r() * 0.014 });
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
export function buildSunbeams(storeys, dust = 1) {
  const mat = beamMaterial();
  const dusts = [];
  for (const w of WINDOWS) {
    const beam = new THREE.Mesh(beamGeometry(w), mat);
    beam.renderOrder = 2;
    beam.castShadow = false;
    beam.receiveShadow = false;
    storeys[w.floor].add(beam);
    const n = Math.round(70 * dust * w.w);
    if (n > 0) {
      const d = motes(w, n);
      storeys[w.floor].add(d.mesh);
      dusts.push(d);
    }
  }
  return {
    dusts,
    animate(t) {
      beamStrength.value = 0.3 + Math.sin(t * 0.6) * 0.025 + Math.sin(t * 1.7) * 0.012;
      for (const d of dusts) if (d.mesh.parent?.visible !== false) d.animate(t);
    },
    setDust(on) { for (const d of dusts) d.mesh.visible = on; },
  };
}
