// Level 14: Oxen of the Sun, 7:30 pm. Visiting the neighbour's new baby, told as a little tour of game
// history, as the chapter runs through the history of English prose: first a text game on a black
// screen, then a blocky space-shooter (Jinu's grumpies come down in rows and Minu cheers them up with
// hearts), then smooth modern 3D, where Minu rocks the baby gently.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, THREE, animateKid, mat, clamp } from '../kit/kit.js';

const TEXT = [
  { say: 'THE HOSPITAL, 7:30 PM.<br>You are in a quiet hallway. Behind a door, the neighbour\'s new baby is asleep. Jinu is grumpy: nobody is looking at HIM.', opts: [['KNOCK SOFTLY', true, 'Tap tap. "Come in," whispers the neighbour.'], ['SHOUT "HELLO BABY!"', false, 'SHHH! A nurse frowns. The baby stirs. Try something quieter.']] },
  { say: 'A small room. A tiny baby in a blanket, fast asleep. The neighbour smiles at you.', opts: [['LOOK AT BABY', true, 'The baby has tiny fingers. Jinu crosses his arms: "Hmph."'], ['JUMP ON BED', false, 'Not here! Hospital beds are for resting. Try again.']] },
  { say: 'Jinu stamps his foot. Grumpy clouds start to rain down…<br>The screen begins to change…', opts: [['CHEER UP JINU ▶', true, '']] },
];

