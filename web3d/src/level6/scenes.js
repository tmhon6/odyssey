// Level 6's memories: eight little scenes round the kindergarten yard, each played over and over by
// the pale "shades" of Jinu and Leo (how they looked on a day they will always remember). The play
// things are real; the two friends and the toys they hold are see-through and glow softly until Jinu
// takes their photo, then they fill in with colour and stay. Each scene has a big moment (the top of
// the swing, the splash in the puddle) that makes the best photo.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { cast, box, ball, cyl, THREE, mat } from '../kit/kit.js';
import { broadleaf } from '../foliage.js';
import { PERIOD } from './photo.js';

const JINU = { shirt: '#3f8a55', pants: '#4f4a62', hair: '#2a1d16', shoes: '#f2b632' };
const LEO = { shirt: '#e0a35f', pants: '#3a4f7a', hair: '#5a3a1a', shoes: '#e0e0e0' };
const kidOf = (who) => cast.kid(who.shirt, { ...who, style: 'jinu', scale: 1.12 });
const TAU = Math.PI * 2;
const ease = (x) => x * x * (3 - 2 * x);
const seg = (p, a, b) => Math.min(1, Math.max(0, (p - a) / (b - a)));

/** The soft see-through look of a memory not yet photographed (one per scene, so it can pulse). */
function ghostMaterial() {
  const m = new THREE.MeshStandardMaterial({ color: '#cfe2ff', emissive: '#7fb2ff', emissiveIntensity: 0.8, roughness: 0.6, transparent: true, opacity: 0.5, depthWrite: false });
  return m;
}

// simple poses for the light figures
function stand(k, arms = 0) { const u = k.userData; u.legs.forEach((l) => { l.rotation.x = 0; }); u.arms.forEach((a, i) => { a.rotation.x = 0; a.rotation.z = (i ? -1 : 1) * (0.08 + arms * 2.7); }); u.body.position.y = 0; }
function sit(k) { const u = k.userData; u.legs.forEach((l) => { l.rotation.x = -1.45; }); }
function reach(k, amount, both = false) { const u = k.userData; u.arms[1].rotation.x = -1.3 * amount; u.arms[1].rotation.z = -0.08; if (both) { u.arms[0].rotation.x = -1.3 * amount; u.arms[0].rotation.z = 0.08; } }
function walk(k, phase, amt = 0.6) { const u = k.userData; const s = Math.sin(phase) * amt; u.legs[0].rotation.x = s; u.legs[1].rotation.x = -s; u.arms[0].rotation.x = -s; u.arms[1].rotation.x = s; }

const wood = (c = '#9a6a42') => mat(c, { rough: 0.8 });
const metal = (c) => mat(c, { rough: 0.4, metal: 0.6 });

