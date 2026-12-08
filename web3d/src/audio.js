// Placeholder sounds and a little morning tune, made with Web Audio in code.
import { soundCaption } from './captions.js';
import { soundPoints } from './points.js';

let ctx = null;
let master = null;
let musicGain = null;
let musicTimer = null;
let muted = false;

export function unlock() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = tuneVolume;
    musicGain.connect(master);
  }
  if (ctx.state === 'suspended') ctx.resume();
}

// Muted is remembered on this device, so it stays off from level to level and next time.
try { muted = localStorage.getItem('odyssey-muted') === '1'; } catch { /* fine */ }
const muteListeners = new Set();
export function onMute(fn) { muteListeners.add(fn); }
export function setMuted(m) {
  muted = m;
  if (master) master.gain.value = m ? 0 : 0.5;
  try { localStorage.setItem('odyssey-muted', m ? '1' : '0'); } catch { /* fine */ }
  for (const fn of muteListeners) fn(m);
}
export const isMuted = () => muted;

function tone(freq, start, dur, { type = 'square', vol = 0.25, slide = 0, out = master } = {}) {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, start);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(vol, start + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  o.connect(g).connect(out);
  o.start(start);
  o.stop(start + dur + 0.02);
}

function noise(start, dur, vol = 0.2) {
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource();
  const g = ctx.createGain();
  g.gain.value = vol;
  s.buffer = buf;
  s.connect(g).connect(master);
  s.start(start);
}

const SOUNDS = {
  blip: (t) => { tone(880, t, 0.08); tone(1320, t + 0.08, 0.1); },
  pick: (t) => { tone(520, t, 0.07, { type: 'triangle', vol: 0.35 }); tone(780, t + 0.06, 0.09, { type: 'triangle', vol: 0.35 }); },
  drop: (t) => tone(300, t, 0.15, { type: 'triangle', slide: -150, vol: 0.35 }),
  bounce: (t) => tone(260, t, 0.12, { type: 'sine', slide: 420, vol: 0.35 }),
  splash: (t) => { noise(t, 0.35, 0.2); tone(500, t, 0.2, { type: 'sine', vol: 0.15, slide: -300 }); },
  flush: (t) => { noise(t, 0.9, 0.22); tone(300, t, 0.6, { type: 'sine', vol: 0.12, slide: -200 }); },
  hum: (t) => { tone(110, t, 1.2, { type: 'sawtooth', vol: 0.05 }); tone(220, t, 1.2, { type: 'sine', vol: 0.05 }); },
  ding: (t) => { tone(1568, t, 0.5, { type: 'sine', vol: 0.3 }); tone(3136, t, 0.3, { type: 'sine', vol: 0.08 }); },
  click: (t) => { tone(1800, t, 0.02, { type: 'square', vol: 0.15 }); noise(t, 0.02, 0.1); },
  clang: (t) => { [523, 740, 988].forEach((f, i) => tone(f, t + i * 0.05, 0.25, { type: 'square', vol: 0.12, slide: -60 })); noise(t, 0.12, 0.15); },
  whoosh: (t) => noise(t, 0.18, 0.12),
  flutter: (t) => { noise(t, 0.5, 0.07); tone(700, t, 0.45, { type: 'sine', slide: -450, vol: 0.12 }); },
  pack: (t) => { tone(660, t, 0.08, { type: 'triangle' }); tone(990, t + 0.07, 0.12, { type: 'triangle' }); noise(t, 0.08, 0.08); },
  pour: (t) => { for (let i = 0; i < 4; i++) tone(400 + i * 90, t + i * 0.07, 0.09, { type: 'sine', vol: 0.3 }); },
  deliver: (t) => [523, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.08, 0.14, { type: 'triangle', vol: 0.3 })),
  wrong: (t) => { tone(220, t, 0.14, { vol: 0.2 }); tone(180, t + 0.14, 0.2, { vol: 0.2 }); },
  pop: (t) => { tone(200, t, 0.1, { type: 'sine', slide: 600, vol: 0.4 }); noise(t, 0.05, 0.1); },
  honk: (t) => { tone(233, t, 0.35, { type: 'sawtooth', vol: 0.2 }); tone(233, t + 0.45, 0.5, { type: 'sawtooth', vol: 0.2 }); },
  rhino: (t) => { tone(90, t, 0.5, { type: 'sawtooth', slide: 60, vol: 0.25 }); noise(t, 0.6, 0.15); },
  win: (t) => [523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, t + i * 0.12, 0.2, { type: 'triangle', vol: 0.3 })),
  mad: (t) => { for (let i = 0; i < 4; i++) tone(180 - i * 25, t + 0.4 + i * 0.12, 0.14, { type: 'sawtooth', vol: 0.22, slide: -60 }); noise(t + 0.4, 0.5, 0.18); },
  doorbell: (t) => { tone(659, t, 0.5, { type: 'sine', vol: 0.3 }); tone(523, t + 0.45, 0.8, { type: 'sine', vol: 0.3 }); },
  tv: (t) => { noise(t, 0.12, 0.12); [784, 988, 784, 1175, 1319].forEach((f, i) => tone(f, t + 0.15 + i * 0.11, 0.09, { type: 'square', vol: 0.12 })); },
  fridge: (t) => { noise(t, 0.08, 0.25); tone(90, t, 0.15, { type: 'sine', vol: 0.35, slide: -30 }); },
  washer: (t) => { for (let i = 0; i < 12; i++) { tone(70 + (i % 2) * 15, t + i * 0.25, 0.22, { type: 'sawtooth', vol: 0.12 }); noise(t + i * 0.25, 0.1, 0.08); } },
  knock: (t) => { for (let i = 0; i < 3; i++) { tone(140, t + i * 0.13, 0.08, { type: 'square', vol: 0.3, slide: -40 }); noise(t + i * 0.13, 0.04, 0.15); } },
  stairs: (t) => { for (let i = 0; i < 5; i++) tone(300 + i * 60, t + i * 0.12, 0.06, { type: 'triangle', vol: 0.2 }); },
  tap: (t) => tone(1200, t, 0.03, { type: 'sine', vol: 0.12 }),
  jump: (t) => tone(330, t, 0.12, { type: 'sine', slide: 260, vol: 0.18 }),
  land: (t) => { noise(t, 0.06, 0.12); tone(110, t, 0.08, { type: 'sine', slide: -40, vol: 0.25 }); },
  boing: (t) => { tone(180, t, 0.22, { type: 'sine', slide: 420, vol: 0.28 }); tone(360, t + 0.02, 0.18, { type: 'triangle', slide: 300, vol: 0.1 }); },
  step: (t) => noise(t, 0.035, 0.05),
  marble: (t) => { tone(1568, t, 0.12, { type: 'sine', vol: 0.22 }); tone(2093, t + 0.07, 0.25, { type: 'sine', vol: 0.18 }); tone(3136, t + 0.12, 0.2, { type: 'triangle', vol: 0.05 }); },
};

