// Mom's big (cartoon) telling-off, shared by Level 1 and Level 18. She bursts in with a knock,
// shakes her head, wags a finger, holds up a fluffy pillow, then a soft BONK and the points fly
// out of Minu as stars. That is all: it's silly, never scary.
// Level 18: Minu says no to Appa. Level 1: Minu does something Mom or Jinu really doesn't like.
// Our own design in the game's style: a grown-up in a raspberry cardigan, hair up in a bun.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { makeKid } from './characters.js';
import { losePoints } from './points.js';

export const SCOLD_TIME = 7.5;     // seconds from the knock until she's gone again
export const BONK_AT = 4.1;        // when the pillow lands
export const SCOLD_PENALTY = 1000;
export const BONK_LINE = 'Mom: *BONK* with the fluffy pillow! There go your points!';

/** Mom herself (the same look in every level). */
export function makeMom() {
  const mom = makeKid({ shirt: '#b0476b', pants: '#3c3550', hair: '#2a1a14', skin: '#e9bd98', shoes: '#5a2a3a', eyes: '#3b2a1c', scale: 1.3 });
  mom.userData.head.children[0].scale.setScalar(0.86);
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.075, 16, 12), new THREE.MeshStandardMaterial({ color: '#2a1a14', roughness: 0.7 }));
  bun.position.set(0, 0.17, -0.07);
  mom.userData.head.add(bun);
  return mom;
}

/** The fluffy pillow. */
export function makePillow() {
  const pillow = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.32), new THREE.MeshStandardMaterial({ color: '#f4f1ff', roughness: 0.9 }));
  pillow.visible = false;
  return pillow;
}

/** Stars flying out of a spot on the screen, the first one saying how many points went. */
export function flyPoints(lost, at) {
  if (!at || typeof document === 'undefined') return;
  for (let i = 0; i < 7; i++) {
    const st = document.createElement('div');
    st.textContent = i === 0 ? `−${lost} ⭐` : '⭐';
    st.style.cssText = `position:fixed;left:${at.x}px;top:${at.y}px;font:800 ${i ? 26 : 30}px system-ui,sans-serif;color:#ffd23f;text-shadow:0 2px 8px rgba(0,0,0,.6);pointer-events:none;z-index:6;transition:transform 1.4s ease-out,opacity 1.4s ease-in`;
    document.body.append(st);
    const ang = -Math.PI / 2 + (i - 3) * 0.45;
    requestAnimationFrame(() => { st.style.transform = `translate(${Math.cos(ang) * 160}px, ${Math.sin(ang) * 160 - 40}px) rotate(${(i - 3) * 30}deg)`; st.style.opacity = '0'; });
    setTimeout(() => st.remove(), 1500);
  }
}

/**
 * The telling-off itself. mom and pillow live in the same parent as the point update() is given.
 * start(lines, why) begins it: four lines, shown one after another (the third is the bonk).
 * update(dt, o) moves Mom and the pillow and returns her line for now ('' when she's gone):
 *   head   - Minu's head, in the parent's space
 *   floor  - the height of the floor she stands on
 *   side   - {x, z}: from Minu to where she stands (one unit long); dist - how far
 *   from   - {x, z}: the way she comes in from and goes out to; slide - how far
 *   screen - () => {x, y} where Minu's head is on the screen, for the flying stars
 */
export function createScold({ mom, pillow, audio }) {
  let t = -1, lines = [], why = '';
  const up = new THREE.Vector3(), down = new THREE.Vector3();
  const s = {
    get on() { return t >= 0; },
    get t() { return t; },
    set t(v) { t = v; },
    start(say, reason = 'Mom heard that!') {
      t = 0; lines = say; why = reason;
      mom.visible = true;
      audio?.play('knock');
    },
    stop() { t = -1; pillow.visible = false; },
    update(dt, { head, floor = 0, side = { x: 0.928, z: 0.371 }, dist = 1.67, from = { x: 1, z: 0 }, slide = 1.5, screen } = {}) {
      if (t < 0) return '';
      const prev = t;
      t += dt;
      // she stands at Minu's side, leaning in, pillow raised over her head
      const enter = Math.min(1, t / 0.5), leave = Math.max(0, (t - (SCOLD_TIME - 0.6)) / 0.6);
      const away = ((1 - enter) + leave) * slide;
      mom.position.set(head.x + side.x * dist + from.x * away, floor, head.z + side.z * dist + from.z * away);
      mom.rotation.set(0, Math.atan2(head.x - mom.position.x, head.z - mom.position.z), 0);
      const shake = t < SCOLD_TIME - 0.6 ? Math.sin(t * 30) * 0.04 : 0;
      mom.userData.head.rotation.set(0.15, shake * 3, 0);
      const [armL, armR] = mom.userData.arms;
      const swing = t < BONK_AT - 0.5 ? 0 : t < BONK_AT ? (t - (BONK_AT - 0.5)) / 0.5 : t < BONK_AT + 0.4 ? 1 - (t - BONK_AT) / 0.4 : 0;
      // finger-wag with one hand, pillow up in the other
      if (armL) { armL.rotation.x = -2.4 + swing * 1.9; armL.rotation.z = 0.2; }
      if (armR) { armR.rotation.x = -1.7 + Math.sin(t * 14) * 0.35; armR.rotation.z = -0.3; }
      pillow.visible = t < SCOLD_TIME;
      // the pillow: held high, then a soft bonk down onto Minu
      up.set(mom.position.x - 0.1, floor + 2.3, mom.position.z - 0.15);
      down.set(head.x + 0.25, head.y + 0.25, head.z + 0.1);
      pillow.position.lerpVectors(up, down, swing);
      pillow.rotation.set(0.2, 0.4, 0.3 + swing * 0.9);
      if (prev < BONK_AT && t >= BONK_AT) { audio?.play('boing'); audio?.play('hit'); flyPoints(losePoints(SCOLD_PENALTY, why), screen?.()); }
      if (prev < 0.6 && t >= 0.6) audio?.play('wrong');
      if (t >= SCOLD_TIME) { t = -1; mom.visible = false; pillow.visible = false; return ''; }
      return lines[Math.min(lines.length - 1, Math.floor(Math.max(0, t - 0.4) / 1.8))];
    },
  };
  return s;
}
