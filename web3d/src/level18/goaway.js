// Level 18, Jinu's dream: "Go Away!", a toy tower defense the way a five-year-old would dream it.
// Silly bad-dream critters (dust bunnies, lost socks, grumpy broccoli, a bath sponge and, last of
// all, the Big Tickle Monster) march along the rug from the closet to Jinu's bed. Jinu puts his toys
// on the floor to shoo them away before they reach Yellowy's glow. Nobody gets hurt: a shooed critter
// just pops into sparkles and floats off.
// Extras of our own: Jinu's "GO AWAY!" shout pushes everyone back, Mung Mung bounds down the rug once
// a wave, falling dream stars can be caught for more stars, and toys can be made bigger or put away.
// This file is only the rules (no drawing), so it can be tested. main.js draws it in 3D.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const COLS = 9, ROWS = 11;          // the floor grid, 1 m squares; x = col, z = row
// The rug path: from the closet door (top) to Jinu's bed (bottom), through the middle of the cells.
export const WAYPOINTS = [[1, -1.5], [1, 2], [7, 2], [7, 5], [2, 5], [2, 8], [6, 8], [6, 12]];
export const WAVES = 8;
export const START_STARS = 130;
export const GLOW = 10;                    // Yellowy's glow: each critter that reaches the bed dims it
export const SHOUT_RECHARGE = 18;          // seconds between "GO AWAY!" shouts
export const SHOUT_PUSH = 2.2;             // metres the shout pushes critters back
export const SHOUT_STUN = 1.2;
export const BREAK = 7;                    // seconds between waves (or tap "Next wave" for a bonus)

/** Jinu's toys. Each has two sizes: as put down, and made bigger. */
export const TOYS = {
  duck: { name: 'Squirty Duck', cost: 40, up: 55, dmg: [9, 15], range: [2.3, 2.7], rate: [0.55, 0.42], what: 'Quick water squirts at the first critter.' },
  pillow: { name: 'Pillow Flinger', cost: 90, up: 80, dmg: [16, 26], range: [2.9, 3.2], rate: [1.6, 1.35], splash: [1.15, 1.4], what: 'Lobs fluffy pillows that bop every critter they land on.' },
  rhino: { name: 'Rhino', cost: 80, up: 75, dmg: [40, 70], range: [3.3, 3.8], rate: [1.9, 1.6], strong: true, what: 'Charges the biggest critter. Not even a sponge can soak that up.' },
  bob: { name: "Bob's Cube", cost: 60, up: 55, range: [1.8, 2.2], slow: [0.55, 0.4], what: 'Bob twists his cube and the critters stop to stare. Slows them down.' },
};
export const TOY_KEYS = ['duck', 'pillow', 'rhino', 'bob'];

/** The bad-dream critters. soak: water does less to them. */
export const CRITTERS = {
  bunny: { name: 'dust bunny', hp: 14, spd: 1.45, stars: 4, size: 0.3 },
  sock: { name: 'lost sock', hp: 34, spd: 1.0, stars: 6, size: 0.4 },
  broccoli: { name: 'grumpy broccoli', hp: 80, spd: 0.72, stars: 12, size: 0.5 },
  sponge: { name: 'bath sponge', hp: 60, spd: 0.85, stars: 12, size: 0.45, soak: 6 },
  tickle: { name: 'Big Tickle Monster', hp: 900, spd: 0.42, stars: 80, size: 1.0, soak: 3, glow: 5 },
};

/** What comes in wave w (1..WAVES): a list of { type, at } in seconds from the start of the wave. */
export function buildWave(w) {
  const q = [];
  const add = (type, n, gap, delay = 0) => { for (let i = 0; i < n; i++) q.push({ type, at: delay + i * gap }); };
  add('sock', 3 + w, Math.max(0.6, 1.3 - w * 0.08));
  if (w >= 2) add('bunny', Math.floor(w * 1.5), 0.45, 3);
  if (w >= 3) add('broccoli', Math.floor((w - 1) / 2), 2.2, 5);
  if (w >= 5) add('sponge', w - 3, 1.6, 7);
  if (w === WAVES) add('tickle', 1, 0, 10);
  return q.sort((a, b) => a.at - b.at);
}
export const hpScale = (w) => 1 + 0.13 * (w - 1) + 0.012 * (w - 1) ** 2;
export function describeWave(w) {
  const n = {};
  for (const s of buildWave(w)) n[s.type] = (n[s.type] || 0) + 1;
  return Object.keys(CRITTERS).filter((k) => n[k]).map((k) => `${n[k]} ${CRITTERS[k].name}${n[k] > 1 ? (k === 'broccoli' ? '' : 's') : ''}`).join(', ');
}

