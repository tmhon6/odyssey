// Level 5's nap room at the kindergarten, mid-morning: a long room with a honey wood floor and
// soft play mats, pastel papered walls over white panelling, tall windows with sheer curtains and
// warm sun slanting in through the dust, shelves of toys, and the pillows: plump cotton ones to
// climb, and purple velvet "cozy" ones that make Jinu sleepy. Pillows are soft, slightly lumpy
// cushions with piping round the seam.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { createSky } from '../render.js';
import { mat, mesh, box, pbr, roundedBox } from '../models.js';
import * as T from '../textures.js';

const BACK = -4.6;

/** A plump pillow, w wide, h tall, d deep: a rounded slab that bulges in the middle and thins to
 *  a seam at the edges and corners, a little lumpy, with piping round the seam. */
export function pillowMesh(w, h, d, material, { seam = '#ffffff', seed = 1 } = {}) {
  // start from a sphere (smooth and closed) and push it out toward a rounded box
  const shape = (x, y, z) => {
    const sx = Math.sign(x) * Math.abs(x) ** 0.3, sz = Math.sign(z) * Math.abs(z) ** 0.3;
    const edge = Math.max(Math.abs(sx), Math.abs(sz));
    const thin = 1 - 0.55 * edge ** 6 - 0.25 * (Math.abs(sx) * Math.abs(sz)) ** 3;   // flatter toward the seam, most at the corners
    const lump = 1 + 0.04 * Math.sin(sx * 3.1 + seed) * Math.cos(sz * 2.7 + seed * 1.7);
    return [sx * w / 2, Math.sign(y) * Math.abs(y) ** 0.75 * h / 2 * thin * lump, sz * d / 2];
  };
  const geo = new THREE.SphereGeometry(1, 48, 24);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i)));
  geo.computeVertexNormals();
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, material);
  m.castShadow = true; m.receiveShadow = true;
  g.add(m);
  // piping round the seam, following the same outline
  const ring = [];
  for (let i = 0; i < 64; i++) { const a = (i / 64) * Math.PI * 2; const [x, , z] = shape(Math.cos(a), 0, -Math.sin(a)); ring.push(new THREE.Vector3(x, 0, z)); }
  const pipe = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 96, Math.min(0.035, h * 0.06), 6, true), mat(seam, { roughness: 0.7 }));
  g.add(pipe);
  return g;
}

const fabricCache = new Map();
let lite = false;
/** On phones and at Low, pillows skip the sheen layer (it costs a lot on small GPUs). */
export function fabricLite(on) { lite = on; }
/** Soft cotton (or velvet) for pillows and blankets: woven, with a soft sheen at the edges. */
export function softFabric(color, { velvet = false } = {}) {
  const key = color + velvet;
  if (!fabricCache.has(key)) {
    const set = T.fabricPBR(color, 6 + fabricCache.size);
    const m = lite ? new THREE.MeshStandardNodeMaterial({ map: set.map, normalMap: set.normalMap, roughness: 0.9, metalness: 0 }) : new THREE.MeshPhysicalNodeMaterial({
      map: set.map, normalMap: set.normalMap, roughness: velvet ? 0.75 : 0.9, metalness: 0,
      sheen: velvet ? 1 : 0.6, sheenColor: new THREE.Color(color).lerp(new THREE.Color('#ffffff'), velvet ? 0.6 : 0.4), sheenRoughness: velvet ? 0.35 : 0.6,
    });
    m.normalScale.set(0.6, 0.6);
    fabricCache.set(key, m);
  }
  return fabricCache.get(key);
}

