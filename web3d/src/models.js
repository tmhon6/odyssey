// Characters and things, built from simple shapes in code (no model files).
// All designs are original placeholders for the real art.
import * as THREE from 'three/webgpu';
import * as T from './textures.js';

const mats = new Map();
// One shared material per color, so phones draw fewer different things.
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts);
  if (!mats.has(key)) {
    mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.75, metalness: 0, ...opts }));
  }
  return mats.get(key);
}
export function texMat(map, opts = {}) {
  return new THREE.MeshStandardMaterial({ map, roughness: 0.8, metalness: 0, ...opts });
}

// A material from a baked surface set ({ map, normalMap, roughnessMap }, see textures.js).
// `repeat` makes copies of the textures that tile differently (they share the same pictures).
export function pbr(set, { repeat = null, normalScale = 1, ...opts } = {}) {
  const t = (tex) => {
    if (!tex || !repeat) return tex;
    const c = tex.clone();
    c.repeat.set(repeat[0], repeat[1]);
    return c;
  };
  const m = new THREE.MeshStandardMaterial({
    map: t(set.map), normalMap: t(set.normalMap), roughnessMap: t(set.roughnessMap), roughness: 1, metalness: 0, ...opts,
  });
  m.normalScale.set(normalScale, normalScale);
  return m;
}

// A box with softly rounded edges.
const rbCache = new Map();
export function roundedBox(w, h, d, r = 0.06, seg = 4) {
  const key = [w, h, d, r, seg].join();
  if (rbCache.has(key)) return rbCache.get(key);
  r = Math.min(r, w / 2, h / 2, d / 2);
  const g = new THREE.BoxGeometry(w, h, d, seg, seg, seg);
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const hx = w / 2 - r, hy = h / 2 - r, hz = d / 2 - r;
  const v = new THREE.Vector3(), inner = new THREE.Vector3(), nn = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    inner.set(
      Math.max(-hx, Math.min(hx, v.x)),
      Math.max(-hy, Math.min(hy, v.y)),
      Math.max(-hz, Math.min(hz, v.z)),
    );
    nn.subVectors(v, inner);
    if (nn.lengthSq() < 1e-9) nn.fromBufferAttribute(n, i);
    nn.normalize();
    v.copy(inner).addScaledVector(nn, r);
    p.setXYZ(i, v.x, v.y, v.z);
    n.setXYZ(i, nn.x, nn.y, nn.z);
  }
  rbCache.set(key, g);
  return g;
}

const sphere = new THREE.SphereGeometry(1, 24, 16);
const sphereLo = new THREE.SphereGeometry(1, 12, 8);
const cyl = new THREE.CylinderGeometry(1, 1, 1, 20);
const cone = new THREE.ConeGeometry(1, 1, 20);

// `text: true` marks writing, so it can be turned back round when the house is drawn mirrored.
export function mesh(geo, material, { pos, scale, rot, shadow = true, text = false } = {}) {
  const m = new THREE.Mesh(geo, material);
  if (text) m.userData.text = true;
  if (pos) m.position.set(...pos);
  if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (rot) m.rotation.set(...rot);
  m.castShadow = shadow;
  m.receiveShadow = true;
  return m;
}
export const ball = (color, r, pos, opts = {}) =>
  mesh(opts.lo ? sphereLo : sphere, typeof color === 'string' ? mat(color, opts.mat) : color, { pos, scale: Array.isArray(r) ? r : r, ...opts });
export const rod = (color, r, h, pos, opts = {}) => mesh(cyl, typeof color === 'string' ? mat(color, opts.mat) : color, { pos, scale: [r, h, r], ...opts });
export const box = (color, w, h, d, pos, opts = {}) =>
  mesh(roundedBox(w, h, d, opts.r ?? 0.05), typeof color === 'string' ? mat(color, opts.mat) : color, { pos, ...opts });

// Two shiny eyes looking forward (+z).
function eyes(group, y, z, gap, size) {
  for (const s of [-1, 1]) {
    group.add(ball('#1c1c28', size, [s * gap, y, z], { mat: { roughness: 0.25 }, shadow: false }));
    group.add(ball('#ffffff', size * 0.35, [s * gap + size * 0.3, y + size * 0.35, z + size * 0.75], { shadow: false, mat: { emissive: '#ffffff', emissiveIntensity: 0.6 } }));
  }
}

