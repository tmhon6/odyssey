// Level 8: Lestrygonians, 12:15 pm, the cafeteria. Today Jinu is the lunch-line helper, and the big
// kids are HUNGRY, like giants. They sit at their tables and call out what they want. Jinu takes an
// empty lunch tray, fills its little sections at the serving counter (mac and cheese and corn are
// scooped: hold to fill the spoon, let go in the green), and carries it to the kid who asked. Wait too
// long and a big kid bangs the table and stomps off. Six happy kids before the lunch bell!
// Chores too: clear the dirty trays and take them to the dish window (the clean ones run out), mop up
// spilled milk before Jinu slips with a full tray, and grab the warm cookies when the cook puts them out.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, clamp, turnTo } from '../kit/kit.js';
import { FOODS, GOAL, SCOOP_SECS, JUST, CARRY_DIRTY, SPILL_R, TREATS_FOR_STAR, newLunch, prompt, addFood, serve, tick, scoopResult,
  takeTray, putBack, doneEating, clearTable, returnTrays, spillAt, mop, stars } from './lunchline.js';

const HALF = 8, BACK = -8.6, FRONT = 5.5, COUNTER_Z = -7.2;
// the serving counter, left to right: the tray stack, then the food
const COUNTER = [['trays', -5.6], ['mac', -3.6], ['corn', -1.7], ['pizza', 0.2], ['apple', 2.1], ['milk', 4], ['cookie', 5.5]];
const TRASH = { x: 6.6, z: -6.4 };
// the dish window in the right wall, and the mop bucket by the left windows
const DISH = { x: 7.25, z: -1.8 };
const BUCKET = { x: -7.3, z: -4.6 };
// the tables, each with one big kid
const SEATS = [[-5, -2.6], [0, -2.6], [5, -2.6], [-5, 1.6], [0, 1.6], [5, 1.6]];
const SHIRTS = ['#c94f4f', '#5f6fc9', '#d08a2e', '#3f8f6e', '#8a4fc9', '#2f8fb0'];
// where each food sits on the tray (the tray's sections)
const SLOT = { mac: [-0.15, 0.08], corn: [0.15, 0.08], pizza: [-0.12, -0.08], apple: [0.08, -0.09], milk: [0.21, -0.09], cookie: [0.02, 0.1] };

function checkerFloor() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d');
  for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
    g.fillStyle = (x + y) % 2 ? '#d8d1bf' : '#b9c4c0';
    g.fillRect(x * 64, y * 64, 64, 64);
    g.fillStyle = 'rgba(0,0,0,0.04)';
    for (let i = 0; i < 40; i++) g.fillRect(x * 64 + Math.random() * 64, y * 64 + Math.random() * 64, 2, 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(HALF / 2, (FRONT - BACK + 4) / 4);
  return tex;
}

/** One serving of a food, small enough for a tray section, sitting on y = 0. */
function makeFood(kind) {
  const g = new THREE.Group();
  if (kind === 'mac') {
    g.add(cyl(0.085, 0.07, 0.04, '#f2c23a', [0, 0.02, 0], { rough: 0.5 }));
    for (let i = 0; i < 6; i++) g.add(ball(0.025, '#f6cf4a', [Math.cos(i) * 0.04, 0.045, Math.sin(i * 1.7) * 0.04], { rough: 0.4 }));
  } else if (kind === 'corn') {
    for (let i = 0; i < 12; i++) g.add(ball(0.016, '#f4d64a', [Math.cos(i * 2.4) * 0.05 * (i / 12 + 0.3), 0.018 + (i % 3) * 0.01, Math.sin(i * 2.4) * 0.05 * (i / 12 + 0.3)], { rough: 0.4 }));
  } else if (kind === 'pizza') {
    g.add(cyl(0.1, 0.1, 0.02, '#f2c14a', [0, 0.012, 0], { seg: 3 }));
    for (const [x, z] of [[0.02, 0.01], [-0.03, 0.03], [0, -0.04]]) g.add(cyl(0.015, 0.015, 0.008, '#b8402f', [x, 0.025, z]));
  } else if (kind === 'cookie') {
    g.add(cyl(0.06, 0.06, 0.018, '#c98c4a', [0, 0.012, 0], { rough: 0.7 }));
    for (const [x, z] of [[0.02, 0.01], [-0.025, 0.02], [0.005, -0.03], [-0.02, -0.01]]) g.add(ball(0.009, '#4a2a18', [x, 0.022, z]));
  } else if (kind === 'apple') {
    g.add(ball(0.05, '#c93a35', [0, 0.05, 0], { rough: 0.35 }), cyl(0.005, 0.005, 0.03, '#5a3b22', [0, 0.11, 0]));
  } else {
    g.add(box(0.07, 0.1, 0.07, '#f6f6f2', [0, 0.05, 0]), box(0.07, 0.03, 0.05, '#4f8fd9', [0, 0.11, 0]));
  }
  return g;
}