// -- the path ---------------------------------------------------------------------------------------
const PTS = WAYPOINTS.map(([c, r]) => ({ x: c + 0.5, z: r + 0.5 }));
const SEGS = [];
let total = 0;
for (let i = 0; i < PTS.length - 1; i++) {
  const a = PTS[i], b = PTS[i + 1], len = Math.hypot(b.x - a.x, b.z - a.z);
  SEGS.push({ a, b, len, start: total });
  total += len;
}
export const PATH_LENGTH = total;
export const PATH_POINTS = PTS;
/** Where on the floor a critter is after walking d metres along the rug, and which way it faces. */
export function posAt(d) {
  const s = SEGS.find((g) => d <= g.start + g.len) || SEGS[SEGS.length - 1];
  const k = Math.max(0, Math.min(1, (d - s.start) / s.len));
  return { x: s.a.x + (s.b.x - s.a.x) * k, z: s.a.z + (s.b.z - s.a.z) * k, dir: Math.atan2(s.b.x - s.a.x, s.b.z - s.a.z) };
}
export const ON_PATH = new Set();
for (let i = 0; i < WAYPOINTS.length - 1; i++) {
  let [c, r] = WAYPOINTS[i].map(Math.round);
  const [c2, r2] = WAYPOINTS[i + 1].map(Math.round);
  for (;;) {
    ON_PATH.add(`${c},${r}`);
    if (c === c2 && r === r2) break;
    c += Math.sign(c2 - c); r += Math.sign(r2 - r);
  }
}

// -- the game ---------------------------------------------------------------------------------------
export function createGame({ seed = 7 } = {}) {
  return {
    stars: START_STARS, glow: GLOW, wave: 0, toys: [], critters: [], queue: [], clock: 0, active: false,
    breakT: BREAK, time: 0, shoutT: 0, mungUsed: 0, mung: null, falling: [], fallT: 9, uid: 1,
    over: false, won: false, events: [], seed, shooed: 0,
  };
}
function rand(g) { g.seed = (g.seed * 16807) % 2147483647; return g.seed / 2147483647; }

