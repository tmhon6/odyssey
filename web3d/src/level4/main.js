// Level 4: Calypso, 7:30 am, Jinu's morning. First a top-down adventure: find his clothes (which go
// on backwards until he flips them) and his toast, then out to the neighbour's car. Then a kart race
// through made-up neighbourhood streets to the school gate: drift, pick up gift boxes, beat two rivals.
// Crash into a house, a tree or a sign (or ram a rival at full boost) and the kart goes KABOOM in a cartoon puff
// of smoke, wheels flying; Jinu blinks out of the soot, unhurt, and a new kart drops back on the road.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { addPoints } from '../points.js';
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, turnTo, clamp } from '../kit/kit.js';
import { buildTown, makeSchool, makeBedroom } from './town.js';
import { makeKart } from './kart.js';
import { WEAR, dress, teeShirt, jeans, shorts, socks, sneakers, toast } from './clothes.js';
import { coarse } from '../stage.js';
import { starSpots, stars, STAR_GOAL, GRAB } from './extras.js';


level({
  n: 4,
  intro: 'Jinu is up! Get dressed (careful, clothes go on backwards), eat some toast, then hop in the neighbour\'s car and race to school.',
  how: ['Drag on the left (or WASD / arrows) to walk and to steer.', 'Pick things up by walking into them. If something is on backwards, tap <b>A</b> to flip it.', 'Then race to Lantern Hill School! You drive: push up (W / ↑) for gas, pull down (S / ↓) to brake and back up, left and right to steer. Hold <b>DRIFT</b> (Shift) while turning, let go for a spark boost. Drive through gift boxes 🎁 and tap <b>A</b> (Space) to use what you got. The finish line is the school gate!', 'Crash into a house, a tree or a sign and your kart goes KABOOM! A new one drops in, but it costs you a little time.', `🌟 Drive through the gold stars on the road (${STAR_GOAL} for a star).`, '🦏 Rhino is hiding in the bedroom. Find him and he rides along!'],
  a: 'A',
  b: 'DRIFT',
  setup(k) {
    const { scene, camera, input } = k;
    // -- the bedroom, seen from above --
    scene.add(makeBedroom());
    const door = box(0.12, 1.1, 2, '#8a5a3a', [6, 0.55, 0], { rough: 0.5 });
    scene.add(door);
    // the neighbour's kart in the driveway
    const car = makeKart('#d94f3d'); car.scale.setScalar(1.6); car.position.set(17, 0, 0); car.rotation.y = Math.PI / 2;
    scene.add(car);
    // Jinu's clothes, laid out round the room: two tees and two bottoms to choose from, socks,
    // sneakers, and toast. He starts in his pyjamas and wears what he picks up.
    const things = [
      { id: 'shirt', label: 'dino tee 🦖', key: 'dino', obj: teeShirt('#3f8a55', 'dino', '#f2e8c8'), at: [2.5, 0.83, -4, 0.15], wear: { top: WEAR.tee('#3f8a55') }, flip: true },
      { id: 'shirt', label: 'rocket tee 🚀', key: 'rocket', obj: teeShirt('#2f4a7a', 'rocket', '#ffd23f'), at: [-4.4, 0.62, -2.1, -0.2], wear: { top: WEAR.tee('#2f4a7a') }, flip: true },
      { id: 'pants', label: 'jeans 👖', key: 'jeans', obj: jeans(), at: [-2.2, 0.13, 1.2, 0.5], wear: { bottom: WEAR.jeans() }, flip: true },
      { id: 'pants', label: 'red shorts 🩳', key: 'shorts', obj: shorts('#c94a4a'), at: [2.4, 0.13, 1.3, -0.4], wear: { bottom: WEAR.shorts('#c94a4a'), shorts: true }, flip: true },
      { id: 'socks', label: 'socks 🧦', obj: socks(), at: [-3.5, 0.13, 3.0, 0.3], wear: { feet: 'socks' }, flip: true },
      { id: 'shoes', label: 'sneakers 👟', obj: sneakers('#f2b632'), at: [4.9, 0.1, 2.2, -1.2], wear: { feet: 'sneakers', shoe: WEAR.sneaker('#f2b632') }, flip: false },
      { id: 'toast', label: 'toast 🍞', obj: toast(), at: [-1, 0.73, 3, 0], flip: false },
    ];
    const NEED = new Set(things.map((th) => th.id)).size;
    const KINDS = { shirt: 'a tee 👕', pants: 'jeans or shorts 👖', socks: 'socks 🧦', shoes: 'sneakers 👟', toast: 'toast 🍞' };
    for (const th of things) { const [x, y, z, ry] = th.at; th.obj.position.set(x, y, z); th.obj.rotation.y = ry; th.obj.scale.multiplyScalar(1.5); scene.add(th.obj); }
    const jinu = cast.jinu();
    jinu.scale.setScalar(1.25);
    scene.add(jinu);
    // Rhino, peeking out from a corner of the bedroom; picked up, he rides along in the kart
    const rhino = cast.rhino();
    rhino.scale.setScalar(2);
    rhino.position.set(5.0, 0, -3.5); rhino.rotation.y = -0.8;
    scene.add(rhino);
    let rhinoWith = false;

    // -- the road to school: a winding street from the neighbour's driveway to the school gate --
    const ROAD_W = 9;
    const curve = new THREE.CatmullRomCurve3([
      [100, 0], [100, -40], [112, -70], [135, -82], [150, -110], [140, -140], [118, -158], [110, -190], [124, -222], [146, -236], [152, -265],
      [170, -298], [200, -310], [225, -290], [240, -255], [265, -240], [290, -260], [296, -300], [276, -335], [250, -352], [236, -386], [252, -420],
    ].map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const ROAD_LEN = curve.getLength();
    const NS = 1200;
    const samples = curve.getSpacedPoints(NS);
    const roadAt = (u, off = 0) => { const pt = curve.getPointAt(u), tan = curve.getTangentAt(u); return pt.add(new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(off)); };
    const side = new THREE.Vector3();
    // trees and little houses along the way (solid: crash into one and the kart goes KABOOM)
    const obstacles = [], spots = [];
    for (let i = 0; i < 54; i++) {
      const u = i / 54, pt = curve.getPointAt(u), tan = curve.getTangentAt(u);
      side.set(-tan.z, 0, tan.x).normalize();
      const isHouse = i % 3 === 0;
      const sgn = i % 2 ? 1 : -1, d = isHouse ? ROAD_W / 2 + 6 : ROAD_W / 2 + 4 + (i % 3) * 2;
      const x = pt.x + side.x * sgn * d, z = pt.z + side.z * sgn * d;
      if (samples.some((q) => (q.x - x) ** 2 + (q.z - z) ** 2 < (isHouse ? ROAD_W / 2 + 5.6 : ROAD_W / 2 + 3.2) ** 2)) continue;
      obstacles.push({ x, z, r: isHouse ? 2.7 : 0.45 });
      spots.push({ kind: isHouse ? 'house' : 'tree', x, z, i, face: Math.atan2(-side.x * sgn, -side.z * sgn) });
    }
    // the school at the end of the road, with the finish line at its gate
    const end = curve.getPointAt(1), endTan = curve.getTangentAt(1);
    const sign = textPlane('LANTERN HILL SCHOOL', { w: 9, h: 1.2, bg: '#1f3a5a', fg: '#ffe7a8', px: 512, font: 'bold 84px Georgia, serif' });
    const school = makeSchool(ROAD_W, sign);
    const banner = textPlane('FINISH', { w: ROAD_W + 1, h: 0.8, bg: '#ffffff', fg: '#d94f3d' }); banner.position.set(0, 2.2, 0); school.add(banner);
    school.add(box(ROAD_W, 0.03, 0.8, '#ffffff', [0, 0.05, 0], { shadow: false }));
    school.position.copy(end);
    school.rotation.y = Math.atan2(endTan.x, endTan.z) + Math.PI;
    scene.add(school);
    // a made-up street sign at the start of the road
    const st = textPlane('KITE ST', { w: 2.4, h: 0.6, bg: '#2f7d4f', fg: '#ffffff' });
    const s0 = curve.getPointAt(0.01), sn = curve.getTangentAt(0.01);
    st.position.set(s0.x - sn.z * (ROAD_W / 2 + 1), 2.6, s0.z + sn.x * (ROAD_W / 2 + 1)); st.rotation.y = Math.atan2(sn.x, sn.z) + Math.PI / 2;
    scene.add(st, cyl(0.06, 0.06, 2.6, '#7a8088', [st.position.x, 1.3, st.position.z], { metal: 0.7, rough: 0.35 }));
    // the street, kerbs, pavements, houses, trees and grass, under the shared sky and sun
    const town = buildTown({ scene, renderer: k.stage.renderer, curve, samples, ROAD_W, spots });
    town.setQuality(k.stage.quality);
    // made-up street signs along the way
    [['MAPLE AVE', 0.14], ['PUDDLE LN', 0.28], ['ACORN WAY', 0.42], ['BIRCH RD', 0.56], ['KITE HILL', 0.7], ['LANTERN LN', 0.86]].forEach(([name, u]) => {
      const pt = curve.getPointAt(u), tan = curve.getTangentAt(u);
      const sg = textPlane(name, { w: 2.6, h: 0.6, bg: '#2f7d4f', fg: '#ffffff' });
      sg.position.set(pt.x + tan.z * (ROAD_W / 2 + 1), 2.6, pt.z - tan.x * (ROAD_W / 2 + 1)); sg.rotation.y = Math.atan2(tan.x, tan.z) + Math.PI / 2;
      scene.add(sg, cyl(0.06, 0.06, 2.6, '#7a8088', [sg.position.x, 1.3, sg.position.z], { metal: 0.7, rough: 0.35 }));
      obstacles.push({ x: sg.position.x, z: sg.position.z, r: 0.25 });
    });
    // gift boxes in rows across the road; drive through one to get a random item
    const GIFT_ROWS = [0.07, 0.17, 0.27, 0.37, 0.47, 0.57, 0.67, 0.77, 0.87, 0.94];
    const gifts = new THREE.InstancedMesh(new THREE.BoxGeometry(0.9, 0.9, 0.9), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35, emissive: '#552266', emissiveIntensity: 0.15 }), GIFT_ROWS.length * 3);
    const giftList = [];
    const gcols = ['#ff6fae', '#5fd0ff', '#ffd23f'];
    GIFT_ROWS.forEach((u, r) => [-2.8, 0, 2.8].forEach((off, j) => {
      giftList.push({ pos: roadAt(u, off), back: 0 });
      gifts.setColorAt(r * 3 + j, new THREE.Color(gcols[j]));
    }));
    scene.add(gifts);
    // gold ribbons and a bow on each gift box (the same spin as the boxes)
    const ribbonGeo = (() => {
      const parts = [new THREE.BoxGeometry(0.95, 0.95, 0.16), new THREE.BoxGeometry(0.16, 0.95, 0.95), new THREE.TorusGeometry(0.13, 0.045, 8, 16)];
      parts[2].translate(0, 0.5, 0);
      const pos = [], nor = [], idx = []; let off = 0;
      for (const p of parts) {
        const q = p.index ? p : p.toNonIndexed();
        pos.push(...q.attributes.position.array); nor.push(...q.attributes.normal.array);
        if (q.index) idx.push(...Array.from(q.index.array, (v) => v + off)); off += q.attributes.position.count;
      }
      const g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g2.setIndex(idx);
      return g2;
    })();
    const ribbons = new THREE.InstancedMesh(ribbonGeo, new THREE.MeshStandardMaterial({ color: '#f2c94c', roughness: 0.3, metalness: 0.6 }), GIFT_ROWS.length * 3);
    scene.add(ribbons);
    // lines of gold stars to collect along the road
    const STARS = starSpots(GIFT_ROWS, ROAD_W).map(({ u, off }) => ({ pos: roadAt(u, off), got: false }));
    const starShape = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 - Math.PI / 2, r = i % 2 ? 0.22 : 0.5; starShape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, -Math.sin(a) * r); }
    const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.12, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1 });
    starGeo.center();
    const roadStars = new THREE.InstancedMesh(starGeo, new THREE.MeshStandardMaterial({ color: '#ffd23f', roughness: 0.3, metalness: 0.4, emissive: '#c98a00', emissiveIntensity: 0.35 }), STARS.length);
    scene.add(roadStars);
    let starsGot = 0;
    const giftM = new THREE.Matrix4(), giftQ = new THREE.Quaternion(), giftS = new THREE.Vector3(), giftE = new THREE.Euler(), giftP = new THREE.Vector3();
    // drift sparks behind the back wheels
    const sparkM = new THREE.MeshBasicMaterial({ color: '#5fd0ff' });
    const sparks = [-0.6, 0.6].map((x) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 6), sparkM); b.position.set(x, 0.2, -0.95); b.visible = false; return b; });
    // a thrown bouncy ball
    const shot = ball(0.4, mat('#ff4a4a', { rough: 0.15 }), [0, -10, 0]); shot.visible = false; scene.add(shot);
    const ITEMS = { juice: '🧃 Juice box', ball: '🔴 Bouncy ball', star: '⭐ Yellowy dash', shield: '🫧 Bubble shield', cloud: '😴 Sleepy cloud' };
    // the bubble around the kart while the shield is on
    const bubble = new THREE.Mesh(new THREE.SphereGeometry(1.4, 20, 14), new THREE.MeshStandardMaterial({ color: '#7fd8ff', transparent: true, opacity: 0.3, roughness: 0.1, emissive: '#3aa0d0', emissiveIntensity: 0.3 }));
    bubble.position.y = 0.6; bubble.visible = false;
    // the prize for finding all of Level 1's marbles: a golden kart, a little faster, with a juice box to start
    let golden = (k.memory.l1_marbles ?? 0) >= 18;
    try { golden ||= localStorage.getItem('odyssey-golden-kart') === '1'; } catch { /* fine */ }
    // Jinu drives: the detailed model on computers, the light one on phones and at Low
    const rich = !coarse && k.stage.qName !== 'low';
    const driver = rich ? cast.jinu() : cast.kid('#5f8a56', { pants: '#4f4a62', shoes: '#d9b44a', style: 'jinu' });
    const kart = makeKart(golden ? '#f2c230' : '#d94f3d', driver, { gold: golden });
    // put on a piece of clothing (on Jinu in the room and on Jinu in the kart)
    const PYJAMAS = { top: WEAR.pyjamas(), bottom: WEAR.pyjamas(), feet: 'bare' };
    function wear(th) {
      if (!th.wear) return;
      const look = { ...th.wear };
      if (look.feet === 'socks' && got.has('shoes')) delete look.feet;       // socks go under the sneakers
      dress(jinu, look); dress(driver, look);
      // later levels dress Jinu the same way
      const outfit = { ...(k.memory.jinu_outfit || {}) };
      if (th.key) outfit[th.id] = th.key;
      k.memory.jinu_outfit = outfit;
      k.remember({ jinu_outfit: outfit });
    }
    sparks.forEach((b) => kart.add(b));
    kart.add(bubble);
    const head = driver.userData.head.children[0];
    const skin = head.material, soot = mat('#4a4440');
    // KABOOM: a flash, puffs of smoke and the kart's parts flying (all made once, reused)
    const flashM = new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true });
    const flash = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 12), flashM); flash.visible = false; scene.add(flash);
    const puffGeo = new THREE.IcosahedronGeometry(0.6, 2);
    const puffs = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(puffGeo, new THREE.MeshStandardMaterial({ color: i % 3 ? '#5a5652' : '#7a7470', roughness: 1, transparent: true, depthWrite: false, emissive: '#ff7a1a', emissiveIntensity: 2 })); m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), s: 0.6 + (i % 4) * 0.2 }; });
    // the fireball inside the flash, a ring that rushes out along the ground, and a sooty mark left behind
    const fireM = new THREE.MeshBasicMaterial({ color: '#ff8a2a', transparent: true, depthWrite: false });
    const fire = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 2), fireM); fire.visible = false; scene.add(fire);
    const shockM = new THREE.MeshBasicMaterial({ color: '#fff0c0', transparent: true, depthWrite: false });
    const shock = new THREE.Mesh(new THREE.TorusGeometry(1, 0.08, 6, 40), shockM); shock.rotation.x = -Math.PI / 2; shock.visible = false; scene.add(shock);
    const scorchM = new THREE.MeshBasicMaterial({ color: '#141210', transparent: true, depthWrite: false });
    const scorch = new THREE.Mesh(new THREE.CircleGeometry(2.2, 24), scorchM); scorch.rotation.x = -Math.PI / 2; scorch.visible = false; scene.add(scorch);
    let scorchT = 0;
    const parts = [
      ...[0, 1, 2, 3].map(() => { const w = cyl(0.22, 0.22, 0.2, '#1d1d1f', [0, 0, 0]); w.rotation.z = Math.PI / 2; return w; }),
      box(1.1, 0.35, 0.9, '#d94f3d', [0, 0, 0]), box(1.1, 0.35, 0.9, '#d94f3d', [0, 0, 0]), box(0.8, 0.4, 0.6, '#2a2d38', [0, 0, 0]),
    ].map((m) => { m.visible = false; scene.add(m); return { m, v: new THREE.Vector3(), s: new THREE.Vector3() }; });

    const rivals = [['#3d7fd9', '#e07a5f'], ['#2fae6a', '#9a8fd0']].map(([c, shirt]) => { const g = makeKart(c, cast.kid(shirt, { hair: '#3a2a1a' })); scene.add(g); return g; });
    scene.add(kart);

    let phase, got, flipping, kv, kyaw, prog, boostT, riv, raceT, drift, driftT, item, shotS, starT, bumpCd, boomT, sootT, booms, shield, cloudT;
    // where along the road a point is (0 at the start, NS at the school gate), searching near the last answer
    const nearest = (p, from) => {
      let best = from, bd = 1e9;
      for (let i = Math.max(0, from - 30); i <= Math.min(NS, from + 30); i++) { const d = (samples[i].x - p.x) ** 2 + (samples[i].z - p.z) ** 2; if (d < bd) { bd = d; best = i; } }
      return { i: best, off: Math.sqrt(bd) };
    };

    const go2 = (r) => (r.done ? 0 : r.speed);
    let camD = 1;                        // how far back the race camera sits (1 = normal; ?shots can change it)
    function reset() {
      phase = 'room'; got = new Set(); flipping = null;
      jinu.position.set(-2.4, 0, -0.3); jinu.visible = true; jinu.rotation.y = 0;
      for (const th of things) th.obj.visible = true;
      dress(jinu, PYJAMAS); dress(driver, PYJAMAS);
      door.visible = true;
      rhinoWith = false; rhino.visible = true; scene.add(rhino); rhino.position.set(5.0, 0, -3.5); rhino.rotation.set(0, -0.8, 0); rhino.scale.setScalar(2);
      kart.visible = false; rivals.forEach((r) => { r.visible = false; });
      if (input.bBtn) input.bBtn.style.visibility = 'hidden';
      endBoom();
      k.goal('Get dressed: pick a tee, jeans or shorts, socks and sneakers. Then toast!');
      k.score(`0 / ${NEED}`);
    }
    function boom() {
      if (shield) {
        shield = false; bubble.visible = false; kv = -4; bumpCd = 1; k.play('boing'); k.big('POP! 🫧<small>The bubble saved your kart</small>', 1.2);
        return;
      }
      boomT = 2; booms++; kv = 0; drift = 0; driftT = 0;
      kart.visible = false;
      const c = kart.position;
      flash.visible = true; flash.position.set(c.x, 0.8, c.z); flash.scale.setScalar(0.3);
      fire.visible = true; fire.position.set(c.x, 0.9, c.z); fire.scale.setScalar(0.4);
      shock.visible = true; shock.position.set(c.x, 0.12, c.z); shock.scale.setScalar(0.5);
      scorch.visible = true; scorch.position.set(c.x, 0.045, c.z); scorchT = 8;
      puffs.forEach((p, i) => { p.m.visible = true; p.m.position.set(c.x, 0.6, c.z); p.m.scale.setScalar(0.4); p.m.material.opacity = 0.9; p.m.material.emissiveIntensity = 2; const a = i / puffs.length * Math.PI * 2; p.v.set(Math.cos(a) * (1.8 + (i % 2)), 1.4 + (i % 3) * 0.7, Math.sin(a) * (1.8 + (i % 2))); p.m.rotation.set(i, i * 2, 0); });
      parts.forEach((p, i) => { p.m.visible = true; p.m.position.set(c.x, 0.5, c.z); const a = i * 2.1; p.v.set(Math.cos(a) * 4, 7 + (i % 3) * 2, Math.sin(a) * 4); p.s.set(Math.random() * 8, Math.random() * 8, Math.random() * 8); });
      k.play('boom'); k.big('KABOOM! 💥', 1.4);
    }
    function endBoom() {
      flash.visible = false; fire.visible = false; shock.visible = false; puffs.forEach((p) => { p.m.visible = false; }); parts.forEach((p) => { p.m.visible = false; });
    }
    function respawn() {
      endBoom();
      const u = Math.max(0.004, prog / NS - 0.01);
      kart.position.copy(roadAt(u)); const tn = curve.getTangentAt(u); kyaw = Math.atan2(tn.x, tn.z) - Math.PI;
      kart.rotation.set(0, kyaw + Math.PI, 0);
      kart.visible = true; sootT = 3; head.material = soot; bumpCd = 1.5;
      k.say(booms === 1 ? 'Jinu blinks out of the smoke, all sooty. *cough* "Whoa… cool! New kart!"' : 'Jinu blinks. *cough cough* "Again!" A new kart drops in.', 2.6);
    }
    function startRace() {
      phase = 'race'; jinu.visible = false;
      kart.visible = true; kv = 0; boostT = 0; prog = 0; raceT = 0; drift = 0; driftT = 0; item = golden ? 'juice' : null; shotS = null; starT = 0;
      if (input.bBtn) input.bBtn.style.visibility = '';
      bumpCd = 0; boomT = 0; sootT = 0; booms = 0; shield = false; cloudT = 0; bubble.visible = false; endBoom();
      for (const g of giftList) g.back = 0;
      for (const st2 of STARS) st2.got = false;
      starsGot = 0;
      if (rhinoWith) { kart.add(rhino); rhino.position.set(0, 0.55, -0.75); rhino.rotation.set(0, 0, 0); rhino.scale.setScalar(0.75); rhino.visible = true; }
      shot.visible = false;
      kart.position.copy(roadAt(0.004));
      const t0 = curve.getTangentAt(0); kyaw = Math.atan2(t0.x, t0.z) - Math.PI;
      riv = rivals.map((r, i) => { r.visible = true; return { obj: r, d: 8 + i * 5, off: i ? -1.8 : 1.8, speed: 11 + i * 0.5, done: false, spin: 0, wob: i * 2 }; });
      k.goal('Race to Lantern Hill School! 🏫');
      k.score(null);
      k.big('3, 2, 1… GO!');
      if (golden) k.say('🏆 The Golden Marble Kart! A prize for finding all the marbles. A bit faster, with a juice box to start.', 3.5);
      k.play('honk');
    }

    return {
      reset, startRace,
      camDist: (d) => { camD = d; },
      // ?shots: pick things up by label, as if Jinu walked into them and flipped them
      dressUp: (...labels) => { for (const th of things) if (labels.some((l) => th.label.startsWith(l))) { th.obj.visible = false; got.add(th.id); wear(th); } k.score(`${got.size} / ${NEED}`); },
      crashTest: () => { const o = obstacles.find((q) => q.r > 2); kart.position.set(o.x + 4, 0, o.z); kyaw = -1.5 * Math.PI; kv = 12; },
      dbg: () => ({ prog, kv: Math.round(kv * 10) / 10, d: riv?.map((r) => Math.round(r.d)), my: Math.round(prog / NS * ROAD_LEN), want: (() => { const aim = samples[Math.min(NS, prog + 20)]; const w = Math.atan2(aim.x - kart.position.x, aim.z - kart.position.z) - Math.PI - kyaw; return Math.atan2(Math.sin(w), Math.cos(w)); })(), boomT }),
      update(dt, t, mode) {
        const run = mode === 'play';
        town.setQuality(k.stage.quality);
        town.animate(t);
        if (scorchT > 0) { scorchT -= dt; scorchM.opacity = Math.min(0.55, scorchT * 0.15); scorch.visible = scorchT > 0; }
        const fl = school.userData.flag; fl.rotation.y = Math.sin(t * 2.3) * 0.25; fl.scale.y = 1 + Math.sin(t * 3.1) * 0.05;
        gifts.visible = ribbons.visible = roadStars.visible = phase !== 'room';
        if (phase === 'room') {
          town.follow(jinu.position.x, jinu.position.z);
          let moving = false;
          if (run && !flipping) {
            const vx = input.x, vz = input.y, sp = Math.hypot(vx, vz);
            if (sp > 0.1) {
              moving = true;
              const nx = clamp(jinu.position.x + vx * 3 * dt, -5.6, got.size === NEED ? 20 : 5.6), nz = clamp(jinu.position.z + vz * 3 * dt, -4.1, 4.1);
              jinu.position.set(nx, 0, nz);
              turnTo(jinu, Math.atan2(vx, vz), dt);
            }
            for (const th of things) {
              if (!flipping && th.obj.visible && Math.hypot(th.obj.position.x - jinu.position.x, th.obj.position.z - jinu.position.z) < 0.9) {
                th.obj.visible = false; k.play('pick');
                // the other choice of the same kind goes back in the drawer
                for (const o of things) if (o !== th && o.id === th.id) o.obj.visible = false;
                if (th.flip) { flipping = th; k.say(`The ${th.label}! Oops, it went on backwards. Tap <b>A</b> to flip it!`, 4); input.clear(); }
                else if (th.id === 'toast') { got.add(th.id); k.say('Crunch crunch. Yum!', 1.6); k.play('deliver'); }
                else { got.add(th.id); wear(th); k.say(`The ${th.label} go on. Looking good!`, 1.8); k.play('pack'); }
                k.score(`${got.size} / ${NEED}`);
              }
            }
            if (!rhinoWith && rhino.visible && Math.hypot(rhino.position.x - jinu.position.x, rhino.position.z - jinu.position.z) < 1) {
              rhinoWith = true; rhino.visible = false; k.play('rhino'); k.say('🦏 Rhino! "Snort!" He wants to come to school too.', 2);
            }
            if (got.size === NEED && door.visible) { door.visible = false; k.goal('Out the door to the neighbour\'s car!'); k.say('All dressed! Now to the car.', 2); }
            if (got.size === NEED && jinu.position.x > 15.5) startRace();
          }
          if (run && flipping) {
            jinu.rotation.y += dt * 8;
            if (input.pressA()) { got.add(flipping.id); wear(flipping); k.play('pack'); k.say(`The ${flipping.label} is on the right way. ✔`, 1.4); flipping = null; jinu.rotation.y = 0; k.score(`${got.size} / ${NEED}`); }
          }
          if (got.size < NEED) {
            const left = [...new Set(things.filter((th) => !got.has(th.id) && th.obj.visible).map((th) => th.id))].map((id) => KINDS[id]);
            if (run && left.length) k.goal(`Find: ${left.join(', ')}`);
          }
          animateKid(jinu, dt, moving, null, t);
          const p = jinu.position;
          const portrait = camera.aspect < 1, cx = portrait ? clamp(p.x, -3, 16) : clamp(p.x, -1, 14) * 0.7;
          camera.position.set(cx, portrait ? 17 : 11, p.z * 0.4 + (portrait ? 9 : 8));
          camera.lookAt(cx, 0, p.z * 0.4);
        } else {
          if (run) {
            raceT += dt;
            const near = nearest(kart.position, prog);
            prog = near.i;
            const off = near.off > ROAD_W / 2;
            // KABOOM: the parts fly, the smoke spreads, then a new kart drops in
            if (boomT > 0) {
              boomT -= dt;
              const f = 1 - boomT / 2;
              flash.scale.setScalar(0.3 + Math.min(1, f * 5) * 2.6); flashM.opacity = Math.max(0, 1 - f * 4); flash.visible = flashM.opacity > 0;
              fire.scale.setScalar(0.4 + Math.min(1, f * 3) * 2.0); fireM.opacity = Math.max(0, 0.95 - f * 1.8); fire.visible = fireM.opacity > 0;
              fireM.color.setRGB(1, 0.55 - f * 0.4, 0.15 - f * 0.1);
              shock.scale.setScalar(0.5 + f * 9); shockM.opacity = Math.max(0, 0.8 - f * 2); shock.visible = shockM.opacity > 0;
              puffs.forEach((p) => {
                p.m.position.addScaledVector(p.v, dt); p.v.multiplyScalar(1 - dt * 1.5); p.v.y += dt * 0.6;
                p.m.scale.setScalar(0.4 + f * 1.8 * p.s); p.m.material.opacity = Math.max(0, 0.9 * (1 - f));
                p.m.material.emissiveIntensity = Math.max(0, 2 - f * 6);              // glowing hot, then just smoke
              });
              parts.forEach((p) => {
                p.v.y -= 18 * dt; p.m.position.addScaledVector(p.v, dt);
                if (p.m.position.y < 0.2) { p.m.position.y = 0.2; p.v.y = Math.abs(p.v.y) * 0.35; p.v.x *= 0.6; p.v.z *= 0.6; }
                p.m.rotation.x += p.s.x * dt; p.m.rotation.y += p.s.y * dt; p.m.rotation.z += p.s.z * dt;
              });
              if (boomT <= 0) respawn();
            }
            if (sootT > 0) { sootT -= dt; if (sootT <= 0) head.material = skin; }
            bumpCd -= dt;
            const go = raceT > 1.2 && boomT <= 0;                           // 3, 2, 1… GO!
            // drifting: hold DRIFT while turning; the longer the drift, the bigger the spark boost on release
            const steer = input.x;
            if (input.bHeld && go && kv > 6 && (drift || Math.abs(steer) > 0.3)) {
              if (!drift) { drift = Math.sign(steer) || 1; driftT = 0; k.play('whoosh'); }
              driftT += dt;
            } else if (drift) {
              if (driftT > 0.7) { boostT = Math.max(boostT, driftT > 1.6 ? 1.2 : 0.7); k.play('whoosh'); k.big(driftT > 1.6 ? 'Super spark boost!' : 'Spark boost!', 0.7); }
              drift = 0; driftT = 0;
            }
            const sparkCol = driftT > 1.6 ? '#ff8a2a' : driftT > 0.7 ? '#5fd0ff' : null;
            if (sparkCol) sparkM.color.set(sparkCol);
            sparks.forEach((sp) => { sp.visible = !!(drift && sparkCol); sp.scale.setScalar(0.8 + Math.random() * 0.6); });
            boostT -= dt; starT -= dt; cloudT -= dt;
            // Jinu drives: up is gas, down is brake (and then reverse); nothing drives or steers for him
            const gas = go ? clamp(-input.y, -1, 1) : 0;
            const top = (off && starT <= 0 ? 4.5 : golden ? 12.8 : 12) + (boostT > 0 ? 7 : 0) + (starT > 0 ? 6 : 0);
            if (boostT > 0 || starT > 0) kv += (top - kv) * Math.min(1, dt * 3);                 // boosts push you along
            else if (gas > 0.15) kv += (top * gas - kv) * Math.min(1, dt * 1.6);
            else if (gas < -0.15) kv = Math.max(-4, kv - dt * (kv > 0 ? 16 : 5) * -gas);         // brake, then back up
            else kv *= Math.max(0, 1 - dt * 0.9);                                                  // rolling to a stop
            if (kv > top) kv += (top - kv) * Math.min(1, dt * 2);
            const turn = Math.min(1, Math.abs(kv) / 3 + 0.25) * Math.sign(kv || 1);
            if (drift) kyaw -= (drift * 1.6 + steer * 1.1) * dt;
            else kyaw -= steer * dt * 2.2 * turn;
            kart.rotation.y = kyaw + Math.PI - drift * 0.35;
            kart.rotation.z = drift * 0.06;
            kart.position.x += Math.sin(kyaw + Math.PI) * kv * dt;
            kart.position.z += Math.cos(kyaw + Math.PI) * kv * dt;
            // crashing into a house, a tree or a sign
            if (go) for (const o of obstacles) {
              const ox = kart.position.x - o.x, oz = kart.position.z - o.z, od = Math.hypot(ox, oz), rr = o.r + 0.7;
              if (od < rr) {
                if (kv > 3.5 && starT <= 0) { boom(); break; }
                kart.position.x = o.x + ox / od * rr; kart.position.z = o.z + oz / od * rr;   // just nudged aside when slow or dashing
              }
            }
            // gift boxes
            const myD = prog / NS * ROAD_LEN;
            for (const g of giftList) {
              if (g.back > 0) { g.back -= dt; continue; }
              if ((g.pos.x - kart.position.x) ** 2 + (g.pos.z - kart.position.z) ** 2 < 1.6) {
                g.back = 3;
                if (!item) {
                  const ahead = riv.filter((r) => r.d > myD).length;
                  const pool = ahead === 2 ? ['star', 'star', 'juice', 'cloud', 'shield'] : ahead === 1 ? ['juice', 'ball', 'star', 'cloud', 'shield'] : ['juice', 'ball', 'shield', 'cloud'];
                  item = pool[Math.floor(Math.random() * pool.length)];
                  k.play('pick'); k.say(`Got: ${ITEMS[item]}! Tap <b>A</b> to use it.`, 2);
                }
              }
            }
            // gold stars on the road
            STARS.forEach((st2) => {
              if (st2.got || (st2.pos.x - kart.position.x) ** 2 + (st2.pos.z - kart.position.z) ** 2 > GRAB * GRAB) return;
              st2.got = true; starsGot++; k.play('pick');
              if (starsGot === STAR_GOAL) { k.play('star'); k.big(`🌟 ${STAR_GOAL} stars!`, 1); }
            });
            if (!go) input.pressA();
            if (input.pressA() && item && go) {
              if (item === 'juice') { boostT = 1.6; k.big('Juice box boost! 🧃', 0.8); k.play('whoosh'); }
              if (item === 'star') { starT = 2.2; k.big('Yellowy dash! ⭐<small>Super fast, and nothing can stop you</small>', 0.9); k.play('star'); }
              if (item === 'shield') { shield = true; bubble.visible = true; k.big('Bubble shield! 🫧<small>It saves you from one crash</small>', 1); k.play('pop'); }
              if (item === 'cloud') { cloudT = 4; k.big('Sleepy cloud! 😴<small>The other karts slow down</small>', 1); k.play('whoosh'); }
              if (item === 'ball') {
                const tgt = riv.filter((r) => r.d > myD && r.d - myD < 70 && !r.done).sort((x, y) => x.d - y.d)[0];
                shotS = { tgt, t: 0, from: kart.position.clone() };
                shot.visible = true; k.play('punch');
              }
              item = null;
            }
            if (shotS) {
              shotS.t += dt;
              if (shotS.tgt) {
                const f = Math.min(1, shotS.t / 0.8);
                shot.position.lerpVectors(shotS.from, shotS.tgt.obj.position, f); shot.position.y = 0.5 + Math.abs(Math.sin(f * Math.PI * 3)) * 1.2;
                if (f >= 1) { shotS.tgt.spin = 1.5; k.play('hit'); k.say('Boing! A rival spins out.', 1.4); shotS = null; shot.visible = false; }
              } else {
                shot.position.set(shotS.from.x + Math.sin(kyaw + Math.PI) * shotS.t * 25, 0.5 + Math.abs(Math.sin(shotS.t * 9)) * 1.2, shotS.from.z + Math.cos(kyaw + Math.PI) * shotS.t * 25);
                if (shotS.t > 1.2) { shotS = null; shot.visible = false; }
              }
            }
            for (const r of riv) {
              // rivals keep it close: faster when behind Jinu, a bit slower when far ahead
              const sp = r.speed + clamp(-(r.d - myD) * 0.05, -2.5, 1.5);
              if (r.spin > 0) { r.spin -= dt; r.obj.rotation.y += dt * 12; }
              if (go && !r.done) r.d += (r.spin > 0 ? 2 : sp * (cloudT > 0 ? 0.55 : 1)) * dt;
              if (r.d >= ROAD_LEN) { r.d = ROAD_LEN; r.done = true; }
              r.wob += dt * 0.7;
              const u = r.d / ROAD_LEN, o = r.off + Math.sin(r.wob) * 1.2;
              const pt = roadAt(Math.min(1, u), o), q = roadAt(Math.min(1, u + 0.002), o);
              r.obj.position.copy(pt);
              if (!r.done && r.spin <= 0) r.obj.rotation.y = Math.atan2(q.x - pt.x, q.z - pt.z);
              // bumping: karts push apart, and a Yellowy dash knocks rivals spinning
              const dx = kart.position.x - pt.x, dz = kart.position.z - pt.z, dd = Math.hypot(dx, dz);
              if (dd < 1.5 && dd > 0.01 && go) {
                if (starT > 0 && r.spin <= 0) { r.spin = 1.2; k.play('hit'); }
                // ramming a rival at full boost is a crash too
                if (starT <= 0 && kv > 15 && bumpCd <= 0) boom();
                kart.position.x += dx / dd * (1.5 - dd); kart.position.z += dz / dd * (1.5 - dd);
                if (starT <= 0) kv *= 0.85;
              }
            }
            const place = 1 + riv.filter((r) => r.d > myD).length;
            k.goal(`Race to Lantern Hill School! 🏫 ${Math.round(prog / NS * 100)}% · ${['1st', '2nd', '3rd'][place - 1]}`);
            // the finish line is at the school gate
            if (prog >= NS - 2) {
              const finalPlace = 1 + riv.filter((r) => r.done).length;
              const st = stars({ place: finalPlace, got: starsGot });
              k.remember({ level4: { place: finalPlace, stars: st, gold: starsGot, rhino: rhinoWith } });
              addPoints([1000, 500, 250][finalPlace - 1], ['1st place!', '2nd place!', '3rd place!'][finalPlace - 1]);
              k.win(`${finalPlace === 1 ? 'Jinu races through the Lantern Hill gate first! 🏆' : `Jinu makes it to the school gate, place ${finalPlace}. Vroom!`}${rhinoWith ? ' Rhino snorts happily in the back.' : ''}<br>🌟 Gold stars: ${starsGot} of ${STARS.length}<br><span style="font-size:30px">${'★'.repeat(st)}${'☆'.repeat(3 - st)}</span>`, 'Made it to school!');
            }
            k.score(`🌟 ${starsGot} · ${item ? `${ITEMS[item]} · tap A` : '🎁 —'}`);
          }
          // spinning gift boxes
          giftList.forEach((g, i) => {
            giftE.set(0.4, t * 1.5 + i, 0); giftQ.setFromEuler(giftE);
            giftS.setScalar(g.back > 0 ? 0.001 : 1);
            giftP.set(g.pos.x, 0.8 + Math.sin(t * 2 + i) * 0.15, g.pos.z);
            gifts.setMatrixAt(i, giftM.compose(giftP, giftQ, giftS));
            ribbons.setMatrixAt(i, giftM);
          });
          gifts.instanceMatrix.needsUpdate = true;
          STARS.forEach((st2, i) => {
            giftE.set(0, t * 3 + i * 0.4, 0); giftQ.setFromEuler(giftE);
            giftS.setScalar(st2.got ? 0.001 : 1);
            giftP.set(st2.pos.x, 0.9 + Math.sin(t * 3 + i) * 0.1, st2.pos.z);
            roadStars.setMatrixAt(i, giftM.compose(giftP, giftQ, giftS));
          });
          roadStars.instanceMatrix.needsUpdate = true;
          ribbons.instanceMatrix.needsUpdate = true;
          town.follow(kart.position.x, kart.position.z);
          kart.userData.sit(dt, t); kart.userData.roll(dt, kv);
          riv?.forEach((r) => { r.obj.userData.sit(dt, t); r.obj.userData.roll(dt, go2(r)); });
          const back = new THREE.Vector3(-Math.sin(kyaw + Math.PI) * 7 * camD, 4.5 * camD, -Math.cos(kyaw + Math.PI) * 7 * camD);
          camera.position.lerp(kart.position.clone().add(back), Math.min(1, dt * 4));
          camera.lookAt(kart.position.x, 0.8, kart.position.z);
        }
        void ball;
      },
    };
  },
});
