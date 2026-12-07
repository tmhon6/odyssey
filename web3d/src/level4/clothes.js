// Level 4's clothes: what Jinu finds round his bedroom (laid out flat, like on the floor or the
// bed), and what he looks like once he's put them on. He starts in striped pyjamas and bare feet,
// picks a tee and a pair of trousers or shorts from two of each, then socks and sneakers, and keeps
// the outfit on in the race. All painted in code, no image files.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';

function canvasTex(w, h, draw, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
  return t;
}
function rnd(seed) { let s = seed >>> 0; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
// a faint knit or twill over a flat colour, so cloth never looks like plastic
function weave(g, w, h, kind = 'knit', alpha = 0.06) {
  const r = rnd(3);
  g.globalAlpha = alpha;
  if (kind === 'denim') {
    g.strokeStyle = '#ffffff'; g.lineWidth = 1;
    for (let i = -h; i < w; i += 3) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); }
  } else {
    for (let y = 0; y < h; y += 2) { g.fillStyle = r() < 0.5 ? '#ffffff' : '#000000'; g.fillRect(0, y, w, 1); }
  }
  g.globalAlpha = 1;
}

// -- what the clothes look like on Jinu ---------------------------------------------------------
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
function cloth(map, color = '#ffffff', rough = 0.88) {
  return new THREE.MeshPhysicalNodeMaterial({ map, color, roughness: rough, metalness: 0, sheen: 0.7, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6 });
}
const flat = (base, kind = 'knit') => canvasTex(64, 64, (g, w, h) => { g.fillStyle = base; g.fillRect(0, 0, w, h); weave(g, w, h, kind); }, [4, 4]);
const stripes = (a, b, n = 8, repeat = [1, 6]) => canvasTex(64, 64, (g, w, h) => {
  for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, (i * h) / n, w, h / n + 1); }
  weave(g, w, h);
}, repeat);
export const WEAR = {
  pyjamas: () => once('pj', () => cloth(canvasTex(64, 64, (g, w, h) => {
    g.fillStyle = '#a9c8ec'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f7fb'; for (let x = 0; x < w; x += 16) g.fillRect(x, 0, 5, h);
    g.fillStyle = '#ffd23f'; for (let y = 8; y < h; y += 32) for (let x = 8; x < w; x += 32) { g.beginPath(); g.arc(x + 2, y, 2.5, 0, 7); g.fill(); }
    weave(g, w, h);
  }, [6, 3]))),
  tee: (color) => once('tee' + color, () => cloth(flat(color))),
  jeans: () => once('jeans', () => cloth(flat('#3f5f8f', 'denim'), '#ffffff', 0.92)),
  shorts: (color) => once('sh' + color, () => cloth(flat(color, 'denim'))),
  socks: () => once('socks', () => cloth(stripes('#ffffff', '#ff7a9a', 6, [1, 3]))),
  sneaker: (color) => once('snk' + color, () => new THREE.MeshStandardMaterial({ color, roughness: 0.45 })),
};

/**
 * Put clothes on a kid (the detailed model or the light figure). Any part left out stays as it is.
 * look: { top: material, bottom: material, shorts: bool, feet: 'bare' | 'socks' | 'sneakers', shoe: material }
 */
export function dress(kid, look) {
  const u = kid.userData;
  const set = (m, mat) => { if (m && mat) m.material = mat; };
  if (u.simple) {
    const torso = u.body.children.find((c) => c.isMesh);
    const skin = u.arms[0].children[1]?.material;
    if (look.top) { set(torso, look.top); u.arms.forEach((a) => set(a.children[0], look.top)); }
    if (look.bottom) u.legs.forEach((l) => set(l.children[0], look.shorts ? skin : look.bottom));
    if (look.feet) u.legs.forEach((l) => set(l.children[1], look.feet === 'bare' ? skin : look.feet === 'socks' ? WEAR.socks() : look.shoe));
    return;
  }
  u.skin ??= u.arms[0].children[1].material;
  if (look.top) {
    set(u.torso, look.top);
    set(u.spine.children[1], look.top);                         // the collar
    u.spine.children.forEach((c) => { if (c.isMesh && c.geometry.type === 'ExtrudeGeometry') c.visible = false; });   // his old star patch
    u.arms.forEach((a) => set(a.children[0], look.top));
  }
  if (look.bottom) {
    const pelvis = u.body.children.find((c) => c.isMesh);
    set(pelvis, look.bottom);
    u.legs.forEach((l) => set(l.children[0], look.bottom));
    u.knees.forEach((k) => set(k.children[0], look.shorts ? u.skin : look.bottom));
  }
  if (look.feet) {
    u.feet.forEach((f) => {
      const [shoe, ...rest] = f.children.filter((c) => c.isMesh);
      set(shoe, look.feet === 'bare' ? u.skin : look.feet === 'socks' ? WEAR.socks() : look.shoe);
      rest.forEach((m) => { m.visible = look.feet === 'sneakers'; });
    });
  }
}

