// The two rooms of the night (Levels 17 and 18): the kids' bathroom, and Minu and Jinu's bedroom
// with the bunk bed by the window. Each is filmed through its front wall, like a stage set. Lit by warm lamps
// inside and cool moonlight through the windows.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import * as THREE from 'three/webgpu';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { mat, mesh, box, rod, ball, pbr } from '../models.js';
import * as T from '../textures.js';
import { makeKid, makeBob, makeYellowy, makeRhino } from '../characters.js';
import { makeDad, makeToothbrush, makeToothpaste, makeRocketCup, plastic, matte, fur, part } from '../cast.js';

export const BATH = new THREE.Vector3(-7, 0, 0);
export const BED = new THREE.Vector3(0, 0, 0);
const H = 2.7;

const cache = new Map();
const once = (k, make) => { if (!cache.has(k)) cache.set(k, make()); return cache.get(k); };
const chrome = () => once('chrome', () => new THREE.MeshStandardMaterial({ color: '#dfe3e8', metalness: 1, roughness: 0.12 }));
const porcelain = () => once('porc', () => new THREE.MeshPhysicalMaterial({ color: '#f6f5f1', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05 }));
const fabric = (c) => once('fab' + c, () => pbr(T.fabricPBR(c, 6), { repeat: [2, 2] }));
const woodM = (c, rep = [1, 1]) => once('wd' + c + rep, () => pbr(T.woodPBR(c, 8), { repeat: rep }));
const glow = (c, k = 2) => once('glow' + c + k, () => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));

// A shell of a room: floor, ceiling and four walls. The front wall faces only inward, so the
// camera can film through it from outside, like a stage set, but from inside the room it's solid.
function shell(g, w, d, { floor, wall, lowWall = null }) {
  g.add(mesh(new THREE.PlaneGeometry(w, d), floor, { rot: [-Math.PI / 2, 0, 0], shadow: false }));
  const ceil = mesh(new THREE.PlaneGeometry(w, d), matte('#efeae2', 0.95), { rot: [Math.PI / 2, 0, 0], pos: [0, H, 0], shadow: false });
  g.add(ceil);
  const walls = [];
  for (const [ww, pos, ry] of [[w, [0, H / 2, -d / 2], 0], [d, [-w / 2, H / 2, 0], Math.PI / 2], [d, [w / 2, H / 2, 0], -Math.PI / 2], [w, [0, H / 2, d / 2], Math.PI]]) {
    const m = mesh(new THREE.PlaneGeometry(ww, H), wall, { pos, rot: [0, ry, 0], shadow: false });
    walls.push(m);
    g.add(m);
    if (lowWall) {
      const lw = mesh(new THREE.PlaneGeometry(ww, 1.15), lowWall, { pos: [0, 0, 0], rot: [0, ry, 0], shadow: false });
      lw.position.set(pos[0], 0.575, pos[2]).add(new THREE.Vector3(0, 0, 0.004).applyAxisAngle(new THREE.Vector3(0, 1, 0), ry));
      g.add(lw);
    }
  }
  // skirting boards
  g.add(box('#f4efe6', w, 0.12, 0.03, [0, 0.06, -d / 2 + 0.015], { r: 0.01, shadow: false }));
  for (const s of [-1, 1]) g.add(box('#f4efe6', 0.03, 0.12, d, [s * (w / 2 - 0.015), 0.06, 0], { r: 0.01, shadow: false }));
  return { ceil, walls };
}