// -- kids --------------------------------------------------------------------
// Ten-year-old proportions, a little stylized: the head is about a fifth of the height.
function kidEyes(head) {
  for (const sx of [-1, 1]) {
    head.add(ball('#f6f3ee', [0.028, 0.022, 0.012], [sx * 0.055, 0.01, 0.138], { shadow: false, mat: { roughness: 0.3 } }));
    head.add(ball('#2a1d16', 0.016, [sx * 0.055, 0.01, 0.146], { shadow: false, mat: { roughness: 0.15 } }));
    head.add(ball(mat('#2a1d16'), [0.035, 0.008, 0.01], [sx * 0.058, 0.05, 0.14], { shadow: false, rot: [0, 0, sx * 0.15] }));
  }
}
export function makeKid({ shirt = '#3d7fd9', pants = '#2f3e66', hair = '#2a1d16', skin = '#e8bd96', shoes = '#e23b3b', scale = 1 } = {}) {
  const kid = new THREE.Group();
  const body = new THREE.Group();
  kid.add(body);
  const cloth = (c) => mat(c, { roughness: 0.92 });
  const skinMat = mat(skin, { roughness: 0.6 });
  const legs = [];
  const arms = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.085, 0.74, 0);
    hip.add(mesh(new THREE.CapsuleGeometry(0.062, 0.5, 6, 12), cloth(pants), { pos: [0, -0.33, 0] }));
    const shoe = new THREE.Group();
    shoe.position.set(0, -0.69, 0.035);
    shoe.add(box(shoes, 0.1, 0.07, 0.22, [0, 0, 0], { r: 0.035 }));
    shoe.add(box('#f2efe8', 0.105, 0.025, 0.225, [0, -0.03, 0], { r: 0.01 }));
    hip.add(shoe);
    body.add(hip);
    legs.push(hip);
    const sh = new THREE.Group();
    sh.position.set(s * 0.2, 1.16, 0);
    sh.add(mesh(new THREE.CapsuleGeometry(0.048, 0.2, 6, 10), cloth(shirt), { pos: [0, -0.12, 0] }));
    sh.add(mesh(new THREE.CapsuleGeometry(0.04, 0.2, 6, 10), skinMat, { pos: [0, -0.36, 0] }));
    sh.add(ball(skinMat, [0.045, 0.055, 0.035], [0, -0.52, 0]));
    body.add(sh);
    arms.push(sh);
  }
  body.add(mesh(new THREE.CapsuleGeometry(0.15, 0.24, 8, 16), cloth(shirt), { pos: [0, 0.98, 0], scale: [1.05, 1, 0.68] }));
  body.add(mesh(new THREE.CapsuleGeometry(0.14, 0.04, 8, 16), cloth(pants), { pos: [0, 0.78, 0], scale: [1.05, 1, 0.68] }));
  body.add(rod(skinMat, 0.045, 0.1, [0, 1.25, 0]));
  const head = new THREE.Group();
  head.position.set(0, 1.4, 0);
  head.add(ball(skinMat, [0.135, 0.155, 0.145], [0, 0, 0]));
  head.add(ball(skinMat, [0.1, 0.07, 0.1], [0, -0.075, 0.025]));            // jaw and chin
  const hairMat = mat(hair, { roughness: 0.55 });
  head.add(ball(hairMat, [0.145, 0.12, 0.155], [0, 0.055, -0.012]));
  head.add(ball(hairMat, [0.13, 0.05, 0.07], [0.015, 0.1, 0.1], { rot: [0.5, 0, -0.15] }));
  kidEyes(head);
  head.add(ball(skinMat, [0.018, 0.028, 0.02], [0, -0.03, 0.148]));         // nose
  head.add(ball('#b8675e', [0.03, 0.008, 0.01], [0, -0.075, 0.138], { shadow: false }));
  for (const s of [-1, 1]) head.add(ball(skinMat, [0.02, 0.035, 0.025], [s * 0.135, -0.005, 0]));
  body.add(head);
  // Where a carried thing goes: held up in front.
  const hands = new THREE.Group();
  hands.position.set(0, 1.66, 0.05);
  body.add(hands);
  kid.scale.setScalar(scale);
  kid.userData = { body, legs, arms, head, hands, phase: 0 };
  return kid;
}

// Swing arms and legs while walking; hold arms up while carrying.
export function animateKid(kid, dt, moving, carrying, t) {
  const u = kid.userData;
  if (moving) u.phase += dt * 11;
  const swing = moving ? Math.sin(u.phase) * 0.55 : 0;
  u.legs[0].rotation.x += (swing - u.legs[0].rotation.x) * Math.min(1, dt * 14);
  u.legs[1].rotation.x += (-swing - u.legs[1].rotation.x) * Math.min(1, dt * 14);
  for (let i = 0; i < 2; i++) {
    const want = carrying ? -2.75 : (i ? swing : -swing) * 0.6;
    u.arms[i].rotation.x += (want - u.arms[i].rotation.x) * Math.min(1, dt * 12);
  }
  u.body.position.y = moving ? Math.abs(Math.sin(u.phase)) * 0.03 : Math.sin(t * 2) * 0.01;
  u.head.rotation.z = moving ? Math.sin(u.phase) * 0.05 : Math.sin(t * 1.3) * 0.03;
}

