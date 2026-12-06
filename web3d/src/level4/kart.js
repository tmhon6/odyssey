// Level 4's go-karts: a glossy rounded body with a nose and side pods, a padded seat, a steering
// wheel, chunky tyres on shiny rims, twin exhausts and a little spoiler, with a kid at the wheel.
// The kart faces +z. © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { mat, mesh, roundedBox } from '../models.js';
import { animateKid } from '../kit/kit.js';

const tyreGeo = new THREE.CylinderGeometry(0.25, 0.25, 0.24, 20);
tyreGeo.rotateZ(Math.PI / 2);
const rimGeo = new THREE.CylinderGeometry(0.15, 0.15, 0.25, 16);
rimGeo.rotateZ(Math.PI / 2);
const pipeGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.32, 10);
pipeGeo.rotateX(Math.PI / 2);
const wheelGeo = new THREE.TorusGeometry(0.15, 0.025, 8, 20);

/**
 * A kart in `color`, with `driver` (a kid from cast) sitting in it. gold: the prize kart's shiny gold.
 * userData: { driver, wheels, paint, sit(dt, t) } — call sit every frame to keep the driver seated.
 */
export function makeKart(color, driver = null, { gold = false } = {}) {
  const g = new THREE.Group();
  const paint = mat(color, gold ? { roughness: 0.15, metalness: 0.85 } : { roughness: 0.22, metalness: 0.25 });
  const dark = mat('#26282e', { roughness: 0.6, metalness: 0.2 });
  const rubber = mat('#18181a', { roughness: 0.92 });
  const chrome = mat('#d8dce2', { roughness: 0.18, metalness: 0.95 });
  // the body: a low tub, a nose, side pods
  g.add(mesh(roundedBox(1.0, 0.26, 1.7, 0.1), paint, { pos: [0, 0.34, -0.05] }));
  g.add(mesh(roundedBox(0.7, 0.2, 0.55, 0.09), paint, { pos: [0, 0.34, 0.95] }));
  g.add(mesh(roundedBox(0.95, 0.1, 0.22, 0.04), dark, { pos: [0, 0.2, 1.22] }));                 // front bumper
  for (const s of [-1, 1]) g.add(mesh(roundedBox(0.22, 0.22, 0.9, 0.08), paint, { pos: [s * 0.6, 0.3, -0.05] }));
  g.add(mesh(roundedBox(0.3, 0.02, 0.2, 0.01), mat('#f4f1ea', { roughness: 0.5 }), { pos: [0, 0.46, 1.08] }));  // number patch
  // seat and steering wheel
  g.add(mesh(roundedBox(0.55, 0.12, 0.5, 0.05), dark, { pos: [0, 0.5, -0.35] }));
  g.add(mesh(roundedBox(0.55, 0.36, 0.12, 0.05), dark, { pos: [0, 0.62, -0.62] }));
  const col = mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.45, 8), chrome, { pos: [0, 0.6, 0.42] });
  col.rotation.x = -0.9; g.add(col);
  const wheel = mesh(wheelGeo, dark, { pos: [0, 0.76, 0.27] });
  wheel.rotation.x = -0.6; g.add(wheel);
  // tyres on shiny rims (the back ones a little wider)
  const wheels = [];
  for (const [x, z, w] of [[-0.62, 0.75, 1], [0.62, 0.75, 1], [-0.66, -0.72, 1.2], [0.66, -0.72, 1.2]]) {
    const t = mesh(tyreGeo, rubber, { pos: [x, 0.25, z] }); t.scale.set(w, 1, 1);
    const r = mesh(rimGeo, chrome, { pos: [x, 0.25, z], shadow: false }); r.scale.set(w * 1.02, 1, 1);
    g.add(t, r); wheels.push(t, r);
  }
  // exhausts and a little spoiler at the back
  for (const s of [-1, 1]) g.add(mesh(pipeGeo, chrome, { pos: [s * 0.22, 0.3, -1.0] }));
  for (const s of [-1, 1]) g.add(mesh(roundedBox(0.05, 0.3, 0.06, 0.02), dark, { pos: [s * 0.38, 0.62, -0.95] }));
  g.add(mesh(roundedBox(1.05, 0.05, 0.28, 0.02), paint, { pos: [0, 0.78, -1.0] }));
  // the driver, sitting in the seat
  if (driver) {
    const full = !driver.userData.simple;
    driver.scale.multiplyScalar(full ? 0.85 : 0.72);
    driver.position.set(0, full ? 0.0 : 0.02, -0.3);
    g.add(driver);
  }
  g.userData = {
    driver, wheels, paint,
    /** Keep the driver seated, hands on the wheel. */
    sit(dt, t) {
      if (!driver) return;
      const u = driver.userData;
      if (u.simple) {
        // a light figure: hide the legs in the tub, arms forward to the wheel
        u.legs.forEach((l) => { l.rotation.x = -1.5; });
        u.arms.forEach((a) => { a.rotation.x = -1.2; a.rotation.z = 0; });
      } else {
        animateKid(driver, dt, false, null, t, { sit: true, speed: 0 });
        u.arms?.forEach((a) => { a.rotation.x = -0.8; });
        u.elbows?.forEach((e) => { e.rotation.x = -0.7; });
      }
    },
    /** Spin the wheels for a speed in m/s. */
    roll(dt, speed) { for (const w of wheels) w.rotation.x += (speed * dt) / 0.25; },
  };
  return g;
}