// -- the clothes laid out in the bedroom ------------------------------------------------------------
// A flat piece of clothing: a silhouette with a little thickness, its top painted with `paint`
// (drawn over the silhouette's box), lying flat with its top edge toward -z.
function flatPiece(points, paint, edge, { depth = 0.035, holes = [] } = {}) {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) shape.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2, curveSegments: 6 });
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]);
  const minX = Math.min(...xs), minY = Math.min(...ys), w = Math.max(...xs) - minX, h = Math.max(...ys) - minY;
  const map = canvasTex(256, Math.round(256 * (h / w)) || 256, (g, cw, ch) => paint(g, cw, ch, (x, y) => [((x - minX) / w) * cw, (1 - (y - minY) / h) * ch]));
  map.repeat.set(1 / w, 1 / h);
  map.offset.set(-minX / w, -minY / h);
  const top = new THREE.MeshPhysicalNodeMaterial({ map, roughness: 0.9, sheen: 0.6, sheenColor: new THREE.Color('#ffffff'), sheenRoughness: 0.6 });
  const side = new THREE.MeshStandardMaterial({ color: edge, roughness: 0.9 });
  const m = new THREE.Mesh(geo, [top, side]);
  m.rotation.x = -Math.PI / 2;
  m.castShadow = true; m.receiveShadow = true;
  const g = new THREE.Group();
  g.add(m);
  return g;
}
// draws a closed path through points given in shape units
const trace = (g, P, pts) => { g.beginPath(); pts.forEach(([x, y], i) => { const [a, b] = P(x, y); i ? g.lineTo(a, b) : g.moveTo(a, b); }); g.closePath(); };

const TEE = [[-0.2, -0.32], [0.2, -0.32], [0.2, 0.08], [0.33, 0.0], [0.4, 0.13], [0.24, 0.3], [0.08, 0.32], [0.04, 0.27], [0, 0.26], [-0.04, 0.27], [-0.08, 0.32], [-0.24, 0.3], [-0.4, 0.13], [-0.33, 0.0], [-0.2, 0.08]];
/** A kid's tee, with a print: 'dino' or 'rocket'. */
export function teeShirt(color, print, ink = '#ffffff') {
  return flatPiece(TEE, (g, w, h, P) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    weave(g, w, h, 'knit', 0.08);
    // ribbed collar and sleeve hems, a soft fold shadow down the middle
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 5;
    g.beginPath(); const [cx, cy] = P(0, 0.33); g.arc(cx, cy - 4, w * 0.075, 0.2, Math.PI - 0.2); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.lineWidth = 3;
    for (const s of [-1, 1]) { g.beginPath(); const [a, b] = P(s * 0.33, 0.0), [c, d] = P(s * 0.4, 0.13); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
    const grd = g.createLinearGradient(0, 0, w, 0);
    grd.addColorStop(0.35, 'rgba(0,0,0,0)'); grd.addColorStop(0.5, 'rgba(0,0,0,0.07)'); grd.addColorStop(0.65, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // the print
    const [px, py] = P(0, -0.02), s = w * 0.0042;
    g.save(); g.translate(px, py); g.scale(s, s); g.fillStyle = ink; g.strokeStyle = ink;
    if (print === 'dino') {
      g.beginPath();
      g.moveTo(-30, 20); g.quadraticCurveTo(-28, -4, -6, -6); g.lineTo(8, -22); g.quadraticCurveTo(24, -30, 30, -18);
      g.quadraticCurveTo(32, -10, 22, -10); g.lineTo(14, -4); g.quadraticCurveTo(22, 10, 14, 20);
      g.lineTo(8, 20); g.lineTo(8, 10); g.lineTo(-10, 10); g.lineTo(-10, 20); g.lineTo(-16, 20); g.lineTo(-16, 10);
      g.quadraticCurveTo(-30, 12, -40, 4); g.quadraticCurveTo(-34, 14, -30, 20); g.fill();
      for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(-18 + i * 8, -6 + i * -1); g.lineTo(-14 + i * 8, -14 - i); g.lineTo(-10 + i * 8, -7 - i); g.fill(); }
      g.fillStyle = color; g.beginPath(); g.arc(22, -18, 2.2, 0, 7); g.fill();
    } else {
      g.beginPath(); g.moveTo(0, -32); g.quadraticCurveTo(14, -16, 10, 14); g.lineTo(-10, 14); g.quadraticCurveTo(-14, -16, 0, -32); g.fill();
      g.beginPath(); g.moveTo(-10, 4); g.lineTo(-20, 18); g.lineTo(-10, 14); g.fill();
      g.beginPath(); g.moveTo(10, 4); g.lineTo(20, 18); g.lineTo(10, 14); g.fill();
      g.fillStyle = color; g.beginPath(); g.arc(0, -10, 5, 0, 7); g.fill();
      g.fillStyle = '#ff9a3a'; g.beginPath(); g.moveTo(-6, 16); g.quadraticCurveTo(0, 34, 6, 16); g.fill();
      g.fillStyle = ink; for (const [x, y] of [[-26, -20], [24, -26], [28, 4], [-30, 6]]) { g.beginPath(); g.arc(x, y, 2, 0, 7); g.fill(); }
    }
    g.restore();
  }, new THREE.Color(color).multiplyScalar(0.8));
}

