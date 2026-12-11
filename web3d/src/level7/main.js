// Level 7: Aeolus, 11:30 am, show and tell. A delivery game: Jinu hands his drawings to every
// classmate sitting in the circle, while a big swinging fan blows the papers off course. Each part
// opens with a newspaper headline, as the chapter does.
// The fan blows in calm moments and gusts (wind.js). Jinu has to stay on the rug, has 12 drawings for
// 8 kids, and the bell rings after 75 seconds: a drawing thrown in a gust gets blown away, and if the
// stack runs out or the bell rings first, he tries again.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, cyl, textPlane, THREE, animateKid, mat, turnTo } from '../kit/kit.js';
import { nextWish, stars, WISH_BONUS, WISH_TIME, FETCHES, BOB_SPEED } from './extras.js';
import { KIDS, R, RUG, DRAWINGS, TIME, CATCH, windAt, untilCalm, untilGust, launch, step, seats, outOfDrawings } from './wind.js';

const HEADLINES = [
  ['EXTRA! EXTRA!', 'SHOW AND TELL BEGINS: BOY BRINGS DRAWINGS'],
  ['ART A HIT', 'THREE CLASSMATES SAY: "WOW"'],
  ['WINDY DAY INDOORS', 'GIANT FAN TURNS UP TO HIGH'],
  ['DELIVERED!', 'EVERY KID IN CLASS GETS A DRAWING'],
];

