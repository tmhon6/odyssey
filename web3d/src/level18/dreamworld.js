// Level 18, Jinu's dream in 3D: the bedroom floor seen from a toy's height, at night, the way a
// five-year-old dreams it. Moonlight falls in long and cold from the window, a violet glow leaks from
// the closet door where the bad-dream critters come from, a rug winds across the floorboards to the
// foot of Jinu's bunk, and Yellowy glows warm on a pillow at the end of it. Jinu's toys stand guard.
// The rules are in goaway.js; this file only draws them (and turns taps into squares).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { mat, mesh, pbr, roundedBox } from '../models.js';
import * as TX from '../textures.js';
import { makeBob, makeRhino, makeYellowy } from '../characters.js';
import { makeDog, animateDog, fur, plastic, matte, part } from '../cast.js';
import { makeDuck } from '../night/rooms.js';
import { COLS, ROWS, WAYPOINTS, PATH_POINTS, ON_PATH, posAt, PATH_LENGTH, TOYS, GLOW } from './goaway.js';

const OFF = new THREE.Vector3(-COLS / 2, 0, -ROWS / 2);     // the board is centred on the origin
const W = (x, z, y = 0) => new THREE.Vector3(x + OFF.x, y, z + OFF.z);

/** Scale a model so it is `h` metres tall, standing on y = 0. */
function fitHeight(obj, h) {
  const box = new THREE.Box3().setFromObject(obj);
  const s = h / Math.max(0.001, box.max.y - box.min.y);
  obj.scale.multiplyScalar(s);
  const box2 = new THREE.Box3().setFromObject(obj);
  obj.position.y -= box2.min.y;
  const wrap = new THREE.Group();
  wrap.add(obj);
  return wrap;
}

// Googly eyes: the critters are silly, never scary.
const eyeWhite = () => plastic('#fbfaf5', 0.15);
const pupil = () => plastic('#141414', 0.1);
function googly(parent, x, y, z, r = 0.06, cross = 0) {
  for (const s of [-1, 1]) {
    const e = part(parent, new THREE.SphereGeometry(r, 18, 12), eyeWhite(), { pos: [s * x, y, z] });
    part(e, new THREE.SphereGeometry(r * 0.5, 12, 8), pupil(), { pos: [-s * cross * r * 0.3, -r * 0.15, r * 0.7], cast: false });
  }
}

