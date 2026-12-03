// Draws Level 1 in 3D and turns taps into moves. The rules live in logic.js.
import * as THREE from 'three/webgpu';
import { Level1, ROOM_W, HOUSE_W, ROOMS, SPOTS, ITEMS, RHINO_Z } from './logic.js';
import { buildHouse, hitBox } from './house.js';
import { makeKid, animateKid, makeItem, makeGuideStar, makeRhino, ball } from '../models.js';
import * as audio from '../audio.js';

const ITEM_HIT = 0.9; // size of the invisible tap box around each thing

export class Level1View {
  constructor(scene, camera) {
    this.scene = scene;
    this.camera = camera;
    this.root = new THREE.Group();
    scene.add(this.root);
    const { house, floors, spots, parts } = buildHouse();
    this.root.add(house);
    this.floors = floors;
    this.spots = spots;
    this.parts = parts;

    this.minu = makeKid({ shirt: '#3d7fd9', pants: '#2f3e66', hair: '#2a1d16', shoes: '#e23b3b' });
    this.root.add(this.minu);
    this.jinu = makeKid({ shirt: '#6cc070', pants: '#5a4a8a', hair: '#3a2a20', shoes: '#ffd23f', scale: 0.82 });
    this.jinu.visible = false;
    this.root.add(this.jinu);

    this.guide = makeGuideStar();
    this.guide.scale.setScalar(0.9);
    this.root.add(this.guide);
    this.rhino = makeRhino();
    this.rhino.scale.setScalar(1.3);
    this.rhino.visible = false;
    this.root.add(this.rhino);

    this.itemGroups = new Map();   // uid -> group on the floor
    this.held = null;              // { id, group }
    this.flying = [];              // laundry, dust and confetti bits
    this.marker = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.26, 24), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.8 }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.visible = false;
    this.root.add(this.marker);
    this.raycaster = new THREE.Raycaster();
    this.camX = 0;
    this.reset();
  }

  reset() {
    this.lv = new Level1();
    for (const g of this.itemGroups.values()) this.root.remove(g);
    this.itemGroups.clear();
    if (this.held) this.minu.userData.hands.remove(this.held.group);
    this.held = null;
    this.spots.laundry.visible = true;
    this.parts.laundryPieces.forEach((p) => { p.visible = true; });
    this.parts.doorHinge.rotation.y = 0;
    this.jinu.visible = false;
    this.winT = 0;
    this.camX = this.lv.minu.x;
    this.syncItems();
  }

  // -- input -------------------------------------------------------------------
  tap(ndcX, ndcY) {
    const lv = this.lv;
    if (lv.busy()) return;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    const pickables = [...Object.values(this.spots).filter((s) => s.visible), ...this.itemGroups.values(), ...this.floors];
    const hits = this.raycaster.intersectObjects(pickables, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.target && !o.userData.floor) o = o.parent;
      if (!o) continue;
      if (o.userData.target) {
        audio.play('tap');
        lv.goUse(o.userData.target);
        const a = lv.approach(o.userData.target);
        if (a) this.showMarker(a[0], a[1]);
        return;
      }
      if (o.userData.floor) {
        lv.walkTo(h.point.x, h.point.z);
        const p = lv.path[lv.path.length - 1];
        if (p) this.showMarker(p[0], p[1]);
        return;
      }
    }
  }

  showMarker(x, z) {
    this.marker.position.set(x, 0.02, z);
    this.marker.visible = true;
    this.markerT = 0;
  }

  // -- each frame ---------------------------------------------------------------
  update(dt, t) {
    const lv = this.lv;
    lv.update(dt);
    for (const e of lv.events.splice(0)) this.onEvent(e);
    this.syncItems();

    const m = lv.minu;
    this.minu.position.set(m.x, 0, m.z);
    const want = m.face;
    let d = want - this.minu.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    this.minu.rotation.y += d * Math.min(1, dt * 12);
    animateKid(this.minu, dt, m.moving, !!m.holding, t);

    // Held thing.
    if ((this.held?.id ?? null) !== m.holding) {
      if (this.held) this.minu.userData.hands.remove(this.held.group);
      this.held = null;
      if (m.holding) {
        const g = makeItem(m.holding);
        g.scale.setScalar(1.2);
        g.traverse((o) => { o.castShadow = true; });
        this.minu.userData.hands.add(g);
        this.held = { id: m.holding, group: g };
      }
    }

    // Floating guide star (Yellowy).
    const tg = lv.state === 'play' && lv.rhinoRun === null ? lv.target() : null;
    if (tg && !tg.pack) {
      this.guide.visible = true;
      const gy = Math.max(1.3, (tg.y ?? 0) + 1.1) + Math.sin(t * 3) * 0.12;
      this.guide.position.lerp(new THREE.Vector3(tg.x, gy, tg.z + 0.2), Math.min(1, dt * 6));
      this.guide.rotation.y = t * 2;
    } else {
      this.guide.visible = false;
    }
    this.guideTarget = tg;

    // Toaster glow.
    this.parts.toasterGlow.visible = lv.toaster > 0;
    this.parts.toasterLever.position.y = lv.toaster > 0 ? 0.12 : 0.26;

    // Rhino charge.
    if (lv.rhinoRun !== null) {
      this.rhino.visible = true;
      this.rhino.position.set(lv.rhinoRun, Math.abs(Math.sin(t * 20)) * 0.08, RHINO_Z);
      this.rhino.rotation.y = Math.PI / 2;
      if (Math.random() < dt * 30) this.puff(lv.rhinoRun - 0.4, RHINO_Z);
    } else {
      this.rhino.visible = false;
    }

    // Win: the door opens and Jinu comes out.
    if (lv.state === 'win') {
      this.winT += dt;
      const h = this.parts.doorHinge;
      h.rotation.y += (-1.7 - h.rotation.y) * Math.min(1, dt * 3);
      if (this.winT > 0.5) {
        this.jinu.visible = true;
        const k = Math.min(1, (this.winT - 0.5) / 1.4);
        this.jinu.position.set(SPOTS.door.x + 0.3, 0, -2.6 + k * 2.2);
        this.jinu.rotation.y = 0;
        animateKid(this.jinu, dt, k < 1, false, t);
        if (k >= 1) this.jinu.position.y = Math.abs(Math.sin(t * 6)) * 0.25;
      }
      if (Math.random() < dt * 40 && this.winT < 3) this.confetti();
    }

    // Bits flying around.
    for (const f of this.flying) {
      f.v.y -= 9 * dt * f.g;
      f.o.position.addScaledVector(f.v, dt);
      f.o.rotation.x += dt * 4; f.o.rotation.z += dt * 3;
      f.life -= dt;
      if (f.fade) f.o.scale.multiplyScalar(1 - dt * 2);
      if (f.o.position.y < 0.02 && !f.fade) { f.o.position.y = 0.02; f.v.set(0, 0, 0); }
      if (f.life <= 0) this.root.remove(f.o);
    }
    this.flying = this.flying.filter((f) => f.life > 0);

    // Steam on hot waffles.
    for (const g of this.itemGroups.values()) {
      if (g.userData.steam && Math.random() < dt * 4) {
        const p = ball('#ffffff', 0.05, [g.position.x + (Math.random() - 0.5) * 0.2, g.position.y + 0.15, g.position.z], { lo: true, shadow: false });
        this.root.add(p);
        this.flying.push({ o: p, v: new THREE.Vector3(0, 0.6, 0), life: 0.9, g: 0, fade: true });
      }
    }

    if (this.marker.visible) {
      this.markerT += dt;
      this.marker.scale.setScalar(1 + this.markerT * 1.5);
      this.marker.material.opacity = Math.max(0, 0.8 - this.markerT * 1.5);
      if (this.markerT > 0.6 || !lv.path.length) this.marker.visible = this.markerT < 0.6 && lv.path.length > 0;
    }
  }

  onEvent(e) {
    if (e.type === 'sound') audio.play(e.name);
    if (e.type === 'laundry') {
      for (const p of this.parts.laundryPieces) {
        const w = p.getWorldPosition(new THREE.Vector3());
        const c = p.clone();
        c.position.copy(w);
        this.root.add(c);
        this.flying.push({ o: c, v: new THREE.Vector3((Math.random() - 0.3) * 4, 3 + Math.random() * 3, (Math.random() - 0.2) * 3), life: 1.6, g: 1 });
        p.visible = false;
      }
      this.spots.laundry.visible = false;
    }
    if (e.type === 'win') this.camTarget = SPOTS.door.x;
  }

  puff(x, z) {
    const p = ball('#efe6d8', 0.12 + Math.random() * 0.1, [x, 0.15, z + (Math.random() - 0.5) * 0.4], { lo: true, shadow: false });
    this.root.add(p);
    this.flying.push({ o: p, v: new THREE.Vector3(-1, 0.8, (Math.random() - 0.5)), life: 0.5, g: 0, fade: true });
  }

  confetti() {
    const cols = ['#ffd23f', '#e85d5d', '#3d7fd9', '#6cc070', '#c78ad9'];
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.12), new THREE.MeshBasicMaterial({ color: cols[Math.floor(Math.random() * cols.length)], side: THREE.DoubleSide }));
    p.position.set(SPOTS.door.x + (Math.random() - 0.5) * 3, 3.2, -1 + Math.random() * 2);
    this.root.add(p);
    this.flying.push({ o: p, v: new THREE.Vector3((Math.random() - 0.5) * 1.5, -0.5, 0), life: 3, g: 0.08 });
  }

  // Keep the 3D things on the floor in step with the rules.
  syncItems() {
    const seen = new Set();
    for (const f of this.lv.floor) {
      seen.add(f.uid);
      let g = this.itemGroups.get(f.uid);
      if (!g) {
        g = new THREE.Group();
        const model = makeItem(f.id);
        model.scale.setScalar(1.25);   // a bit bigger than life, easier to see and tap
        g.add(model);
        g.add(hitBox(ITEM_HIT, ITEM_HIT, ITEM_HIT, [0, 0.35, 0]));
        g.userData.target = { kind: 'item', uid: f.uid };
        g.userData.steam = model.userData.steam;
        if (['bob', 'yellowy', 'rhino'].includes(f.id)) model.rotation.y = 0;
        g.position.set(f.x, f.y, f.z);
        // pop in
        g.scale.setScalar(0.01);
        g.userData.grow = 0;
        this.root.add(g);
        this.itemGroups.set(f.uid, g);
      }
      if (g.userData.grow < 1) {
        g.userData.grow = Math.min(1, g.userData.grow + 0.08);
        const k = g.userData.grow;
        g.scale.setScalar(k < 1 ? k * (1.2 - 0.2 * k) : 1);
      }
    }
    for (const [uid, g] of this.itemGroups) {
      if (!seen.has(uid)) { this.root.remove(g); this.itemGroups.delete(uid); }
    }
  }

  // Where the camera looks: follow Minu along the house.
  cameraFocus(dt, viewW) {
    const lv = this.lv;
    let x = lv.state === 'win' ? SPOTS.door.x : lv.minu.x;
    const half = viewW / 2 - 0.4;
    x = Math.max(half, Math.min(HOUSE_W - half, x));
    if (half * 2 > HOUSE_W) x = HOUSE_W / 2;
    this.camX += (x - this.camX) * Math.min(1, dt * 3.5);
    return this.camX;
  }

  // For the HUD: where on screen is a 3D point? null when off screen.
  screenOf(x, y, z, w, h) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, on: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 };
  }

  get roomName() { return ROOMS[this.lv.room]; }
}

export { ROOM_W, ITEMS };
