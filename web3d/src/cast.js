// The people and things of the afternoon and the night: Sy (the big kid with the one-lens visor),
// Cerberus (his big friendly dog), boxing gloves, Appa, and the little things the day is made of
// (the school bus, the toothbrush, a dog treat), modelled in code. All designs are original.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { makeKid } from './characters.js';

const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };

export const fur = (c, sheen = '#ffffff') => once('fur' + c, () => new THREE.MeshPhysicalMaterial({
  color: c, roughness: 0.82, sheen: 1, sheenRoughness: 0.55, sheenColor: new THREE.Color(sheen).multiplyScalar(0.6),
}));
export const leatherShine = (c) => once('lsh' + c, () => new THREE.MeshPhysicalMaterial({
  color: c, roughness: 0.38, clearcoat: 0.8, clearcoatRoughness: 0.25,
}));
export const plastic = (c, rough = 0.35) => once('pl' + c + rough, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 0.4 }));
export const matte = (c, rough = 0.8) => once('mt' + c + rough, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough }));
const glossyBlack = () => once('gblack', () => new THREE.MeshPhysicalMaterial({ color: '#120d0b', roughness: 0.08, clearcoat: 1 }));

export function part(parent, geo, material, { pos, rot, scale, cast = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}
const sphere = (r, w = 28, h = 20) => new THREE.SphereGeometry(r, w, h);
const capsule = (r, len, seg = 10) => new THREE.CapsuleGeometry(r, len, seg, 20);
const pivot = (parent, pos) => {
  const g = new THREE.Group();
  g.position.set(...pos);
  parent.add(g);
  return g;
};

// -- boxing gloves --------------------------------------------------------------------------------
// A puffy leather glove with a white cuff, on each of a kid's hands.
export function glove(color = '#c8262b') {
  const g = new THREE.Group();
  const leather = leatherShine(color);
  part(g, sphere(0.075), leather, { pos: [0, -0.06, 0.012], scale: [1, 1.12, 1.05] });
  part(g, sphere(0.034), leather, { pos: [-0.055, -0.045, 0.04], scale: [0.9, 1.3, 1] });   // the thumb
  part(g, new THREE.CylinderGeometry(0.058, 0.064, 0.07, 24), matte('#f3efe6', 0.6), { pos: [0, 0.015, 0] });
  part(g, new THREE.TorusGeometry(0.06, 0.008, 8, 24), matte(color, 0.5), { pos: [0, 0.03, 0], rot: [Math.PI / 2, 0, 0], cast: false });
  return g;
}
export function gloveUp(kid, color) {
  const u = kid.userData;
  u.gloves = u.elbows.map((elbow, i) => {
    const hand = elbow.children.find((c) => c.isGroup);
    for (const m of hand.children) m.visible = false;        // the glove goes over the hand
    const gl = glove(color);
    if (i === 0) gl.scale.x = -1;                            // the thumbs on the inside
    hand.add(gl);
    return gl;
  });
  return kid;
}

// Put a kid in a boxer's stance. `pose`: { l, r } for each arm: 0 = guard, 1 = punch straight out,
// -1 = arm wound back; plus `crouch` (0..1), `lean` (sideways, -1..1) and `twist`.
export function boxPose(kid, { l = 0, r = 0, crouch = 0, lean = 0, twist = 0, up = 0 } = {}, dt = 1 / 60, rate = 18) {
  const u = kid.userData;
  const ease = (obj, key, want, k = rate) => { obj[key] += (want - obj[key]) * Math.min(1, dt * k); };
  // arms[0] is the kid's own right arm (on -x), arms[1] the left (on +x)
  [r, l].forEach((p, i) => {
    const side = i === 0 ? -1 : 1;
    // guard: upper arm forward and in, forearm up; punch: the whole arm straight out
    const armX = p >= 0 ? -1.05 - 0.55 * p - up * 0.6 : -0.6;
    const armZ = side * (0.32 - 0.3 * Math.max(0, p));
    const elbow = p >= 0 ? -1.75 * (1 - p) - 0.1 : -2.2;
    ease(u.arms[i].rotation, 'x', armX);
    ease(u.arms[i].rotation, 'z', -armZ);
    ease(u.elbows[i].rotation, 'x', elbow);
  });
  ease(u.spine.rotation, 'y', twist);
  ease(u.spine.rotation, 'z', -lean * 0.25);
  ease(u.body.position, 'x', lean * 0.35, 14);
  ease(u.body.position, 'y', -crouch * 0.24, 14);
  for (let i = 0; i < 2; i++) {
    ease(u.legs[i].rotation, 'x', -crouch * 0.9);
    ease(u.knees[i].rotation, 'x', crouch * 1.7 + 0.12);
    u.feet[i].rotation.x = -(u.legs[i].rotation.x + u.knees[i].rotation.x) * 0.9;
    ease(u.legs[i].rotation, 'z', (i === 0 ? 1 : -1) * 0.08);
  }
  ease(u.spine.rotation, 'x', crouch * 0.35);
}

// -- Sy ----------------------------------------------------------------------------------------------
// The big kid from down the street: a head taller than Minu, in a green tee, with a one-lens visor.
export function makeSy() {
  const sy = makeKid({ shirt: '#3f7d4c', pants: '#2c3446', hair: '#5a3a22', skin: '#e2b08c', shoes: '#f2f2ee', eyes: '#3b2a1c', scale: 1.28 });
  gloveUp(sy, '#c8262b');
  // the visor: a dark band round the front of the head with one big round lens
  const neck = sy.userData.head;
  const visor = new THREE.Group();
  visor.position.set(0, 0.048, 0.004);
  const band = new THREE.TorusGeometry(0.128, 0.022, 10, 40, Math.PI * 1.15);
  part(visor, band, plastic('#2a2f3a', 0.3), { rot: [Math.PI / 2, 0, -Math.PI * 0.075 - Math.PI / 2 + Math.PI / 2], scale: [1, 1.05, 1.6], cast: false });
  const lensMat = new THREE.MeshPhysicalMaterial({ color: '#5fc8ff', emissive: '#2a9cff', emissiveIntensity: 0.6, roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.92 });
  const rim = part(visor, new THREE.TorusGeometry(0.048, 0.01, 10, 32), plastic('#1c2029', 0.25), { pos: [0, 0, 0.142], cast: false });
  const lens = part(visor, new THREE.SphereGeometry(0.046, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2.6), lensMat, { pos: [0, 0, 0.128], rot: [Math.PI / 2, 0, 0], scale: [1, 0.5, 1], cast: false });
  const lid = part(visor, new THREE.CylinderGeometry(0.047, 0.047, 0.01, 24), plastic('#2a2f3a', 0.3), { pos: [0, 0, 0.15], rot: [Math.PI / 2, 0, 0], cast: false });
  lid.visible = false;
  neck.children[0].add(visor);
  sy.userData.visor = { group: visor, lens, lensMat, lid, rim };
  return sy;
}

// The visor's light: blue when calm, flashing red before the big swing, shut in a wink for a trick.
export function syVisor(sy, mode, atk, t) {
  const v = sy.userData.visor;
  const red = mode === 'tell' && atk === 'haymaker';
  const on = red && Math.floor(t * 10) % 2 === 0;
  v.lensMat.color.set(red ? '#ff5a4a' : '#5fc8ff');
  v.lensMat.emissive.set(red ? '#ff1a10' : '#2a9cff');
  v.lensMat.emissiveIntensity = red ? (on ? 6 : 1.5) : 0.6;
  v.lid.visible = mode === 'tell' && atk === 'fake' && Math.floor(t * 4) % 2 === 0;
}

// -- Cerberus ---------------------------------------------------------------------------------------
// Sy's dog: big, shaggy and friendly, brown with a cream chest, floppy ears and a red collar.
export function makeDog() {
  const dog = new THREE.Group();
  const body = pivot(dog, [0, 0.52, 0]);
  const coat = fur('#6b4a32', '#e8c9a0'), cream = fur('#e6d2b0'), dark = fur('#3f2b1f');
  part(body, capsule(0.2, 0.42), coat, { rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.05] });
  part(body, sphere(0.2), cream, { pos: [0, -0.02, 0.24], scale: [0.95, 1.05, 0.9] });
  part(body, sphere(0.2), coat, { pos: [0, 0.02, -0.25], scale: [1.02, 1, 0.9] });
  const neck = pivot(body, [0, 0.12, 0.3]);
  part(neck, capsule(0.12, 0.16), coat, { pos: [0, 0.1, 0.04], rot: [-0.6, 0, 0] });
  part(neck, new THREE.TorusGeometry(0.125, 0.025, 10, 28), plastic('#c8262b', 0.4), { pos: [0, 0.1, 0.05], rot: [Math.PI / 2 - 0.6, 0, 0] });
  part(neck, sphere(0.028, 16, 12), plastic('#f2c94c', 0.2), { pos: [0, 0.0, 0.17], scale: [1, 1, 0.4] });
  const head = pivot(neck, [0, 0.26, 0.1]);
  part(head, sphere(0.15), coat, { scale: [1, 0.95, 1.05] });
  part(head, capsule(0.085, 0.1), cream, { pos: [0, -0.05, 0.15], rot: [Math.PI / 2, 0, 0] });
  part(head, sphere(0.036, 18, 12), glossyBlack(), { pos: [0, -0.02, 0.26], scale: [1.2, 0.85, 0.9] });
  const jaw = pivot(head, [0, -0.09, 0.08]);
  part(jaw, capsule(0.06, 0.08), cream, { pos: [0, -0.01, 0.07], rot: [Math.PI / 2, 0, 0], scale: [1, 0.7, 1] });
  part(jaw, capsule(0.03, 0.05), matte('#e77b86', 0.5), { pos: [0, 0.02, 0.1], rot: [Math.PI / 2, 0, 0], scale: [1, 0.3, 1], cast: false });
  for (const s of [-1, 1]) {
    part(head, sphere(0.026, 18, 12), glossyBlack(), { pos: [s * 0.065, 0.04, 0.12] });
    part(head, sphere(0.008, 8, 6), matte('#ffffff', 0.2), { pos: [s * 0.062, 0.05, 0.144], cast: false });
    const ear = pivot(head, [s * 0.11, 0.08, -0.01]);
    part(ear, capsule(0.055, 0.09), dark, { pos: [s * 0.03, -0.08, 0], rot: [0, 0, s * 0.25], scale: [1, 1, 0.35] });
    ear.userData.side = s;
    (head.userData.ears ??= []).push(ear);
  }
  // legs: hips that swing, with paws
  const legs = [];
  for (const [x, z] of [[-0.12, 0.22], [0.12, 0.22], [-0.12, -0.24], [0.12, -0.24]]) {
    const hip = pivot(body, [x, -0.06, z]);
    part(hip, capsule(0.065, 0.3), z > 0 ? cream : coat, { pos: [0, -0.22, 0] });
    part(hip, sphere(0.07), cream, { pos: [0, -0.43, 0.035], scale: [1, 0.6, 1.25] });
    legs.push(hip);
  }
  // the tail: a fluffy plume that wags
  const tail = pivot(body, [0, 0.12, -0.42]);
  const curve = new THREE.CatmullRomCurve3([[0, 0, 0], [0, 0.1, -0.1], [0, 0.24, -0.12], [0, 0.34, -0.05]].map((p) => new THREE.Vector3(...p)));
  part(tail, new THREE.TubeGeometry(curve, 16, 0.04, 10), coat);
  part(tail, sphere(0.05), cream, { pos: [0, 0.34, -0.05] });
  dog.userData = { body, neck, head, jaw, legs, tail, phase: 0 };
  return dog;
}