const JEANS = [[-0.2, 0.3], [0.2, 0.3], [0.23, -0.38], [0.06, -0.38], [0.0, -0.02], [-0.06, -0.38], [-0.23, -0.38]];
/** Jeans: denim with orange stitching, pockets, a button and rolled cuffs. */
export function jeans() {
  return flatPiece(JEANS, (g, w, h, P) => {
    g.fillStyle = '#3f5f8f'; g.fillRect(0, 0, w, h);
    weave(g, w, h, 'denim', 0.12);
    const fade = g.createRadialGradient(...P(-0.1, -0.12), 2, ...P(-0.1, -0.12), w * 0.2);
    fade.addColorStop(0, 'rgba(255,255,255,0.18)'); fade.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade; g.fillRect(0, 0, w, h);
    const fade2 = g.createRadialGradient(...P(0.1, -0.12), 2, ...P(0.1, -0.12), w * 0.2);
    fade2.addColorStop(0, 'rgba(255,255,255,0.18)'); fade2.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = fade2; g.fillRect(0, 0, w, h);
    g.fillStyle = '#34517c'; { const [a, b] = P(-0.2, 0.3); g.fillRect(a, b, w, h * 0.06); }
    g.setLineDash([4, 3]); g.strokeStyle = '#e09a3a'; g.lineWidth = 1.6;
    trace(g, P, [[-0.19, 0.24], [0.19, 0.24]]); g.stroke();
    trace(g, P, [[-0.17, 0.2], [-0.06, 0.2], [-0.07, 0.1], [-0.16, 0.1]]); g.stroke();
    trace(g, P, [[0.17, 0.2], [0.06, 0.2], [0.07, 0.1], [0.16, 0.1]]); g.stroke();
    trace(g, P, [[0, 0.24], [0.0, 0.05], [0.05, 0.02]]); g.stroke();
    g.setLineDash([]);
    g.fillStyle = '#c9a040'; { const [a, b] = P(0, 0.27); g.beginPath(); g.arc(a, b, 4, 0, 7); g.fill(); }
    g.fillStyle = '#6f8fbf'; for (const [x0, x1] of [[-0.23, -0.06], [0.06, 0.23]]) { const [a, b] = P(x0, -0.3), [c] = P(x1, -0.3); g.fillRect(a, b, c - a, h * 0.11); }
  }, '#2f4a72');
}
const SHORTS = [[-0.2, 0.2], [0.2, 0.2], [0.25, -0.16], [0.04, -0.18], [0.0, -0.04], [-0.04, -0.18], [-0.25, -0.16]];
/** Shorts with a drawstring. */
export function shorts(color) {
  return flatPiece(SHORTS, (g, w, h, P) => {
    g.fillStyle = color; g.fillRect(0, 0, w, h);
    weave(g, w, h, 'denim', 0.1);
    g.fillStyle = 'rgba(0,0,0,0.15)'; { const [a, b] = P(-0.2, 0.2); g.fillRect(a, b, w, h * 0.12); }
    g.strokeStyle = '#ffffff'; g.lineWidth = 3;
    g.beginPath(); { const [a, b] = P(-0.02, 0.16); g.moveTo(a, b); const [c, d] = P(-0.05, 0.06); g.lineTo(c, d); } g.stroke();
    g.beginPath(); { const [a, b] = P(0.02, 0.16); g.moveTo(a, b); const [c, d] = P(0.06, 0.07); g.lineTo(c, d); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.85)'; for (const s of [-1, 1]) { const [a, b] = P(s * 0.235, -0.15); g.fillRect(Math.min(a, a - s * 30), b - 4, 30, 5); }
  }, new THREE.Color(color).multiplyScalar(0.75));
}
const SOCK = [[-0.05, 0.16], [0.05, 0.16], [0.05, -0.06], [0.14, -0.1], [0.15, -0.16], [0.1, -0.19], [-0.04, -0.17], [-0.06, -0.1]];
/** A pair of striped socks. */
export function socks() {
  const g = new THREE.Group();
  for (const s of [-1, 1]) {
    const p = flatPiece(SOCK, (c, w, h) => {
      for (let i = 0; i < 8; i++) { c.fillStyle = i % 2 ? '#ff7a9a' : '#ffffff'; c.fillRect(0, (i * h) / 8, w, h / 8 + 1); }
      c.fillStyle = '#ff7a9a'; c.fillRect(0, h * 0.82, w, h * 0.18);
      weave(c, w, h, 'knit', 0.1);
    }, '#e8e0e6', { depth: 0.025 });
    p.position.x = s * 0.09; p.rotation.y = s * 0.25;
    g.add(p);
  }
  return g;
}
/** A pair of sneakers, side by side. */
export function sneakers(color) {
  const g = new THREE.Group();
  const upper = new THREE.MeshStandardMaterial({ color, roughness: 0.45 });
  const white = new THREE.MeshStandardMaterial({ color: '#f6f3ec', roughness: 0.6 });
  const lace = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  for (const s of [-1, 1]) {
    const shoe = new THREE.Group();
    const sole = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.17, 4, 12), white);
    sole.rotation.x = Math.PI / 2; sole.scale.set(1, 1, 0.35); sole.position.y = 0.025;
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.07, 18, 12), upper);
    body.scale.set(0.85, 0.75, 1.7); body.position.set(0, 0.07, -0.01);
    const toe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 14, 10), white);
    toe.scale.set(1.0, 0.6, 0.9); toe.position.set(0, 0.045, 0.085);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 8, 18), upper);
    collar.rotation.x = Math.PI / 2; collar.position.set(0, 0.115, -0.05);
    shoe.add(sole, body, toe, collar);
    for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.008, 0.01), lace); l.position.set(0, 0.118 - i * 0.008, 0.0 + i * 0.025); l.rotation.x = 0.5; shoe.add(l); }
    shoe.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
    shoe.position.x = s * 0.09; shoe.rotation.y = s * 0.12;
    g.add(shoe);
  }
  g.scale.setScalar(1.25);
  return g;
}
const SLICE = [[-0.11, -0.11], [0.11, -0.11], [0.11, 0.06], [0.13, 0.1], [0.1, 0.14], [0.0, 0.15], [-0.1, 0.14], [-0.13, 0.1], [-0.11, 0.06]];
/** A slice of buttered toast on a little plate. */
export function toast() {
  const g = new THREE.Group();
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.03, 32), new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.25 }));
  plate.position.y = 0.015; plate.receiveShadow = true; g.add(plate);
  const slice = flatPiece(SLICE, (c, w, h, P) => {
    const grd = c.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w * 0.55);
    grd.addColorStop(0, '#e9b45a'); grd.addColorStop(0.75, '#d38f3a'); grd.addColorStop(1, '#8a4f22');
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    const r = rnd(9); c.fillStyle = 'rgba(120,60,20,0.25)';
    for (let i = 0; i < 70; i++) { c.beginPath(); c.arc(r() * w, r() * h, 1 + r() * 2, 0, 7); c.fill(); }
    c.lineWidth = 9; c.strokeStyle = '#7a4420'; trace(c, P, SLICE); c.stroke();
    c.fillStyle = '#ffe9a0'; const [a, b] = P(-0.03, 0.03); c.fillRect(a, b, w * 0.22, w * 0.16);
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(a + 4, b + 3, w * 0.08, 4);
  }, '#a8662e', { depth: 0.03 });
  slice.position.y = 0.04;
  g.add(slice);
  return g;
}

/** Jinu's outfit from Level 4 (kept in the day's memory), ready for dress(). */
export function outfitLook(saved = {}) {
  const tee = { dino: '#3f8a55', rocket: '#2f4a7a' }[saved.shirt] || '#3f8a55';
  const shortsOn = saved.pants === 'shorts';
  return { top: WEAR.tee(tee), bottom: shortsOn ? WEAR.shorts('#c94a4a') : WEAR.jeans(), shorts: shortsOn, feet: 'sneakers', shoe: WEAR.sneaker('#f2b632') };
}