export const toyAt = (g, c, r) => g.toys.find((t) => t.c === c && t.r === r);
export const canBuild = (g, c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS && !ON_PATH.has(`${c},${r}`) && !toyAt(g, c, r);
export function build(g, kind, c, r) {
  const d = TOYS[kind];
  if (!d || !canBuild(g, c, r) || g.stars < d.cost || g.over) return null;
  g.stars -= d.cost;
  const toy = { id: g.uid++, kind, c, r, l: 0, x: c + 0.5, z: r + 0.5, cd: 0, aim: 0 };
  g.toys.push(toy);
  g.events.push({ type: 'build', toy });
  return toy;
}
export function upgrade(g, toy) {
  const d = TOYS[toy.kind];
  if (toy.l > 0 || g.stars < d.up) return false;
  g.stars -= d.up; toy.l = 1;
  g.events.push({ type: 'grow', toy });
  return true;
}
export const refund = (toy) => Math.floor((TOYS[toy.kind].cost + (toy.l ? TOYS[toy.kind].up : 0)) * 0.7);
export function putAway(g, toy) {
  g.stars += refund(toy);
  g.toys = g.toys.filter((t) => t !== toy);
  g.events.push({ type: 'away', toy });
}

export function sendWave(g) {
  if (g.active || g.over || g.wave >= WAVES) return false;
  // calling the next wave early is brave: a little bonus for the time left
  if (g.wave > 0 && g.breakT > 0) g.stars += Math.round(g.breakT * 2);
  g.wave += 1; g.queue = buildWave(g.wave); g.clock = 0; g.active = true;
  g.mungUsed = 0;
  g.events.push({ type: 'wave', wave: g.wave });
  return true;
}

/** Jinu's big "GO AWAY!": every critter is pushed back along the rug and stops for a moment. */
export function shout(g) {
  if (g.shoutT > 0 || g.over) return false;
  g.shoutT = SHOUT_RECHARGE;
  for (const e of g.critters) { e.d = Math.max(0, e.d - SHOUT_PUSH * (e.type === 'tickle' ? 0.4 : 1)); e.stun = SHOUT_STUN; }
  g.events.push({ type: 'shout' });
  return true;
}
/** Mung Mung bounds back up the rug from the bed, bowling critters over. Once per wave, from wave 3. */
export const mungReady = (g) => g.wave >= 3 && g.active && !g.mungUsed && !g.mung;
export function callMung(g) {
  if (!mungReady(g)) return false;
  g.mungUsed = 1;
  g.mung = { d: PATH_LENGTH, hit: new Set() };
  g.events.push({ type: 'mung' });
  return true;
}
/** Catch a falling dream star. */
export function catchStar(g, id) {
  const s = g.falling.find((f) => f.id === id);
  if (!s) return false;
  g.falling = g.falling.filter((f) => f !== s);
  g.stars += s.worth;
  g.events.push({ type: 'caught', star: s });
  return true;
}

function spawn(g, type) {
  const d = CRITTERS[type], hp = Math.round(d.hp * hpScale(g.wave));
  const e = { id: g.uid++, type, d: 0, hp, max: hp, spd: d.spd, slow: 1, stun: 0, soak: d.soak || 0, x: 0, z: 0, dir: 0 };
  Object.assign(e, posAt(0));
  g.critters.push(e);
  g.events.push({ type: 'spawn', critter: e });
}
function hurt(g, e, dmg, kind) {
  if (e.gone) return;
  e.hp -= kind === 'duck' ? Math.max(1, dmg - e.soak) : dmg;
  g.events.push({ type: 'hit', critter: e, by: kind });
  if (e.hp <= 0) {
    e.gone = true; g.shooed += 1;
    g.stars += CRITTERS[e.type].stars;
    g.events.push({ type: 'shoo', critter: e });
  }
}
function target(toy, range, strong, critters) {
  let best = null, bv = -1;
  for (const e of critters) {
    if (e.gone || (e.x - toy.x) ** 2 + (e.z - toy.z) ** 2 > range * range) continue;
    const v = strong ? e.hp * 1e4 + e.d : e.d;
    if (v > bv) { bv = v; best = e; }
  }
  return best;
}

/** Move the dream on by dt seconds. Events for the drawing go into g.events (main.js empties it). */
export function step(g, dt) {
  if (g.over) return;
  g.time += dt;
  g.shoutT = Math.max(0, g.shoutT - dt);
  if (g.active) {
    g.clock += dt;
    while (g.queue.length && g.queue[0].at <= g.clock) spawn(g, g.queue.shift().type);
  } else if (g.wave > 0 && g.wave < WAVES) {
    g.breakT -= dt;
    if (g.breakT <= 0) sendWave(g);
  }
  // Bob's cube slows the critters near it
  const cubes = g.toys.filter((t) => t.kind === 'bob');
  for (const e of g.critters) {
    e.slow = 1;
    for (const b of cubes) {
      const rg = TOYS.bob.range[b.l];
      if ((e.x - b.x) ** 2 + (e.z - b.z) ** 2 <= rg * rg) e.slow = Math.min(e.slow, TOYS.bob.slow[b.l]);
    }
    if (e.stun > 0) e.stun -= dt;
    else e.d += e.spd * e.slow * dt;
    Object.assign(e, posAt(e.d));
    if (e.d >= PATH_LENGTH && !e.gone) {
      e.gone = true;
      g.glow = Math.max(0, g.glow - (CRITTERS[e.type].glow || 1));
      g.events.push({ type: 'reach', critter: e });
    }
  }
  // the toys
  for (const toy of g.toys) {
    const d = TOYS[toy.kind];
    if (toy.kind === 'bob') continue;
    toy.cd -= dt;
    if (toy.cd > 0) continue;
    const e = target(toy, d.range[toy.l], d.strong, g.critters);
    if (!e) continue;
    toy.cd = d.rate[toy.l];
    toy.aim = Math.atan2(e.x - toy.x, e.z - toy.z);
    const dmg = d.dmg[toy.l];
    if (toy.kind === 'duck') { g.events.push({ type: 'squirt', toy, critter: e }); hurt(g, e, dmg, 'duck'); }
    else if (toy.kind === 'rhino') { g.events.push({ type: 'charge', toy, critter: e }); hurt(g, e, dmg, 'rhino'); }
    else {
      // a pillow takes a moment to land, so aim a little ahead
      const lead = posAt(e.d + e.spd * e.slow * 0.6);
      toy.aim = Math.atan2(lead.x - toy.x, lead.z - toy.z);
      g.pillows = g.pillows || [];
      g.pillows.push({ x: lead.x, z: lead.z, t: 0.6, dmg, r: d.splash[toy.l] });
      g.events.push({ type: 'fling', toy, x: lead.x, z: lead.z, flight: 0.6 });
    }
  }
  for (const p of g.pillows || []) {
    p.t -= dt;
    if (p.t > 0) continue;
    p.done = true;
    g.events.push({ type: 'plop', x: p.x, z: p.z, r: p.r });
    for (const e of g.critters) if ((e.x - p.x) ** 2 + (e.z - p.z) ** 2 <= p.r * p.r) hurt(g, e, p.dmg, 'pillow');
  }
  if (g.pillows) g.pillows = g.pillows.filter((p) => !p.done);
  // Mung Mung runs up the rug (fast), bowling over what he meets
  if (g.mung) {
    g.mung.d -= 5.5 * dt;
    for (const e of g.critters) {
      if (e.gone || g.mung.hit.has(e.id) || Math.abs(e.d - g.mung.d) > 0.5) continue;
      g.mung.hit.add(e.id);
      hurt(g, e, e.type === 'tickle' ? 120 : 70, 'mung');
      if (!e.gone) e.d = Math.max(0, e.d - 0.8);
    }
    if (g.mung.d <= 0) g.mung = null;
  }
  // falling dream stars: catch them before they fade
  g.fallT -= dt;
  if (g.fallT <= 0 && g.wave > 0) {
    g.fallT = 9 + rand(g) * 7;
    const s = { id: g.uid++, x: 0.5 + rand(g) * (COLS - 1), z: 0.5 + rand(g) * (ROWS - 1), life: 6, worth: 15 };
    g.falling.push(s);
    g.events.push({ type: 'falling', star: s });
  }
  for (const s of g.falling) s.life -= dt;
  g.falling = g.falling.filter((s) => s.life > 0);

  g.critters = g.critters.filter((e) => !e.gone);
  if (g.glow <= 0) { g.over = true; g.active = false; g.events.push({ type: 'lose' }); return; }
  if (g.active && !g.queue.length && !g.critters.length) {
    g.active = false;
    g.stars += 20 + 4 * g.wave;
    g.breakT = BREAK;
    g.events.push({ type: 'cleared', wave: g.wave });
    if (g.wave >= WAVES) { g.over = true; g.won = true; g.events.push({ type: 'win' }); }
  }
}

/** A simple helper that plays for you (used by the tests, and by Bob if Jinu just watches). */
export function helperBuild(g) {
  // the best free square next to the rug, nearest the bed first
  const spots = [];
  for (let c = 0; c < COLS; c++) for (let r = 0; r < ROWS; r++) {
    if (!canBuild(g, c, r)) continue;
    let near = 0;
    for (let d = 0; d < PATH_LENGTH; d += 0.25) { const p = posAt(d); if ((p.x - c - 0.5) ** 2 + (p.z - r - 0.5) ** 2 < 2.3 * 2.3) near++; }
    spots.push({ c, r, near: near + r * 0.3 });
  }
  spots.sort((a, b) => b.near - a.near);
  const count = (k) => g.toys.filter((t) => t.kind === k).length;
  const want = count('duck') < 2 ? 'duck' : count('bob') < 1 && g.wave >= 2 ? 'bob' : count('pillow') <= count('rhino') ? 'pillow' : 'rhino';
  const small = g.toys.find((t) => t.l === 0 && t.kind !== 'bob');
  if (g.toys.length >= 6 && small && upgrade(g, small)) return small;
  return spots.length ? build(g, want, spots[0].c, spots[0].r) : null;
}
