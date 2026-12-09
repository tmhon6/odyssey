// Level 16: Eumaeus, 8:45 pm. Appa comes home from his trip, the way Odysseus came home in disguise:
// nobody knows which car he is in. A rainy night told in four parts:
//   1. Watch for Appa: cars swish past the window; Appa texts clues; press A when it's his ride.
//      Wrong cars set Mung Mung barking (three paws, then the level is lost). Bob can help once.
//   2. Home! The door creaks, and Mung Mung, the big black dog, gets there first (he's the Argos here).
//   3. The late snack: run round the kitchen fetching what Appa asked for, before his tummy gives up.
//      Mung Mung follows the food and snatches it if he gets close ("Sit!" or a treat in his bowl help);
//      the toast has to pop golden and the milk has to stop at the line.
//   4. Appa's tall tales at the table: true, or is he teasing? (He tugs his ear when he fibs.) Minu is
//      so sleepy: tap A to blink, or he nods off; three times and Appa carries him up to bed.
// Then Minu tells Appa the best part of the day, picked from the levels played earlier.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, audio, animateKid, mat, clamp, turnTo, rng } from '../kit/kit.js';
import { SOUND_CAPTIONS } from '../captions.js';
import { makeDog, animateDog } from '../cast.js';
import * as R from './rules.js';

// this level's own sounds, with captions (added here to keep the shared files untouched)
audio.addSounds(({ tone, noise }) => ({
  car: (t) => { noise(t, 0.9, 0.09); tone(70, t, 0.8, { type: 'sawtooth', vol: 0.05, slide: 20 }); },
  buzz: (t) => { for (let i = 0; i < 2; i++) tone(180, t + i * 0.22, 0.14, { type: 'square', vol: 0.12 }); },
  creak: (t) => { tone(140, t, 0.9, { type: 'sawtooth', slide: 90, vol: 0.08 }); tone(300, t + 0.2, 0.6, { type: 'triangle', slide: -120, vol: 0.05 }); },
  gulp: (t) => { tone(260, t, 0.12, { type: 'sine', slide: -160, vol: 0.35 }); tone(200, t + 0.16, 0.12, { type: 'sine', slide: -120, vol: 0.3 }); },
  toastpop: (t) => { tone(220, t, 0.08, { type: 'square', slide: 500, vol: 0.2 }); noise(t, 0.05, 0.15); },
  laugh: (t) => [392, 330, 392, 330, 294].forEach((f, i) => tone(f, t + i * 0.12, 0.1, { type: 'triangle', vol: 0.18 })),
  snore: (t) => { noise(t, 0.8, 0.06); tone(90, t, 0.8, { type: 'sine', slide: 30, vol: 0.2 }); },
  rumble: (t) => { tone(60, t, 0.7, { type: 'sawtooth', slide: -15, vol: 0.12 }); tone(75, t + 0.3, 0.6, { type: 'sine', slide: 20, vol: 0.2 }); },
  flash: (t) => { tone(1046, t, 0.08, { type: 'sine', vol: 0.18 }); tone(1046, t + 0.25, 0.08, { type: 'sine', vol: 0.18 }); },
}));
Object.assign(SOUND_CAPTIONS, {
  car: '🚗 A car swishes by in the rain',
  buzz: '📱 Bzz bzz: a text from Appa',
  creak: '🚪 Creeeak… the front door',
  gulp: '🐶 Gulp! Mung Mung gobbled it',
  toastpop: '🍞 Pop! Up comes the toast',
  laugh: '😄 Appa laughs',
  snore: '😴 Zzz… Minu nods off',
  rumble: '😋 Appa\'s tummy rumbles',
  flash: '💡 Blink blink: Appa flashes his lights',
});

// what Minu (or Jinu) can tell Appa, for each level already played today
const DAY_TALK = {
  12: ['the big kid at the park', 'Minu: "A big kid was mean at the park. I stood up to him, and Rhino helped."', 'Appa: "Brave AND kind. I\'m really proud of you."'],
  13: ['the fireworks', 'Minu: "We found Jinu\'s lost shoe by the light of the fireworks! Kasper helped."', 'Appa: "Fireworks AND a treasure hunt? What a night."'],
  14: ['the new baby', 'Jinu: "The baby next door is SO small. She smiled at me!"', 'Appa: "You\'ll be a great big buddy for her."'],
  10: ['walking home', 'Minu: "I walked Jinu home and held his hand the whole way."', 'Appa: "That\'s what big brothers do. Thank you, Minu."'],
  4: ['the race to school', 'Jinu: "I drove a race car to school! Vroom vroom!"', 'Appa: "A race car? I need a ride tomorrow!"'],
  6: ['Leo\'s goodbye album', 'Jinu: "I took photos for Leo\'s goodbye album. He\'s moving away."', 'Appa: "That was kind. Leo will keep it forever."'],
  15: ['the silly party', 'Jinu: "I ate SO much cake. I had bunny ears!"', 'Appa: "That explains the frosting on your nose."'],
  3: ['tag at recess', 'Minu: "I tagged EVERYONE in the playground maze."', 'Appa: "Nobody can outrun you, huh?"'],
  11: ['the music game', 'Minu: "We played the game music perfectly, then got out the door."', 'Appa: "My little rock stars."'],
  2: ['the math quiz', 'Minu: "I did a whole math quiz against the clock!"', 'Appa: "Numbers at top speed. That\'s my boy."'],
  7: ['show and tell', 'Jinu: "Everybody got one of my drawings!"', 'Appa: "Save one for me, okay? For my office."'],
  9: ['the library debate', 'Minu: "I won a debate in the library!"', 'Appa: "Quietly, I hope. Shhh!"'],
};

