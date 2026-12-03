// Level 1: Telemachus. 7:30 am, a point-and-click adventure.
//
// Jinu is locked in the bathroom, calling out demands through the door. Minu
// runs around four rooms to meet them and pack the backpack before the bus.
//
// This file is only the rules, with no drawing, so it can be tested on its
// own. The house is a row of four rooms, each ROOM_W wide, seen from the front
// like a dollhouse. x runs left to right, z runs from the back wall (-3) to the
// front edge (+3), and y is up.

export const ROOM_W = 8;
export const ROOMS = ['Bedroom', 'Hallway', 'Kitchen', 'Living room'];
export const HOUSE_W = ROOM_W * ROOMS.length;
export const BACK_Z = -3;
export const WALK = { zMin: -2.2, zMax: 2.4, pad: 0.45 };
// The doorways between rooms are near the front of each inside wall.
export const DOOR = { z: 1.1, half: 0.85 };

export const SPEED = 3.4;          // Minu's walking speed, units per second
export const REACH = 1.5;          // how close Minu must be to use something
export const BUS_TIME = 300;       // the bus clock, in seconds (5 minutes)
export const NEW_DEMAND_EVERY = 30;
export const HINT_AFTER = 20;

export const ITEMS = {
  frozen: 'Frozen waffle',
  hotwaffle: 'Hot waffle',
  milk: 'Milk',
  cup: 'Cup',
  glass: 'Glass of milk',
  shirt: 'Basketball shirt',
  socks: 'Dino socks',
  sneakers: 'Red sneakers',
  lunchbox: 'Lunchbox',
  homework: 'Homework',
  bob: 'Bob',
  yellowy: 'Yellowy',
  rhino: 'Rhino',
};
export const PACK = ['lunchbox', 'homework', 'bob', 'yellowy', 'rhino'];

export const DEMANDS = [
  ['glass', 'I want milk!'],
  ['hotwaffle', 'And waffles! Hot ones!'],
  ['shirt', 'Bring me my basketball shirt from the dresser!'],
  ['socks', 'I need my dino socks!'],
  ['sneakers', 'Where are my red sneakers?'],
];
export const DEMAND_SHORT = {
  glass: 'milk', hotwaffle: 'waffles', shirt: 'shirt', socks: 'socks', sneakers: 'sneakers',
};

// Things Minu can use. x, z is where the thing is; the approach point is
// where Minu stands to use it.
export const SPOTS = {
  dresser: { x: 4.9, z: -2.45, ax: 4.9, az: -1.3, label: 'Dresser' },
  laundry: { x: 4.9, z: -1.15, ax: 4.9, az: 0.05, label: 'Laundry pile' },
  door: { x: 12, z: -2.9, ax: 12, az: -1.9, label: 'Bathroom door' },
  freezer: { x: 17.4, z: -2.25, ax: 17.4, az: -1.15, label: 'Freezer' },
  fridge: { x: 19.1, z: -2.4, ax: 19.1, az: -1.3, label: 'Fridge' },
  toaster: { x: 22.6, z: -2.45, ax: 22.6, az: -1.4, label: 'Toaster' },
};

// Where things start: [id, x, y, z]. y is the height of what they sit on.
export const START_ITEMS = [
  ['bob', 1.9, 0.62, -1.9],
  ['socks', 7.0, 0, 1.4],
  ['cup', 20.6, 0.82, 0.3],
  ['lunchbox', 23.4, 0, 0.9],
  ['yellowy', 26.0, 0.55, -1.9],
  ['homework', 28.7, 0.5, 0.2],
  ['sneakers', 30.9, 0, -1.5],
];
const HOT_WAFFLE_AT = [23.5, 0.95, -2.4];
const RHINO_REST = [6.4, 0, -0.95];
export const RHINO_Z = RHINO_REST[2];

const HINTS = {
  glass: 'Milk is in the fridge. Pour it into the cup on the kitchen table!',
  hotwaffle: 'Waffles are in the freezer. Warm one up in the toaster!',
  shirt: 'The shirt is in the dresser in the bedroom.',
  socks: 'The dino socks are on the bedroom floor.',
  sneakers: 'The red sneakers are by the front door, in the living room.',
  lunchbox: "Jinu's lunchbox is in the kitchen. Pick it up and put it in the backpack.",
  homework: 'The homework is on the living room table. Put it in the backpack.',
  bob: "Don't forget me! I'm on the bed. Put me in the backpack.",
  yellowy: 'Yellowy is on the living room couch. Put her in the backpack.',
  rhino: 'Rhino is under the laundry pile. Tap the pile!',
};

