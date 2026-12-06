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

// The kids and the stuffed animals live in characters.js.
import { makeKid, animateKid, makeBob, makeYellowy, makeGuideStar, makeRhino } from './characters.js';
export { makeKid, animateKid, makeBob, makeYellowy, makeGuideStar, makeRhino };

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
    case 'burnt':
      // the red sneakers after a trip through the microwave: melted, black and smoking
      for (const s of [-1, 1]) {
        g.add(box('#2a2220', 0.15, 0.12, 0.32, [s * 0.11, 0.08, 0], { r: 0.06 }));
        g.add(box('#4a403a', 0.16, 0.04, 0.33, [s * 0.11, 0.02, 0], { r: 0.02 }));
        g.add(box('#7a2a1e', 0.1, 0.02, 0.12, [s * 0.11, 0.145, 0.03], { r: 0.01, shadow: false }));
      }
      g.userData.steam = g.userData.smoke = true;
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
    // odds and ends lying around the house
    case 'ball':
      g.add(ball('#e8453c', 0.13, [0, 0.13, 0]));
      g.add(mesh(new THREE.TorusGeometry(0.131, 0.012, 6, 24), mat('#ffd23f'), { pos: [0, 0.13, 0], rot: [Math.PI / 2, 0, 0], shadow: false }));
      break;
    case 'banana': {
      const b = mesh(new THREE.TorusGeometry(0.16, 0.04, 8, 16, Math.PI * 0.75), mat('#f2d14a', { roughness: 0.6 }), { pos: [0, 0.05, 0.08], rot: [-Math.PI / 2, 0, Math.PI * 1.12] });
      g.add(b);
      g.add(box('#6b4a22', 0.03, 0.03, 0.05, [-0.15, 0.05, 0.02], { r: 0.01, shadow: false }));
      break;
    }
    case 'duck':
      g.add(ball('#ffd23f', [0.15, 0.11, 0.13], [0, 0.12, 0]));
      g.add(ball('#ffd23f', 0.08, [0.08, 0.26, 0]));
      g.add(box('#f2803a', 0.08, 0.03, 0.06, [0.17, 0.25, 0], { r: 0.012, shadow: false }));
      for (const s of [-1, 1]) g.add(ball('#1d1d1d', 0.014, [0.13, 0.29, s * 0.04], { shadow: false }));
      break;
    case 'pillow':
      g.add(box('#f4f0e6', 0.6, 0.14, 0.4, [0, 0.07, 0], { r: 0.07 }));
      g.add(box('#9fc3e0', 0.5, 0.005, 0.3, [0, 0.142, 0], { r: 0.002, shadow: false }));
      break;
    case 'book':
      g.add(box('#3e7cc2', 0.34, 0.05, 0.26, [0, 0.025, 0], { r: 0.01, rot: [0, 0.3, 0] }));
      g.add(box('#fbf7ea', 0.32, 0.04, 0.245, [0.01, 0.025, 0], { r: 0.005, rot: [0, 0.3, 0], shadow: false }));
      g.add(ball('#ffd23f', [0.04, 0.004, 0.04], [0, 0.052, 0], { shadow: false }));
      break;
    case 'apple':
      g.add(ball('#c8352c', [0.1, 0.092, 0.1], [0, 0.1, 0]));
      g.add(box('#5a3a1e', 0.015, 0.06, 0.015, [0, 0.21, 0], { r: 0.005, shadow: false }));
      g.add(box('#4f9a3a', 0.06, 0.01, 0.03, [0.03, 0.22, 0], { r: 0.005, rot: [0, 0, 0.4], shadow: false }));
      break;
    case 'blocks':
      [['#e8453c', -0.09, 0.06, 0, 0.2], ['#3e7cc2', 0.09, 0.06, 0.02, -0.3], ['#ffd23f', 0, 0.18, 0, 0.6]].forEach(([c, x, y, z, r]) => g.add(box(c, 0.12, 0.12, 0.12, [x, y, z], { r: 0.015, rot: [0, r, 0] })));
      break;
    case 'plane':
      // a folded paper plane: two wings and a keel
      for (const s of [-1, 1]) g.add(mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.06, 0.22), new THREE.Vector3(s * 0.16, 0.08, -0.16), new THREE.Vector3(0, 0.06, -0.16)]), mat('#fbf8ee', { side: THREE.DoubleSide }), { shadow: false }));
      g.add(mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.06, 0.22), new THREE.Vector3(0, 0.06, -0.16), new THREE.Vector3(0, 0.0, -0.12)]), mat('#e9e4d4', { side: THREE.DoubleSide }), { shadow: false }));
      break;
    case 'car':
      g.add(box('#3e7cc2', 0.3, 0.09, 0.16, [0, 0.07, 0], { r: 0.03 }));
      g.add(box('#9fd0f0', 0.15, 0.07, 0.14, [-0.02, 0.14, 0], { r: 0.03 }));
      for (const [x, z] of [[-0.1, -0.08], [0.1, -0.08], [-0.1, 0.08], [0.1, 0.08]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), mat('#222'), { pos: [x, 0.04, z], rot: [Math.PI / 2, 0, 0] }));
      break;
    case 'toothbrush':
      g.add(box('#4aa3df', 0.03, 0.02, 0.22, [0, 0.012, 0], { r: 0.008 }));
      g.add(box('#ffffff', 0.025, 0.03, 0.05, [0, 0.035, 0.09], { r: 0.006, shadow: false }));
      break;
    // what comes out of the microwave: food goes soft, everything else is ruined
    case 'mushbanana':
      for (const s of [-1, 1]) g.add(mesh(new THREE.TorusGeometry(0.16, 0.038, 8, 16, Math.PI * 0.35), mat('#6b4a24', { roughness: 0.5 }), { pos: [0, 0.035, 0.06], rot: [-Math.PI / 2, 0, Math.PI * (s > 0 ? 1.12 : 1.5)], scale: [1, 1, 0.7] }));
      g.add(ball('#e8d9a0', [0.06, 0.02, 0.04], [0, 0.03, -0.08], { shadow: false }));   // the mushy inside, oozing out
      g.userData.steam = true;
      break;
    case 'hotapple':
      g.add(ball('#7a2f22', [0.105, 0.075, 0.105], [0, 0.075, 0]));
      for (let i = 0; i < 3; i++) g.add(box('#5a2018', 0.02, 0.005, 0.12, [-0.04 + i * 0.04, 0.15, 0], { r: 0.002, rot: [0, i * 0.7, 0], shadow: false }));
      g.add(box('#3a2414', 0.015, 0.05, 0.015, [0, 0.16, 0], { r: 0.005, shadow: false }));
      g.userData.steam = true;
      break;
    case 'meltduck':
      g.add(ball('#e8c03a', [0.2, 0.05, 0.17], [0, 0.04, 0]));
      g.add(ball('#e8c03a', [0.08, 0.05, 0.07], [0.1, 0.1, 0.02]));
      g.add(box('#d9702e', 0.06, 0.02, 0.07, [0.18, 0.08, 0.02], { r: 0.01, rot: [0, 0, -0.5], shadow: false }));
      g.add(ball('#1d1d1d', 0.012, [0.15, 0.13, 0.04], { shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'meltball':
      g.add(ball('#b03a32', [0.2, 0.035, 0.17], [0, 0.03, 0]));
      g.add(ball('#d9b23a', [0.12, 0.01, 0.03], [0.02, 0.06, 0], { shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'scorchpillow':
      g.add(box('#ebe3d1', 0.6, 0.14, 0.4, [0, 0.07, 0], { r: 0.07 }));
      g.add(ball('#6b4a2a', [0.16, 0.004, 0.11], [0.05, 0.143, 0.02], { shadow: false }));
      g.add(ball('#2e2018', [0.07, 0.005, 0.05], [0.06, 0.145, 0.02], { shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'scorchbook':
      g.add(box('#3a2a20', 0.34, 0.05, 0.26, [0, 0.025, 0], { r: 0.01, rot: [0, 0.3, 0] }));
      g.add(box('#9a7040', 0.32, 0.06, 0.245, [0.01, 0.03, 0], { r: 0.02, rot: [0.08, 0.3, 0.06], shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'scorchplane':
      for (const s of [-1, 1]) g.add(mesh(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0.06, 0.22), new THREE.Vector3(s * 0.15, 0.1, -0.14), new THREE.Vector3(0, 0.06, -0.16)]), mat('#9a6a3a', { side: THREE.DoubleSide }), { shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'meltcar':
      g.add(box('#2f5f96', 0.32, 0.05, 0.18, [0, 0.04, 0], { r: 0.025 }));
      g.add(ball('#2f5f96', [0.1, 0.05, 0.08], [-0.02, 0.08, 0.01]));
      for (const [x, z] of [[-0.11, -0.09], [0.1, 0.09]]) g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 12), mat('#222'), { pos: [x, 0.03, z], rot: [Math.PI / 2, 0.4, 0] }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'melttoothbrush':
      g.add(box('#3b86b8', 0.03, 0.02, 0.12, [0, 0.012, -0.05], { r: 0.008 }));
      g.add(box('#3b86b8', 0.03, 0.02, 0.12, [0.03, 0.03, 0.05], { r: 0.008, rot: [-0.4, 0.5, 0] }));
      g.add(box('#d8d2c4', 0.025, 0.02, 0.04, [0.06, 0.05, 0.1], { r: 0.006, shadow: false }));
      g.userData.steam = g.userData.smoke = true;
      break;
    case 'bob': return makeBob();
    case 'yellowy': return makeYellowy();
    case 'rhino': return makeRhino();
    default:
      g.add(ball('#ff00ff', 0.15, [0, 0.15, 0]));
  }
  return g;
}
