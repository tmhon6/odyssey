// Level 5: Lotus Eaters, 9 am, nap time at kindergarten. A side-scrolling platformer over pillow
// hills: Jinu must stay awake and reach his drawing at the far end. Cozy pillows and the floating
// notes of a sleepy song make him drowsy (slower, and the screen dims); juice boxes wake him up.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, ball, cyl, textPlane, THREE, animateKid, mat, rng, clamp } from '../kit/kit.js';

const END = 120;
const LULLABY = { beat: 0.5, lead: 'sine', volume: 0.16, bass: [48, 43, 45, 41], melody: [[72, 2], [69, 2], [67, 2], [69, 2], [72, 1], [74, 1], [72, 2], [67, 4]] };

level({
  n: 5,
  intro: 'Nap time! Everyone is drifting off, but Jinu wants to finish his drawing at the far end of the pillow hills. Stay awake!',
  how: ['Drag left and right on the left (or arrows) to run. Tap <b>A</b> (or Space) to jump.', 'Purple cozy pillows and the floating music notes make Jinu sleepy and slow.', 'Grab 🧃 juice boxes to wake up. Stand on the big pillows to jump higher.'],
  a: 'JUMP', tune: LULLABY,
  setup(k) {
    const { scene, camera, input } = k;
    k.light({ sky: '#f7d9e8', fog: [18, 50, '#f7d9e8'], sun: 2.2, dir: [-4, 10, 10], hemi: 1.3, ground: '#d7b8d0', size: 30 });
    scene.add(box(400, 0.4, 8, '#b9e0c8', [150, -0.2, 0], { rough: 1 }));
    const r = rng(5);
    // the far wall of the nap room, with pastel stripes
    for (let i = 0; i < 30; i++) scene.add(box(5, 10, 0.2, ['#fde2e4', '#e2ece9', '#fff1e6', '#dfe7fd'][i % 4], [i * 5 - 10, 5, -4.5], { shadow: false }));
    // platforms (big pillows you can stand on) and cozy pillows (on the floor, make you sleepy)
    const plats = [], cozies = [], notes = [], juices = [];
    const pillow = (w, h, color) => { const m = box(w, h, 2.4, color, [0, 0, 0], { rough: 0.95 }); m.geometry = new THREE.BoxGeometry(w, h, 2.4, 12, 6, 6); squish(m.geometry, h); return m; };
    let x = 8;
    while (x < END - 8) {
      const kind = r();
      if (kind < 0.45) {
        const w = 2.4 + r() * 2, h = 0.7 + r() * 0.85;
        const m = pillow(w, h, ['#ffd6a5', '#caffbf', '#9bf6ff', '#ffc6ff'][Math.floor(r() * 4)]);
        m.position.set(x + w / 2, h / 2, 0); scene.add(m);
        plats.push({ x0: x, x1: x + w, top: h });
        if (r() < 0.6) juices.push(x + w / 2);
        x += w + 2 + r() * 2;
      } else if (kind < 0.85) {
        const m = pillow(1.2, 0.8, '#b79ced');
        m.position.set(x + 0.6, 0.4, 0); scene.add(m);
        cozies.push({ x: x + 0.6, obj: m });
        x += 4 + r() * 2;
      } else {
        notes.push({ x0: x, y0: 1.8 + r() * 1.2 });
        x += 4;
      }
    }
    const juiceObjs = juices.map((jx) => {
      const g = new THREE.Group();
      g.add(box(0.35, 0.5, 0.25, '#ff9f1c', [0, 0, 0]), cyl(0.02, 0.02, 0.3, '#ffffff', [0.08, 0.35, 0]));
      const top = plats.find((p) => jx >= p.x0 && jx <= p.x1)?.top || 0;
      g.position.set(jx, top + 1.1, 0); scene.add(g);
      return g;
    });
    const noteObjs = notes.map((n) => {
      const g = new THREE.Group();
      g.add(ball(0.2, mat('#7b5cd6', { emissive: '#7b5cd6', glow: 0.6 }), [0, 0, 0]), box(0.05, 0.6, 0.05, '#7b5cd6', [0.18, 0.3, 0]));
      scene.add(g);
      return { ...n, obj: g, hit: false };
    });
    // the drawing on an easel at the end
    const easel = new THREE.Group();
    easel.add(box(0.1, 2.4, 0.1, '#8a5a3a', [-0.6, 1.2, 0]), box(0.1, 2.4, 0.1, '#8a5a3a', [0.6, 1.2, 0]));
    const pic = textPlane('🌞🏠🐶', { w: 1.6, h: 1.2, bg: '#ffffff', font: '120px sans-serif' });
    pic.position.set(0, 1.8, 0.08); easel.add(pic);
    easel.position.set(END, 0, -0.4); scene.add(easel);
    // sleeping classmates on mats along the way
    for (let i = 0; i < 10; i++) {
      const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0'][i % 4], { scale: 0.8 });
      kid.rotation.z = Math.PI / 2; kid.position.set(10 + i * 11, 0.25, -2.6);
      scene.add(kid, box(1.8, 0.1, 0.9, '#9ad1d4', [10 + i * 11 - 0.7, 0.05, -2.6]));
    }
    const jinu = cast.jinu();
    scene.add(jinu);
    const dim = document.createElement('div');
    dim.style.cssText = 'position:fixed;inset:0;background:#20103a;opacity:0;pointer-events:none';
    document.body.insertBefore(dim, document.getElementById('khud'));
    const bar = document.createElement('div');
    bar.className = 'kbar';
    bar.innerHTML = '<i style="background:linear-gradient(90deg,#9bf6ff,#7b5cd6)"></i>';
    document.getElementById('khud').append(bar);

    let px, py, vy, ground, sleepy, doze, best;
    const floorAt = (x0, y0) => {
      let f = 0;
      for (const p of plats) if (x0 > p.x0 - 0.2 && x0 < p.x1 + 0.2 && y0 >= p.top - 0.25) f = Math.max(f, p.top);
      return f;
    };
    function reset() {
      px = 2; py = 0; vy = 0; sleepy = 0; doze = 0; best = 0;
      juiceObjs.forEach((j) => { j.visible = true; });
      noteObjs.forEach((n) => { n.hit = false; n.obj.visible = true; });
      k.goal('Reach your drawing! ➜');
    }
    return {
      reset,
      update(dt, t, mode) {
        const run = mode === 'play';
        let moving = false;
        if (run) {
          if (doze > 0) {
            doze -= dt;
            if (doze <= 0) { sleepy = 0.45; k.say('Jinu blinks awake. Keep going!', 1.8); k.play('chime'); }
          } else {
            const speed = 5.2 * (1 - sleepy * 0.65);
            const vx = input.x * speed;
            moving = Math.abs(vx) > 0.2;
            let nx = clamp(px + vx * dt, 0.5, END + 1);
            // side bumps into the edge of a big pillow
            for (const p of plats) if (py < p.top - 0.3 && nx > p.x0 - 0.3 && nx < p.x1 + 0.3 && !(px > p.x0 - 0.3 && px < p.x1 + 0.3)) nx = px;
            px = nx;
            if ((input.pressA() || input.dir() === 'up') && py <= ground + 0.01) { vy = 8.6 * (1 - sleepy * 0.25); k.play('jump'); }
            vy -= 22 * dt;
            py += vy * dt;
            ground = floorAt(px, py);
            if (py <= ground) { if (vy < -6) k.play('land'); py = ground; vy = 0; }
            for (const c of cozies) {
              if (Math.abs(c.x - px) < 0.9 && py < 0.75) { sleepy += 0.25; px = c.x - 1.0 * Math.sign(c.x - px || 1); vy = 5; k.play('boing'); k.say('So cozy… <b>yawn</b>', 1.2); }
            }
            for (const n of noteObjs) {
              if (n.hit) continue;
              if (Math.hypot(n.obj.position.x - px, n.obj.position.y - (py + 0.8)) < 0.8) { n.hit = true; n.obj.visible = false; sleepy += 0.18; k.play('chime'); k.say('A sleepy song note… zzz', 1.2); }
            }
            juiceObjs.forEach((j) => {
              if (j.visible && Math.hypot(j.position.x - px, j.position.y - (py + 0.7)) < 0.9) { j.visible = false; sleepy = Math.max(0, sleepy - 0.3); k.play('deliver'); k.say('🧃 Slurp! Wide awake!', 1.2); }
            });
            sleepy = clamp(sleepy + dt * 0.025, 0, 1);
            if (sleepy >= 1) { doze = 2.2; k.big('Zzz…', 2); k.play('lose'); }
            best = Math.max(best, px);
            if (px >= END - 0.8) { k.remember({ level5: true }); k.win('Jinu stayed awake and finished his drawing: a sunny house and a dog. He gives it a big smile.', 'Still awake!'); }
          }
        }
        jinu.position.set(px, py, 0);
        jinu.rotation.y = input.x < -0.1 ? -Math.PI / 2 : Math.PI / 2;
        if (doze > 0) jinu.rotation.z = Math.min(1.2, jinu.rotation.z + dt * 2); else jinu.rotation.z *= 0.8;
        animateKid(jinu, dt, moving, null, t, { speed: moving ? 3.5 : 0, air: py > ground + 0.05, vy });
        for (const n of noteObjs) n.obj.position.set(n.x0 + Math.sin(t * 0.7 + n.x0) * 1.5, n.y0 + Math.sin(t * 1.3 + n.x0) * 0.5, 0);
        juiceObjs.forEach((j, i) => { j.rotation.y = t * 2 + i; });
        dim.style.opacity = String(sleepy * 0.55 + (doze > 0 ? 0.3 : 0));
        bar.firstChild.style.width = `${sleepy * 100}%`;
        k.score(`Sleepy ${Math.round(sleepy * 100)}%`);
        const ahead = camera.aspect < 1 ? 0.8 : 2, back = camera.aspect < 1 ? 11 : 7.5;
        camera.position.set(px + ahead, 2.8, back);
        camera.lookAt(px + ahead, 1.4, 0);
      },
    };
  },
});

// round the corners of a box so it reads as a soft pillow
function squish(geo, h) {
  const p = geo.attributes.position, v = new THREE.Vector3();
  geo.computeBoundingBox();
  const s = new THREE.Vector3(); geo.boundingBox.getSize(s);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const nx = v.x / (s.x / 2), ny = v.y / (s.y / 2), nz = v.z / (s.z / 2);
    const puff = 1 - 0.18 * (nx * nx * ny * ny + nz * nz * ny * ny + nx * nx * nz * nz);
    p.setXYZ(i, v.x * puff, v.y * (1 - 0.15 * nx * nx * nz * nz), v.z * puff);
  }
  geo.computeVertexNormals();
  void h;
}