/** A lunch tray with sections. */
function makeTray() {
  const g = new THREE.Group();
  g.add(box(0.5, 0.025, 0.32, '#e7dcc6', [0, 0, 0], { rough: 0.5 }));
  for (const [w, d, x, z] of [[0.5, 0.02, 0, 0.16], [0.5, 0.02, 0, -0.16], [0.02, 0.32, 0.25, 0], [0.02, 0.32, -0.25, 0], [0.5, 0.015, 0, 0], [0.015, 0.16, 0, 0.08], [0.015, 0.16, -0.02, -0.08], [0.015, 0.16, 0.15, -0.08]]) {
    g.add(box(w, 0.03, d, '#d6c8ad', [x, 0.02, z]));
  }
  const foods = new THREE.Group(); g.add(foods);
  // crumbs and a crumpled napkin for a tray somebody has eaten off
  const mess = new THREE.Group(); mess.visible = false; g.add(mess);
  for (let i = 0; i < 7; i++) mess.add(ball(0.014, i % 2 ? '#d9a645' : '#b8402f', [Math.cos(i * 2.1) * 0.17, 0.03, Math.sin(i * 1.3) * 0.1]));
  mess.add(ball(0.045, '#f4f1ea', [0.14, 0.05, 0.06], { rough: 0.9 }));
  g.userData.dirty = (on) => { mess.visible = on; };
  g.userData.show = (items) => {
    foods.clear();
    for (const f of items) { const m = makeFood(f); m.position.set(SLOT[f][0], 0.012, SLOT[f][1]); foods.add(m); }
  };
  return g;
}

