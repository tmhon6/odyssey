// The park at half past four: a soft foam ring on the lawn under big trees, the swings where Jinu
// cheers, a slide, benches, a path, lamp posts, and houses beyond the hedge, all in the low warm
// afternoon sun.
import * as THREE from 'three/webgpu';
import { mat, mesh, box, rod, ball, pbr } from '../models.js';
import { broadleaf, conifer, shrub, grassTufts, setLeafAmount, setGrassAmount } from '../foliage.js';
import * as T from '../textures.js';
import { plastic, matte } from '../cast.js';

export const RING = 2.6;            // half the ring's width

const OAK = { leaf: 'broad', colours: ['#5f8240', '#6d8d45', '#557a3c', '#7f9a4a'], trunk: 2.4, spread: 2.4, height: 3.2, cards: 16 };
const LINDEN = { leaf: 'broad', colours: ['#86a04c', '#9aae55', '#b0a44a'], trunk: 2.8, spread: 2.0, height: 3.4, cards: 16 };
const MAPLE = { leaf: 'maple', colours: ['#c0562c', '#d0742e', '#a8442a', '#d99a3a'], trunk: 1.6, spread: 2.0, height: 2.4, cards: 14 };

export function buildPark() {
  const g = new THREE.Group();
  const leaves = [];
  const trees = [];
  const place = (made, x, z, seed) => {
    made.group.position.set(x, 0, z);
    made.group.rotation.y = seed * 1.3;
    made.group.userData.phase = seed;
    leaves.push(...made.leaves);
    trees.push(made.group);
    g.add(made.group);
  };

  // the lawn, and a gravel path curving past
  g.add(mesh(new THREE.PlaneGeometry(260, 260), pbr(T.lawnPBR([65, 65])), { rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const pathMat = pbr(T.tilePBR('#cdbb9c', '#b3a081', { tiles: 6, seed: 7 }), { repeat: [1, 14] });
  const path = mesh(new THREE.PlaneGeometry(2.2, 60), pathMat, { rot: [-Math.PI / 2, 0, 0.5], pos: [6.5, 0.01, -6], shadow: false });
  g.add(path);
  const grass = grassTufts([[-12, -3.1, -12, 8], [3.1, 12, -12, 8], [-3.1, 3.1, -12, -3.1], [-3.1, 3.1, 3.1, 8]], 14000, 9, 0);
  g.add(grass);

  // the ring: thick foam tiles, padded corner posts and fat soft ropes
  const ring = new THREE.Group();
  const tiles = ['#3b6fb6', '#c8463c'];
  const n = 4, s = (RING * 2) / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    ring.add(mesh(new THREE.BoxGeometry(s - 0.015, 0.12, s - 0.015), plastic(tiles[(i + j) % 2], 0.75), { pos: [-RING + s * (i + 0.5), 0.06, -RING + s * (j + 0.5)] }));
  }
  ring.add(box(plastic('#2b4f86', 0.8), RING * 2 + 0.3, 0.08, RING * 2 + 0.3, [0, 0.03, 0], { r: 0.03 }));
  const ropeCols = ['#f2c94c', '#f4f1ea', '#3fae5a'];
  const posts = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
  posts.forEach(([px, pz], i) => {
    const x = px * (RING + 0.05), z = pz * (RING + 0.05);
    ring.add(rod(plastic('#d9dde3', 0.3), 0.07, 1.45, [x, 0.73, z]));
    ring.add(box(plastic(i % 2 ? '#c8463c' : '#3b6fb6', 0.6), 0.3, 1.1, 0.3, [x, 0.78, z], { r: 0.1 }));
    ring.add(ball(plastic('#d9dde3', 0.3), 0.09, [x, 1.5, z]));
  });
  for (let k = 0; k < 3; k++) {
    const y = 0.55 + k * 0.36;
    for (let i = 0; i < 4; i++) {
      const [ax, az] = posts[i], [bx, bz] = posts[(i + 1) % 4];
      const a = new THREE.Vector3(ax * (RING + 0.05), y, az * (RING + 0.05)), b = new THREE.Vector3(bx * (RING + 0.05), y, bz * (RING + 0.05));
      const mid = a.clone().lerp(b, 0.5); mid.y -= 0.06;
      const curve = new THREE.QuadraticBezierCurve3(a, mid, b);
      ring.add(mesh(new THREE.TubeGeometry(curve, 24, 0.035, 10), plastic(ropeCols[k], 0.55)));
    }
  }
  g.add(ring);

  // the corner stool where the stuffies wait between rounds (back right, by Minu's corner)
  const stool = new THREE.Group();
  stool.position.set(RING + 0.75, 0, RING - 0.1);
  stool.add(rod(matte('#7a5a3a', 0.7), 0.25, 0.45, [0, 0.225, 0]));
  stool.add(box(plastic('#3b6fb6', 0.6), 0.75, 0.08, 0.6, [0, 0.47, 0], { r: 0.04 }));
  g.add(stool);

  // the swing set, where Jinu cheers
  const swings = new THREE.Group();
  swings.position.set(-5.2, 0, -4.4);
  swings.rotation.y = 0.35;
  const frame = plastic('#b8452f', 0.45);
  for (const sx of [-1.6, 1.6]) for (const sz of [-0.7, 0.7]) {
    const leg = rod(frame, 0.05, 2.65, [sx, 1.25, sz * 0.5]);
    leg.rotation.x = -sz * 0.27;
    swings.add(leg);
  }
  swings.add(rod(frame, 0.06, 3.4, [0, 2.5, 0], { rot: [0, 0, Math.PI / 2] }));
  const seats = [];
  for (const x of [-0.7, 0.7]) {
    const sw = new THREE.Group();
    sw.position.set(x, 2.48, 0);
    for (const s of [-0.22, 0.22]) sw.add(rod(matte('#8c8880', 0.4), 0.008, 1.95, [s, -0.98, 0]));
    sw.add(box(matte('#2c2c30', 0.7), 0.55, 0.05, 0.22, [0, -1.96, 0], { r: 0.02 }));
    swings.add(sw);
    seats.push(sw);
  }
  g.add(swings);

  // a slide and a little climbing tower
  const slide = new THREE.Group();
  slide.position.set(6.4, 0, -6.2);
  slide.rotation.y = -0.6;
  for (const sx of [-0.45, 0.45]) for (const sz of [-0.45, 0.45]) slide.add(rod(plastic('#2f6fa8', 0.4), 0.06, 1.9, [sx, 0.95, sz]));
  slide.add(box(plastic('#e8b23a', 0.5), 1.0, 0.08, 1.0, [0, 1.5, 0], { r: 0.03 }));
  slide.add(mesh(new THREE.ConeGeometry(0.8, 0.9, 4), plastic('#c8463c', 0.5), { pos: [0, 2.35, 0], rot: [0, Math.PI / 4, 0] }));
  const chute = box(plastic('#3fae5a', 0.3), 0.6, 0.06, 2.6, [0, 0.82, 1.55], { r: 0.03 });
  chute.rotation.x = 0.5;
  slide.add(chute);
  for (let i = 0; i < 5; i++) slide.add(rod(plastic('#2f6fa8', 0.4), 0.025, 0.9, [0, 0.25 + i * 0.28, -0.52], { rot: [0, 0, Math.PI / 2] }));
  g.add(slide);

  // benches
  const bench = (x, z, ry) => {
    const b = new THREE.Group();
    b.position.set(x, 0, z);
    b.rotation.y = ry;
    const wood = pbr(T.woodFloorPBR('#8a5a3a', { rows: 4, seed: 4 }));
    for (let i = 0; i < 3; i++) b.add(box(wood, 1.8, 0.04, 0.12, [0, 0.46, -0.15 + i * 0.14], { r: 0.015 }));
    for (let i = 0; i < 2; i++) b.add(box(wood, 1.8, 0.12, 0.04, [0, 0.7 + i * 0.16, -0.26], { r: 0.015, rot: [-0.15, 0, 0] }));
    for (const sx of [-0.8, 0.8]) b.add(box(matte('#2d2d30', 0.4), 0.06, 0.46, 0.5, [sx, 0.23, -0.05], { r: 0.01 }));
    g.add(b);
  };
  bench(-6.2, 1.8, Math.PI / 2 - 0.3);
  bench(5.8, 2.6, -Math.PI / 2 + 0.4);

  // old-fashioned lamp posts
  for (const [x, z] of [[-4.2, -1.2], [4.4, -3.4], [-7.5, 6]]) {
    const lamp = new THREE.Group();
    lamp.position.set(x, 0, z);
    lamp.add(rod(matte('#23262b', 0.35), 0.06, 3.4, [0, 1.7, 0]));
    lamp.add(box(plastic('#fff4d2', 0.2), 0.26, 0.36, 0.26, [0, 3.5, 0], { r: 0.04, mat: undefined }));
    lamp.add(mesh(new THREE.ConeGeometry(0.24, 0.18, 4), matte('#23262b', 0.35), { pos: [0, 3.76, 0], rot: [0, Math.PI / 4, 0] }));
    g.add(lamp);
  }

  // trees round the park
  [[-8, -8, 1.5, 1, OAK], [-2.5, -11, 1.7, 2, LINDEN], [5, -12, 1.6, 3, OAK], [10.5, -6, 1.4, 4, LINDEN],
    [-11, -1, 1.5, 5, MAPLE], [11, 3, 1.3, 6, MAPLE], [-9.5, 8, 1.4, 7, OAK], [9, 10, 1.5, 8, OAK],
    [-15, -14, 1.8, 9, LINDEN], [16, -15, 1.9, 10, OAK], [0, -18, 2.0, 11, OAK]].forEach(([x, z, s, seed, kind]) => place(broadleaf(s, seed, kind), x, z, seed));
  [[-18, -6, 1.6, 1], [19, -4, 1.7, 2], [-14, 14, 1.5, 3]].forEach(([x, z, s, seed]) => place(conifer(s, seed, { colour: '#34503a' }), x, z, seed));
  // a hedge along the back
  for (let i = 0; i < 14; i++) place(shrub(1.2 + (i % 3) * 0.15, 30 + i, ['#4d6b38', '#58753d', '#526f3a'][i % 3]), -16 + i * 2.4, -15 + Math.sin(i) * 0.4, 30 + i);

  // houses beyond the hedge, soft in the haze
  const brick = T.brickPBR('#a46a52', '#d2c6b2', { rows: 32, seed: 21 });
  [[-12, -26, 11, '#a4533b', '#4e5361'], [2, -28, 13, '#b0603e', '#55463f'], [17, -25, 10, '#9c4a36', '#4e5361']].forEach(([x, z, w, c, roof]) => {
    const h = new THREE.Group();
    h.position.set(x, 0, z);
    h.add(mesh(new THREE.BoxGeometry(w, 6.4, 8), pbr(brick, { repeat: [w / 2.4, 2.6], color: new THREE.Color(c).lerp(new THREE.Color('#ffffff'), 0.45) }), { pos: [0, 3.2, 0] }));
    const r = mesh(new THREE.ConeGeometry(Math.SQRT1_2, 1, 4, 1), mat(roof, { roughness: 0.9 }), { pos: [0, 7.7, 0], rot: [0, Math.PI / 4, 0] });
    r.scale.set(w + 0.6, 2.6, 8.6);
    h.add(r);
    for (let i = 0; i < 3; i++) for (const y of [1.6, 4.6]) h.add(box('#2c3238', 1.1, 1.3, 0.05, [-w / 3 + (i * w) / 3, y, 4.03], { r: 0.005, shadow: false }));
    g.add(h);
  });

  return {
    group: g, seats, swings,
    setLeaves(f) { setLeafAmount(leaves, f); setGrassAmount(grass, f); },
    animate(t) {
      for (const tr of trees) {
        tr.rotation.z = Math.sin(t * 0.7 + tr.userData.phase) * 0.008;
        tr.rotation.x = Math.sin(t * 0.5 + tr.userData.phase * 1.3) * 0.006;
      }
    },
  };
}