// -- the critters -----------------------------------------------------------------------------------
const CRITTER_MAKERS = {
  bunny() {          // a dust bunny: a grey fluffball with floppy ears
    const g = new THREE.Group();
    const body = part(g, new THREE.IcosahedronGeometry(0.17, 3), fur('#9a958c', '#dcd6ca'), { pos: [0, 0.17, 0], scale: [1.1, 0.9, 1.05] });
    for (let i = 0; i < 10; i++) {
      const a = i * 2.4, tuft = part(body, new THREE.ConeGeometry(0.03, 0.09, 5), fur('#b0aa9f'), { pos: [Math.cos(a) * 0.15, 0.02 + (i % 3) * 0.05, Math.sin(a) * 0.15] });
      tuft.lookAt(tuft.position.clone().multiplyScalar(3)); tuft.rotateX(Math.PI / 2);
    }
    for (const s of [-1, 1]) part(g, new THREE.CapsuleGeometry(0.035, 0.1, 4, 8), fur('#8c877e'), { pos: [s * 0.08, 0.36, -0.02], rot: [0, 0, s * 0.5] });
    googly(g, 0.06, 0.22, 0.14, 0.045, 1);
    return g;
  },
  sock() {           // a lost sock with stripes, hopping on its heel
    const g = new THREE.Group();
    const tex = TX.dinoSock?.() || null;
    const m = tex ? new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }) : matte('#d0574a', 0.9);
    const leg = part(g, new THREE.CapsuleGeometry(0.11, 0.3, 6, 14), m, { pos: [0, 0.3, 0] });
    leg.rotation.x = -0.15;
    part(g, new THREE.CapsuleGeometry(0.1, 0.16, 6, 14), m, { pos: [0, 0.09, 0.1], rot: [Math.PI / 2, 0, 0] });
    part(g, new THREE.TorusGeometry(0.11, 0.025, 8, 20), matte('#f1ead8', 0.95), { pos: [0, 0.5, -0.03], rot: [Math.PI / 2 - 0.15, 0, 0] });
    googly(g, 0.05, 0.4, 0.09, 0.045, 0);
    return g;
  },
  broccoli() {       // grumpy broccoli: a stalk, a bushy top, and very cross eyebrows
    const g = new THREE.Group();
    part(g, new THREE.CylinderGeometry(0.09, 0.13, 0.32, 14), matte('#8db35a', 0.7), { pos: [0, 0.16, 0] });
    const top = fur('#3f7a32', '#9fd07a');
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7, rr = i ? 0.15 : 0;
      part(g, new THREE.IcosahedronGeometry(0.13 - (i ? 0.02 : 0), 2), top, { pos: [Math.cos(a) * rr, 0.46 + (i % 2) * 0.05, Math.sin(a) * rr] });
    }
    googly(g, 0.05, 0.27, 0.11, 0.04, 0);
    for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(0.07, 0.015, 0.02), matte('#25451c'), { pos: [s * 0.05, 0.33, 0.125], rot: [0, 0, s * -0.45] });
    return g;
  },
  sponge() {         // a bath sponge with a scrubby green top and bubbles
    const g = new THREE.Group();
    part(g, roundedBox(0.4, 0.22, 0.3, 0.06), matte('#f0cf4d', 0.95), { pos: [0, 0.16, 0] });
    part(g, roundedBox(0.41, 0.07, 0.31, 0.03), matte('#3f8f4f', 1), { pos: [0, 0.3, 0] });
    for (let i = 0; i < 12; i++) part(g, new THREE.SphereGeometry(0.018, 8, 6), matte('#b48a22', 1), { pos: [-0.16 + (i % 4) * 0.105, 0.09 + Math.floor(i / 4) * 0.06, 0.152], cast: false });
    googly(g, 0.07, 0.2, 0.16, 0.05, 1);
    return g;
  },
  tickle() {         // the Big Tickle Monster: a huge purple fluffball with feathery arms
    const g = new THREE.Group();
    part(g, new THREE.IcosahedronGeometry(0.55, 4), fur('#7b4bb0', '#d7b8ff'), { pos: [0, 0.6, 0], scale: [1, 0.95, 0.9] });
    const arms = [];
    for (let i = 0; i < 6; i++) {
      const s = i % 2 ? 1 : -1, arm = new THREE.Group();
      arm.position.set(s * 0.48, 0.45 + Math.floor(i / 2) * 0.18, 0.1);
      part(arm, new THREE.CapsuleGeometry(0.05, 0.3, 4, 8), fur('#8a5cc2'), { pos: [s * 0.18, 0, 0], rot: [0, 0, Math.PI / 2] });
      part(arm, new THREE.ConeGeometry(0.06, 0.26, 8), matte('#ffd1ec', 0.9), { pos: [s * 0.44, 0.04, 0], rot: [0, 0, s * -Math.PI / 2] });
      g.add(arm); arms.push(arm);
    }
    googly(g, 0.17, 0.82, 0.42, 0.13, 1);
    // a big silly grin
    part(g, new THREE.TorusGeometry(0.17, 0.03, 8, 20, Math.PI), matte('#2a123d'), { pos: [0, 0.6, 0.48], rot: [0, 0, Math.PI] });
    g.userData.arms = arms;
    return g;
  },
};

