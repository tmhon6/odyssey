// Draws Level 1 in 3D. The rules live in logic.js.
import * as THREE from 'three/webgpu';
import { Level1, walkable, HOUSE_W, FRONT_Z, BACK_Z, SPOTS, ITEMS, RHINO, FLOOR_H, ROOM_SWAPS, SWAP_SPOTS, findPath, SWITCHES, SEATS } from './logic.js';
import { buildHouse } from './house.js';
import { buildOutdoors, buildSunbeams, shadowCeilings } from './scenery.js';
import { decorate } from './decor.js';
import { layoutForDay } from './layouts.js';
import { makeKid, animateKid, makeItem, makeGuideStar, makeRhino, ball } from '../models.js';
import * as audio from '../audio.js';
import { makeMom, makePillow, createScold, BONK_LINE } from '../momscold.js';

const DOOR_SHUT = -Math.PI / 2;
export const JINU_AT = [4.3, 4.9];    // where Jinu waits in the bathroom

// Writing (the clock, labels, the homework) is turned back round when the house is drawn
// flipped, so it never reads backwards.
function keepReadable(group, flip) {
  group.traverse((o) => { if (o.userData.text) o.scale.x = Math.abs(o.scale.x) * (flip ? -1 : 1); });
}

export class Level1View {
  constructor(scene, camera, layout = layoutForDay(0)) {
    this.layout = layout;
    this.scene = scene;
    this.camera = camera;
    this.root = new THREE.Group();
    scene.add(this.root);
    const { house, spots, parts } = buildHouse();
    this.walls = [];
    house.traverse((o) => { if (o.userData.wall) this.walls.push(o); });
    this.sideWalls = this.walls.filter((o) => o.userData.side);
    this.ceilings = [];
    house.traverse((o) => { if (o.userData.ceiling) this.ceilings.push(o); });
    this.ray = new THREE.Raycaster();
    this.faded = new Set();
    // where a tap sent Minu: a ring on the floor
    this.goal = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.3, 36), new THREE.MeshBasicMaterial({ color: '#ffd23f', transparent: true, opacity: 0.85, depthWrite: false }));
    this.goal.rotation.x = -Math.PI / 2;
    this.goal.visible = false;
    scene.add(this.goal);
    this.root.add(house);
    this.decor = decorate(parts.storeys, parts.basement, parts);        // curtains, paintings, lamps (looks only)
    this.root.add(this.decor.group);
    this.spots = spots;
    this.parts = parts;
    this.outdoors = buildOutdoors();
    this.root.add(this.outdoors.group);
    shadowCeilings(this.root);
    this.beams = null;

    this.minu = makeKid({ shirt: '#3f6aa0', pants: '#3a4150', hair: '#1f1712', shoes: '#b8362f' });
    this.root.add(this.minu);
    this.jinu = makeKid({ shirt: '#5f8a56', pants: '#4f4a62', hair: '#2a1d16', shoes: '#d9b44a', style: 'jinu', scale: 0.86 });
    this.root.add(this.jinu);
    // Mom, in Mom and Appa's room: a grown-up in a raspberry cardigan with her hair up in a bun
    // (the same look as in Level 18).
    this.mom = makeMom();
    this.mom.position.set(SPOTS.mom.x, FLOOR_H, SPOTS.mom.z);
    this.mom.rotation.y = Math.PI / 2;
    this.mom.userData.target = { kind: 'spot', name: 'mom' };     // tap her to walk over and talk
    this.spots.mom = this.mom;
    this.root.add(this.mom);
    // ...and when Minu does something she or Jinu really doesn't like, she comes to him for the same
    // pillow-bonk telling-off as in Level 18 (see MOM_SCOLD in logic.js).
    this.pillow = makePillow();
    this.root.add(this.pillow);
    this.scold = createScold({ mom: this.mom, pillow: this.pillow, audio });
    this.scoldLine = '';

    this.guideStar = makeGuideStar();
    this.guideStar.scale.setScalar(0.9);
    this.root.add(this.guideStar);
    // The trail: a line of soft glowing dots on the floor from Minu to the next thing to do,
    // with a ripple running along it the way to go. It shows the way round walls and to the stairs.
    this.trail = [];
    this.trailT = 0;
    this.trailPts = [];
    const dotGeo = new THREE.CircleGeometry(0.075, 20);
    dotGeo.rotateX(-Math.PI / 2);
    const dotMat = new THREE.MeshBasicMaterial({ color: '#ffe27a', transparent: true, opacity: 0.85, depthWrite: false });
    for (let i = 0; i < 40; i++) {
      const d = new THREE.Mesh(dotGeo, dotMat);
      d.visible = false;
      d.renderOrder = 2;
      this.root.add(d);
      this.trail.push(d);
    }
    this.rhino = makeRhino();
    this.rhino.scale.setScalar(1.3);
    this.rhino.visible = false;
    this.root.add(this.rhino);
    // A soft ring under whatever A would use.
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.6, 32), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.7, depthWrite: false }));
    this.ring.rotation.x = -Math.PI / 2;
    this.root.add(this.ring);

    this.itemGroups = new Map();   // uid -> group in the house
    this.held = null;              // { id, group }
    this.jinuHeld = null;          // what Jinu is holding, { id, group }
    this.flying = [];              // laundry, dust and confetti bits
    this.gait = { speed: 0, air: false, vy: 0, turn: 0, land: 0 };   // how Minu moves, for the animation
    this.lastStep = 0;
    this.camX = 0;
    this.camY = 0;
    this.camZ = 0;
    this.upShown = 1;              // how much of the upstairs shows (0 hides it when Minu is downstairs)
    this.setLayout(layout);
  }

  // Draw the house for a layout (see layouts.js) and start a fresh morning in it.
  setLayout(layout) {
    this.layout = layout;
    const flip = layout.flip;
    this.root.scale.x = flip ? -1 : 1;
    this.root.position.x = flip ? HOUSE_W : 0;
    const dust = this.beams ? this.beams.dusts.some((d) => d.mesh.visible) : true;
    this.beams?.dispose();
    this.beams = buildSunbeams(this.parts.storeys, 1, flip);
    this.beams.setDust(dust);
    keepReadable(this.root, flip);
    this.reset();
  }

  // From the rules' coordinates to the world's (they differ only when the house is flipped).
  worldX(x) { return this.layout.flip ? HOUSE_W - x : x; }

  // Move each room's furniture to match the rules (see arrange in logic.js).
  arrangeRooms() {
    const r = this.layout.rooms || {};
    const { rooms, armchair, guestDresser } = this.parts;
    const move = (g, on, [dx, dz]) => g.position.set(on ? dx : 0, 0, on ? dz : 0);
    for (const [floor, sw] of Object.entries(ROOM_SWAPS)) {
      for (const [mod, d] of Object.entries(sw.moves)) move(rooms[mod], r[floor], d);
    }
    // The armchair and the guest dresser get their own places (in their group's coordinates).
    const [lx] = ROOM_SWAPS.down.moves.living, [, gz] = ROOM_SWAPS.up.moves.guest;
    if (r.down) { armchair.position.set(SWAP_SPOTS.armchair[0] - lx, 0, SWAP_SPOTS.armchair[1]); armchair.rotation.y = -Math.PI / 2; }
    else { armchair.position.set(1.2, 0, -1.4); armchair.rotation.y = Math.PI / 2; }
    const [gx, gzz] = SWAP_SPOTS['guest dresser'];
    if (r.up) guestDresser.position.set(gx, 0.5, gzz - gz);
    else guestDresser.position.set(10.0, 0.5, -6.8);
  }

  // The thing (spot or item) a ray from a tap hits first, if it's showing: {kind, name|uid}.
  pick(ray) {
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const things = [...Object.values(this.spots), ...this.itemGroups.values()].filter(shown);
    for (const h of ray.intersectObjects(things, true)) {
      for (let o = h.object; o; o = o.parent) if (o.userData.target) return o.userData.target;
    }
    return null;
  }
  showGoal(x, z, floor) {
    this.goal.position.set(this.worldX(x), floor * FLOOR_H + 0.03, z);
    this.goal.visible = true;
    this.goalT = 0;
  }

  // See-through walls. Any wall between the camera and one of these points (Minu's head and
  // middle) fades to a ghost, and comes back slowly once it's out of the way. Holding the
  // fade a moment stops walls flickering when the line of sight just grazes a corner.
  updateTrail(dt, t, tg) {
    const m = this.lv.minu;
    this.trailT -= dt;
    if (!tg || this.lv.stairs) this.trailPts = [];
    else if (this.trailT <= 0) {
      // work the way out again a few times a second, as Minu moves
      this.trailT = 0.35;
      const path = findPath(m.x, m.z, tg.x, tg.z, m.floor) || [];
      const pts = [];
      let px = m.x, pz = m.z, carry = 0.7;          // start a little ahead of Minu's feet
      for (const q of path) {
        const len = Math.hypot(q.x - px, q.z - pz);
        let d = carry;
        while (d < len && pts.length < this.trail.length) {
          pts.push({ x: px + ((q.x - px) * d) / len, z: pz + ((q.z - pz) * d) / len });
          d += 0.5;
        }
        carry = d - len;
        px = q.x; pz = q.z;
      }
      // stop short of the thing itself
      this.trailPts = pts.slice(0, Math.max(0, pts.length - 1));
    }
    const y = m.floor * FLOOR_H + 0.03;
    this.trail.forEach((d, i) => {
      const p = this.trailPts[i];
      d.visible = !!p;
      if (!p) return;
      d.position.set(p.x, y, p.z);
      // a ripple that runs away from Minu, toward where to go
      const wave = Math.max(0, Math.sin(i * 0.7 - t * 6));
      d.scale.setScalar(0.75 + wave * 0.7);
    });
  }

  // How far from `from` along `dir` the first showing wall is (null if none within `far`).
  wallHit(from, dir, far) {
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    this.ray.set(from, dir);
    this.ray.near = 0.05;
    this.ray.far = far;
    const h = this.ray.intersectObjects(this.walls.filter(shown), false)[0];
    return h ? h.distance : null;
  }

  // The outside wall beside the stairs: solid whenever the camera is inside the house, so you
  // never see out to the yard through it, and left out (like the rest of the cut-away side) when
  // the camera films from outside, so it never blocks the view.
  showSideWalls(camPos) {
    const p = this.root.worldToLocal((this._sideP ??= new THREE.Vector3()).copy(camPos));
    // inside = within the house's walls and below its roof (the bird's-eye view looks down from above)
    const on = p.z < FRONT_Z - 0.05 && p.z > BACK_Z && p.x > -0.1 && p.x < HOUSE_W + 0.1 && p.y < 2 * FLOOR_H;
    for (const w of this.sideWalls) w.visible = on;
    for (const c of this.ceilings) c.visible = on;
  }

  fadeWalls(camPos, points, dt) {
    const shown = (o) => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    const live = points.length ? this.walls.filter((o) => !o.userData.keep && shown(o)) : [];
    const d = new THREE.Vector3();
    for (const p of points) {
      d.copy(camPos).sub(p);
      const far = d.length();
      if (far < 0.1) continue;
      this.ray.set(p, d.normalize());
      this.ray.near = 0.05;
      this.ray.far = far;
      for (const h of this.ray.intersectObjects(live, false)) {
        h.object.userData.fadeHold = 0.4;
        this.faded.add(h.object);
      }
    }
    for (const m of this.faded) {
      const u = m.userData;
      u.fadeHold = (u.fadeHold || 0) - dt;
      const want = u.fadeHold > 0 ? 1 : 0;
      u.fade = (u.fade || 0) + (want - (u.fade || 0)) * (1 - Math.exp(-(want ? 14 : 6) * dt));
      if (want === 0 && u.fade < 0.02) {
        u.fade = 0;
        if (u.solid) { m.material = u.solid; u.solid = null; }
        this.faded.delete(m);
        continue;
      }
      if (!u.solid) {
        u.solid = m.material;
        const ghost = (mat) => { const g = mat.clone(); g.transparent = true; g.depthWrite = false; return g; };
        u.ghost ??= Array.isArray(u.solid) ? u.solid.map(ghost) : ghost(u.solid);
        m.material = u.ghost;
      }
      const op = 1 - 0.85 * u.fade;
      for (const g of [].concat(m.material)) g.opacity = op * ([].concat(u.solid)[0].opacity ?? 1);
    }
  }

  reset() {
    this.lv = new Level1({ shuffle: this.layout.shuffle, rooms: this.layout.rooms });
    this.scold?.stop();
    this.scoldLine = '';
    this.arrangeRooms();
    for (const g of this.itemGroups.values()) this.root.remove(g);
    this.itemGroups.clear();
    if (this.held) this.minu.userData.hands.remove(this.held.group);
    this.held = null;
    if (this.jinuHeld) this.jinu.userData.hands.remove(this.jinuHeld.group);
    this.jinuHeld = null;
    this.spots.laundry.visible = true;
    this.parts.laundryPieces.forEach((p) => { p.visible = true; });
    this.parts.doorHinge.rotation.y = DOOR_SHUT;
    this.winT = 0;
    this.camX = this.worldX(this.lv.minu.x);
    this.camY = this.lv.minu.floor * FLOOR_H;
    this.camZ = this.lv.minu.z * 0.8;
    this.syncItems();
    this.makeMarbles();
  }

  // Glass marbles with a coloured swirl inside, hovering and turning slowly so they catch the eye.
  makeMarbles() {
    for (const g of this.marbleMeshes || []) this.root.remove(g);
    const cols = ['#ff5a5a', '#3d9bff', '#38c172', '#ffb627', '#b46bff', '#ff7ac6'];
    const glass = this.marbleGlass ??= new THREE.MeshPhysicalMaterial({ color: '#e9f6ff', roughness: 0.04, metalness: 0, clearcoat: 1, transparent: true, opacity: 0.55, depthWrite: false });
    const geo = this.marbleGeo ??= new THREE.SphereGeometry(0.12, 24, 16);
    const swirlGeo = this.swirlGeo ??= new THREE.TorusKnotGeometry(0.06, 0.019, 48, 6, 2, 3);
    const glowGeo = this.glowGeo ??= new THREE.RingGeometry(0.14, 0.26, 32);
    this.marbleMeshes = this.lv.marbles.map((b, i) => {
      const g = new THREE.Group();
      const c = cols[i % cols.length];
      const swirl = new THREE.Mesh(swirlGeo, new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.1, roughness: 0.3 }));
      g.add(swirl);
      const shell = new THREE.Mesh(geo, glass);
      shell.castShadow = true;
      g.add(shell);
      // a soft glow ring on the ground below, so they're easy to spot from far away
      const glow = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.35, depthWrite: false }));
      glow.rotation.x = -Math.PI / 2;
      glow.position.y = -b.y + 0.02 + (b.y > 1 ? b.y - 1.1 : 0);
      g.add(glow);
      g.position.set(b.x, b.floor * FLOOR_H + b.y, b.z);
      g.userData = { b, swirl, base: g.position.y, spin: 0 };
      this.root.add(g);
      return g;
    });
  }

  // Height Minu stands at.
  minuY() {
    const lv = this.lv;
    return lv.stairs ? lv.stairsPos().y : lv.minu.floor * FLOOR_H;
  }

  // -- each frame ---------------------------------------------------------------
  update(dt, t) {
    const lv = this.lv;
    lv.update(dt);
    for (const e of lv.events.splice(0)) this.onEvent(e);
    if (this.goal.visible) {
      this.goalT += dt;
      this.goal.scale.setScalar(1 + Math.sin(this.goalT * 6) * 0.12);
      if (!lv.route) this.goal.visible = false;
    }
    this.syncItems();

    const m = lv.minu;
    const y = this.minuY();
    this.minu.position.set(m.x, y + (lv.stairs ? 0 : m.y), m.z);
    // Sitting: the hips go on the seat, so the whole figure drops by the height of the hips.
    if (!m.sit && !m.air && !this.hipH) this.hipH = this.minu.userData.legs[0].getWorldPosition(this._hip ??= new THREE.Vector3()).y - this.minu.position.y;
    if (m.sit) this.minu.position.y = y + SEATS[m.sit.kind].y + 0.08 - (this.hipH || 0.7);
    let d = m.face - this.minu.rotation.y;
    d = Math.atan2(Math.sin(d), Math.cos(d));
    const turn = d * Math.min(1, dt * 12);
    this.minu.rotation.y += turn;
    this.gait.speed = lv.stairs ? 3 : m.speed;
    this.gait.air = m.air && !lv.stairs;
    this.gait.vy = m.vy;
    this.gait.sit = !!m.sit;
    this.gait.nap = lv.napT > 0;
    this.gait.turn = dt > 0 ? turn / dt : 0;
    animateKid(this.minu, dt, m.moving || !!lv.stairs, !!m.holding, t, this.gait);
    this.gait.land = 0;
    // Little puffs of dust from running feet.
    if (m.moving && !m.air && m.speed > 4.6 && !lv.stairs) {
      const ph = Math.floor(this.minu.userData.phase / Math.PI);
      if (ph !== this.lastStep) { this.lastStep = ph; this.dust(m.x, y, m.z, 1); }
    }

    // The floors above Minu hide, so the camera can see in. In the basement the whole house and
    // the garden hide, and the earth around the basement shows instead.
    const vf = this.forceUp ?? (lv.state === 'win' || y > FLOOR_H * 0.5 ? 1 : y < -FLOOR_H * 0.5 ? -1 : 0);
    this.parts.storeys[1].visible = vf === 1;
    const shaft = (this._shaft ??= this.parts.storeys[0].getObjectByName('stairShaft'));
    if (shaft) shaft.visible = vf === 0;
    this.decor.update(vf, this.minu.position, lv.lights);
    this.parts.storeys[0].visible = vf >= 0;
    this.parts.foundation.visible = vf >= 0;
    this.parts.basement.visible = vf === -1;
    this.outdoors.group.visible = vf >= 0;
    this.jinu.visible = vf === 1;
    this.mom.visible = vf === 1;
    // Mom turns to Minu when they talk, and folds her arms if Minu's been making mischief.
    {
      const mo = this.mom;
      const want = lv.momT > 0 ? Math.atan2(m.x - SPOTS.mom.x, m.z - SPOTS.mom.z) : Math.PI / 2;
      let d = want - mo.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d));
      mo.rotation.y += d * Math.min(1, dt * 6);
      animateKid(mo, dt, false, false, t);
      if (lv.momT > 0) mo.userData.arms[1].rotation.x = -0.9 + Math.sin(t * 6) * 0.25;
    }
    if (this.scold.on) this.updateScold(dt);
    for (const g of this.itemGroups.values()) g.visible = g.userData.floor === vf || (g.userData.floor === 0 && vf === 1);
    for (const g of this.marbleMeshes) {
      const u = g.userData;
      if (u.gone !== undefined) {
        // picked up: zips up and shrinks away
        u.gone += dt;
        g.position.y += dt * 3;
        g.scale.setScalar(Math.max(0.001, 1 - u.gone * 2.5));
        g.visible = u.gone < 0.4 && u.b.floor === vf;
        continue;
      }
      g.visible = !u.b.got && (u.b.floor === vf || (u.b.floor === 0 && vf === 1));
      u.swirl.rotation.y = t * 1.6 + u.b.i;
      u.swirl.rotation.x = t * 0.9;
      g.position.y = u.base + Math.sin(t * 2.2 + u.b.i) * 0.05;
    }

    // Held thing, carried overhead.
    if ((this.held?.id ?? null) !== m.holding) {
      if (this.held) this.minu.userData.hands.remove(this.held.group);
      this.held = null;
      if (m.holding) {
        const g = makeItem(m.holding);
        g.scale.setScalar(0.85);
        keepReadable(g, this.layout.flip);
        this.minu.userData.hands.add(g);
        this.held = { id: m.holding, group: g };
      }
    }

    // Whatever Minu handed Jinu, in Jinu's hands (until he uses it or pushes it back out).
    const jh = lv.jinuHas?.id ?? null;
    if ((this.jinuHeld?.id ?? null) !== jh) {
      if (this.jinuHeld) this.jinu.userData.hands.remove(this.jinuHeld.group);
      this.jinuHeld = null;
      if (jh) {
        const g = makeItem(jh);
        g.scale.setScalar(0.7);
        keepReadable(g, this.layout.flip);
        this.jinu.userData.hands.add(g);
        this.jinuHeld = { id: jh, group: g };
      }
    }

    // The floating star shows where to go next (the stairs, if it's on the other floor).
    const tg = lv.state === 'play' && lv.rhinoRun === null && !lv.stairs ? lv.guide() : null;
    if (tg && !tg.pack) {
      const gy = tg.floor * FLOOR_H + Math.max(1.3, (tg.y ?? 0) + 1.1) + Math.sin(t * 3) * 0.12;
      const want = new THREE.Vector3(tg.x, gy, tg.z + 0.2);
      if (!this.guideStar.visible) this.guideStar.position.copy(want);
      this.guideStar.visible = true;
      this.guideStar.position.lerp(want, Math.min(1, dt * 6));
      this.guideStar.rotation.y = t * 2;
      this.updateTrail(dt, t, tg);
    } else {
      this.guideStar.visible = false;
      this.updateTrail(dt, t, null);
    }
    this.guideTarget = tg;

    // Ring under what A would use.
    const near = lv.busy() ? null : lv.nearest();
    if (near) {
      const p = near.kind === 'spot' ? SPOTS[near.name] : lv.item(near.uid);
      this.ring.visible = true;
      this.ring.position.set(p.x, p.floor * FLOOR_H + 0.03, p.z + 0.1);
      this.ring.scale.setScalar(1 + Math.sin(t * 6) * 0.08);
    } else {
      this.ring.visible = false;
    }

    // Toaster glow.
    // the microwave's light is on (and flickers a little) while it runs
    const nuking = lv.toaster > 0 || lv.shoeToast > 0 || lv.cooking?.kind === 'toaster';
    this.parts.toasterGlow.visible = nuking;
    if (nuking) this.parts.toasterGlow.material.opacity = 0.65 + Math.sin(t * 9) * 0.1;

    // Rhino charge.
    if (lv.rhinoRun !== null) {
      this.rhino.visible = true;
      this.rhino.position.set(lv.rhinoRun, FLOOR_H + Math.abs(Math.sin(t * 20)) * 0.08, RHINO.z);
      this.rhino.rotation.y = -Math.PI / 2;
      if (Math.random() < dt * 30) this.puff(lv.rhinoRun + 0.4, FLOOR_H, RHINO.z);
    } else {
      this.rhino.visible = false;
    }

    // Jinu waits in the bathroom, tapping his foot, and turns to the door when he talks.
    if (lv.state !== 'win') {
      this.jinu.position.set(JINU_AT[0], FLOOR_H + (lv.jinuT > 0 ? Math.abs(Math.sin(t * 8)) * 0.06 : 0), JINU_AT[1]);
      this.jinu.rotation.y = lv.jinuT > 0 ? 1.2 : Math.sin(t * 0.7) * 0.5;
      animateKid(this.jinu, dt, false, false, t);
      this.jinu.userData.arms[1].rotation.x = lv.jinuT > 0 ? -2.4 + Math.sin(t * 10) * 0.3 : 0;
      // SUPER MAD: Jinu stomps, both fists up, the door rattles and steam puffs out over it.
      const h = this.parts.doorHinge;
      if (lv.madT > 0) {
        this.jinu.position.y = FLOOR_H + Math.abs(Math.sin(t * 18)) * 0.18;
        this.jinu.userData.arms[0].rotation.x = -2.6 + Math.sin(t * 14) * 0.4;
        this.jinu.userData.arms[1].rotation.x = -2.6 - Math.sin(t * 14) * 0.4;
        h.rotation.y = DOOR_SHUT + Math.sin(t * 40) * 0.05 * Math.min(1, lv.madT);
        if (Math.random() < dt * 14) this.puff(SPOTS.door.x + 0.1, FLOOR_H + 2.4, SPOTS.door.z + (Math.random() - 0.5) * 1.2);
      } else if (h.rotation.y !== DOOR_SHUT) {
        h.rotation.y = DOOR_SHUT;
      }
    }

    // The basement TV: flickering cartoon colours while it's on.
    this.tvMesh ??= this.root.getObjectByName('tv');
    if (this.tvMesh) {
      const m = this.tvMesh.material;
      if (this.tvOn) { m.emissive.setHSL((t * 0.4) % 1, 0.7, 0.35 + Math.sin(t * 13) * 0.08); m.emissiveIntensity = 1.4; }
      else if (m.emissiveIntensity) { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 0; }
    }

    // Light switches flip, the kitchen tap runs, the cupboard door swings open.
    for (const [name, sw] of Object.entries(SWITCHES)) {
      const nub = (this._nubs ??= {})[name] ??= this.root.getObjectByName(`${name}Nub`);
      if (nub) nub.rotation.x = lv.lights[sw] ? -0.35 : 0.35;
    }
    this.tapWater ??= this.root.getObjectByName('tapWater');
    if (this.tapWater) {
      this.tapWater.visible = lv.tapOn;
      if (lv.tapOn) this.tapWater.scale.x = this.tapWater.scale.z = 1 + Math.sin(t * 40) * 0.15;
    }
    this.cupDoor ??= this.root.getObjectByName('cupboardDoor');
    if (this.cupDoor) {
      const want = lv.cupboardT > 0 ? -1.7 : 0;
      this.cupDoor.rotation.y += (want - this.cupDoor.rotation.y) * Math.min(1, dt * 10);
    }

    this.showerWater ??= this.root.getObjectByName('showerWater');
    if (this.showerWater) {
      this.showerWater.visible = lv.showerOn;
      if (lv.showerOn) this.showerWater.position.y = 1.1 - ((t * 3) % 0.3);
    }

    // The washer dances while it rumbles.
    this.washerMesh ??= this.root.getObjectByName('washer');
    if (this.washerMesh) {
      const w = this.washerMesh, on = lv.washerT > 0;
      w.rotation.z = on ? Math.sin(t * 31) * 0.04 : 0;
      w.rotation.y = on ? Math.sin(t * 7) * 0.06 : 0;
      w.position.y = on ? Math.abs(Math.sin(t * 23)) * 0.05 : 0;
    }

    // Win: the door opens and Jinu comes out into the hall.
    if (lv.state === 'win') {
      this.winT += dt;
      const h = this.parts.doorHinge;
      h.rotation.y += (DOOR_SHUT + 1.6 - h.rotation.y) * Math.min(1, dt * 3);
      if (this.winT > 0.5) {
        const k = Math.min(1, (this.winT - 0.5) / 1.6);
        const x0 = JINU_AT[0], x1 = SPOTS.door.x + 1.3;
        this.jinu.position.set(x0 + (x1 - x0) * k, FLOOR_H, JINU_AT[1] + (SPOTS.door.z - JINU_AT[1]) * Math.min(1, k * 3));
        this.jinu.rotation.y = k < 1 ? Math.PI / 2 : 0;
        animateKid(this.jinu, dt, k < 1, false, t);
        if (k >= 1) this.jinu.position.y = FLOOR_H + Math.abs(Math.sin(t * 6)) * 0.25;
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
      if (f.o.position.y < f.floorY + 0.02 && !f.fade) { f.o.position.y = f.floorY + 0.02; f.v.set(0, 0, 0); }
      if (f.life <= 0) this.root.remove(f.o);
    }
    this.flying = this.flying.filter((f) => f.life > 0);

    // Steam on hot waffles.
    for (const g of this.itemGroups.values()) {
      if (g.userData.steam && g.visible && Math.random() < dt * (g.userData.smoke ? 9 : 4)) {
        const p = ball(g.userData.smoke ? '#8a8580' : '#ffffff', 0.05, [g.position.x + (Math.random() - 0.5) * 0.2, g.position.y + 0.15, g.position.z], { lo: true, shadow: false });
        this.root.add(p);
        this.flying.push({ o: p, v: new THREE.Vector3(0, 0.6, 0), life: 0.9, g: 0, fade: true, floorY: 0 });
      }
    }
  }

  onEvent(e) {
    if (e.type === 'sound') audio.play(e.name);
    const m = this.lv.minu;
    if (e.type === 'land') { this.gait.land = Math.min(1, e.hit / 6); this.dust(m.x, this.minuY(), m.z, 5); }
    if (e.type === 'bounce') { this.gait.land = 0.7; }
    if (e.type === 'marble') {
      const g = this.marbleMeshes[e.i];
      g.userData.gone = 0;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const p = ball('#fff6c8', 0.035, [g.position.x, g.position.y, g.position.z], { lo: true, shadow: false });
        this.root.add(p);
        this.flying.push({ o: p, v: new THREE.Vector3(Math.cos(a) * 1.6, 1 + Math.random(), Math.sin(a) * 1.6), life: 0.5, g: 0.3, fade: true, floorY: -99 });
      }
    }
    if (e.type === 'jump') { this.gait.land = -0.25; this.dust(m.x, this.minuY(), m.z, 3); }
    if (e.type === 'piano') this.onPiano?.();
    if (e.type === 'momchat') this.onMomChat?.(e.line);
    if (e.type === 'momscold') this.startScold(e.lines);
    if (e.type === 'tv') this.tvOn = e.on;
    if (e.type === 'laundry') {
      for (const p of this.parts.laundryPieces) {
        const w = p.getWorldPosition(new THREE.Vector3());
        const c = p.clone();
        c.position.copy(w);
        this.root.add(c);
        this.flying.push({ o: c, v: new THREE.Vector3((Math.random() - 0.3) * 4, 3 + Math.random() * 3, (Math.random() - 0.2) * 3), life: 1.6, g: 1, floorY: FLOOR_H });
        p.visible = false;
      }
      this.spots.laundry.visible = false;
    }
  }

  // Soft dust kicked up by feet: n little puffs that drift out and fade.
  dust(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2;
      const p = ball('#e9dccb', 0.05 + Math.random() * 0.05, [x + Math.cos(a) * 0.15, y + 0.05, z + Math.sin(a) * 0.15], { lo: true, shadow: false });
      this.root.add(p);
      this.flying.push({ o: p, v: new THREE.Vector3(Math.cos(a) * 0.8, 0.35 + Math.random() * 0.3, Math.sin(a) * 0.8), life: 0.45, g: 0, fade: true, floorY: y });
    }
  }

  puff(x, y, z) {
    const p = ball('#efe6d8', 0.12 + Math.random() * 0.1, [x, y + 0.15, z + (Math.random() - 0.5) * 0.4], { lo: true, shadow: false });
    this.root.add(p);
    this.flying.push({ o: p, v: new THREE.Vector3(1, 0.8, (Math.random() - 0.5)), life: 0.5, g: 0, fade: true, floorY: y });
  }

  confetti() {
    const cols = ['#ffd23f', '#e85d5d', '#3d7fd9', '#6cc070', '#c78ad9'];
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.08, 0.12), new THREE.MeshBasicMaterial({ color: cols[Math.floor(Math.random() * cols.length)], side: THREE.DoubleSide }));
    p.position.set(SPOTS.door.x + 1.8 + (Math.random() - 0.5) * 3, FLOOR_H + 3.0, SPOTS.door.z - 1 + Math.random() * 2);
    this.root.add(p);
    this.flying.push({ o: p, v: new THREE.Vector3((Math.random() - 0.5) * 1.5, -0.5, 0), life: 3, g: 0.08, floorY: FLOOR_H });
  }

  // Keep the 3D things in step with the rules.
  syncItems() {
    const seen = new Set();
    for (const f of this.lv.floor) {
      seen.add(f.uid);
      let g = this.itemGroups.get(f.uid);
      if (!g) {
        g = new THREE.Group();
        const model = makeItem(f.id);
        model.scale.setScalar(1.25);   // a bit bigger than life, easier to see
        keepReadable(model, this.layout.flip);
        g.add(model);
        g.userData.floor = f.floor;
        g.userData.target = { kind: 'item', uid: f.uid };
        g.userData.steam = model.userData.steam;
        g.userData.smoke = model.userData.smoke;
        g.position.set(f.x, f.floor * FLOOR_H + f.y, f.z);
        g.scale.setScalar(0.01);       // pop in
        g.userData.grow = 0;
        this.root.add(g);
        this.itemGroups.set(f.uid, g);
      }
      if (f.fly || g.userData.flew) {
        // thrown: follow it through the air, tumbling a little
        g.position.set(f.x, f.floor * FLOOR_H + f.y, f.z);
        g.userData.flew = !!f.fly;
        if (f.fly) g.rotation.y += 0.25;
      }
      if (f.steam && !g.userData.steam) g.userData.steam = true;
      if (f.smoke && !g.userData.smoke) g.userData.steam = g.userData.smoke = true;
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

  // Things that move gently all the time, even on the title screen: trees, beams, dust.
  ambient(t) {
    this.outdoors.animate(t);
    this.beams.animate(t);
  }

  // Where the camera looks: follow Minu along the house and between the floors.
  cameraFocus(dt, viewW) {
    const lv = this.lv;
    let x = this.worldX(lv.state === 'win' ? SPOTS.door.x + 1.8 : lv.minu.x);
    const half = viewW / 2 - 0.4;
    x = Math.max(half, Math.min(HOUSE_W - half, x));
    if (half * 2 > HOUSE_W) x = HOUSE_W / 2;
    this.camX += (x - this.camX) * Math.min(1, dt * 3.5);
    this.camY += (this.minuY() - this.camY) * Math.min(1, dt * 4);
    // The house is deep, so the camera also follows Minu toward the back rooms (a little less than all the way).
    const z = Math.max(-5.2, Math.min(5.6, lv.state === 'win' ? SPOTS.door.z : lv.minu.z));
    this.camZ += (z - this.camZ) * Math.min(1, dt * 3);
    return { x: this.camX, y: this.camY, z: this.camZ };
  }

  // For the HUD: where on screen is a 3D point? null when behind the camera.
  // Takes the rules' coordinates.
  // Mom comes to Minu wherever he is and stands beside him (on open floor, in front of him if she
  // can), and he turns to face her.
  startScold(lines) {
    const m = this.lv.minu, D = 1.25, SLIDE = 0.7;
    const turns = [0, 0.6, -0.6, 1.2, -1.2, 1.8, -1.8, 2.4, -2.4, Math.PI];
    const fits = (a, d) => walkable(m.x + Math.sin(a) * d, m.z + Math.cos(a) * d, m.floor);
    const a = m.face + (turns.find((k) => fits(m.face + k, D) && fits(m.face + k, D + SLIDE))
      ?? turns.find((k) => fits(m.face + k, D)) ?? 0);
    m.face = a;
    this.scoldAt = { side: { x: Math.sin(a), z: Math.cos(a) }, dist: D, slide: SLIDE };
    this.scold.start(lines.map((l) => (l === 'BONK' ? BONK_LINE : l)), 'Mom saw that!');
  }

  updateScold(dt) {
    const head = this.root.worldToLocal(this.minu.userData.head.getWorldPosition(new THREE.Vector3()));
    const { side, dist, slide } = this.scoldAt;
    this.mom.visible = true;
    this.scoldLine = this.scold.update(dt, {
      head, floor: this.minuY(), side, dist, from: side, slide,
      screen: () => this.screenOf(head.x, head.y + 0.1, head.z, innerWidth, innerHeight),
    });
    if (!this.scold.on) {
      // back to her room
      this.mom.visible = this.minuY() > FLOOR_H * 0.5;
      this.mom.position.set(SPOTS.mom.x, FLOOR_H, SPOTS.mom.z);
      this.mom.rotation.set(0, Math.PI / 2, 0);
      this.mom.userData.head.rotation.set(0, 0, 0);
      this.lv.scoldDone();
    }
  }

  screenOf(x, y, z, w, h) {
    const v = new THREE.Vector3(this.worldX(x), y, z).project(this.camera);
    if (v.z > 1) return null;
    return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h, on: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 };
  }

  // Is a point to the camera's right (> 0) or left (< 0)? Works for points behind it too.
  sideOf(x, y, z) {
    return new THREE.Vector3(this.worldX(x), y, z).applyMatrix4(this.camera.matrixWorldInverse).x;
  }

  get roomName() { return this.lv.roomName; }
}

export { ITEMS };