level({
  n: 7,
  intro: `Show and tell! Jinu made a drawing for every kid in the circle. Throw one to each classmate before the bell, but watch out: the big fan blows in gusts, and a drawing caught in a gust flies away. He has only ${DRAWINGS} drawings for ${KIDS} kids!`,
  how: ['Drag on the left (or WASD / arrows) to walk around the rug. Jinu has to stay on the rug.', 'Tap <b>A</b> (or Space) to throw a drawing. It flies toward the nearest kid in front of you.', 'Wait for the wind to go calm 🍃 (the streamers droop and the fan slows), then throw. In a gust 💨 the drawing blows away!', `You have ${DRAWINGS} drawings 📄 for ${KIDS} kids and ${TIME} seconds ⏱️. Run out of drawings, or hear the bell, and you try again.`, `✋ A kid with a hand up wants one next: a drawing to them adds ${WISH_BONUS} seconds.`, `🐱 Tap <b>Bob</b> (or B) and he runs to fetch a drawing that blew onto the floor. He can do it ${FETCHES} times.`],
  a: 'THROW', b: 'Bob<small>FETCH</small>',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#f3e6cf', sun: 2.4, dir: [-3, 12, 6], hemi: 1.2, ground: '#a08a6a' });
    scene.add(box(18, 0.2, 18, '#d8b98a', [0, -0.1, 0]));
    scene.add(new THREE.Mesh(new THREE.CircleGeometry(R + 1.2, 48), mat('#e85d5d', { rough: 1 })).rotateX(-Math.PI / 2).translateZ(0.01));
    // the show-and-tell rug Jinu stands on
    scene.add(new THREE.Mesh(new THREE.CircleGeometry(RUG + 0.35, 40), mat('#e9c46a', { rough: 1 })).rotateX(-Math.PI / 2).translateZ(0.02));
    scene.add(new THREE.Mesh(new THREE.RingGeometry(RUG + 0.25, RUG + 0.35, 40), mat('#7a4e2d', { rough: 1 })).rotateX(-Math.PI / 2).translateZ(0.025));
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
    const kids = seats().map((seat, i) => {
      const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0', '#5fb3c9', '#d97ab3', '#a3c96b', '#c9a35f'][i], { scale: 0.85, style: i % 2 ? 'jinu' : 'minu' });
      kid.position.set(seat.x, 0, seat.z);
      kid.rotation.y = Math.atan2(-kid.position.x, -kid.position.z);
      scene.add(kid);
      const paper = box(0.5, 0.02, 0.4, '#ffffff', [0, 0.95, 0.35]); paper.visible = false; kid.add(paper);
      return { kid, paper, got: false };
    });
    const jinu = cast.jinu();
    scene.add(jinu);
    // a raised hand over the kid who wants a drawing next
    const hand = textPlane('✋', { w: 0.7, h: 0.7, bg: 'transparent', font: 'bold 380px Trebuchet MS, sans-serif' });
    hand.material.depthTest = false; hand.renderOrder = 10; hand.visible = false;
    scene.add(hand);
    // Bob, who fetches blown-away drawings
    const bob = cast.bob(); bob.scale.setScalar(0.9); scene.add(bob);
    const bobPaper = box(0.4, 0.02, 0.32, '#ffffff', [0, 0.55, 0.18], { shadow: false }); bobPaper.visible = false; bob.add(bobPaper);
    const fetch = { left: FETCHES, state: 'idle', paper: null };
    const flying = [];
    const landed = [];     // drawings the wind took, lying on the floor
    const paperGeo = new THREE.PlaneGeometry(0.5, 0.4);
    const paperMat = mat('#ffffff', { rough: 0.9 }); paperMat.side = THREE.DoubleSide;
    // streamers show which way the wind is blowing
    const streamers = Array.from({ length: 14 }, () => { const s = box(0.4, 0.02, 0.06, '#ffffff', [0, 0, 0], { shadow: false }); scene.add(s); return { s, p: Math.random() }; });

    const paperCard = document.createElement('div');
    paperCard.style.cssText = 'position:fixed;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-3deg);background:#f7f3e8;color:#111;border:3px double #111;padding:14px 22px;max-width:min(86vw,480px);text-align:center;font-family:Georgia,serif;box-shadow:0 10px 30px rgba(0,0,0,.35);pointer-events:none;transition:opacity .3s';
    document.body.insertBefore(paperCard, document.getElementById('khud'));   // under the title and pause cards
    let headT = 0, given, left, clock, warned, wind, fanA, wish, wishT, wishes;
    function headline(i) {
      const [a, b] = HEADLINES[i];
      paperCard.innerHTML = `<div style="font-size:11px;letter-spacing:.2em">THE KINDERGARTEN TIMES</div><div style="font:900 34px Georgia,serif;line-height:1.05;margin:6px 0">${a}</div><div style="font-size:15px">${b}</div>`;
      paperCard.style.opacity = '1'; headT = 2.6; k.play('type');
    }
    function reset() {
      given = 0; fanA = 0; left = DRAWINGS; clock = TIME; warned = false;
      jinu.position.set(0, 0, 0); jinu.rotation.y = 0;
      wishes = 0; wish = -1; wishT = 4;
      Object.assign(fetch, { left: FETCHES, state: 'idle', paper: null, nudged: false }); bobPaper.visible = false;
      bob.position.set(0.9, 0, 0.6); input.setB(`Bob<small>FETCH ×${FETCHES}</small>`);
      kids.forEach((c) => { c.got = false; c.paper.visible = false; });
      for (const f of flying) scene.remove(f.m);
      flying.length = 0;
      for (const m of landed) scene.remove(m);
      landed.length = 0;
      k.goal(`Give everyone a drawing before the bell`);
      headline(0);
    }
    paperCard.style.opacity = '0';
    function hud(w, t) {
      const secs = Math.ceil(Math.max(0, clock));
      const time = secs <= 10 ? `<b style="color:#ff6b5b">⏱️ ${secs}</b>` : `⏱️ ${secs}`;
      // "throw now" only while the calm lasts long enough for a drawing to land
      const air = w.calm ? (untilGust(t, given) > 0.35 ? '🍃 Calm: throw now!' : '🍃 Gust coming…') : `💨 Gust! ${untilCalm(t, given) < 0.9 ? 'calming…' : ''}`;
      k.score(`🖼️ ${given} / ${KIDS} · 📄 ${left} left · ${time} · ${air}${wishes ? ` · ✋${wishes}` : ''}`);
    }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        paperCard.style.visibility = run ? '' : 'hidden';
        if (headT > 0 && (headT -= dt) <= 0) paperCard.style.opacity = '0';
        // the fan swings, and blows harder as the level goes on
        const w = windAt(t, given);
        fanA = w.ang;
        head.rotation.y = Math.PI / 2 + fanA;
        blades.rotation.z += dt * (6 + w.power * 6);
        const power = w.power;
        wind = new THREE.Vector3(w.x, 0, w.z);
        let moving = false;
        if (run) {
          clock -= dt;
          if (clock <= 10 && !warned) { warned = true; k.big('10 seconds left! ⏱️', 1.2); }
          if (clock <= 0) {
            clock = 0; k.play('bell');
            k.lose(`The bell rang! ${KIDS - given} ${KIDS - given === 1 ? 'kid is' : 'kids are'} still waiting for a drawing. Throw when the wind goes calm, and try again!`, 'Time\'s up!');
          }
          hud(w, t);
        }
        if (run && clock > 0) {
          const v = new THREE.Vector3(input.x, 0, input.y);
          if (v.length() > 0.1) {
            moving = true;
            jinu.position.addScaledVector(v, dt * 3.2);
            const r = Math.hypot(jinu.position.x, jinu.position.z);
            if (r > RUG) jinu.position.multiplyScalar(RUG / r);
            turnTo(jinu, Math.atan2(v.x, v.z), dt);
          }
          if (input.pressA() && left > 0) {
            const fwd = new THREE.Vector3(Math.sin(jinu.rotation.y), 0, Math.cos(jinu.rotation.y));
            let target = null, best = 1e9;
            for (const c of kids) {
              if (c.got) continue;
              const to = c.kid.position.clone().sub(jinu.position);
              const d = to.length();
              if (to.normalize().dot(fwd) > 0.7 && d < best) { best = d; target = c; }
            }
            const p = jinu.position;
            const to = target ? target.kid.position : p.clone().add(fwd);
            const m = new THREE.Mesh(paperGeo, paperMat);
            m.position.copy(p).setY(1.0);
            scene.add(m);
            flying.push({ m, f: launch(p.x, p.z, to.x, to.z) });
            left--;
            k.play('whoosh');
          }
          // a kid puts a hand up now and then
          if ((wishT -= dt) <= 0) { wish = nextWish(kids.map((c) => c.got), wish); wishT = WISH_TIME; }
          // Bob: B sends him to the nearest drawing on the floor; he brings it back to Jinu
          if (input.pressB()) {
            if (fetch.state !== 'idle') k.say('Bob is already on his way!', 1.2);
            else if (fetch.left <= 0) k.say('Bob is puffed out. No more fetching!', 1.4);
            else if (!landed.length) k.say('Bob: no drawings on the floor to fetch.', 1.4);
            else {
              fetch.paper = landed.reduce((a, m) => (m.position.distanceTo(bob.position) < a.position.distanceTo(bob.position) ? m : a));
              fetch.state = 'go'; fetch.left--; k.play('boing'); k.say('Go, Bob, go!', 1.2);
              input.setB(`Bob<small>FETCH ×${fetch.left}</small>`);
            }
          }
        }
        // Bob trots along beside Jinu, or runs to a drawing and back
        {
          const goal = fetch.state === 'go' ? fetch.paper.position : jinu.position.clone().add(new THREE.Vector3(0.8, 0, 0.5));
          const d = new THREE.Vector3(goal.x - bob.position.x, 0, goal.z - bob.position.z);
          const dist = d.length();
          const sp = fetch.state === 'idle' ? 3 : BOB_SPEED;
          if (dist > (fetch.state === 'idle' ? 0.3 : 0.15)) {
            bob.position.addScaledVector(d.normalize(), Math.min(dist, sp * dt));
            turnTo(bob, Math.atan2(d.x, d.z), dt);
            bob.position.y = Math.abs(Math.sin(t * 14)) * 0.08;
          } else bob.position.y = 0;
          if (fetch.state === 'go' && dist < 0.2) {
            scene.remove(fetch.paper); landed.splice(landed.indexOf(fetch.paper), 1);
            fetch.state = 'back'; bobPaper.visible = true; k.play('pick');
          } else if (fetch.state === 'back' && bob.position.distanceTo(jinu.position) < 1.1) {
            fetch.state = 'idle'; bobPaper.visible = false;
            if (k.mode() === 'play') { left++; k.play('star'); k.big('Bob brings it back! 📄<small>+1 drawing</small>', 1.2); }
          }
        }
        hand.visible = run && wish >= 0 && !kids[wish].got;
        if (hand.visible) { hand.position.copy(kids[wish].kid.position).setY(1.75 + Math.sin(t * 6) * 0.08); hand.quaternion.copy(camera.quaternion); }
        for (let i = flying.length - 1; i >= 0; i--) {
          const { f, m } = flying[i];
          f.life -= dt;
          step(f, t, dt, given);
          m.position.set(f.x, 1.0 + Math.sin(f.life * 6) * 0.15, f.z);
          m.rotation.set(t * 5 + i, t * 3, t * 4);
          let done = false;
          if (f.life <= 0) {
            // the wind took it: it floats down onto the floor and stays there
            done = true;
            const d = new THREE.Mesh(paperGeo, paperMat);
            d.position.set(THREE.MathUtils.clamp(f.x, -7.6, 8.5), 0.02, THREE.MathUtils.clamp(f.z, -7.6, 8.5));
            d.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
            scene.add(d); landed.push(d);
            k.play('flutter');
            if (mode === 'play') k.big(left > 0 ? `Blown away! 📄<small>${left} ${left === 1 ? 'drawing' : 'drawings'} left</small>` : 'Blown away! 📄<small>No drawings left</small>', 1.1);
          }
          for (const c of kids) {
            if (done) break;
            if (!c.got && Math.hypot(c.kid.position.x - f.x, c.kid.position.z - f.z) < CATCH) {
              c.got = true; c.paper.visible = true; given++; done = true;
              k.play('deliver');
              if (kids.indexOf(c) === wish && clock > 0) { wishes++; clock += WISH_BONUS; wish = -1; wishT = 3; k.play('star'); k.say(`✋ Just what they wished for! +${WISH_BONUS} seconds`, 1.6); }
              if (given === 3) headline(1);
              else if (given === 6) headline(2);
              else if (given === KIDS) {
                headline(3);
                const st = stars({ wishes, spare: left });
                k.remember({ level7: { wishes, spare: left, stars: st } });
                k.win(`Every kid in the circle has one of Jinu's drawings. The teacher pins one up on the wall!<br>✋ Wishes: ${wishes} · 📄 Spare drawings: ${left}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Show and tell star!');
              }
              break;
            }
          }
          if (done) { scene.remove(m); flying.splice(i, 1); }
        }
        const bobCanHelp = fetch.state !== 'idle' || (fetch.left > 0 && landed.length > 0);
        if (run && outOfDrawings(left, flying.length, given) && bobCanHelp && !fetch.nudged) { fetch.nudged = true; k.say('No drawings left! Tap <b>Bob</b> to fetch one from the floor.', 2.5); }
        if (run && outOfDrawings(left, flying.length, given) && !bobCanHelp) {
          k.lose(`Out of drawings! ${KIDS - given} ${KIDS - given === 1 ? 'kid is' : 'kids are'} still waiting. Wait for the wind to go calm before you throw, and try again!`, 'Oh no!');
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
      },
    };
  },
});
