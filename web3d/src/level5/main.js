// Level 5: Lotus Eaters, 9 am, nap time at kindergarten. A side-scrolling platformer over pillow
// hills: Jinu must stay awake and reach his drawing at the far end. Cozy pillows and the floating
// notes of a sleepy song make him drowsy (slower, and the screen dims); juice boxes wake him up.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { level, cast, box, THREE, animateKid, mat, rng, clamp } from '../kit/kit.js';
import { buildNapRoom, pillowMesh, softFabric, fabricLite, juiceBox, drawingTexture } from './naproom.js';
import { dress, outfitLook } from '../level4/clothes.js';
import { coarse } from '../stage.js';

const END = 120;
const LULLABY = { beat: 0.5, lead: 'sine', volume: 0.16, bass: [48, 43, 45, 41], melody: [[72, 2], [69, 2], [67, 2], [69, 2], [72, 1], [74, 1], [72, 2], [67, 4]] };

level({
  n: 5,
  intro: 'Nap time! Everyone is drifting off, but Jinu wants to finish his drawing at the far end of the pillow hills. Stay awake!',
  how: ['Drag left and right on the left (or arrows) to run. Tap <b>A</b> (or Space) to jump.', 'Purple cozy pillows and the floating music notes make Jinu sleepy and slow.', 'Grab 🧃 juice boxes to wake up. Stand on the big pillows to jump higher.'],
  a: 'JUMP', tune: LULLABY,
  setup(k) {
    const { scene, camera, input } = k;
    const rich = !coarse && k.stage.qName !== 'low';
    fabricLite(!rich);
    // the nap room: wood floor, play mats, papered walls, windows with the sun slanting in
    const room = buildNapRoom(scene, k.stage.renderer, END);
    const sun = k.light({ sky: '#f6e6d8', sun: 2.4, sunColor: '#ffd9a8', dir: [-6, 6, 10], hemi: 0.55, ground: '#c9a27a', size: 12 }).sun;
    scene.environmentIntensity = 0.4;
    const r = rng(5);
    // platforms (big cotton pillows you can stand on) and cozy pillows (purple velvet, on the floor, make you sleepy)
    const plats = [], cozies = [], notes = [], juices = [];
    const cotton = ['#ffd6a5', '#cdeccb', '#bfe6f2', '#f6cde6'];
    let x = 8;
    while (x < END - 8) {
      const kind = r();
      if (kind < 0.45) {
        const w = 2.4 + r() * 2, h = 0.7 + r() * 0.85;
        const m = pillowMesh(w, h, 2.4, softFabric(cotton[Math.floor(r() * 4)]), { seed: x });
        m.position.set(x + w / 2, h / 2, 0); scene.add(m);
        plats.push({ x0: x, x1: x + w, top: h });
        if (r() < 0.6) juices.push(x + w / 2);
        x += w + 2 + r() * 2;
      } else if (kind < 0.85) {
        const m = pillowMesh(1.2, 0.8, 1.6, softFabric('#9b7ad8', { velvet: true }), { seam: '#e8d8ff', seed: x });
        m.position.set(x + 0.6, 0.4, 0); m.rotation.y = (r() - 0.5) * 0.3; scene.add(m);
        cozies.push({ x: x + 0.6, obj: m });
        x += 4 + r() * 2;
      } else {
        notes.push({ x0: x, y0: 1.8 + r() * 1.2 });
        x += 4;
      }
    }
    const juiceObjs = juices.map((jx) => {
      const g = juiceBox();
      const top = plats.find((p) => jx >= p.x0 && jx <= p.x1)?.top || 0;
      g.position.set(jx, top + 1.1, 0); scene.add(g);
      return g;
    });
    // the sleepy song's notes: glossy, softly glowing eighth notes
    const noteMat = mat('#8a6ae0', { emissive: '#7b5cd6', glow: 0.8, rough: 0.25 });
    const noteHead = new THREE.SphereGeometry(0.18, 16, 12), noteStem = new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8);
    const noteFlag = new THREE.TorusGeometry(0.18, 0.035, 6, 16, Math.PI * 0.7);
    const noteObjs = notes.map((n) => {
      const g = new THREE.Group();
      const head = new THREE.Mesh(noteHead, noteMat); head.scale.set(1.25, 0.9, 0.8); head.rotation.z = 0.35;
      const stem = new THREE.Mesh(noteStem, noteMat); stem.position.set(0.19, 0.3, 0);
      const flag = new THREE.Mesh(noteFlag, noteMat); flag.position.set(0.36, 0.5, 0); flag.rotation.z = Math.PI * 0.55;
      g.add(head, stem, flag);
      scene.add(g);
      return { ...n, obj: g, hit: false };
    });
    // Jinu's drawing on a wooden easel at the end
    const easel = new THREE.Group();
    const wood = mat('#9a6a42', { rough: 0.6 });
    for (const s of [-1, 1]) { const leg = box(0.08, 2.5, 0.08, wood, [s * 0.6, 1.2, 0]); leg.rotation.z = -s * 0.08; easel.add(leg); }
    const back = box(0.08, 2.4, 0.08, wood, [0, 1.15, -0.5]); back.rotation.x = 0.25; easel.add(back);
    easel.add(box(1.7, 0.08, 0.16, wood, [0, 1.12, 0.04]));
    const pic = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), new THREE.MeshStandardMaterial({ map: drawingTexture(), roughness: 0.95 }));
    pic.position.set(0, 1.78, 0.07); pic.rotation.x = -0.06; easel.add(pic);
    easel.add(box(0.3, 0.06, 0.1, '#3f8fd9', [0.4, 1.19, 0.08]), box(0.24, 0.06, 0.1, '#e85d5d', [-0.3, 1.19, 0.08]));   // crayons on the ledge
    easel.position.set(END, 0, -0.4); scene.add(easel);
    // sleeping classmates on their mats along the back, each with a pillow and a blanket
    const blanketGeo = new THREE.BoxGeometry(1.3, 0.16, 0.9, 10, 1, 6);
    { const p = blanketGeo.attributes.position; for (let i = 0; i < p.count; i++) { const bx = p.getX(i), bz = p.getZ(i); p.setY(i, p.getY(i) + 0.08 * Math.cos(bz * 2.6) - 0.05 * bx * bx); } blanketGeo.computeVertexNormals(); }
    const onBack = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
    const blankCols = ['#e9a1a1', '#9ec9e8', '#f2d48f', '#b6d7a8'];
    for (let i = 0; i < 10; i++) {
      const bx = 10 + i * 11;
      const kid = cast.kid(['#e07a5f', '#81b29a', '#f2cc8f', '#9a8fd0'][i % 4], { scale: 0.8 });
      kid.quaternion.setFromRotationMatrix(onBack); kid.position.set(bx - 0.45, 0.24, -2.6);   // on his back, head on the pillow
      const mattress = pillowMesh(2.2, 0.12, 1.0, softFabric('#a8d8c8'), { seed: i + 40 });
      mattress.position.set(bx - 0.2, 0.08, -2.6);
      const pil = pillowMesh(0.55, 0.16, 0.8, softFabric('#ffffff'), { seed: i + 60 });
      pil.position.set(bx + 0.75, 0.22, -2.6);
      const blanket = new THREE.Mesh(blanketGeo, softFabric(blankCols[i % 4]));
      blanket.position.set(bx - 0.25, 0.36, -2.6); blanket.castShadow = true;
      scene.add(mattress, pil, kid, blanket);
    }
    const jinu = rich ? cast.jinu() : cast.kid('#3f8a55', { pants: '#3f5a86', shoes: '#f2b632', style: 'jinu' });
    dress(jinu, outfitLook(k.memory.jinu_outfit));
    scene.add(jinu);
    const dim = document.createElement('div');
    dim.style.cssText = 'position:fixed;inset:0;background:#20103a;opacity:0;pointer-events:none';
    document.body.insertBefore(dim, document.getElementById('khud'));
    const bar = document.createElement('div');
    bar.className = 'kbar';
    bar.innerHTML = '<i style="background:linear-gradient(90deg,#9bf6ff,#7b5cd6)"></i>';
    document.getElementById('khud').append(bar);

    let px, py, vy, ground, sleepy, doze, best, camOver = null;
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
      goTo(x) { px = x; py = floorAt(x, 99); vy = 0; },
      look(p) { camOver = p; },     // ?shots: jump Jinu along the room for pictures
      setSleepy(v) { sleepy = v; },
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
        room.update(px, t);
        sun.position.set(px - 6, 6, 10); sun.target.position.set(px, 0, 0);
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
        if (camOver) { camera.position.set(px + camOver[0], camOver[1], camOver[2]); camera.lookAt(px + camOver[3], camOver[4], camOver[5]); }
      },
    };
  },
});