// The night outside a window: deep blue with stars, and the moon.
let nightTex = null;
function nightSky() {
  if (nightTex) return nightTex;
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  const grd = x.createLinearGradient(0, 0, 0, 512);
  grd.addColorStop(0, '#0b1030'); grd.addColorStop(0.7, '#1c2a5a'); grd.addColorStop(1, '#2e3d6e');
  x.fillStyle = grd; x.fillRect(0, 0, 512, 512);
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 160; i++) {
    x.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.7})`;
    const rr = r() * 1.6 + 0.4;
    x.beginPath(); x.arc(r() * 512, r() * 380, rr, 0, Math.PI * 2); x.fill();
  }
  // the moon, with a soft halo
  const halo = x.createRadialGradient(360, 130, 20, 360, 130, 120);
  halo.addColorStop(0, 'rgba(255,250,220,0.55)'); halo.addColorStop(1, 'rgba(255,250,220,0)');
  x.fillStyle = halo; x.fillRect(200, 0, 312, 300);
  x.fillStyle = '#fff8dc'; x.beginPath(); x.arc(360, 130, 38, 0, Math.PI * 2); x.fill();
  x.fillStyle = 'rgba(200,190,160,0.35)';
  for (const [a, b, rr] of [[348, 120, 8], [372, 142, 6], [356, 148, 4]]) { x.beginPath(); x.arc(a, b, rr, 0, Math.PI * 2); x.fill(); }
  // rooftops and trees across the street
  x.fillStyle = '#070a18';
  x.beginPath(); x.moveTo(0, 512); x.lineTo(0, 430); x.lineTo(80, 380); x.lineTo(160, 430); x.lineTo(240, 430); x.lineTo(240, 400); x.lineTo(330, 350); x.lineTo(420, 400); x.lineTo(512, 410); x.lineTo(512, 512); x.fill();
  for (const [cx, cy, rr] of [[200, 410, 40], [470, 380, 50], [40, 420, 34]]) { x.beginPath(); x.arc(cx, cy, rr, 0, Math.PI * 2); x.fill(); }
  x.fillStyle = '#ffd98a';
  for (const [a, b] of [[300, 395], [330, 395], [100, 420]]) x.fillRect(a, b, 10, 12);
  nightTex = new THREE.CanvasTexture(c);
  nightTex.colorSpace = THREE.SRGBColorSpace;
  return nightTex;
}

function windowOn(g, x, y, z, w, h, ry = 0) {
  const win = new THREE.Group();
  win.position.set(x, y, z);
  win.rotation.y = ry;
  win.add(mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: nightSky() }), { pos: [0, 0, -0.06], shadow: false }));
  const frame = matte('#f4efe6', 0.5);
  win.add(box(frame, w + 0.16, 0.08, 0.1, [0, h / 2 + 0.04, 0], { r: 0.01 }));
  win.add(box(frame, w + 0.24, 0.06, 0.22, [0, -h / 2 - 0.03, 0.06], { r: 0.01 }));
  for (const s of [-1, 1]) win.add(box(frame, 0.08, h, 0.1, [s * (w / 2 + 0.04), 0, 0], { r: 0.01 }));
  win.add(box(frame, 0.04, h, 0.05, [0, 0, -0.02], { r: 0.005, shadow: false }));
  win.add(box(frame, w, 0.04, 0.05, [0, 0, -0.02], { r: 0.005, shadow: false }));
  g.add(win);
  return win;
}

// A rubber duck.
export function makeDuck(color = '#ffd23f') {
  const d = new THREE.Group();
  const m = plastic(color, 0.25);
  part(d, new THREE.SphereGeometry(0.07, 20, 14), m, { pos: [0, 0.055, 0], scale: [1.25, 0.85, 1] });
  part(d, new THREE.SphereGeometry(0.045, 20, 14), m, { pos: [0.055, 0.12, 0] });
  part(d, new THREE.SphereGeometry(0.022, 12, 8), plastic('#f08a1f', 0.3), { pos: [0.1, 0.112, 0], scale: [1.3, 0.5, 1] });
  for (const s of [-1, 1]) part(d, new THREE.SphereGeometry(0.008, 8, 6), plastic('#111', 0.1), { pos: [0.085, 0.13, s * 0.024], cast: false });
  part(d, new THREE.ConeGeometry(0.03, 0.05, 8), m, { pos: [-0.09, 0.09, 0], rot: [0, 0, 1.0] });
  return d;
}

// Pajamas for the kids: soft cotton with a pattern of little stars, in two colours.
export function pajamaKid(who) {
  return who === 'jinu'
    ? makeKid({ shirt: '#8fb8e0', pants: '#8fb8e0', hair: '#2a1d16', shoes: '#f0e6d8', style: 'jinu', scale: 0.86 })
    : makeKid({ shirt: '#5b6aa8', pants: '#5b6aa8', hair: '#1f1712', shoes: '#f0e6d8' });
}

// Kid poses that animateKid doesn't do: sitting, and lying down (on the back, under a blanket).
export function sitPose(kid, { arms = 0.3, knees = 1.45 } = {}) {
  const u = kid.userData;
  for (let i = 0; i < 2; i++) {
    u.legs[i].rotation.x = -1.45;
    u.knees[i].rotation.x = knees;
    u.feet[i].rotation.x = 0;
    u.arms[i].rotation.x = -arms;
    u.elbows[i].rotation.x = -0.5;
  }
}

export function buildNight({ envIntensity = 0.2 } = {}) {
  const g = new THREE.Group();
  const lamps = [];

  // == the bathroom ==================================================================================
  const bath = new THREE.Group();
  bath.position.copy(BATH);
  g.add(bath);
  const BW = 3.4, BD = 3.4;
  const tiles = once('btile', () => pbr(T.tilePBR('#eef1f0', '#c9cfcc', { tiles: 14, seed: 4, brick: true, aspect: 2 }), { repeat: [2, 1] }));
  shell(bath, BW, BD, {
    floor: pbr(T.tilePBR('#5d7f8f', '#d9dcd6', { tiles: 9, seed: 6 }), { repeat: [2, 2] }),
    wall: pbr(T.plasterPBR('#b9d6dc', 3)),
    lowWall: tiles,
  });
  // the sink: a wooden vanity with a basin, a tap and a big mirror
  const sink = new THREE.Group();
  sink.position.set(0.15, 0, -BD / 2 + 0.3);
  bath.add(sink);
  sink.add(box(woodM('#7d5a3e'), 1.1, 0.82, 0.55, [0, 0.41, 0], { r: 0.02 }));
  for (const s of [-1, 1]) sink.add(ball(chrome(), 0.02, [s * 0.18, 0.6, 0.28]));
  sink.add(box(once('stone', () => new THREE.MeshPhysicalMaterial({ color: '#e9e6df', roughness: 0.2, clearcoat: 0.6 })), 1.14, 0.05, 0.58, [0, 0.845, 0], { r: 0.015 }));
  sink.add(mesh(new THREE.SphereGeometry(0.2, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), porcelain(), { pos: [0, 0.87, 0.02], scale: [1.2, 0.5, 0.9], shadow: false }));
  sink.add(mesh(new THREE.CircleGeometry(0.2, 28), once('water', () => new THREE.MeshPhysicalMaterial({ color: '#c8e6f0', roughness: 0.05, transmission: 0, transparent: true, opacity: 0.0 })), { rot: [-Math.PI / 2, 0, 0], pos: [0, 0.86, 0.02], scale: [1.2, 0.9, 1], shadow: false }));
  const tap = rod(chrome(), 0.02, 0.22, [0, 0.97, -0.2]);
  sink.add(tap);
  sink.add(rod(chrome(), 0.018, 0.16, [0, 1.07, -0.13], { rot: [Math.PI / 2, 0, 0] }));
  const stream = rod(once('stream', () => new THREE.MeshPhysicalMaterial({ color: '#dff3ff', roughness: 0.05, transparent: true, opacity: 0.55 })), 0.008, 0.18, [0, 0.97, -0.06], { shadow: false });
  stream.visible = false;
  sink.add(stream);
  sink.add(box(woodM('#7d5a3e'), 0.9, 1.0, 0.04, [0, 1.62, -0.27], { r: 0.02 }));
  sink.add(box(once('mirror', () => new THREE.MeshStandardMaterial({ color: '#c8d0d6', metalness: 1, roughness: 0.04 })), 0.8, 0.9, 0.01, [0, 1.62, -0.245], { r: 0.005, shadow: false }));
  // things on the counter
  const cup = makeRocketCup();
  cup.position.set(0.32, 0.87, 0.05);
  sink.add(cup);
  const brush = makeToothbrush();
  brush.position.set(0.32, 0.98, 0.05);
  brush.rotation.set(0, 0.3, 1.2);
  sink.add(brush);
  const paste = makeToothpaste();
  paste.position.set(-0.32, 0.9, 0.08);
  paste.rotation.y = 0.4;
  sink.add(paste);
  const blob = ball(plastic('#5aa8f0', 0.2), 0.016, [0.13, 0.05, 0], { shadow: false });
  blob.scale.set(0.026, 0.014, 0.016);
  blob.visible = false;
  brush.add(blob);
  sink.add(box(plastic('#f2a7b8', 0.4), 0.12, 0.18, 0.08, [-0.42, 0.96, -0.15], { r: 0.03 }));      // a soap pump
  // Jinu's step stool
  const stool = new THREE.Group();
  stool.position.set(-0.05, 0, -BD / 2 + 0.85);
  stool.add(box(plastic('#3fae5a', 0.5), 0.5, 0.22, 0.34, [0, 0.11, 0], { r: 0.04 }));
  bath.add(stool);

  // the bathtub with two rubber ducks having a meeting
  const tub = new THREE.Group();
  tub.position.set(-BW / 2 + 0.42, 0, -0.2);
  tub.rotation.y = -Math.PI / 2;
  bath.add(tub);
  tub.add(box(porcelain(), 1.75, 0.55, 0.78, [0, 0.275, 0], { r: 0.12 }));
  tub.add(box(once('tubIn', () => new THREE.MeshPhysicalMaterial({ color: '#eef3f5', roughness: 0.1, clearcoat: 1 })), 1.55, 0.03, 0.6, [0, 0.555, 0], { r: 0.01, shadow: false }));
  tub.add(rod(chrome(), 0.025, 0.2, [-0.75, 0.7, 0]));
  const ducks = [makeDuck(), makeDuck('#ffe36a')];
  ducks[0].position.set(0.2, 0.56, 0.08); ducks[0].rotation.y = 2.6;
  ducks[1].position.set(0.42, 0.56, -0.1); ducks[1].rotation.y = -0.6;
  for (const d of ducks) tub.add(d);
  // a shower curtain on a rail, pulled back
  tub.add(rod(chrome(), 0.012, 1.8, [0, 2.0, 0.38], { rot: [0, 0, Math.PI / 2] }));
  for (let i = 0; i < 6; i++) tub.add(box(fabric('#f2e6c8'), 0.08, 1.4, 0.04, [-0.85 + i * 0.05, 1.3, 0.38 + Math.sin(i * 1.7) * 0.03], { r: 0.02 }));
  // a toilet in the corner, towels on a bar, a mat, a little window with the moon
  const loo = new THREE.Group();
  loo.position.set(BW / 2 - 0.38, 0, -0.75);
  loo.rotation.y = -Math.PI / 2;
  loo.add(mesh(new THREE.CylinderGeometry(0.18, 0.14, 0.4, 24), porcelain(), { pos: [0, 0.2, 0.08] }));
  loo.add(box(porcelain(), 0.38, 0.05, 0.46, [0, 0.42, 0.08], { r: 0.18 }));
  loo.add(box(porcelain(), 0.42, 0.38, 0.18, [0, 0.62, -0.2], { r: 0.04 }));
  bath.add(loo);
  bath.add(rod(chrome(), 0.015, 0.7, [BW / 2 - 0.06, 1.25, 0.25], { rot: [Math.PI / 2, 0, 0] }));
  bath.add(box(fabric('#e98a6a'), 0.04, 0.6, 0.32, [BW / 2 - 0.08, 0.98, 0.1], { r: 0.02 }));
  bath.add(box(fabric('#f2c94c'), 0.04, 0.55, 0.28, [BW / 2 - 0.09, 1.0, 0.43], { r: 0.02 }));
  bath.add(box(fabric('#6fa8c8'), 0.9, 0.02, 0.6, [0.15, 0.01, -0.35], { r: 0.01, shadow: false }));
  windowOn(bath, -BW / 2 + 0.01, 1.85, -0.2, 0.7, 0.6, Math.PI / 2);
  // the ceiling light
  bath.add(mesh(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), glow('#fff2d8', 3), { pos: [0, H - 0.01, 0.1], shadow: false }));
  const bathSpot = new THREE.SpotLight('#ffd9a8', 18, 7, 1.1, 0.7, 2);
  bathSpot.position.set(BATH.x, H - 0.1, 0.4);
  bathSpot.target.position.set(BATH.x, 0, -0.6);
  bathSpot.castShadow = true;
  bathSpot.shadow.mapSize.set(1024, 1024);
  bathSpot.shadow.bias = -0.0004;
  bathSpot.shadow.radius = 4;
  g.add(bathSpot, bathSpot.target);
  const bathFill = new THREE.PointLight('#ffe3c2', 2.2, 6, 2);
  bathFill.position.set(BATH.x + 0.5, 1.8, 1.4);
  g.add(bathFill);

  // == the bedroom ===================================================================================
  const bed = new THREE.Group();
  bed.position.copy(BED);
  g.add(bed);
  const RW = 4.6, RD = 3.8;
  shell(bed, RW, RD, {
    floor: pbr(T.woodFloorPBR('#a87a50', { rows: 14, seed: 3 }), { repeat: [1.6, 1.6] }),
    wall: pbr(T.wallpaperPBR('#3f5680', '#6f84ad', 'stars', 31), { repeat: [3, 2] }),
    lowWall: pbr(T.wainscotPBR('#efe8da', 23), { repeat: [2, 1] }),
  });
  // glow-in-the-dark stars on the ceiling
  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 0.025 : 0.06;
    i ? starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r) : starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const stickers = once('glowstar', () => new THREE.MeshBasicMaterial({ color: new THREE.Color('#c8ffb0'), transparent: true, opacity: 0.25 }));
  for (let i = 0; i < 26; i++) {
    const st = mesh(new THREE.ShapeGeometry(starShape), stickers, { pos: [Math.sin(i * 7.1) * RW * 0.45, H - 0.005, Math.cos(i * 3.3) * RD * 0.42], rot: [Math.PI / 2, 0, i], shadow: false, scale: 0.7 + (i % 3) * 0.25 });
    bed.add(st);
  }
  // the bunk bed along the back wall: Minu below, Jinu on top
  const bunk = new THREE.Group();
  bunk.position.set(-0.85, 0, -RD / 2 + 0.62);
  bed.add(bunk);
  const pine = woodM('#b8936a');
  for (const sx of [-1.08, 1.08]) for (const sz of [-0.55, 0.55]) bunk.add(box(pine, 0.1, 2.25, 0.1, [sx, 1.125, sz], { r: 0.03 }));
  const BUNKS = { low: 0.42, high: 1.55 };
  for (const [y, blanket] of [[BUNKS.low, '#a8483c'], [BUNKS.high, '#3f5f8a']]) {
    bunk.add(box(pine, 2.25, 0.12, 1.15, [0, y - 0.06, 0], { r: 0.03 }));
    bunk.add(box(fabric('#ece8e0'), 2.1, 0.16, 1.02, [0, y + 0.08, 0], { r: 0.07 }));
    bunk.add(box(fabric('#f4f1ea'), 0.42, 0.13, 0.66, [-0.78, y + 0.22, 0], { r: 0.06 }));
    bunk.add(box(pine, 2.25, 0.18, 0.05, [0, y + 0.12, -0.56], { r: 0.02 }));
  }
  for (const s of [-1, 1]) bunk.add(box(pine, 0.05, 0.3, 1.1, [s * 1.08, BUNKS.high + 0.38, 0], { r: 0.02 }));
  bunk.add(box(pine, 2.25, 0.07, 0.05, [0, BUNKS.high + 0.42, 0.56], { r: 0.02 }));
  for (let i = 0; i < 4; i++) bunk.add(box(pine, 0.45, 0.04, 0.05, [0.82, 0.55 + i * 0.3, 0.6], { r: 0.015 }));
  for (const s of [0.6, 1.04]) bunk.add(box(pine, 0.04, 1.6, 0.05, [s, 0.9, 0.6], { r: 0.015 }));
  // blankets: folded down a little; whoever is in bed lies under them
  const blankets = {
    low: box(fabric('#a8483c'), 1.5, 0.16, 1.08, [0.3, BUNKS.low + 0.36, 0.01], { r: 0.07 }),
    high: box(fabric('#3f5f8a'), 1.5, 0.16, 1.08, [0.3, BUNKS.high + 0.36, 0.01], { r: 0.07 }),
  };
  bunk.add(blankets.low, blankets.high);
  // the window, with curtains and the moon
  windowOn(bed, 1.25, 1.55, -RD / 2 + 0.01, 1.2, 1.25);
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) bed.add(box(fabric('#e8d9b8'), 0.1, 1.9, 0.05, [1.25 + s * (0.72 + i * 0.07), 1.45, -RD / 2 + 0.1 + Math.sin(i * 1.9) * 0.025], { r: 0.03 }));
  }
  bed.add(rod('#6d5a48', 0.015, 1.9, [1.25, 2.42, -RD / 2 + 0.1], { rot: [0, 0, Math.PI / 2] }));
  // the bedside table and lamp
  const table = new THREE.Group();
  table.position.set(0.62, 0, -RD / 2 + 0.38);
  bed.add(table);
  table.add(box(woodM('#86603f'), 0.5, 0.55, 0.42, [0, 0.275, 0], { r: 0.02 }));
  table.add(box(woodM('#7a5638'), 0.44, 0.18, 0.03, [0, 0.38, 0.215], { r: 0.01 }));
  table.add(rod('#c9a050', 0.05, 0.3, [0, 0.7, 0], { mat: { metalness: 0.8, roughness: 0.3 } }));
  const shadeOn = glow('#ffcf8a', 1.15), shadeOff = matte('#e9dcc0', 0.9);
  const shade = mesh(new THREE.CylinderGeometry(0.12, 0.17, 0.2, 24, 1, true), shadeOn, { pos: [0, 0.92, 0], shadow: false });
  table.add(shade);
  table.add(box(plastic('#e2382f', 0.4), 0.14, 0.1, 0.08, [0.14, 0.6, 0.06], { r: 0.02 }));       // a little alarm clock
  const lamp = new THREE.PointLight('#ffb870', 4.5, 6, 2);
  lamp.position.set(BED.x + 0.62, 0.95, -RD / 2 + 0.55);
  lamp.castShadow = false;
  g.add(lamp);
  lamps.push(lamp);
  // a soft rug, a toy box, a bookshelf, a desk chair
  bed.add(mesh(new THREE.CircleGeometry(1.0, 40), pbr(T.carpetPBR('#5e7fa8', '#efe2c0', '#c8463c', 27)), { rot: [-Math.PI / 2, 0, 0], pos: [0.3, 0.008, 0.25], scale: [1.4, 1, 1], shadow: false }));
  const toybox = new THREE.Group();
  toybox.position.set(-RW / 2 + 0.4, 0, 0.6);
  toybox.add(box(paintedWood('#d9553f'), 0.6, 0.45, 0.9, [0, 0.225, 0], { r: 0.03 }));
  toybox.add(box(paintedWood('#f2c94c'), 0.64, 0.05, 0.94, [0, 0.47, 0], { r: 0.02 }));
  toybox.add(ball(plastic('#3fae5a', 0.3), 0.09, [0.05, 0.58, 0.2]));
  toybox.add(box(plastic('#3b6fb6', 0.3), 0.14, 0.14, 0.14, [0.02, 0.56, -0.2], { r: 0.02 }));
  bed.add(toybox);
  const shelf = new THREE.Group();
  shelf.position.set(RW / 2 - 0.2, 0, 0.6);
  shelf.rotation.y = -Math.PI / 2;
  for (let i = 0; i < 4; i++) shelf.add(box(woodM('#b8936a'), 1.0, 0.03, 0.32, [0, 0.3 + i * 0.4, 0], { r: 0.01 }));
  for (const s of [-1, 1]) shelf.add(box(woodM('#b8936a'), 0.03, 1.55, 0.32, [s * 0.5, 0.78, 0], { r: 0.01 }));
  const spines = ['#c8463c', '#3b6fb6', '#f2c94c', '#3fae5a', '#7d6a8f', '#e98a6a', '#2f4a5e'];
  for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const h = 0.22 + ((i * 7 + r) % 4) * 0.025;
    shelf.add(box(matte(spines[(i + r * 3) % spines.length], 0.7), 0.06, h, 0.22, [-0.4 + i * 0.09, 0.32 + r * 0.4 + h / 2, 0], { r: 0.008 }));
  }
  bed.add(shelf);

  // -- the people and the stuffies -----------------------------------------------------------------
  const minu = pajamaKid('minu');
  const jinu = pajamaKid('jinu');
  const dad = makeDad();
  const bob = makeBob(), yellowy = makeYellowy(), rhino = makeRhino();
  g.add(minu, jinu, dad, bob, yellowy, rhino);
  // where things go, in world space
  const bunkAt = (which, x = 0, z = 0) => new THREE.Vector3(BED.x - 0.85 + x, BUNKS[which] + 0.27, -RD / 2 + 0.62 + z);

  // the light of the moon through the bedroom window, and a little sky light for the shadows
  const moon = new THREE.DirectionalLight('#9fb4ff', 0.9);
  moon.position.set(BED.x + 2.2, 4.5, -6);
  moon.target.position.set(BED.x - 0.4, 0, 0.4);
  moon.castShadow = true;
  moon.shadow.camera.left = -4; moon.shadow.camera.right = 4; moon.shadow.camera.top = 4; moon.shadow.camera.bottom = -4;
  moon.shadow.mapSize.set(2048, 2048);
  moon.shadow.bias = -0.0005;
  moon.shadow.radius = 3;
  g.add(moon, moon.target);
  const sky = new THREE.HemisphereLight('#3a4a7a', '#2a1f18', 0.35);
  g.add(sky);
  const fill = new THREE.PointLight('#ffe3c2', 1.6, 7, 2);
  fill.position.set(BED.x + 0.4, 2.0, 1.9);
  g.add(fill);

  return {
    group: g, lamps, lamp, shade, shadeOn, shadeOff, moon, sky, fill, bathSpot, bathFill,
    minu, jinu, dad, bob, yellowy, rhino, ducks, sink, cup, brush, paste, blob, stream, tap, stool, bunk, bunkAt, BUNKS, blankets,
    room: { RW, RD, BW, BD },
    setLamp(on) {
      lamp.intensity = on ? 4.5 : 0;
      fill.intensity = on ? 1.6 : 0.15;
      shade.material = on ? shadeOn : shadeOff;
      stickers.opacity = on ? 0.25 : 0.95;
      moon.intensity = on ? 0.9 : 1.5;
      sky.intensity = on ? 0.35 : 0.22;
    },
    setEnvironment(scene, renderer) {
      try {
        const pmrem = new THREE.PMREMGenerator(renderer);
        scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
        scene.environmentIntensity = envIntensity;
      } catch (err) { console.warn('No room light:', err.message); }
    },
  };
}
const paintedWood = (c) => once('pw' + c, () => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.45, clearcoat: 0.3, clearcoatRoughness: 0.3 }));

// Lay a kid down in a bunk: on the back, head on the pillow, the blanket up to the chest.
export function lieDown(kid, at, { sleepy = 1 } = {}) {
  const u = kid.userData;
  kid.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, Math.PI / 2, 0, 'YXZ'));   // head toward the pillow (-x)
  kid.position.copy(at);
  for (let i = 0; i < 2; i++) {
    u.legs[i].rotation.set(0, 0, 0);
    u.knees[i].rotation.x = 0.05;
    u.arms[i].rotation.set(0.05, 0, (i ? 1 : -1) * 0.12);
    u.elbows[i].rotation.x = -0.1;
  }
  u.head.rotation.set(-0.2, 0, 0);
  for (const lid of u.lids) lid.rotation.x = -0.5 + sleepy * 1.6;
}