level({
  n: 8,
  intro: 'Lunch time, and today Jinu is the lunch-line helper! The big kids are hungry like giants. Each one calls out what they want. Fill a tray at the serving counter and bring it to the right kid before they get too hungry. Make six big kids happy before the lunch bell rings! Lunch helpers have chores too: clear the dirty trays, mop up spilled milk, and watch for warm cookies.',
  how: [
    'Walk: drag on the left (or WASD / arrows). The big button (or Space / E) does what it says: <b>TAKE TRAY</b>, <b>ADD</b>, <b>SCOOP</b>, <b>SERVE</b>.',
    'Take a tray from the stack, then walk along the counter. 🧀 and 🌽 are scooped: <b>hold</b> the button to fill the spoon and let go when it\'s in the green. Too long and it spills!',
    'Bring the tray to the kid who asked. The bubble over their head (and the ticket on the right) says what they want.',
    'Wrong tray? Empty it in the bin and start again. Bob\'s arrow points at the hungriest kid.',
    'Only a few clean trays! When a kid finishes, <b>CLEAR</b> their dirty tray (carry up to 3) and <b>RETURN</b> them at the dish window on the right.',
    'Spilled milk? Take the mop from the yellow bucket (put an empty tray back on the stack first) and <b>hold</b> MOP on the puddle. Walk through it with a full tray and you\'ll slip!',
    'When the cook puts out warm 🍪 cookies, add one to a tray as a treat. ⭐⭐⭐ = six happy kids, nobody stomps off, and 2 cookie treats.',
  ],
  a: 'USE', b: null,
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#efe6d4', sun: 2.4, sunColor: '#ffe9c8', dir: [-9, 14, 6], hemi: 1.3, ground: '#b8a888', size: 13 });
    window.addEventListener('keydown', (e) => { if (e.code === 'KeyE' && !e.repeat) input._a++; });

    // the room: checker floor, warm walls, sunny windows on the left
    const depth = FRONT - BACK + 4, midZ = (FRONT + BACK) / 2 + 2;
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(HALF * 2, depth), new THREE.MeshStandardMaterial({ map: checkerFloor(), roughness: 0.55 }));
    floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, midZ); floor.receiveShadow = true;
    scene.add(floor);
    scene.add(box(HALF * 2 + 0.6, 4.2, 0.3, '#e9dcc4', [0, 2.1, BACK - 0.15]));
    scene.add(box(0.3, 4.2, depth, '#e9dcc4', [HALF + 0.15, 2.1, midZ]));
    scene.add(box(0.3, 0.9, depth, '#e9dcc4', [-HALF - 0.15, 0.45, midZ]));
    for (let z = BACK + 2; z < FRONT + 3; z += 4.4) {
      scene.add(box(0.12, 2.6, 3.2, mat('#fff6df', { emissive: '#fff2d2', glow: 0.9 }), [-HALF - 0.2, 2.25, z], { shadow: false }));
      scene.add(box(0.3, 3.4, 1.2, '#e9dcc4', [-HALF - 0.15, 2.5, z + 2.2]));
    }
    const sign = textPlane('LUNCH LINE', { w: 3.2, h: 0.7, bg: '#2f5d7c', fg: '#fff6e0' });
    sign.position.set(-0.8, 3.1, BACK + 0.02); scene.add(sign);

    // the serving counter: steel, with a sneeze guard, a food pan or a basket at each spot
    scene.add(box(13.6, 0.95, 1, '#a7b9c2', [-0.8, 0.475, COUNTER_Z], { metal: 0.45, rough: 0.35 }));
    scene.add(box(13.8, 0.06, 1.1, '#d3dde1', [-0.8, 0.98, COUNTER_Z], { metal: 0.6, rough: 0.25 }));
    scene.add(box(13.6, 0.03, 0.5, mat('#dff4ff', { opacity: 0.35, rough: 0.05 }), [-0.8, 1.5, COUNTER_Z - 0.1], { shadow: false }));
    for (const x of [-7.4, 6.0]) scene.add(cyl(0.02, 0.02, 0.55, '#c9d3d8', [x, 1.25, COUNTER_Z - 0.1], { metal: 0.7 }));
    const stations = COUNTER.map(([id, x]) => {
      const g = new THREE.Group(); g.position.set(x, 1.01, COUNTER_Z); scene.add(g);
      const items = [];
      if (id === 'trays') {
        for (let i = 0; i < 8; i++) { const t = makeTray(); t.scale.setScalar(1.3); t.position.y = i * 0.035; g.add(t); items.push(t); }
      } else {
        const fd = FOODS[id];
        if (fd.treat) g.add(cyl(0.38, 0.34, 0.03, '#f6f3ea', [0, 0, 0], { rough: 0.3 }));
        else g.add(fd.scoop ? box(0.9, 0.12, 0.6, '#b5bfc4', [0, 0, 0], { metal: 0.6, rough: 0.3 }) : box(0.9, 0.04, 0.6, '#8a6a46', [0, 0, 0]));
        const n = fd.treat ? 3 : 6;
        for (let i = 0; i < n; i++) {
          const f = makeFood(id); f.scale.setScalar(fd.treat ? 2 : 1.4);
          if (fd.treat) f.position.set(Math.cos(i * 2.1) * 0.17, 0.02, Math.sin(i * 2.1) * 0.17);
          else f.position.set(-0.3 + (i % 3) * 0.3, 0.03, -0.12 + Math.floor(i / 3) * 0.24);
          g.add(f); items.push(f);
        }
      }
      const tag = textPlane(id === 'trays' ? '🍱' : FOODS[id].emoji, { w: 0.8, h: 0.8, bg: 'transparent', font: '190px sans-serif' });
      tag.position.set(0, 1.0, -0.1); g.add(tag);
      return { id, x, z: COUNTER_Z + 0.95, tag, g, items };
    });
    // the bin for a wrong tray
    scene.add(cyl(0.32, 0.27, 0.8, '#5a7d6a', [TRASH.x, 0.4, TRASH.z]), cyl(0.34, 0.34, 0.05, '#46634f', [TRASH.x, 0.82, TRASH.z]));
    const trayStack = stations.find((s) => s.id === 'trays'), cookiePlate = stations.find((s) => s.id === 'cookie');
    // the dish window: a hatch in the right wall with a steel ledge and a little sign
    scene.add(box(0.12, 1.3, 1.8, '#3a3a3a', [HALF + 0.02, 1.55, DISH.z], { shadow: false }));
    scene.add(box(0.6, 0.06, 1.9, '#c9d3d8', [HALF - 0.2, 0.92, DISH.z], { metal: 0.6, rough: 0.3 }));
    scene.add(box(0.5, 0.9, 1.9, '#a7b9c2', [HALF - 0.2, 0.45, DISH.z], { metal: 0.45, rough: 0.35 }));
    const dishSign = textPlane('DISHES', { w: 1.6, h: 0.4, bg: '#2f5d7c', fg: '#fff6e0' });
    dishSign.position.set(HALF - 0.01, 2.45, DISH.z); dishSign.rotation.y = -Math.PI / 2; scene.add(dishSign);
    const steam = [0, 1, 2].map((i) => { const m = ball(0.18, mat('#ffffff', { opacity: 0.35 }), [HALF - 0.1, 1.6, DISH.z - 0.5 + i * 0.5], { shadow: false }); scene.add(m); return m; });
    let steamT = 0;
    // the mop bucket, with the mop standing in it
    const bucket = new THREE.Group(); bucket.position.set(BUCKET.x, 0, BUCKET.z); scene.add(bucket);
    bucket.add(cyl(0.28, 0.24, 0.45, '#e2b93b', [0, 0.23, 0], { rough: 0.4 }), cyl(0.25, 0.25, 0.02, '#c7d6dc', [0, 0.4, 0], { rough: 0.1 }));
    function makeMop() {
      const m = new THREE.Group();
      m.add(cyl(0.025, 0.025, 1.5, '#8a6a46', [0, 0.75, 0]), cyl(0.12, 0.16, 0.16, '#efeadf', [0, 0.06, 0], { rough: 1 }));
      return m;
    }
    const bucketMop = makeMop(); bucketMop.position.set(0.05, 0.25, 0); bucketMop.rotation.z = -0.15; bucket.add(bucketMop);
    // milk puddles on the floor, and the tipped carton next to each
    const puddleMat = mat('#fbfbf6', { rough: 0.08, emissive: '#ffffff', glow: 0.12 });
    const puddles = [0, 1].map(() => {
      const g = new THREE.Group(); g.visible = false; scene.add(g);
      const pool = new THREE.Mesh(new THREE.CircleGeometry(SPILL_R * 0.95, 24), puddleMat);
      pool.rotation.x = -Math.PI / 2; pool.position.y = 0.012; pool.scale.set(1, 0.75, 1); g.add(pool);
      const carton = box(0.1, 0.16, 0.1, '#f6f6f2', [0.35, 0.05, 0.2]); carton.rotation.z = Math.PI / 2; g.add(carton);
      return { g, pool, spill: null };
    });
    // the lunch helper behind the counter
    const cook = cast.kid('#f4f1ea', { scale: 1.25, hair: '#5a4030', skin: '#d9a37e' });
    cook.position.set(-0.8, 0, COUNTER_Z - 1.1); scene.add(cook);
    // Bob, sitting on the counter by the trays, helping
    const bob = cast.bob(); bob.scale.setScalar(1.2); bob.position.set(-6.9, 1.02, COUNTER_Z); bob.rotation.y = 0.4; scene.add(bob);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 16), mat('#ffd34a', { emissive: '#ffcf3a', glow: 1.2 }));
    arrow.rotation.x = Math.PI; scene.add(arrow);

    // the tables and the big kids (light figures, so it stays smooth)
    const meterMats = ['#7fe08a', '#ffc24a', '#ff6b5a'].map((c) => mat(c, { emissive: c, glow: 0.6 }));
    const kids = SEATS.map(([x, z], i) => {
      scene.add(box(1.8, 0.07, 1.1, '#8fb0c4', [x, 0.74, z], { rough: 0.4 }), box(0.14, 0.72, 0.8, '#6c7f8a', [x, 0.36, z], { metal: 0.3 }));
      scene.add(box(1.4, 0.06, 0.4, '#7d95a5', [x, 0.42, z - 0.85]));
      const kid = cast.kid(SHIRTS[i], { scale: 1.55, hair: i % 3 ? '#2a1d16' : '#8a5a2b', skin: i % 4 === 2 ? '#a8714a' : '#eabf9b' });
      kid.position.set(x, -0.28, z - 0.85);
      scene.add(kid);
      const bubble = textPlane(' ', { w: 1.3, h: 0.5, bg: '#ffffff', font: '150px sans-serif' });
      bubble.position.set(x, 2.55, z - 0.85); bubble.visible = false; scene.add(bubble);
      const meter = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.09), meterMats[0]);
      meter.position.set(x, 2.24, z - 0.85); meter.visible = false; scene.add(meter);
      const plate = makeTray(); plate.scale.setScalar(1.3); plate.position.set(x, 0.79, z - 0.25); plate.visible = false; scene.add(plate);
      return { kid, bubble, meter, plate, x, z, eatT: 0, bang: 0, mood: null };
    });

    // ticket cards on the right of the screen
    const hud = document.getElementById('khud');
    const tickets = document.createElement('div');
    tickets.style.cssText = 'position:absolute;top:calc(96px + var(--safe-t, 0px));right:calc(10px + var(--safe-r, 0px));display:flex;flex-direction:column;gap:6px;z-index:1;pointer-events:none';
    hud.append(tickets);
    // the scoop spoon meter, over the buttons
    const spoon = document.createElement('div');
    spoon.style.cssText = 'position:absolute;left:50%;bottom:calc(150px + var(--safe-b, 0px));transform:translateX(-50%);width:min(60vw,280px);height:24px;border-radius:12px;background:rgba(31,35,64,.75);border:3px solid #fff;overflow:hidden;z-index:2';
    spoon.innerHTML = `<div style="position:absolute;left:${JUST[0] * 100}%;width:${(JUST[1] - JUST[0]) * 100}%;top:0;bottom:0;background:#4fc26a"></div><div class="fill" style="position:absolute;left:0;top:0;bottom:0;width:0;background:rgba(255,214,74,.85)"></div><div style="position:absolute;left:0;right:0;top:2px;text-align:center;font:bold 14px sans-serif;color:#fff;text-shadow:0 1px 2px #000">🥄 let go in the green</div>`;
    spoon.hidden = true;
    hud.append(spoon);
    const spoonFill = spoon.querySelector('.fill');

    // Jinu and the tray in his hands
    const jinu = cast.jinu(); scene.add(jinu);
    const held = makeTray(); held.scale.setScalar(1.25); scene.add(held);
    const heldStack = [1, 2].map((i) => { const t = makeTray(); t.userData.dirty(true); t.position.y = -i * 0.04; held.add(t); return t; });
    const heldMop = makeMop(); scene.add(heldMop); heldMop.visible = false;
    const HAND = new THREE.Vector3(0, 0.7, 0.36);

    let lunch, tray, pos, vel, scoop, hintT, ticketKey, lastPrompt, bellT, mopping, slipT, inPuddle, trayHint;
    const tmp = new THREE.Vector3();

    function showTickets() {
      const key = lunch.orders.map((o) => `${o.id}:${Math.ceil((1 - o.t / o.max) * 20)}`).join();
      if (key === ticketKey) return;
      ticketKey = key;
      tickets.innerHTML = lunch.orders.map((o) => {
        const left = 1 - o.t / o.max;
        const col = left > 0.45 ? '#7fe08a' : left > 0.2 ? '#ffc24a' : '#ff6b5a';
        return `<div style="background:#fffaf0;border-radius:10px;padding:4px 8px;box-shadow:0 3px 8px rgba(0,0,0,.25);border-left:10px solid ${SHIRTS[o.seat]};min-width:92px">
          <div style="font-size:22px;line-height:1.15">${o.items.map((f) => FOODS[f].emoji).join(' ')}</div>
          <div style="height:5px;border-radius:3px;background:#ddd;margin-top:3px"><div style="height:5px;border-radius:3px;width:${left * 100}%;background:${col}"></div></div></div>`;
      }).join('');
    }
    function nearStation() {
      const fx = pos.x + Math.sin(jinu.rotation.y) * 0.4, fz = pos.z + Math.cos(jinu.rotation.y) * 0.4;
      let best = null, bd = 1e9;
      const consider = (station, x, z, reach) => { const d = Math.hypot(fx - x, fz - z); if (d < reach && d < bd) { bd = d; best = station; } };
      for (const s of stations) consider(s.id, s.x, s.z, 0.95);
      consider('trash', TRASH.x, TRASH.z, 1.15);
      kids.forEach((kd, i) => consider({ seat: i }, kd.x, kd.z + 0.4, 1.5));
      consider('dish', DISH.x, DISH.z, 1.3);
      consider('bucket', BUCKET.x, BUCKET.z, 1.1);
      // puddles only matter with the mop in hand, so they don't hide the kids' tables
      if (tray && tray.mop) for (const p of lunch.spills) consider({ spill: p }, p.x, p.z, SPILL_R + 0.7);
      return best;
    }
    const blocks = SEATS.map(([x, z]) => [x, z - 0.25, 0.9, 1.0]).concat([[TRASH.x, TRASH.z, 0.32, 0.32], [BUCKET.x, BUCKET.z, 0.28, 0.28], [HALF - 0.2, DISH.z, 0.3, 0.95]]);
    function collide(p) {
      const r = 0.3;
      p.x = clamp(p.x, -HALF + r, HALF - r);
      p.z = clamp(p.z, COUNTER_Z + 0.5 + r, FRONT);
      for (const [x, z, hw, hd] of blocks) {
        const hx = hw + r, hz = hd + r, dx = p.x - x, dz = p.z - z;
        if (Math.abs(dx) < hx && Math.abs(dz) < hz) {
          if (hx - Math.abs(dx) < hz - Math.abs(dz)) p.x = x + Math.sign(dx) * hx; else p.z = z + Math.sign(dz) * hz;
        }
      }
    }
    function setHeld(t) {
      tray = t;
      const isTray = !!tray && (tray.items || tray.dirty);
      held.visible = !!isTray;
      held.userData.show(tray && tray.items ? tray.items : []);
      held.userData.dirty(!!tray && !!tray.dirty);
      heldStack.forEach((h, i) => { h.visible = !!tray && tray.dirty > i + 1; });
      heldMop.visible = !!tray && !!tray.mop;
      bucketMop.visible = !(tray && tray.mop);
    }
    function showStack() {
      trayStack.items.forEach((t, i) => { t.visible = i < lunch.trays; });
      cookiePlate.items.forEach((c, i) => { c.visible = i < lunch.cookies; });
      cookiePlate.tag.visible = lunch.cookies > 0;
    }
    function showPuddles() {
      puddles.forEach((pd, i) => {
        const p = lunch.spills[i];
        pd.g.visible = !!p;
        if (p) { pd.g.position.set(p.x, 0, p.z); pd.pool.scale.set(Math.max(0.15, p.left), 0.75 * Math.max(0.15, p.left), 1); }
      });
    }
    function setButton(word) {
      input.setA(word || 'USE');
      // long words like TAKE TRAY need smaller letters to fit in the round button
      if (input.aBtn) { input.aBtn.style.opacity = word ? '' : '0.5'; input.aBtn.style.fontSize = (word || '').length > 4 ? '17px' : ''; }
    }
    function setScore() {
      const s = Math.max(0, Math.ceil(lunch.time));
      k.score(`😋 ${lunch.served} / ${GOAL} · 🍱 ${lunch.trays}${lunch.treats ? ` · 🍪 ${lunch.treats}` : ''} · ⏰ ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`);
    }

    return {
      peek: () => ({ x: pos.x, z: pos.z, served: lunch.served, missed: lunch.missed, orders: lunch.orders.map((o) => ({ seat: o.seat, items: o.items })), tray: tray && tray.items ? [...tray.items] : null, held: tray ? (tray.items ? 'tray' : tray.dirty ? `dirty${tray.dirty}` : 'mop') : null, trays: lunch.trays, dirty: [...lunch.dirty], spills: lunch.spills.map((p) => [p.x, p.z]), cookies: lunch.cookies, treats: lunch.treats, mopped: lunch.mopped, time: lunch.time, prompt: lastPrompt, scooping: scoop ? scoop.fill : null }),
      // for screenshots and checks (?shots): move Jinu, or set up the lunch
      place(x, z) { pos.set(x, 0, z); vel.set(0, 0, 0); jinu.position.copy(pos); },
      tweak(fn) { fn(lunch); showStack(); showPuddles(); },
      reset() {
        lunch = newLunch();
        pos = new THREE.Vector3(-4.5, 0, -5); vel = new THREE.Vector3();
        scoop = null; hintT = 4; ticketKey = ''; lastPrompt = null; bellT = 0; mopping = null; slipT = 0; inPuddle = false; trayHint = false;
        setHeld(null); setButton(null); showStack(); showPuddles();
        jinu.position.copy(pos); jinu.rotation.y = Math.PI;
        for (const kd of kids) { kd.bubble.visible = kd.meter.visible = kd.plate.visible = false; kd.plate.userData.dirty(false); kd.eatT = 0; kd.bang = 0; kd.mood = null; }
        tickets.innerHTML = ''; spoon.hidden = true;
        k.goal('Bring each big kid the lunch they ask for');
        setScore();
      },
      update(dt, t, mode) {
        dt = Math.min(dt, 0.05);
        let moving = false;
        if (mode === 'play') {
          if (t < 0.2 && t + dt >= 0.2) k.say('🐱 Bob: Take a tray from the stack next to me, then fill it up!', 3.5);
          // walking (standing still while scooping)
          const top = scoop || mopping ? 0 : 3.2;
          let ix = input.x, iz = input.y;
          const m = Math.hypot(ix, iz); if (m > 1) { ix /= m; iz /= m; }
          if (slipT > 0) { slipT -= dt; ix = iz = 0; }
          vel.lerp(tmp.set(ix * top, 0, iz * top), Math.min(1, dt * (slipT > 0 ? 1.5 : 10)));
          pos.addScaledVector(vel, dt); collide(pos);
          moving = vel.length() > 0.25;
          if (slipT > 0) jinu.rotation.y += dt * 12;
          else if (moving) turnTo(jinu, Math.atan2(vel.x, vel.z), dt, 10);
          jinu.position.copy(pos);
          // milk on the floor: walk in with a full tray and whoops, it all goes flying
          const wet = spillAt(lunch, pos.x, pos.z);
          if (wet && !inPuddle && tray && tray.items && tray.items.size && slipT <= 0) {
            tray.items.clear(); setHeld(tray); slipT = 0.7; vel.multiplyScalar(1.4);
            k.play('splash'); k.big('Whoa! Slipped!', 1); k.say('🐱 Bob: Splat! Mop up the milk first. The mop is in the yellow bucket by the windows.', 3);
            lastPrompt = undefined;
          }
          inPuddle = !!wet;

          // what the big button does here
          const st = nearStation();
          const word = st == null ? null : prompt(lunch, st, tray);
          if (!scoop && !mopping && word !== lastPrompt) { lastPrompt = word; setButton(word); }

          if (scoop) {
            // hold to fill the spoon; let go in the green
            scoop.fill += dt / SCOOP_SECS;
            spoonFill.style.width = `${Math.min(1, scoop.fill) * 100}%`;
            if (!input.aHeld || scoop.fill >= 1) {
              const r = scoopResult(scoop.fill);
              spoon.hidden = true;
              if (r === 'just' || r === 'heaped') { addFood(tray, scoop.food); setHeld(tray); k.play('pick'); k.big(r === 'just' ? 'Just right!' : 'A big heap!', 0.9); }
              else if (r === 'spill') { k.play('splash'); k.say('Splat! Too much. Try again, and let go in the green.', 2); }
              else { k.play('drop'); k.say('That\'s just a tiny bit. Hold a little longer!', 1.8); }
              scoop = null; lastPrompt = undefined; input.pressA();
            }
          } else if (mopping) {
            // hold to mop the puddle clean
            if (!input.aHeld || !lunch.spills.includes(mopping)) { mopping = null; lastPrompt = undefined; }
            else {
              jinu.rotation.y += Math.sin(t * 16) * dt * 3;
              if (mop(lunch, mopping, dt)) { mopping = null; lastPrompt = undefined; k.play('star'); k.big('Sparkly clean!', 1); }
              showPuddles();
            }
            input.pressA();
          } else if (input.pressA() && word) {
            if (word === 'TAKE TRAY') {
              const r = takeTray(lunch);
              if (r.held) { setHeld(r.held); k.play('pick'); showStack(); if (!lunch.trays && !trayHint) { trayHint = true; k.say('🐱 Bob: That was the last clean tray! Clear the dirty ones off the tables and take them to the dish window.', 3.5); } }
              else { k.play('wrong'); k.say(`🐱 Bob: ${r.say}`, 3); }
            }
            else if (word === 'PUT BACK') { if (putBack(lunch, tray)) { setHeld(null); showStack(); k.play('drop'); } }
            else if (word === 'CLEAR') { setHeld(clearTable(lunch, st.seat, tray)); kids[st.seat].plate.visible = kids[st.seat].bubble.visible = false; k.play('clank'); if (tray.dirty >= CARRY_DIRTY) k.say('That\'s all Jinu can carry. To the dish window!', 2); }
            else if (word === 'RETURN') { const n = returnTrays(lunch, tray); setHeld(null); showStack(); k.play('splash'); steamT = 1.6; k.big(`+${n} clean tray${n > 1 ? 's' : ''}!`, 1); }
            else if (word === 'TAKE MOP') { setHeld({ mop: true }); k.play('pick'); if (lunch.spills.length) k.say('Walk to the puddle and <b>hold</b> MOP.', 2); }
            else if (word === 'PUT MOP') { setHeld(null); k.play('drop'); }
            else if (word === 'MOP') { mopping = st.spill; setButton('HOLD…'); }
            else if (word === 'EMPTY') { tray.items.clear(); setHeld(tray); k.play('whoosh'); }
            else if (word === 'SCOOP') { scoop = { food: st, fill: 0 }; spoon.hidden = false; spoonFill.style.width = '0'; setButton('HOLD…'); }
            else if (word === 'ADD') { const r = addFood(tray, st, lunch); if (r.ok) { setHeld(tray); showStack(); k.play('pick'); } else k.say(r.say, 2); }
            else if (word === 'SERVE') {
              const r = serve(lunch, st.seat, tray);
              if (r.ok) {
                const kd = kids[st.seat];
                kd.plate.userData.show(tray.items); kd.plate.userData.dirty(false); kd.plate.visible = true; kd.eatT = 1.8; kd.mood = 'happy';
                kd.bubble.visible = kd.meter.visible = false;
                setHeld(null); hintT = 6;
                k.play('deliver'); k.big(r.treat ? 'CHOMP!<small>A cookie too? Best. Lunch. Ever!</small>' : 'CHOMP!<small>Yum, thanks Jinu!</small>', 1.3);
                if (lunch.served >= GOAL) {
                  const n = stars(lunch);
                  const why = [lunch.missed ? 'Next time, can you keep every kid from stomping off?' : 'Not one kid had to wait too long!',
                    lunch.treats >= TREATS_FOR_STAR ? `And ${lunch.treats} kids got a warm cookie!` : `Next time, sneak a warm cookie onto ${TREATS_FOR_STAR} trays for a star.`];
                  k.win(`<span style="font-size:1.6em">${'⭐'.repeat(n)}${'☆'.repeat(3 - n)}</span><br>Six big kids are full and happy, and the lunch helper gives Jinu a high five. ${why.join(' ')} Now Jinu gets his own lunch, with a seat right next to Bob.`, 'Best lunch helper!');
                }
              } else if (r.say) { k.play('wrong'); k.say(r.say, 2.4); }
            }
            lastPrompt = undefined;
          } else input.pressA();

          // orders come in, hungry kids give up
          const ev = tick(lunch, dt);
          for (const o of ev.added) {
            const kd = kids[o.seat];
            kd.bubble.userData.setText(o.items.map((f) => FOODS[f].emoji).join(''));
            kd.bubble.visible = kd.meter.visible = true; kd.mood = 'wait';
            k.play('click');
          }
          if (ev.spilled.length) {
            showPuddles();
            k.play('splash'); k.say('Uh oh! A big kid knocked over their milk. Get the mop from the yellow bucket before somebody slips!', 3);
          }
          if (ev.cookies) { showStack(); k.play('chime'); k.say('🍪 The cook put out warm cookies! Add one to a tray for a treat, quick!', 3); }
          if (ev.cookiesGone) { showStack(); k.say('The other helpers ate the last cookies.', 2); }
          if (lunch.cookies === 0 && cookiePlate.tag.visible) showStack();
          for (const o of ev.gaveUp) {
            const kd = kids[o.seat];
            kd.bubble.visible = kd.meter.visible = false; kd.mood = 'grump'; kd.eatT = 1.4;
            k.play('stomp'); k.say('Too slow! A hungry big kid stomped off to the snack machine.', 2.2);
          }
          for (const o of lunch.orders) {
            const kd = kids[o.seat], left = 1 - o.t / o.max;
            kd.meter.scale.x = Math.max(0.02, left);
            kd.meter.material = meterMats[left > 0.45 ? 0 : left > 0.2 ? 1 : 2];
            // very hungry: bang the table like a giant
            if (left < 0.2) { kd.bang -= dt; if (kd.bang <= 0) { kd.bang = 1.2; k.play('stomp'); } }
          }
          showTickets();
          if (lunch.time <= 30 && !bellT) { bellT = 1; k.say('Hurry! The lunch bell rings in 30 seconds!', 2.5); }
          if (lunch.done && lunch.served < GOAL) {
            k.play('bell');
            k.lose(`The lunch bell rang! Jinu made ${lunch.served} of ${GOAL} big kids happy. Tip from Bob: keep a tray in your hands, follow my arrow to the hungriest kid, and clear dirty trays when you walk past.`, 'Lunch is over!');
          }
          // a nudge when standing around with no tray
          hintT -= dt;
          if (hintT <= 0 && !tray && !moving) { hintT = 9; k.say('🐱 Bob: Grab a tray from the stack by me!', 2); }
          setScore();
        }

        // the big kids: wave when waiting, bounce when eating, droop when they give up
        kids.forEach((kd, i) => {
          const u = kd.kid.userData;
          if (kd.eatT > 0) {
            kd.eatT -= dt;
            if (kd.mood === 'happy') { u.arms[0].rotation.x = u.arms[1].rotation.x = -1.2 + Math.sin(t * 14) * 0.4; u.body.position.y = Math.abs(Math.sin(t * 9)) * 0.05; }
            else { u.body.position.y = 0; u.head.rotation.x = 0.4; }
            if (kd.eatT <= 0) {
              if (kd.mood === 'happy') {
                doneEating(lunch, i); kd.plate.userData.show([]); kd.plate.userData.dirty(true);
                kd.bubble.userData.setText('🧽 ✋'); kd.bubble.visible = true;
              }
              else kd.plate.visible = false;
              kd.mood = null; u.head.rotation.x = 0;
            }
          } else if (kd.mood === 'wait') {
            u.arms[1].rotation.x = -2.6 + Math.sin(t * 5 + i) * 0.25; u.arms[0].rotation.x = 0;
            u.body.position.y = kd.bang > 1.0 ? 0.06 : 0;
          } else { u.arms[0].rotation.x = -0.9 + Math.sin(t * 2 + i) * 0.2; u.arms[1].rotation.x = 0; u.body.position.y = 0; }
          kd.bubble.quaternion.copy(camera.quaternion); kd.meter.quaternion.copy(camera.quaternion);
        });
        // Bob's arrow: over the hungriest kid
        const urgent = lunch.orders.reduce((a, o) => (!a || o.max - o.t < a.max - a.t ? o : a), null);
        arrow.visible = !!urgent && mode === 'play';
        if (urgent) arrow.position.set(kids[urgent.seat].x, 3.25 + Math.sin(t * 5) * 0.12, kids[urgent.seat].z - 0.85);
        bob.position.y = 1.02 + Math.abs(Math.sin(t * 3)) * (mode === 'won' ? 0.18 : 0.02);
        for (const s of stations) s.tag.quaternion.copy(camera.quaternion);
        // steam puffs out of the dish window after trays go in
        steamT = Math.max(0, steamT - dt);
        steam.forEach((m, i) => { m.visible = steamT > 0; m.position.y = 1.6 + (1.6 - steamT) * 0.6 + i * 0.1; m.scale.setScalar(0.6 + (1.6 - steamT) * 0.8); });
        animateKid(cook, dt, false, null, t);

        jinu.updateMatrixWorld();
        held.position.copy(HAND).applyMatrix4(jinu.matrixWorld);
        held.rotation.y = jinu.rotation.y;
        if (heldMop.visible) {
          heldMop.position.copy(tmp.set(0.25, 0.05, 0.55).applyMatrix4(jinu.matrixWorld));
          heldMop.rotation.set(-0.5 + (mopping ? Math.sin(t * 16) * 0.35 : 0), jinu.rotation.y, 0, 'YXZ');
        }
        animateKid(jinu, dt, moving, mode === 'won' ? 'cheer' : !!tray, t);

        k.sun.position.set(pos.x - 9, 14, pos.z + 6); k.sun.target.position.set(pos.x, 0, pos.z);
        const portrait = camera.aspect < 1;
        tmp.set(pos.x * (portrait ? 0.7 : 0.3), portrait ? 14 : 10.5, pos.z * (portrait ? 0.5 : 0.25) + (portrait ? 9.5 : 7.6));
        camera.position.lerp(tmp, mode === 'play' ? Math.min(1, dt * 4) : 1);
        camera.lookAt(pos.x * (portrait ? 0.75 : 0.32), 0, pos.z * (portrait ? 0.5 : 0.25) - (portrait ? 1.2 : 2.0));
      },
    };
  },
});