level({
  n: 14,
  intro: 'The neighbours have a brand new baby! Minu and Jinu go to meet her. But Jinu is jealous, and the game itself keeps changing, from an old text game to a space shooter to smooth 3D.',
  how: ['Text part: tap a choice.', 'Shooter part: move left and right, tap <b>A</b> (or Space) to send hearts at Jinu\'s grumpy clouds.', '3D part: hold <b>A</b> to rock the baby. Keep the bar in the green: not too fast, not too slow.'],
  a: 'A',
  setup(k) {
    const { scene, camera, input, stage } = k;
    k.light({ sky: '#10131f', sun: 1.8, dir: [3, 10, 6], hemi: 0.9 });
    const hud = document.getElementById('khud');
    // -- the text game --
    const term = document.createElement('div');
    term.style.cssText = 'position:fixed;inset:0;background:#000;color:#4bff7a;font:18px/1.5 "Courier New",monospace;padding:calc(70px + var(--safe-t)) 24px 24px;display:flex;flex-direction:column;gap:14px;align-items:center;pointer-events:auto;z-index:3';
    hud.prepend(term);
    // -- the shooter: a grid of grumpy clouds over Minu --
    const shooter = new THREE.Group(); shooter.position.set(200, 0, 0); scene.add(shooter);
    shooter.add(box(14, 0.1, 18, '#141834', [0, -0.05, 0]));
    const clouds = [];
    const shooterMinu = cast.minu(); shooter.add(shooterMinu);
    const hearts = [];
    // -- the nursery --
    const room = new THREE.Group(); room.position.set(-200, 0, 0); scene.add(room);
    room.add(box(10, 0.2, 10, '#e8d8c0', [0, -0.1, 0]), box(10, 4, 0.2, '#f6e6f0', [0, 2, -4]), box(0.2, 4, 10, '#e6f0f6', [-5, 2, 0]));
    room.add(box(2.2, 0.6, 1.2, '#ffffff', [-2.5, 0.5, -3]), box(2.4, 0.2, 1.4, '#9ad1d4', [-2.5, 0.9, -3]));
    const roomMinu = cast.minu(), roomJinu = cast.jinu(), mum = cast.hero('#d97ab3', { scale: 1.3, hair: '#3a2210' });
    roomMinu.position.set(0, 0, 0.5); roomJinu.position.set(-1.3, 0, 1); mum.position.set(1.6, 0, -0.6); mum.rotation.y = -0.6;
    room.add(roomMinu, roomJinu, mum);
    const baby = new THREE.Group();
    baby.add(ball(0.32, mat('#fff3f8', { rough: 0.9 }), [0, 0, 0]), ball(0.17, '#f0c8a8', [0, 0.18, 0.2]));
    baby.children[0].scale.set(1, 0.8, 1.4);
    baby.position.set(0, 0.95, 0.8); baby.scale.setScalar(0.7);
    room.add(baby);
    const meter = document.createElement('div');
    meter.className = 'kbar';
    meter.style.height = '18px';
    meter.innerHTML = '<span style="position:absolute;left:42%;width:16%;top:0;bottom:0;background:rgba(143,224,122,.5)"></span><b style="position:absolute;top:0;bottom:0;width:6px;background:#fff;border-radius:3px"></b>';
    hud.append(meter);

    let phase, step, rock, calm, aimX, fireT, cheered, sx;
    function showText() {
      const s = TEXT[step];
      term.innerHTML = `<div style="max-width:560px;width:100%">${s.say}</div>`;
      for (const [label, ok, after] of s.opts) {
        const b = document.createElement('button');
        b.textContent = `> ${label}`;
        b.style.cssText = 'background:none;border:2px solid #4bff7a;color:#4bff7a;font:inherit;padding:8px 14px;max-width:560px;width:100%;text-align:left';
        b.onclick = () => {
          k.play('type');
          if (!ok) { term.firstChild.innerHTML = `${s.say}<br><br>${after}`; return; }
          if (after) k.say(after, 2.4);
          step++;
          if (step < TEXT.length) showText(); else startShooter();
        };
        term.append(b);
      }
    }
    function startShooter() {
      phase = 'shoot'; term.hidden = true;
      stage.renderer.setPixelRatio(0.22);           // chunky pixels, like an old arcade
      document.getElementById('view').style.imageRendering = 'pixelated';
      for (const c of clouds) shooter.remove(c.m);
      clouds.length = 0;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) {
        const m = new THREE.Group();
        m.add(ball(0.5, '#6a6f90', [0, 0, 0]), ball(0.38, '#6a6f90', [0.45, -0.05, 0]), ball(0.38, '#6a6f90', [-0.45, -0.05, 0]));
        m.position.set(-5 + c * 2, 0.8, -7 + r * 1.6);
        shooter.add(m);
        clouds.push({ m, happy: false, c, r });
      }
      sx = 0; cheered = 0; fireT = 0;
      k.big('1978', 1.4); k.goal('Cheer up the grumpy clouds with hearts!'); k.score('Smiles 0 / 18');
    }
    function startRoom() {
      phase = 'rock'; for (const h of hearts) shooter.remove(h); hearts.length = 0;
      stage.renderer.setPixelRatio(stage.pixelRatio);
      document.getElementById('view').style.imageRendering = '';
      meter.hidden = false; rock = 0; calm = 0;
      k.big('Today', 1.4); k.goal('Hold A to rock the baby gently'); k.score('Calm 0%');
      input.setA('ROCK');
    }
    function reset() {
      phase = 'text'; step = 0; term.hidden = false; meter.hidden = true;
      document.getElementById('view').style.imageRendering = '';
      stage.renderer.setPixelRatio(stage.pixelRatio);
      input.setA('A');
      k.goal('A text adventure'); k.score(null);
      showText();
    }
    meter.hidden = true; term.hidden = true;
    return {
      reset, startRoom,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (mode === 'title') term.hidden = true;
        if (phase === 'shoot') {
          if (run) {
            sx = clamp(sx + input.x * dt * 8, -6, 6);
            fireT -= dt;
            if ((input.pressA() || input.aHeld) && fireT <= 0) {
              fireT = 0.3;
              const h = ball(0.22, mat('#ff6a8a', { emissive: '#ff6a8a', glow: 1.5 }), [sx, 0.8, 6.5], { shadow: false });
              shooter.add(h); hearts.push(h); k.play('pop');
            }
            for (let i = hearts.length - 1; i >= 0; i--) {
              const h = hearts[i];
              h.position.z -= dt * 14;
              let gone = h.position.z < -9;
              for (const c of clouds) {
                if (!c.happy && c.m.position.distanceTo(h.position) < 0.85) {
                  c.happy = true; gone = true; cheered++;
                  c.m.children.forEach((p) => { p.material = mat('#ffe066', { emissive: '#ffd23f', glow: 0.6 }); });
                  k.play('star'); k.score(`Smiles ${cheered} / 18`);
                  break;
                }
              }
              if (gone) { shooter.remove(h); hearts.splice(i, 1); }
            }
            // the grumpy rows march side to side and creep down
            for (const c of clouds) {
              if (c.happy) { c.m.position.y += dt * 1.5; continue; }
              c.m.position.x = -5 + c.c * 2 + Math.sin(t * 1.2) * 1.4;
              c.m.position.z += dt * 0.55;
              if (c.m.position.z > 5.5) { c.m.position.z = -7; if (cheered > 0) { cheered--; k.say('A grumpy cloud got through! Jinu sulks.', 1.4); } }
            }
            if (cheered >= 18) startRoom();
          }
          shooterMinu.position.set(sx, 0, 7.2); shooterMinu.rotation.y = Math.PI;
          animateKid(shooterMinu, dt, Math.abs(input.x) > 0.1, null, t);
          camera.position.set(200, 15, 13); camera.lookAt(200, 0, 0);
        } else if (phase === 'rock') {
          if (run) {
            rock = clamp(rock + (input.aHeld ? dt * 0.55 : -dt * 0.45), 0, 1);
            const good = rock > 0.42 && rock < 0.58;
            if (good) calm += dt / 8; else calm = Math.max(0, calm - dt / 30);
            k.score(`Calm ${Math.min(100, Math.round(calm * 100))}%`);
            if (calm >= 1) { k.remember({ level14: true }); k.win('The baby yawns and smiles in her sleep. Jinu peeks over and whispers: "Hi, baby. I\'m your big friend." Even he is smiling now.', 'Shhh… she\'s asleep'); }
          }
          meter.lastChild.style.left = `calc(${rock * 100}% - 3px)`;
          baby.rotation.z = Math.sin(t * (1 + rock * 6)) * 0.25 * rock;
          baby.position.y = 1.0 + Math.sin(t * (1 + rock * 6)) * 0.05 * rock;
          animateKid(roomMinu, dt, false, null, t);
          animateKid(roomJinu, dt, false, calm > 0.6 ? 'cheer' : null, t);
          animateKid(mum, dt, false, null, t);
          roomJinu.rotation.y = calm > 0.6 ? 0.8 : -0.8;
          const portrait = camera.aspect < 1;
          camera.position.set(-200 + 0.6, portrait ? 3.4 : 2.4, portrait ? 6.5 : 4.4); camera.lookAt(-200, 1, 0.2);
        } else {
          camera.position.set(0, 3, 10); camera.lookAt(0, 0, 0);
        }
        void cyl;
      },
    };
  },
});