export const roomOf = (x) => Math.max(0, Math.min(ROOMS.length - 1, Math.floor(x / ROOM_W)));
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);

export class Level1 {
  constructor() {
    this.minu = { x: 10.5, z: 0.8, face: 0, holding: null, moving: false };
    this.floor = START_ITEMS.map(([id, x, y, z], i) => ({ uid: i + 1, id, x, y, z }));
    this.nextUid = this.floor.length + 1;
    this.packed = [];
    this.delivered = [];
    this.active = [0, 1];            // indexes into DEMANDS
    this.nextDemand = 2;
    this.demandTimer = NEW_DEMAND_EVERY;
    this.laundry = true;
    this.toaster = 0;                // seconds left toasting
    this.clock = BUS_TIME;
    this.idle = 0;
    this.msg = null; this.msgT = 0;
    this.jinuSay = DEMANDS[0][1] + ' ' + DEMANDS[1][1];
    this.jinuT = 5;
    this.hint = null; this.hintT = 0;
    this.rhinoRun = null;            // x while Rhino charges
    this.state = 'play';             // play, honk, win
    this.stateT = 0;
    this.t = 0;
    this.attempts = 1;
    this.firstItem = null;
    this.path = [];                  // waypoints Minu is walking along
    this.pending = null;             // what to use when Minu arrives
    this.steer = { x: 0, z: 0 };     // keyboard or stick direction
    this.events = [];                // sounds and moments for the scene
  }

  // -- small helpers -------------------------------------------------------
  emit(type, data) { this.events.push({ type, ...data }); }
  sound(name) { this.emit('sound', { name }); }
  say(text, t = 2.5) { this.msg = text; this.msgT = t; }
  talk(text, t = 2.5) { this.jinuSay = text; this.jinuT = t; }
  progress() { this.idle = 0; this.hintT = 0; }
  get room() { return roomOf(this.minu.x); }
  exists(id) { return this.minu.holding === id || this.floor.some((f) => f.id === id); }
  activeIds() { return this.active.map((i) => DEMANDS[i][0]); }
  item(uid) { return this.floor.find((f) => f.uid === uid); }
  busy() { return this.state !== 'play' || this.rhinoRun !== null; }

  // -- walking ---------------------------------------------------------------
  // Keep a point inside the room it is in.
  clampToRoom(x, z) {
    const r = roomOf(x);
    const lo = r * ROOM_W + WALK.pad;
    const hi = (r + 1) * ROOM_W - WALK.pad;
    return [clamp(x, lo, hi), clamp(z, WALK.zMin, WALK.zMax)];
  }

  // A path from Minu to (x, z) that goes through the doorways.
  planPath(x, z) {
    [x, z] = this.clampToRoom(x, z);
    const from = this.room;
    const to = roomOf(x);
    const pts = [];
    const step = to > from ? 1 : -1;
    for (let r = from; r !== to; r += step) {
      const wall = (step > 0 ? r + 1 : r) * ROOM_W;
      pts.push([wall - step * 0.6, DOOR.z], [wall + step * 0.6, DOOR.z]);
    }
    pts.push([x, z]);
    return pts;
  }

  walkTo(x, z, then = null) {
    if (this.busy()) return;
    this.path = this.planPath(x, z);
    this.pending = then;
  }

  // Walk over to a thing and use it when there.
  goUse(target) {
    if (this.busy()) return;
    const p = this.approach(target);
    if (!p) return;
    if (dist(this.minu.x, this.minu.z, p[0], p[1]) < 0.15) {
      this.path = []; this.pending = null;
      this.use(target);
      return;
    }
    this.walkTo(p[0], p[1], target);
  }

  approach(target) {
    if (target.kind === 'spot') {
      const s = SPOTS[target.name];
      return [s.ax, s.az];
    }
    const f = this.item(target.uid);
    if (!f) return null;
    // Stand in front of it, or right next to it if it is on the floor.
    const [x, z] = this.clampToRoom(f.x, f.y > 0.1 ? f.z + 1.0 : f.z + 0.7);
    return [x, z];
  }