// -- stuffed animals -----------------------------------------------------------
export function makeBob() {
  const g = new THREE.Group();
  const fur = '#a9a9b3';
  g.add(ball(fur, [0.3, 0.22, 0.24], [0, 0.22, 0]));
  for (const s of [-1, 1]) {
    g.add(mesh(cone, mat(fur), { pos: [s * 0.15, 0.46, 0.02], scale: [0.08, 0.14, 0.07], rot: [0, 0, -s * 0.35] }));
    g.add(ball(fur, 0.07, [s * 0.16, 0.04, 0.12], { lo: true }));
  }
  for (let i = -1; i <= 1; i++) g.add(box('#6d6d78', 0.03, 0.08, 0.02, [i * 0.06, 0.42, 0.13], { r: 0.01, shadow: false }));
  g.add(mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16, Math.PI), mat(fur), { pos: [-0.27, 0.22, -0.05], rot: [0, Math.PI / 2, 0.6] }));
  eyes(g, 0.28, 0.22, 0.08, 0.03);
  g.add(ball('#f2a0b0', [0.025, 0.018, 0.02], [0, 0.23, 0.235], { shadow: false }));
  g.add(mesh(new THREE.BoxGeometry(0.13, 0.13, 0.13), texMat(T.rubik()), { pos: [0.1, 0.1, 0.24], rot: [0.3, 0.5, 0] }));
  return g;
}

export function makeYellowy() {
  const g = new THREE.Group();
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.13 : 0.3;
    i ? shape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : shape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.05, bevelSegments: 4 });
  geo.translate(0, 0, -0.05);
  g.add(mesh(geo, mat('#ffd23f', { roughness: 0.6, emissive: '#5a3c00', emissiveIntensity: 0.25 }), { pos: [0, 0.32, 0] }));
  eyes(g, 0.36, 0.1, 0.06, 0.025);
  g.add(ball('#c0504d', [0.035, 0.015, 0.01], [0, 0.29, 0.105], { shadow: false }));
  return g;
}

// The bigger floating star that shows where to go next.
export function makeGuideStar() {
  const g = makeYellowy();
  g.children[0].material = new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb800', emissiveIntensity: 0.9, roughness: 0.4 });
  g.traverse((m) => { m.castShadow = false; });
  return g;
}

export function makeRhino() {
  const g = new THREE.Group();
  const skin = '#8d95a3';
  g.add(ball(skin, [0.22, 0.17, 0.3], [0, 0.22, 0]));
  g.add(ball(skin, [0.14, 0.13, 0.16], [0, 0.26, 0.3]));
  g.add(mesh(cone, mat('#e9e2cf'), { pos: [0, 0.38, 0.42], scale: [0.045, 0.14, 0.045], rot: [0.6, 0, 0] }));
  g.add(mesh(cone, mat('#e9e2cf'), { pos: [0, 0.38, 0.33], scale: [0.03, 0.08, 0.03], rot: [0.4, 0, 0] }));
  for (const s of [-1, 1]) {
    g.add(ball(skin, [0.04, 0.06, 0.02], [s * 0.1, 0.39, 0.24], { lo: true }));
    for (const f of [-1, 1]) g.add(rod(skin, 0.06, 0.14, [s * 0.12, 0.07, f * 0.16]));
  }
  eyes(g, 0.3, 0.42, 0.075, 0.025);
  return g;
}

// -- things to carry ---------------------------------------------------------------
let tex = null;
function textures() {
  tex ??= {
    waffle: T.waffle(), frozen: T.frozenWaffle(), milk: T.milkLabel(), shirt: T.shirt(),
    sock: T.dinoSock(), homework: T.homework(),
  };
  return tex;
}

