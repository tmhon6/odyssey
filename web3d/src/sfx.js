// Sounds and tunes for the afternoon and the night (Levels 12, 17 and 18), made in code.
import * as audio from './audio.js';

audio.addSounds(({ tone, noise }) => ({
  bell: (t) => { for (const k of [0, 0.32]) { tone(1568, t + k, 0.9, { type: 'sine', vol: 0.3 }); tone(2350, t + k, 0.6, { type: 'sine', vol: 0.12 }); } },
  punch: (t) => { tone(160, t, 0.09, { type: 'square', slide: -90, vol: 0.35 }); noise(t, 0.06, 0.25); },
  starpunch: (t) => { tone(220, t, 0.25, { type: 'sawtooth', slide: -150, vol: 0.3 }); noise(t, 0.15, 0.3); [988, 1319, 1568].forEach((f, i) => tone(f, t + 0.08 + i * 0.05, 0.12, { type: 'triangle', vol: 0.2 })); },
  block: (t) => { tone(420, t, 0.05, { type: 'square', vol: 0.15 }); noise(t, 0.04, 0.12); },
  whoosh: (t) => noise(t, 0.25, 0.14),
  stomp: (t) => { for (let i = 0; i < 3; i++) tone(70, t + i * 0.16, 0.1, { type: 'sine', vol: 0.5, slide: -20 }); },
  star: (t) => [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, t + i * 0.05, 0.12, { type: 'triangle', vol: 0.22 })),
  hit: (t) => { tone(300, t, 0.2, { type: 'square', slide: -220, vol: 0.25 }); noise(t, 0.1, 0.2); },
  count: (t) => tone(660, t, 0.1, { type: 'square', vol: 0.18 }),
  lose: (t) => [392, 349, 311, 262].forEach((f, i) => tone(f, t + i * 0.18, 0.25, { type: 'triangle', vol: 0.3 })),
  bark: (t) => { tone(420, t, 0.07, { type: 'sawtooth', slide: -200, vol: 0.25 }); tone(380, t + 0.11, 0.09, { type: 'sawtooth', slide: -180, vol: 0.25 }); },
  wag: (t) => [660, 880, 990].forEach((f, i) => tone(f, t + i * 0.07, 0.08, { type: 'sine', vol: 0.25 })),
  tag: (t) => { tone(784, t, 0.06); tone(1175, t + 0.06, 0.1); },
  select: (t) => { tone(660, t, 0.06, { type: 'triangle', vol: 0.3 }); tone(990, t + 0.05, 0.08, { type: 'triangle', vol: 0.3 }); },
  back: (t) => tone(440, t, 0.08, { type: 'triangle', slide: -120, vol: 0.25 }),
  type: (t) => tone(1800 + Math.random() * 400, t, 0.015, { type: 'square', vol: 0.05 }),
  splash: (t) => { noise(t, 0.35, 0.18); tone(500, t, 0.2, { type: 'sine', slide: -300, vol: 0.15 }); },
  click: (t) => { tone(2400, t, 0.012, { type: 'square', vol: 0.12 }); noise(t, 0.02, 0.1); },
  boom: (t) => { noise(t, 0.9, 0.45); tone(110, t, 0.6, { type: 'sawtooth', slide: -80, vol: 0.35 }); tone(60, t + 0.05, 0.8, { type: 'sine', vol: 0.5 }); },
  shush: (t) => { noise(t, 0.7, 0.08); noise(t + 0.1, 0.5, 0.05); },
  page: (t) => { noise(t, 0.12, 0.06); noise(t + 0.1, 0.08, 0.04); },
  clank: (t) => { tone(190, t, 0.08, { type: 'square', slide: -60, vol: 0.22 }); [1800, 2300, 2050].forEach((f, i) => tone(f, t + 0.03 + i * 0.04, 0.05, { type: 'triangle', vol: 0.07 })); },
  chime: (t) => [784, 988, 1175, 1568].forEach((f, i) => tone(f, t + i * 0.22, 1.4, { type: 'sine', vol: 0.12 })),
}));

// Tunes: [midi note, beats], 0 for a rest.
export const TUNES = {
  // a bouncy bout tune for the park
  bout: {
    beat: 0.16, lead: 'square', volume: 0.1, bass: [45, 45, 48, 50],
    melody: [[69, 1], [0, 1], [69, 1], [72, 1], [74, 2], [72, 1], [69, 1], [67, 1], [69, 1], [0, 2],
      [76, 1], [0, 1], [74, 1], [72, 1], [74, 2], [69, 2], [72, 1], [74, 1], [76, 1], [79, 1], [76, 2], [0, 2]],
  },
  // a slow, warm evening tune for teeth and talking
  night: {
    beat: 0.42, lead: 'sine', volume: 0.16, bass: [48, 45, 41, 43],
    melody: [[64, 2], [67, 1], [72, 1], [71, 2], [67, 2], [65, 2], [69, 1], [72, 1], [71, 4],
      [64, 2], [67, 1], [72, 1], [74, 2], [72, 1], [71, 1], [69, 2], [67, 2], [72, 4]],
  },
  // a music-box lullaby for falling asleep
  lullaby: {
    beat: 0.5, lead: 'sine', volume: 0.2, bass: [48, 43, 45, 41],
    melody: [[72, 1], [76, 1], [79, 2], [77, 1], [76, 1], [74, 2], [72, 1], [74, 1], [76, 1], [72, 1], [71, 4],
      [69, 1], [72, 1], [77, 2], [76, 1], [74, 1], [72, 2], [71, 1], [72, 1], [74, 2], [72, 4]],
  },
};