/** The room, END metres long. Returns { group, update(px, t) } (the dust drifts, the curtains sway). */
export function buildNapRoom(scene, renderer, END) {
  const g = new THREE.Group();
  createSky(scene, renderer);            // the sky's soft light and reflections, and the haze
  const L = END + 30, x0 = -12;
  // floor: honey wood, with foam play mats down the middle
  g.add(mesh(new THREE.PlaneGeometry(L, 12), pbr(T.woodFloorPBR('#c99a62', { rows: 12, repeat: [L / 4, 3] })), { rot: [-Math.PI / 2, 0, 0], pos: [x0 + L / 2, 0, 1.2], shadow: false }));
  const matCols = ['#a8d8c8', '#f6c9a8', '#c9d4f2', '#f2e2a8'];
  const mats = new THREE.InstancedMesh(roundedBox(1.98, 0.04, 2.6, 0.015), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 }), Math.ceil(L / 2));
  const m4 = new THREE.Matrix4(), c = new THREE.Color();
  for (let i = 0; i < mats.count; i++) { m4.makeTranslation(x0 + 1 + i * 2, 0.02, 0); mats.setMatrixAt(i, m4); mats.setColorAt(i, c.set(matCols[i % 4])); }
  mats.receiveShadow = true;
  g.add(mats);
  // the back wall: pastel paper over white panelling, a picture rail
  const paper = pbr(T.wallpaperPBR('#e8c4cf', '#f2dde3', 'stars', 31), { repeat: [L / 1.2, 3] });
  g.add(mesh(new THREE.PlaneGeometry(L, 7.2), paper, { pos: [x0 + L / 2, 4.8, BACK], shadow: false }));
  const panel = pbr(T.wainscotPBR('#f4efe6'), { repeat: [L / 1.2, 1] });
  g.add(mesh(new THREE.PlaneGeometry(L, 1.2), panel, { pos: [x0 + L / 2, 0.6, BACK + 0.01], shadow: false }));
  g.add(box('#ffffff', L, 0.08, 0.08, [x0 + L / 2, 1.22, BACK + 0.04], { r: 0.02, shadow: false }));
  g.add(box('#ffffff', L, 0.14, 0.05, [x0 + L / 2, 0.07, BACK + 0.03], { r: 0.01, shadow: false }));
  // tall windows: bright glass, white frames, sheer curtains, and the sun coming through
  const glass = new THREE.MeshBasicMaterial({ color: '#f4e6c8' });
  const sheer = new THREE.MeshStandardMaterial({ color: '#fff8f0', roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const beamM = new THREE.MeshBasicMaterial({ color: '#ffe2b0', transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
  const curtains = [];
  for (let wx = x0 + 8; wx < x0 + L - 6; wx += 14) {
    g.add(mesh(new THREE.PlaneGeometry(2.4, 3.2), glass, { pos: [wx, 3.6, BACK + 0.02], shadow: false }));
    for (const [w, h, x, y] of [[2.7, 0.14, 0, 5.25], [2.7, 0.14, 0, 1.95], [0.14, 3.4, -1.28, 3.6], [0.14, 3.4, 1.28, 3.6], [0.07, 3.2, 0, 3.6], [2.4, 0.07, 0, 3.6]]) {
      g.add(box('#ffffff', w, h, 0.1, [wx + x, y, BACK + 0.06], { r: 0.015, shadow: false }));
    }
    g.add(box('#ffffff', 2.9, 0.08, 0.32, [wx, 1.92, BACK + 0.16], { r: 0.02, shadow: false }));   // sill
    for (const s of [-1, 1]) {
      const cu = mesh(new THREE.PlaneGeometry(0.9, 3.8, 6, 1), sheer, { pos: [wx + s * 1.6, 3.4, BACK + 0.2], shadow: false });
      const pp = cu.geometry.attributes.position;
      for (let i = 0; i < pp.count; i++) pp.setZ(i, Math.sin(pp.getX(i) * 14) * 0.05);
      cu.geometry.computeVertexNormals();
      g.add(cu); curtains.push(cu);
    }
    // a slanting shaft of sun from the window down to the floor
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 6.5), beamM);
    beam.position.set(wx + 1.2, 2.2, BACK + 2.4); beam.rotation.set(-0.95, 0, -0.35);
    g.add(beam);
  }
  // low shelves of toys and books between the windows
  const toyCols = ['#e85d5d', '#3f8fd9', '#f2b632', '#5fb36a', '#b77ad9'];
  for (let sx = x0 + 15; sx < x0 + L - 6; sx += 14) {
    g.add(box('#e9d8bf', 2.6, 0.55, 0.5, [sx, 0.275, BACK + 0.3], { r: 0.03 }));
    g.add(box('#d8c4a6', 2.64, 0.04, 0.54, [sx, 0.57, BACK + 0.3], { r: 0.01, shadow: false }));
    for (let i = 0; i < 6; i++) {
      const col = toyCols[(i + Math.round(sx)) % 5];
      if (i % 3 === 0) g.add(box(col, 0.24, 0.24, 0.24, [sx - 1 + i * 0.38, 0.71, BACK + 0.3], { r: 0.03 }));
      else g.add(box(col, 0.08, 0.34, 0.26, [sx - 1 + i * 0.38, 0.76, BACK + 0.32], { r: 0.01 }));
    }
    for (let i = 0; i < 3; i++) g.add(box(toyCols[(i + 2) % 5], 0.3, 0.3, 0.3, [sx + 1.7 + i * 0.1, 0.15 + i * 0.3, BACK + 0.4], { r: 0.05 }));   // a tower of blocks
  }
  // dust motes floating in the sun
  const motes = new THREE.InstancedMesh(new THREE.SphereGeometry(0.012, 6, 4), new THREE.MeshBasicMaterial({ color: '#fff2d0', transparent: true, opacity: 0.8 }), 160);
  const moteSeed = Array.from({ length: motes.count }, (_, i) => [((i * 37) % 100) / 100, ((i * 53) % 100) / 100, ((i * 71) % 100) / 100]);
  g.add(motes);
  scene.add(g);
  return {
    group: g,
    update(px, t) {
      // the motes hang round wherever Jinu is
      moteSeed.forEach(([a, b, cc], i) => {
        m4.makeTranslation(px - 6 + a * 14 + Math.sin(t * 0.3 + i) * 0.3, 0.4 + b * 4 + Math.sin(t * 0.21 + i * 1.7) * 0.2, BACK + 1 + cc * 4);
        motes.setMatrixAt(i, m4);
      });
      motes.instanceMatrix.needsUpdate = true;
      curtains.forEach((cu, i) => { cu.rotation.x = Math.sin(t * 0.8 + i) * 0.03; });
    },
  };
}

/** A juice box with a printed label and a bendy straw. */
export function juiceBox() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 192;
  const x = c.getContext('2d');
  x.fillStyle = '#ff9f1c'; x.fillRect(0, 0, 128, 192);
  x.fillStyle = '#ffffff'; x.fillRect(0, 120, 128, 72);
  x.fillStyle = '#f57c00'; x.beginPath(); x.arc(64, 70, 34, 0, 7); x.fill();
  x.fillStyle = '#5fb36a'; x.beginPath(); x.ellipse(70, 34, 12, 6, 0.5, 0, 7); x.fill();
  x.fillStyle = '#3a2a1a'; x.font = 'bold 30px Trebuchet MS, sans-serif'; x.textAlign = 'center'; x.fillText('JUICE', 64, 160);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4 });
  const plain = new THREE.MeshStandardMaterial({ color: '#ff9f1c', roughness: 0.4 });
  const g = new THREE.Group();
  const b = new THREE.Mesh(roundedBox(0.36, 0.52, 0.24, 0.03), [plain, plain, plain, plain, label, label]);
  b.castShadow = true;
  g.add(b);
  const straw = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.08, 0.24, 0), new THREE.Vector3(0.08, 0.46, 0), new THREE.Vector3(0.12, 0.54, 0), new THREE.Vector3(0.2, 0.56, 0)]), 12, 0.018, 8), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.3 }));
  g.add(straw);
  return g;
}

