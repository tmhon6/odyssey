// Level 4: Calypso, 7:30 am, Jinu's morning. First a top-down adventure: find his clothes (which go
// on backwards until he flips them) and his toast, then out to the neighbour's car. Then a kart race to
// school round a looping track.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, turnTo, clamp } from '../kit/kit.js';

const TRACK = { x: 120, z: 0, rx: 20, rz: 11, w: 6 };   // the race loop, an oval away from the house
const LAPS = 3;

level({
  n: 4,
  intro: 'Jinu is up! Get dressed (careful, clothes go on backwards), eat some toast, then hop in the neighbour\'s car and race to school.',
  how: ['Drag on the left (or WASD / arrows) to walk and to steer.', 'Pick things up by walking into them. If something is on backwards, tap <b>A</b> to flip it.', 'In the race, hold <b>A</b> for a boost when the bar is full.'],
  a: 'A',
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#bfdcf5', sun: 2.6, dir: [4, 14, 8], size: 40 });
    k.ground(400, 200, '#86b65a');
    // -- the bedroom, seen from above --
    scene.add(box(12, 0.1, 9, '#c79a6b', [0, 0.05, 0], { rough: 0.6 }));
    const wallM = '#efe1c8';
    scene.add(box(12, 1.2, 0.2, wallM, [0, 0.6, -4.5]), box(0.2, 1.2, 9, wallM, [-6, 0.6, 0]), box(12, 0.3, 0.2, wallM, [0, 0.15, 4.5]));
    scene.add(box(0.2, 1.2, 3.5, wallM, [6, 0.6, -2.75]), box(0.2, 1.2, 3.5, wallM, [6, 0.6, 2.75]));
    const door = box(0.12, 1.1, 2, '#8a5a3a', [6, 0.55, 0]);
    scene.add(door);
    scene.add(box(2.4, 0.5, 3.4, '#5e8ad0', [-4.4, 0.25, -2.4]), box(2.4, 0.2, 1, '#ffffff', [-4.4, 0.55, -3.6]));     // bed
    scene.add(box(1.6, 0.8, 0.8, '#a06a42', [2.5, 0.4, -4]));                                                           // dresser
    scene.add(box(1.6, 0.7, 1.2, '#d9b07a', [-1, 0.35, 3]));                                                            // little table
    // the driveway and the neighbour's car
    scene.add(box(14, 0.06, 5, '#9a9a96', [13, 0.03, 0], { rough: 0.9 }));
    const car = makeKart('#d94f3d', 1.6); car.position.set(17, 0, 0); car.rotation.y = Math.PI / 2;
    scene.add(car);
    const things = [
      { id: 'shirt', label: 'shirt 👕', obj: box(0.7, 0.08, 0.6, '#5f8a56', [2.5, 0.84, -4]), flip: true },
      { id: 'pants', label: 'pants 👖', obj: box(0.5, 0.08, 0.8, '#4f4a62', [-4.4, 0.55, -1.4]), flip: true },
      { id: 'socks', label: 'socks 🧦', obj: box(0.4, 0.1, 0.3, '#ff9ec7', [-3.5, 0.1, 2.8]), flip: true },
      { id: 'toast', label: 'toast 🍞', obj: box(0.45, 0.08, 0.45, '#d9a54a', [-1, 0.75, 3]), flip: false },
    ];
    for (const th of things) scene.add(th.obj);
    const jinu = cast.jinu();
    jinu.scale.setScalar(1.25);
    scene.add(jinu);

    // -- the race track --
    const ring = new THREE.Mesh(new THREE.RingGeometry(TRACK.rx - TRACK.w / 2, TRACK.rx + TRACK.w / 2, 120, 1), mat('#55575c', { rough: 0.9 }));
    // squash a circular ring into the oval
    const rp = ring.geometry.attributes.position;
    for (let i = 0; i < rp.count; i++) {
      const x = rp.getX(i), y = rp.getY(i), r = Math.hypot(x, y), a = Math.atan2(y, x), off = r - TRACK.rx;
      rp.setXY(i, Math.cos(a) * (TRACK.rx + off), -Math.sin(a) * (TRACK.rz + off));
    }
    const ix = ring.geometry.index.array;                      // mirrored, so turn the triangles back up
    for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]];
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(TRACK.x, 0.03, TRACK.z);
    ring.receiveShadow = true;
    scene.add(ring);
    for (let i = 0; i < 40; i++) {
      const a = i / 40 * Math.PI * 2;
      for (const side of [-1, 1]) {
        const c = cyl(0.04, 0.22, 0.5, i % 2 ? '#ff7b39' : '#ffffff', [TRACK.x + Math.cos(a) * (TRACK.rx + side * (TRACK.w / 2 + 0.4)), 0.25, TRACK.z + Math.sin(a) * (TRACK.rz + side * (TRACK.w / 2 + 0.4))], { shadow: false });
        scene.add(c);
      }
    }
    const finish = box(TRACK.w, 0.02, 0.8, '#ffffff', [TRACK.x + TRACK.rx, 0.05, TRACK.z], { shadow: false });
    scene.add(finish);
    const school = new THREE.Group();
    school.add(box(10, 5, 6, '#c9714f', [0, 2.5, 0]), box(10.4, 0.6, 6.4, '#7a3b2a', [0, 5.2, 0]));
    const sign = textPlane('SCHOOL', { w: 4, h: 1, bg: '#ffd23f' }); sign.position.set(0, 4, 3.05); school.add(sign);
    school.position.set(TRACK.x, 0, TRACK.z - 3); scene.add(school);
    const kart = makeKart('#d94f3d', 1);
    const rivals = ['#3d7fd9', '#ffd23f'].map((c) => { const g = makeKart(c, 1); scene.add(g); return g; });
    scene.add(kart);

    let phase, got, flipping, jv, kv, kyaw, lapA, laps, boost, boostT, riv, raceT;
    const ovalAt = (a, off = 0) => new THREE.Vector3(TRACK.x + Math.cos(a) * (TRACK.rx + off), 0, TRACK.z + Math.sin(a) * (TRACK.rz + off));
    const angleOf = (p) => Math.atan2((p.z - TRACK.z) / TRACK.rz, (p.x - TRACK.x) / TRACK.rx);
    const offOf = (p) => {
      const a = angleOf(p);
      const c = ovalAt(a);
      return Math.hypot(p.x - TRACK.x, p.z - TRACK.z) - Math.hypot(c.x - TRACK.x, c.z - TRACK.z);
    };

    function reset() {
      phase = 'room'; got = new Set(); flipping = null;
      jinu.position.set(-3.5, 0, -1); jinu.visible = true; jinu.rotation.y = 0;
      for (const th of things) th.obj.visible = true;
      door.visible = true;
      kart.visible = false; rivals.forEach((r) => { r.visible = false; });
      k.goal('Get dressed: shirt, pants, socks. Then toast!');
      k.score('0 / 4');
    }
    function startRace() {
      phase = 'race'; jinu.visible = false;
      kart.visible = true; kv = 0; kyaw = -Math.PI; boost = 0; boostT = 0; laps = 0; raceT = 0;
      const p = ovalAt(0.05); kart.position.copy(p); kart.rotation.y = 0;
      lapA = angleOf(p);
      riv = rivals.map((r, i) => { r.visible = true; return { obj: r, a: 0.12 + i * 0.07, off: i ? -1.5 : 1.5, speed: 0.5 + i * 0.04, laps: 0 }; });
      k.goal(`Race to school! Lap 1 of ${LAPS}`);
      k.score(null);
      k.big('3, 2, 1… GO!');
      k.play('honk');
    }

    return {
      reset, startRace,
      update(dt, t, mode) {
        const run = mode === 'play';
        if (phase === 'room') {
          let moving = false;
          if (run && !flipping) {
            const vx = input.x, vz = input.y, sp = Math.hypot(vx, vz);
            if (sp > 0.1) {
              moving = true;
              const nx = clamp(jinu.position.x + vx * 3 * dt, -5.6, got.size === 4 ? 20 : 5.6), nz = clamp(jinu.position.z + vz * 3 * dt, -4.1, 4.1);
              jinu.position.set(nx, 0, nz);
              turnTo(jinu, Math.atan2(vx, vz), dt);
            }
            for (const th of things) {
              if (th.obj.visible && Math.hypot(th.obj.position.x - jinu.position.x, th.obj.position.z - jinu.position.z) < 0.9) {
                th.obj.visible = false; k.play('pick');
                if (th.flip) { flipping = th; k.say(`Oops! The ${th.label} went on backwards. Tap <b>A</b> to flip it!`, 4); input.clear(); }
                else { got.add(th.id); k.say('Crunch crunch. Yum!', 1.6); k.play('deliver'); }
                k.score(`${got.size} / 4`);
              }
            }
            if (got.size === 4 && door.visible) { door.visible = false; k.goal('Out the door to the neighbour\'s car!'); k.say('All dressed! Now to the car.', 2); }
            if (got.size === 4 && jinu.position.x > 15.5) startRace();
          }
          if (run && flipping) {
            jinu.rotation.y += dt * 8;
            if (input.pressA()) { got.add(flipping.id); k.play('pack'); k.say(`The ${flipping.label} is on the right way. ✔`, 1.4); flipping = null; k.score(`${got.size} / 4`); }
          }
          if (got.size < 4) {
            const left = things.filter((th) => !got.has(th.id) && th.obj.visible).map((th) => th.label);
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
            const off = Math.abs(offOf(kart.position)) > TRACK.w / 2;
            boost = Math.min(1, boost + dt * 0.12);
            if (input.aHeld && boost >= 1) { boostT = 1.6; boost = 0; k.play('whoosh'); k.big('Boost!', 0.8); }
            boostT -= dt;
            const top = (off ? 4 : 11.5) + (boostT > 0 ? 6 : 0);
            kv += (top - kv) * Math.min(1, dt * 1.6);
            kyaw -= input.x * dt * 2.2;
            // a gentle hand on the wheel: when Jinu isn't steering, the kart follows the road
            if (Math.abs(input.x) < 0.1) {
              const a0 = angleOf(kart.position) + 0.25, aim = ovalAt(a0);
              let want = Math.atan2(aim.x - kart.position.x, aim.z - kart.position.z) - Math.PI - kyaw;
              want = Math.atan2(Math.sin(want), Math.cos(want));
              kyaw += want * Math.min(1, dt * 0.6);
            }
            kart.rotation.y = kyaw + Math.PI;
            kart.position.x += Math.sin(kyaw + Math.PI) * kv * dt;
            kart.position.z += Math.cos(kyaw + Math.PI) * kv * dt;
            // laps: count when the angle passes the finish line going round
            const a = angleOf(kart.position);
            if (lapA < 0 && a >= 0 && lapA > -1) {
              laps++;
              if (laps >= LAPS) {
                const place = 1 + riv.filter((r) => r.laps >= LAPS).length;
                k.remember({ level4: { place } });
                k.win(place === 1 ? 'Jinu wins the race to school! First place 🏆' : `Jinu makes it to school, place ${place}. Vroom!`, 'Made it to school!');
              } else { k.big(`Lap ${laps + 1}!`); k.play('star'); k.goal(`Race to school! Lap ${laps + 1} of ${LAPS}`); }
            }
            if (lapA > 0 && a < 0 && lapA < 1) laps--;      // backwards over the line
            lapA = a;
            for (const r of riv) {
              const before = r.a;
              r.a += r.speed * dt * (raceT < 1 ? 0 : 1);
              if (Math.floor(before / (Math.PI * 2)) < Math.floor(r.a / (Math.PI * 2))) r.laps++;
              const p = ovalAt(r.a, r.off), q = ovalAt(r.a + 0.02, r.off);
              r.obj.position.copy(p);
              r.obj.rotation.y = Math.atan2(q.x - p.x, q.z - p.z);
            }
            k.score(`Boost ${'▮'.repeat(Math.floor(boost * 5))}${'▯'.repeat(5 - Math.floor(boost * 5))}`);
          }
          const back = new THREE.Vector3(-Math.sin(kyaw + Math.PI) * 7, 4.5, -Math.cos(kyaw + Math.PI) * 7);
          camera.position.lerp(kart.position.clone().add(back), Math.min(1, dt * 4));
          camera.lookAt(kart.position.x, 0.8, kart.position.z);
        }
        void ball;
      },
    };
  },
});

function makeKart(color, s) {
  const g = new THREE.Group();
  g.add(box(1.1, 0.35, 1.8, color, [0, 0.35, 0], { rough: 0.35 }));
  g.add(box(0.8, 0.4, 0.6, '#2a2d38', [0, 0.65, -0.1]));
  for (const [x, z] of [[-0.6, 0.6], [0.6, 0.6], [-0.6, -0.6], [0.6, -0.6]]) {
    const w = cyl(0.22, 0.22, 0.2, '#1d1d1f', [x, 0.22, z]); w.rotation.z = Math.PI / 2; g.add(w);
  }
  g.add(ball(0.2, '#eabf9b', [0, 1.0, -0.1]));
  g.scale.setScalar(s);
  return g;
}