export function makeItem(id) {
  const t = textures();
  const g = new THREE.Group();
  switch (id) {
    case 'frozen':
    case 'hotwaffle': {
      const top = texMat(id === 'frozen' ? t.frozen : t.waffle);
      const side = mat(id === 'frozen' ? '#d8c39a' : '#c98a3a');
      g.add(mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.07, 24), [side, top, side], { pos: [0, 0.04, 0] }));
      if (id === 'hotwaffle') {
        g.add(box('#fff2a8', 0.09, 0.05, 0.09, [0, 0.1, 0], { r: 0.015 }));
        g.userData.steam = true;
      } else {
        g.add(mesh(new THREE.CylinderGeometry(0.245, 0.245, 0.075, 24), new THREE.MeshStandardMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.25, roughness: 0.1 }), { pos: [0, 0.04, 0], shadow: false }));
      }
      break;
    }
    case 'milk': {
      const label = texMat(t.milk);
      g.add(mesh(new THREE.BoxGeometry(0.22, 0.32, 0.22), [label, label, mat('#ffffff'), mat('#ffffff'), label, label], { pos: [0, 0.16, 0], text: true }));
      g.add(mesh(new THREE.ConeGeometry(0.16, 0.12, 4), mat('#ffffff'), { pos: [0, 0.38, 0], rot: [0, Math.PI / 4, 0] }));
      break;
    }
    case 'cup':
      g.add(mesh(new THREE.CylinderGeometry(0.11, 0.085, 0.22, 20, 1, true), mat('#e85d5d', { side: THREE.DoubleSide }), { pos: [0, 0.11, 0] }));
      g.add(rod('#e85d5d', 0.085, 0.02, [0, 0.01, 0]));
      g.add(mesh(new THREE.TorusGeometry(0.06, 0.018, 8, 16), mat('#e85d5d'), { pos: [0.12, 0.12, 0], rot: [0, 0, 0] }));
      break;
    case 'glass':
      g.add(rod('#fbfbf4', 0.095, 0.2, [0, 0.11, 0], { mat: { roughness: 0.4 } }));
      g.add(mesh(new THREE.CylinderGeometry(0.11, 0.1, 0.26, 20, 1, true), new THREE.MeshStandardMaterial({ color: '#dff3ff', transparent: true, opacity: 0.35, roughness: 0.05, side: THREE.DoubleSide }), { pos: [0, 0.13, 0], shadow: false }));
      break;
    case 'shirt':
      g.add(box(texMat(t.shirt), 0.5, 0.08, 0.42, [0, 0.04, 0], { r: 0.03, text: true }));
      for (const s of [-1, 1]) g.add(box('#f27b2c', 0.12, 0.06, 0.2, [s * 0.28, 0.04, -0.08], { r: 0.03, rot: [0, s * 0.4, 0] }));
      break;
    case 'socks':
      for (const s of [-1, 1]) {
        const sock = new THREE.Group();
        sock.add(box(texMat(t.sock), 0.12, 0.08, 0.36, [0, 0.04, 0], { r: 0.04 }));
        sock.add(box('#2f7d3a', 0.13, 0.085, 0.1, [0, 0.045, 0.16], { r: 0.04 }));
        sock.position.x = s * 0.08;
        sock.rotation.y = s * 0.25;
        g.add(sock);
      }
      break;
    case 'sneakers':
      for (const s of [-1, 1]) {
        g.add(box('#e23b3b', 0.15, 0.12, 0.32, [s * 0.11, 0.08, 0], { r: 0.06 }));
        g.add(box('#ffffff', 0.16, 0.04, 0.33, [s * 0.11, 0.02, 0], { r: 0.02 }));
        g.add(box('#ffffff', 0.1, 0.02, 0.12, [s * 0.11, 0.145, 0.03], { r: 0.01, shadow: false }));
      }
      break;
    case 'lunchbox':
      g.add(box('#2bb3a6', 0.46, 0.3, 0.26, [0, 0.15, 0], { r: 0.06 }));
      g.add(box('#ffd23f', 0.47, 0.04, 0.27, [0, 0.2, 0], { r: 0.02 }));
      g.add(mesh(new THREE.TorusGeometry(0.08, 0.02, 8, 16, Math.PI), mat('#1b6f68'), { pos: [0, 0.3, 0] }));
      break;
    case 'homework': {
      const paper = texMat(t.homework);
      g.add(mesh(new THREE.BoxGeometry(0.34, 0.02, 0.44), [mat('#fdfdf6'), mat('#fdfdf6'), paper, mat('#fdfdf6'), mat('#fdfdf6'), mat('#fdfdf6')], { pos: [0, 0.01, 0], rot: [0, 0.2, 0], text: true }));
      g.add(box('#ffcc33', 0.03, 0.03, 0.3, [0.22, 0.02, 0.05], { r: 0.012, rot: [0, -0.4, 0] }));
      break;
    }
    case 'bob': return makeBob();
    case 'yellowy': return makeYellowy();
    case 'rhino': return makeRhino();
    default:
      g.add(ball('#ff00ff', 0.15, [0, 0.15, 0]));
  }
  return g;
}
