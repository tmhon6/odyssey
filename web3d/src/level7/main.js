// Level 7: Aeolus, 11:30 am, show and tell. A delivery game: Jinu hands his drawings to every
// classmate sitting in the circle, while a big swinging fan blows the papers off course. Each part
// opens with a newspaper headline, as the chapter does.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, cyl, THREE, animateKid, mat, turnTo, clamp } from '../kit/kit.js';

const KIDS = 8, R = 4.6;
const HEADLINES = [
  ['EXTRA! EXTRA!', 'SHOW AND TELL BEGINS: BOY BRINGS DRAWINGS'],
  ['ART A HIT', 'THREE CLASSMATES SAY: "WOW"'],
  ['WINDY DAY INDOORS', 'GIANT FAN TURNS UP TO HIGH'],
  ['DELIVERED!', 'EVERY KID IN CLASS GETS A DRAWING'],
];

level({
  n: 7,
  intro: 'Show and tell! Jinu made a drawing for every kid in the circle. Throw one to each classmate, but watch out: the big fan blows the papers around.',
  how: ['Drag on the left (or WASD / arrows) to walk around the circle.', 'Tap <b>A</b> (or Space) to throw a drawing. It flies toward the nearest kid in front of you.', 'The fan swings left and right: aim with the wind, or get close.'],
  a: 'THROW',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#f3e6cf', sun: 2.4, dir: [-3, 12, 6], hemi: 1.2, ground: '#a08a6a' });
    scene.add(box(18, 0.2, 18, '#d8b98a', [0, -0.1, 0]));
    scene.add(new THREE.Mesh(new THREE.CircleGeometry(R + 1.2, 48), mat('#e85d5d', { rough: 1 })).rotateX(-Math.PI / 2).translateZ(0.01));
    scene.add(box(18, 4, 0.2, '#f4ecd8', [0, 2, -8]), box(0.2, 4, 18, '#f4ecd8', [-8, 2, 0]));
    // the fan
    const fan = new THREE.Group();
    fan.add(cyl(0.08, 0.3, 1.6, '#8a8f9a', [0, 0.8, 0], { metal: 0.5 }));
    const head = new THREE.Group(); head.position.y = 1.8; fan.add(head);
    head.add(cyl(0.8, 0.8, 0.25, mat('#cfd6e0', { metal: 0.6, rough: 0.3, opacity: 0.6 }), [0, 0, 0]));
    head.children[0].rotation.x = Math.PI / 2;
    const blades = new THREE.Group(); head.add(blades);
    for (let i = 0; i < 3; i++) { const b = box(0.25, 1.3, 0.03, '#5ab0ff', [0, 0, 0.05]); b.rotation.z = i * 2.09; blades.add(b); }
    fan.position.set(-6.4, 0, 0); fan.scale.setScalar(1.4);
    scene.add(fan);
    const kids = Array.from({ length: KIDS }, (_, i) => {
      const a = (i / KIDS) * Math.PI * 2 + 0.2;
      const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0', '#5fb3c9', '#d97ab3', '#a3c96b', '#c9a35f'][i], { scale: 0.85, style: i % 2 ? 'jinu' : 'minu' });
      kid.position.set(Math.cos(a) * R, 0, Math.sin(a) * R);
      kid.rotation.y = Math.atan2(-kid.position.x, -kid.position.z);
      scene.add(kid);
      const paper = box(0.5, 0.02, 0.4, '#ffffff', [0, 0.95, 0.35]); paper.visible = false; kid.add(paper);
      return { kid, paper, got: false };
    });
    const jinu = cast.jinu();
    scene.add(jinu);
    const flying = [];
    const paperGeo = new THREE.PlaneGeometry(0.5, 0.4);
    // streamers show which way the wind is blowing
    const streamers = Array.from({ length: 14 }, () => { const s = box(0.4, 0.02, 0.06, '#ffffff', [0, 0, 0], { shadow: false }); scene.add(s); return { s, p: Math.random() }; });

    const paperCard = document.createElement('div');
    paperCard.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-3deg);background:#f7f3e8;color:#111;border:3px double #111;padding:14px 22px;max-width:min(86vw,480px);text-align:center;font-family:Georgia,serif;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;transition:opacity .3s';
    document.body.insertBefore(paperCard, document.getElementById('khud'));   // under the title and pause cards
    let headT = 0, given, wind, fanA;
    function headline(i) {
      const [a, b] = HEADLINES[i];
      paperCard.innerHTML = `<div style="font-size:11px;letter-spacing:.2em">THE KINDERGARTEN TIMES</div><div style="font:900 34px Georgia,serif;line-height:1.05;margin:6px 0">${a}</div><div style="font-size:15px">${b}</div>`;
      paperCard.style.opacity = '1'; headT = 2.6; k.play('type');
    }
    function reset() {
      given = 0; fanA = 0;
      jinu.position.set(0, 0, 0); jinu.rotation.y = 0;
      kids.forEach((c) => { c.got = false; c.paper.visible = false; });
      for (const f of flying) scene.remove(f.m);
      flying.length = 0;
      k.goal(`Give everyone a drawing`); k.score(`0 / ${KIDS}`);
      headline(0);
    }
    paperCard.style.opacity = '0';
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        paperCard.style.visibility = run ? '' : 'hidden';
        if (headT > 0 && (headT -= dt) <= 0) paperCard.style.opacity = '0';
        // the fan swings, and blows harder as the level goes on
        fanA = Math.sin(t * 0.5) * 0.7;
        head.rotation.y = Math.PI / 2 + fanA;
        blades.rotation.z += dt * 25;
        const power = 2.2 + Math.min(given, 6) * 0.35;
        wind = new THREE.Vector3(Math.cos(fanA), 0, -Math.sin(fanA)).multiplyScalar(power);
        let moving = false;
        if (run) {
          const v = new THREE.Vector3(input.x, 0, input.y);
          if (v.length() > 0.1) {
            moving = true;
            jinu.position.addScaledVector(v, dt * 3.2);
            const r = Math.hypot(jinu.position.x, jinu.position.z);
            if (r > R - 0.9) jinu.position.multiplyScalar((R - 0.9) / r);
            turnTo(jinu, Math.atan2(v.x, v.z), dt);
          }
          if (input.pressA()) {
            const fwd = new THREE.Vector3(Math.sin(jinu.rotation.y), 0, Math.cos(jinu.rotation.y));
            let target = null, best = 1e9;
            for (const c of kids) {
              if (c.got) continue;
              const to = c.kid.position.clone().sub(jinu.position);
              const d = to.length();
              if (to.normalize().dot(fwd) > 0.35 && d < best) { best = d; target = c; }
            }
            const dir = target ? target.kid.position.clone().sub(jinu.position).setY(0).normalize() : fwd;
            const m = new THREE.Mesh(paperGeo, mat('#ffffff', { rough: 0.9 }));
            m.material.side = THREE.DoubleSide;
            m.position.copy(jinu.position).setY(1.0);
            scene.add(m);
            flying.push({ m, v: dir.multiplyScalar(7), life: 1.6 });
            k.play('whoosh');
          }
        }
        for (let i = flying.length - 1; i >= 0; i--) {
          const f = flying[i];
          f.life -= dt;
          f.m.position.addScaledVector(f.v, dt).addScaledVector(wind, dt);
          f.m.position.y = 1.0 + Math.sin(f.life * 6) * 0.15;
          f.m.rotation.set(t * 5 + i, t * 3, t * 4);
          let done = f.life <= 0;
          for (const c of kids) {
            if (!c.got && c.kid.position.distanceTo(f.m.position.clone().setY(0)) < 0.9) {
              c.got = true; c.paper.visible = true; given++; done = true;
              k.play('deliver'); k.score(`${given} / ${KIDS}`);
              if (given === 3) headline(1);
              else if (given === 6) headline(2);
              else if (given === KIDS) { headline(3); k.remember({ level7: true }); k.win('Every kid in the circle has one of Jinu\'s drawings. The teacher pins one up on the wall!', 'Show and tell star!'); }
              break;
            }
          }
          if (done) { scene.remove(f.m); flying.splice(i, 1); }
        }
        animateKid(jinu, dt, moving, null, t);
        kids.forEach((c, i) => animateKid(c.kid, dt, false, c.got && Math.sin(t * 2 + i) > 0.6 ? 'cheer' : null, t));
        streamers.forEach((s, i) => {
          s.p = (s.p + dt * 0.3 * power / 2.2) % 1;
          const side = (i / streamers.length - 0.5) * 6;
          const base = new THREE.Vector3(-6, 1.6 + (i % 3) * 0.6, 0).addScaledVector(new THREE.Vector3(Math.sin(fanA), 0, Math.cos(fanA)), side);
          s.s.position.copy(base).addScaledVector(wind.clone().normalize(), s.p * 12);
          s.s.rotation.y = Math.atan2(-wind.z, wind.x) * -1;
        });
        const p = jinu.position;
        camera.position.set(p.x * 0.5, 7, p.z * 0.5 + 6.5);
        camera.lookAt(p.x * 0.5, 0, p.z * 0.5 + 0.2);
        void clamp;
      },
    };
  },
});
