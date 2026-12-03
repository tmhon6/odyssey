// Level 1: Telemachus. 7:30 am.
//
// Jinu is locked in the upstairs bathroom, calling out demands through the
// door. Minu runs around the house to meet them and pack the backpack before
// the bus.
//
// This file is only the rules, with no drawing, so it can be tested on its
// own. The house has two floors seen from the front like a dollhouse, each a
// row of three rooms. x runs left to right, z from the back wall (-3) to the
// front (+3), y is up. Floor 0 is downstairs and floor 1 is upstairs.

export const FLOOR_H = 3.4;          // height of one storey
export const HOUSE_W = 21;
export const BACK_Z = -3;
export const WALK = { zMin: -2.2, zMax: 2.4, pad: 0.45 };
// The doorways between rooms are near the front of each inside wall.
export const DOOR = { z: 1.1, half: 0.85 };

// Each floor, left to right. "open" says if Minu can walk in.
export const ROOMS = [
  { name: 'Kitchen', floor: 0, x0: 0, x1: 8, open: true },
  { name: 'Downstairs hall', floor: 0, x0: 8, x1: 13, open: true },
  { name: 'Living room', floor: 0, x0: 13, x1: 21, open: true },
  { name: 'Bedroom', floor: 1, x0: 0, x1: 8, open: true },
  { name: 'Upstairs hall', floor: 1, x0: 8, x1: 15, open: true },
  { name: 'Bathroom', floor: 1, x0: 15, x1: 21, open: false },
];

// The stairs run up along the back of the downstairs hall.
export const STAIRS = {
  x0: 9, x1: 13, z0: -2.75, z1: -1.45,                 // the stairs themselves
  bottom: { x0: 8.3, x1: 9.2, z0: -2.6, z1: -1.3 },    // step in here (downstairs) to go up
  top: { x0: 13.1, x1: 14.2, z0: -2.6, z1: -1.3 },     // step in here (upstairs) to go down
  arriveDown: [8.7, -0.55],
  arriveUp: [13.65, -0.55],
  holeZ: -1.2,                                         // upstairs, the stairwell is open behind this
  time: 1.1,                                           // seconds to go up or down
};

export const SPEED = 3.4;            // Minu's top walking speed, units per second
export const REACH = 1.5;            // how close Minu must be to use something
export const BUS_TIME = 300;         // the bus clock, in seconds (5 minutes)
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

// Things Minu can use: where they are (x, z, floor).
export const SPOTS = {
  dresser: { x: 4.9, z: -2.45, floor: 1, label: 'Dresser' },
  laundry: { x: 4.9, z: -1.15, floor: 1, label: 'Laundry pile' },
  door: { x: 14.9, z: 0.6, floor: 1, label: 'Bathroom door' },
  freezer: { x: 1.4, z: -2.3, floor: 0, label: 'Freezer' },
  fridge: { x: 3.1, z: -2.4, floor: 0, label: 'Fridge' },
  toaster: { x: 6.4, z: -2.45, floor: 0, label: 'Toaster' },
};

// Where things start: [id, x, y, z, floor]. y is the height of what they sit on.
export const START_ITEMS = [
  ['bob', 1.9, 0.62, -1.9, 1],
  ['socks', 7.0, 0, 1.4, 1],
  ['cup', 4.2, 0.82, 0.5, 0],
  ['lunchbox', 6.9, 0, 1.3, 0],
  ['yellowy', 16.0, 0.55, -1.9, 0],
  ['homework', 18.4, 0.5, 0.2, 0],
  ['sneakers', 20.1, 0, 0.5, 0],
];
const HOT_WAFFLE_AT = [7.3, 0.95, -2.4, 0];
const RHINO_REST = [6.4, 0, -0.95, 1];
export const RHINO_Z = RHINO_REST[2];
export const START = { x: 12.6, z: 0.6, floor: 1 };

const HINTS = {
  glass: 'Milk is in the fridge downstairs. Pour it into the cup on the kitchen table!',
  hotwaffle: 'Waffles are in the freezer downstairs. Warm one up in the toaster!',
  shirt: 'The shirt is in the dresser in our bedroom.',
  socks: 'The dino socks are on the bedroom floor.',
  sneakers: 'The red sneakers are by the front door, downstairs in the living room.',
  lunchbox: "Jinu's lunchbox is on the kitchen floor. Pick it up and put it in the bag.",
  homework: 'The homework is on the living room table. Put it in the bag.',
  bob: "Don't forget me! I'm on the bed. Put me in the bag.",
  yellowy: 'Yellowy is on the living room couch. Put her in the bag.',
  rhino: 'Rhino is under the laundry pile in the bedroom. Press A by the pile!',
};

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
const inBox = (x, z, b) => x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1;

