// Level 5's toys and soft things: the snuggly blanket over the floor, the big round bouncy cushions,
// the toy wagon, crayons, the wind-up music box, and a pool of little feathers and sparkles that puff
// out when Jinu lands on a pillow or grabs something.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { mat } from '../kit/kit.js';
import { softFabric } from './naproom.js';

/** A big quilted blanket thrown over the floor from x0 to x1, rumpled into soft folds. */
export function blanket(x0, x1) {
  const w = x1 - x0, d = 6;
  const geo = new THREE.PlaneGeometry(w, d, Math.round(w * 4), 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    const edge = Math.min(1, (w / 2 - Math.abs(x)) / 0.6, (d / 2 - Math.abs(y)) / 0.6);
    const folds = 0.05 * Math.sin(x * 1.7 + Math.sin(y * 0.9) * 2) + 0.04 * Math.sin(x * 0.53 + y * 1.3) + 0.02 * Math.sin(x * 4.1 - y * 2.2);
    p.setZ(i, 0.07 + Math.max(0, edge) * (0.12 + folds));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, softFabric('#b9a6e6', { velvet: true }));
  m.rotation.x = -Math.PI / 2;
  m.position.set(x0 + w / 2, 0, 0.6);
  m.receiveShadow = true;
  return m;
}

/** A big round floor cushion, plump and springy, with piping round its middle and a button on top. */
export function bouncer(color = '#ff9a52') {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.95, 40, 20), softFabric(color));
  body.scale.set(1, 0.3, 1); body.position.y = 0.3;
  body.castShadow = true; body.receiveShadow = true;
  const pipe = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.03, 8, 64), mat('#fff3e0', { rough: 0.7 }));
  pipe.rotation.x = Math.PI / 2; pipe.position.y = 0.3;
  const button = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 8), mat('#e8743a', { rough: 0.6 }));
  button.scale.y = 0.5; button.position.y = 0.58;
  const squash = new THREE.Group();
  squash.add(body, pipe, button);
  g.add(squash);
  g.userData.squash = squash;
  return g;
}

/** A red wooden toy wagon on four wheels, with a pillow riding on it. Returns { group, wheels }. */
export function wagon(w, pillow) {
  const g = new THREE.Group();
  const red = mat('#c8402f', { rough: 0.45 }), wood = mat('#d9b48a', { rough: 0.6 }), rubber = mat('#2b2b30', { rough: 0.8 });
  const bed = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, 1.4), wood); bed.position.y = 0.3; g.add(bed);
  for (const s of [-1, 1]) {
    const side = new THREE.Mesh(new THREE.BoxGeometry(w, 0.22, 0.06), red); side.position.set(0, 0.42, s * 0.7); g.add(side);
    const end = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 1.4), red); end.position.set(s * w / 2, 0.42, 0); g.add(end);
  }
  const wheels = [];
  const wheelGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.08, 20);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wh = new THREE.Mesh(wheelGeo, rubber); wh.rotation.x = Math.PI / 2; wh.position.set(sx * (w / 2 - 0.3), 0.16, sz * 0.72);
    g.add(wh); wheels.push(wh);
  }
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.9, 8), mat('#3a3a40', { rough: 0.5 }));
  handle.rotation.z = 1.1; handle.position.set(w / 2 + 0.38, 0.5, 0); g.add(handle);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  pillow.position.y = 0.36; g.add(pillow);
  return { group: g, wheels };
}

/** A fat crayon with a paper wrapper, standing up and glowing a little so it is easy to spot. */
const crayonGeo = {};
export function crayon(color) {
  crayonGeo.body ??= new THREE.CylinderGeometry(0.11, 0.11, 0.62, 16);
  crayonGeo.tip ??= new THREE.ConeGeometry(0.11, 0.22, 16);
  crayonGeo.wrap ??= new THREE.CylinderGeometry(0.115, 0.115, 0.36, 16);
  const g = new THREE.Group();
  const wax = mat(color, { rough: 0.35, emissive: color, glow: 0.35 });
  const body = new THREE.Mesh(crayonGeo.body, wax);
  const tip = new THREE.Mesh(crayonGeo.tip, wax); tip.position.y = 0.42;
  const wrap = new THREE.Mesh(crayonGeo.wrap, mat('#fff8e6', { rough: 0.8 })); wrap.position.y = -0.06;
  const band = new THREE.Mesh(crayonGeo.wrap, wax); band.scale.set(1.01, 0.12, 1.01); band.position.y = 0.0;
  g.add(body, tip, wrap, band);
  g.rotation.z = 0.35;
  return g;
}