// -- the eight scenes ----------------------------------------------------------------------------------
// Each builder fills `g` (the real things) and returns { shades: [objects to show as ghosts], height,
// play(p, t) → true during the big moment }. p goes 0 → 1 over one PERIOD.
const BUILD = {
  slide(g) {
    // a tall slide: ladder at the back, a platform, a long red chute down to the right
    const red = mat('#d2473a', { rough: 0.35 });
    for (const x of [-1.95, -1.25]) for (const z of [-0.35, 0.35]) g.add(cyl(0.05, 0.05, 1.9, metal('#4b6fa8'), [x, 0.95, z]));
    g.add(box(0.8, 0.08, 0.8, wood(), [-1.6, 1.55, 0]));
    for (let i = 0; i < 5; i++) g.add(cyl(0.025, 0.025, 0.7, metal('#c9ccd2'), [-2.05, 0.3 + i * 0.3, 0]).rotateX(Math.PI / 2));
    const chute = new THREE.Group();
    chute.position.set(-1.2, 1.55, 0); chute.rotation.z = -0.5;
    chute.add(box(2.8, 0.06, 0.62, red, [1.4, 0, 0]), box(2.8, 0.2, 0.05, red, [1.4, 0.1, 0.3]), box(2.8, 0.2, 0.05, red, [1.4, 0.1, -0.3]));
    g.add(chute);
    const a = kidOf(JINU), b = kidOf(LEO);
    b.position.set(1.9, 0, 0.9); b.rotation.y = -0.6;
    g.add(a, b);
    const top = new THREE.Vector3(-1.2, 1.12, 0), end = new THREE.Vector3(1.2, -0.22, 0);
    return {
      shades: [a, b], height: 2.2,
      play(p, t) {
        stand(a); stand(b, 0.2);
        if (p < 0.3) { // climbing the ladder
          const c = seg(p, 0, 0.3);
          a.position.set(-2.25, c * 1.55, 0); a.rotation.y = -Math.PI / 2; walk(a, c * 14, 0.5);
        } else if (p < 0.4) { a.position.set(-1.45, 1.12, 0); a.rotation.y = Math.PI / 2; sit(a); }
        else if (p < 0.65) { // whee!
          const c = ease(seg(p, 0.4, 0.65));
          a.position.lerpVectors(top, end, c); a.rotation.y = Math.PI / 2; sit(a); stand(a, 1); sit(a);
        } else { a.position.set(1.5, 0, 0.1); a.rotation.y = 0.3; stand(a, p < 0.85 ? 1 : 0); stand(b, p < 0.85 ? 1 : 0.1); }
        b.position.y = p > 0.62 && p < 0.85 ? Math.abs(Math.sin(t * 9)) * 0.15 : 0;
        return p > 0.45 && p < 0.72;
      },
    };
  },

  swings(g) {
    const frame = metal('#3f7a5a');
    for (const x of [-1.7, 1.7]) for (const z of [-0.7, 0.7]) { const leg = cyl(0.05, 0.05, 2.75, frame, [x, 1.3, z * 0.55]); leg.rotation.x = z > 0 ? -0.28 : 0.28; g.add(leg); }
    g.add(cyl(0.06, 0.06, 3.6, frame, [0, 2.6, 0]).rotateZ(Math.PI / 2));
    const kids = [kidOf(JINU), kidOf(LEO)];
    const pivots = [-0.75, 0.75].map((x, i) => {
      const pv = new THREE.Group(); pv.position.set(x, 2.6, 0);
      for (const s of [-0.2, 0.2]) pv.add(cyl(0.012, 0.012, 2.05, metal('#b8bcc4'), [s, -1.02, 0]));
      pv.add(box(0.5, 0.05, 0.24, mat('#2b2f36', { rough: 0.6 }), [0, -2.05, 0]));
      const k = kids[i]; k.position.set(0, -2.6, -0.05); sit(k); pv.add(k);
      g.add(pv);
      return pv;
    });
    return {
      shades: kids, height: 2.4,
      play(p) {
        const sw = Math.sin(p * TAU * 2);
        pivots[0].rotation.x = sw * 0.75; pivots[1].rotation.x = Math.sin(p * TAU * 2 + 0.5) * 0.75;
        kids.forEach((k) => { sit(k); k.userData.arms.forEach((a) => { a.rotation.x = -2.6; }); });
        return sw > 0.8;
      },
    };
  },

  sand(g) {
    const rim = wood('#a8794d');
    for (const [w, d, x, z] of [[3, 0.14, 0, -1.43], [3, 0.14, 0, 1.43], [0.14, 3, -1.43, 0], [0.14, 3, 1.43, 0]]) g.add(box(w, 0.3, d, rim, [x, 0.15, z]));
    g.add(box(2.75, 0.2, 2.75, mat('#d9c59a', { rough: 1 }), [0, 0.1, 0]));
    g.add(box(0.3, 0.2, 0.2, mat('#e34b4b', { rough: 0.4 }), [1.0, 0.3, 1.0]));   // a real red bucket left behind
    const a = kidOf(JINU), b = kidOf(LEO);
    a.position.set(-0.75, -0.25, 0.35); a.rotation.y = 0.9;
    b.position.set(0.75, -0.25, 0.35); b.rotation.y = -0.9;
    const castle = new THREE.Group(); castle.position.set(0, 0.2, -0.15);
    const keep = cyl(0.32, 0.4, 0.6, mat('#d2b27a'), [0, 0.3, 0]);
    const towers = [-0.45, 0.45].map((x) => cyl(0.13, 0.16, 0.45, mat('#d2b27a'), [x, 0.22, 0.1]));
    const flag = new THREE.Group(); flag.add(cyl(0.012, 0.012, 0.5, mat('#ddd'), [0, 0.25, 0]), box(0.25, 0.15, 0.01, mat('#e34b4b'), [0.13, 0.42, 0]));
    flag.position.y = 0.6;
    castle.add(keep, ...towers, flag);
    g.add(a, b, castle);
    return {
      shades: [a, b, castle], height: 1.3,
      play(p, t) {
        stand(a); stand(b); sit(a); sit(b);
        a.userData.legs.forEach((l) => { l.rotation.x = -0.2; }); b.userData.legs.forEach((l) => { l.rotation.x = -0.2; });
        const grow = ease(seg(p, 0.05, 0.55));
        const gone = seg(p, 0.9, 1);
        castle.scale.set(1, Math.max(0.02, grow * (1 - gone)), 1);
        flag.scale.setScalar(p > 0.58 && p < 0.9 ? Math.min(1, (p - 0.58) * 12) : 0.001);
        const dig = Math.sin(t * 8) * 0.4;
        if (p < 0.58) { reach(a, 0.8 + dig * 0.3); reach(b, 0.8 - dig * 0.3); } else { stand(a, 1); stand(b, 1); sit(a); sit(b); }
        return p > 0.6 && p < 0.88;
      },
    };
  },

  ball(g) {
    const a = kidOf(JINU), b = kidOf(LEO);
    a.position.set(-1.7, 0, 0); b.position.set(1.7, 0, 0);
    const bl = ball(0.16, mat('#f4f4f4', { rough: 0.5 }), [0, 0.16, 0]);
    g.add(a, b, bl);
    // a little goal net behind Leo (real)
    const net = mat('#e8e8e8', { rough: 0.6 });
    for (const z of [-0.8, 0.8]) g.add(cyl(0.03, 0.03, 1.0, net, [2.6, 0.5, z]));
    g.add(cyl(0.03, 0.03, 1.6, net, [2.6, 1.0, 0]).rotateX(Math.PI / 2));
    return {
      shades: [a, b, bl], height: 1.4,
      play(p) {
        const half = p < 0.5, q = (p % 0.5) / 0.5;
        const from = half ? -1.4 : 1.4, to = -from;
        stand(a); stand(b);
        a.rotation.y = Math.PI / 2; b.rotation.y = -Math.PI / 2;
        const kicker = half ? a : b, catcher = half ? b : a;
        if (q < 0.15) kicker.userData.legs[1].rotation.x = -1.1 * Math.sin(q / 0.15 * Math.PI);
        const f = seg(q, 0.12, 0.85);
        bl.position.set(from + (to - from) * f, 0.16 + Math.sin(f * Math.PI) * 2.4, 0);
        if (q > 0.7) reach(catcher, 1, true);
        if (q > 0.9) stand(kicker, 0.5);
        return f > 0.3 && f < 0.7;
      },
    };
  },

  puddle(g) {
    const water = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({ color: '#5d6a72', roughness: 0.04, metalness: 0.3 }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.025; water.scale.set(1.3, 0.85, 1);
    water.receiveShadow = true;
    g.add(water);
    g.add(box(0.2, 0.18, 0.2, mat('#f2b632', { rough: 0.5 }), [2.1, 0.09, -0.6]));   // a real yellow rain boot
    const a = kidOf(JINU), b = kidOf(LEO);
    a.position.x = -0.55; b.position.x = 0.55;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.04, 6, 32), mat('#ffffff'));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.05;
    const drops = Array.from({ length: 8 }, (_, i) => ball(0.05, mat('#ffffff'), [0, 0, 0], { shadow: false }));
    g.add(a, b, ring, ...drops);
    return {
      shades: [a, b, ring, ...drops], height: 1.6,
      play(p) {
        const q = (p * 2) % 1;            // two jumps each time round
        stand(a, 0.6); stand(b, 0.6);
        const h = Math.sin(seg(q, 0.1, 0.75) * Math.PI) * 0.7;
        a.position.y = b.position.y = h;
        if (h > 0.05) a.userData.legs.forEach((l) => { l.rotation.x = -0.6; });
        const sp = seg(q, 0.75, 1);
        ring.scale.setScalar(0.3 + sp * 1.6); ring.visible = q > 0.75;
        drops.forEach((d, i) => {
          const ang = (i / drops.length) * TAU;
          d.visible = q > 0.75;
          d.position.set(Math.cos(ang) * (0.4 + sp * 1.2), Math.sin(sp * Math.PI) * 0.9, Math.sin(ang) * (0.3 + sp * 0.8));
        });
        return q > 0.74 && q < 0.98;
      },
    };
  },

  cookie(g) {
    const plank = wood('#7a5234');
    for (const z of [-0.12, 0.12]) g.add(box(2.4, 0.06, 0.2, plank, [0, 0.45, z]));
    g.add(box(2.4, 0.2, 0.05, plank, [0, 0.75, -0.3]));
    for (const x of [-1, 1]) g.add(box(0.08, 0.45, 0.5, metal('#3d3f46'), [x, 0.22, -0.05]), box(0.08, 0.45, 0.06, metal('#3d3f46'), [x, 0.6, -0.3]));
    const a = kidOf(JINU), b = kidOf(LEO);
    a.position.set(-0.45, -0.05, 0.0); b.position.set(0.45, -0.05, 0.0);
    const ck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 20), mat('#c58b4a'));
    ck.rotation.x = Math.PI / 2;
    const ck2 = ck.clone();
    g.add(a, b, ck, ck2);
    return {
      shades: [a, b, ck, ck2], height: 1.3,
      play(p, t) {
        stand(a); stand(b); sit(a); sit(b);
        const give = Math.sin(seg(p, 0.15, 0.75) * Math.PI);
        reach(a, give); a.rotation.y = 0.35 * give;
        reach(b, give * 0.9); b.userData.arms[1].rotation.x = 0; b.userData.arms[0].rotation.x = -1.2 * give; b.rotation.y = -0.35 * give;
        ck.position.set(-0.1 + give * 0.05, 0.82, 0.38 * give + 0.1);
        ck.visible = p < 0.8;
        ck2.position.set(0.95, 0.82, 0.2); ck2.visible = p < 0.8;
        if (p >= 0.8) { const m = Math.abs(Math.sin(t * 10)) * 0.04; a.userData.head.position.y = 1.36 + m; b.userData.head.position.y = 1.36 + m; reach(a, 0.9); reach(b, 0.9); }
        else { a.userData.head.position.y = b.userData.head.position.y = 1.36; }
        return give > 0.8;
      },
    };
  },

  roar(g, ctx) {
    // a big old tree with a thick trunk to hide behind
    const tree = broadleaf(1.7, 23, ctx.OAK);
    tree.group.position.set(0, 0, -0.6);
    ctx.leaves.push(...tree.leaves);
    g.add(tree.group);
    g.add(cyl(0.48, 0.6, 1.6, mat('#5b4634', { rough: 0.95 }), [0, 0.8, -0.6]));
    const a = kidOf(JINU), b = kidOf(LEO);
    g.add(a, b);
    return {
      shades: [a, b], height: 1.5,
      play(p, t) {
        const out = Math.sin(seg(p, 0.25, 0.9) * Math.PI);
        a.position.set(-0.2 - out * 1.1, 0, -1.4 + out * 1.3);
        b.position.set(0.2 + out * 1.1, 0, -1.4 + out * 1.3);
        a.rotation.y = b.rotation.y = 0;
        stand(a, out > 0.7 ? 1 : 0); stand(b, out > 0.7 ? 1 : 0);
        if (out > 0.7) { const r = Math.sin(t * 14) * 0.15; a.userData.arms.forEach((x) => { x.rotation.x = -1.4 + r; }); b.userData.arms.forEach((x) => { x.rotation.x = -1.4 - r; }); }
        return out > 0.85;
      },
    };
  },

  seesaw(g) {
    g.add(box(0.3, 0.5, 0.4, metal('#d2473a'), [0, 0.25, 0]));
    const plank = new THREE.Group(); plank.position.y = 0.55;
    plank.add(box(3.6, 0.08, 0.32, mat('#f2b632', { rough: 0.5 }), [0, 0, 0]));
    for (const x of [-1.5, 1.5]) plank.add(cyl(0.02, 0.02, 0.4, metal('#666'), [x, 0.28, 0]).rotateX(Math.PI / 2));
    const a = kidOf(JINU), b = kidOf(LEO);
    a.position.set(-1.6, -0.43, 0); a.rotation.y = Math.PI / 2;
    b.position.set(1.6, -0.43, 0); b.rotation.y = -Math.PI / 2;
    plank.add(a, b);
    g.add(plank);
    return {
      shades: [a, b], height: 1.8,
      play(p) {
        const s = Math.sin(p * TAU * 2);
        plank.rotation.z = s * 0.32;
        sit(a); sit(b);
        stand(a, s < -0.7 ? 1 : 0); stand(b, s > 0.7 ? 1 : 0); sit(a); sit(b);
        a.userData.arms.forEach((x) => { if (s > -0.7) x.rotation.x = -1.2; }); b.userData.arms.forEach((x) => { if (s < 0.7) x.rotation.x = -1.2; });
        return Math.abs(s) > 0.85;
      },
    };
  },
};

