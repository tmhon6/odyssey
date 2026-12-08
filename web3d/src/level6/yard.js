// Level 6's kindergarten yard on a soft, hazy morning: a gravel loop round the lawn (the class
// wagon's path), a white picket fence with a gate, big trees, the kindergarten's brick building
// behind, and Leo's moving truck parked outside the gate. The same sky, light, grass and trees as
// the other outdoor levels.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createSky, createLights } from '../render.js';
import { mesh, box, pbr, mat } from '../models.js';
import { broadleaf, conifer, shrub, grassTufts, setLeafAmount, setGrassAmount } from '../foliage.js';
import * as T from '../textures.js';
import { loopAt } from './photo.js';

export const OAK = { leaf: 'broad', colours: ['#5f8240', '#6d8d45', '#557a3c', '#7f9a4a'], trunk: 2.4, spread: 2.4, height: 3.2, cards: 16 };
const LINDEN = { leaf: 'broad', colours: ['#86a04c', '#9aae55', '#b0a44a'], trunk: 2.8, spread: 2.0, height: 3.4, cards: 16 };
const MAPLE = { leaf: 'maple', colours: ['#c0562c', '#d0742e', '#a8442a', '#d99a3a'], trunk: 1.6, spread: 2.0, height: 2.4, cards: 14 };
export const FENCE = { x: 23, z: 19 };
export const TRUCK = { x: 28.5, z: -4 };