/** A wooden wind-up music box with its lid open, a little turning drum and a brass key. */
export function musicBox() {
  const g = new THREE.Group();
  const wood = mat('#7a4a2c', { rough: 0.4 }), brass = mat('#d8b04a', { rough: 0.3, metal: 0.8 }), lining = mat('#c23a5a', { rough: 0.9 });
  const add = (geo, m, pos, rot) => { const o = new THREE.Mesh(geo, m); o.position.set(...pos); if (rot) o.rotation.set(...rot); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; };
  add(new THREE.BoxGeometry(1.6, 0.8, 1.1), wood, [0, 0.4, 0]);
  add(new THREE.BoxGeometry(1.5, 0.04, 1.0), lining, [0, 0.79, 0]);
  const lid = add(new THREE.BoxGeometry(1.6, 0.08, 1.1), wood, [0, 1.3, -0.55], [-1.35, 0, 0]);
  lid.position.set(0, 1.33, -0.6);
  const drum = add(new THREE.CylinderGeometry(0.16, 0.16, 0.9, 16), brass, [0, 0.95, 0.1], [0, 0, Math.PI / 2]);
  const key = new THREE.Group(); key.position.set(0.86, 0.45, 0); g.add(key);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.2, 8), brass); stem.rotation.z = Math.PI / 2; stem.position.x = 0.08; key.add(stem);
  for (const s of [-1, 1]) { const wing = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8), brass); wing.scale.set(0.3, 1, 1.4); wing.position.set(0.2, s * 0.1, 0); key.add(wing); }
  g.userData = { drum, key };
  return g;
}

/** A pool of little feathers and sparkles. burst(x, y, z, n, kind) puffs some out; update(dt) moves them. */
export function puffs(scene, count = 64) {
  const geo = new THREE.SphereGeometry(0.05, 8, 6);
  geo.scale(1, 0.25, 0.55);
  const m = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const mesh = new THREE.InstancedMesh(geo, m, count);
  mesh.frustumCulled = false;
  const live = Array.from({ length: count }, () => ({ life: 0 }));
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), v = new THREE.Vector3(), c = new THREE.Color();
  let next = 0;
  for (let i = 0; i < count; i++) { m4.makeScale(0, 0, 0); mesh.setMatrixAt(i, m4); mesh.setColorAt(i, c.set('#ffffff')); }
  scene.add(mesh);
  return {
    burst(x, y, z, n = 8, kind = 'feather', color = '#ffffff') {
      for (let k = 0; k < n; k++) {
        const idx = next, p = live[idx]; next = (next + 1) % count;
        const a = Math.random() * Math.PI * 2, up = kind === 'spark' ? 2 + Math.random() * 3 : 1.2 + Math.random() * 1.8;
        Object.assign(p, { life: kind === 'spark' ? 0.7 : 1.6, max: kind === 'spark' ? 0.7 : 1.6, kind, x, y, z, vx: Math.cos(a) * (kind === 'spark' ? 2.5 : 1.4), vy: up, vz: Math.sin(a) * 1.2, spin: Math.random() * 6 });
        mesh.setColorAt(idx, c.set(kind === 'spark' ? color : Math.random() < 0.5 ? '#ffffff' : '#fdf3e6'));
      }
      mesh.instanceColor.needsUpdate = true;
    },
    update(dt, t) {
      live.forEach((p, i) => {
        if (p.life <= 0) return;
        p.life -= dt;
        if (p.kind === 'spark') { p.vy -= 6 * dt; p.vx *= 0.95; }
        else { p.vy = Math.max(-0.5, p.vy - 4 * dt); p.vx *= 0.97; p.vx += Math.sin(t * 4 + i) * dt * 1.5; }
        p.x += p.vx * dt; p.y = Math.max(0.03, p.y + p.vy * dt); p.z += p.vz * dt; p.vz *= 0.97;
        const k = p.life <= 0 ? 0 : Math.min(1, p.life / (p.max * 0.4)) * (p.kind === 'spark' ? 1.2 : 1.6);
        q.setFromEuler(e.set(p.spin * t, p.spin * t * 0.7, Math.sin(t * 3 + i) * 0.6));
        m4.compose(v.set(p.x, p.y, p.z), q, s.set(k, k, k));
        mesh.setMatrixAt(i, m4);
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