// -- the toys --------------------------------------------------------------------------------------
function makeCatapult() {
  const g = new THREE.Group();
  const wood = pbr(TX.woodPBR('#9b6a40', 14));
  g.add(mesh(roundedBox(0.5, 0.1, 0.62, 0.03), wood, { pos: [0, 0.07, 0] }));
  for (const s of [-1, 1]) g.add(mesh(roundedBox(0.06, 0.34, 0.08, 0.02), wood, { pos: [s * 0.2, 0.27, -0.05] }));
  const wheel = new THREE.CylinderGeometry(0.1, 0.1, 0.05, 16); wheel.rotateZ(Math.PI / 2);
  for (const [x, z] of [[-0.27, 0.2], [0.27, 0.2], [-0.27, -0.2], [0.27, -0.2]]) g.add(mesh(wheel, matte('#c43d32', 0.5), { pos: [x, 0.1, z] }));
  const arm = new THREE.Group(); arm.position.set(0, 0.4, -0.05); g.add(arm);
  arm.add(mesh(roundedBox(0.05, 0.05, 0.6, 0.02), wood, { pos: [0, 0, 0.2] }));
  arm.add(mesh(new THREE.SphereGeometry(0.1, 16, 10, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), matte('#d8b27a'), { pos: [0, 0.06, 0.48] }));
  const pillow = mesh(roundedBox(0.2, 0.07, 0.14, 0.035), matte('#f4f1ff', 0.95), { pos: [0, 0.07, 0.48] });
  arm.add(pillow);
  g.userData = { arm, pillow };
  return g;
}
function makeToy(kind) {
  if (kind === 'duck') { const d = makeDuck('#ffd23f'); d.rotation.y = -Math.PI / 2; return fitHeight(d, 0.75); }
  if (kind === 'pillow') { const c = makeCatapult(); c.scale.setScalar(1.3); const w = new THREE.Group(); w.add(c); w.userData = c.userData; return w; }
  if (kind === 'rhino') return fitHeight(makeRhino(), 0.72);
  const bob = fitHeight(makeBob(), 0.78);
  // the slow-down ring on the floor around Bob
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 48), new THREE.MeshBasicMaterial({ color: '#8fe3ff', transparent: true, opacity: 0.25, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;
  bob.add(ring);
  bob.userData.ring = ring;
  return bob;
}

// -- small pools of effects -------------------------------------------------------------------------
function pool(n, make, parent) {
  const items = Array.from({ length: n }, () => { const m = make(); m.visible = false; parent.add(m); return { m, life: 0, max: 1 }; });
  let i = 0;
  return {
    items,
    take(max) { const it = items[i]; i = (i + 1) % n; it.life = max; it.max = max; it.m.visible = true; return it; },
  };
}

export function buildDream() {
  const group = new THREE.Group();
  group.visible = false;

  // -- the floor, the rug, the room around it --------------------------------------------------------
  const floorMat = pbr(TX.woodFloorPBR('#8a5f3c', { rows: 14, seed: 11, dark: 0.7 }), { repeat: [6, 6] });
  const floor = mesh(new THREE.PlaneGeometry(40, 40), floorMat, { rot: [-Math.PI / 2, 0, 0], shadow: false });
  floor.receiveShadow = true;
  group.add(floor);
  // the rug: a woven runner with a pale border, laid in straight pieces with square corners
  const rugMat = pbr(TX.fabricPBR('#4d3f7a', 33), { repeat: [2, 2] });
  const borderMat = pbr(TX.fabricPBR('#d8c7a8', 34), { repeat: [2, 2] });
  for (let i = 0; i < PATH_POINTS.length - 1; i++) {
    const a = PATH_POINTS[i], b = PATH_POINTS[i + 1];
    const len = Math.hypot(b.x - a.x, b.z - a.z), mid = W((a.x + b.x) / 2, (a.z + b.z) / 2);
    const along = Math.abs(b.x - a.x) > 0.01;
    const lw = along ? len + 1 : 1, ld = along ? 1 : len + 1;
    const border = mesh(roundedBox(lw - 0.02, 0.03, ld - 0.02, 0.012), borderMat, { pos: [mid.x, 0.015, mid.z] });
    const top = mesh(roundedBox(lw - (along ? 0.1 : 0.16), 0.035, ld - (along ? 0.16 : 0.1), 0.012), rugMat, { pos: [mid.x, 0.02, mid.z] });
    border.castShadow = top.castShadow = false;
    group.add(border, top);
  }
  // build spots: little chalky squares on every free floor square, shown while choosing
  const spotGeo = new THREE.PlaneGeometry(0.8, 0.8);
  const spotMat = new THREE.MeshBasicMaterial({ color: '#cfd8ff', transparent: true, opacity: 0.04, depthWrite: false });
  const free = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) if (!ON_PATH.has(`${c},${r}`)) free.push([c, r]);
  const spots = new THREE.InstancedMesh(spotGeo, spotMat, free.length);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)), one = new THREE.Vector3(1, 1, 1);
  free.forEach(([c, r], i) => spots.setMatrixAt(i, m4.compose(W(c + 0.5, r + 0.5, 0.012), q, one)));
  group.add(spots);
  const pick = new THREE.Mesh(roundedBox(0.9, 0.02, 0.9, 0.08), new THREE.MeshBasicMaterial({ color: '#ffe48a', transparent: true, opacity: 0.45, depthWrite: false }));
  pick.visible = false;
  group.add(pick);

  // the closet door at the top, ajar, with the violet glow of bad dreams leaking out
  const doorMat = pbr(TX.woodPBR('#e9e2d4', 9));
  const closet = new THREE.Group();
  closet.position.copy(W(1.5, -3.2));
  closet.add(mesh(roundedBox(4.4, 9, 0.3, 0.05), doorMat, { pos: [-2.8, 4.5, 0] }));
  closet.add(mesh(roundedBox(4.4, 9, 0.3, 0.05), doorMat, { pos: [4.2, 4.5, 0] }));
  const leaf = mesh(roundedBox(2.6, 8.6, 0.16, 0.04), doorMat, { pos: [1.3, 4.3, 0] });
  const hinge = new THREE.Group(); hinge.position.set(-0.6, 0, 0.1); hinge.add(leaf); hinge.rotation.y = -0.55; closet.add(hinge);
  const gap = mesh(new THREE.PlaneGeometry(1.4, 8.6), new THREE.MeshBasicMaterial({ color: '#7b4dff' }), { pos: [0.1, 4.3, -0.1], shadow: false });
  closet.add(gap);
  group.add(closet);
  const closetLight = new THREE.PointLight('#8a5cff', 14, 9, 1.6);
  closetLight.position.copy(W(1.5, -1.6, 0.9));
  group.add(closetLight);

  // giant things at the edges of the floor: building blocks, a picture book, a ball, a crayon
  const blockColours = ['#c8463c', '#3b6fb6', '#f2c94c', '#3fae5a'];
  const blockPlaces = [[-1.6, 1.5, 0.3], [-1.9, 3.1, -0.4], [-1.5, 6.5, 0.8], [10.2, 4.2, 0.2], [10.6, 7.5, -0.6], [10.0, 0.4, 0.5]];
  blockPlaces.forEach(([x, z, ry], i) => {
    const b = mesh(roundedBox(1.1, 1.1, 1.1, 0.1), plastic(blockColours[i % 4], 0.4), { pos: [0, 0.55, 0] });
    const holder = new THREE.Group(); holder.position.copy(W(x, z)); holder.rotation.y = ry; holder.add(b);
    if (i === 1) { const top = b.clone(); top.material = plastic(blockColours[2], 0.4); top.position.set(0.1, 1.65, 0.1); top.rotation.y = 0.5; holder.add(top); }
    group.add(holder);
  });
  const book = new THREE.Group(); book.position.copy(W(10.4, 10.2)); book.rotation.y = 0.4;
  book.add(mesh(roundedBox(2.4, 0.3, 3.0, 0.04), plastic('#2f5f8a', 0.5), { pos: [0, 0.15, 0] }));
  book.add(mesh(roundedBox(2.3, 0.26, 2.9, 0.02), matte('#f3ead6', 0.9), { pos: [0.04, 0.15, 0] }));
  group.add(book);
  const ball = mesh(new THREE.SphereGeometry(0.9, 32, 20), plastic('#e2513f', 0.3), { pos: [0, 0.9, 0] });
  ball.position.add(W(-2.2, 9.2));
  group.add(ball);
  const crayon = new THREE.Group(); crayon.position.copy(W(-1.3, -0.6)); crayon.rotation.y = 1.1;
  crayon.add(mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 16), matte('#3fae5a', 0.6), { pos: [0, 0.16, 0], rot: [0, 0, Math.PI / 2] }));
  crayon.add(mesh(new THREE.ConeGeometry(0.16, 0.4, 16), matte('#3fae5a', 0.6), { pos: [1.3, 0.16, 0], rot: [0, 0, -Math.PI / 2] }));
  group.add(crayon);

  // the foot of Jinu's bunk bed at the bottom, with Yellowy glowing on a pillow
  const bedWood = pbr(TX.woodPBR('#c79a68', 21));
  const bed = new THREE.Group(); bed.position.copy(W(4.5, 14.6));
  for (const s of [-1, 1]) bed.add(mesh(roundedBox(0.7, 3.2, 0.7, 0.06), bedWood, { pos: [s * 6.2, 1.6, 0] }));
  bed.add(mesh(roundedBox(13, 0.45, 0.5, 0.06), bedWood, { pos: [0, 1.25, 0] }));
  // the blanket hanging down over the side, almost to the floor
  bed.add(mesh(roundedBox(11.6, 1.2, 0.16, 0.07), pbr(TX.fabricPBR('#8fb8e0', 41)), { pos: [0, 0.95, -0.3] }));
  group.add(bed);
  const pillow = mesh(roundedBox(1.5, 0.35, 1.0, 0.16), pbr(TX.fabricPBR('#f2eee6', 42)), { pos: [0, 0.18, 0] });
  pillow.position.add(W(6.5, 12.6));
  group.add(pillow);
  const yellowy = fitHeight(makeYellowy(), 1.1);
  yellowy.children[0].rotation.x = -0.75;      // leaning back on the pillow, looking up at us
  yellowy.position.copy(W(6.5, 12.6, 0.35));
  group.add(yellowy);
  const yellowyMat = [];
  yellowy.traverse((m) => { if (m.material?.emissive) yellowyMat.push(m.material); });
  const glowLight = new THREE.PointLight('#ffc75a', 9, 7, 1.5);
  glowLight.position.copy(W(6.5, 12.2, 1.2));
  group.add(glowLight);

  // moonlight through the window, from high on the left, and a cool sky fill
  const moon = new THREE.DirectionalLight('#a9bcff', 1.7);
  moon.position.copy(W(-6, 2, 14));
  moon.target.position.copy(W(4.5, 5.5));
  moon.castShadow = true;
  Object.assign(moon.shadow.camera, { left: -9, right: 9, top: 9, bottom: -9, near: 1, far: 40 });
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0006;
  moon.shadow.radius = 4;
  group.add(moon, moon.target);
  const hemi = new THREE.HemisphereLight('#4a5a9a', '#3a2a20', 0.55);
  group.add(hemi);
  // a soft beam of moonlight in the air
  const beamMat = new THREE.MeshBasicMaterial({ color: '#b8c6ff', transparent: true, opacity: 0.018, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 3.4, 18, 24, 1, true), beamMat);
  beam.position.copy(W(1, 6, 6)); beam.lookAt(moon.position); beam.rotateX(Math.PI / 2);
  group.add(beam);
  // dust motes drifting in the moonlight
  const moteGeo = new THREE.SphereGeometry(0.018, 6, 4);
  const motes = new THREE.InstancedMesh(moteGeo, new THREE.MeshBasicMaterial({ color: '#dfe6ff', transparent: true, opacity: 0.6 }), 80);
  const moteData = Array.from({ length: 80 }, (_, i) => ({ x: Math.sin(i * 12.9) * 6 + 4.5, y: 0.3 + ((i * 0.618) % 1) * 3, z: Math.cos(i * 7.3) * 6 + 5.5, ph: i }));
  group.add(motes);

  // -- the toys, the critters, the effects ----------------------------------------------------------
  const toyMeshes = new Map(), critterMeshes = new Map();
  const spare = {};       // critter meshes to reuse
  const fx = new THREE.Group(); group.add(fx);
  const dropMat = new THREE.MeshPhysicalMaterial({ color: '#9fd8ff', roughness: 0.05, transmission: 0.5, transparent: true, opacity: 0.85, emissive: '#2a6a9a', emissiveIntensity: 0.4 });
  const drops = pool(36, () => new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), dropMat), fx);
  const pillows = pool(10, () => mesh(roundedBox(0.24, 0.08, 0.17, 0.04), matte('#f4f1ff', 0.95)), fx);
  const featherMat = matte('#ffffff', 0.9);
  const feathers = pool(60, () => new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.03), featherMat), fx);
  const sparkleMat = new THREE.MeshBasicMaterial({ color: '#ffe68a' });
  const sparkles = pool(90, () => new THREE.Mesh(new THREE.OctahedronGeometry(0.05, 0), sparkleMat), fx);
  const bumpMat = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.8, depthWrite: false });
  const bumps = pool(8, () => { const m = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 32), bumpMat); m.rotation.x = -Math.PI / 2; return m; }, fx);
  const shoutRing = new THREE.Mesh(new THREE.RingGeometry(0.9, 1, 64), new THREE.MeshBasicMaterial({ color: '#ffe9a8', transparent: true, opacity: 0, depthWrite: false }));
  shoutRing.rotation.x = -Math.PI / 2; shoutRing.position.copy(W(6.5, 12.2, 0.06));
  group.add(shoutRing);
  let shoutT = -1;
  // health bars over hurt critters
  const barBg = new THREE.MeshBasicMaterial({ color: '#101225', depthTest: false, transparent: true, opacity: 0.7 });
  const barFg = new THREE.MeshBasicMaterial({ color: '#8fe3a0', depthTest: false });
  // Mung Mung
  const mung = makeDog(); mung.scale.setScalar(0.9); mung.visible = false; group.add(mung);
  // falling dream stars
  const starMeshes = new Map();
  const starMat = new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb800', emissiveIntensity: 1.4, roughness: 0.4 });
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 0.09 : 0.22; i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.06, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2 });

  function burst(p, n, kind = 'sparkle') {
    for (let i = 0; i < n; i++) {
      const it = (kind === 'feather' ? feathers : sparkles).take(kind === 'feather' ? 0.9 : 0.8);
      it.m.position.copy(p);
      const a = Math.random() * Math.PI * 2, s = 0.6 + Math.random() * 1.2;
      it.v = new THREE.Vector3(Math.cos(a) * s, 1.2 + Math.random() * 1.6, Math.sin(a) * s);
      it.spin = Math.random() * 8;
    }
  }

  function addToy(toy) {
    const m = makeToy(toy.kind);
    m.position.copy(W(toy.x, toy.z));
    m.traverse((o) => { if (o.isMesh && o !== m.userData.ring) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(m);
    toyMeshes.set(toy.id, { m, toy, bounce: 0.4, swing: 0, lunge: 0 });
    burst(W(toy.x, toy.z, 0.3), 10);
  }
  function critterMesh(e) {
    const list = spare[e.type] || (spare[e.type] = []);
    let m = list.pop();
    if (!m) {
      m = new THREE.Group();
      const body = CRITTER_MAKERS[e.type]();
      body.scale.setScalar(e.type === 'tickle' ? 1.2 : 1.5);
      m.add(body);
      m.userData.arms = body.userData.arms;
      m.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      const bg = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.06), barBg), fg = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.04), barFg);
      bg.renderOrder = 10; fg.renderOrder = 11; fg.position.z = 0.001;
      const bar = new THREE.Group(); bar.add(bg, fg); bar.position.y = e.type === 'tickle' ? 1.85 : 1.0;
      m.add(bar); m.userData.bar = bar; m.userData.fg = fg;
      group.add(m);
    }
    m.visible = true; m.scale.setScalar(1); m.rotation.set(0, 0, 0);
    m.userData.bar.visible = false;
    return m;
  }

  /** Draw the game state; `events` are what happened since the last frame. */
  function update(dt, g, events, t, camera) {
    for (const ev of events) {
      if (ev.type === 'build') addToy(ev.toy);
      else if (ev.type === 'grow') { const tm = toyMeshes.get(ev.toy.id); if (tm) { tm.bounce = 0.5; burst(W(ev.toy.x, ev.toy.z, 0.4), 16); } }
      else if (ev.type === 'away') { const tm = toyMeshes.get(ev.toy.id); if (tm) { group.remove(tm.m); toyMeshes.delete(ev.toy.id); burst(W(ev.toy.x, ev.toy.z, 0.3), 8); } }
      else if (ev.type === 'spawn') critterMeshes.set(ev.critter.id, { m: critterMesh(ev.critter), e: ev.critter, hop: Math.random() * 6, out: 0, hit: 0 });
      else if (ev.type === 'squirt') {
        const tm = toyMeshes.get(ev.toy.id); if (tm) tm.bounce = 0.15;
        for (let i = 0; i < 3; i++) {
          const it = drops.take(0.28 + i * 0.04);
          it.from = W(ev.toy.x, ev.toy.z, 0.42); it.to = ev.critter; it.m.position.copy(it.from);
        }
      } else if (ev.type === 'charge') {
        const tm = toyMeshes.get(ev.toy.id); if (tm) { tm.lunge = 1; tm.to = ev.critter; }
        const it = bumps.take(0.4); it.m.position.copy(W(ev.critter.x, ev.critter.z, 0.05));
      } else if (ev.type === 'fling') {
        const tm = toyMeshes.get(ev.toy.id); if (tm) tm.swing = 1;
        const it = pillows.take(ev.flight);
        it.from = W(ev.toy.x, ev.toy.z, 0.9); it.toP = W(ev.x, ev.z, 0.1);
      } else if (ev.type === 'plop') burst(W(ev.x, ev.z, 0.15), 8, 'feather');
      else if (ev.type === 'hit') { const cm = critterMeshes.get(ev.critter.id); if (cm) cm.hit = 0.15; }
      else if (ev.type === 'shoo' || ev.type === 'reach') {
        const cm = critterMeshes.get(ev.critter.id);
        if (cm) { cm.out = 0.001; cm.reached = ev.type === 'reach'; }
        if (ev.type === 'shoo') burst(W(ev.critter.x, ev.critter.z, 0.3), ev.critter.type === 'tickle' ? 40 : 10);
      } else if (ev.type === 'shout') shoutT = 0;
      else if (ev.type === 'mung') { mung.visible = true; }
      else if (ev.type === 'falling') {
        const m = new THREE.Mesh(starGeo, starMat); m.castShadow = false;
        group.add(m); starMeshes.set(ev.star.id, { m, s: ev.star, age: 0 });
      } else if (ev.type === 'caught') {
        const sm = starMeshes.get(ev.star.id); if (sm) { burst(sm.m.position, 14); group.remove(sm.m); starMeshes.delete(ev.star.id); }
      }
    }
    // toys
    for (const tm of toyMeshes.values()) {
      const { m, toy } = tm;
      const size = toy.l ? 1.3 : 1;
      tm.bounce = Math.max(0, tm.bounce - dt);
      m.scale.setScalar(size * (1 + Math.sin(tm.bounce * 20) * tm.bounce * 0.5));
      if (toy.kind === 'bob') {
        const ring = m.userData.ring, rg = TOYS.bob.range[toy.l] / size;
        ring.scale.setScalar(rg * (0.9 + ((t * 0.6) % 1) * 0.1));
        ring.material.opacity = 0.12 + Math.sin(t * 3) * 0.06;
        m.children[0].rotation.y = Math.sin(t * 1.5) * 0.4;
      } else {
        // turn toward the critter being aimed at
        let d = toy.aim - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
        m.rotation.y += d * Math.min(1, dt * 10);
      }
      if (toy.kind === 'pillow') {
        tm.swing = Math.max(0, tm.swing - dt * 2.5);
        m.userData.arm.rotation.x = tm.swing > 0.6 ? -(1 - tm.swing) * 3.5 : -tm.swing * 2.4;
        m.userData.pillow.visible = tm.swing < 0.6;
      }
      if (toy.kind === 'rhino') {
        tm.lunge = Math.max(0, tm.lunge - dt * 2.4);
        const k = Math.sin(tm.lunge * Math.PI) * 0.45;
        m.position.copy(W(toy.x + Math.sin(toy.aim) * k, toy.z + Math.cos(toy.aim) * k, Math.sin(tm.lunge * Math.PI) * 0.15));
      }
      if (toy.kind === 'duck') m.position.y = Math.abs(Math.sin(t * 2 + toy.id)) * 0.02;
    }
    // critters
    const camQ = camera.quaternion;
    for (const [id, cm] of critterMeshes) {
      const { m, e } = cm;
      if (cm.out > 0) {
        cm.out += dt;
        const k = cm.out / 0.6;
        if (cm.reached) { m.scale.setScalar(Math.max(0.001, 1 - k)); m.position.y += dt * 0.5; }
        else { m.scale.setScalar(Math.max(0.001, 1 - k)); m.position.y += dt * 2.5; m.rotation.y += dt * 12; }
        if (k >= 1) { m.visible = false; spare[e.type].push(m); critterMeshes.delete(id); }
        continue;
      }
      cm.hop += dt * (e.stun > 0 ? 2 : 6 + e.spd * 2) * e.slow;
      const hopH = e.type === 'sock' ? Math.abs(Math.sin(cm.hop)) * 0.16 : e.type === 'bunny' ? Math.abs(Math.sin(cm.hop * 1.4)) * 0.08 : Math.abs(Math.sin(cm.hop)) * 0.03;
      m.position.copy(W(e.x, e.z, hopH));
      let d = e.dir - m.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      m.rotation.y += d * Math.min(1, dt * 8);
      m.rotation.z = Math.sin(cm.hop) * (e.type === 'tickle' ? 0.06 : 0.12);
      if (e.stun > 0) m.rotation.z = Math.sin(t * 30) * 0.15;
      cm.hit = Math.max(0, cm.hit - dt);
      const squash = 1 + cm.hit * 1.5;
      m.scale.set(squash, 1 / squash, squash);
      if (m.userData.arms) m.userData.arms.forEach((a, i) => { a.rotation.z = Math.sin(t * 7 + i) * 0.35; });
      const bar = m.userData.bar;
      bar.visible = e.hp < e.max;
      if (bar.visible) {
        bar.quaternion.copy(m.quaternion).invert().multiply(camQ);
        const f = Math.max(0, e.hp / e.max);
        m.userData.fg.scale.x = Math.max(0.001, f); m.userData.fg.position.x = -0.24 * (1 - f);
        m.userData.fg.material = barFg;
        if (e.type === 'tickle') bar.scale.setScalar(2);
      }
    }
    // effects
    for (const it of drops.items) if (it.m.visible) {
      it.life -= dt;
      const k = 1 - it.life / it.max, to = W(it.to.x, it.to.z, 0.25);
      it.m.position.lerpVectors(it.from, to, Math.min(1, k)); it.m.position.y += Math.sin(k * Math.PI) * 0.35;
      if (it.life <= 0) it.m.visible = false;
    }
    for (const it of pillows.items) if (it.m.visible) {
      it.life -= dt;
      const k = 1 - it.life / it.max;
      it.m.position.lerpVectors(it.from, it.toP, Math.min(1, k)); it.m.position.y += Math.sin(k * Math.PI) * 1.4;
      it.m.rotation.set(k * 6, k * 3, 0);
      if (it.life <= 0) it.m.visible = false;
    }
    for (const pl of [feathers, sparkles]) for (const it of pl.items) if (it.m.visible) {
      it.life -= dt;
      it.v.y -= dt * (pl === feathers ? 2.2 : 3.5);
      if (pl === feathers) { it.v.multiplyScalar(1 - dt * 2.5); }
      it.m.position.addScaledVector(it.v, dt);
      it.m.rotation.set(it.spin * it.life, it.spin * it.life * 0.7, 0);
      it.m.scale.setScalar(Math.max(0.001, it.life / it.max) * (pl === feathers ? 1.6 : 1));
      if (it.life <= 0 || it.m.position.y < 0) it.m.visible = false;
    }
    for (const it of bumps.items) if (it.m.visible) {
      it.life -= dt;
      it.m.scale.setScalar(1 + (1 - it.life / it.max) * 2.5);
      if (it.life <= 0) it.m.visible = false;
    }
    if (shoutT >= 0) {
      shoutT += dt;
      const k = shoutT / 1.1;
      shoutRing.scale.setScalar(0.5 + k * 13);
      shoutRing.material.opacity = Math.max(0, 0.9 * (1 - k));
      if (k >= 1) shoutT = -1;
    }
    // Mung Mung
    if (g.mung) {
      const p = posAt(g.mung.d);
      mung.position.copy(W(p.x, p.z));
      mung.rotation.y = p.dir + Math.PI;
      animateDog(mung, 'run', dt, t);
    } else if (mung.visible) mung.visible = false;
    // falling stars
    for (const [id, sm] of starMeshes) {
      sm.age += dt;
      const fall = Math.min(1, sm.age / 1.2);
      sm.m.position.copy(W(sm.s.x, sm.s.z, 4.5 - fall * 4.0 + Math.sin(sm.age * 3) * 0.06 * fall));
      sm.m.rotation.y = sm.age * 2;
      const fade = Math.min(1, sm.s.life);
      sm.m.scale.setScalar(Math.max(0.001, fade));
      if (sm.s.life <= 0 || !g.falling.includes(sm.s)) { group.remove(sm.m); starMeshes.delete(id); }
    }
    // Yellowy glows with what's left of her light
    const glow = g.glow / GLOW;
    for (const m of yellowyMat) m.emissiveIntensity = 0.3 + glow * 1.4 + Math.sin(t * 2) * 0.1;
    glowLight.intensity = 2 + glow * 9 + Math.sin(t * 2) * 0.6;
    yellowy.position.y = 0.35 + Math.sin(t * 1.3) * 0.03;
    yellowy.rotation.y = Math.sin(t * 0.7) * 0.3;
    closetLight.intensity = 12 + Math.sin(t * 1.7) * 3 + (g.active ? 4 : 0);
    // dust motes
    moteData.forEach((d, i) => {
      m4.makeTranslation(d.x + OFF.x + Math.sin(t * 0.2 + d.ph) * 0.4, d.y + Math.sin(t * 0.3 + d.ph * 2) * 0.2, d.z + OFF.z + Math.cos(t * 0.15 + d.ph) * 0.4);
      motes.setMatrixAt(i, m4);
    });
    motes.instanceMatrix.needsUpdate = true;
  }

  /** Light up the square being chosen (or hide the highlight with null). */
  function highlight(cell, ok = true) {
    pick.visible = !!cell;
    if (!cell) return;
    pick.position.copy(W(cell.c + 0.5, cell.r + 0.5, 0.03));
    pick.material.color.set(ok ? '#ffe48a' : '#ff8a7a');
  }
  function showSpots(on) { spotMat.opacity = on ? 0.14 : 0.04; }

  // which floor square is under a point on the screen
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
  function cellAt(ndcX, ndcY, camera) {
    ray.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera);
    if (!ray.ray.intersectPlane(plane, hitP)) return null;
    const c = Math.floor(hitP.x - OFF.x), r = Math.floor(hitP.z - OFF.z);
    return { c, r, x: hitP.x - OFF.x, z: hitP.z - OFF.z };
  }
  /** Where a spot on the board is, in the world (for the camera and screen labels). */
  const worldOf = (x, z, y = 0) => W(x, z, y);

  // the camera: high over the foot of the bed, looking up the rug toward the closet
  function placeCamera(camera, t, intro = 1) {
    const portrait = camera.aspect < 1;
    const fov = portrait ? 60 : 42;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    // far enough back that the floor fits, from the closet door down to Yellowy's pillow
    const half = Math.tan(THREE.MathUtils.degToRad(fov / 2));
    const fitWide = (COLS + 1.4) / 2 / (half * camera.aspect);
    const fitDeep = 7.4 / half;
    const dist = Math.max(fitWide, fitDeep * (portrait ? 0.8 : 1));
    const k = 1 - intro;     // the intro swoops down from above
    const cz = ROWS / 2 + 0.9;
    camera.position.copy(W(COLS / 2 + Math.sin(t * 0.08) * 0.3, cz + dist * 0.5 + k * 3, dist * 0.87 + k * 6));
    camera.lookAt(W(COLS / 2, cz + (portrait ? 1.4 : 0.6), 0));
    return dist;
  }

  function reset() {
    for (const tm of toyMeshes.values()) group.remove(tm.m);
    toyMeshes.clear();
    for (const [, cm] of critterMeshes) { cm.m.visible = false; spare[cm.e.type].push(cm.m); }
    critterMeshes.clear();
    for (const [, sm] of starMeshes) group.remove(sm.m);
    starMeshes.clear();
    mung.visible = false;
    for (const pl of [drops, pillows, feathers, sparkles, bumps]) for (const it of pl.items) it.m.visible = false;
  }

  return { group, update, highlight, showSpots, cellAt, worldOf, placeCamera, reset, starMeshes, PATH_LENGTH, WAYPOINTS };
}
