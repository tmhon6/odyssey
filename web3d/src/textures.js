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
export function rug() {
  return paint(128, 128, (g) => {
    g.fillStyle = '#c95b7a'; g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#f3c6a5'; g.lineWidth = 6; g.strokeRect(10, 10, 108, 108);
    g.strokeStyle = '#7b2e52'; g.lineWidth = 3; g.strokeRect(22, 22, 84, 84);
    g.fillStyle = '#f3c6a5'; star(g, 64, 64, 18);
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