/** Jinu's drawing on the easel: a crayon sun, a house and a dog. It starts as a pencil sketch; each
 *  part is colored in once Jinu has found that crayon (has(name) says so). texture.userData.redraw(has)
 *  draws it again. */
export function drawingTexture(has = () => true) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 384;
  const x = c.getContext('2d');
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const draw = (got) => {
    x.fillStyle = '#fffdf6'; x.fillRect(0, 0, 512, 384);
    x.lineCap = 'round'; x.lineJoin = 'round';
    // a found crayon draws thick and fills in; a missing one leaves a thin grey pencil line
    const crayon = (name, col, w, pts, fill = false) => {
      const on = got(name);
      x.strokeStyle = on ? col : '#a8a49c'; x.fillStyle = col; x.lineWidth = on ? w : 2.5;
      x.beginPath(); pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
      if (fill && on) { x.globalAlpha = 0.55; x.fill(); x.globalAlpha = 1; }
      x.stroke();
    };
    // the sun with rays
    const ring = Array.from({ length: 25 }, (_, i) => [420 + Math.cos(i / 24 * Math.PI * 2) * 40, 70 + Math.sin(i / 24 * Math.PI * 2) * 40]);
    crayon('yellow', '#ffd23f', 8, ring, true);
    if (got('yellow')) { x.fillStyle = '#ffd23f'; x.beginPath(); x.arc(420, 70, 40, 0, 7); x.fill(); }
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; crayon('orange', '#f2a20a', 6, [[420 + Math.cos(a) * 50, 70 + Math.sin(a) * 50], [420 + Math.cos(a) * 72, 70 + Math.sin(a) * 72]]); }
    // grass
    crayon('green', '#5fb36a', 10, [[10, 330], [120, 322], [260, 334], [400, 324], [502, 332]]);
    // the house
    crayon('red', '#e85d5d', 8, [[90, 320], [90, 190], [230, 190], [230, 320], [90, 320]], true);
    crayon('brown', '#7a3b2a', 8, [[70, 195], [160, 110], [250, 195], [70, 195]], true);
    crayon('blue', '#3f8fd9', 6, [[110, 215], [150, 215], [150, 255], [110, 255], [110, 215]], true);
    crayon('purple', '#8a4fd0', 6, [[175, 320], [175, 250], [210, 250], [210, 320]], true);
    // the dog (in his black crayon, which he always has)
    const dog = (pts) => crayon('black', '#3a2a1a', 7, pts);
    dog([[300, 300], [300, 270], [380, 270], [380, 300]]);
    dog([[310, 300], [310, 322]]); dog([[370, 300], [370, 322]]);
    x.fillStyle = '#3a2a1a'; x.beginPath(); x.arc(392, 258, 22, 0, 7); x.fill();
    dog([[296, 272], [278, 250]]);
    x.fillStyle = '#ffffff'; x.beginPath(); x.arc(398, 252, 5, 0, 7); x.fill();
    // his name, in wobbly letters
    x.fillStyle = '#3f8fd9'; x.font = 'bold 40px Comic Sans MS, Trebuchet MS, sans-serif'; x.fillText('JINU', 24, 60);
    t.needsUpdate = true;
  };
  draw((n) => n === 'black' || has(n));
  t.userData.redraw = (got) => draw((n) => n === 'black' || got(n));
  return t;
}