  setSteer(x, z) {
    this.steer.x = x; this.steer.z = z;
    if (x || z) { this.path = []; this.pending = null; }
  }

  moveMinu(dt) {
    const m = this.minu;
    let dx = 0, dz = 0;
    if (this.steer.x || this.steer.z) {
      const len = Math.hypot(this.steer.x, this.steer.z);
      dx = this.steer.x / len; dz = this.steer.z / len;
      const nx = m.x + dx * SPEED * dt;
      const nz = clamp(m.z + dz * SPEED * dt, WALK.zMin, WALK.zMax);
      // Only pass between rooms through a doorway.
      const inDoor = Math.abs(nz - DOOR.z) < DOOR.half;
      const r = roomOf(m.x);
      const lo = r * ROOM_W + (inDoor && r > 0 ? -1 : WALK.pad);
      const hi = (r + 1) * ROOM_W - (inDoor && r < ROOMS.length - 1 ? -1 : WALK.pad);
      m.x = clamp(nx, Math.max(lo, WALK.pad), Math.min(hi, HOUSE_W - WALK.pad));
      // Do not slide sideways out of a doorway into a wall.
      const nr = roomOf(m.x);
      const edge = Math.min(m.x - nr * ROOM_W, (nr + 1) * ROOM_W - m.x);
      m.z = edge < WALK.pad ? clamp(nz, DOOR.z - DOOR.half, DOOR.z + DOOR.half) : nz;
      m.moving = true;
    } else if (this.path.length) {
      const [tx, tz] = this.path[0];
      const d = dist(m.x, m.z, tx, tz);
      const go = SPEED * dt;
      if (d <= go) {
        m.x = tx; m.z = tz;
        this.path.shift();
        if (!this.path.length && this.pending) {
          const p = this.pending;
          this.pending = null;
          this.use(p);
        }
      } else {
        dx = (tx - m.x) / d; dz = (tz - m.z) / d;
        m.x += dx * go; m.z += dz * go;
      }
      m.moving = this.path.length > 0;
    } else {
      m.moving = false;
    }
    if (dx || dz) m.face = Math.atan2(dx, dz);
  }

  // -- update ---------------------------------------------------------------
  update(dt) {
    this.t += dt;
    if (this.msgT > 0) this.msgT -= dt;
    if (this.jinuT > 0) this.jinuT -= dt;
    if (this.state === 'win') { this.stateT += dt; return; }
    if (this.state === 'honk') { this.stateT += dt; return; }

    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.state = 'honk'; this.stateT = 0;
      this.path = []; this.pending = null;
      this.minu.moving = false;
      this.sound('honk');
      this.emit('honk');
      return;
    }

    // New demands through the door.
    if (this.nextDemand < DEMANDS.length) {
      this.demandTimer -= dt;
      if (!this.active.length && this.demandTimer > 4) this.demandTimer = 4;
      if (this.demandTimer <= 0) {
        this.active.push(this.nextDemand);
        this.talk(DEMANDS[this.nextDemand][1], 4);
        this.nextDemand += 1;
        this.demandTimer = NEW_DEMAND_EVERY;
        this.sound('blip');
        if (this.room !== 1) this.say(`Jinu yells: "${this.jinuSay}"`, 3.5);
      }
    }

    // Toaster.
    if (this.toaster > 0) {
      this.toaster -= dt;
      if (this.toaster <= 0) {
        this.addItem('hotwaffle', ...HOT_WAFFLE_AT);
        this.sound('pop');
        if (this.room === 2) this.say('Pop! A hot waffle.');
      }
    }

    // Rhino charging through the laundry.
    if (this.rhinoRun !== null) {
      this.rhinoRun += 6.5 * dt;
      if (this.rhinoRun > 4.4 && this.laundry) {
        this.laundry = false;
        this.emit('laundry');
      }
      if (this.rhinoRun >= RHINO_REST[0]) {
        this.addItem('rhino', ...RHINO_REST);
        this.rhinoRun = null;
        this.say('Rhino cleared the way!');
      }
      return;
    }