// state: 'run', 'walk', 'bark', 'sit', 'stand', 'lick'
export function animateDog(dog, state, dt, t) {
  const u = dog.userData;
  const ease = (o, k, v, r = 10) => { o[k] += (v - o[k]) * Math.min(1, dt * r); };
  const moving = state === 'run' || state === 'walk';
  if (moving) u.phase += dt * (state === 'run' ? 14 : 8);
  const amp = state === 'run' ? 0.8 : 0.45;
  const sit = state === 'sit' || state === 'lick';
  u.legs.forEach((leg, i) => {
    const front = i < 2;
    const ph = u.phase + (front ? 0 : Math.PI) + (i % 2) * 0.6;
    let want = moving ? Math.sin(ph) * amp : 0;
    if (sit) want = front ? -0.35 : -1.35;
    ease(leg.rotation, 'x', want, moving ? 30 : 8);
  });
  ease(u.body.rotation, 'x', sit ? -0.55 : moving ? Math.sin(u.phase * 2) * 0.05 : 0, 8);
  ease(u.body.position, 'y', sit ? 0.42 : 0.52 + (moving ? Math.abs(Math.sin(u.phase)) * 0.04 : 0), 8);
  ease(u.body.position, 'z', sit ? -0.1 : 0, 8);
  const bark = state === 'bark' ? Math.max(0, Math.sin(t * 9)) : 0;
  ease(u.jaw.rotation, 'x', state === 'lick' ? 0.35 : bark * 0.55, 30);
  ease(u.neck.rotation, 'x', sit ? 0.45 : -bark * 0.15, 12);
  u.head.rotation.z = Math.sin(t * 2.3) * 0.08 + (state === 'sit' ? 0.18 : 0);
  for (const ear of u.head.userData.ears) ear.rotation.x = -0.2 + (moving ? Math.sin(u.phase) * 0.35 : bark * 0.3);
  // the tail never stops wagging, and goes wild when he's happy
  const wag = sit ? 22 : state === 'bark' ? 10 : 6;
  u.tail.rotation.z = Math.sin(t * wag) * (sit ? 0.6 : 0.35);
  u.tail.rotation.x = sit ? 0.6 : 0;
}