// Which room a point is in, as an index into ROOMS.
export function roomAt(x, floor) {
  const rooms = ROOMS.map((r, i) => [r, i]).filter(([r]) => r.floor === floor);
  for (const [r, i] of rooms) if (x >= r.x0 && x < r.x1) return i;
  return x < 0 ? rooms[0][1] : rooms[rooms.length - 1][1];
}

// Can Minu pass between these two rooms?
function linked(a, b) {
  return a >= 0 && b >= 0 && a < ROOMS.length && b < ROOMS.length && ROOMS[a].open && ROOMS[b].open &&
    ROOMS[a].floor === ROOMS[b].floor && Math.abs(a - b) === 1;
}

// The front-most z Minu can stand at here (the stairs and stairwell are behind it).
function zMinAt(x, floor) {
  if (floor === 0 && x > STAIRS.x0 + 0.2 && x < STAIRS.x1 + 0.2) return STAIRS.z1 + 0.15;
  if (floor === 1 && x > ROOMS[4].x0 && x < STAIRS.x1) return STAIRS.holeZ;
  return WALK.zMin;
}

export class Level1 {
  constructor() {
    this.minu = { x: START.x, z: START.z, floor: START.floor, face: 0, holding: null, moving: false };
    this.floor = START_ITEMS.map(([id, x, y, z, floor], i) => ({ uid: i + 1, id, x, y, z, floor }));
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
    this.stairs = null;              // { t, up } while Minu takes the stairs
    this.stairsArmed = true;         // step off the stairs before taking them again
    this.state = 'play';             // play, honk, win
    this.stateT = 0;
    this.t = 0;
    this.attempts = 1;
    this.firstItem = null;
    this.steer = { x: 0, z: 0 };     // stick or keys: which way, and how hard
    this.events = [];                // sounds and moments for the scene
  }

  // -- small helpers -------------------------------------------------------
  emit(type, data) { this.events.push({ type, ...data }); }
  sound(name) { this.emit('sound', { name }); }
  say(text, t = 2.5) { this.msg = text; this.msgT = t; }
  talk(text, t = 2.5) { this.jinuSay = text; this.jinuT = t; }
  progress() { this.idle = 0; this.hintT = 0; }
  get room() { return roomAt(this.minu.x, this.minu.floor); }
  exists(id) { return this.minu.holding === id || this.floor.some((f) => f.id === id); }
  activeIds() { return this.active.map((i) => DEMANDS[i][0]); }
  item(uid) { return this.floor.find((f) => f.uid === uid); }
  busy() { return this.state !== 'play' || this.rhinoRun !== null || this.stairs !== null; }

  // -- walking -----------------------------------------------------------------
  setSteer(x, z) { this.steer.x = x; this.steer.z = z; }

  // Put Minu somewhere (used when arriving and by the tests).
  place(x, z, floor) {
    Object.assign(this.minu, { x, z, floor });
  }

  moveMinu(dt) {
    const m = this.minu;
    const len = Math.hypot(this.steer.x, this.steer.z);
    if (len < 0.01) { m.moving = false; return; }
    // A stick can push gently (walk) or all the way (run); keys always push all the way.
    const push = Math.min(1, len);
    const dx = this.steer.x / len, dz = this.steer.z / len;
    const ri = this.room;
    const R = ROOMS[ri];
    let sz = dz * push;
    // Walking into an inside wall that has a doorway slides Minu along it toward the doorway.
    const next = dx > 0 ? ri + 1 : ri - 1;
    const wallX = dx > 0 ? R.x1 : R.x0;
    if (Math.abs(dx) > 0.5 && linked(ri, next) && Math.abs(wallX - m.x) < WALK.pad + 0.5 &&
        Math.abs(m.z - DOOR.z) > DOOR.half * 0.6) {
      sz = Math.sign(DOOR.z - m.z) * Math.max(Math.abs(sz), Math.abs(dx) * push);
    }
    let nx = m.x + dx * push * SPEED * dt;
    let nz = m.z + sz * SPEED * dt;
    // Only pass between rooms through a doorway.
    const inDoor = Math.abs(nz - DOOR.z) < DOOR.half;
    const lo = R.x0 + (inDoor && linked(ri, ri - 1) ? -1 : WALK.pad);
    const hi = R.x1 - (inDoor && linked(ri, ri + 1) ? -1 : WALK.pad);
    nx = clamp(nx, Math.max(lo, WALK.pad), Math.min(hi, HOUSE_W - WALK.pad));
    // Do not slide sideways out of a doorway into a wall.
    const nr = ROOMS[roomAt(nx, m.floor)];
    const edge = Math.min(nx - nr.x0, nr.x1 - nx);
    nz = clamp(nz, zMinAt(nx, m.floor), WALK.zMax);
    if (edge < WALK.pad) nz = clamp(nz, DOOR.z - DOOR.half, DOOR.z + DOOR.half);
    m.x = nx; m.z = nz;
    m.moving = true;
    m.face = Math.atan2(dx, dz);
    this.checkStairs();
  }