/** Build one memory's scene at a spot. Returns its group and controls. */
export function buildMemory(m, spot, ctx) {
  const g = new THREE.Group();
  g.position.set(spot.x, 0, spot.z); g.rotation.y = spot.face;
  const made = BUILD[m.id](g, ctx);
  const ghost = ghostMaterial();
  const meshes = [];
  for (const s of made.shades) s.traverse((o) => { if (o.isMesh) { o.userData.real = o.material; o.material = ghost; o.castShadow = false; meshes.push(o); } });
  const offset = Math.random() * PERIOD;
  const mem = {
    m, group: g, height: made.height, captured: false, stars: 0, moment: false, glow: 0,
    centre: new THREE.Vector3(),
    update(t) {
      const p = ((t + offset) % PERIOD) / PERIOD;
      mem.moment = !!made.play(p, t);
      // the shades float a little and glow brighter during the big moment, until they're photographed
      if (!mem.captured) {
        mem.glow += ((mem.moment ? 2.4 : 0.8) - mem.glow) * 0.15;
        ghost.emissiveIntensity = mem.glow + Math.sin(t * 2.4) * 0.08;
        ghost.opacity = 0.48 + Math.sin(t * 1.7 + m.at * 9) * 0.07;
      }
      if (mem.pop > 0) { mem.pop = Math.max(0, mem.pop - 0.03); g.scale.setScalar(1 + Math.sin(mem.pop * Math.PI) * 0.06); }
      g.localToWorld(mem.centre.set(0, made.height / 2, 0));
      return mem.moment;
    },
    /** The memory comes back in colour. */
    capture() {
      if (mem.captured) return;
      mem.captured = true; mem.pop = 1;
      for (const o of meshes) { o.material = o.userData.real; o.castShadow = true; }
    },
    reset() {
      mem.captured = false; mem.stars = 0; mem.pop = 0; g.scale.setScalar(1);
      for (const o of meshes) { o.material = ghost; o.castShadow = false; }
    },
  };
  return mem;
}

