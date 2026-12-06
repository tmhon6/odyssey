// Small textures painted in code on a canvas, so there are no image files.
import * as THREE from 'three/webgpu';

function paint(w, h, draw, { repeat = null, srgb = true } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  if (srgb) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  if (repeat) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

// A little random wobble that is the same every time.
function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export function floorboards(base = '#b07a4a', repeat = [2, 2]) {
  return paint(256, 256, (g, w, h) => {
    const r = rng(7);
    const rows = 8;
    for (let i = 0; i < rows; i++) {
      const y = (i * h) / rows;
      let x = -r() * 120;
      while (x < w) {
        const len = 90 + r() * 90;
        const l = 0.88 + r() * 0.2;
        g.fillStyle = shade(base, l);
        g.fillRect(x, y, len, h / rows);
        g.fillStyle = 'rgba(60,30,10,0.35)';
        g.fillRect(x, y, 2, h / rows);
        // grain
        g.strokeStyle = 'rgba(80,45,20,0.12)';
        for (let k = 0; k < 3; k++) {
          g.beginPath();
          const gy = y + 4 + r() * (h / rows - 8);
          g.moveTo(x, gy);
          g.bezierCurveTo(x + len / 3, gy + 2, x + (2 * len) / 3, gy - 2, x + len, gy);
          g.stroke();
        }
        x += len;
      }
      g.fillStyle = 'rgba(60,30,10,0.4)';
      g.fillRect(0, y, w, 2);
    }
  }, { repeat });
}

export function wallpaper(base, stripe, kind = 'stripes') {
  return paint(256, 256, (g, w, h) => {
    g.fillStyle = base;
    g.fillRect(0, 0, w, h);
    g.fillStyle = stripe;
    if (kind === 'stripes') {
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 12, h);
    } else if (kind === 'dots') {
      for (let y = 16; y < h; y += 32) {
        for (let x = (y / 32) % 2 ? 32 : 16; x < w; x += 32) {
          g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
        }
      }
    } else if (kind === 'stars') {
      for (let y = 20; y < h; y += 64) {
        for (let x = (y / 64) % 2 ? 52 : 20; x < w; x += 64) star(g, x, y, 9);
      }
    } else if (kind === 'tiles') {
      g.fillStyle = stripe;
      for (let y = 0; y < h; y += 32) g.fillRect(0, y, w, 2);
      for (let x = 0; x < w; x += 32) g.fillRect(x, 0, 2, h);
    }
  }, { repeat: [2, 1] });
}

function star(g, x, y, r) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath(); g.fill();
}

