// Level 11: Sirens, 3:45 pm, the public library on the way home, where the computer games are. A
// rhythm game: the game music pulls Jinu back to the screens, and Minu keeps the beat to walk him out
// of the door. The song has four parts that get faster. Hits on the beat keep Jinu's attention up;
// misses, taps with nothing to hit and taps on the 🎮 game notes pull it down. If it runs out, Jinu
// sits back down and it's Try again. The rules are in rhythm.js.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, THREE, animateKid, mat, audio, clamp, textPlane } from '../kit/kit.js';
import { addPoints } from '../points.js';
import { buildSong, createRun } from './rhythm.js';

const LANES = [['◀', '#ff6a5a'], ['▼', '#5ab0ff'], ['▲', '#8fe07a'], ['▶', '#ffd23f']];
const SPEED = 6, HIT_Z = 0.6, LEAD = 2.4, LANE_X = (i) => -2.4 + i * 1.6;
const midi = (n) => 440 * 2 ** ((n - 69) / 12);
const SONG = buildSong();
const JUDGE = {
  perfect: ['Perfect!', '#ffe066'], good: ['Good', '#9fe6ff'], miss: ['Miss', '#ff8a7a'],
  stray: ['Off beat!', '#ff8a7a'], lure: ['🎮 Oh no, games!', '#e08aff'], drop: ['Hold it!', '#ff8a7a'], holdDone: ['Held!', '#b9f28c'],
};

// The drum kit, the bass and the game music, made with Web Audio like the other sounds.
let synth = null;
audio.addSounds((s) => { synth = s; return {}; });