/** The gravel loop: a strip along the oval, `w` metres wide. */
function pathGeometry(w = 2.2, n = 160) {
  const pos = [], uv = [], idx = [];
  let along = 0, prev = null;
  for (let i = 0; i <= n; i++) {
    const p = loopAt(i / n);
    if (prev) along += Math.hypot(p.x - prev.x, p.z - prev.z);
    prev = p;
    const nx = p.dz, nz = -p.dx;
    pos.push(p.x - nx * w / 2, 0.012, p.z - nz * w / 2, p.x + nx * w / 2, 0.012, p.z + nz * w / 2);
    uv.push(along / 3, 0, along / 3, w / 3);
    if (i < n) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // the normals may point down depending on the winding: make sure they point up
  const nr = g.getAttribute('normal');
  for (let i = 0; i < nr.count; i++) nr.setXYZ(i, 0, 1, 0);
  return g;
}

export function buildYard(scene, renderer) {
  const g = new THREE.Group();
  createSky(scene, renderer);
  const lights = createLights(scene);
  // a softer, hazier morning than the bright recess in Level 3
  lights.sun.intensity *= 0.72;
  lights.hemi.intensity *= 1.15;

  g.add(mesh(new THREE.PlaneGeometry(160, 160), pbr(T.lawnPBR([40, 40])), { rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const path = new THREE.Mesh(pathGeometry(), pbr(T.gravelPBR()));
  path.receiveShadow = true;
  g.add(path);

  // grass in the corners of the yard, away from the loop and the play things
  const grass = grassTufts([[10, 22.5, 8, 18.5], [-22.5, -10, 9.5, 18.5], [-22.5, -12, -18.5, -8], [8, 22.5, -18.5, -11.5], [-3, 1.5, 4, 7]], 8000, 17, 0);
  g.add(grass);

  // the picket fence round the yard, with a gap for the gate on the right (toward the truck)
  {
    const spots = [];
    const run = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), n = Math.floor(len / 0.28);
      for (let i = 0; i <= n; i++) {
        const x = x0 + (x1 - x0) * i / n, z = z0 + (z1 - z0) * i / n;
        if (x === FENCE.x && Math.abs(z) < 1.8) continue;
        spots.push([x, z, x0 === x1 ? Math.PI / 2 : 0]);
      }
      const rail = mat('#ece8df', { roughness: 0.7 });
      for (const y of [0.35, 0.8]) {
        if (x0 === x1 && x0 === FENCE.x) {
          for (const [a, b] of [[z0, -1.8], [1.8, z1]]) g.add(box(rail, 0.05, 0.07, Math.abs(b - a), [x0, y, (a + b) / 2], { shadow: true }));
        } else g.add(box(rail, Math.abs(x1 - x0) || 0.05, 0.07, Math.abs(z1 - z0) || 0.05, [(x0 + x1) / 2, y, (z0 + z1) / 2]));
      }
    };
    run(-FENCE.x, -FENCE.z, FENCE.x, -FENCE.z); run(-FENCE.x, FENCE.z, FENCE.x, FENCE.z);
    run(-FENCE.x, -FENCE.z, -FENCE.x, FENCE.z); run(FENCE.x, -FENCE.z, FENCE.x, FENCE.z);
    const picket = new THREE.InstancedMesh(new THREE.BoxGeometry(0.09, 1.05, 0.03), mat('#f3f0e8', { roughness: 0.65 }), spots.length);
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    spots.forEach(([x, z, ry], i) => { e.set(0, ry, 0); q.setFromEuler(e); m4.compose(new THREE.Vector3(x, 0.52, z), q, new THREE.Vector3(1, 0.94 + ((i * 7) % 5) * 0.02, 1)); picket.setMatrixAt(i, m4); });
    picket.castShadow = picket.receiveShadow = true;
    g.add(picket);
    // the open gate, swung out
    const gate = new THREE.Group(); gate.position.set(FENCE.x, 0, -1.8); gate.rotation.y = -1.1;
    for (let i = 0; i < 6; i++) gate.add(box('#f3f0e8', 0.09, 1.0, 0.03, [0.06, 0.52, 0.2 + i * 0.3]));
    gate.add(box('#ece8df', 0.05, 0.07, 1.7, [0.1, 0.4, 0.9]));
    g.add(gate);
  }

  // trees round the yard, evergreens behind, bushes along the fence
  const leaves = [], trees = [];
  const place = (made, x, z, seed) => { made.group.position.set(x, 0, z); made.group.rotation.y = seed * 1.3; leaves.push(...made.leaves); trees.push(made.group); g.add(made.group); };
  [[20, 15.5, 1.5, 1, OAK], [-20, -16, 1.6, 2, LINDEN], [-20.5, 15, 1.5, 3, MAPLE], [20, -16.5, 1.4, 4, LINDEN], [0, -1.5, 1.25, 5, LINDEN],
    [-13, 17, 1.3, 6, OAK], [27, 12, 1.7, 7, OAK], [-28, 0, 1.8, 8, LINDEN], [12, -23, 1.6, 9, MAPLE]]
    .forEach(([x, z, s, seed, kind]) => place(broadleaf(s, seed, kind), x, z, seed));
  [[-30, -14, 1.6, 1], [32, -16, 1.7, 2], [-31, 16, 1.5, 3], [33, 20, 1.6, 4], [-12, 26, 1.5, 5], [10, 27, 1.7, 6]].forEach(([x, z, s, seed]) => place(conifer(s, seed, { colour: '#34503a' }), x, z, seed));
  for (let i = 0; i < 9; i++) place(shrub(1.0 + (i % 3) * 0.15, 40 + i, ['#4d6b38', '#58753d', '#526f3a'][i % 3]), -21 + i * 5.2, 17.8, 40 + i);
  place(shrub(1.1, 60, '#58753d'), -6.9, -1.6, 60);   // Sad Baba sits by this bush

  // the kindergarten: one storey of warm brick with big windows and a bright door
  {
    const school = new THREE.Group();
    school.position.set(0, 0, -FENCE.z - 7);
    const w = 52, h = 5.5;
    school.add(mesh(new THREE.BoxGeometry(w, h, 10), pbr(T.brickPBR('#b0725a', '#d8ccb8', { rows: 22, seed: 23 }), { repeat: [w / 2.4, h / 2.4] }), { pos: [0, h / 2, 0] }));
    school.add(box('#e8e0d0', w + 0.4, 0.45, 10.4, [0, h + 0.22, 0], { r: 0.03 }));
    const glass = mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 });
    for (let i = 0; i < 13; i++) {
      const x = -w / 2 + 2.6 + i * ((w - 5.2) / 12);
      if (Math.abs(x) < 2) continue;
      school.add(box('#ece6da', 2.3, 2.2, 0.08, [x, 2.4, 5.02], { r: 0.01, shadow: false }));
      school.add(box(glass, 2.1, 2.0, 0.04, [x, 2.4, 5.06], { r: 0.005, shadow: false }));
      // children's paintings in some windows
      if (i % 3 === 1) school.add(box(['#f2b632', '#e85d5d', '#5fa3d9'][i % 3 === 1 ? (i / 3) % 3 | 0 : 0], 0.6, 0.45, 0.02, [x - 0.5, 2.6, 5.09], { shadow: false }));
    }
    school.add(box('#d2473a', 2.2, 2.6, 0.1, [0, 1.3, 5.06], { r: 0.02 }));
    g.add(school);
  }

  // Leo's moving truck outside the gate, with a ramp and a few boxes waiting
  const truck = new THREE.Group();
  {
    truck.position.set(TRUCK.x, 0, TRUCK.z);
    const body = mat('#eeeeea', { roughness: 0.45 }), stripe = mat('#3f7fbf', { roughness: 0.45 }), tyre = mat('#1d1f22', { roughness: 0.9 });
    truck.add(box(body, 2.5, 2.7, 5.2, [0, 1.95, 0.9], { r: 0.05 }));
    truck.add(box(stripe, 2.52, 0.3, 5.22, [0, 1.25, 0.9]));
    truck.add(box(stripe, 2.3, 1.8, 1.9, [0, 1.4, -2.6], { r: 0.15 }));
    truck.add(box(glass(), 2.1, 0.8, 0.05, [0, 1.85, -3.56]));
    for (const z of [-2.4, 2.3]) for (const x of [-1.1, 1.1]) { const w = mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 20), tyre, { pos: [x, 0.45, z], rot: [0, 0, Math.PI / 2] }); truck.add(w); }
    // boxes stacked by the truck, and the ramp down from the back
    const card = mat('#c79a62', { roughness: 0.9 });
    [[-1.9, 0.3, 4.2, 0.6], [-1.9, 0.85, 4.2, 0.5], [-2.6, 0.25, 3.4, 0.5], [1.9, 0.3, 4.4, 0.6]].forEach(([x, y, z, s]) => truck.add(box(card, s, s, s, [x, y, z])));
    const ramp = box('#9aa0a8', 1.4, 0.06, 2.6, [0, 0.6, 4.6], { r: 0.01 }); ramp.rotation.x = 0.4; truck.add(ramp);
    g.add(truck);
  }
  function glass() { return mat('#2c3238', { roughness: 0.05, metalness: 0.2, envMapIntensity: 2 }); }

  scene.add(g);
  let shadowFor = null;
  return {
    group: g, lights, truck, leaves,
    follow(x, z) { lights.follow(x, 0, z); },
    setQuality(qual) {
      if (shadowFor === qual) return;
      shadowFor = qual;
      lights.setShadowSize(Math.min(2048, qual.shadow));
      setLeafAmount(leaves, qual.leaves);
      setGrassAmount(grass, qual.leaves);
    },
    animate(t) { for (const tr of trees) tr.rotation.z = Math.sin(t * 0.7 + tr.position.x) * 0.008; },
  };
}