export function label(text, { bg = '#fff', fg = '#222', w = 256, h = 96, font = 'bold 56px' } = {}) {
  return paint(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.font = `${font} "Trebuchet MS", system-ui, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, w / 2, h / 2 + 4);
  });
}

export function clockFace() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#fffaf0'; g.beginPath(); g.arc(64, 64, 62, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#333';
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      g.fillRect(64 + Math.cos(a) * 50 - 3, 64 + Math.sin(a) * 50 - 3, 6, 6);
    }
    // 7:30
    g.lineCap = 'round'; g.strokeStyle = '#222';
    hand(g, 7.5 / 12, 30, 7);
    hand(g, 0.5, 46, 4);
  });
}
function hand(g, turn, len, wid) {
  const a = turn * Math.PI * 2 - Math.PI / 2;
  g.lineWidth = wid; g.beginPath(); g.moveTo(64, 64);
  g.lineTo(64 + Math.cos(a) * len, 64 + Math.sin(a) * len); g.stroke();
}

export function waffle() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#e0a24a'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#b8742a';
    for (let i = 8; i < 128; i += 24) { g.fillRect(i, 0, 6, 128); g.fillRect(0, i, 128, 6); }
  });
}
export function frozenWaffle() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#e8d2a8'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#c9b48c';
    for (let i = 8; i < 128; i += 24) { g.fillRect(i, 0, 6, 128); g.fillRect(0, i, 128, 6); }
    g.fillStyle = 'rgba(255,255,255,0.55)';
    const r = rng(3);
    for (let k = 0; k < 40; k++) g.fillRect(r() * 128, r() * 128, 3, 3);
  });
}
export function homework() {
  return paint(128, 160, (g) => {
    g.fillStyle = '#fdfdf6'; g.fillRect(0, 0, 128, 160);
    g.fillStyle = '#9cc3ef';
    for (let y = 30; y < 160; y += 14) g.fillRect(0, y, 128, 2);
    g.fillStyle = '#f08a8a'; g.fillRect(18, 0, 2, 160);
    g.fillStyle = '#334';
    g.font = 'bold 18px system-ui, sans-serif';
    g.fillText('Math', 26, 22);
    g.font = '14px system-ui, sans-serif';
    ['2 + 3 = 5', '7 x 6 = 42', '9 - 4 = 5', '12 / 3 = 4'].forEach((t, i) => g.fillText(t, 26, 52 + i * 28));
  });
}
export function milkLabel() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#3d7fd9'; g.fillRect(0, 70, 128, 58);
    g.fillStyle = '#3d7fd9'; g.font = 'bold 38px system-ui, sans-serif';
    g.textAlign = 'center'; g.fillText('MILK', 64, 50);
  });
}
export function dinoSock() {
  return paint(64, 64, (g) => {
    g.fillStyle = '#6cc070'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#2f7d3a';
    for (let x = 4; x < 64; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 8, 10); g.lineTo(x + 16, 0); g.fill(); }
    g.fillStyle = '#fff3a0'; g.beginPath(); g.arc(22, 36, 6, 0, 7); g.arc(44, 46, 5, 0, 7); g.fill();
  });
}
export function shirt() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#f27b2c'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff'; g.font = 'bold 64px "Trebuchet MS", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('10', 64, 70);
  });
}
export function rubik() {
  return paint(96, 96, (g) => {
    const cols = ['#e53935', '#43a047', '#1e88e5', '#fdd835', '#fb8c00', '#ffffff'];
    const r = rng(11);
    g.fillStyle = '#111'; g.fillRect(0, 0, 96, 96);
    for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) {
      g.fillStyle = cols[Math.floor(r() * 6)];
      g.fillRect(x * 32 + 3, y * 32 + 3, 26, 26);
    }
  });
}
// A wool rug: a muted field with a border and a soft woven pattern.
export function rug(field = '#7d4538', border = '#d8c7a8') {
  return paint(256, 192, (g, w, h) => {
    const r = rng(17);
    g.fillStyle = border; g.fillRect(0, 0, w, h);
    g.fillStyle = field; g.fillRect(18, 18, w - 36, h - 36);
    g.strokeStyle = shade(field, 0.7); g.lineWidth = 4; g.strokeRect(10, 10, w - 20, h - 20);
    g.strokeStyle = border; g.lineWidth = 2; g.strokeRect(26, 26, w - 52, h - 52);
    // a soft diamond pattern in the field
    g.strokeStyle = shade(field, 1.25); g.lineWidth = 1.5;
    for (let x = 40; x < w - 30; x += 24) for (let y = 40; y < h - 30; y += 24) {
      g.beginPath(); g.moveTo(x, y - 7); g.lineTo(x + 7, y); g.lineTo(x, y + 7); g.lineTo(x - 7, y); g.closePath(); g.stroke();
    }
    // wool fuzz
    for (let i = 0; i < 5000; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.05)';
      g.fillRect(r() * w, r() * h, 1, 1);
    }
  });
}
export function sky() {
  return paint(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#7fb6ff'); gr.addColorStop(0.6, '#ffd9a0'); gr.addColorStop(1, '#ffb070');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#fff6c0'; g.beginPath(); g.arc(80, 96, 16, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath(); g.ellipse(36, 40, 22, 8, 0, 0, 7); g.ellipse(52, 36, 14, 8, 0, 0, 7); g.fill();
  });
}

function shade(hex, l) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(v * l)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

// Lawn: soft patches of green with little blades, tiled over the ground.
export function grass(repeat = [40, 40]) {
  return paint(256, 256, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = '#86c060';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(120,180,80,0.35)' : 'rgba(160,205,100,0.3)';
      g.beginPath();
      g.ellipse(r() * w, r() * h, 20 + r() * 40, 14 + r() * 30, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
    for (let i = 0; i < 900; i++) {
      const x = r() * w, y = r() * h;
      g.strokeStyle = r() < 0.5 ? 'rgba(70,130,50,0.45)' : 'rgba(190,225,120,0.45)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 3, y - 3 - r() * 4);
      g.stroke();
    }
  }, { repeat });
}

// Brick, for the outside walls, the street and the neighbors' houses.
export function brick(base = '#c9a46a', mortar = '#e8dcc0', { rows = 8, repeat = [1, 1], seed = 5 } = {}) {
  return paint(256, 256, (g, w, h) => {
    const r = rng(seed);
    g.fillStyle = mortar;
    g.fillRect(0, 0, w, h);
    const bh = h / rows, bw = bh * 2.2;
    for (let y = 0; y < rows; y++) {
      const off = (y % 2) * bw / 2;
      for (let x = -bw; x < w + bw; x += bw) {
        g.fillStyle = shade(base, 0.82 + r() * 0.3);
        g.fillRect(x + off + 2, y * bh + 2, bw - 4, bh - 4);
      }
    }
  }, { repeat });
}

// Ground ivy on the front slope: dark leaves with a few autumn ones.
export function ivy(repeat = [6, 6]) {
  return paint(256, 256, (g, w, h) => {
    const r = rng(23);
    g.fillStyle = '#3f6b32';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const c = r();
      g.fillStyle = c < 0.08 ? '#c0622e' : c < 0.14 ? '#d9933a' : c < 0.55 ? '#4f7d3a' : '#5e8f45';
      g.beginPath();
      g.ellipse(r() * w, r() * h, 3 + r() * 4, 2 + r() * 3, r() * 3, 0, Math.PI * 2);
      g.fill();
    }
  }, { repeat });
}

// == Realistic surfaces ======================================================================
// Each surface is painted from a height field: the colour, a normal map worked out from the
// height (so mortar, board seams and grain catch the light), and a roughness map. Everything
// tiles, so a texture can repeat across a whole wall. Idea from golden-line's baked textures.

// Smooth value noise that wraps every `period` cells.
function valueNoise(seed) {
  const r = rng(seed);
  const N = 256, perm = new Uint8Array(512), val = new Float32Array(N);
  for (let i = 0; i < N; i++) { perm[i] = i; val[i] = r(); }
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [perm[i], perm[j]] = [perm[j], perm[i]]; }
  for (let i = 0; i < N; i++) perm[i + N] = perm[i];
  const at = (x, y) => val[perm[(perm[x & 255] + y) & 255]];
  const fade = (t) => t * t * (3 - 2 * t);
  return (x, y, period) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = fade(x - xi), fy = fade(y - yi);
    const x0 = ((xi % period) + period) % period, y0 = ((yi % period) + period) % period;
    const x1 = (x0 + 1) % period, y1 = (y0 + 1) % period;
    const a = at(x0, y0), b = at(x1, y0), c = at(x0, y1), d = at(x1, y1);
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
// Layers of noise: big soft blotches plus finer detail. u, v in 0..1; result about 0..1.
function fbm(noise, u, v, cells = 4, oct = 4) {
  let sum = 0, amp = 0.5, norm = 0, c = cells;
  for (let i = 0; i < oct; i++) {
    sum += noise(u * c, v * c, c) * amp; norm += amp; amp *= 0.5; c *= 2;
  }
  return sum / norm;
}
const hex = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };

// How big the baked surfaces are. Everything is baked at half size first: four times less work
// while the game loads. On computers (and with ?q=high) each surface is then baked again at full
// size a little at a time after play starts (upgradeTextures), so the wait is short and the
// picture still ends up sharp. Phones and tablets stay at half size, which also saves memory
// (iPads give a page little to spare).
const QS = new URLSearchParams(globalThis.location?.search || '').get('q');
let SCALE = 0.5;
let FULL_LATER = QS === 'high' || (QS !== 'low' && QS !== 'medium' && !globalThis.matchMedia?.('(pointer: coarse)').matches);
export function setTextureScale(k) { SCALE = k; if (k >= 1) FULL_LATER = false; }
const later = [];          // surfaces waiting to be baked again at full size
/** Bake a few waiting surfaces at full size, for up to `ms` milliseconds. Returns how many wait. */
export function upgradeTextures(ms = 6) {
  const end = performance.now() + ms;
  while (later.length && performance.now() < end) {
    const { full, sample, opts, tex } = later.shift();
    const big = bakeAt(full, 1, sample, opts);
    for (const k of ['map', 'normalMap', 'roughnessMap']) {
      tex[k].dispose();                // a new size needs a new texture on the graphics card
      tex[k].image = big[k].image;
      tex[k].needsUpdate = true;
    }
  }
  return later.length;
}

// Bake one surface. `sample(u, v)` returns { c: [r,g,b] 0..1, h: height 0..1, r: roughness 0..1 }.
// The pictures go straight to the graphics card as raw pixels, with no canvas in between:
// canvases count against a small memory limit on iPhones and iPads.
function bake(full, sample, opts = {}) {
  const tex = bakeAt(full, SCALE, sample, opts);
  if (FULL_LATER && SCALE < 1) later.push({ full, sample, opts, tex });
  return tex;
}
function bakeAt(full, scale, sample, { repeat = [1, 1], bump = 2, aniso = 8 } = {}) {
  const size = Math.max(64, Math.round(full * scale));
  bump *= size / full;                 // the same bumpiness at any size
  const n = size * size;
  const H = new Float32Array(n), col = new Float32Array(n * 3), rough = new Float32Array(n);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      const s = sample(x / size, y / size, (x * full) / size, (y * full) / size);
      H[i] = s.h; rough[i] = s.r;
      col[i * 3] = s.c[0]; col[i * 3 + 1] = s.c[1]; col[i * 3 + 2] = s.c[2];
    }
  }
  const mk = (fill, srgb) => {
    const top = new Uint8Array(n * 4);
    fill(top);
    // Rows go bottom-up in a raw texture, top-down on a canvas: turn them over.
    const d = new Uint8Array(n * 4), row = size * 4;
    for (let y = 0; y < size; y++) d.set(top.subarray(y * row, y * row + row), (size - 1 - y) * row);
    const t = new THREE.DataTexture(d, size, size, THREE.RGBAFormat);
    t.generateMipmaps = true;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.needsUpdate = true;
    t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
    t.anisotropy = aniso;
    return t;
  };
  const to8 = (v) => Math.max(0, Math.min(255, Math.round(v * 255)));
  const map = mk((d) => {
    for (let i = 0; i < n; i++) {
      // linear-ish shading baked into sRGB: gamma back out
      d[i * 4] = to8(Math.pow(col[i * 3], 1 / 2.2)); d[i * 4 + 1] = to8(Math.pow(col[i * 3 + 1], 1 / 2.2));
      d[i * 4 + 2] = to8(Math.pow(col[i * 3 + 2], 1 / 2.2)); d[i * 4 + 3] = 255;
    }
  }, true);
  const normalMap = mk((d) => {
    const w = (x, y) => H[((y + size) % size) * size + ((x + size) % size)];
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (w(x + 1, y) - w(x - 1, y)) * bump, dy = (w(x, y + 1) - w(x, y - 1)) * bump;
        const l = Math.hypot(dx, dy, 1), i = (y * size + x) * 4;
        d[i] = to8((-dx / l) * 0.5 + 0.5); d[i + 1] = to8((dy / l) * 0.5 + 0.5); d[i + 2] = to8((1 / l) * 0.5 + 0.5); d[i + 3] = 255;
      }
    }
  }, false);
  const roughnessMap = mk((d) => {
    for (let i = 0; i < n; i++) { const v = to8(rough[i]); d[i * 4] = v; d[i * 4 + 1] = v; d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
  }, false);
  return { map, normalMap, roughnessMap };
}
const tint = (c, k) => [c[0] * k, c[1] * k, c[2] * k];
const lerp3 = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const lin = (h) => hex(h).map((v) => Math.pow(v, 2.2));

// Painted plaster: almost flat, with a faint trowel texture. One tile is about 2.4 m.
export function plasterPBR(base = '#efe6d8', seed = 1) {
  const nz = valueNoise(seed), nz2 = valueNoise(seed + 7), c = lin(base);
  return bake(256, (u, v) => {
    const big = fbm(nz, u, v, 3, 3), fine = fbm(nz2, u, v, 32, 3);
    return { c: tint(c, 0.95 + big * 0.07 + fine * 0.03), h: big * 0.3 + fine * 0.25, r: 0.85 + fine * 0.1 };
  }, { bump: 1.2 });
}

// A basement's poured concrete floor: mottled grey with darker damp patches, trowel swirls,
// hairline cracks and a saw-cut joint round the edge of each 2.4 m slab.
export function concretePBR(base = '#8e8a82', seed = 31) {
  const nz = valueNoise(seed), nz2 = valueNoise(seed + 5), nz3 = valueNoise(seed + 11), c = lin(base);
  return bake(512, (u, v) => {
    const big = fbm(nz, u, v, 3, 4), mid = fbm(nz2, u, v, 12, 3), fine = fbm(nz3, u, v, 64, 2);
    const damp = Math.max(0, big - 0.55) * 2.2;                     // darker, smoother patches
    const swirl = Math.sin((u * 9 + mid * 2.5) * Math.PI * 2) * 0.5 + 0.5;
    const crack = big > 0.62 && Math.abs(fbm(nz2, u + 0.3, v, 5, 3) - 0.5) < 0.003 + fine * 0.002; // a few hairline cracks
    const edge = Math.min(u, 1 - u, v, 1 - v) * 512 < 2.2;           // the saw-cut joint
    let k = 0.9 + big * 0.12 + mid * 0.05 + fine * 0.06 + swirl * 0.02 - damp * 0.22;
    if (crack) k *= 0.82;
    if (edge) k *= 0.55;
    return { c: tint(c, k), h: edge || crack ? 0 : 0.5 + fine * 0.2 + mid * 0.1, r: 0.88 - damp * 0.3 + fine * 0.06 };
  }, { bump: 1.6 });
}

// Oak boards: long planks with grain running along them, seams and a satin finish.
// One tile is 2.4 m; `rows` boards across it.
export function woodFloorPBR(base = '#a87a50', { rows = 14, seed = 3, repeat = [1, 1], dark = 0.75 } = {}) {
  const r = rng(seed), nz = valueNoise(seed + 1), grain = valueNoise(seed + 2), c0 = lin(base);
  // each row has its own board joints and colours
  const rowInfo = [];
  for (let i = 0; i < rows; i++) {
    const joints = [];
    let x = r();
    while (joints.length < 3) { joints.push(x % 1); x += 0.3 + r() * 0.35; }
    joints.sort((a, b) => a - b);
    rowInfo.push({ joints, tones: [0, 1, 2, 3].map(() => 0.84 + r() * 0.26), hue: [0, 1, 2, 3].map(() => r()) });
  }
  return bake(512, (u, v) => {
    const fr = v * rows, row = Math.min(rows - 1, Math.floor(fr)), fv = fr - row;
    const info = rowInfo[row];
    let b = info.joints.findIndex((j) => u < j);
    if (b < 0) b = 0;
    const prev = info.joints[(b + info.joints.length - 1) % info.joints.length];
    const toJoint = Math.min(Math.abs(u - info.joints[b]), Math.abs(u - prev), 1 - Math.abs(u - prev));
    const seam = Math.min(fv, 1 - fv) * (2.4 / rows) * 100;   // cm to the long seam
    const butt = toJoint * 240;                               // cm to the end joint
    const gap = Math.min(seam, butt);
    const g1 = grain(u * 6 + row * 13.7, v * 220 + nz(u * 4, v * 4, 4) * 30, 256);
    const g2 = fbm(nz, u + row * 0.37, v, 8, 4);
    let tone = info.tones[b] * (0.88 + g2 * 0.24) * (0.92 + g1 * 0.14);
    const c = lerp3(c0, tint(c0, dark), info.hue[b] * 0.6 + (1 - g1) * 0.25);
    const edge = gap < 0.2 ? 0.55 : gap < 0.5 ? 0.85 : 1;
    tone *= edge;
    return { c: tint(c, tone), h: (gap < 0.25 ? 0 : 0.6) + g1 * 0.08 - (1 - Math.min(1, gap / 1.2)) * 0.2, r: 0.5 + g2 * 0.2 + (gap < 0.25 ? 0.3 : 0) };
  }, { repeat, bump: 3 });
}

// Square tiles with recessed grout (kitchen and bathroom floors, splashbacks).
export function tilePBR(base = '#e4ded2', grout = '#b8b0a2', { tiles = 8, seed = 4, repeat = [1, 1], brick = false, aspect = 1 } = {}) {
  const r = rng(seed), nz = valueNoise(seed), c0 = lin(base), cg = lin(grout);
  const tone = Array.from({ length: tiles * tiles * 2 }, () => 0.93 + r() * 0.12);
  return bake(512, (u, v) => {
    const rowsN = tiles * aspect;
    const fy = v * rowsN, ry = Math.floor(fy);
    const fx = u * tiles + (brick && ry % 2 ? 0.5 : 0), rx = Math.floor(fx);
    const dx = Math.min(fx - rx, 1 - (fx - rx)) / tiles, dy = Math.min(fy - ry, 1 - (fy - ry)) / rowsN;
    const d = Math.min(dx, dy) * 512;                         // pixels to the grout line
    const n = fbm(nz, u, v, 16, 3);
    if (d < 1.6) return { c: tint(cg, 0.9 + n * 0.2), h: 0, r: 0.95 };
    const k = tone[(ry * tiles + (rx % tiles)) % tone.length];
    const bevel = Math.min(1, (d - 1.6) / 2.5);
    return { c: tint(c0, k * (0.97 + n * 0.05)), h: 0.4 + bevel * 0.6, r: 0.18 + n * 0.12 };
  }, { repeat, bump: 3 });
}

// Brick with recessed mortar, a tone per brick, speckle and soft edges.
export function brickPBR(base = '#9c5a43', mortar = '#c9bca6', { rows = 16, seed = 5, repeat = [1, 1] } = {}) {
  const r = rng(seed), nz = valueNoise(seed), sp = valueNoise(seed + 3), c0 = lin(base), cm = lin(mortar);
  const perRow = 4;
  const tones = Array.from({ length: rows * perRow * 2 }, () => [0.7 + r() * 0.45, r()]);
  return bake(512, (u, v) => {
    const fy = v * rows, ry = Math.floor(fy);
    const fx = u * perRow + (ry % 2) * 0.5, rx = Math.floor(fx);
    const dx = Math.min(fx - rx, 1 - (fx - rx)) / perRow, dy = Math.min(fy - ry, 1 - (fy - ry)) / rows;
    const d = Math.min(dx, dy) * 512;
    const n = fbm(nz, u, v, 8, 4), s = sp(u * 180, v * 180, 180);
    if (d < 2.2) return { c: tint(cm, 0.85 + n * 0.25), h: 0.05 + n * 0.1, r: 0.95 };
    const [k, h] = tones[(ry * perRow + (rx % perRow)) % tones.length];
    const c = lerp3(c0, lin('#6e3a2c'), h * 0.5 + (s > 0.8 ? 0.4 : 0));
    const round = Math.min(1, (d - 2.2) / 3);
    return { c: tint(c, k * (0.88 + n * 0.24) * (0.8 + round * 0.2)), h: 0.5 + round * 0.4 + n * 0.1, r: 0.85 + n * 0.1 };
  }, { repeat, bump: 3 });
}

// Woven fabric for the sofa, chairs and blankets.
export function fabricPBR(base = '#7d8590', seed = 6) {
  const nz = valueNoise(seed), c0 = lin(base);
  return bake(256, (u, v, x, y) => {
    const weave = ((x >> 1) + (y >> 1)) % 2 ? 0.8 : 1;
    const n = fbm(nz, u, v, 6, 3);
    return { c: tint(c0, (0.9 + n * 0.15) * (0.94 + weave * 0.06)), h: weave * 0.5 + n * 0.3, r: 0.95 };
  }, { bump: 1.5 });
}

// Painted wood or veneer for furniture: soft grain.
export function woodPBR(base = '#8a5a3a', seed = 8) {
  const nz = valueNoise(seed), gr = valueNoise(seed + 1), c0 = lin(base);
  return bake(256, (u, v) => {
    const g = gr(u * 4, v * 90 + nz(u * 3, v * 3, 3) * 18, 90);
    const n = fbm(nz, u, v, 4, 3);
    return { c: tint(lerp3(c0, tint(c0, 0.7), g * 0.5), 0.9 + n * 0.2), h: g * 0.3, r: 0.45 + n * 0.15 };
  }, { bump: 1 });
}

// Lawn seen from above: mixed greens, some dry patches, tiny blades.
export function lawnPBR(repeat = [40, 40]) {
  const nz = valueNoise(31), nb = valueNoise(32), c1 = lin('#5d7f3a'), c2 = lin('#7f9548'), c3 = lin('#9a8f5a');
  return bake(512, (u, v) => {
    const big = fbm(nz, u, v, 4, 4), blade = nb(u * 256, v * 256, 256);
    let c = lerp3(c1, c2, big);
    if (big > 0.62) c = lerp3(c, c3, (big - 0.62) * 2.2);
    return { c: tint(c, 0.72 + blade * 0.22), h: blade, r: 0.95 };
  }, { repeat, bump: 1.5 });
}

// Tree bark: vertical ridges. Pale and patchy for sycamores.
export function barkPBR(base = '#5a4636', { patchy = false, seed = 12 } = {}) {
  const nz = valueNoise(seed), rd = valueNoise(seed + 1), c0 = lin(base);
  return bake(256, (u, v) => {
    const ridge = rd(u * 24, v * 4 + nz(u * 8, v * 2, 8) * 2, 24);
    const n = fbm(nz, u, v, 4, 4);
    let c = tint(c0, 0.7 + ridge * 0.4);
    if (patchy) c = lerp3(c, lin(n > 0.55 ? '#e8e2d0' : '#8a8466'), Math.abs(n - 0.5) * 1.6);
    return { c, h: ridge * (patchy ? 0.3 : 1), r: 0.95 };
  }, { bump: 3 });
}

// Leaves for the tree cards: clusters of leaves on a clear background, drawn in light neutral
// green so each tree can tint them. `kind` is 'broad' (round leaves), 'maple' or 'needle'.
export function foliage(kind = 'broad', seed = 41) {
  const S = 256;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const r = rng(seed);
  if (kind === 'needle') {
    // a fir sprig: a twig with rows of needles, drooping a little
    for (let k = 0; k < 3; k++) {
      const x0 = S * (0.2 + k * 0.3), y0 = S * 0.98;
      g.strokeStyle = '#5b4a35'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + (r() - 0.5) * 40, S * 0.5, x0 + (r() - 0.5) * 30, S * 0.04); g.stroke();
      for (let t = 0.04; t < 0.96; t += 0.012) {
        const y = y0 - t * S * 0.94, x = x0 + Math.sin(t * 3) * 6;
        const len = 10 + (1 - Math.abs(t - 0.5) * 1.4) * 16;
        for (const s of [-1, 1]) {
          const l = 70 + r() * 70;
          g.strokeStyle = `rgb(${l},${l + 40 + r() * 30},${l - 10})`;
          g.lineWidth = 1.6;
          g.beginPath(); g.moveTo(x, y); g.lineTo(x + s * len * (0.7 + r() * 0.4), y + 4 + r() * 6); g.stroke();
        }
      }
    }
  } else {
    // a spray of leaves, darker inside, lighter at the edges
    const n = kind === 'maple' ? 70 : 110;
    for (let i = 0; i < n; i++) {
      const a = r() * Math.PI * 2, d = Math.sqrt(r()) * S * 0.4;
      const x = S / 2 + Math.cos(a) * d, y = S / 2 + Math.sin(a) * d;
      const sz = (kind === 'maple' ? 16 : 11) + r() * 8;
      const l = 120 + (d / (S * 0.4)) * 80 + r() * 40;
      g.fillStyle = `rgb(${l * 0.82},${l},${l * 0.68})`;
      g.save(); g.translate(x, y); g.rotate(a + (r() - 0.5));
      if (kind === 'maple') {
        g.beginPath();
        for (let k = 0; k < 10; k++) {
          const aa = (k / 10) * Math.PI * 2, rr = k % 2 ? sz * 0.45 : sz;
          g.lineTo(Math.cos(aa) * rr, Math.sin(aa) * rr);
        }
        g.closePath(); g.fill();
      } else {
        g.beginPath(); g.ellipse(0, 0, sz, sz * 0.55, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = `rgba(60,70,40,0.35)`; g.lineWidth = 1;
        g.beginPath(); g.moveTo(-sz, 0); g.lineTo(sz, 0); g.stroke();
      }
      g.restore();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// A soft, over-bright view through a window: sky over blurred trees.
export function outsideView() {
  return paint(128, 128, (g) => {
    const gr = g.createLinearGradient(0, 0, 0, 128);
    gr.addColorStop(0, '#cfe3f5'); gr.addColorStop(0.55, '#f7ecd6'); gr.addColorStop(1, '#e9dcbd');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    g.filter = 'blur(6px)';
    const r = rng(19);
    for (let i = 0; i < 14; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(120,145,90,0.55)' : 'rgba(150,165,105,0.5)';
      g.beginPath(); g.ellipse(r() * 128, 60 + r() * 50, 18 + r() * 20, 14 + r() * 18, 0, 0, Math.PI * 2); g.fill();
    }
    g.filter = 'none';
  });
}

// Blades of grass for the tufts on the lawn.
export function grassBlades() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const r = rng(77);
  for (let i = 0; i < 26; i++) {
    const x = 6 + r() * 52, lean = (r() - 0.5) * 22, h = 30 + r() * 32;
    const l = 150 + r() * 90;
    g.strokeStyle = `rgb(${l * 0.8},${l},${l * 0.6})`;
    g.lineWidth = 1.5 + r() * 1.5;
    g.beginPath(); g.moveTo(x, 64); g.quadraticCurveTo(x + lean * 0.3, 64 - h * 0.6, x + lean, 64 - h); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// Printed wallpaper on paper: a matte ground with a satin pattern that catches the light, a faint
// paper texture and soft blotches. One tile is about 1.2 m. `kind`: damask, stripes, leaves, stars, plain.
export function wallpaperPBR(base = '#7d8b6a', ink = '#8d9a78', kind = 'damask', seed = 21) {
  const nz = valueNoise(seed), fib = valueNoise(seed + 1), c0 = lin(base), ci = lin(ink);
  const S = 256;
  const motif = (u, v) => {
    if (kind === 'plain') return 0;
    if (kind === 'stripes') {
      const x = (u * 6) % 1;
      return (x > 0.08 && x < 0.3 ? 1 : 0) + (Math.abs(x - 0.55) < 0.018 ? 0.8 : 0);
    }
    // a staggered grid of motifs (4 across, 4 down per tile)
    const n = 4, gy = v * n, ry = Math.floor(gy), gx = u * n + (ry % 2 ? 0.5 : 0), rx = Math.floor(gx);
    const x = gx - rx - 0.5, y = gy - ry - 0.5;
    if (kind === 'stars') {
      const a = Math.atan2(y, x), rr = Math.hypot(x, y);
      const edge = 0.11 + 0.06 * Math.cos(a * 5 + 1.57);
      return rr < edge * 0.9 ? 1 : 0;
    }
    if (kind === 'leaves') {
      // a sprig: two leaves on a curved stem
      let m = 0;
      for (const s of [-1, 1]) {
        const lx = (x - s * 0.1) * Math.cos(s * 0.7) - (y + 0.05) * Math.sin(s * 0.7);
        const ly = (x - s * 0.1) * Math.sin(s * 0.7) + (y + 0.05) * Math.cos(s * 0.7);
        if ((lx / 0.16) ** 2 + (ly / 0.07) ** 2 < 1) m = 1;
      }
      if (Math.abs(x - Math.sin(y * 6) * 0.03) < 0.012 && y > -0.05 && y < 0.3) m = 1;
      return m;
    }
    // damask: a mirrored ogee-ish medallion with an outline
    const ax = Math.abs(x);
    const body = (ax / 0.22) ** 2 + ((y + 0.02) / 0.34) ** 2;
    const lobe = ((ax - 0.13) / 0.09) ** 2 + ((y + 0.18) / 0.08) ** 2;
    const top = (ax / 0.05) ** 2 + ((y - 0.33) / 0.09) ** 2;
    const inner = (ax / 0.11) ** 2 + ((y + 0.02) / 0.2) ** 2;
    const ring = body < 1 && body > 0.78;
    return ring || inner < 1 || lobe < 1 || top < 1 ? 1 : body < 1 ? 0.25 : 0;
  };
  return bake(S, (u, v) => {
    const m = motif(u, v);
    const big = fbm(nz, u, v, 3, 3), f = fib(u * 96, v * 96, 96);
    const c = lerp3(c0, ci, m);
    return { c: tint(c, (0.94 + big * 0.08) * (0.97 + f * 0.04)), h: m * 0.35 + f * 0.15, r: 0.88 - m * 0.4 + f * 0.05 };
  }, { bump: 1.2 });
}

// Painted wood panelling for the lower walls: raised frames round sunken panels, a moulded top rail.
// One tile is 1.2 m by 1.2 m; panels are 0.6 m wide and the top rail sits at 0.9 m.
export function wainscotPBR(base = '#efe8da', seed = 23) {
  const nz = valueNoise(seed), c0 = lin(base);
  return bake(256, (u, v) => {
    // v = 0 at the floor. Rows of 512 px over 1.2 m.
    const y = (1 - v) * 1.2, x = (u * 1.2) % 0.6;   // (canvas rows run top-down)
    const n = fbm(nz, u, v, 16, 3);
    let h = 0.6, shade = 1;
    if (y > 0.9) { h = 0.2; shade = 0.9; }                     // wall above (hidden by the rail)
    else if (y > 0.82) { h = 0.9 + Math.sin(((y - 0.82) / 0.08) * Math.PI) * 0.1; shade = 1.02; }   // rail
    else {
      const inX = Math.min(x - 0.08, 0.52 - x), inY = Math.min(y - 0.16, 0.74 - y);
      const d = Math.min(inX, inY);
      if (d > 0.03) { h = 0.35; shade = 0.97; }                // the sunken panel
      else if (d > 0) { h = 0.35 + (0.03 - d) * 8; shade = 0.93 + d * 2; }   // its bevel
    }
    return { c: tint(c0, shade * (0.97 + n * 0.05)), h, r: 0.45 + n * 0.1 };
  }, { bump: 4 });
}

// A woven carpet: a field of small repeating flowers, a medallion in the middle, a patterned border
// and a fringe of pile at the edge. One picture covers the whole carpet.
export function carpetPBR(field = '#7a2e2a', border = '#e8d9b8', accent = '#2f3f52', seed = 27) {
  const nz = valueNoise(seed), pile = valueNoise(seed + 1);
  const cf = lin(field), cb = lin(border), ca = lin(accent);
  return bake(512, (u, v) => {
    const x = u - 0.5, y = v - 0.5;
    const edge = Math.min(0.5 - Math.abs(x), 0.5 - Math.abs(y));
    let c = cf, h = 0.5;
    if (edge < 0.012) { c = tint(cb, 0.8); h = 0.2; }                         // the binding
    else if (edge < 0.075) {
      // border: a band of the light colour with a running vine of the accent
      c = cb;
      const along = Math.abs(x) > Math.abs(y) ? y : x;
      const inB = (edge - 0.012) / 0.063;
      if (Math.abs(inB - 0.5 + Math.sin(along * 60) * 0.25) < 0.12) c = ca;
      if (inB < 0.1 || inB > 0.9) c = tint(ca, 0.9);
    } else {
      // field with little four-petal flowers
      const gx = u * 18, gy = v * 18, fx = gx - Math.floor(gx) - 0.5, fy = gy - Math.floor(gy) - 0.5;
      const a = Math.atan2(fy, fx), rr = Math.hypot(fx, fy);
      if (rr < 0.18 + 0.08 * Math.cos(a * 4)) c = lerp3(cf, cb, 0.55);
      if (rr < 0.06) c = ca;
      // the medallion: rings and a star in the middle
      const m = Math.hypot(x * 1.4, y * 1.9);
      const star = 0.16 + 0.04 * Math.cos(Math.atan2(y, x) * 8);
      if (m < star) c = m < 0.07 ? cb : ca;
      else if (Math.abs(m - star - 0.03) < 0.012) c = cb;
      // corner pieces
      const cx = Math.abs(x) - 0.36, cy = Math.abs(y) - 0.36;
      if (cx > 0 && cy > 0 && cx + cy < 0.1) c = ca;
    }
    const n = fbm(nz, u, v, 6, 3), p = pile(u * 256, v * 256, 256);
    return { c: tint(c, (0.86 + n * 0.16) * (0.92 + p * 0.12)), h: h + p * 0.4, r: 0.95 };
  }, { bump: 1.5 });
}

// A clipped hedge, seen up close: layers of small leaves with dark gaps between, the outer leaves
// catching the light. Tiles about every 1.2 m.
export function hedgePBR(seed = 51) {
  const big = valueNoise(seed), l1 = valueNoise(seed + 1), l2 = valueNoise(seed + 2);
  const deep = lin('#14240f'), mid = lin('#355a26'), tip = lin('#6f9443'), dry = lin('#8a8a48');
  return bake(512, (u, v) => {
    const b = fbm(big, u, v, 3, 3);
    const a = l1(u * 26, v * 26, 26), c = l2(u * 46 + 0.5, v * 46 + 0.5, 46);
    const leaf = Math.max(a, c * 0.92);
    const h = Math.pow(leaf, 2.2);
    let col = lerp3(deep, mid, Math.min(1, h * 1.8));
    if (h > 0.45) col = lerp3(col, tip, (h - 0.45) * 1.6);
    if (b > 0.68) col = lerp3(col, dry, (b - 0.68) * 1.2);
    return { c: tint(col, 0.75 + b * 0.4), h, r: 0.7 + (1 - h) * 0.25 };
  }, { bump: 3.5 });
}

// A playground path: packed sandy gravel with small pebbles and a few wood chips.
export function gravelPBR(seed = 61) {
  const big = valueNoise(seed), peb = valueNoise(seed + 1), fine = valueNoise(seed + 2);
  const sand = lin('#c9b48a'), dark = lin('#8f7d5e'), stone = lin('#d9d2c4'), chip = lin('#9a6a3e');
  return bake(512, (u, v) => {
    const b = fbm(big, u, v, 4, 4);
    const p = peb(u * 80, v * 80, 80), f = fine(u * 160, v * 160, 160);
    let col = lerp3(sand, dark, b * 0.7);
    let h = f * 0.3;
    if (p > 0.74) { col = lerp3(col, stone, Math.min(0.55, (p - 0.74) * 3)); h = 0.3 + (p - 0.74) * 2.5; }
    else if (p < 0.12) { col = lerp3(col, chip, (0.12 - p) * 6); h = 0.25; }
    return { c: tint(col, 0.85 + f * 0.2), h, r: 0.92 - (p > 0.72 ? 0.2 : 0) };
  }, { bump: 3 });
}

// A street, painted: worn asphalt with a dashed yellow centre line and white edge lines.
// u runs across the road (0..1 = kerb to kerb), v along it; one tile is one dash and gap.
export function asphaltPBR(seed = 71) {
  const big = valueNoise(seed), grit = valueNoise(seed + 1), crack = valueNoise(seed + 2);
  const tar = lin('#3c3e42'), worn = lin('#5a5b5e'), yel = lin('#e2b43a'), wht = lin('#e8e6df');
  return bake(512, (u, v) => {
    const b = fbm(big, u, v, 4, 4), g = grit(u * 200, v * 200, 200);
    let c = lerp3(tar, worn, b * 0.8 + g * 0.2);
    let h = g * 0.5, r = 0.82 + g * 0.1;
    const ck = crack(u * 12, v * 12, 12);
    if (Math.abs(ck - 0.5) < 0.012) { c = tint(c, 0.6); h = 0; }
    // paint: worn a little where wheels run
    const wear = 0.75 + fbm(big, u * 3 + 0.3, v * 3, 4, 3) * 0.35;
    const line = (on, col) => { if (on) { c = lerp3(c, col, Math.min(1, wear) * (0.8 + g * 0.2)); h = 0.65; r = 0.6; } };
    line(Math.abs(u - 0.5) < 0.009 && v % 1 < 0.55, yel);
    line(Math.abs(u - 0.05) < 0.008 || Math.abs(u - 0.95) < 0.008, wht);
    return { c, h, r };
  }, { bump: 2 });
}