level({
  n: 11,
  intro: 'On the way home the brothers stop at the library, and Jinu is glued to the computer games. Keep the beat to pull him away from the game music and out the door!',
  how: [
    'Notes slide down four lanes. Tap the matching button just as a note reaches the line. Long notes: hold the button.',
    'Don\'t tap the purple 🎮 game notes, and don\'t tap when there\'s no note: that pulls Jinu back to the games.',
    'Keep Jinu\'s attention bar up until the song ends. On a computer: the arrow keys (or D F J K).',
    '⭐ Golden notes are Yellowy\'s: hit one for a big boost to Jinu\'s attention.',
  ],
  stick: false, a: null, music: false,
  setup(k) {
    const { scene, camera } = k;
    k.light({ sky: '#2a2f4a', sun: 1.2, sunColor: '#ffd9a8', dir: [-4, 10, 6], hemi: 0.75, ground: '#3a3050' });
    scene.fog = new THREE.Fog('#2a2f4a', 18, 34);
    scene.add(box(30, 0.2, 30, '#5a4636', [0, -0.1, 0]));
    scene.add(box(30, 8, 0.2, '#3a3452', [0, 4, -14]));
    // bookshelves down both sides, full of books (one instanced mesh)
    const books = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.5, 0.36), new THREE.MeshStandardMaterial({ roughness: 0.8 }), 360);
    const m4 = new THREE.Matrix4(), col = new THREE.Color();
    const tones = ['#7a2e2e', '#2e4a7a', '#2f6a4a', '#8a6a2e', '#5a3a6a', '#a04a2e', '#334455', '#6a5a3a'];
    let bi = 0;
    for (const side of [-1, 1]) {
      const x = side * 10.2;
      scene.add(box(0.5, 4.2, 18, '#5a3e2a', [x + side * 0.15, 2.1, -4]));
      for (let shelf = 0; shelf < 4; shelf++) {
        scene.add(box(0.6, 0.06, 18, '#6a4a32', [x, 0.25 + shelf * 1.0, -4], { shadow: false }));
        for (let j = 0; j < 45 && bi < 360; j++, bi++) {
          const h = 0.75 + ((j * 37 + shelf * 11) % 10) / 40;
          m4.makeScale(1, h, 1).setPosition(x - side * 0.05, 0.28 + shelf * 1.0 + 0.25 * h, -12.6 + j * 0.38 + (shelf % 2) * 0.1);
          books.setMatrixAt(bi, m4);
          books.setColorAt(bi, col.set(tones[(j * 5 + shelf * 3) % tones.length]));
        }
      }
    }
    books.count = bi;
    scene.add(books);
    // computers along the back wall, glowing with games
    const SCREEN_COLORS = ['#ff6a5a', '#5ab0ff', '#8fe07a', '#ffd23f', '#c77dff', '#ff9ec7'];
    const screens = [];
    for (let i = 0; i < 6; i++) {
      const x = -7.5 + i * 3;
      scene.add(box(2.4, 0.1, 1, '#8a6a4a', [x, 1, -12.6]));
      scene.add(box(0.1, 1, 0.1, '#6a5a4a', [x - 1, 0.5, -12.4]), box(0.1, 1, 0.1, '#6a5a4a', [x + 1, 0.5, -12.4]));
      const sm = new THREE.MeshStandardMaterial({ color: SCREEN_COLORS[i], emissive: SCREEN_COLORS[i], emissiveIntensity: 1.4 });
      const scr = box(1.6, 1, 0.1, sm, [x, 1.7, -12.9], { shadow: false });
      scene.add(scr); screens.push(scr);
    }
    // the door, with the afternoon outside
    const door = box(2, 3, 0.2, mat('#fff3d0', { emissive: '#fff3d0', glow: 1.2 }), [9, 1.5, 4], { shadow: false });
    door.rotation.y = -Math.PI / 2;
    scene.add(door);
    const exit = textPlane('EXIT', { w: 1.2, h: 0.4, bg: '#2f8a4a', fg: '#ffffff', font: 'bold 120px Trebuchet MS, sans-serif' });
    exit.position.set(8.85, 3.4, 4); exit.rotation.y = -Math.PI / 2;
    scene.add(exit);

    // the four lanes, the hit line, and a ring on each lane that lights up when its button is pressed
    const rings = [];
    LANES.forEach(([, c], i) => {
      scene.add(box(1.1, 0.04, 16, mat(c, { opacity: 0.22 }), [LANE_X(i), 0.03, -4], { shadow: false }));
      scene.add(box(1.3, 0.06, 0.15, mat(c, { emissive: c, glow: 1.5 }), [LANE_X(i), 0.06, HIT_Z], { shadow: false }));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.5, 0.06, 8, 32), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.4 }));
      ring.rotation.x = -Math.PI / 2; ring.position.set(LANE_X(i), 0.1, HIT_Z);
      scene.add(ring); rings.push({ ring, glow: 0 });
    });
    // notes share their shapes and colours
    const gem = new THREE.OctahedronGeometry(0.42);
    const gemMats = LANES.map(([, c]) => mat(c, { emissive: c, glow: 1.2 }));
    const goldMat = mat('#ffd23f', { emissive: '#ffb800', glow: 2.2, metal: 0.4, rough: 0.25 });
    const trailGeo = new THREE.BoxGeometry(0.34, 0.12, 1);
    trailGeo.translate(0, 0, -0.5);   // grows back from the note's head
    const trailMats = LANES.map(([, c]) => mat(c, { emissive: c, glow: 0.8, opacity: 0.7 }));
    const lureGeo = new THREE.DodecahedronGeometry(0.4);
    const lureMat = new THREE.MeshStandardMaterial({ color: '#4a1a5a', emissive: '#c040ff', emissiveIntensity: 0.9, roughness: 0.4 });
    const padTex = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const g = c.getContext('2d'); g.font = '96px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🎮', 64, 70);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const padMat = new THREE.SpriteMaterial({ map: padTex, depthWrite: false });
    // sparks when a note is hit (one instanced mesh, reused)
    const SPARKS = 64;
    const sparks = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), SPARKS);
    sparks.frustumCulled = false;
    const sp = Array.from({ length: SPARKS }, () => ({ life: 0, p: new THREE.Vector3(), v: new THREE.Vector3(), c: new THREE.Color() }));
    let spI = 0;
    const hide = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < SPARKS; i++) { sparks.setMatrixAt(i, hide); sparks.setColorAt(i, col.set('#ffffff')); }
    scene.add(sparks);
    function burst(lane, color, n = 8) {
      for (let j = 0; j < n; j++) {
        const s = sp[spI = (spI + 1) % SPARKS];
        s.life = 0.5; s.p.set(LANE_X(lane), 0.5, HIT_Z);
        const a = Math.random() * Math.PI * 2;
        s.v.set(Math.cos(a) * 2.5, 3 + Math.random() * 2, Math.sin(a) * 1.5);
        s.c.set(color);
      }
    }

    const minu = cast.minu(), jinu = cast.jinu();
    scene.add(minu, jinu);

    // the lane buttons
    const padEl = document.createElement('div');
    padEl.className = 'kchoices';
    padEl.style.flexWrap = 'nowrap';
    LANES.forEach(([sym, c], i) => {
      const b = document.createElement('button');
      b.textContent = sym; b.style.background = c; b.style.color = '#1f2340'; b.style.flex = '1 1 0'; b.style.minWidth = '0'; b.style.minHeight = '84px';
      b.style.touchAction = 'none';
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); press(i, e); });
      for (const ev of ['pointerup', 'pointercancel']) b.addEventListener(ev, (e) => lift(i, e));
      padEl.append(b);
    });
    document.getElementById('khud').append(padEl);
    // Jinu's attention bar
    const bar = document.createElement('div');
    bar.className = 'kbar';
    bar.innerHTML = '<i></i>';
    document.getElementById('khud').append(bar);
    // the word that pops up after each tap (Perfect!, Good, Miss...)
    const judgeEl = document.createElement('div');
    judgeEl.style.cssText = 'position:absolute;left:50%;bottom:calc(132px + var(--safe-b, 0px));transform:translateX(-50%);font-weight:900;font-size:min(7vw,34px);-webkit-text-stroke:2px #1f2340;paint-order:stroke fill;pointer-events:none;white-space:nowrap;text-align:center;';
    document.getElementById('khud').append(judgeEl);
    function showJudge(kind, early) {
      const [word, color] = JUDGE[kind];
      judgeEl.innerHTML = word + (kind === 'good' || kind === 'miss' ? `<div style="font-size:0.45em">${early ? 'a bit early' : 'a bit late'}</div>` : '');
      judgeEl.style.color = color;
      judgeEl.animate([{ transform: 'translateX(-50%) scale(1.3)', opacity: 1 }, { transform: 'translateX(-50%) scale(1)', opacity: 1, offset: 0.3 }, { transform: 'translateX(-50%) translateY(-14px)', opacity: 0 }], { duration: 550, fill: 'forwards' });
    }

    const KEYS = { ArrowLeft: 0, KeyD: 0, ArrowDown: 1, KeyF: 1, ArrowUp: 2, KeyJ: 2, ArrowRight: 3, KeyK: 3 };
    window.addEventListener('keydown', (e) => { if (e.code in KEYS) { e.preventDefault(); if (!e.repeat) press(KEYS[e.code], e); } });
    window.addEventListener('keyup', (e) => { if (e.code in KEYS) lift(KEYS[e.code], e); });

    // The song clock follows the sound clock (so notes and music stay together) and stops on pause.
    let run, songT, anchor, lastPerf, wasPlaying, scheduled, partShown, counted, meshes, cameraKick, said, ended;
    // a hidden tab (another app on a phone) stops the frames but not the sound clock: pick up where it left off
    let resync = false;
    document.addEventListener('visibilitychange', () => { resync = true; });
    // e: the input event, so a tap counts from when the finger landed, even if a busy phone hands it over late
    const clock = (e) => {
      const a = audio.now();
      const t = a != null && anchor != null ? a - anchor : songT + (performance.now() - lastPerf) / 1000;
      const lag = e?.timeStamp ? (performance.now() - e.timeStamp) / 1000 : 0;
      return t - (lag > 0 && lag < 0.5 ? lag : 0);
    };

    function press(lane, e) {
      rings[lane].glow = 1;
      if (k.mode() !== 'play' || !run || run.over || songT < SONG.parts[0].t - 0.3) return;   // free taps in the count-in
      padEl.children[lane].animate([{ transform: 'translateY(4px)' }, { transform: 'none' }], 150);
      handle(run.tap(lane, clock(e)));
    }
    function lift(lane, e) { if (run && k.mode() === 'play') handle(run.release(lane, clock(e))); }

    function handle(events) {
      for (const e of events) {
        if (e.kind === 'fail') {
          audio.fadeMusic(0.5);
          k.remember({ level11: { stars: 0, hits: run.perfect + run.good, misses: run.miss } });
          k.lose('The game music was too strong: Jinu sat back down at the computers. Hit the notes on the beat, and skip the 🎮 game notes!', 'Jinu sat back down');
          ended = true;
          continue;
        }
        if (e.kind === 'done') { finish(); continue; }
        if (e.kind === 'dodge') continue;
        showJudge(e.kind, e.early);
        if (e.kind === 'perfect' || e.kind === 'good') {
          audio.piano(midi(e.note.pitch));
          burst(e.lane, e.kind === 'perfect' ? '#fff2a0' : LANES[e.lane][1], e.kind === 'perfect' ? 10 : 6);
          if (e.note.gold) { k.play('star'); k.big('⭐ Golden note!<small>Jinu does a little dance</small>', 1); burst(e.lane, '#ffd23f', 16); }
          else if (run.combo > 0 && run.combo % 10 === 0) { k.big(`${run.combo} in a row!<small>×${run.mult()} points</small>`, 1.1); cameraKick = 1; }
        } else if (e.kind === 'holdDone') {
          burst(e.lane, '#b9f28c', 8);
        } else if (e.kind === 'lure') {
          k.play('wrong');
          k.say('Jinu: "Ooh, games!" Don\'t tap the 🎮 notes!', 1.6);
        } else if (e.kind === 'stray') {
          k.play('tap');
        }
      }
    }

    function finish() {
      ended = true;
      const { acc, stars } = run.grade();
      const starText = '⭐'.repeat(stars) + '☆'.repeat(3 - stars);
      addPoints(stars * 500, `${stars} star${stars > 1 ? 's' : ''}!`);
      k.remember({ level11: { stars, hits: run.perfect + run.good, misses: run.miss } });
      k.win(`<span style="font-size:1.6em">${starText}</span><br>Perfect ${run.perfect} · Good ${run.good} · Missed ${run.miss} · Best streak ${run.best} · ${Math.round(acc * 100)}%<br>⭐ Golden notes: ${run.golds} of ${SONG.notes.filter((n) => n.gold).length}<br>Minu kept the beat, and Jinu followed him right out of the door. The game music fades behind them.`, 'Out the door!');
    }

    function playBeat(b, at) {
      if (!synth) return;
      const { tone, noise } = synth;
      const big = b.part === 3;
      if (b.part < 0) {   // count-in: wood clicks
        tone(b.beat === 0 ? 1500 : 1100, at, 0.05, { type: 'square', vol: 0.12 });
        return;
      }
      const spb = 60 / (SONG.parts[b.part]?.bpm || 100);
      // kick on 1 and 3 (every beat in the big finish), snare on 2 and 4, hats on the eighths
      if (b.beat % 2 === 0 || big) tone(150, at, 0.18, { type: 'sine', slide: -105, vol: 0.55 });
      if (b.beat % 2 === 1) { noise(at, 0.14, 0.16); tone(220, at, 0.08, { type: 'triangle', vol: 0.12, slide: -60 }); }
      noise(at, 0.03, 0.05); noise(at + spb / 2, 0.03, b.part >= 1 ? 0.05 : 0.03);
      // bass: the chord's root, low
      const root = [0, 2, 4, 5, 7, 9][b.chord];
      tone(midi(36 + root), at, spb * 0.8, { type: 'triangle', vol: 0.3 });
      if (b.part >= 2) tone(midi(43 + root), at + spb / 2, spb * 0.35, { type: 'triangle', vol: 0.18 });
      // a soft chord at the start of each bar
      if (b.beat === 0) for (const s of [0, [0, 3, 3, 0, 0, 3][b.chord] ? 3 : 4, 7]) tone(midi(60 + root + s - 12), at, spb * 3.6, { type: 'sine', vol: 0.06 });
      // the game music from the computers: a busy little tune that gets louder as Jinu's attention drops
      const pull = 0.02 + 0.1 * (1 - run.attention);
      [12, 19, 16, 24].forEach((s, j) => { if (j % 2 === 0 || b.part >= 1) tone(midi(60 + root + s), at + j * spb / 4, spb / 5, { type: 'square', vol: pull }); });
    }

    // a note leaves the screen once it's hit (or its long note is done), tapped as a game note, or long past the line
    const gone = (n) => ((n.judged === 'perfect' || n.judged === 'good') && n.finished && !n.held) || n.judged === 'lure'
      || HIT_Z - (n.t + n.hold - songT) * SPEED > HIT_Z + 3;
    function clearNotes() { for (const m of meshes.values()) scene.remove(m.g); meshes.clear(); }

    function reset() {
      if (meshes) clearNotes();
      meshes = new Map();
      run = createRun(SONG);
      songT = -0.8; anchor = null; lastPerf = performance.now(); wasPlaying = false;
      scheduled = -1; partShown = -1; counted = -1; cameraKick = 0; said = false; ended = false;
      judgeEl.innerHTML = '';
      k.goal('Keep Jinu\'s attention bar up: hit notes on the beat, skip the 🎮!');
      k.score('♪ 0');
    }

    function noteMesh(n) {
      const g = new THREE.Group();
      if (n.lure) {
        const body = new THREE.Mesh(lureGeo, lureMat);
        const icon = new THREE.Sprite(padMat); icon.scale.set(0.8, 0.8, 1); icon.position.y = 0.75;
        g.add(body, icon);
      } else {
        const gm = new THREE.Mesh(gem, n.gold ? goldMat : gemMats[n.lane]);
        if (n.gold) gm.scale.setScalar(1.35);
        g.add(gm);
        if (n.hold) { const tr = new THREE.Mesh(trailGeo, trailMats[n.lane]); tr.position.y = -0.3; g.userData.trail = tr; g.add(tr); }
      }
      scene.add(g);
      return { g };
    }

    return {
      reset,
      debug: () => ({ run, songT, song: SONG, clock: clock() }),
      update(dt, t, mode) {
        const run_ = mode === 'play' && !ended;
        if (run_) {
          const a = audio.now(), p = performance.now();
          if (a != null) {
            if (anchor == null || !wasPlaying || resync) anchor = a - songT;
            resync = false;
            songT = a - anchor;
          } else songT += dt;
          lastPerf = p;
          // schedule the music a little ahead
          if (a != null) {
            const lat = audio.latency();
            for (const b of SONG.beats) {
              if (b.t <= scheduled) continue;
              if (b.t > songT + 0.3) break;
              scheduled = b.t;
              const at = anchor + b.t - lat;
              if (at > a - 0.02) playBeat(b, Math.max(a + 0.005, at));
            }
          }
          // count-in, then a banner for each part of the song
          const spb0 = 60 / SONG.parts[0].bpm;
          const ci = Math.floor(songT / spb0);
          if (ci >= 0 && ci < 4 && ci !== counted) { counted = ci; k.big(['Ready…', '3', '2', '1'][ci], 0.5); }
          const part = SONG.parts.findLastIndex((pt) => pt.t <= songT + 0.05);
          if (part > partShown) {
            partShown = part;
            k.big(`${SONG.parts[part].name}<small>${SONG.parts[part].tip}</small>`, 2.2);
          }
          handle(run.tick(songT));
          k.score(`♪ ${run.score.toLocaleString('en-US')}${run.combo >= 3 ? ` · ${run.combo} in a row` : ''}`);
          if (!said && run.attention < 0.3) { said = true; k.say('Jinu is looking back at the games… keep the beat!', 2); }
          if (run.attention > 0.45) said = false;
        }
        wasPlaying = run_;

        // the notes: put each one where its time says
        if (run && songT != null) {
          for (const n of run.notes) {
            const ahead = n.t - songT;
            if (ahead > LEAD) break;
            let m = meshes.get(n);
            if (gone(n)) { if (m) { scene.remove(m.g); meshes.delete(n); } continue; }
            if (!m) { m = noteMesh(n); meshes.set(n, m); }
            const z = n.held ? HIT_Z : HIT_Z - ahead * SPEED;
            m.g.position.set(LANE_X(n.lane), n.lure ? 0.55 + Math.sin(t * 6 + n.t) * 0.12 : 0.5, z);
            m.g.children[0].rotation.y = t * (n.lure ? -2 : 3);
            const missed = n.judged === 'miss' || n.judged === 'dodged';
            m.g.children[0].scale.setScalar(missed ? 0.6 : 1);
            if (m.g.userData.trail) {
              const left = Math.max(0, n.t + n.hold - Math.max(songT, n.held ? songT : n.t));
              m.g.userData.trail.scale.z = Math.max(0.001, (n.held ? left : n.hold) * SPEED);
              m.g.userData.trail.visible = n.judged !== 'miss';
            }
          }
          for (const [n, m] of meshes) if (gone(n)) { scene.remove(m.g); meshes.delete(n); }
        }

        // beat pulse: screens, rings and the camera move with the music
        const beatLen = 60 / (SONG.parts[Math.max(0, SONG.parts.findLastIndex((pt) => pt.t <= (songT || 0)))].bpm);
        const phase = songT != null && songT > 0 ? ((songT - SONG.beats[0].t) % beatLen) / beatLen : 0.5;
        const thump = Math.exp(-phase * 6);
        const att = run ? run.attention : 0.6;
        screens.forEach((s, i) => { s.material.emissiveIntensity = 0.9 + (1 - att) * 1.6 + thump * 0.5 + Math.sin(t * 8 + i) * 0.2; });
        rings.forEach((r, i) => {
          r.glow = Math.max(0, r.glow - dt * 5);
          r.ring.material.emissiveIntensity = 0.4 + thump * 0.4 + r.glow * 2.5;
          r.ring.scale.setScalar(1 + r.glow * 0.25);
          padEl.children[i].style.filter = r.glow > 0.3 ? 'brightness(1.25)' : '';
        });
        // sparks
        for (let i = 0; i < SPARKS; i++) {
          const s = sp[i];
          if (s.life <= 0) continue;
          s.life -= dt; s.v.y -= 12 * dt; s.p.addScaledVector(s.v, dt);
          m4.makeScale(s.life * 2, s.life * 2, s.life * 2).setPosition(s.p);
          sparks.setMatrixAt(i, s.life > 0 ? m4 : hide);
          sparks.setColorAt(i, s.c);
        }
        sparks.instanceMatrix.needsUpdate = true;
        if (sparks.instanceColor) sparks.instanceColor.needsUpdate = true;

        const fill = bar.firstChild;
        fill.style.width = `${att * 100}%`;
        fill.style.background = att > 0.5 ? '#8fe07a' : att > 0.25 ? '#ffd23f' : '#ff6a5a';

        // Jinu walks from the games toward the door as the song plays, and drifts back when his
        // attention slips; when the song is over he is out the door.
        const songFrac = clamp((songT || 0) / SONG.end, 0, 1);
        let p = clamp(songFrac * 0.92 - (1 - att) * 0.25, 0, 1);
        if (run?.won) p = 1;
        if (run?.over && !run.won) p = 0;
        const jx = -3 + p * 11, jz = -10.5 + p * 14.5;
        const before = jinu.position.clone();
        jinu.position.lerp(new THREE.Vector3(jx, 0, jz), Math.min(1, dt * 2.5));
        const moving = before.distanceTo(jinu.position) > dt * 0.3;
        const lookBack = att < 0.3 || (run?.over && !run.won);
        const toDoor = Math.atan2(9 - jinu.position.x, 4.5 - jinu.position.z);
        jinu.rotation.y = lookBack ? Math.atan2(-3 - jinu.position.x, -12 - jinu.position.z) : toDoor;
        minu.position.set(jinu.position.x + 1.1, 0, jinu.position.z + 0.9);
        minu.rotation.y = Math.atan2(9 - minu.position.x, 4.5 - minu.position.z);
        animateKid(jinu, dt, moving, null, t, { speed: 1.4 });
        animateKid(minu, dt, moving, null, t);

        cameraKick = Math.max(0, cameraKick - dt * 3);
        const portrait = camera.aspect < 1;
        const bob = thump * 0.05 + cameraKick * 0.15;
        camera.position.set(0, (portrait ? 8 : 5.5) - bob, (portrait ? 12 : 9) - bob * 2);
        camera.lookAt(0, 0.5, -3);
      },
    };
  },
});