  checkStairs() {
    const m = this.minu;
    const zone = m.floor === 0 ? STAIRS.bottom : STAIRS.top;
    if (!inBox(m.x, m.z, zone)) { this.stairsArmed = true; return; }
    if (!this.stairsArmed) return;
    this.stairs = { t: 0, up: m.floor === 0 };
    this.stairsArmed = false;
    m.moving = true;
    this.sound('stairs');
    this.progress();
  }

  // Where Minu is while on the stairs: { x, y, z, face }.
  stairsPos() {
    const s = this.stairs;
    const k = Math.min(1, s.t / STAIRS.time);
    const u = s.up ? k : 1 - k;
    return {
      x: STAIRS.x0 + (STAIRS.x1 - STAIRS.x0) * u,
      y: FLOOR_H * u,
      z: (STAIRS.z0 + STAIRS.z1) / 2,
      face: s.up ? Math.PI / 2 : -Math.PI / 2,
    };
  }

  updateStairs(dt) {
    const s = this.stairs;
    s.t += dt;
    const p = this.stairsPos();
    this.minu.x = p.x; this.minu.z = p.z; this.minu.face = p.face;
    if (s.t >= STAIRS.time) {
      const [x, z] = s.up ? STAIRS.arriveUp : STAIRS.arriveDown;
      this.place(x, z, s.up ? 1 : 0);
      this.minu.face = 0;
      this.stairs = null;
      this.stairsArmed = false;
      this.emit('floor', { floor: this.minu.floor });
    }
  }

  // -- update ---------------------------------------------------------------
  update(dt) {
    this.t += dt;
    if (this.msgT > 0) this.msgT -= dt;
    if (this.jinuT > 0) this.jinuT -= dt;
    if (this.state === 'win' || this.state === 'honk') { this.stateT += dt; return; }

    this.clock -= dt;
    if (this.clock <= 0) {
      this.clock = 0;
      this.state = 'honk'; this.stateT = 0;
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
        if (this.room !== 4) this.say(`Jinu yells: "${this.jinuSay}"`, 3.5);
      }
    }