/** A friendly ghost bear: Fuzzy (big) or one of his twin little brothers. `mood`: 'happy' | 'sad'. */
export function ghostBear(scale = 1, mood = 'happy') {
  const g = new THREE.Group();
  const gm = new THREE.MeshStandardMaterial({ color: '#f4efe6', emissive: '#fff6e8', emissiveIntensity: 0.35, roughness: 0.7, transparent: true, opacity: 0.6, depthWrite: false });
  const eye = mat('#2b2622', { rough: 0.3 });
  const add = (r, pos, sc) => { const b = ball(r, gm, pos, { shadow: false }); if (sc) b.scale.set(...sc); g.add(b); return b; };
  add(0.5, [0, 0, 0], [1, 1.1, 0.95]);           // the body, fading into a wispy tail
  add(0.32, [0, -0.5, 0], [0.9, 1, 0.9]);
  add(0.18, [0, -0.78, 0.05]);
  add(0.4, [0, 0.72, 0]);                         // head
  add(0.14, [0.3, 1.02, 0]); add(0.14, [-0.3, 1.02, 0]);   // ears
  add(0.16, [0, 0.64, 0.33], [1.1, 0.8, 0.8]);    // snout
  add(0.14, [0.45, 0.05, 0.12], [0.8, 1.3, 0.8]); add(0.14, [-0.45, 0.05, 0.12], [0.8, 1.3, 0.8]);   // paws
  for (const s of [-1, 1]) g.add(ball(0.05, eye, [s * 0.15, 0.82, 0.34], { shadow: false }));
  g.add(ball(0.05, eye, [0, 0.7, 0.45], { shadow: false }));   // nose
  // the mouth: a little curve, smiling or sad (turn it over to change)
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.014, 6, 16, Math.PI), eye);
  mouth.position.set(0, 0.58, 0.44);
  const setMood = (md) => { mouth.rotation.z = md === 'sad' ? 0 : Math.PI; mouth.position.y = md === 'sad' ? 0.52 : 0.6; };
  setMood(mood);
  g.add(mouth);
  g.scale.setScalar(scale);
  g.userData = { setMood, material: gm };
  return g;
}