level({
  n: 16,
  intro: 'It\'s raining, and Appa is coming home from his trip tonight! But which car is his? Watch the street, then make Appa a late snack (watch out for Mung Mung) and hear his stories. Are they true, or is Appa teasing?',
  how: [
    '<b>Window:</b> Appa texts clues about his ride. Press <b>A</b> (or Space) when his car is in the window. Wrong cars make Mung Mung bark: 3 paws 🐾. <b>B</b> asks Bob for help once.',
    '<b>Kitchen:</b> move with the left thumb (or WASD). <b>A</b> picks up, puts down and pours (hold). <b>B</b> tells Mung Mung "Sit!" before he gobbles the food.',
    '<b>Table:</b> is Appa\'s story true or a tall tale? Tap your answer (or 1 / 2). Minu is SO sleepy: tap <b>A</b> to blink awake.',
  ],
  a: 'A', b: 'B',
  tune: { beat: 0.48, lead: 'sine', volume: 0.12, bass: [45, 41, 48, 43], melody: [[64, 2], [67, 1], [69, 1], [72, 2], [71, 2], [69, 2], [67, 1], [64, 1], [62, 4], [64, 2], [65, 2], [67, 4], [0, 2]] },
  setup(k) {
    const { scene, camera, input } = k;
    const rand = rng(Date.now() % 100000 + 7);
    const $ = (id) => document.getElementById(id);
    const portrait = () => camera.aspect < 1;

    // -- light: a rainy night outside, warm lamps inside (all the lights are made now, none later) ----
    k.light({ sky: '#0b1226', sun: 0.45, sunColor: '#93a8d8', dir: [-6, 12, -10], hemi: 0.42, ground: '#3a2c22', size: 16 });
    scene.fog = new THREE.Fog('#0b1226', 18, 46);
    const pendant = new THREE.PointLight('#ffc27a', 18, 9, 1.6); pendant.position.set(3.5, 2.5, 1.2);
    const livingLamp = new THREE.PointLight('#ffcf90', 10, 9, 1.6); livingLamp.position.set(-6.6, 1.8, 3.4);
    const streetLamp = new THREE.PointLight('#ffd9a0', 26, 14, 1.5); streetLamp.position.set(-7, 4.2, -9.2);
    const porch = new THREE.PointLight('#ffd08a', 6, 5, 1.8); porch.position.set(-0.8, 2.5, -5.6);
    scene.add(pendant, livingLamp, streetLamp, porch);

    // -- the house ------------------------------------------------------------------------------------
    const H = 3;
    scene.add(box(8, 0.2, 10, '#7a5a3a', [-4, -0.1, 0], { rough: 0.55 }));             // living room: wood
    scene.add(box(8, 0.2, 10, '#c9c2b4', [4, -0.1, 0], { rough: 0.35 }));              // kitchen: tiles
    for (let i = 0; i < 8; i++) for (let j = 0; j < 10; j++) if ((i + j) % 2) scene.add(box(0.98, 0.01, 0.98, '#b5ad9d', [0.5 + i, 0.005, -4.5 + j], { rough: 0.35, shadow: false }));
    const wallC = '#dccbb0';
    // the front wall, with the big window (x -7..-2) and the front door (x -1.4..-0.2)
    scene.add(box(1, H, 0.2, wallC, [-7.5, H / 2, -5]), box(5, 0.8, 0.2, wallC, [-4.5, 0.4, -5]), box(5, 0.4, 0.2, wallC, [-4.5, 2.8, -5]));
    scene.add(box(0.6, H, 0.2, wallC, [-1.7, H / 2, -5]), box(1.2, 0.8, 0.2, wallC, [-0.8, 2.6, -5]), box(8.2, H, 0.2, wallC, [3.9, H / 2, -5]));
    scene.add(box(0.2, H, 10, '#d4c2a4', [-8, H / 2, 0]), box(0.2, H, 10, '#d4c2a4', [8, H / 2, 0]));
    // window frame and cross bars, and a deep sill for Bob to sit on
    scene.add(box(5.1, 0.1, 0.5, '#f3ecdd', [-4.5, 0.8, -4.85]), box(5.1, 0.1, 0.24, '#f3ecdd', [-4.5, 2.6, -5]));
    for (const x of [-7, -2]) scene.add(box(0.1, 1.8, 0.24, '#f3ecdd', [x, 1.7, -5]));
    // curtains, pulled back
    scene.add(box(0.5, 2.5, 0.08, '#6f86a8', [-7.35, 1.6, -4.82], { rough: 1 }), box(0.5, 2.5, 0.08, '#6f86a8', [-1.65, 1.6, -4.82], { rough: 1 }));
    // the front door on its hinge
    const doorHinge = new THREE.Group(); doorHinge.position.set(-1.4, 0, -5);
    const doorPanel = box(1.2, 2.2, 0.08, '#6a3f2a', [0.6, 1.1, 0], { rough: 0.5 }); doorHinge.add(doorPanel, ball(0.05, '#d8b450', [1.05, 1.05, 0.08], { metal: 0.8, rough: 0.3 }));
    scene.add(doorHinge);
    // living room: sofa, lamp, rug, a bookshelf
    scene.add(box(1.1, 0.45, 3, '#4c5d7a', [-7.1, 0.42, 1.5]), box(0.3, 0.9, 3, '#435270', [-7.55, 0.75, 1.5]));
    scene.add(box(1.1, 0.7, 0.3, '#435270', [-7.1, 0.6, 0.1]), box(1.1, 0.7, 0.3, '#435270', [-7.1, 0.6, 2.9]));
    scene.add(cyl(0.04, 0.04, 1.6, '#3a3a3a', [-6.6, 0.8, 3.4]), cyl(0.22, 0.32, 0.35, mat('#ffe2a8', { emissive: '#ffcf80', glow: 1.1 }), [-6.6, 1.75, 3.4], { shadow: false }));
    const rug = cyl(2, 2, 0.02, '#8a4a3a', [-4, 0.01, 0.6], { rough: 1 }); rug.scale.z = 0.6; scene.add(rug);
    scene.add(box(1.6, 2.2, 0.4, '#5e4130', [-4.5, 1.1, 4.75]));
    ['#c8553d', '#3d7fd9', '#e8c35a', '#5f8a56', '#9a6fb0', '#d98a3d'].forEach((c, i) => scene.add(box(0.18, 0.45, 0.3, c, [-5.1 + i * 0.24, 0.55 + (i % 2) * 0.8, 4.6])));
    // kitchen: counter along the front wall, the fridge, cupboard, cookie jar / bread box, toaster
    scene.add(box(5.6, 0.9, 0.9, '#efe8da', [3.6, 0.45, -4.45]), box(5.7, 0.06, 1, '#59606a', [3.6, 0.93, -4.45], { rough: 0.25 }));
    scene.add(box(5.6, 0.9, 0.5, '#efe8da', [3.6, 2.35, -4.65]));                     // wall cupboards
    for (let i = 0; i < 5; i++) scene.add(box(1.02, 0.84, 0.02, '#e4dccb', [1.4 + i * 1.1, 2.35, -4.39]), box(1.02, 0.8, 0.02, '#e4dccb', [1.4 + i * 1.1, 0.45, -3.99]));
    const fridge = box(1.1, 2.2, 0.9, '#d9dde2', [7.2, 1.1, -4.45], { metal: 0.4, rough: 0.3 }); scene.add(fridge, box(0.05, 0.8, 0.05, '#9aa0a8', [6.75, 1.3, -3.98]));
    // the table under its lamp, chairs, and Mung Mung's bowl and treat jar
    scene.add(box(2.4, 0.08, 1.3, '#8a5a3a', [3.5, 0.8, 1.2], { rough: 0.5 }));
    for (const [x, z] of [[2.4, 0.65], [4.6, 0.65], [2.4, 1.75], [4.6, 1.75]]) scene.add(cyl(0.05, 0.05, 0.8, '#5a3a22', [x, 0.4, z]));
    for (const [x, z] of [[3.5, 0.1], [2.9, 2.35], [4.1, 2.35]]) scene.add(box(0.55, 0.06, 0.5, '#6e4a30', [x, 0.5, z]), box(0.55, 0.6, 0.06, '#6e4a30', [x, 0.8, z + (z < 1 ? -0.24 : 0.24)]));
    const shade = new THREE.Group();
    shade.add(cyl(0.25, 0.5, 0.35, mat('#ffcf80', { emissive: '#ffb050', glow: 1.2 }), [3.5, 2.6, 1.2], { shadow: false }), cyl(0.01, 0.01, 0.6, '#333', [3.5, 3, 1.2]));
    scene.add(shade);
    const bowl = cyl(0.22, 0.17, 0.1, '#c8262b', [6.9, 0.05, 3.6], { rough: 0.4 }); scene.add(bowl);
    const bowlTreat = ball(0.1, '#a8743a', [6.9, 0.12, 3.6]); bowlTreat.visible = false; scene.add(bowlTreat);
    scene.add(box(0.9, 1, 0.5, '#efe8da', [7.5, 0.5, 2.4]), cyl(0.14, 0.14, 0.3, '#d9a441', [7.5, 1.15, 2.4], { rough: 0.4 }));   // treat jar

    // -- outside: the wet street, houses across the road, a street lamp, rain -------------------------
    scene.add(box(80, 0.1, 40, '#1f2a22', [0, -0.06, -25], { rough: 0.9 }));
    scene.add(box(80, 0.04, 4.4, '#23262c', [0, 0, -11.6], { rough: 0.22, metal: 0.15 }));   // road, shiny with rain
    for (let x = -36; x < 36; x += 4) scene.add(box(1.8, 0.01, 0.12, '#cfc7a0', [x, 0.03, -11.6], { shadow: false }));
    scene.add(box(80, 0.08, 1.4, '#585b5f', [0, 0.02, -8.7], { rough: 0.5 }), box(1.4, 0.05, 3.6, '#4e5054', [-0.8, 0.01, -7.2], { rough: 0.4 }));
    scene.add(cyl(0.07, 0.09, 4.4, '#2c2f33', [-7, 2.2, -9.4]), box(0.6, 0.18, 0.3, mat('#fff2cc', { emissive: '#ffd890', glow: 2.5 }), [-7, 4.35, -9.2], { shadow: false }));
    const lit = mat('#ffd890', { emissive: '#ffc870', glow: 1.4 }), dim = mat('#33405e', { emissive: '#1b2440', glow: 0.5 });
    for (let i = 0; i < 6; i++) {
      const x = -22 + i * 8.5, w = 5.5 + (i % 3);
      scene.add(box(w, 3.6, 4, ['#6b5a4c', '#5a6470', '#7a6a58'][i % 3], [x, 1.8, -19], { rough: 0.9 }));
      const roof = box(w + 0.4, 0.2, 4.6, '#2d2a2a', [x, 4.2, -19]); roof.rotation.x = 0.1; scene.add(roof);
      for (const dx of [-1.4, 1.4]) scene.add(box(1, 0.9, 0.05, (i + dx > 2) ? lit : dim, [x + dx, 2.2, -16.98], { shadow: false }));
    }
    for (const x of [-12, -9.5, 2.5, 6]) { scene.add(cyl(0.1, 0.14, 1.6, '#3a2a20', [x, 0.8, -7])); scene.add(ball(1.1, '#1f3a26', [x, 2.2, -7], { rough: 1 })); }
    const RAIN = 260;
    const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.012, 0.4, 0.012), new THREE.MeshBasicMaterial({ color: '#9fb6d8', transparent: true, opacity: 0.4, depthWrite: false }), RAIN);
    const drops = Array.from({ length: RAIN }, () => new THREE.Vector3(-14 + rand() * 20, rand() * 7, -5.6 - rand() * 12));
    rain.frustumCulled = false; scene.add(rain);
    const m4 = new THREE.Matrix4();

    // -- the cars: three, used again and again ------------------------------------------------------
    const beamMat = new THREE.MeshBasicMaterial({ color: '#fff2c8', transparent: true, opacity: 0.05, depthWrite: false, blending: THREE.AdditiveBlending });
    function makeCar() {
      const g = new THREE.Group();
      const paint = new THREE.MeshPhysicalMaterial({ color: '#888', roughness: 0.3, metalness: 0.4, clearcoat: 1, clearcoatRoughness: 0.1 });
      const glass = mat('#1a2230', { rough: 0.1, metal: 0.5 });
      const head = new THREE.MeshStandardMaterial({ color: '#fffbe8', emissive: '#fff4c8', emissiveIntensity: 2.2 });
      const body = box(3.8, 0.62, 1.75, paint, [0, 0.62, 0]); body.material = paint;
      const cabin = box(2.1, 0.58, 1.55, paint, [-0.25, 1.2, 0]); cabin.material = paint;
      g.add(body, cabin, box(2.12, 0.46, 1.58, glass, [-0.25, 1.22, 0]), box(0.04, 0.5, 1.5, glass, [0.82, 1.2, 0]));
      for (const [x, z] of [[1.25, 0.82], [1.25, -0.82], [-1.25, 0.82], [-1.25, -0.82]]) { const w = cyl(0.34, 0.34, 0.24, '#151515', [x, 0.34, z], { seg: 16 }); w.rotation.x = Math.PI / 2; g.add(w); }
      for (const z of [0.55, -0.55]) g.add(box(0.06, 0.16, 0.36, head, [1.91, 0.72, z], { shadow: false }), box(0.06, 0.14, 0.32, mat('#ff2a20', { emissive: '#ff2010', glow: 1.6 }), [-1.91, 0.74, z], { shadow: false }));
      const beam = new THREE.Mesh(new THREE.ConeGeometry(1.4, 6, 20, 1, true), beamMat);
      beam.rotation.z = Math.PI / 2; beam.position.set(4.9, 0.5, 0); g.add(beam);
      const roofs = {
        sign: (() => { const s = new THREE.Group(); s.add(box(0.8, 0.28, 0.3, mat('#ffd23f', { emissive: '#ffc020', glow: 1.6 }), [0, 0, 0], { shadow: false })); const t = textPlane('TAXI', { w: 0.7, h: 0.22, bg: '#ffd23f', fg: '#1f2340' }); t.position.set(0, 0, 0.16); s.add(t); s.position.set(-0.25, 1.62, 0); return s; })(),
        box: box(1.9, 0.36, 1.1, '#2b2e33', [-0.25, 1.68, 0], { rough: 0.4 }),
        bikes: (() => { const b = new THREE.Group(); for (const z of [-0.35, 0.35]) { for (const x of [-0.55, 0.55]) { const w = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.03, 8, 20), mat('#222')); w.position.set(x, 0.32, z); b.add(w); } b.add(box(1.1, 0.04, 0.04, z < 0 ? '#e8452c' : '#3cb371', [0, 0.45, z])); } b.position.set(-0.25, 1.5, 0); return b; })(),
        none: new THREE.Group(),
      };
      for (const r of Object.values(roofs)) g.add(r);
      g.visible = false;
      g.userData = { paint, head, roofs, car: null, x: -40, v: 0, state: 'off' };
      scene.add(g);
      return g;
    }
    const cars = [makeCar(), makeCar(), makeCar()];
    function dressCar(g, car) {
      g.userData.car = car;
      g.userData.paint.color.set(R.COLORS.find((c) => c.id === car.color).hex);
      for (const [id, r] of Object.entries(g.userData.roofs)) r.visible = id === car.roof;
      g.rotation.y = 0;
      g.visible = true;
    }

    // -- the family ---------------------------------------------------------------------------------
    const minu = cast.minu(), jinu = cast.jinu(), dad = cast.dad();
    const bob = cast.bob(); bob.scale.setScalar(1.6);
    scene.add(minu, jinu, dad, bob);
    const dog = makeDog();
    const tint = new Set(['6b4a32', 'e6d2b0', '3f2b1f']);
    dog.traverse((m) => {
      if (m.isMesh && tint.has(m.material.color?.getHexString?.())) {
        const h = m.material.color.getHexString();
        m.material = m.material.clone();
        m.material.color.set(h === 'e6d2b0' ? '#2e2e33' : '#141417');
        if (m.material.sheenColor) m.material.sheenColor.set('#5a5a66');     // a soft grey shine, not a tan one
      }
    });
    dog.scale.setScalar(1.55);
    scene.add(dog);
    // what Minu carries, one small model each, shown in his hands
    const held = {
      glass: cyl(0.07, 0.06, 0.2, mat('#cfe6f0', { opacity: 0.55, rough: 0.05 })),
      cookies: (() => { const g = new THREE.Group(); for (let i = 0; i < 3; i++) g.add(cyl(0.07, 0.07, 0.02, '#a8743a', [0, i * 0.025, 0])); return g; })(),
      milk: (() => { const g = new THREE.Group(); g.add(box(0.14, 0.26, 0.14, '#f4f4f0'), box(0.14, 0.06, 0.14, '#3d7fd9', [0, 0.06, 0])); return g; })(),
      plate: cyl(0.18, 0.15, 0.03, '#ffffff'),
      bread: box(0.2, 0.22, 0.04, '#e9c88a'),
      toast: box(0.2, 0.22, 0.04, '#b8792e'),
      jam: (() => { const g = new THREE.Group(); g.add(cyl(0.07, 0.07, 0.13, mat('#a0182c', { rough: 0.2 })), cyl(0.075, 0.075, 0.03, '#f0f0f0', [0, 0.08, 0])); return g; })(),
      treat: ball(0.07, '#a8743a'),
    };
    for (const m of Object.values(held)) { m.visible = false; scene.add(m); }
    // the snack on the table, shown as it arrives
    const onTable = {
      glass: cyl(0.07, 0.06, 0.2, mat('#cfe6f0', { opacity: 0.55, rough: 0.05 }), [3.1, 0.94, 0.95]),
      milk: cyl(0.062, 0.055, 0.16, '#fbfbf6', [3.1, 0.92, 0.95]),
      cookies: (() => { const g = new THREE.Group(); g.add(cyl(0.2, 0.18, 0.02, '#ffffff')); for (let i = 0; i < 5; i++) g.add(cyl(0.07, 0.07, 0.02, '#a8743a', [Math.cos(i * 1.3) * 0.08, 0.02 + (i > 2 ? 0.02 : 0), Math.sin(i * 1.3) * 0.08])); g.position.set(3.6, 0.86, 0.9); return g; })(),
      plate: cyl(0.2, 0.17, 0.02, '#ffffff', [3.6, 0.85, 0.9]),
      toast: box(0.22, 0.03, 0.24, '#b8792e', [3.6, 0.88, 0.9]),
      jam: (() => { const g = new THREE.Group(); g.add(cyl(0.07, 0.07, 0.13, mat('#a0182c', { rough: 0.2 })), cyl(0.075, 0.075, 0.03, '#f0f0f0', [0, 0.08, 0])); g.position.set(4.0, 0.91, 1.0); return g; })(),
    };
    for (const m of Object.values(onTable)) { m.visible = false; scene.add(m); }
    // the toaster, with bread showing when it's in
    const toaster = new THREE.Group();
    toaster.add(box(0.42, 0.28, 0.26, '#c9ccd2', [0, 0.14, 0], { metal: 0.6, rough: 0.3 }));
    const toasterGlow = box(0.3, 0.02, 0.06, mat('#ff6a20', { emissive: '#ff5010', glow: 0 }), [0, 0.285, 0], { shadow: false });
    const inToaster = box(0.2, 0.16, 0.04, '#e9c88a', [0, 0.3, 0]); inToaster.visible = false;
    toaster.add(toasterGlow, inToaster);
    toaster.position.set(5.1, 0.96, -4.4); scene.add(toaster);
    // things on the counter, so the spots read at a glance
    scene.add(cyl(0.16, 0.18, 0.3, '#c9a27a', [3.0, 1.11, -4.45], { rough: 0.6 }), cyl(0.17, 0.17, 0.05, '#8a6a4a', [3.0, 1.28, -4.45]));   // cookie jar
    scene.add(box(0.5, 0.3, 0.32, '#8a5a3a', [3.0, 1.11, -4.1]));                                                                       // bread box
    for (let i = 0; i < 3; i++) scene.add(cyl(0.06, 0.05, 0.16, mat('#cfe6f0', { opacity: 0.55, rough: 0.05 }), [1.4 + i * 0.16, 1.04, -4.5]));
    scene.add(cyl(0.16, 0.13, 0.03, '#ffffff', [1.6, 0.99, -4.15]));
    // a soft glowing ring on the spot that has the next thing Appa needs
    const RING_MAT = new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.55, depthWrite: false });
    const rings = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.04, 8, 32), RING_MAT); r.rotation.x = Math.PI / 2; r.visible = false; scene.add(r); return r; });
    // hearts for happy moments: one InstancedMesh
    const HEARTS = 36;
    const hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshStandardMaterial({ color: '#ff5a7a', emissive: '#ff2050', emissiveIntensity: 0.8 }), HEARTS);
    const hbits = Array.from({ length: HEARTS }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), life: 0 }));
    hearts.frustumCulled = false; scene.add(hearts);
    function burst(at, n = 18) {
      let made = 0;
      for (const b of hbits) if (b.life <= 0 && made < n) { made++; b.p.copy(at); b.v.set((rand() - 0.5) * 3, 2 + rand() * 2.5, (rand() - 0.5) * 3); b.life = 1.4; }
    }

    // -- the HUD: Appa's texts, a meter, the text box, answer buttons, eyelids --------------------------
    const hud = $('khud');
    const phone = document.createElement('div');
    phone.style.cssText = 'position:absolute;left:calc(10px + var(--safe-l));top:calc(108px + var(--safe-t));width:min(62vw,300px);display:flex;flex-direction:column;gap:6px;pointer-events:none;z-index:2';
    hud.append(phone);
    function text(html) {
      const b = document.createElement('div');
      b.style.cssText = 'background:#e9f2ff;color:#1f2340;border-radius:14px 14px 14px 4px;padding:7px 11px;font-size:15px;font-weight:bold;box-shadow:0 3px 8px rgba(0,0,0,.3);animation:kpop .3s ease-out';
      b.innerHTML = html;
      phone.append(b);
      while (phone.children.length > 3) phone.firstChild.remove();
      k.play('buzz');
    }
    const meter = document.createElement('div');
    meter.style.cssText = 'position:absolute;left:50%;top:38%;transform:translateX(-50%);width:min(70vw,340px);height:22px;border-radius:12px;background:rgba(0,0,0,.55);border:2px solid #fff;overflow:hidden;z-index:2';
    meter.innerHTML = '<s style="position:absolute;top:0;bottom:0;background:rgba(143,224,122,.45)"></s><i style="position:absolute;top:0;bottom:0;left:0;width:0"></i><b style="position:absolute;left:0;right:0;top:-1px;text-align:center;color:#fff;font-size:14px;-webkit-text-stroke:0"></b>';
    meter.hidden = true; hud.append(meter);
    const [mZone, mFill, mLabel] = meter.children;
    function showMeter(v, zoneA, zoneB, max, color, label) {
      meter.hidden = false;
      mZone.style.left = `${(zoneA / max) * 100}%`; mZone.style.width = `${((zoneB - zoneA) / max) * 100}%`;
      mFill.style.width = `${clamp(v / max, 0, 1) * 100}%`; mFill.style.background = color;
      mLabel.textContent = label;
    }
    const tb = document.createElement('div'); tb.className = 'kbox'; tb.hidden = true; hud.append(tb);
    const choices = document.createElement('div'); choices.className = 'kchoices'; hud.append(choices);
    const lids = [0, 1].map((j) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:0;right:0;${j ? 'bottom' : 'top'}:0;height:0;background:#000;pointer-events:none;transition:height .12s`; document.body.insertBefore(d, hud); return d; });
    // the text box sits low, over the answers; at the table it goes up top so Appa's face stays in view
    function place(withChoices) {
      if (part === 4) { tb.style.top = 'calc(58px + var(--safe-t))'; tb.style.bottom = 'auto'; }
      else { tb.style.top = 'auto'; tb.style.bottom = withChoices ? 'calc(214px + var(--safe-b))' : 'calc(126px + var(--safe-b))'; }
    }
    function ask(list, onPick) {
      choices.innerHTML = '';
      place(true);
      choices.style.bottom = 'calc(126px + var(--safe-b))';
      list.forEach(([label, value], i) => {
        const b = document.createElement('button');
        b.innerHTML = `${label}`; b.style.fontSize = '19px';
        b.onclick = () => { if (k.mode() !== 'play' || !choices.children.length || (part === 4 && sleepy > 0.9)) return; k.play('select'); choices.innerHTML = ''; place(false); onPick(value, i); };
        choices.append(b);
      });
    }
    window.addEventListener('keydown', (e) => {
      const i = { Digit1: 0, Digit2: 1, Digit3: 2, Numpad1: 0, Numpad2: 1, Numpad3: 2 }[e.code];
      if (i != null && choices.children[i]) choices.children[i].click();
    });
    function say(html) { tb.hidden = false; place(false); tb.innerHTML = html; }

    // -- the state of the night -----------------------------------------------------------------------
    let part, partT, retryAt = 1;
    // part 1
    let dadCar, w, paws, bobUsed, caught, spawnT, wrongCars, barkT = 0;
    // part 2 / script steps
    let script, scriptI, scriptT;
    // part 3
    let snack, need, done, carrying, toast, pour, snackLeft, rumbleT, dogMode, dogT, sitCool, close, frozen;
    // part 4
    let tales, taleI, taleT, typed, answered, talesRight, sleepy, dozes, dozeT, earHint;
    const minuV = new THREE.Vector3();
    const camPos = new THREE.Vector3(-4.5, 1.8, -1.5), camLook = new THREE.Vector3(-4.5, 1.2, -11);
    const wantPos = new THREE.Vector3(), wantLook = new THREE.Vector3();

    // sitting on a chair (seat top 0.53): the hips stay at standing height, so lower the whole figure
    const SIT_Y = { minu: -0.08, jinu: 0, dad: -0.32 };
    const SPOTS = {
      cupboard: { at: [1.6, -3.4], gives: () => (snack === 'cookies' ? 'glass' : 'plate'), ring: [1.6, -3.55] },
      jar: { at: [3.0, -3.4], gives: () => (snack === 'cookies' ? 'cookies' : 'bread'), ring: [3.0, -3.55] },
      toaster: { at: [5.1, -3.4], ring: [5.1, -3.55] },
      fridge: { at: [6.6, -3.2], gives: () => (snack === 'cookies' ? 'milk' : 'jam'), ring: [6.6, -3.35] },
      treats: { at: [6.8, 2.4], gives: () => 'treat', ring: [6.75, 2.4] },
      bowl: { at: [6.4, 3.6], ring: [6.9, 3.6] },
      table: { at: [3.5, 2.3], ring: [3.5, 2.45] },
    };
    const SOURCE = { glass: 'cupboard', plate: 'cupboard', cookies: 'jar', bread: 'jar', milk: 'fridge', jam: 'fridge', treat: 'treats', toast: 'jar' };
    const NAME = { glass: 'a glass', plate: 'a plate', cookies: 'the cookies', bread: 'some bread', milk: 'the milk', jam: 'the jam', treat: 'a doggy treat', toast: 'the toast' };
    const ICON = { glass: '🥛', cookies: '🍪', milk: '🍼', plate: '🍽️', bread: '🍞', jam: '🍓', toast: '🍞' };
    const BLOCKS = [[1, -5, 8, -3.95], [2.35, 0.5, 4.65, 1.9], [-8, 0, -6.5, 3.1], [7.2, 2.1, 8, 2.7], [-5.4, 4.5, -3.6, 5]];

    function setHeld(item) {
      carrying = item;
      for (const [id, m] of Object.entries(held)) m.visible = id === item;
    }
    function startPart(n) {
      part = n; partT = 0;
      dad.visible = n >= 2;
      tb.hidden = true; choices.innerHTML = ''; meter.hidden = true; phone.innerHTML = '';
      for (const r of rings) r.visible = false;
      input.setB(n === 1 ? 'Bob' : n === 3 ? 'Sit!' : '');
      input.setA(n === 1 ? 'A<small>THAT\'S APPA</small>' : n === 3 ? 'A<small>GRAB · GIVE</small>' : n === 4 ? 'A<small>BLINK</small>' : 'A');
      if (n === 1) {
        dadCar = R.pickDadCar(rand); w = { carsSeen: 0, cluesOut: 0, sinceClues: 0, dadDue: 1 + Math.floor(rand() * 3) };
        paws = R.PAWS; bobUsed = false; caught = null; spawnT = 1.2; wrongCars = 0;
        for (const c of cars) { c.visible = false; c.userData.state = 'off'; }
        doorHinge.rotation.y = 0;
        minu.position.set(-5.7, 0, -4.1); minu.rotation.set(0, Math.PI, 0);
        jinu.position.set(-7.0, 0.12, 1.6); jinu.rotation.set(0, Math.PI / 2, 0);
        dad.position.set(-0.8, 0, -30); dad.visible = false;
        dog.position.set(-3.6, 0, 0.6); dog.rotation.y = -0.6;
        bob.position.set(-2.8, 0.86, -4.8); bob.rotation.y = 0.5; bob.visible = true;
        camPos.set(-4.5, 1.8, -1.5); camLook.set(-4.5, 1.2, -11);
        setHeld(null);
        for (const m of Object.values(onTable)) m.visible = false;
        k.goal('Watch for Appa\'s car');
      } else if (n === 2) {
        dad.visible = true;
        const lines = [
          { t: 2.6, say: 'Appa\'s ride pulls up outside. <b>Blink, blink</b> go the lights.', on: () => k.play('flash') },
          { t: 3.2, say: '<b>*creak*</b> The front door opens… and <b>Mung Mung</b> is there first! He knows that smell.', on: () => { k.play('creak'); setTimeout(() => k.play('bark'), 500); } },
          { t: 2.8, say: '<b>Jinu:</b> "DADDY!!!" <b>Minu:</b> "Appa! You\'re home!"', on: () => { burst(new THREE.Vector3(-1.2, 1.8, -3.4), 30); k.play('wag'); } },
          { t: 0, say: '<b>Appa:</b> "Hey, buddy! Hi, boys! I missed you SO much. And I\'m starving. Make me a late snack?"', ask: Object.entries(R.SNACKS).map(([id, s]) => [s.label, id]) },
        ];
        script = lines; scriptI = -1; scriptT = 0;
        k.goal('Appa is home!'); k.score(null);
      } else if (n === 3) {
        snack ??= 'cookies';
        need = R.SNACKS[snack].steps.slice(); done = new Set();
        toast = { state: 'empty', brown: 0 }; pour = null; snackLeft = R.SNACK_TIME; rumbleT = 12;
        dogMode = 'beg'; dogT = 0; sitCool = 0; close = 0; frozen = 0;
        setHeld(null);
        bowlTreat.visible = false; inToaster.visible = false;
        for (const m of Object.values(onTable)) m.visible = false;
        doorHinge.rotation.y = 0;
        minu.position.set(1.5, 0, 0); minu.rotation.set(0, Math.PI, 0);
        dad.visible = true; dad.position.set(3.5, SIT_Y.dad, 0.1); dad.rotation.set(0, 0, 0);
        jinu.position.set(4.1, SIT_Y.jinu, 2.35); jinu.rotation.set(0, Math.PI, 0);
        dog.position.set(4.6, 0, -0.4);
        bob.position.set(2.65, 0.84, 1.55); bob.rotation.y = 0.4;
        for (const c of cars) { c.visible = false; c.userData.state = 'off'; }
        k.goal(`Make Appa's snack: ${snack === 'cookies' ? 'milk and cookies' : 'toast and jam'}`);
        k.big('Snack time!<small>Bring 3 things before Appa\'s tummy gives up</small>', 2.4);
      } else if (n === 4) {
        tales = R.pickTales(rand); taleI = -1; taleT = 0; typed = 0; answered = true; talesRight = 0;
        sleepy = 0; dozes = 0; dozeT = 0; earHint = false;
        setHeld(null);
        for (const id of R.SNACKS[snack].steps) onTable[id === 'bread' ? 'toast' : id].visible = true;
        minu.position.set(2.9, SIT_Y.minu, 2.35); minu.rotation.set(0, Math.PI, 0);
        jinu.position.set(4.1, SIT_Y.jinu, 2.35); jinu.rotation.set(0, Math.PI, 0);
        dad.position.set(3.5, SIT_Y.dad, 0.1); dad.rotation.set(0, 0, 0);
        dog.position.set(4.35, 0, 0.05); dog.rotation.y = -0.4;
        bob.position.set(2.55, 0.84, 1.6); bob.rotation.y = 0.6;
        for (const r of rings) r.visible = false;
        k.goal('True, or a tall tale?');
        k.big('Appa\'s tall tales<small>True, or is he teasing?</small>', 2.4);
        nextTale(1.8);
      } else if (n === 5) {
        meter.hidden = true;
        const mem = k.memory;
        const got = Object.keys(DAY_TALK).map(Number).filter((n2) => mem[`level${n2}`]);
        for (const n2 of [2, 7, 9]) if (got.length < 3 && !got.includes(n2)) got.push(n2);
        const opts = got.slice(0, 3).map((n2) => {
          const [label, line, reply] = DAY_TALK[n2];
          return [label, n2 === 4 && mem.level4?.place === 1 ? ['the race to school', 'Jinu: "I WON the race to school! Vroom vroom!"', reply][1] + '|' + reply : `${line}|${reply}`];
        });
        script = [
          { t: 0, say: '<b>Appa:</b> "Okay, my turn to listen. What was the best part of YOUR day?"', ask: opts },
          { t: 3.4, say: '', fromPick: true },
          { t: 3.4, say: 'Mung Mung puts his big head on Appa\'s knee and sighs a happy doggy sigh.', on: () => k.play('wag') },
          { t: 3.0, say: '<b>Appa:</b> "I\'m so glad to be home. Alright, sleepyheads: teeth, then bed."', on: () => burst(new THREE.Vector3(3.5, 1.8, 1.2), 24) },
        ];
        scriptI = -1; scriptT = 0;
        k.goal('Tell Appa about your day'); k.score(null);
      }
    }

    // -- part 1: the window --------------------------------------------------------------------------
    function revealClue(byBob) {
      if (w.cluesOut === 0) {
        const c = R.COLORS.find((x) => x.id === dadCar.color);
        text(byBob ? `<b>Bob</b> peeks at Mom's phone: "Psst! It's a <b>${c.name}</b> car!"` : `<b>Appa:</b> It's a <b>${c.name}</b> car. 🚗`);
      } else if (w.cluesOut === 1) {
        const r = R.ROOFS.find((x) => x.id === dadCar.roof);
        const what = r.id === 'none' ? 'And <b>nothing</b> on the roof.' : `With <b>${r.name}</b> on the roof!`;
        text(byBob ? `<b>Bob</b> peeks again: "${what.replace(/<\/?b>/g, '')}"` : `<b>Appa:</b> ${what} Almost there!`);
      }
      w.cluesOut++;
      if (w.cluesOut === 2) w.sinceClues = 0;
    }
    function spawnCar() {
      const g = cars.find((c) => c.userData.state === 'off');
      if (!g) return;
      // never two of Appa's rides on the road at once
      const dadOnRoad = cars.some((c) => c.userData.state === 'drive' && c.userData.car?.dad);
      const car = R.nextCar(rand, dadCar, dadOnRoad ? { ...w, cluesOut: 0 } : w);
      dressCar(g, car);
      g.userData.x = -26; g.userData.v = R.carSpeed(w.carsSeen) * (portrait() ? 0.62 : 1); g.userData.state = 'drive'; g.userData.flash = 0;
      g.position.set(-26, 0, -11.6 + (rand() - 0.5) * 0.3);
      g.userData.whooshed = false;
    }
    function carGone(g) {
      const car = g.userData.car;
      g.userData.state = 'off'; g.visible = false;
      w.carsSeen++;
      if (w.cluesOut >= 2) w.sinceClues++;
      if (car.dad && !caught) {
        paws--; wrongCars++;
        text('<b>Appa:</b> Oops, we drove right past the house! 🙃 Going round the block.');
        w.sinceClues = 0; w.dadDue = 2;
        k.play('wrong');
        if (paws <= 0) return lostWindow();
      }
      if (w.carsSeen === R.COLOR_CLUE_AT && w.cluesOut === 0) revealClue(false);
      else if (w.carsSeen === R.ROOF_CLUE_AT && w.cluesOut === 1) revealClue(false);
    }
    function lostWindow() {
      retryAt = 1;
      k.lose('Mung Mung barked at so many cars that he\'s all barked out. Read Appa\'s texts closely: both the color AND the roof have to match!', 'Not that car!');
    }
    function pressWindow() {
      // the car nearest the middle of the window
      let best = null, bd = 1e9;
      for (const g of cars) {
        if (g.userData.state !== 'drive') continue;
        const s = k.worldToScreen(new THREE.Vector3(g.position.x, 1, g.position.z));
        const d = Math.abs(s.x - k.stage.W / 2);
        // only cars that can be seen through the window count
        if (s.x > -60 && s.x < k.stage.W + 60 && g.position.x > -12.5 && g.position.x < 3.5 && d < bd) { bd = d; best = g; }
      }
      if (!best) { k.say('No car in the window right now. Wait for one!', 1.6); return; }
      if (R.isDad(best.userData.car, dadCar)) {
        caught = best; best.userData.state = 'stop'; best.userData.flash = 1.4;
        k.play('star'); k.big('That\'s Appa! 🎉', 1.8);
        burst(new THREE.Vector3(minu.position.x, 2, minu.position.z - 0.3), 20);
        partT = 0;
      } else {
        paws--; wrongCars++; barkT = 1.6;
        k.play('bark');
        const m = R.matches(best.userData.car, dadCar);
        k.say(m ? 'Mung Mung barks: WOOF! Close, but that\'s not Appa. Check both clues!' : 'Mung Mung barks: WOOF WOOF! A stranger! That\'s not Appa.', 2.4);
        best.userData.honk = true;
        if (paws <= 0) lostWindow();
      }
    }
    function updateWindow(dt) {
      if (!w.hello) {
        w.hello = true;
        text('<b>Appa:</b> Landed! 🛬 Getting a ride home now. Watch for me at the window!');
        k.big('Which car is Appa\'s?<small>Read his texts, then press A</small>', 2.4);
      }
      if (!caught) {
        spawnT -= dt;
        const busy = cars.some((c) => c.userData.state === 'drive' && c.position.x < 1);
        if (spawnT <= 0 && !busy) { spawnCar(); spawnT = 0.6 + rand() * 1.4; }
        if (input.pressA()) pressWindow();
        if (input.pressB()) {
          if (!bobUsed && w.cluesOut < 2) { bobUsed = true; revealClue(true); k.play('chime'); input.setB(''); }
          else k.say('Bob: "You know everything now. Look closely!"', 1.6);
        }
      } else if (partT > 3.2) return startPart(2);
      k.score(`${'🐾'.repeat(Math.max(0, paws))}${'▫️'.repeat(R.PAWS - Math.max(0, paws))} · Bob ${bobUsed ? '✓' : '✋'}`);
    }

    // -- part 3: the kitchen ---------------------------------------------------------------------------
    const near = (spot) => {
      const p = minu.position;
      if (spot === 'table') return p.x > 2.35 - 0.9 && p.x < 4.65 + 0.9 && p.z > 0.5 - 0.9 && p.z < 1.9 + 0.9;
      const [x, z] = SPOTS[spot].at;
      return Math.hypot(p.x - x, p.z - z) < 1.15;
    };
    function nextNeeds() {
      const out = new Set();
      for (const id of need) if (!done.has(id)) {
        if (id === 'milk' && !done.has('glass')) continue;
        if (id === 'jam' && !done.has('plate')) continue;
        out.add(id);
      }
      return out;
    }
    function updateGoal() {
      const list = R.SNACKS[snack].steps.map((id) => `${done.has(id) ? '✅' : ICON[id]}`).join(' ');
      k.goal(`Appa's snack: ${list}`);
    }
    function deliver() {
      const id = carrying === 'toast' ? 'bread' : carrying;
      if (!need.includes(id) || done.has(id)) { k.say(`Appa: "Thanks, but I don't need ${NAME[carrying]}."`, 1.8); return; }
      if (id === 'bread' && carrying === 'bread') { k.say('Appa: "Raw bread? Toast it first, please! 🍞"', 1.8); return; }
      if (id === 'milk' && !done.has('glass')) { k.say('Appa: "Milk… into what? Bring a glass first! 🥛"', 1.8); return; }
      if (id === 'jam' && !done.has('plate')) { k.say('Appa: "Jam on the table? A plate first, please! 🍽️"', 1.8); return; }
      if (id === 'milk') { pour = { level: 0, holding: false }; k.say('Hold <b>A</b> to pour. Let go at the line!', 2.2); return; }
      finishItem(id);
    }
    function finishItem(id) {
      done.add(id); setHeld(null);
      onTable[id === 'bread' ? 'toast' : id].visible = true;
      k.play('deliver');
      burst(new THREE.Vector3(3.5, 1.3, 1.2), 10);
      updateGoal();
      if (need.every((x) => done.has(x))) {
        k.big('Snack served! 😋', 2);
        k.say(`Appa: "${snack === 'cookies' ? 'Milk and cookies, just like when I was a kid!' : 'Golden toast and strawberry jam. Perfect!'}"`, 2.6);
        part = 3.5; partT = 0;
      }
    }
    function act() {
      if (pour) return;
      const order = ['table', 'toaster', 'bowl', 'cupboard', 'jar', 'fridge', 'treats'];
      const spot = order.find(near);
      if (!spot) { k.say('Walk up to the counter, the fridge or the table, then press A.', 1.6); return; }
      if (spot === 'table') { if (carrying) deliver(); else k.say(`Appa: "Still waiting for ${[...nextNeeds()].map((id) => NAME[id]).join(' and ') || 'the toast'}!"`, 1.8); return; }
      if (spot === 'bowl') {
        if (carrying === 'treat') { setHeld(null); bowlTreat.visible = true; dogMode = 'eat'; dogT = R.TREAT_TIME; k.play('wag'); k.say('Mung Mung trots to his bowl. Crunch crunch! He\'s busy for a while.', 2.2); }
        else k.say('Mung Mung\'s bowl. A treat would keep him busy!', 1.6);
        return;
      }
      if (spot === 'toaster') {
        if (toast.state === 'in') {
          const r = R.toastResult(toast.brown);
          if (r === 'pale') { k.say('Still pale. Let it toast a bit more!', 1.4); k.play('back'); return; }
          toast.state = 'empty'; inToaster.visible = false; k.play('toastpop'); setHeld('toast');
          if (r === 'golden') { k.play('star'); k.say('Perfect golden toast! ✨', 1.6); } else k.say('A little dark… Appa likes it crispy anyway.', 1.8);
          return;
        }
        if (carrying === 'bread') { setHeld(null); toast = { state: 'in', brown: 0 }; inToaster.visible = true; k.play('click'); k.say('The toaster hums. Press A to pop it when it\'s golden!', 2); }
        else k.say(snack === 'toast' ? 'Bring bread from the bread box first.' : 'Appa wants cookies tonight, not toast.', 1.6);
        return;
      }
      const item = SPOTS[spot].gives();
      if (carrying === item) return;
      if (carrying && carrying !== 'toast') k.say(`Put back ${NAME[carrying]}, took ${NAME[item]}.`, 1.4);
      else if (carrying === 'toast') { k.say('Hands full of toast! Take it to the table first.', 1.6); return; }
      setHeld(item);
      k.play('select');
    }
    function snatch() {
      const lost = carrying;
      setHeld(null);
      if (pour) { pour = null; meter.hidden = true; }
      k.play('gulp');
      k.big('GULP! 🐶', 1.2);
      k.say(lost === 'treat' ? 'Mung Mung ate the treat right out of your hand. Ha!' : `Mung Mung gobbled ${NAME[lost]}! Get ${lost === 'toast' ? 'more bread' : 'more'}. Try "Sit!" (B).`, 2.4);
      dogMode = 'chew'; dogT = 2.2;
    }
    function updateKitchen(dt, t) {
      snackLeft -= dt;
      rumbleT -= dt;
      if (rumbleT <= 0) { rumbleT = snackLeft < 25 ? 7 : 14; k.play('rumble'); k.say(snackLeft < 25 ? 'Appa: "My tummy is SO loud. Hurry!"' : 'Appa\'s tummy grumbles: grrrowl.', 1.6); }
      if (snackLeft <= 0) {
        retryAt = 3;
        return k.lose('Appa waited so long for his snack that he fell asleep at the table, snoring. Try again: and watch out for Mung Mung!', 'Appa dozed off');
      }
      // Minu walks (not while pouring)
      frozen = Math.max(0, frozen - dt);
      let moving = false;
      if (!pour && !frozen) {
        const len = Math.hypot(input.x, input.y);
        if (len > 0.15) {
          const sp = 3.3 * Math.min(1, len);
          minuV.set(input.x / Math.max(1, len), 0, input.y / Math.max(1, len)).multiplyScalar(sp * dt);
          minu.position.add(minuV);
          turnTo(minu, Math.atan2(input.x, input.y), dt, 12);
          moving = true;
        }
        if (input.pressA()) act();
      }
      // walls and furniture
      minu.position.x = clamp(minu.position.x, -7.6, 7.6); minu.position.z = clamp(minu.position.z, -4.6, 4.6);
      for (const [x0, z0, x1, z1] of BLOCKS) {
        const p = minu.position, r = 0.3;
        if (p.x > x0 - r && p.x < x1 + r && p.z > z0 - r && p.z < z1 + r) {
          const dx = Math.min(p.x - (x0 - r), x1 + r - p.x), dz = Math.min(p.z - (z0 - r), z1 + r - p.z);
          if (dx < dz) p.x = p.x - (x0 - r) < x1 + r - p.x ? x0 - r : x1 + r; else p.z = p.z - (z0 - r) < z1 + r - p.z ? z0 - r : z1 + r;
        }
      }
      animateKid(minu, dt, moving, carrying ? true : null, t, { speed: moving ? 3.3 : 0 });
      // the milk: hold A to pour, let go at the line
      if (pour) {
        if (input.aHeld) { pour.holding = true; pour.level += dt * R.POUR_RATE; }
        if (pour.level > 1) { k.play('splash'); k.say('Splash! Too much, it spilled. Wipe it up and pour again.', 2); pour = null; frozen = 1.6; meter.hidden = true; input.clear(); }
        else if (pour.holding && !input.aHeld) {
          const r = R.pourResult(pour.level);
          pour.holding = false;
          if (r === 'good') { k.play('pour'); k.play('star'); k.say('Right to the line! 🥛', 1.4); pour = null; meter.hidden = true; finishItem('milk'); input.clear(); }
          else { k.say('A bit more, Appa\'s thirsty! Hold A again.', 1.4); }
        }
        if (pour) showMeter(pour.level, R.GOOD_MIN, 1, 1.05, '#f4f4f0', 'Pour to the green part');
      } else if (toast.state === 'in') {
        toast.brown += dt * R.TOAST_RATE;
        toasterGlow.material.emissiveIntensity = 1.4 + Math.sin(t * 8) * 0.3;
        inToaster.material.color.setRGB(0.91 - toast.brown * 0.55, 0.78 - toast.brown * 0.6, 0.54 - toast.brown * 0.45);
        showMeter(toast.brown, 0.55, 0.85, 1.25, toast.brown > 0.85 ? '#7a4a20' : '#e0a050', 'Toast: pop it when golden');
        if (toast.brown > 1.25) {
          toast = { state: 'empty', brown: 0 }; inToaster.visible = false; k.play('toastpop'); k.play('wrong');
          k.say('Burnt! 💨 Black as Mung Mung. Get new bread.', 2.2);
        }
      } else { meter.hidden = true; toasterGlow.material.emissiveIntensity = 0; }
      // "Sit!"
      sitCool = Math.max(0, sitCool - dt);
      if (input.pressB()) {
        const d = dog.position.distanceTo(minu.position);
        if (dogMode === 'sit' || dogMode === 'eat') k.say('He\'s already being good.', 1.2);
        else if (sitCool > 0) k.say('Mung Mung pretends not to hear. Wait a moment.', 1.4);
        else if (d > 4) k.say('He\'s too far away to hear you.', 1.2);
        else { dogMode = 'sit'; dogT = R.SIT_TIME; sitCool = R.SIT_TIME + R.SIT_COOL; k.play('wag'); k.say('"Mung Mung, SIT!" Good boy!', 1.4); close = 0; }
      }
      // Mung Mung: follows the food, sits, eats his treat, chews, or begs by Appa
      dogT -= dt;
      if ((dogMode === 'sit' || dogMode === 'eat' || dogMode === 'chew') && dogT <= 0) { dogMode = 'beg'; bowlTreat.visible = false; }
      const wantsFood = carrying && R.FOOD.has(carrying);
      if (dogMode === 'beg' && wantsFood) dogMode = 'follow';
      if (dogMode === 'follow' && !wantsFood) dogMode = 'beg';
      let target = null, sp = 0;
      if (dogMode === 'follow') { target = minu.position; sp = 2.3 + (R.SNACK_TIME - snackLeft) * 0.012; }
      else if (dogMode === 'beg') { target = new THREE.Vector3(4.4, 0, -0.1); sp = 2.2; }
      else if (dogMode === 'eat') { target = new THREE.Vector3(6.9, 0, 3.0); sp = 3; }
      else if (dogMode === 'chew') { target = new THREE.Vector3(5.8, 0, 3.6); sp = 2; }
      let dstate = dogMode === 'sit' ? 'sit' : 'stand';
      if (target) {
        const to = target.clone().sub(dog.position); to.y = 0;
        const d = to.length(), stopAt = dogMode === 'follow' ? 0.5 : 0.15;
        if (d > stopAt) { to.multiplyScalar(Math.min(d - stopAt, sp * dt) / d); dog.position.add(to); turnTo(dog, Math.atan2(to.x, to.z), dt, 8); dstate = dogMode === 'follow' ? 'run' : 'walk'; }
        else if (dogMode === 'eat') dstate = 'lick';
        else if (dogMode === 'beg') { dstate = 'sit'; turnTo(dog, Math.atan2(dad.position.x - dog.position.x, dad.position.z - dog.position.z), dt, 4); }
      }
      if (dogMode === 'chew') dstate = 'lick';
      animateDog(dog, dstate, dt, t);
      if (dogMode === 'follow') {
        const s = R.sniff(close, dog.position.distanceTo(minu.position), dt, carrying);
        close = s.close;
        if (s.snatch) snatch();
      } else close = 0;
      // the rings show where the next things are
      const want = [...nextNeeds()].map((id) => (id === 'bread' && toast.state === 'in' ? 'toaster' : SOURCE[id]));
      if (carrying && carrying !== 'treat' && (need.includes(carrying === 'toast' ? 'bread' : carrying))) want.length = 0, want.push(carrying === 'bread' ? 'toaster' : 'table');
      if (carrying === 'treat') want.length = 0, want.push('bowl');
      rings.forEach((r, i) => {
        const s = want[i] && SPOTS[want[i]];
        r.visible = !!s;
        if (s) { r.position.set(s.ring[0], 0.03 + Math.sin(t * 4) * 0.01, s.ring[1]); r.scale.setScalar(1 + Math.sin(t * 4 + i) * 0.08); }
      });
      const secs = Math.ceil(Math.max(0, snackLeft));
      k.score(`${secs <= 20 ? '😫' : '😋'} ${secs}s${close > 0.3 ? ' · 🐶 sniff sniff!' : ''}`);
      // Appa and Jinu at the table
      animateKid(dad, dt, false, null, t, { sit: true, speed: 0 });
      animateKid(jinu, dt, false, null, t, { sit: true, speed: 0 });
    }

    // -- part 4: tall tales ----------------------------------------------------------------------------
    let nextIn = 0;
    function nextTale(wait = 0) { nextIn = wait; }
    function beginTale() {
      taleI++;
      if (taleI >= tales.length) { startPart(5); return; }
      taleT = 0; typed = 0; answered = false;
      say('');
    }
    function answer(believe) {
      answered = true;
      const tale = tales[taleI];
      const right = R.judgeTale(tale, believe);
      if (right) { talesRight++; k.play('star'); burst(new THREE.Vector3(2.9, 1.8, 2.2), 8); }
      else k.play('laugh');
      let line;
      if (!tale.fib) line = right ? '<b>Appa:</b> "It\'s true! I promise. I\'ll show you the photo tomorrow."' : '<b>Appa:</b> "No, really, it\'s TRUE! Look, my ears are still."';
      else if (right) { line = '<b>Appa</b> laughs: "Ha! You got me. I was only teasing."'; k.play('laugh'); }
      else {
        line = '<b>Appa</b> laughs: "Gotcha! That one was a tall tale."';
        if (!earHint) { earHint = true; line += ' <b>Bob</b> whispers: "Psst… watch his ear. He tugs it when he\'s teasing!"'; }
      }
      say(`${line} <span style="opacity:.6">(${talesRight}/${taleI + 1})</span>`);
      nextTale(3.4);
    }
    function updateTales(dt, t) {
      // sleepy eyes: tap A to blink
      if (dozeT > 0) {
        dozeT -= dt;
        if (dozeT <= 0) { sleepy = 0.35; k.say('Appa: "Minu? Still with me, buddy?" Minu blinks awake.', 2); }
      } else {
        sleepy = clamp(sleepy + dt * R.sleepRate(Math.max(0, taleI)), 0, 1);
        if (input.pressA()) { sleepy = Math.max(0, sleepy - R.BLINK); k.play('tap'); }
        if (sleepy >= 1) {
          dozes++;
          k.play('snore');
          if (dozes >= R.DOZES) {
            retryAt = 4;
            return k.lose('Minu fell fast asleep at the table, and Appa carried him up to bed. Sweet dreams! Try again to hear all of Appa\'s stories: keep tapping A to stay awake.', 'Zzz…');
          }
          dozeT = 1.8; k.big(`Zzz… <small>${R.DOZES - dozes} nod${R.DOZES - dozes === 1 ? '' : 's'} left</small>`, 1.6);
        }
      }
      const eyes = dozeT > 0 ? 1 : sleepy;
      for (const b of choices.children) b.disabled = eyes > 0.9;
      // the tale types out, then the answers come up
      if (nextIn > 0) { nextIn -= dt; if (nextIn <= 0) beginTale(); }
      const tale = taleI >= 0 && taleI < tales.length ? tales[taleI] : null;
      if (tale && !answered) {
        taleT += dt;
        const full = tale.text;
        if (typed < full.length) {
          const before = Math.floor(typed);
          typed = Math.min(full.length, typed + dt * 34);
          if (Math.floor(typed) !== before && Math.floor(typed) % 3 === 0) k.play('type');
          say(`<b>Appa:</b> "${full.slice(0, Math.floor(typed))}"`);
          if (typed >= full.length) ask([['😮 Really?!', true], ['😜 No way!', false]], (v) => answer(v));
        }
      }
      // Appa tugs his ear when he fibs (while he tells it and while you decide), Mung Mung tilts his head
      const fibbing = tale && tale.fib && !answered;
      const tug = fibbing && Math.sin(taleT * 1.6) > -0.7;     // hand up at his ear most of the time, with a little tug
      animateKid(dad, dt, false, null, t, { sit: true, speed: 0 });
      if (tug) { const a = dad.userData.arms[1], e = dad.userData.elbows[1]; a.rotation.x = -2.5; a.rotation.z = -0.55; e.rotation.x = -1.9; }
      dad.userData.head.rotation.z += tug ? 0.12 : 0;
      animateKid(minu, dt, false, null, t, { sit: true, speed: 0 });
      animateKid(jinu, dt, false, null, t, { sit: true, speed: 0 });
      minu.userData.head.rotation.x = eyes * 0.55;
      animateDog(dog, fibbing ? 'sit' : 'stand', dt, t);
      if (fibbing) dog.userData.head.rotation.z = 0.45;
      k.score(`⭐ ${talesRight} · 😴 ${'💤'.repeat(dozes)}${'○'.repeat(R.DOZES - dozes)}`);
      return eyes;
    }

    // -- the little scripted scenes (parts 2 and 5) ----------------------------------------------------
    let pickedReply = '';
    function updateScript(dt) {
      if (scriptI >= 0 && script[scriptI].ask) return;      // waiting for an answer
      scriptT -= dt;
      if (input.pressA() && scriptI >= 0 && scriptT > 0.2) scriptT = 0.2;   // A to hurry it along
      if (scriptT > 0) return;
      scriptI++;
      if (scriptI >= script.length) {
        if (part === 5) {
          snackLeft ??= 0; talesRight ??= 0; wrongCars ??= 0;
          const s = R.stars({ wrongCars, snackLeft, talesRight });
          tb.hidden = true;
          retryAt = 1;
          k.remember({ level16: { stars: s, tales: talesRight } });
          k.win(`Appa is home, his tummy is full, and Mung Mung is the happiest dog in the world. ${'⭐'.repeat(s)}${'☆'.repeat(3 - s)}<br><small>${wrongCars ? `${wrongCars} wrong car${wrongCars > 1 ? 's' : ''}` : 'Spotted Appa first try'} · snack with ${Math.max(0, Math.round(snackLeft))} s to spare · ${talesRight} of ${R.TALE_COUNT} tales called right</small>`, 'Welcome home, Appa');
        }
        return;
      }
      const s = script[scriptI];
      scriptT = s.t;
      s.on?.();
      if (s.fromPick) say(pickedReply);
      else say(s.say + (s.ask ? '' : ' <span style="opacity:.6">▼</span>'));
      if (s.ask) {
        ask(s.ask, (v, i) => {
          if (part === 2) { snack = v; k.say(`Appa: "${v === 'cookies' ? 'Milk and cookies it is!' : 'Toast with jam! Good choice.'}"`, 1.8); startPart(3); }
          else {
            const [line, reply] = String(v).split('|');
            pickedReply = `<b>${line.replace(/^(\w+):/, '$1:</b>')} ${reply.replace(/^Appa:/, '<b>Appa:</b>')} <span style="opacity:.6">▼</span>`;
            if (i >= 0) { k.play('wag'); burst(new THREE.Vector3(3, 1.8, 2.2), 12); }
            scriptT = 0; script[scriptI] = { ...s, ask: null };
          }
        });
      }
    }

    // a retry starts at the part that was lost (the snack Appa asked for is kept)
    function reset() {
      const at = retryAt;
      retryAt = 1;
      if (at === 1) snack = null; else snack ??= 'cookies';
      startPart(at);
    }
    // debug hooks for testing (?shots)
    if (new URLSearchParams(location.search).has('shots')) window.__l16 = { go: (n, s = 'cookies') => { snack = s; startPart(n); }, st: () => ({ part, paws, w, dadCar, carrying, done: done && [...done], snackLeft, toast, pour, dogMode, taleI, fib: tales?.[taleI]?.fib, talesRight, sleepy, dozes, cars: cars.map((c) => c.userData.state + ':' + c.position.x.toFixed(1) + ':' + (c.userData.car?.dad ? 'APPA' : '')) }), minu, dog, cars };

    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        // the rain and the passing cars run all the time, so the window is alive behind the cards
        rain.visible = part <= 2;
        if (rain.visible) {
          for (let i = 0; i < RAIN; i++) {
            const d = drops[i];
            d.y -= dt * 9; d.x += dt * 1.2;
            if (d.y < 0) { d.y += 7; d.x = -14 + rand() * 20; }
            m4.makeTranslation(d.x, d.y, d.z); rain.setMatrixAt(i, m4);
          }
          rain.instanceMatrix.needsUpdate = true;
        }
        for (const g of cars) {
          const u = g.userData;
          if (u.state === 'drive' && run && part === 1) {
            g.position.x += u.v * dt;
            if (!u.whooshed && g.position.x > -10) { u.whooshed = true; k.play('car'); }
            if (u.honk) { u.honk = false; setTimeout(() => k.play('honk'), 250); }
            if (g.position.x > 24) carGone(g);
          } else if (u.state === 'stop') {
            // Appa's ride slows down and stops by the driveway, then flashes its lights
            const to = -0.8 - g.position.x;
            g.position.x += Math.sign(to) * Math.min(Math.abs(to), Math.max(0.6, Math.abs(to) * 1.6) * dt);
          }
          if (u.flash > 0) { u.flash -= dt; u.head.emissiveIntensity = Math.floor(u.flash * 6) % 2 ? 6 : 1; if (u.flash <= 0) k.play('flash'); } else u.head.emissiveIntensity = 2.2;
        }
        // happy hearts
        let hi = 0;
        for (const b of hbits) {
          if (b.life > 0) { b.life -= dt; b.v.y -= dt * 4; b.p.addScaledVector(b.v, dt); }
          const s = b.life > 0 ? Math.min(1, b.life * 2) : 0;
          m4.makeScale(s, s * 0.9, s).setPosition(b.life > 0 ? b.p : new THREE.Vector3(0, -9, 0));
          hearts.setMatrixAt(hi++, m4);
        }
        hearts.instanceMatrix.needsUpdate = true;
        pendant.intensity = 18 + Math.sin(t * 3) * 0.4;
        shade.visible = part < 3;     // it would hide the table (the light stays on)

        let eyes = 0;
        if (run) {
          partT += dt;
          if (part === 1) updateWindow(dt);
          else if (part === 2) updateScript(dt);
          else if (part === 3) updateKitchen(dt, t);
          else if (part === 3.5) {
            animateKid(minu, dt, false, 'cheer', t); animateKid(jinu, dt, false, 'cheer', t, { sit: true, speed: 0 });
            animateKid(dad, dt, false, null, t, { sit: true, speed: 0 }); animateDog(dog, 'sit', dt, t);
            for (const r of rings) r.visible = false;
            if (partT > 2.6) startPart(4);
          } else if (part === 4) eyes = updateTales(dt, t) || 0;
          else if (part === 5) { updateScript(dt); animateKid(minu, dt, false, null, t, { sit: true, speed: 0 }); animateKid(jinu, dt, false, null, t, { sit: true, speed: 0 }); animateKid(dad, dt, false, null, t, { sit: true, speed: 0 }); animateDog(dog, 'sit', dt, t); }
        }
        // part 1 and 2 people
        if (part === 1) {
          const cheer = caught && partT < 2.6;
          animateKid(minu, dt, false, cheer ? 'cheer' : null, t);
          animateKid(jinu, dt, false, null, t, { sit: true, speed: 0, nap: true });
          // Mung Mung jumps up and barks at a wrong car
          barkT = Math.max(0, barkT - dt);
          animateDog(dog, barkT > 0 ? 'bark' : 'sit', dt, t);
          turnTo(dog, barkT > 0 ? Math.PI : -0.6, dt, 6);
        }
        if (part === 2) {
          const step = scriptI;
          // Appa walks up the path and in; the door swings open; Mung Mung races there
          const dadTo = step >= 1 ? new THREE.Vector3(-1.2, 0, -3.3) : new THREE.Vector3(-0.8, 0, -7);
          if (step < 1 && dad.position.z < -9) dad.position.set(-0.8, 0, -10.2);
          const was = dad.position.clone();
          dad.position.lerp(dadTo, Math.min(1, dt * (step >= 1 ? 1.4 : 0.9)));
          dad.lookAt(step >= 2 ? new THREE.Vector3(-3, 0, -2) : dadTo.clone().add(new THREE.Vector3(0, 0, 1)));
          animateKid(dad, dt, was.distanceTo(dad.position) > dt * 0.3, step >= 2 ? 'cheer' : null, t);
          doorHinge.rotation.y += ((step >= 1 ? -1.6 : 0) - doorHinge.rotation.y) * Math.min(1, dt * 3);
          const dogTo = step >= 1 ? dad.position.clone().add(new THREE.Vector3(-0.6, 0, 0.6)) : new THREE.Vector3(-1.6, 0, -3.8);
          const dw = dog.position.clone();
          dog.position.lerp(dogTo, Math.min(1, dt * 2.4));
          const dmove = dw.distanceTo(dog.position) > dt * 0.4;
          if (dmove) dog.lookAt(dogTo.x, 0, dogTo.z);
          animateDog(dog, dmove ? 'run' : step >= 1 ? 'bark' : 'stand', dt, t);
          for (const [kid, to] of [[minu, new THREE.Vector3(-2.4, 0, -2.6)], [jinu, new THREE.Vector3(-2.0, 0, -1.8)]]) {
            const kw = kid.position.clone();
            if (step >= 2) { kid.position.y = 0; kid.rotation.x = 0; kid.position.lerp(to, Math.min(1, dt * 2.2)); kid.lookAt(dad.position.x, 0, dad.position.z); }
            animateKid(kid, dt, step >= 2 && kw.distanceTo(kid.position) > dt * 0.3, step >= 2 ? 'cheer' : null, t, step < 2 && kid === jinu ? { sit: true, speed: 0, nap: step < 2 } : null);
          }
        }
        if (part === 3 || part === 3.5) {
          for (const [id, m] of Object.entries(held)) if (m.visible) { m.position.copy(minu.position); m.position.y = 1.05; m.position.x += Math.sin(minu.rotation.y) * 0.3; m.position.z += Math.cos(minu.rotation.y) * 0.3; void id; }
        }
        // eyelids (only at the table)
        const lid = `${Math.round((part === 4 ? eyes : 0) * 50)}vh`;
        lids.forEach((d) => { d.style.height = lid; });

        // the camera glides between the parts
        const P = portrait();
        if (part === 1) {
          if (caught) { wantPos.set(-3.2, 2.2, P ? -1 : -0.2); wantLook.set(-1.4, 1, -10); }
          else if (P) { wantPos.set(-4.5, 1.65, -3.3); wantLook.set(-4.5, 1.15, -11.6); }
          else { wantPos.set(-4.5, 1.9, -1.4); wantLook.set(-4.5, 1.1, -11.6); }
        } else if (part === 2) { wantPos.set(-0.2, 3.1, P ? 6.5 : 3.6); wantLook.set(-2.0, 1.1, -3.6); }
        else if (part === 3 || part === 3.5) { wantPos.set(P ? 4.2 : 3.4, P ? 12 : 8.4, P ? 9.8 : 8.2); wantLook.set(P ? 4.2 : 3.4, 0, P ? 0 : -0.4); }
        else { wantPos.set(1.9, 2.2, P ? 6.2 : 4.6); wantLook.set(3.7, 1.35, 0.2); }
        const kk = part === 1 && !caught ? 1 : Math.min(1, dt * 2.2);
        if (partT < 0.05 && part === 1) { camPos.copy(wantPos); camLook.copy(wantLook); }
        camPos.lerp(wantPos, kk); camLook.lerp(wantLook, kk);
        camera.position.copy(camPos); camera.lookAt(camLook);
        const fov = part === 1 && P && !caught ? 72 : 50;
        if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
      },
    };
  },
});
