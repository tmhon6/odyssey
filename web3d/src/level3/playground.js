// Level 3's playground at half past ten: a clipped hedge maze on a sandy gravel floor, a lawn with
// real grass round it, big trees, the school's brick wing beyond, a deep sky with haze, and a warm
// low sun that throws long soft shadows down the paths. The same sky, light, grass and trees as
// Levels 1 and 12. The hedges' leaves sway a little in the breeze.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { positionLocal, positionWorld, sin, time, vec3 } from 'three/tsl';
import { createSky, createLights } from '../render.js';
import { mat, mesh, box, pbr } from '../models.js';
import { broadleaf, conifer, shrub, grassTufts, setLeafAmount, setGrassAmount } from '../foliage.js';
import * as T from '../textures.js';

const OAK = { leaf: 'broad', colours: ['#5f8240', '#6d8d45', '#557a3c', '#7f9a4a'], trunk: 2.4, spread: 2.4, height: 3.2, cards: 16 };
const LINDEN = { leaf: 'broad', colours: ['#86a04c', '#9aae55', '#b0a44a'], trunk: 2.8, spread: 2.0, height: 3.4, cards: 16 };
export const HEDGE_H = 1.9;

function rng(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

// Loose sprays of leaves on the hedges' tops and upper sides, so the outline is soft and leafy
// rather than a box. All in one mesh; the order is shuffled so drawing fewer thins them evenly.
function hedgeFringe(walls, world, S, wall) {
  const r = rng(17);
  const cards = [];
  for (const [x, z] of walls) {
    const cx = world(x), cz = world(z);
    for (let i = 0; i < 10; i++) {
      // on top
      cards.push({ p: [cx + (r() - 0.5) * S * 0.95, HEDGE_H + 0.02 + r() * 0.12, cz + (r() - 0.5) * S * 0.95], n: [r() - 0.5, 1.2, r() - 0.5], s: 0.42 + r() * 0.25 });
    }
    // on the sides that face a path
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (wall(x + dx, z + dz)) continue;
      for (let i = 0; i < 6; i++) {
        const along = (r() - 0.5) * S * 0.9, y = 0.4 + r() * (HEDGE_H - 0.35);
        cards.push({ p: [cx + dx * (S / 2 + 0.02) + (dz ? along : 0), y, cz + dz * (S / 2 + 0.02) + (dx ? along : 0)], n: [dx + (r() - 0.5) * 0.4, (r() - 0.3) * 0.4, dz + (r() - 0.5) * 0.4], s: 0.34 + r() * 0.2 });
      }
    }
  }
  for (let i = cards.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [cards[i], cards[j]] = [cards[j], cards[i]]; }
  const pos = new Float32Array(cards.length * 12), nor = new Float32Array(cards.length * 12), uv = new Float32Array(cards.length * 8), col = new Float32Array(cards.length * 12);
  const idx = [];
  const n = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
  const greens = ['#4f7a34', '#5d8a3a', '#3f6a2c', '#6f9443'];
  cards.forEach((cd, i) => {
    n.set(...cd.n).normalize();
    a.crossVectors(Math.abs(n.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up, n).normalize();
    a.applyAxisAngle(n, r() * Math.PI * 2);
    b.crossVectors(n, a).normalize();
    const h = cd.s / 2;
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
    c.set(greens[i % greens.length]).multiplyScalar(0.75 + r() * 0.4);
    corners.forEach(([u, v], k) => {
      const o = i * 12 + k * 3;
      pos[o] = cd.p[0] + (a.x * u + b.x * v) * h; pos[o + 1] = cd.p[1] + (a.y * u + b.y * v) * h; pos[o + 2] = cd.p[2] + (a.z * u + b.z * v) * h;
      nor[o] = n.x; nor[o + 1] = n.y; nor[o + 2] = n.z;
      col[o] = c.r; col[o + 1] = c.g; col[o + 2] = c.b;
      uv[i * 8 + k * 2] = (u + 1) / 2; uv[i * 8 + k * 2 + 1] = (v + 1) / 2;
    });
    const q = i * 4;
    idx.push(q, q + 1, q + 2, q, q + 2, q + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(idx);
  const m = new THREE.MeshStandardNodeMaterial({ map: T.foliage('broad', 43), alphaTest: 0.45, vertexColors: true, roughness: 0.8, metalness: 0, side: THREE.DoubleSide });
  const wp = positionWorld;
  const sway = sin(time.mul(1.1).add(wp.x.mul(0.35)).add(wp.z.mul(0.25))).mul(0.025);
  const flutter = sin(time.mul(4.7).add(wp.x.mul(3.1)).add(wp.y.mul(2.3)).add(wp.z.mul(2.7))).mul(0.012);
  const k = positionLocal.y.mul(0.5).clamp(0, 1);
  m.positionNode = positionLocal.add(vec3(sway.mul(k).add(flutter), flutter.mul(0.5), sway.mul(k).mul(0.6).sub(flutter)));
  const mesh2 = new THREE.Mesh(g, m);
  mesh2.castShadow = true; mesh2.receiveShadow = true;
  mesh2.userData.cards = cards.length;
  return mesh2;
}

/** Build the playground round a maze. Returns { group, lights, follow(x, z), setQuality(q), animate(t) }. */
export function buildPlayground({ scene, renderer, maze, S, world, walls, wall }) {
  const N = maze.length, half = (N * S) / 2;
  const g = new THREE.Group();
  createSky(scene, renderer);
  const lights = createLights(scene);

  // the lawn all round, and the maze's sandy gravel floor
  g.add(mesh(new THREE.PlaneGeometry(160, 160), pbr(T.lawnPBR([40, 40])), { rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const floor = mesh(new THREE.PlaneGeometry(N * S + 1, N * S + 1), pbr(T.gravelPBR(), { repeat: [N * S / 3, N * S / 3] }), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.01, 0], shadow: false });
  floor.receiveShadow = true;
  g.add(floor);
  // a low timber edge round the gravel
  for (const [w, d, x, z] of [[N * S + 1.3, 0.15, 0, -half - 0.58], [N * S + 1.3, 0.15, 0, half + 0.58], [0.15, N * S + 1.3, -half - 0.58, 0], [0.15, N * S + 1.3, half + 0.58, 0]]) {
    g.add(box('#7a5a3a', w, 0.12, d, [x, 0.06, z], { r: 0.02 }));
  }

  // the hedges: clipped boxes of leaves, each a little different in height, with leafy sprays
  const hedgeMat = pbr(T.hedgePBR(), { repeat: [2.4, 2.1], normalScale: 1.2 });
  const hedge = new THREE.InstancedMesh(new THREE.BoxGeometry(S, HEDGE_H, S), hedgeMat, walls.length);
  hedge.castShadow = hedge.receiveShadow = true;
  const r = rng(5), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), p = new THREE.Vector3(), tintC = new THREE.Color();
  walls.forEach(([x, z], i) => {
    const hy = 1 + (r() - 0.5) * 0.06;
    sc.set(1.0, hy, 1.0); p.set(world(x), (HEDGE_H * hy) / 2, world(z));
    m4.compose(p, q, sc);
    hedge.setMatrixAt(i, m4);
    hedge.setColorAt(i, tintC.setRGB(0.9 + r() * 0.2, 0.92 + r() * 0.16, 0.85 + r() * 0.2));
  });
  g.add(hedge);
  const fringe = hedgeFringe(walls, world, S, wall);
  g.add(fringe);

  // real grass on the lawn round the maze, and a few weeds at the foot of the hedges
  const out = half + 0.7, far = half + 16;
  const grass = grassTufts([[-far, far, -far, -out], [-far, far, out, far], [-far, -out, -out, out], [out, far, -out, out]], 9000, 11, 0);
  g.add(grass);

  // big trees round the playground, evergreens behind, and bushes along the school wall
  const leaves = [], trees = [];
  const place = (made, x, z, seed) => { made.group.position.set(x, 0, z); made.group.rotation.y = seed * 1.3; leaves.push(...made.leaves); trees.push(made.group); g.add(made.group); };
  const ring = half + 6;
  [[-1, -1, 1.6, 1, OAK], [0, -1.1, 1.8, 2, LINDEN], [1, -1, 1.5, 3, OAK], [1.15, 0, 1.7, 4, LINDEN], [1, 1, 1.6, 5, OAK],
    [-0.1, 1.15, 1.5, 6, LINDEN], [-1, 1, 1.7, 7, OAK], [-1.15, 0.1, 1.6, 8, LINDEN]]
    .forEach(([ax, az, s, seed, kind]) => place(broadleaf(s, seed, kind), ax * ring, az * ring, seed));
  [[-1.6, -1.5, 1.6, 1], [1.7, -1.4, 1.7, 2], [1.6, 1.6, 1.5, 3], [-1.7, 1.5, 1.6, 4]].forEach(([ax, az, s, seed]) => place(conifer(s, seed, { colour: '#34503a' }), ax * ring, az * ring, seed));
  for (let i = 0; i < 10; i++) place(shrub(1.1 + (i % 3) * 0.15, 40 + i, ['#4d6b38', '#58753d', '#526f3a'][i % 3]), -14 + i * 3.1, -half - 9.5, 40 + i);

  // the school's brick wing beyond the trees, soft in the haze
  {
    const school = new THREE.Group();
    school.position.set(0, 0, -half - 15);
    const w = 46, h = 8;
    school.add(mesh(new THREE.BoxGeometry(w, h, 10), pbr(T.brickPBR('#a46a52', '#d2c6b2', { rows: 32, seed: 21 }), { repeat: [w / 2.4, h / 2.4] }), { pos: [0, h / 2, 0] }));
    school.add(box('#e8e0d0', w + 0.4, 0.5, 10.4, [0, h + 0.25, 0], { r: 0.03 }));
    const glass = mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 });
    for (let i = 0; i < 12; i++) for (const y of [2.2, 5.6]) {
      const x = -w / 2 + 2.2 + i * ((w - 4.4) / 11);
      school.add(box('#ece6da', 1.7, 1.9, 0.08, [x, y, 5.02], { r: 0.01, shadow: false }));
      school.add(box(glass, 1.5, 1.7, 0.04, [x, y, 5.06], { r: 0.005, shadow: false }));
    }
    school.add(box('#5a6a7a', 3, 2.6, 0.1, [0, 1.3, 5.06], { r: 0.02 }));
    g.add(school);
  }

  scene.add(g);
  let shadowFor = null;
  return {
    group: g, lights, hedge, fringe,
    /** The sun's shadows follow Minu, so they stay sharp near him. */
    follow(x, z) { lights.follow(x, 0, z); },
    setQuality(qual) {
      if (shadowFor === qual) return;
      shadowFor = qual;
      lights.setShadowSize(Math.min(2048, qual.shadow));
      setLeafAmount(leaves, qual.leaves);
      setGrassAmount(grass, qual.leaves);
      fringe.geometry.setDrawRange(0, Math.round(fringe.userData.cards * Math.max(0.5, qual.leaves)) * 6);
    },
    animate(t) {
      for (const tr of trees) tr.rotation.z = Math.sin(t * 0.7 + tr.position.x) * 0.008;
    },
  };
}