export function play(name) {
  soundCaption(name);           // a caption line at the bottom, even with the sound off
  soundPoints(name);            // good moments give points (points.js)
  if (!ctx || muted || !SOUNDS[name]) return;
  SOUNDS[name](ctx.currentTime + 0.01);
}

// A gentle looping morning tune.
let MELODY = [
  [67, 1], [72, 1], [76, 1], [74, 1], [72, 2], [67, 2],
  [69, 1], [72, 1], [77, 1], [76, 1], [74, 4],
  [67, 1], [72, 1], [76, 1], [79, 1], [77, 2], [76, 1], [74, 1],
  [72, 2], [74, 1], [71, 1], [72, 4],
];
let BASS = [48, 53, 55, 48];
let BEAT = 0.3, LEAD = 'triangle', tuneVolume = 0.18;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

export function music(on) {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  if (!on || !ctx) return;
  musicGain.gain.cancelScheduledValues(ctx.currentTime);
  musicGain.gain.value = tuneVolume;
  const beat = BEAT;
  let next = ctx.currentTime + 0.1;
  const bar = () => {
    let t = next;
    let beats = 0;
    for (const [n, len] of MELODY) {
      if (n) tone(midi(n), t, len * beat * 0.9, { type: LEAD, vol: 0.5, out: musicGain });
      t += len * beat;
      beats += len;
    }
    for (let i = 0; i < beats / 4; i++) {
      tone(midi(BASS[i % 4]), next + i * 4 * beat, 3.6 * beat, { type: 'sine', vol: 0.6, out: musicGain });
    }
    next = t;
  };
  bar();
  musicTimer = setInterval(() => {
    if (ctx.currentTime > next - 2) bar();
  }, 500);
}

// A piano-like note: a few harmonics that ring and fade, brighter at first, a little detuned.
export function piano(freq) {
  if (!ctx || muted) return;
  const t = ctx.currentTime;
  const out = ctx.createGain();
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(Math.min(9000, freq * 9), t);
  lp.frequency.exponentialRampToValueAtTime(Math.max(400, freq * 2), t + 1.2);
  out.gain.setValueAtTime(0.0001, t);
  out.gain.exponentialRampToValueAtTime(0.5, t + 0.006);
  out.gain.exponentialRampToValueAtTime(0.18, t + 0.35);
  out.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
  lp.connect(out).connect(master);
  [[1, 1], [2, 0.45], [3, 0.22], [4, 0.12], [5, 0.06]].forEach(([h, a], i) => {
    for (const det of [-1.5, 1.5]) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = i === 0 ? 'triangle' : 'sine';
      o.frequency.value = freq * h;
      o.detune.value = det + h * 0.6;
      g.gain.value = a * 0.25;
      o.connect(g).connect(lp);
      o.start(t);
      o.stop(t + 2.5);
    }
  });
}

// Other levels bring their own sounds and their own tune (a melody of [midi note, beats], with 0 for
// a rest, and a bass note for every four beats).
export function addSounds(make) {
  Object.assign(SOUNDS, make({ tone: (...a) => tone(...a), noise: (...a) => noise(...a), out: () => master }));
}
/** The sound clock in seconds (null before the first tap unlocks sound), and how late sound reaches the ears. */
export const now = () => (ctx ? ctx.currentTime : null);
export const latency = () => (ctx ? Math.min(0.2, (ctx.outputLatency || 0) + (ctx.baseLatency || 0)) : 0);
export function setTune({ melody, bass, beat = 0.3, lead = 'triangle', volume = 0.18 }) {
  MELODY = melody; BASS = bass; BEAT = beat; LEAD = lead;
  tuneVolume = volume;
}
export function fadeMusic(secs = 3) {
  if (!ctx || !musicGain) return;
  musicGain.gain.setTargetAtTime(0, ctx.currentTime, secs / 3);
}
