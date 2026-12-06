// Level 11: Sirens, 3:45 pm, the public library on the way home, where the computer games are. A
// rhythm game: the game music pulls Jinu back to the screens, and Minu has to keep the beat to walk him
// out of the door. Every note hit is a step toward the door; every miss, a step back.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, THREE, animateKid, mat, audio, clamp } from '../kit/kit.js';

const LANES = [['◀', '#ff6a5a', 'ArrowLeft'], ['▼', '#5ab0ff', 'ArrowDown'], ['▲', '#8fe07a', 'ArrowUp'], ['▶', '#ffd23f', 'ArrowRight']];
const SONG = [60, 64, 67, 72, 67, 64, 62, 65, 69, 74, 69, 65, 64, 67, 71, 76, 71, 67, 65, 69, 72, 77, 72, 69];
const SPEED = 6.5, HIT_Z = 0.6, START_Z = -13;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);

level({
  n: 11,
  intro: 'On the way home the brothers stop at the library, and Jinu is glued to the computer games. Keep the beat to pull him away from the music and out the door!',
  how: ['Notes slide down four lanes. Tap the matching button when a note reaches the line.', 'On a computer: the arrow keys (or D F J K).', 'Each hit is a step toward the door. A miss is a step back.'],
  stick: false, a: null, music: false,
  setup(k) {
    const { scene, camera } = k;
    k.light({ sky: '#2a2f4a', sun: 1.2, sunColor: '#c8d0ff', dir: [2, 10, 6], hemi: 0.8, ground: '#3a3050' });
    scene.add(box(30, 0.2, 30, '#5a4a6a', [0, -0.1, 0]));
    scene.add(box(30, 8, 0.2, '#3a3452', [0, 4, -14]));
    // computers along the back wall, glowing with games
    const screens = [];
    for (let i = 0; i < 6; i++) {
      const x = -7.5 + i * 3;
      scene.add(box(2.4, 0.1, 1, '#8a6a4a', [x, 1, -12.6]));
      const scr = box(1.6, 1, 0.1, mat(['#ff6a5a', '#5ab0ff', '#8fe07a', '#ffd23f', '#c77dff', '#ff9ec7'][i], { emissive: ['#ff6a5a', '#5ab0ff', '#8fe07a', '#ffd23f', '#c77dff', '#ff9ec7'][i], glow: 1.4 }), [x, 1.7, -12.9], { shadow: false });
      scene.add(scr); screens.push(scr);
    }
    // the door, with the afternoon outside
    const door = box(2, 3, 0.2, mat('#fff3d0', { emissive: '#fff3d0', glow: 1.2 }), [9, 1.5, 4], { shadow: false });
    door.rotation.y = -Math.PI / 2;
    scene.add(door);
    // the four lanes
    LANES.forEach(([, c], i) => {
      scene.add(box(1.1, 0.04, 16, mat(c, { opacity: 0.25 }), [-2.4 + i * 1.6, 0.03, -4], { shadow: false }));
      scene.add(box(1.3, 0.06, 0.15, mat(c, { emissive: c, glow: 1.5 }), [-2.4 + i * 1.6, 0.06, HIT_Z], { shadow: false }));
    });
    const minu = cast.minu(), jinu = cast.jinu();
    scene.add(minu, jinu);
    const gem = new THREE.OctahedronGeometry(0.42);
    const notes = [];
    // the lane buttons
    const padEl = document.createElement('div');
    padEl.className = 'kchoices';
    padEl.style.flexWrap = 'nowrap';
    LANES.forEach(([sym, c], i) => {
      const b = document.createElement('button');
      b.textContent = sym; b.style.background = c; b.style.color = '#1f2340'; b.style.flex = '1 1 0'; b.style.minWidth = '0'; b.style.minHeight = '84px';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(i); });
      padEl.append(b);
    });
    document.getElementById('khud').append(padEl);
    const bar = document.createElement('div');
    bar.className = 'kbar';
    bar.innerHTML = '<i></i>';
    document.getElementById('khud').append(bar);
    const KEYS = { ArrowLeft: 0, KeyD: 0, ArrowDown: 1, KeyF: 1, ArrowUp: 2, KeyJ: 2, ArrowRight: 3, KeyK: 3 };
    window.addEventListener('keydown', (e) => { if (e.code in KEYS && !e.repeat) { e.preventDefault(); hit(KEYS[e.code]); } });

    let progress, beatT, songI, streak, hits, misses;
    function hit(lane) {
      if (k.mode() !== 'play') return;
      padEl.children[lane].animate([{ transform: 'translateY(4px)' }, { transform: 'none' }], 150);
      let best = null;
      for (const n of notes) if (n.lane === lane && !n.done && Math.abs(n.z - HIT_Z) < 0.75 && (!best || Math.abs(n.z - HIT_Z) < Math.abs(best.z - HIT_Z))) best = n;
      if (best) {
        best.done = true; scene.remove(best.m);
        audio.piano(midi(best.pitch));
        progress += 0.045; streak++; hits++;
        if (streak % 8 === 0) k.big(`${streak} in a row!`, 1);
      } else { k.play('tap'); }
    }
    function reset() {
      for (const n of notes) scene.remove(n.m);
      notes.length = 0; progress = 0.2; beatT = 1.5; songI = 0; streak = 0; hits = 0; misses = 0;
      k.goal('Keep the beat: get Jinu out the door!');
    }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (run) {
          beatT -= dt;
          if (beatT <= 0) {
            beatT = songI % 4 === 3 ? 0.7 : 0.45 - Math.min(0.15, progress * 0.15);
            const lane = (songI * 7 + (songI >> 2)) % 4;
            const m = new THREE.Mesh(gem, mat(LANES[lane][1], { emissive: LANES[lane][1], glow: 1.2 }));
            scene.add(m);
            notes.push({ m, lane, z: START_Z, pitch: SONG[songI % SONG.length], done: false });
            songI++;
          }
          for (let i = notes.length - 1; i >= 0; i--) {
            const n = notes[i];
            n.z += SPEED * dt;
            if (!n.done && n.z > HIT_Z + 0.75) { n.done = true; progress -= 0.05; streak = 0; misses++; k.play('blip'); }
            if (n.done || n.z > HIT_Z + 2) { if (!n.done || n.z > HIT_Z + 2) scene.remove(n.m); if (n.z > HIT_Z + 2 || n.done) notes.splice(i, 1); }
          }
          progress = clamp(progress, 0, 1);
          if (progress >= 1) { k.remember({ level11: { hits, misses } }); k.win('Minu kept the beat, and Jinu followed him right out of the door. The game music fades behind them.', 'Out the door!'); }
          if (progress <= 0) { k.say('Jinu: "Just one more game!" Keep going, Minu!', 2); progress = 0.1; }
          k.score(`${hits} ♪`);
        }
        for (const n of notes) { n.m.position.set(-2.4 + n.lane * 1.6, 0.5, n.z); n.m.rotation.y = t * 3; }
        bar.firstChild.style.width = `${(progress || 0) * 100}%`;
        // Jinu goes from the screens to the door with the progress; Minu leads the way
        const p = progress || 0;
        const jx = -3 + p * 11, jz = -11 + p * 15;
        jinu.position.lerp(new THREE.Vector3(jx, 0, jz), Math.min(1, dt * 3));
        jinu.rotation.y = Math.atan2(9 - jinu.position.x, 4 - jinu.position.z) * (p > 0.5 ? 1 : 0) + (p > 0.5 ? 0 : Math.PI);
        minu.position.set(jinu.position.x + 1.2, 0, jinu.position.z + 0.8);
        minu.rotation.y = Math.atan2(9 - minu.position.x, 4 - minu.position.z);
        animateKid(jinu, dt, true, null, t, { speed: 1.4 });
        animateKid(minu, dt, false, null, t);
        screens.forEach((s, i) => { s.material.emissiveIntensity = 1 + Math.sin(t * 8 + i) * 0.5; });
        const portrait = camera.aspect < 1;
        camera.position.set(0, portrait ? 8 : 5.5, portrait ? 12 : 9);
        camera.lookAt(0, 0.5, -3);
      },
    };
  },
});