    // Hints from Bob after a while with no progress.
    this.idle += dt;
    if (this.idle > HINT_AFTER && this.hintT <= 0) {
      this.hint = this.makeHint();
      this.hintT = 6;
      this.idle = 0;
      this.sound('blip');
    }
    if (this.hintT > 0) this.hintT -= dt;

    this.moveMinu(dt);
    this.checkWin();
  }

  addItem(id, x, y, z) {
    const f = { uid: this.nextUid++, id, x, y, z };
    this.floor.push(f);
    return f;
  }

  // -- using things ---------------------------------------------------------
  // The A button: use whatever is closest.
  actNearest() {
    if (this.busy()) return;
    const m = this.minu;
    let best = null, bd = REACH;
    for (const [name, s] of Object.entries(SPOTS)) {
      if (name === 'laundry' && !this.laundry) continue;
      const d = Math.min(dist(m.x, m.z, s.x, s.z), dist(m.x, m.z, s.ax, s.az));
      if (d < bd) { best = { kind: 'spot', name }; bd = d; }
    }
    for (const f of this.floor) {
      const d = dist(m.x, m.z, f.x, f.z);
      if (d < bd) { best = { kind: 'item', uid: f.uid }; bd = d; }
    }
    if (best) this.use(best);
    else if (m.holding) this.drop();
  }

  use(target) {
    if (this.busy()) return false;
    if (target.kind === 'spot') return this.useSpot(target.name);
    const f = this.item(target.uid);
    if (!f) return false;
    const h = this.minu.holding;
    if (h && this.combine(h, f)) return true;
    if (h) this.drop();
    this.floor.splice(this.floor.indexOf(f), 1);
    this.minu.holding = f.id;
    this.sound('pick');
    this.say(ITEMS[f.id]);
    this.progress();
    return true;
  }

  drop() {
    const m = this.minu;
    if (!m.holding) return;
    const [x, z] = this.clampToRoom(m.x + Math.sin(m.face) * 0.6, m.z + Math.cos(m.face) * 0.6);
    this.addItem(m.holding, x, 0, z);
    m.holding = null;
    this.sound('drop');
  }

  useSpot(kind) {
    const m = this.minu;
    const h = m.holding;
    if (kind === 'laundry') {
      if (!this.laundry) return false;
      this.rhinoRun = 0.3;
      this.path = []; this.pending = null; m.moving = false;
      this.sound('rhino');
      this.say('RHINO CHARGES!', 2);
      this.emit('rhino');
      this.progress();
      return true;
    }
    if (kind === 'door') {
      const ids = this.activeIds();
      if (!h) {
        this.talk(ids.length ? this.active.map((i) => DEMANDS[i][1]).join(' ') : "I'm almost ready!", 4);
        return true;
      }
      if (ids.includes(h)) {
        this.delivered.push(this.active.splice(ids.indexOf(h), 1)[0]);
        m.holding = null;
        if (this.firstItem === null) this.firstItem = h;
        this.sound('deliver');
        this.emit('deliver', { id: h });
        this.talk("Thanks! You're the best, Minu!");
        this.progress();
        return true;
      }
      if (DEMANDS.some((d) => d[0] === h)) this.talk("I didn't ask for that... yet!");
      else if (PACK.includes(h)) this.talk('That goes in my backpack!');
      else this.talk("That's not what I asked for!");
      this.sound('wrong');
      return true;
    }
    if (kind === 'freezer') {
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('frozen') || this.exists('hotwaffle') || this.toaster > 0 || this.delivered.includes(1)) {
        this.say('Only ice cubes left.');
      } else {
        m.holding = 'frozen';
        this.sound('pick');
        this.say('Brr! A frozen waffle.');
        this.progress();
      }
      return true;
    }
    if (kind === 'fridge') {
      if (h === 'cup') {
        m.holding = 'glass';
        this.sound('pour');
        this.say('Glug glug. A glass of milk!');
        this.progress();
        return true;
      }
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('milk') || this.exists('glass') || this.delivered.includes(0)) {
        this.say('Just carrots and pickles.');
      } else {
        m.holding = 'milk';
        this.sound('pick');
        this.say('Milk! Now it needs a cup.');
        this.progress();
      }
      return true;
    }
    if (kind === 'toaster') {
      if (h === 'frozen') {
        m.holding = null;
        this.toaster = 2.5;
        this.sound('pop');
        this.say('Into the toaster...');
        this.progress();
        return true;
      }
      if (h) { this.say('Only waffles go in the toaster.'); return false; }
      this.say(this.toaster > 0 ? 'Toasting...' : 'A toaster. Waffles go in here.');
      return true;
    }
    if (kind === 'dresser') {
      if (this.laundry) { this.say("The laundry pile is in the way!"); return false; }
      if (h) { this.say('Your hands are full.'); return false; }
      if (this.exists('shirt') || this.delivered.includes(2)) {
        this.say('Just pajamas in here.');
      } else {
        m.holding = 'shirt';
        this.sound('pick');
        this.say('The basketball shirt!');
        this.progress();
      }
      return true;
    }
    return false;
  }

  combine(h, f) {
    if ((h === 'milk' && f.id === 'cup') || (h === 'cup' && f.id === 'milk')) {
      this.floor.splice(this.floor.indexOf(f), 1);
      this.minu.holding = 'glass';
      this.sound('pour');
      this.say('Glug glug. A glass of milk!');
      this.progress();
      return true;
    }
    return false;
  }

  // The B button: pack what Minu holds, or say the backpack should open.
  pack() {
    if (this.busy()) return 'busy';
    const h = this.minu.holding;
    if (PACK.includes(h)) {
      this.packed.push(h);
      this.minu.holding = null;
      this.sound('pack');
      this.emit('packed', { id: h });
      this.say(`Packed ${ITEMS[h]}!`);
      this.progress();
      this.checkWin();
      return 'packed';
    }
    if (h) {
      this.sound('wrong');
      this.say(DEMANDS.some((d) => d[0] === h) ? 'That is for Jinu. Take it to the bathroom door!' : "That doesn't go in the backpack.");
      return 'no';
    }
    return 'open';
  }

  retry() {
    if (this.state !== 'honk') return;
    this.state = 'play';
    this.clock = BUS_TIME;
    this.attempts += 1;
  }

  checkWin() {
    if (this.state !== 'play') return;
    if (this.delivered.length === DEMANDS.length && this.packed.length === PACK.length) {
      this.state = 'win'; this.stateT = 0;
      this.path = []; this.pending = null;
      // Step aside so Jinu can come out, and turn to face the camera.
      Object.assign(this.minu, { x: SPOTS.door.x - 0.9, z: -0.4, face: 0, moving: false });
      this.sound('win');
      this.emit('win');
    }
  }

  // What the day remembers for Dad's questions in Level 17.
  memory() {
    return { l1_time_left: Math.floor(this.clock), l1_first: this.firstItem || 'glass', l1_attempts: this.attempts };
  }

  // -- hints and guidance ---------------------------------------------------
  needs() {
    return [...this.activeIds(), ...PACK.filter((p) => !this.packed.includes(p))];
  }

  makeHint() {
    const h = this.minu.holding;
    if (this.activeIds().includes(h)) return `Take the ${ITEMS[h].toLowerCase()} to the bathroom door!`;
    if (PACK.includes(h)) return 'Put it in the backpack!';
    const needs = this.needs();
    if (!needs.length) return "Wait for Jinu's next idea...";
    const n = needs[0];
    if (n === 'shirt' && this.laundry) return 'The shirt is in the dresser, but laundry is in the way. Tap the pile!';
    return HINTS[n];
  }

  // Where Yellowy points: {x, y, z} of the next useful thing.
  target() {
    const h = this.minu.holding;
    const at = (name) => ({ x: SPOTS[name].x, y: 1.2, z: SPOTS[name].z });
    const find = (id) => this.floor.find((f) => f.id === id);
    if (this.activeIds().includes(h)) return at('door');
    if (PACK.includes(h)) return { pack: true };
    for (const n of this.needs()) {
      const f = find(n);
      if (f) return { x: f.x, y: f.y, z: f.z };
      if (n === 'glass') {
        if (h === 'milk') { const c = find('cup'); return c || at('fridge'); }
        if (h === 'cup') return at('fridge');
        return find('milk') || at('fridge');
      }
      if (n === 'hotwaffle') return at(h === 'frozen' || this.toaster > 0 ? 'toaster' : 'freezer');
      if (n === 'shirt') return at(this.laundry ? 'laundry' : 'dresser');
      if (n === 'rhino') return at('laundry');
    }
    return null;
  }
}