// -- Appa --------------------------------------------------------------------------------------------
// Home from his trip: tall, in a blue button shirt and grey trousers.
export function makeDad() {
  const dad = makeKid({ shirt: '#5e7896', pants: '#4a4c55', hair: '#211a15', skin: '#e4b896', shoes: '#3a2a20', eyes: '#3b2a1c', scale: 1.38 });
  dad.userData.head.children[0].scale.setScalar(0.86);     // a grown-up's head is smaller for his size
  return dad;
}

// -- things from the day ------------------------------------------------------------------------------
export function makeBus() {
  const g = new THREE.Group();
  const yellow = plastic('#f2b818', 0.35), black = matte('#1d1d1f', 0.6), glass = plastic('#25313b', 0.05);
  part(g, new THREE.BoxGeometry(0.9, 0.42, 0.42), yellow, { pos: [0, 0.32, 0] });
  part(g, new THREE.BoxGeometry(0.24, 0.26, 0.4), yellow, { pos: [0.54, 0.24, 0] });
  part(g, new THREE.BoxGeometry(0.92, 0.03, 0.43), black, { pos: [0, 0.27, 0] });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) part(g, new THREE.BoxGeometry(0.12, 0.12, 0.01), glass, { pos: [-0.36 + i * 0.16, 0.42, s * 0.212], cast: false });
  part(g, new THREE.BoxGeometry(0.01, 0.14, 0.34), glass, { pos: [0.455, 0.42, 0], cast: false });
  for (const x of [-0.28, 0.48]) for (const s of [-1, 1]) part(g, new THREE.CylinderGeometry(0.08, 0.08, 0.06, 20), black, { pos: [x, 0.1, s * 0.2], rot: [Math.PI / 2, 0, 0] });
  part(g, new THREE.BoxGeometry(0.04, 0.04, 0.3), plastic('#fff6c8', 0.1), { pos: [0.66, 0.2, 0], cast: false });
  return g;
}
export function makeToothbrush() {
  const g = new THREE.Group();
  const green = plastic('#3fae5a', 0.3);
  part(g, capsule(0.014, 0.26), green, { rot: [0, 0, Math.PI / 2] });
  part(g, new THREE.BoxGeometry(0.05, 0.03, 0.026), plastic('#f4f4f0', 0.4), { pos: [0.13, 0.026, 0] });
  // a little dino head on the end of the handle
  part(g, sphere(0.028, 16, 12), green, { pos: [-0.15, 0.01, 0], scale: [1.4, 1, 1] });
  for (let i = 0; i < 3; i++) part(g, new THREE.ConeGeometry(0.01, 0.025, 8), green, { pos: [-0.05 + i * 0.04, 0.022, 0] });
  for (const s of [-1, 1]) part(g, sphere(0.006, 8, 6), glossyBlack(), { pos: [-0.17, 0.022, s * 0.016], cast: false });
  return g;
}
export function makeToothpaste() {
  const g = new THREE.Group();
  part(g, capsule(0.03, 0.16), plastic('#f4f6fb', 0.35), { rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.55] });
  part(g, new THREE.BoxGeometry(0.06, 0.035, 0.068), plastic('#3a8fd9', 0.3), { pos: [0.02, 0, 0], cast: false });
  part(g, new THREE.CylinderGeometry(0.018, 0.018, 0.03, 16), plastic('#e85d8a', 0.3), { pos: [-0.12, 0, 0], rot: [0, 0, Math.PI / 2] });
  return g;
}
export function makeRocketCup() {
  const g = new THREE.Group();
  part(g, new THREE.CylinderGeometry(0.045, 0.038, 0.11, 24, 1, true), new THREE.MeshPhysicalMaterial({ color: '#5aa0e6', roughness: 0.3, side: THREE.DoubleSide, clearcoat: 0.5 }), { pos: [0, 0.055, 0] });
  part(g, new THREE.CylinderGeometry(0.038, 0.038, 0.006, 24), plastic('#5aa0e6'), { pos: [0, 0.003, 0] });
  // a little rocket on the side
  const r = new THREE.Group();
  r.position.set(0, 0.06, 0.044);
  part(r, capsule(0.008, 0.03), plastic('#f4f4f0', 0.3), { cast: false });
  part(r, new THREE.ConeGeometry(0.009, 0.014, 10), plastic('#e2382f', 0.3), { pos: [0, 0.028, 0], cast: false });
  g.add(r);
  return g;
}
export function makeTreat() {
  const g = new THREE.Group();
  const m = matte('#d8b07a', 0.7);
  part(g, capsule(0.025, 0.12), m, { rot: [0, 0, Math.PI / 2] });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) part(g, sphere(0.03, 14, 10), m, { pos: [sx * 0.085, 0, sz * 0.022] });
  return g;
}
export function makeVisorProp() {
  const g = new THREE.Group();
  part(g, new THREE.TorusGeometry(0.14, 0.022, 10, 40, Math.PI * 1.15), plastic('#2a2f3a', 0.3), { rot: [Math.PI / 2, 0, 0], scale: [1, 1.05, 1.6] });
  part(g, new THREE.SphereGeometry(0.05, 20, 14), new THREE.MeshPhysicalMaterial({ color: '#5fc8ff', emissive: '#2a9cff', emissiveIntensity: 0.8, roughness: 0.05, clearcoat: 1 }), { pos: [0, 0, 0.14], scale: [1, 1, 0.4] });
  return g;
}