    // Toaster.
    if (this.toaster > 0) {
      this.toaster -= dt;
      if (this.toaster <= 0) {
        this.addItem('hotwaffle', ...HOT_WAFFLE_AT);
        this.sound('pop');
        if (this.room === 0) this.say('Pop! A hot waffle.');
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

    if (this.stairs) { this.updateStairs(dt); return; }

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

  addItem(id, x, y, z, floor) {
    const f = { uid: this.nextUid++, id, x, y, z, floor };
    this.floor.push(f);
    return f;
  }

  // -- using things ---------------------------------------------------------
  // The A button: use whatever is closest, or put down what Minu holds.
  actNearest() {
    if (this.busy()) return;
    const best = this.nearest();
    if (best) this.use(best);
    else if (this.minu.holding) this.drop();
  }

  // What the A button would use right now, or null.
  nearest() {
    const m = this.minu;
    let best = null, bd = REACH;
    for (const [name, s] of Object.entries(SPOTS)) {
      if (s.floor !== m.floor || (name === 'laundry' && !this.laundry)) continue;
      const d = dist(m.x, m.z, s.x, s.z);
      if (d < bd) { best = { kind: 'spot', name }; bd = d; }
    }
    for (const f of this.floor) {
      if (f.floor !== m.floor) continue;
      const d = dist(m.x, m.z, f.x, f.z);
      if (d < bd) { best = { kind: 'item', uid: f.uid }; bd = d; }
    }
    return best;
  }

  // A short word for the A button: what pressing it will do.
  actionWord() {
    const t = this.nearest();
    const h = this.minu.holding;
    if (!t) return h ? 'Put down' : null;
    if (t.kind === 'item') {
      const f = this.item(t.uid);
      if (h && this.canCombine(h, f)) return 'Pour';
      return `Pick up ${ITEMS[f.id].toLowerCase()}`;
    }
    const s = t.name;
    if (s === 'door') return h ? 'Give to Jinu' : 'Knock';
    if (s === 'laundry') return 'Call Rhino!';
    if (s === 'toaster') return h === 'frozen' ? 'Toast it' : 'Look';
    if (s === 'fridge' && h === 'cup') return 'Pour milk';
    return `Open ${SPOTS[s].label.toLowerCase()}`;
  }

  canCombine(h, f) {
    return (h === 'milk' && f.id === 'cup') || (h === 'cup' && f.id === 'milk');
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
    if (!m.holding || this.busy()) return;
    const R = ROOMS[this.room];
    const x = clamp(m.x + Math.sin(m.face) * 0.6, R.x0 + WALK.pad, R.x1 - WALK.pad);
    const z = clamp(m.z + Math.cos(m.face) * 0.6, zMinAt(x, m.floor), WALK.zMax);
    this.addItem(m.holding, x, 0, z, m.floor);
    m.holding = null;
    this.sound('drop');
  }

  useSpot(kind) {
    const m = this.minu;
    const h = m.holding;
    if (kind === 'laundry') {
      if (!this.laundry) return false;
      this.rhinoRun = 0.3;
      m.moving = false;
      this.sound('rhino');
      this.say('RHINO CHARGES!', 2);
      this.emit('rhino');
      this.progress();
      return true;
    }
    if (kind === 'door') {
      const ids = this.activeIds();
      if (!h) {
        this.sound('knock');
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
        this.checkWin();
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
      if (this.laundry) { this.say('The laundry pile is in the way!'); return false; }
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
    if (!this.canCombine(h, f)) return false;
    this.floor.splice(this.floor.indexOf(f), 1);
    this.minu.holding = 'glass';
    this.sound('pour');
    this.say('Glug glug. A glass of milk!');
    this.progress();
    return true;
  }

  // The bag button: pack what Minu holds, or say the backpack should open.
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
      this.stairs = null;
      // Stand in the upstairs hall so Jinu can come out, facing the camera.
      Object.assign(this.minu, { x: SPOTS.door.x - 2.4, z: 0.4, floor: 1, face: 0, moving: false });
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
    if (this.activeIds().includes(h)) return `Take the ${ITEMS[h].toLowerCase()} to the bathroom door upstairs!`;
    if (PACK.includes(h)) return 'Put it in the bag!';
    const needs = this.needs();
    if (!needs.length) return "Wait for Jinu's next idea...";
    const n = needs[0];
    if (n === 'shirt' && this.laundry) return 'The shirt is in the dresser, but laundry is in the way. Press A by the pile!';
    return HINTS[n];
  }

  // The next useful thing: {x, y, z, floor}, or {pack: true}.
  target() {
    const h = this.minu.holding;
    const at = (name) => ({ x: SPOTS[name].x, y: 1.2, z: SPOTS[name].z, floor: SPOTS[name].floor });
    const find = (id) => this.floor.find((f) => f.id === id);
    if (this.activeIds().includes(h)) return at('door');
    if (PACK.includes(h)) return { pack: true };
    for (const n of this.needs()) {
      const f = find(n);
      if (f) return f;
      if (n === 'glass') {
        if (h === 'milk') return find('cup') || at('fridge');
        if (h === 'cup') return at('fridge');
        return find('milk') || at('fridge');
      }
      if (n === 'hotwaffle') return at(h === 'frozen' || this.toaster > 0 ? 'toaster' : 'freezer');
      if (n === 'shirt') return at(this.laundry ? 'laundry' : 'dresser');
      if (n === 'rhino') return at('laundry');
    }
    return null;
  }

  // Where the star floats: the target, or the stairs when the target is on the other floor.
  guide() {
    const t = this.target();
    if (!t || t.pack || t.floor === this.minu.floor) return t;
    const zone = this.minu.floor === 0 ? STAIRS.bottom : STAIRS.top;
    return {
      x: (zone.x0 + zone.x1) / 2, y: 0.4, z: (zone.z0 + zone.z1) / 2,
      floor: this.minu.floor, stairs: t.floor > this.minu.floor ? 'up' : 'down',
    };
  }
}
