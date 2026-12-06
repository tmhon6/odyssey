// Minu, Jinu and the stuffed animals, modelled in code (no model files).
// The kids are turned (lathe) shapes for the clothes and limbs, with jointed knees and elbows,
// a sculpted head with big glossy eyes, eyelids that blink, and hair made of soft clumps.
// The toys are plush: minky fabric with a sheen, and a few layers of fuzz that stand off the
// surface so their outline looks soft. All designs are original.
import * as THREE from 'three/webgpu';
import { positionLocal, normalLocal, normalView, positionViewDirection, dot, pow, float, vec3 } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// -- little helpers ------------------------------------------------------------------------------
const cache = new Map();
const once = (key, make) => { if (!cache.has(key)) cache.set(key, make()); return cache.get(key); };
const lighter = (hex, k) => new THREE.Color(hex).lerp(new THREE.Color('#ffffff'), k);
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function rng(seed) {
  let s = (seed * 2654435761) >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function put(parent, geo, material, { pos, rot, scale, cast = true } = {}) {
  const m = new THREE.Mesh(geo, material);
  if (pos) m.position.set(...pos);
  if (rot) m.rotation.set(...rot);
  if (scale) typeof scale === 'number' ? m.scale.setScalar(scale) : m.scale.set(...scale);
  if (material.vertexColors && !geo.attributes.color) addColors(geo);
  m.castShadow = cast;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

// Vertices that sit on the same spot (the seams of spheres and lathes) share one averaged normal,
// so bent and dented shapes stay smooth.
function smoothSeams(g) {
  g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal;
  const groups = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${Math.round(p.getX(i) * 1e4)},${Math.round(p.getY(i) * 1e4)},${Math.round(p.getZ(i) * 1e4)}`;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(i);
  }
  const v = new THREE.Vector3();
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    v.set(0, 0, 0);
    for (const i of ids) v.x += n.getX(i), v.y += n.getY(i), v.z += n.getZ(i);
    v.normalize();
    for (const i of ids) n.setXYZ(i, v.x, v.y, v.z);
  }
  return g;
}
function addColors(g, color = () => [1, 1, 1]) {
  const p = g.attributes.position, c = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) c.set(color(p.getX(i), p.getY(i), p.getZ(i), i), i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return g;
}

// A turned shape: `profile` is [radius, y] from bottom to top. `sx`/`sz` squash the round section
// into an oval; `ripple(angle, y, r)` adds folds. The seam is at the back.
function lathe(profile, { seg = 32, sx = 1, sz = 1, ripple = null } = {}) {
  if (profile[0][1] > profile[profile.length - 1][1]) profile = [...profile].reverse();   // outward faces
  const g = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg, Math.PI);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), z = p.getZ(i);
    const y = p.getY(i), r = Math.hypot(x, z);
    if (ripple && r > 1e-5) {
      const a = Math.atan2(x, z), k = 1 + ripple(a, y, r) / r;
      x *= k; z *= k;
    }
    p.setXYZ(i, x * sx, y, z * sz);
  }
  return smoothSeams(g);
}

// A rounded blob: a sphere pushed toward a box (`p` > 2 is squarer), with a flatter bottom if asked.
function blob(rx, ry, rz, { p = 2, flat = 1, seg = 32, shape = null } = {}) {
  const g = new THREE.SphereGeometry(1, seg, Math.round(seg * 0.75));
  const pos = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    if (p !== 2) {
      const d = Math.pow(Math.pow(Math.abs(v.x), p) + Math.pow(Math.abs(v.y), p) + Math.pow(Math.abs(v.z), p), 1 / p);
      v.divideScalar(d || 1);
    }
    if (v.y < 0) v.y *= flat;
    v.set(v.x * rx, v.y * ry, v.z * rz);
    if (shape) shape(v);
    pos.setXYZ(i, v.x, v.y, v.z);
  }
  return smoothSeams(g);
}
const tube = (pts, r, seg = 24) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg, r, 8, false);

// Where a ray from in front (+z) or from the side meets a mesh, in that mesh's own coordinates,
// so features sit on its surface (add them as children of the mesh).
const ray = new THREE.Raycaster();
function surface(m, x, y, dir = 'z') {
  m.updateWorldMatrix(true, false);
  const o = dir === 'z' ? new THREE.Vector3(x, y, 2) : new THREE.Vector3(Math.sign(x) * 2, y, 0);
  const d = dir === 'z' ? new THREE.Vector3(0, 0, -1) : new THREE.Vector3(-Math.sign(x), 0, 0);
  ray.set(m.localToWorld(o.clone()), d.transformDirection(m.matrixWorld));
  const hit = ray.intersectObject(m, false)[0];
  if (!hit) return { p: new THREE.Vector3(x, y, 0), n: new THREE.Vector3(0, 0, 1) };
  return { p: m.worldToLocal(hit.point.clone()), n: hit.face.normal.clone() };
}
// A thread or line laid on a surface: each [x, y] is projected on, then lifted by `lift`.
function onSurface(m, pts, lift, dir = 'z') {
  return pts.map(([x, y]) => { const s = surface(m, x, y, dir); return s.p.addScaledVector(s.n, lift).toArray(); });
}

// -- textures ------------------------------------------------------------------------------------
function dataTex(size, fill, { srgb = false, repeat = [1, 1], nearest = false } = {}) {
  const d = new Uint8Array(size * size * 4);
  fill(d, size);
  const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(...repeat);
  if (nearest) { t.magFilter = THREE.NearestFilter; t.minFilter = THREE.NearestMipmapLinearFilter; }
  t.generateMipmaps = true;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}
// A normal map from a height function h(x, y) on a tiling grid.
function normalTex(size, h, strength, repeat) {
  const H = new Float32Array(size * size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) H[y * size + x] = h(x, y);
  const at = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
  return dataTex(size, (d) => {
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength, dy = (at(x, y + 1) - at(x, y - 1)) * strength;
      const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
      d[i] = (-dx / l * 0.5 + 0.5) * 255; d[i + 1] = (dy / l * 0.5 + 0.5) * 255; d[i + 2] = (1 / l * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
  }, { repeat });
}
// Cotton jersey: fine knit ribs.
const knitNormal = () => once('knitN', () => normalTex(64, (x, y) => Math.abs(Math.sin((x + (y % 2) * 0.5) * Math.PI / 2)) * 0.6 + ((x * 7 + y * 13) % 5) * 0.03, 1.2, [10, 10]));
// Denim-like twill for trousers.
const twillNormal = () => once('twillN', () => normalTex(64, (x, y) => ((x + y) % 4 < 2 ? 0.6 : 0) + ((x * 5 + y * 3) % 7) * 0.02, 1.0, [8, 8]));
// Hair: strands running from the crown down (along the sphere's v).
const hairNormal = () => once('hairN', () => {
  const r = rng(77), cols = [];
  for (let i = 0; i < 128; i++) cols.push(r());
  return normalTex(128, (x, y) => cols[x] * 0.8 + Math.sin(x * 0.9) * 0.2 + cols[(x + (y >> 4)) % 128] * 0.1, 2.5, [6, 1]);
});
// Short fur: random fibres, as heights for the base and as see-through dots for the fuzz layers.
const furNormal = () => once('furN', () => { const r = rng(5); return normalTex(128, () => r(), 0.9, [8, 4]); });
const fuzzTex = () => once('fuzz', () => {
  const r = rng(9);
  return dataTex(128, (d, n) => {
    for (let i = 0; i < n * n; i++) {
      const a = r(), l = 235 + r() * 20;
      d[i * 4] = l; d[i * 4 + 1] = l; d[i * 4 + 2] = l; d[i * 4 + 3] = a * 255;
    }
  }, { srgb: true, repeat: [8, 4], nearest: true });
});
// The eye: iris colour with darker rim and flecks, a round pupil.
const irisTex = (c) => once('iris' + c, () => {
  const base = new THREE.Color(c), dark = base.clone().multiplyScalar(0.45), light = lighter(c, 0.25);
  const r = rng(3);
  return dataTex(128, (d, n) => {
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n * 2 - 1, v = (y + 0.5) / n * 2 - 1, rr = Math.hypot(u, v), a = Math.atan2(v, u);
      let col;
      if (rr < 0.46) col = new THREE.Color('#0b0706');
      else {
        const t = smooth(0.46, 0.95, rr);
        col = light.clone().lerp(base, t).lerp(dark, smooth(0.8, 1.0, rr));
        col.multiplyScalar(0.85 + 0.25 * Math.abs(Math.sin(a * 23 + r() * 0.5)) * (1 - t));
      }
      const i = (y * n + x) * 4;
      d[i] = Math.min(255, col.r * 255); d[i + 1] = Math.min(255, col.g * 255); d[i + 2] = Math.min(255, col.b * 255); d[i + 3] = 255;
    }
  }, { srgb: true });
});

// -- materials -----------------------------------------------------------------------------------
// A soft warm light round the edges of the figures, as painters put on a figure against the light:
// it lifts them off the room behind and makes the shapes read as round.
const rimGlow = (k, c = [1, 0.86, 0.68]) => {
  const f = float(1).sub(dot(normalView, positionViewDirection).clamp(0, 1));
  return vec3(...c).mul(pow(f, 3).mul(k));
};
const withRim = (m, k) => { m.emissiveNode = rimGlow(k); return m; };
// Cotton: a soft sheen where the light grazes it, a knit texture, and (in vertex colours) a touch
// of shade in the folds.
const cotton = (c, knit = true) => once('cot' + c + knit, () => {
  const m = new THREE.MeshPhysicalNodeMaterial({
    color: c, roughness: 0.88, metalness: 0, sheen: 0.8, sheenColor: lighter(c, 0.5), sheenRoughness: 0.55,
    normalMap: knit ? knitNormal() : twillNormal(),
  });
  m.normalScale.set(0.2, 0.2);
  return withRim(m, 0.12);
});
const skinMat = (c) => once('skin' + c, () => withRim(new THREE.MeshPhysicalNodeMaterial({
  color: c, roughness: 0.52, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#ffb59a'), sheenRoughness: 0.4,
}), 0.14));
// The face has vertex colours for rosy cheeks.
const faceMat = (c) => once('face' + c, () => withRim(new THREE.MeshPhysicalNodeMaterial({
  color: c, roughness: 0.5, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#ffb59a'), sheenRoughness: 0.4, vertexColors: true,
}), 0.14));
const hairMat = (c) => once('hair' + c, () => {
  const m = new THREE.MeshPhysicalNodeMaterial({
    color: c, roughness: 0.4, metalness: 0, sheen: 0.7, sheenColor: lighter(c, 0.35), sheenRoughness: 0.3,
    normalMap: hairNormal(),
  });
  m.normalScale.set(0.12, 0.12);   // gentle: strong strands sparkle at phone size
  return withRim(m, 0.1);
});
const glossy = (c, rough = 0.12) => once('gl' + c + rough, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05 }));
const plain = (c, rough = 0.7) => once('pl' + c + rough, () => new THREE.MeshStandardMaterial({ color: c, roughness: rough, metalness: 0 }));
const glint = () => once('glint', () => new THREE.MeshBasicMaterial({ color: '#ffffff' }));
// Minky plush: soft sheen, fine fibres; vertex colours carry stripes and patches.
const plush = (c, sheen = 0.5) => once('plush' + c + sheen, () => {
  const m = new THREE.MeshPhysicalNodeMaterial({
    color: c, roughness: 0.95, metalness: 0, sheen: 1, sheenColor: lighter(c, sheen), sheenRoughness: 0.5,
    normalMap: furNormal(), vertexColors: true,
  });
  m.normalScale.set(0.5, 0.5);
  return withRim(m, 0.12);
});
// One fuzz layer: the same shape pushed out along its normals, with see-through gaps between fibres.
// Outer layers keep fewer fibres, so the edge fades out softly.
const fuzzMat = (c, k, len) => once(`fz${c}${k}${len}`, () => {
  const m = new THREE.MeshStandardNodeMaterial({ color: new THREE.Color(c).multiplyScalar(0.92), roughness: 1, metalness: 0, map: fuzzTex(), alphaTest: 0.5 + k * 0.17, vertexColors: true });
  m.positionNode = positionLocal.add(normalLocal.mul(len * (k + 1)));
  return m;
});
function fuzz(m, c, { layers = 2, len = 0.004 } = {}) {
  for (let k = 0; k < layers; k++) {
    const f = new THREE.Mesh(m.geometry, fuzzMat(c, k, len));
    f.castShadow = false;
    f.receiveShadow = true;
    m.add(f);
  }
  return m;
}

// -- kids -----------------------------------------------------------------------------------------
// About 1.5 m tall, with a slightly large head and big eyes, so they read as friendly children.
// Built facing +z, feet on y = 0.
const kidGeo = new Map();
function kidShapes() {
  if (kidGeo.size) return kidGeo;
  // T-shirt: a little loose at the hem with soft folds, rounding into the shoulders.
  kidGeo.set('shirt', lathe([
    [0.112, 0.69], [0.141, 0.695], [0.143, 0.72], [0.138, 0.8], [0.139, 0.9], [0.145, 1.0], [0.149, 1.08],
    [0.146, 1.11], [0.136, 1.15], [0.114, 1.19], [0.084, 1.226], [0.054, 1.246], [0.001, 1.25],
  ], { sz: 0.66, seg: 40, ripple: (a, y) => (0.0035 * Math.sin(a * 9 + y * 18) * (1 - smooth(0.7, 0.86, y))) + 0.002 * Math.sin(a * 5 - 1) * smooth(0.95, 1.1, y) * (1 - smooth(1.12, 1.2, y)) }));
  kidGeo.set('collar', new THREE.TorusGeometry(0.047, 0.009, 8, 28));
  kidGeo.set('pelvis', lathe([[0.001, 0.58], [0.095, 0.585], [0.128, 0.63], [0.136, 0.69], [0.134, 0.75], [0.001, 0.77]], { sz: 0.62, seg: 32 }));
  kidGeo.set('thigh', lathe([[0.001, 0.03], [0.062, 0.02], [0.07, -0.04], [0.066, -0.18], [0.058, -0.31], [0.056, -0.37], [0.001, -0.37]], { seg: 20 }));
  kidGeo.set('shin', lathe([
    [0.001, 0.04], [0.057, 0.03], [0.054, -0.1], [0.051, -0.2], [0.055, -0.26], [0.061, -0.3], [0.058, -0.305], [0.001, -0.3],
  ], { seg: 20, ripple: (a, y) => 0.0035 * Math.sin(a * 4 + y * 60) * smooth(-0.18, -0.28, y) }));
  kidGeo.set('sleeve', lathe([[0.001, 0.056], [0.028, 0.051], [0.046, 0.032], [0.052, -0.01], [0.054, -0.07], [0.058, -0.105], [0.054, -0.112], [0.047, -0.098]], { seg: 24, ripple: (a, y) => 0.003 * Math.sin(a * 3 + 0.5) * smooth(-0.04, -0.12, y) }));
  kidGeo.set('upperArm', lathe([[0.001, -0.02], [0.043, -0.03], [0.042, -0.14], [0.037, -0.25], [0.001, -0.265]], { seg: 16 }));
  kidGeo.set('forearm', lathe([[0.001, 0.02], [0.037, 0.005], [0.037, -0.07], [0.03, -0.18], [0.028, -0.2], [0.001, -0.205]], { seg: 16 }));
  kidGeo.set('neck', lathe([[0.041, 1.2], [0.038, 1.3], [0.04, 1.34], [0.001, 1.345]], { seg: 16 }));
  kidGeo.set('palm', blob(0.021, 0.048, 0.037, { p: 2.3, shape: (v) => { v.z += v.y * 0.15; } }));
  kidGeo.set('thumb', blob(0.013, 0.026, 0.013));
  kidGeo.set('shoe', blob(0.05, 0.045, 0.105, { p: 2.4, flat: 0.25, shape: (v) => { v.y -= Math.max(0, v.z) * 0.12; } }));
  kidGeo.set('sole', blob(0.055, 0.013, 0.112, { p: 4 }));
  kidGeo.set('toe', blob(0.046, 0.028, 0.04, { p: 2.2, flat: 0.5 }));
  kidGeo.set('eyeball', new THREE.SphereGeometry(0.024, 32, 20));
  // The iris and pupil sit on a cap over the front of the eyeball, mapped flat from the front.
  const cap = new THREE.SphereGeometry(0.0243, 32, 8, 0, Math.PI * 2, 0, 0.62);
  cap.rotateX(Math.PI / 2);
  const cp = cap.attributes.position, cu = cap.attributes.uv, R = 0.0243 * Math.sin(0.62);
  for (let i = 0; i < cp.count; i++) cu.setXY(i, cp.getX(i) / R / 2 + 0.5, cp.getY(i) / R / 2 + 0.5);
  kidGeo.set('iris', cap);
  kidGeo.set('lid', new THREE.SphereGeometry(0.0262, 28, 12, 0, Math.PI * 2, 0, 1.2));
  kidGeo.set('lowLid', new THREE.SphereGeometry(0.0246, 28, 8, 0, Math.PI * 2, Math.PI - 0.85, 0.85));
  kidGeo.set('lash', new THREE.TorusGeometry(0.0262 * Math.sin(1.2), 0.0022, 6, 36));
  kidGeo.set('glint', new THREE.SphereGeometry(0.0042, 10, 8));
  kidGeo.set('ear', blob(0.013, 0.03, 0.022, { shape: (v) => { v.z -= v.y * v.y * 3; } }));
  kidGeo.set('earIn', blob(0.006, 0.019, 0.013));
  return kidGeo;
}

// The head: a sphere shaped into a child's face, a rounder skull, softer jaw and full cheeks.
function headGeometry() {
  return once('headGeo', () => {
    const g = new THREE.SphereGeometry(1, 56, 40);
    const p = g.attributes.position, col = new Float32Array(p.count * 3), v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const { x, y, z } = v;
      const low = Math.max(0, -y);
      const cheek = Math.exp(-((y + 0.32) ** 2) / 0.05 - ((Math.abs(x) - 0.52) ** 2) / 0.07) * Math.max(0, z);
      let X = x * (1 - 0.2 * low * low) * 0.112, Y = y * 0.13, Z = z * (1 - 0.08 * low * low) * 0.118;
      if (z < 0 && y > -0.3) Z *= 1.07;                          // back of the skull
      X += Math.sign(x) * cheek * 0.006; Z += cheek * 0.005;       // full cheeks
      Z += Math.exp(-((y + 0.82) ** 2) / 0.03 - x * x / 0.05) * 0.004 * Math.max(0, z);   // chin
      p.setXYZ(i, X, Y, Z);
      const blush = Math.min(1, cheek * 1.3);
      col.set([1 - blush * 0.04, 1 - blush * 0.2, 1 - blush * 0.2], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return smoothSeams(g);
  });
}

// Hair: a cap over the head, bulked up in clumps that flow down from the crown, with a fringe of
// pointed locks over the forehead. Below the hairline the cap tucks away inside the head.
function hairGeometry(style) {
  return once('hairGeo' + style, () => {
    const g = new THREE.SphereGeometry(1, 72, 48);
    const p = g.attributes.position, v = new THREE.Vector3();
    const fringe = style === 'jinu' ? 0.4 : 0.44;
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i);
      const { x, y, z } = v;
      const az = Math.atan2(x, z), aa = Math.abs(az);
      // Hairline height (on the unit sphere): low fringe in front, up over the ears, down the nape.
      let line = aa < 0.95 ? fringe : aa < 1.75 ? fringe + (0.12 - fringe) * smooth(0.95, 1.4, aa) + 0.12 * smooth(1.4, 1.75, aa) : 0.24 - 0.85 * smooth(1.75, 2.6, aa);
      if (aa < 1.1) line -= 0.2 * Math.pow(Math.max(0, Math.cos(az * (style === 'jinu' ? 7 : 8.5) + 0.4 + az * az * 2)), 3) * (1 - aa / 1.1);
      if (aa < 1.3) line += (style === 'jinu' ? -0.06 : 0.08) * az;   // swept to one side   // pointed locks
      if (aa >= 1.4 && aa < 1.75) line -= 0.12 * Math.pow(Math.max(0, Math.cos((aa - 1.57) * 18)), 2);   // a lock in front of each ear
      const c = smooth(line - 0.03, line + 0.12, y);
      const clumps = 0.02 * Math.sin(az * 13 + y * 4) * Math.sin(y * 9 + az * 2) + 0.018 * Math.pow(Math.abs(Math.sin(az * 9 + y * 3)), 0.5);
      const crown = 0.07 * Math.max(0, y) ** 2 + (style === 'jinu' ? 0.03 * Math.max(0, -z) * Math.max(0, y) : 0);
      const k = 0.93 + c * (0.17 + clumps + crown);
      // The same face shaping as the head, so the cap follows it.
      const low = Math.max(0, -y);
      let X = x * (1 - 0.2 * low * low) * 0.112, Y = y * 0.13, Z = z * (1 - 0.08 * low * low) * 0.118;
      if (z < 0 && y > -0.3) Z *= 1.07;
      // the fringe hangs forward a little, off the forehead
      Z += c * Math.max(0, z) * smooth(0.1, 0.6, y) * (1 - smooth(0.6, 0.95, y)) * 0.008;
      p.setXYZ(i, X * k, Y * k + c * 0.006, Z * k);
    }
    return smoothSeams(g);
  });
}

function makeHead(o) {
  const G = kidShapes();
  const head = new THREE.Group();
  const face = put(head, headGeometry(), faceMat(o.skin));
  const skin = skinMat(o.skin);
  // eyes
  const lids = [];
  for (const s of [-1, 1]) {
    const at = surface(face, s * 0.043, -0.01);
    const eye = new THREE.Group();
    eye.position.copy(at.p).add(new THREE.Vector3(0, 0.001, -0.0095));
    eye.rotation.y = s * 0.08;
    head.add(eye);
    put(eye, G.get('eyeball'), glossy('#f6f2ec', 0.1), { cast: false });
    const iris = put(eye, G.get('iris'), once('irisM' + o.eyes, () => new THREE.MeshPhysicalMaterial({ map: irisTex(o.eyes), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.03 })), { cast: false, rot: [0, -s * 0.12, 0] });
    iris.rotation.x = -0.06;
    put(eye, G.get('glint'), glint(), { pos: [0.007, 0.008, 0.022], cast: false });
    put(eye, G.get('glint'), glint(), { pos: [-0.006, -0.007, 0.0225], scale: 0.45, cast: false });
    const lid = new THREE.Group();
    put(lid, G.get('lid'), skin, { cast: false });
    put(lid, G.get('lash'), plain('#24140f', 0.6), { pos: [0, 0.0262 * Math.cos(1.2), 0], rot: [Math.PI / 2, 0, 0], cast: false });
    lid.rotation.x = -0.5;
    eye.add(lid);
    lids.push(lid);
    // eyebrow: a soft curved stroke
    const b = onSurface(face, [[s * 0.024, 0.04], [s * 0.045, 0.049], [s * 0.066, 0.044]], 0.002);
    put(head, tube(b, 0.004, 12), hairMat(o.hair), { cast: false });
    // ear
    const e = surface(face, s * 0.1, -0.012, 'x');
    const ear = new THREE.Group();
    ear.position.copy(e.p).add(new THREE.Vector3(-s * 0.004, 0, -0.008));
    ear.rotation.y = s * 0.35;
    put(ear, G.get('ear'), skin);
    put(ear, G.get('earIn'), plain(new THREE.Color(o.skin).multiplyScalar(0.8).getStyle(), 0.6), { pos: [s * 0.007, -0.002, 0.003], cast: false });
    head.add(ear);
  }
  // nose and smile
  const n = surface(face, 0, -0.036);
  put(head, blob(0.012, 0.011, 0.011), skin, { pos: n.p.clone().add(new THREE.Vector3(0, 0, -0.003)).toArray(), cast: false });
  const smile = onSurface(face, [[-0.024, -0.064], [-0.012, -0.073], [0, -0.0755], [0.012, -0.073], [0.024, -0.064]], 0.001);
  put(head, tube(smile, 0.0028, 16), plain('#8e3f3a', 0.5), { cast: false });
  // hair
  put(head, hairGeometry(o.style), hairMat(o.hair));
  // a little tuft at the crown
  for (let i = 0; i < 3; i++) {
    const t = new THREE.ConeGeometry(0.014 - i * 0.002, 0.05, 10, 4);
    t.translate(0, 0.025, 0);
    const tp = t.attributes.position;
    for (let j = 0; j < tp.count; j++) { const y = tp.getY(j); tp.setZ(j, tp.getZ(j) - y * y * 5); }
    smoothSeams(t);
    put(head, t, hairMat(o.hair), { pos: [(i - 1) * 0.012, 0.142 - Math.abs(i - 1) * 0.004, -0.05], rot: [-0.5, (i - 1) * 0.5, (i - 1) * -0.4] });
  }
  return { head, lids };
}

export function makeKid({ shirt = '#3d7fd9', pants = '#2f3e66', hair = '#2a1d16', skin = '#eabf9b', shoes = '#e23b3b', eyes = '#5a3a24', style = 'minu', scale = 1 } = {}) {
  const G = kidShapes();
  const kid = new THREE.Group();
  const body = new THREE.Group();          // bobs up and down
  kid.add(body);
  const spine = new THREE.Group();         // twists a little against the hips when walking
  body.add(spine);
  const top = cotton(shirt), bottom = cotton(pants, false), sk = skinMat(skin);
  const torso = put(spine, G.get('shirt'), top, { scale: [1.08, 1, 1.1] });
  put(spine, G.get('collar'), cotton(lighter(shirt, 0.12).getStyle()), { pos: [0, 1.236, 0.004], rot: [Math.PI / 2 - 0.12, 0, 0], scale: [1, 0.7, 1] });
  put(spine, G.get('neck'), sk);
  put(body, G.get('pelvis'), bottom, { scale: [1.08, 1, 1.1] });
  // a chest stripe on Minu's shirt, a star patch on Jinu's
  if (style === 'minu') {
    put(spine, lathe([[0.1455, 0.965], [0.1485, 0.985], [0.1475, 1.005], [0.1445, 0.985]], { sz: 0.66, seg: 40 }), cotton('#f1ede4'), { cast: false });
  } else {
    const star = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.011 : 0.026;
      i ? star.lineTo(Math.cos(a) * r, Math.sin(a) * r) : star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    put(spine, new THREE.ExtrudeGeometry(star, { depth: 0.002, bevelEnabled: false }), cotton('#f2c94c'), { pos: [0.045, 1.04, 0.098], rot: [-0.1, 0.25, 0], cast: false });
  }
  const legs = [], knees = [], feet = [], arms = [], elbows = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group();
    hip.position.set(s * 0.068, 0.71, 0);
    put(hip, G.get('thigh'), bottom, { scale: [1.25, 1, 1.25] });
    const knee = new THREE.Group();
    knee.position.y = -0.33;
    put(knee, G.get('shin'), bottom, { scale: [1.2, 1, 1.2] });
    const foot = new THREE.Group();
    foot.position.y = -0.3;
    put(foot, G.get('shoe'), plain(shoes, 0.55), { pos: [0, -0.035, 0.03] });
    put(foot, G.get('sole'), plain('#f4f1ea', 0.6), { pos: [0, -0.068, 0.032] });
    put(foot, G.get('toe'), plain('#f4f1ea', 0.6), { pos: [0, -0.058, 0.095] });
    for (let i = 0; i < 3; i++) put(foot, blob(0.028, 0.004, 0.006), plain('#f4f1ea', 0.7), { pos: [0, -0.002 - i * 0.008 + 0.006, 0.05 + i * 0.022], rot: [0.5, 0, 0], cast: false });
    knee.add(foot);
    hip.add(knee);
    body.add(hip);
    legs.push(hip); knees.push(knee); feet.push(foot);

    const sh = new THREE.Group();
    sh.position.set(s * 0.18, 1.13, 0);
    sh.rotation.z = s * 0.1;
    put(sh, G.get('sleeve'), top, { scale: [1.22, 1.05, 1.22] });
    put(sh, G.get('upperArm'), sk, { scale: [1.25, 1, 1.25] });
    const elbow = new THREE.Group();
    elbow.position.y = -0.25;
    put(elbow, G.get('forearm'), sk, { scale: [1.22, 1, 1.22] });
    const hand = new THREE.Group();
    hand.position.y = -0.2;
    hand.rotation.z = -s * 0.05;
    hand.scale.setScalar(1.15);
    put(hand, G.get('palm'), sk, { pos: [0, -0.035, 0.004] });
    put(hand, G.get('thumb'), sk, { pos: [-s * 0.006, -0.025, 0.03], rot: [0.5, 0, -s * 0.2] });
    elbow.add(hand);
    sh.add(elbow);
    spine.add(sh);
    arms.push(sh); elbows.push(elbow);
  }
  const { head, lids } = makeHead({ skin, hair, eyes, style });
  const neck = new THREE.Group();
  neck.position.set(0, 1.28, 0);
  head.position.set(0, 0.105, 0.012);
  head.scale.setScalar(1.2);              // a bigger head reads as young and friendly
  neck.add(head);
  spine.add(neck);
  // Where a carried thing goes: held in both hands in front of the tummy.
  const hands = new THREE.Group();
  hands.position.set(0, 0.86, 0.27);
  body.add(hands);
  kid.scale.setScalar(scale);
  kid.userData = {
    body, spine, legs, knees, feet, arms, elbows, head: neck, lids, torso, hands,
    phase: 0, walk: 0, blink: 1 + Math.random() * 3, blinkT: 0, seed: Math.random() * 10,
  };
  return kid;
}

// Walking and running: legs swing with the knees bending as each foot comes through, arms swing
// against the legs, the shoulders turn a little, and the whole body rises and falls. A run is a
// longer, quicker stride with bent arms and a lean forward. In the air the legs tuck up; landing
// squashes the body for a moment. Standing: breathing, a slow look around, and a blink every few
// seconds. Carrying: arms held up over the head.
// `how` (optional): { speed (m/s), air, vy, turn (rad/s), land (0..1 how hard it just landed) }.
const WALK_V = 3.4, RUN_V = 5.6;
export function animateKid(kid, dt, moving, carrying, t, how = null) {
  const u = kid.userData;
  const cheer = carrying === 'cheer';      // both arms up high
  const ease = (obj, key, want, rate) => { obj[key] += (want - obj[key]) * Math.min(1, dt * rate); };
  const speed = how ? how.speed : moving ? WALK_V : 0;
  const air = !!how?.air;
  ease(u, 'walk', moving && !air ? Math.min(1, speed / (WALK_V * 0.6)) : 0, 8);
  u.run ??= 0; u.air ??= 0; u.squash ??= 0; u.squashV ??= 0; u.bank ??= 0;
  ease(u, 'run', Math.max(0, Math.min(1, (speed - WALK_V) / (RUN_V - WALK_V))), 6);
  ease(u, 'air', air ? 1 : 0, air ? 14 : 20);
  if (how?.land) u.squashV -= how.land * 6;
  // a springy squash: pushed down on landing, it bounces back
  u.squashV += (-u.squash * 220 - u.squashV * 16) * dt;
  u.squash += u.squashV * dt;
  if (moving && !air) u.phase += dt * (speed * 2.2 + 3);
  const w = u.walk * (1 - u.air), r = u.run, a = u.air, s = Math.sin(u.phase), c = Math.cos(u.phase);
  const up = how?.vy > 0 ? 1 : 0;
  for (let i = 0; i < 2; i++) {
    const side = i ? -1 : 1;
    const swing = 0.5 + 0.28 * r;
    let hip = -side * s * swing * w;
    let knee = 0.04 + w * (0.08 + (0.85 + 0.55 * r) * Math.max(0, side * c));
    // tucked up in the air, one knee higher than the other
    hip = hip * (1 - a) + a * (i ? -0.25 - 0.35 * up : -0.75 - 0.2 * up);
    knee = knee * (1 - a) + a * (i ? 0.6 : 1.25);
    // sitting down: thighs forward, shins hanging down
    if (how?.sit) { hip = -1.5; knee = 1.45; }
    ease(u.legs[i].rotation, 'x', hip, 18);
    ease(u.knees[i].rotation, 'x', knee, 18);
    u.feet[i].rotation.x = -(u.legs[i].rotation.x + u.knees[i].rotation.x) * 0.55;
    let arm = cheer ? -2.75 : carrying ? -0.95 + side * s * 0.06 * w : side * s * (0.45 + 0.35 * r) * w + (1 - w) * Math.sin(t * 1.1 + i) * 0.02;
    if (!carrying) arm = arm * (1 - a) + a * (-0.9 - 0.9 * up);
    ease(u.arms[i].rotation, 'x', arm, 14);
    // arms out to the side for balance in the air
    ease(u.arms[i].rotation, 'z', cheer ? (i ? 1 : -1) * 0.1 : carrying ? (i ? -1 : 1) * 0.32 : (i ? 1 : -1) * (0.1 + a * 0.5), 10);
    const elbow = cheer ? -0.3 : carrying ? -0.85 : -(0.18 + 0.4 * Math.max(0, -u.arms[i].rotation.x) * w + 1.0 * r * w + 0.5 * a);
    ease(u.elbows[i].rotation, 'x', elbow, 14);
  }
  u.spine.rotation.y = s * (0.09 + 0.06 * r) * w;
  // lean forward when running, and into the turns
  ease(u, 'bank', Math.max(-0.22, Math.min(0.22, -(how?.turn || 0) * speed * 0.02)), 8);
  ease(u.body.rotation, 'x', 0.05 * w + 0.16 * r * w, 6);
  ease(u.spine.rotation, 'x', how?.nap ? -1.2 : how?.sit ? -0.1 : 0, 6);   // napping: lying back
  u.body.rotation.z = u.bank;
  const breathe = Math.sin(t * 2.1 + u.seed);
  const sq = Math.max(-0.25, Math.min(0.3, u.squash));
  u.body.position.y = w * (Math.abs(c) * (0.028 + 0.03 * r) - 0.014) + (1 - w) * breathe * 0.002 - Math.max(0, sq) * 0.25;
  u.body.scale.set(1 + sq * 0.35, 1 - sq, 1 + sq * 0.35);
  u.torso.scale.set(1 + (1 - w) * breathe * 0.008, 1, 1 + (1 - w) * breathe * 0.014);
  // head: steady while walking, a slow look around while standing
  u.head.rotation.z = w * s * 0.035 + (1 - w) * Math.sin(t * 0.6 + u.seed) * 0.04;
  u.head.rotation.y = (1 - w) * (1 - a) * Math.sin(t * 0.33 + u.seed) * 0.3;
  u.head.rotation.x = -0.04 * w - 0.1 * r * w + (1 - w) * Math.sin(t * 0.47 + u.seed * 2) * 0.06 + (cheer ? -0.15 : carrying ? 0.12 : 0) - 0.15 * a * up;
  // blink
  u.blink -= dt;
  if (u.blink < 0) { u.blinkT = 0.16; u.blink = 2 + Math.random() * 3.5; }
  u.blinkT = Math.max(0, u.blinkT - dt);
  const shut = u.blinkT > 0 ? Math.sin((u.blinkT / 0.16) * Math.PI) : 0;
  for (const lid of u.lids) lid.rotation.x = -0.5 + shut * 1.6;
}

// -- stuffed animals -----------------------------------------------------------------------------
// Glossy safety eyes, as on a real plush toy, with a highlight.
function toyEye(parent, m, x, y, r, { dir = 'z' } = {}) {
  const at = surface(m, x, y, dir);
  const e = new THREE.Group();
  e.position.copy(at.p);
  e.lookAt(at.p.clone().add(at.n));
  put(e, blob(r * 0.85, r, r * 0.55), glossy('#15100e', 0.08), { cast: false });
  put(e, new THREE.SphereGeometry(r * 0.28, 10, 8), glint(), { pos: [r * 0.3, r * 0.4, r * 0.45], cast: false });
  parent.add(e);
  return e;
}
const stitch = (m, pts, r, color, dir = 'z') => {
  const mesh = new THREE.Mesh(tube(onSurface(m, pts, r * 0.6, dir), r, 20), plain(color, 0.8));
  mesh.castShadow = false;
  return mesh;
};

// Bob: a chubby grey tabby plush cat shaped like a loaf of bread: wider than tall, tiny bean eyes,
// three dark stripes on his forehead and more down his back, and his puzzle cube.
export function makeBob() {
  const g = new THREE.Group();
  const fur = '#9c99a2', stripe = [0.42, 0.4, 0.46], belly = [1.12, 1.1, 1.08];
  const geo = addColors(blob(0.245, 0.16, 0.175, { p: 2.7, flat: 0.55, seg: 48 }), (x, y, z) => {
    const back = smooth(-0.02, 0.06, -z) * smooth(-0.02, 0.06, y + 0.02);
    const band = Math.pow(Math.max(0, Math.sin(x * 34)), 5) * back;
    const head = smooth(0.06, 0.14, z) * smooth(0.095, 0.13, y) * Math.pow(Math.max(0, Math.cos(x * 90)), 8) * (Math.abs(x) < 0.06 ? 1 : 0);
    const k = Math.min(1, band + head);
    const front = smooth(0.08, 0.16, z) * smooth(0.02, -0.1, y);
    return [1 + (stripe[0] - 1) * k + (belly[0] - 1) * front, 1 + (stripe[1] - 1) * k + (belly[1] - 1) * front, 1 + (stripe[2] - 1) * k + (belly[2] - 1) * front];
  });
  const body = fuzz(put(g, geo, plush(fur, 0.35), { pos: [0, 0.18 * 0.6, 0] }), fur);
  // ears: soft rounded triangles with pink insides
  for (const s of [-1, 1]) {
    const ear = new THREE.ConeGeometry(0.058, 0.085, 24, 6);
    const ep = ear.attributes.position;
    for (let i = 0; i < ep.count; i++) {
      const y = ep.getY(i), k = 1 + 0.25 * Math.cos((y / 0.085) * Math.PI);
      ep.setXYZ(i, ep.getX(i) * k, y, ep.getZ(i) * 0.5 * k);
    }
    smoothSeams(addColors(ear));
    const e = fuzz(put(body, ear, plush(fur, 0.35), { pos: [s * 0.13, 0.155, 0.03], rot: [0, 0, -s * 0.42] }), fur, { layers: 2 });
    put(e, blob(0.03, 0.03, 0.006), plain('#e9a6ad', 0.9), { pos: [0, -0.008, 0.026], cast: false });
  }
  // face
  // tiny bean eyes, set wide apart, with one little shine each
  for (const s of [-1, 1]) {
    const at = surface(body, s * 0.072, 0.045);
    const eye = new THREE.Group();
    eye.position.copy(at.p);
    eye.lookAt(at.p.clone().add(at.n));
    put(eye, blob(0.013, 0.016, 0.005), plain('#1a1517', 0.5), { cast: false });
    put(eye, new THREE.SphereGeometry(0.0035, 8, 6), plain('#ffffff', 0.4), { pos: [0.0035, 0.005, 0.004], cast: false });
    body.add(eye);
  }
  // three dark stripes on his forehead
  for (const x of [-0.028, 0, 0.028]) body.add(stitch(body, [[x, 0.128], [x * 1.05, 0.108], [x * 1.1, 0.088]], 0.0075, '#5d5a63'));
  put(body, blob(0.014, 0.01, 0.008), plain('#e58c98', 0.6), { pos: surface(body, 0, 0.004).p.add(new THREE.Vector3(0, 0, -0.002)).toArray(), cast: false });
  for (const s of [-1, 1]) {
    body.add(stitch(body, [[0, -0.004], [s * 0.008, -0.014], [s * 0.019, -0.008]], 0.0022, '#4b3f42'));
    for (let w = 0; w < 2; w++) body.add(stitch(body, [[s * 0.11, -0.005 - w * 0.016], [s * 0.15, -0.0 - w * 0.022], [s * 0.18, 0.006 - w * 0.03]], 0.0018, '#6b6270'));
    put(body, blob(0.024, 0.014, 0.004), plain('#f2b3b6', 0.9), { pos: surface(body, s * 0.105, -0.02).p.toArray(), cast: false });
  }
  // little front paws round the cube
  for (const s of [-1, 1]) fuzz(put(g, addColors(blob(0.042, 0.03, 0.045, { flat: 0.5 }), () => [1.08, 1.07, 1.06]), plush(fur, 0.35), { pos: [s * 0.11, 0.02, 0.16] }), fur, { layers: 2 });
  // tail curled round one side, striped
  const tail = tube([[0.21, 0.04, -0.1], [0.28, 0.05, -0.02], [0.27, 0.05, 0.08], [0.22, 0.04, 0.15]], 0.027, 32);
  addColors(tail, (x, y, z, i) => { const k = Math.floor(i / 9) / 33; return Math.sin(k * 30) > 0.4 ? stripe : [1, 1, 1]; });
  fuzz(put(g, tail, plush(fur, 0.35)), fur, { layers: 2 });
  // the puzzle cube
  const cube = puzzleCube(0.11);
  cube.position.set(0.15, 0.06, 0.21);
  cube.rotation.set(0.3, 0.7, 0.15);
  g.add(cube);
  return g;
}

// A puzzle cube: black plastic with rounded edges and nine glossy stickers on each face.
function puzzleCube(size) {
  return once('rubik' + size, () => {
    const cols = ['#e2382f', '#2e9e48', '#1f6fd1', '#f6d02f', '#f08a1f', '#f8f8f4'].map((c) => new THREE.Color(c));
    const r = rng(11), parts = [], q = size / 3, s = q * 0.84, h = size / 2 + 0.0008;
    const faces = [[0, 0, 1], [0, 0, -1], [1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]];
    for (const [fx, fy, fz] of faces) {
      for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
        const st = new THREE.BoxGeometry(s, s, 0.0016);
        const m = new THREE.Matrix4().lookAt(new THREE.Vector3(), new THREE.Vector3(fx, fy, fz), Math.abs(fy) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 1, 0));
        st.translate(i * q, j * q, 0);
        st.applyMatrix4(m);
        st.translate(fx * h, fy * h, fz * h);
        const c = cols[Math.floor(r() * 6)];
        addColors(st, () => [c.r, c.g, c.b]);
        parts.push(st);
      }
    }
    const g = new THREE.Group();
    put(g, blob(size / 2, size / 2, size / 2, { p: 9, seg: 24 }), glossy('#151515', 0.3));
    put(g, mergeGeometries(parts), new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }), { cast: false });
    return g;
  }).clone();
}

// Yellowy: a puffy stuffed star, sewn from two pieces with piping round the edge.
function starGeometry(rOut, rIn, thick) {
  const N = 180, M = 22, verts = [], uvs = [], idx = [];
  const R = (a) => rIn + (rOut - rIn) * Math.pow(Math.abs(Math.cos(2.5 * (a - Math.PI / 2))), 1.6);
  const rim = [];
  for (const side of [1, -1]) {
    const base = verts.length / 3;
    for (let j = 0; j <= M; j++) {
      const s = j / M;
      for (let i = 0; i <= N; i++) {
        const a = (i / N) * Math.PI * 2, r = R(a), tip = (r - rIn) / (rOut - rIn);
        const puff = Math.sqrt(Math.max(0, 1 - s * s)) * (1 - 0.35 * tip * s) * (1 - 0.05 * Math.pow(s, 4) * Math.abs(Math.sin(a * 45)));
        verts.push(Math.cos(a) * r * s, Math.sin(a) * r * s, side * thick * puff);
        uvs.push(i / N, s);
        if (j === M && side === 1 && i < N) rim.push([Math.cos(a) * r, Math.sin(a) * r, 0]);
      }
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) {
      const a = base + j * (N + 1) + i, b = a + N + 1;
      if (side === 1) idx.push(a, b, a + 1, a + 1, b, b + 1);
      else idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  smoothSeams(g);
  addColors(g);
  return { geo: g, rim };
}
export function makeYellowy() {
  const g = new THREE.Group();
  const yel = '#ffc93a';
  const { geo, rim } = once('starGeo', () => starGeometry(0.27, 0.135, 0.085));
  const body = put(g, geo, once('yelM', () => {
    const m = plush(yel, 0.6).clone();
    m.emissiveNode = rimGlow(0.15).add(vec3(0.1, 0.045, 0).mul(0.18));
    return m;
  }), { pos: [0, 0.3, 0] });
  fuzz(body, yel);
  const piping = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim.map((q) => new THREE.Vector3(...q)), true), 260, 0.0075, 8, true);
  put(body, piping, plain('#f2b21f', 0.8), { cast: false });
  for (const s of [-1, 1]) {
    const e = toyEye(body, body, s * 0.048, 0.03, 0.02);
    e.scale.y = 1.25;
    put(body, blob(0.024, 0.015, 0.004), plain('#f59a86', 0.9), { pos: surface(body, s * 0.085, -0.016).p.toArray(), cast: false });
  }
  body.add(stitch(body, [[-0.03, -0.018], [-0.015, -0.034], [0, -0.038], [0.015, -0.034], [0.03, -0.018]], 0.003, '#8e3a2c'));
  return g;
}

// The bigger floating star that shows where to go next.
export function makeGuideStar() {
  const g = makeYellowy();
  g.children[0].material = new THREE.MeshStandardMaterial({ color: '#ffe066', emissive: '#ffb800', emissiveIntensity: 0.9, roughness: 0.4 });
  g.traverse((m) => { m.castShadow = false; });
  return g;
}

// Rhino: a squishy round plush, shaped like a soft egg, with a stubby felt horn, little nub ears,
// a cream tummy, embroidered eyes, rosy cheeks and four tiny feet peeking out underneath.
export function makeRhino() {
  const g = new THREE.Group();
  const grey = '#a9aec6';
  // a cream oval on the tummy, a touch darker underneath
  const tone = (x, y, z) => {
    const tum = smooth(0.05, 0.12, z) * (1 - smooth(0.02, 0.1, Math.hypot(x * 1.1, (y + 0.05) * 0.8)));
    const under = smooth(-0.1, -0.19, y) * 0.1;
    return [1 + tum * 0.42 - under, 1 + tum * 0.38 - under, 1 + tum * 0.2 - under];
  };
  const egg = (v) => { const k = 1 - 0.1 * (v.y / 0.2); v.x *= k; v.z *= k; };
  const body = fuzz(put(g, addColors(blob(0.2, 0.2, 0.19, { p: 2.15, flat: 0.8, seg: 56, shape: egg }), tone), plush(grey, 0.45), { pos: [0, 0.165, 0] }), grey, { layers: 1, len: 0.003 });
  // the horn: one chubby cream felt horn on the front of the head, and a tiny one behind it
  const horn = (h, r) => {
    const c = new THREE.ConeGeometry(r, h, 24, 8);
    c.translate(0, h / 2, 0);
    const p = c.attributes.position;
    for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + 0.35 * (1 - y / h); p.setXYZ(i, p.getX(i) * k, y, p.getZ(i) * k - (y / h) ** 2 * h * 0.25); }
    return smoothSeams(addColors(c));
  };
  const hornAt = surface(body, 0, 0.012).p;
  put(body, horn(0.08, 0.036), plush('#f3e6cc', 0.3), { pos: [hornAt.x, hornAt.y, hornAt.z - 0.022], rot: [1.15, 0, 0] });
  put(body, horn(0.04, 0.025), plush('#f3e6cc', 0.3), { pos: [0, 0.165, 0.09], rot: [0.35, 0, 0] });
  // little nub ears with pink insides
  for (const s of [-1, 1]) {
    const e = fuzz(put(body, addColors(blob(0.03, 0.036, 0.02)), plush(grey, 0.45), { pos: [s * 0.105, 0.155, 0.02], rot: [-0.1, s * 0.3, -s * 0.35] }), grey, { layers: 1 });
    put(e, blob(0.017, 0.022, 0.005), plain('#f0b4c0', 0.9), { pos: [0, 0, 0.016], cast: false });
  }
  // the face: small embroidered eyes, rosy cheeks and a little smile
  for (const s of [-1, 1]) {
    const at = surface(body, s * 0.07, 0.05);
    const eye = new THREE.Group();
    eye.position.copy(at.p);
    eye.lookAt(at.p.clone().add(at.n));
    put(eye, blob(0.013, 0.017, 0.006), plain('#1d1a22', 0.6), { cast: false });
    put(eye, new THREE.SphereGeometry(0.004, 8, 6), plain('#ffffff', 0.4), { pos: [0.004, 0.006, 0.005], cast: false });
    body.add(eye);
    put(body, blob(0.026, 0.016, 0.004), plain('#f4a7b6', 0.9), { pos: surface(body, s * 0.105, 0.008).p.toArray(), cast: false });
  }
  body.add(stitch(body, [[-0.02, -0.04], [-0.01, -0.049], [0, -0.051], [0.01, -0.049], [0.02, -0.04]], 0.0026, '#4a4458'));
  // four tiny feet peeking out underneath, with cream pads
  for (const s of [-1, 1]) for (const f of [-1, 1]) {
    const foot = fuzz(put(g, addColors(blob(0.045, 0.03, 0.05, { flat: 0.5 })), plush(grey, 0.45), { pos: [s * 0.1, 0.022, f * 0.085 + 0.01] }), grey, { layers: 1 });
    put(foot, blob(0.028, 0.004, 0.03), plain('#f3e6cc', 0.9), { pos: [0, -0.014, 0.012], cast: false });
  }
  // a tiny tail with a tuft
  fuzz(put(g, addColors(blob(0.022, 0.026, 0.02)), plush('#8e94ad'), { pos: [0, 0.12, -0.19] }), '#8e94ad', { layers: 2 });
  return g;
}
