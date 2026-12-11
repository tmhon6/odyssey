// Level 3: Proteus, 10:30 am. The one first-person level: recess tag in a hedge maze on the
// playground, seen through Minu's own eyes. Minu counts with his eyes shut, then he is "it" and
// chases his friends, like a maze-chase arcade game. Whoever he tags becomes "it" and chases him back
// for a while. Seal and his twin hide among the slides.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, rng, clamp } from '../kit/kit.js';
import { makeMaze, nextStep } from './maze.js';
import { buildPlayground } from './playground.js';
import { spreadTiles, stars, SHELLS, SHELL_STAR, POWER, POWER_SPEED, STAR_BACK } from './extras.js';
import { coarse } from '../stage.js';

const S = 2.2;           // metres per maze tile
const EYE = 1.25;

level({
  n: 3,
  intro: '<i>"Ineluctable modality of the visible."</i> Recess! Minu counts to ten with his eyes shut, then he is <b>it</b>. Tag all five friends in the playground maze. Whoever you tag becomes it and chases you back, so run!',
  how: ['Drag on the left (or WASD / arrows): up and down to walk, left and right to turn.', 'Hold <b>DRIFT</b> (Shift) while running and turning to slide round corners. Let go for a burst of speed!', 'Touch a friend to tag them. The map shows friends close by, and blinks everyone\'s spot every few seconds.', 'Find Seal and his twin hiding by the slides for a bonus.', `🐚 Pick up seashells along the paths (${SHELL_STAR} for a star).`, '⭐ Run into Yellowy for star power: faster, and everyone shows on the map!'],
  a: null, b: 'DRIFT', fov: 70,
  setup(k) {
    const { scene, camera, input } = k;
    const maze = makeMaze(9, 9, rng(Math.floor(Math.random() * 1000) + 1));   // a new maze each time the page loads
    const N = maze.length;
    const world = (i) => (i - (N - 1) / 2) * S;
    const tileOf = (v) => Math.round(v / S + (N - 1) / 2);
    const wall = (x, z) => x < 0 || z < 0 || x >= N || z >= N || maze[z][x] === 1;
    // the playground: sky, warm low sun, leafy hedges, gravel, grass, trees and the school beyond
    const walls = [];
    for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) if (maze[z][x]) walls.push([x, z]);
    const pg = buildPlayground({ scene, renderer: k.stage.renderer, maze, S, world, walls, wall });
    pg.setQuality(k.stage.quality);
    const r = rng(9);
    const open = [];
    for (let z = 1; z < N - 1; z++) for (let x = 1; x < N - 1; x++) if (!maze[z][x]) open.push([x, z]);
    // slides and swings stand in the open corners (decor, low enough to see over)
    const slides = [];
    for (const [x, z] of open.filter(([x, z]) => (x + z) % 6 === 0).slice(0, 6)) {
      const g = new THREE.Group();
      // the chute: a wide plastic slide with raised sides
      const chute = new THREE.Group();
      const col = ['#e85d5d', '#3f8fd9', '#f2b632'][slides.length % 3];
      chute.add(box(0.62, 0.05, 1.7, col, [0, 0, 0], { rough: 0.3 }));
      for (const sd of [-1, 1]) chute.add(box(0.05, 0.16, 1.7, col, [sd * 0.31, 0.07, 0], { rough: 0.3 }));
      chute.position.set(0, 0.7, 0); chute.rotation.x = 0.5;
      g.add(chute);
      g.add(cyl(0.04, 0.04, 1.3, '#d0d6e0', [0.25, 0.65, -0.7], { metal: 0.85, rough: 0.25 }), cyl(0.04, 0.04, 1.3, '#d0d6e0', [-0.25, 0.65, -0.7], { metal: 0.85, rough: 0.25 }));
      for (let i = 0; i < 4; i++) g.add(box(0.5, 0.04, 0.12, '#9aa3ad', [0, 0.25 + i * 0.3, -0.7], { metal: 0.6, rough: 0.35 }));
      g.position.set(world(x) + 0.35, 0, world(z) + 0.35);
      g.rotation.y = r() * 6;
      scene.add(g);
      slides.push([x, z]);
    }
    // Seal and his twin, white sea lions
    function seal() {
      const g = new THREE.Group();
      const w = mat('#f4f4f0', { rough: 0.28 });
      g.add(ball(0.32, w, [0, 0.3, 0]), ball(0.22, w, [0, 0.62, 0.15]));
      g.children[0].scale.set(1, 0.9, 1.4);
      g.add(ball(0.04, '#111', [0.08, 0.68, 0.34]), ball(0.04, '#111', [-0.08, 0.68, 0.34]), ball(0.05, '#333', [0, 0.6, 0.37]));
      for (const s of [-1, 1]) { const f = ball(0.12, w, [s * 0.28, 0.1, 0.1]); f.scale.set(1.2, 0.25, 0.7); f.rotation.y = s * 0.5; g.add(f); }
      const tail = ball(0.14, w, [0, 0.08, -0.45]); tail.scale.set(1.4, 0.25, 0.6); g.add(tail);
      return g;
    }
    const seals = [0, 1].map((j) => { const s = seal(); const [x, z] = slides[j * 3 % slides.length]; s.position.set(world(x) - 0.6, 0, world(z) - 0.5); scene.add(s); return s; });

    // seashells along the paths (one InstancedMesh), and Yellowy floating somewhere in the maze
    const shellGeo = new THREE.SphereGeometry(0.16, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2);
    shellGeo.scale(1, 0.55, 1.15);
    const shellMesh = new THREE.InstancedMesh(shellGeo, mat('#ffffff', { rough: 0.35 }), SHELLS);
    shellMesh.castShadow = true;
    const SHELL_COLS = ['#f6d7c3', '#f3b6a8', '#fff3e0', '#e9c7f0', '#ffe2a8', '#d8eef6', '#f7c6d4', '#f0e0c8'];
    for (let j = 0; j < SHELLS; j++) shellMesh.setColorAt(j, new THREE.Color(SHELL_COLS[j]));
    scene.add(shellMesh);
    let shellTiles = [], shellsGot = [];
    const m4 = new THREE.Matrix4(), hide = new THREE.Matrix4().makeScale(0, 0, 0);
    function drawShells(t) {
      shellTiles.forEach(([x, z], j) => {
        if (shellsGot[j]) { shellMesh.setMatrixAt(j, hide); return; }
        m4.makeRotationY(t * 0.8 + j).setPosition(world(x) + 0.5, 0.06 + Math.abs(Math.sin(t * 2 + j)) * 0.05, world(z) - 0.4);
        shellMesh.setMatrixAt(j, m4);
      });
      shellMesh.instanceMatrix.needsUpdate = true;
    }
    const yellowy = cast.yellowy();
    yellowy.scale.setScalar(1.6);
    scene.add(yellowy);
    const ystar = { tile: null, back: 0, power: 0 };
    function placeYellowy() {
      const spots = open.filter(([x, z]) => Math.hypot(world(x) - me.x, world(z) - me.z) > 8);
      ystar.tile = spots[Math.floor(Math.random() * spots.length)] || open[0];
      yellowy.visible = true;
    }

    // the friends
    const NAMES = ['Aya', 'Theo', 'Nina', 'Omar', 'Lily'];
    const rich = !coarse && k.stage.qName !== 'low';
    const friends = NAMES.map((name, j) => {
      // the detailed kids on computers; the light ones on phones and at Low (they're the whole cast here)
      const look = { hair: ['#1d1410', '#7a4a2a', '#3a2a1a', '#1d1410', '#6b3e26'][j], pants: ['#3a3f55', '#5a4a3a', '#2f4a66', '#4a3a55', '#3a5560'][j], shoes: ['#e0e0e0', '#c94f4f', '#3a3a3a', '#f2cc8f', '#ffffff'][j], skin: ['#eabf9b', '#c98e6a', '#f0c8a8', '#8a5a3e', '#e8b896'][j] };
      const shirt = ['#e07a5f', '#9a8fd0', '#f2cc8f', '#5fb3c9', '#d97ab3'][j];
      const kid = rich ? cast.hero(shirt, look) : cast.kid(shirt, look);
      scene.add(kid);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.035, 8, 40), mat('#ffd23f', { emissive: '#ffd23f', glow: 1.2 }));
      ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
      kid.add(ring);
      return { name, kid, ring, tx: 0, tz: 0, x: 0, z: 0, tagged: false };
    });

    // no tag-backs: the kid Minu just tagged stands still and counts to 3 before chasing,
    // with a red ring and a number over their head so the player can see it
    const FREEZE = 3;
    const itRing = cyl(0.7, 0.7, 0.03, mat('#ff4a4a', { emissive: '#ff4a4a', glow: 1.4 }), [0, 0.04, 0], { shadow: false });
    itRing.visible = false; scene.add(itRing);
    const itNum = textPlane('3', { w: 0.6, h: 0.6, bg: 'transparent', fg: '#ff4a4a', font: 'bold 400px Trebuchet MS, sans-serif' });
    itNum.material.depthTest = false; itNum.renderOrder = 10; itNum.visible = false; scene.add(itNum);
    let itNumShown = 0;

    // the tag: a ring of light rushes out from the friend and a puff of sparkles flies up
    const pop = { t: 0, x: 0, z: 0 };
    const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.05, 8, 48), mat('#fff2a8', { emissive: '#ffd23f', glow: 2.2, opacity: 0.9 }));
    shock.rotation.x = -Math.PI / 2; shock.visible = false; scene.add(shock);
    const sparkGeo = new THREE.OctahedronGeometry(0.07);
    const sparks = Array.from({ length: 16 }, (_, i) => {
      const m = new THREE.Mesh(sparkGeo, mat(i % 2 ? '#ffe680' : '#ffffff', { emissive: i % 2 ? '#ffd23f' : '#fff6d0', glow: 2.5 }));
      m.visible = false; m.userData.v = new THREE.Vector3(); scene.add(m); return m;
    });
    function tagBurst(f, color) {
      pop.t = 1; pop.x = f.x; pop.z = f.z;
      shock.material = mat('#fff2a8', { emissive: color, glow: 2.2, opacity: 0.9 });
      sparks.forEach((s, i) => {
        const a = (i / sparks.length) * Math.PI * 2;
        s.position.set(f.x, 1.0, f.z);
        s.userData.v.set(Math.cos(a) * (1.2 + Math.random()), 2 + Math.random() * 2, Math.sin(a) * (1.2 + Math.random()));
      });
    }
    function updateBurst(dt, t) {
      pop.t = Math.max(0, pop.t - dt * 1.3);
      const on = pop.t > 0;
      shock.visible = on;
      if (on) { const r2 = 0.3 + (1 - pop.t) * 2.6; shock.position.set(pop.x, 0.08, pop.z); shock.scale.set(r2, r2, 1 + (1 - pop.t) * 2); }
      for (const s of sparks) {
        s.visible = on;
        if (!on) continue;
        s.userData.v.y -= dt * 6;
        s.position.addScaledVector(s.userData.v, dt);
        s.rotation.y += dt * 8;
        s.scale.setScalar(Math.max(0.01, pop.t * 1.4));
      }
    }

    // a mini map, like an arcade maze
    const map = document.createElement('canvas');
    map.width = map.height = N * 8;
    map.style.cssText = `position:absolute;left:calc(10px + var(--safe-l));top:calc(54px + var(--safe-t));width:${N * 7}px;height:${N * 7}px;border-radius:8px;border:2px solid #fff;opacity:.9`;
    document.getElementById('khud').append(map);
    const mg = map.getContext('2d');
    const veil = document.createElement('div');
    veil.style.cssText = 'position:fixed;inset:0;background:#000;opacity:0;pointer-events:none;transition:opacity .6s;display:grid;place-items:center;color:#fff;font:italic 26px Georgia,serif;text-align:center;padding:20px';
    document.body.insertBefore(veil, document.getElementById('khud'));   // under the title and pause cards

    let me, yaw, phase, phaseT, chaser, tags, sealsFound, counted, vx, vz, driftT, burst;
    const startTile = open.find(([x, z]) => x === 1 && z === 1) || open[0];
    function place(f, [x, z]) { f.x = world(x); f.z = world(z); f.tx = x; f.tz = z; f.kid.position.set(f.x, 0, f.z); }
    function count(secs, text) {
      phase = 'count'; phaseT = secs; counted = -1;
      veil.style.opacity = '1';
      veil.innerHTML = text;
    }
    function reset() {
      me = { x: world(startTile[0]), z: world(startTile[1]) };
      yaw = wall(startTile[0] + 1, startTile[1]) ? 0 : Math.PI / 2;
      tags = 0; sealsFound = new Set(); chaser = null; vx = 0; vz = 0; driftT = 0; burst = 0;
      shellTiles = spreadTiles(open, startTile, SHELLS); shellsGot = shellTiles.map(() => false);
      ystar.power = 0; ystar.back = 0; placeYellowy();
      const far = open.filter(([x, z]) => x + z > N);
      friends.forEach((f, j) => { f.tagged = false; f.ring.visible = true; place(f, far[(j * 17 + 5) % far.length]); });
      seals.forEach((s) => { s.visible = true; });
      count(4.5, '<div><i>Ineluctable modality of the visible.</i><br><br><small style="font:bold 18px Trebuchet MS">Eyes shut. Counting…</small></div>');
      k.goal('Counting to ten…');
      showScore();
    }

    function showScore() { k.score(`Tagged ${tags} / ${friends.length} · 🐚 ${shellsGot.filter(Boolean).length}${ystar.power > 0 ? ' · ⭐' : ''}`); }

    function moveFriend(f, speed, dt, mode) {
      const cx = world(f.tx), cz = world(f.tz);
      const dx = cx - f.x, dz = cz - f.z, d = Math.hypot(dx, dz);
      if (d < 0.05) {
        // pick the next tile
        const opts = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [f.tx + a, f.tz + b]).filter(([x, z]) => !wall(x, z));
        const mt = [tileOf(me.x), tileOf(me.z)];
        let pick;
        if (mode === 'chase') pick = nextStep(maze, [f.tx, f.tz], mt) || opts[0];
        else if (mode === 'flee') pick = opts.sort((a, b) => (Math.hypot(b[0] - mt[0], b[1] - mt[1]) - Math.hypot(a[0] - mt[0], a[1] - mt[1])) + (Math.random() - 0.5) * 1.5)[0];
        else pick = opts.filter(([x, z]) => x !== f.px || z !== f.pz)[Math.floor(Math.random() * opts.length)] || opts[0];
        f.px = f.tx; f.pz = f.tz;
        [f.tx, f.tz] = pick;
        return;
      }
      const step = Math.min(d, speed * dt);
      f.x += dx / d * step; f.z += dz / d * step;
      f.kid.position.set(f.x, 0, f.z);
      f.kid.rotation.y = Math.atan2(dx, dz);
    }

    function drawMap() {
      mg.fillStyle = '#1f2340'; mg.fillRect(0, 0, map.width, map.height);
      mg.fillStyle = '#4f7f3a';
      for (const [x, z] of walls) mg.fillRect(x * 8, z * 8, 8, 8);
      const ping = (performance.now() / 1000) % 6 < 0.8 || ystar.power > 0;
      for (const f of friends) { if (!ping && f !== chaser && Math.hypot(f.x - me.x, f.z - me.z) > 7) continue; mg.fillStyle = f === chaser ? '#ff5a5a' : f.tagged ? '#8a8fa8' : '#ffd23f'; mg.beginPath(); mg.arc((f.x / S + (N - 1) / 2) * 8 + 4, (f.z / S + (N - 1) / 2) * 8 + 4, 3.2, 0, 7); mg.fill(); }
      const mx = (me.x / S + (N - 1) / 2) * 8 + 4, mz = (me.z / S + (N - 1) / 2) * 8 + 4;
      mg.fillStyle = '#5ab0ff'; mg.beginPath();
      mg.moveTo(mx + Math.sin(yaw) * 6, mz + Math.cos(yaw) * 6);
      mg.lineTo(mx + Math.sin(yaw + 2.5) * 4, mz + Math.cos(yaw + 2.5) * 4);
      mg.lineTo(mx + Math.sin(yaw - 2.5) * 4, mz + Math.cos(yaw - 2.5) * 4); mg.fill();
    }

    return {
      reset,
      // for screenshots (?shots): end the counting now, or stand somewhere and look a given way
      endCount: () => { if (phase === 'count') phaseT = 0.01; },
      stand: (tx, tz, y) => { me.x = world(tx); me.z = world(tz); yaw = y; },
      back: (d) => { me.x -= Math.sin(yaw) * d; me.z -= Math.cos(yaw) * d; },
      near: () => { const f = friends.find((x) => !x.tagged); me.x = f.x - Math.sin(yaw) * 0.5; me.z = f.z - Math.cos(yaw) * 0.5; },
      update(dt, t, mode) {
        const run = mode === 'play';
        veil.style.visibility = run || mode === 'paused' ? '' : 'hidden';
        if (run && phase === 'count') {
          phaseT -= dt;
          const n = Math.floor((4.5 - phaseT) / 0.4);
          if (n !== counted && n >= 1 && n <= 10 && phaseT < 4.3) { counted = n; k.play('count'); veil.innerHTML = `<div style="font:bold 64px Trebuchet MS">${n}</div>`; }
          if (phaseT <= 0) {
            veil.style.opacity = '0';
            phase = chaser ? 'run' : 'hunt'; phaseT = 9;
            k.big(chaser ? `${chaser.name} is it!<small>Run!</small>` : 'Ready or not!');
            k.goal(chaser ? `Run from ${chaser.name}!` : 'Tag your friends');
            k.play('whoosh');
          }
        }
        if (run && phase !== 'count') {
          // walk and turn
          // drifting: hold DRIFT while running and turning to turn sharper and slide round a corner;
          // let go after a good slide for a short burst of speed
          const fwd = -input.y;
          const drifting = input.bHeld && fwd > 0.3;
          yaw -= input.x * dt * (drifting ? 3.6 : 2.4);
          if (drifting) driftT += dt;
          else { if (driftT > 0.45) { burst = Math.min(1.2, 0.5 + driftT * 0.5); k.play('whoosh'); k.say('Whoosh! Speed burst', 0.9); } driftT = 0; }
          burst = Math.max(0, burst - dt);
          const speed = fwd * 3.4 * (burst > 0 ? 1.5 : 1) * (drifting ? 1.08 : 1) * (ystar.power > 0 ? POWER_SPEED : 1);
          const wx = Math.sin(yaw) * speed, wz = Math.cos(yaw) * speed;
          const grip = drifting ? 2.2 : 14;                     // low grip = the body keeps sliding the old way
          vx += (wx - vx) * Math.min(1, dt * grip); vz += (wz - vz) * Math.min(1, dt * grip);
          const nx = me.x + vx * dt, nz = me.z + vz * dt;
          const R = 0.35, free = (x, z) => !wall(tileOf(x + R), tileOf(z + R)) && !wall(tileOf(x - R), tileOf(z - R)) && !wall(tileOf(x + R), tileOf(z - R)) && !wall(tileOf(x - R), tileOf(z + R));
          if (free(nx, me.z)) me.x = nx; else vx = 0;
          if (free(me.x, nz)) me.z = nz; else vz = 0;
          for (const f of friends) {
            const isChaser = f === chaser;
            const mode2 = isChaser ? 'chase' : f.tagged ? 'wander' : Math.hypot(f.x - me.x, f.z - me.z) < 9 ? 'flee' : 'wander';
            const frozen = isChaser && phase === 'run' && phaseT > 10 - FREEZE;
            if (!frozen) moveFriend(f, isChaser ? 3.15 : mode2 === 'flee' ? 3.0 : 1.6, dt, mode2);
            const near = Math.hypot(f.x - me.x, f.z - me.z) < 0.85;
            if (phase === 'hunt' && near && !f.tagged) {
              f.tagged = true; f.ring.visible = false; tags++; tagBurst(f, '#ffd23f');
              k.play('tag'); showScore();
              if (tags >= friends.length) {
                const shells = shellsGot.filter(Boolean).length, st = stars({ shells, seals: sealsFound.size });
                k.remember({ level3: { seals: sealsFound.size, shells, stars: st } });
                k.win(`Minu tagged everyone${sealsFound.size ? ` and found ${sealsFound.size === 2 ? 'Seal and his twin' : 'Seal'}` : ''}. The bell rings: recess is over!<br>🐚 Seashells: ${shells} of ${SHELLS}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Tag, you got them all!');
              }
              else { chaser = f; phase = 'run'; phaseT = 10; k.big(`${f.name} is it!<small>No tag-backs! Run!</small>`); k.goal(`Run from ${f.name}! 10`); }
            }
            if (phase === 'run' && isChaser && near && phaseT < 10 - FREEZE) {
              k.say(`${f.name} got you! Count again, then it's your turn.`, 2.4); k.play('hit'); tagBurst(f, '#ff5a5a');
              chaser = null;
              count(2.5, '<div style="font:bold 28px Trebuchet MS">You\'re it again!</div>');
              break;
            }
          }
          if (phase === 'run') {
            phaseT -= dt;
            k.goal(phaseT > 10 - FREEZE ? `${chaser.name} counts to ${FREEZE}… no tag-backs, run!` : `Run from ${chaser.name}! ${Math.ceil(phaseT)}`);
            if (phaseT <= 0) { k.big('Safe!'); k.play('star'); chaser = null; phase = 'hunt'; k.goal('Tag your friends'); }
          }
          // seashells and Yellowy's star power
          shellTiles.forEach(([x, z], j) => {
            if (!shellsGot[j] && Math.hypot(world(x) + 0.5 - me.x, world(z) - 0.4 - me.z) < 0.9) {
              shellsGot[j] = true; k.play('pick'); showScore();
              const got = shellsGot.filter(Boolean).length;
              k.say(got === SHELLS ? '🐚 Every seashell! What a collection.' : `🐚 A seashell! ${got} of ${SHELLS}`, 1.4);
            }
          });
          if (ystar.power > 0 && (ystar.power -= dt) <= 0) { k.say('Star power is over.', 1.2); ystar.back = STAR_BACK; showScore(); }
          if (ystar.back > 0 && (ystar.back -= dt) <= 0) placeYellowy();
          if (yellowy.visible && ystar.tile && Math.hypot(world(ystar.tile[0]) - me.x, world(ystar.tile[1]) - me.z) < 0.9) {
            yellowy.visible = false; ystar.power = POWER; showScore(); k.play('star'); k.big('⭐ Star power!<small>Faster, and everyone shows on the map</small>', 1.4);
          }
          seals.forEach((s, j) => {
            if (s.visible && Math.hypot(s.position.x - me.x, s.position.z - me.z) < 1.3) { s.visible = false; sealsFound.add(j); k.play('boing'); k.say(`${j ? "Seal's twin" : 'Seal'}: <b>Ark ark!</b> Found ${sealsFound.size} of 2`, 2); }
          });
        }
        for (const f of friends) animateKid(f.kid, dt, run, null, t, { speed: f === chaser ? 4 : 2.6 });
        pg.follow(me.x, me.z);
        pg.setQuality(k.stage.quality);
        pg.animate(t);
        updateBurst(dt, t);
        friends.forEach((f) => { f.ring.material = f === chaser ? mat('#ff5a5a', { emissive: '#ff5a5a', glow: 1.4 }) : mat('#ffd23f', { emissive: '#ffd23f', glow: 1 }); });
        seals.forEach((s, j) => { s.rotation.y = Math.sin(t + j) * 0.6; });
        drawShells(t);
        if (ystar.tile) { yellowy.position.set(world(ystar.tile[0]), 0.35 + Math.sin(t * 2.5) * 0.15, world(ystar.tile[1])); yellowy.rotation.y = t * 1.5; }
        const bob = run && Math.abs(input.y) > 0.1 ? Math.sin(t * 11) * 0.04 : 0;
        camera.position.set(me.x, EYE + bob, me.z);
        camera.lookAt(me.x + Math.sin(yaw), EYE - 0.05, me.z + Math.cos(yaw));
        // lean into a drift, and the view widens a little during a speed burst
        if (driftT > 0) camera.rotateZ(clamp(input.x, -1, 1) * 0.07);
        const fov = 70 + (burst > 0 ? 8 : 0);
        if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
        // the red "it" ring, and the no-tag-backs count over the new chaser's head
        const cnt = phase === 'run' && chaser && phaseT > 10 - FREEZE ? Math.ceil(phaseT - (10 - FREEZE)) : 0;
        itRing.visible = !!(phase === 'run' && chaser);
        if (itRing.visible) { itRing.position.set(chaser.x, 0.04, chaser.z); itRing.scale.setScalar(1 + Math.sin(t * 8) * 0.12); }
        itNum.visible = cnt > 0;
        if (cnt && cnt !== itNumShown) { itNum.userData.setText(String(cnt)); k.play('count'); }
        itNumShown = cnt;
        if (cnt) { itNum.position.set(chaser.x, 2.2, chaser.z); itNum.quaternion.copy(camera.quaternion); }
        drawMap();
        void clamp;
      },
    };
  },
});
