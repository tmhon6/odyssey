// Level 16: Eumaeus, 8:45 pm. Dad is home from his trip! A cozy talking scene at the kitchen table,
// like a quiet inn in an old role-playing game: slow text boxes, a dim lamp, a late snack. Mung Mung,
// the big black dog, is the first to greet Dad at the door. The only trouble: Minu is so sleepy.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, THREE, animateKid, mat, clamp } from '../kit/kit.js';
import { makeDog, animateDog } from '../cast.js';

level({
  n: 16,
  intro: 'The front door opens: Dad is home from his trip! Mung Mung gets there first. Now it\'s a late snack at the kitchen table and a slow, sleepy talk.',
  how: ['Tap <b>A</b> (or Space) to read on. Tap a choice to answer Dad.', 'Minu is SO sleepy: if his eyes start to close, tap <b>A</b> to blink awake.'],
  a: 'A', tune: { beat: 0.5, lead: 'sine', volume: 0.14, bass: [48, 45, 41, 43], melody: [[64, 2], [67, 2], [72, 2], [71, 2], [69, 2], [67, 2], [65, 4]] },
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#0e1224', sun: 0.5, sunColor: '#8090c0', dir: [-6, 10, 2], hemi: 0.25, ground: '#2a2018' });
    scene.add(box(14, 0.2, 12, '#7a5a3a', [0, -0.1, 0], { rough: 0.6 }));
    scene.add(box(14, 5, 0.2, '#d8c8a8', [0, 2.5, -5]), box(0.2, 5, 12, '#d0c0a0', [-7, 2.5, 0]));
    // the front door, glowing with the porch light
    const door = box(1.6, 2.6, 0.12, mat('#ffe0a0', { emissive: '#ffcf80', glow: 0.9 }), [4.5, 1.3, -4.9], { shadow: false });
    scene.add(door);
    // table, chairs, the lamp over the table
    scene.add(box(2.6, 0.12, 1.6, '#8a5a3a', [0, 0.85, 0]));
    for (const [x, z] of [[-1.1, -0.6], [1.1, -0.6], [-1.1, 0.6], [1.1, 0.6]]) scene.add(cyl(0.06, 0.06, 0.85, '#5a3a22', [x, 0.42, z]));
    const lampLight = new THREE.PointLight('#ffc27a', 14, 7, 1.8);
    lampLight.position.set(0, 2.4, 0); lampLight.castShadow = true;
    scene.add(lampLight, cyl(0.25, 0.5, 0.35, mat('#ffcf80', { emissive: '#ffb050', glow: 1.2 }), [0, 2.6, 0], { shadow: false }), cyl(0.01, 0.01, 1.6, '#333', [0, 3.6, 0]));
    // the snack
    const snack = new THREE.Group();
    snack.add(cyl(0.2, 0.2, 0.02, '#ffffff', [-0.5, 0.92, 0.2]), cyl(0.07, 0.07, 0.25, '#f4f4f0', [0.4, 1.03, 0.3]), cyl(0.07, 0.07, 0.25, '#f4f4f0', [-0.4, 1.03, -0.3]));
    for (let i = 0; i < 4; i++) snack.add(cyl(0.06, 0.06, 0.02, '#a8743a', [-0.5 + (i % 2) * 0.1, 0.94 + i * 0.02, 0.2 + (i > 1 ? 0.05 : 0)]));
    snack.visible = false; scene.add(snack);
    const minu = cast.minu(), jinu = cast.jinu(), dad = cast.dad();
    scene.add(minu, jinu, dad);
    // Mung Mung: a big black dog
    const dog = makeDog();
    const black = new Set(['6b4a32', 'e6d2b0', '3f2b1f']);
    dog.traverse((m) => {
      if (m.isMesh && black.has(m.material.color?.getHexString?.())) { m.material = m.material.clone(); m.material.color.set(m.material.color.getHexString() === 'e6d2b0' ? '#2e2e33' : '#141417'); }
    });
    dog.scale.setScalar(1.6);
    scene.add(dog);
    // the text box
    const tb = document.createElement('div');
    tb.className = 'kbox';
    tb.style.bottom = 'calc(126px + var(--safe-b))';
    document.getElementById('khud').append(tb);
    const choices = document.createElement('div');
    choices.className = 'kchoices';
    choices.style.bottom = 'calc(126px + var(--safe-b))';
    document.getElementById('khud').append(choices);
    // the eyelids
    const lids = [0, 1].map((j) => { const d = document.createElement('div'); d.style.cssText = `position:fixed;left:0;right:0;${j ? 'bottom' : 'top'}:0;height:0;background:#000;pointer-events:none;transition:height .15s`; document.body.insertBefore(d, document.getElementById('khud')); return d; });

    const mem = k.memory;
    const day = [];
    if (mem.level4) day.push(['the kart race', mem.level4.place === 1 ? 'Jinu: "I WON the race to school! Vroom vroom!"' : 'Jinu: "I drove a race car to school!"']);
    if (mem.level12) day.push(['the big kid at the park', 'Minu: "There was a big kid at the park. I stood up to him, and Rhino helped."']);
    if (mem.level13) day.push(['the fireworks', 'Minu: "We found Jinu\'s shoe with fireworks! Ruby helped."']);
    if (mem.level14) day.push(['the new baby', 'Jinu: "The baby next door is SO small. She smiled at me."']);
    while (day.length < 3) day.push([['the math test', 'the library', 'show and tell'][day.length], ['Minu: "I got a gold star in math, I think."', 'Minu: "I won a debate in the library!"', 'Jinu: "Everybody got one of my drawings!"'][day.length]]);
    const SCRIPT = [
      { who: 'dad-in', text: '<b>*creak*</b> The front door opens…' },
      { text: '<b>Mung Mung</b> leaps up and runs to the door, tail wagging. He knows that smell: it\'s <b>Dad</b>!' },
      { text: '<b>Dad:</b> "Hey, buddy! Hi Mung Mung! Did you miss me? Where are my boys?"' },
      { text: '<b>Jinu:</b> "DADDY!!!" <b>Minu:</b> "Dad! You\'re home!"' },
      { text: '<b>Dad:</b> "I\'m starving. How about a late snack before bed?"', choose: [['Milk and cookies 🍪', 'Milk and cookies it is.'], ['Toast with jam 🍞', 'Toast with jam! Good choice.']] },
      { who: 'snack', text: 'Dad sets the snack out under the lamp. The kitchen is warm and quiet.' },
      { text: '<b>Dad:</b> "So. Tell me one thing that happened today."', choose: day.slice(0, 3).map(([a, b]) => [a, b]) },
      { text: '<b>Dad:</b> "Wow. That sounds like a big day. I\'m proud of you two."' },
      { text: 'Mung Mung puts his head on Dad\'s knee and sighs a big doggy sigh.' },
      { text: '<b>Dad:</b> "Alright, sleepyheads. Teeth, then bed."' },
    ];
    let step, sleepy, dozeT, choosing, dogT;
    function show() {
      const s = SCRIPT[step];
      tb.innerHTML = s.text + (s.choose ? '' : ' <span style="opacity:.6">▼</span>');
      choices.innerHTML = '';
      choosing = !!s.choose;
      tb.hidden = choosing;
      if (s.who === 'snack') snack.visible = true;
      if (s.choose) {
        tb.hidden = false;
        tb.style.bottom = 'calc(210px + var(--safe-b))';
        for (const [label, reply] of s.choose) {
          const b = document.createElement('button');
          b.textContent = label; b.style.fontSize = '18px';
          b.onclick = () => { if (k.mode() !== 'play' || sleepy > 0.95) return; k.play('select'); choosing = false; choices.innerHTML = ''; tb.style.bottom = 'calc(126px + var(--safe-b))'; tb.innerHTML = `${reply} <span style="opacity:.6">▼</span>`; sleepy = Math.max(0, sleepy - 0.3); };
          choices.append(b);
        }
      } else tb.style.bottom = 'calc(126px + var(--safe-b))';
      k.play('type');
    }
    function next() {
      if (choosing) return;
      step++;
      if (step >= SCRIPT.length) { tb.hidden = true; k.remember({ level16: true }); k.win('Full tummies, a happy dog, and Dad home again. Time for teeth.', 'Welcome home, Dad'); return; }
      show();
    }
    function reset() { step = 0; sleepy = 0; dozeT = 0; dogT = 0; snack.visible = false; choosing = false; tb.hidden = false; show(); k.goal('A late snack with Dad'); k.score(null); }
    tb.hidden = true;
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (run) {
          dogT += dt;
          if (dozeT > 0) {
            dozeT -= dt;
            if (dozeT <= 0) { sleepy = 0.3; k.say('Dad: "Still with me, Minu?" Minu blinks awake.', 2); }
          } else {
            sleepy = clamp(sleepy + dt * (0.05 + step * 0.006), 0, 1);
            if (input.pressA()) { if (sleepy > 0.4) { sleepy = Math.max(0, sleepy - 0.45); k.play('blip'); } else next(); sleepy = Math.max(0, sleepy - 0.1); }
            if (sleepy >= 1) { dozeT = 1.6; k.big('Zzz…', 1.4); }
          }
          k.score(sleepy > 0.5 ? '😪 Tap A to blink!' : '🙂 Awake');
        }
        const lid = `${Math.round((dozeT > 0 ? 1 : sleepy) * 50)}vh`;
        lids.forEach((d) => { d.style.height = lid; });
        // Dad walks in from the door to the table; Mung Mung runs to him first
        const dadIn = step >= 1;
        const dadTarget = dadIn ? new THREE.Vector3(step >= 4 ? 0 : 3.2, 0, step >= 4 ? -1.2 : -3) : new THREE.Vector3(4.5, 0, -6);
        const was = dad.position.clone();
        dad.position.lerp(dadTarget, Math.min(1, dt * 1.2));
        dad.lookAt(step >= 4 ? new THREE.Vector3(0, 0, 2) : new THREE.Vector3(3, 0, 2));
        animateKid(dad, dt, was.distanceTo(dad.position) > dt * 0.3, step === 3 ? 'cheer' : null, t);
        const dogTarget = step >= 1 ? dad.position.clone().add(new THREE.Vector3(0.8, 0, 0.6)) : new THREE.Vector3(-3, 0, 1.5);
        const dw = dog.position.clone();
        dog.position.lerp(dogTarget, Math.min(1, dt * 2));
        const dmove = dw.distanceTo(dog.position) > dt * 0.4;
        if (dmove) dog.lookAt(dogTarget);
        animateDog(dog, dmove ? 'run' : step >= 8 ? 'sit' : 'stand', dt, t);
        minu.position.set(-0.6, 0, 1.15); minu.rotation.y = Math.PI;
        jinu.position.set(0.7, 0, 1.1); jinu.rotation.y = Math.PI;
        minu.userData.head.rotation.x = sleepy * 0.5;
        animateKid(minu, dt, false, step === 3 ? 'cheer' : null, t);
        animateKid(jinu, dt, false, step === 3 ? 'cheer' : null, t);
        lampLight.intensity = 14 + Math.sin(t * 3) * 0.4;
        const portrait = camera.aspect < 1;
        camera.position.set(-0.4, portrait ? 3.8 : 2.6, portrait ? 7.5 : 4.8);
        camera.lookAt(0.6, 1.1, -1.2);
        void ball;
      },
    };
  },
});
