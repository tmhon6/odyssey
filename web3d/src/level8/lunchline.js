// Level 8's lunch-line rules. The giant big kids sit at their tables and call out what they want.
// Jinu takes an empty lunch tray, fills its little sections at the serving counter (scoops have to be
// "just right": hold to fill the spoon and let go in the green), and carries it to the kid who asked
// for it before they get too hungry and stomp off. Six happy kids before the lunch bell rings.
// What Jinu holds is null or a tray ({ items: Set }).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const FOODS = {
  mac: { name: 'mac and cheese', emoji: '🧀', scoop: true },
  corn: { name: 'corn', emoji: '🌽', scoop: true },
  pizza: { name: 'pizza', emoji: '🍕' },
  apple: { name: 'apple', emoji: '🍎' },
  milk: { name: 'milk', emoji: '🥛' },
};
export const FOOD_KEYS = Object.keys(FOODS);
export const LUNCH_TIME = 180;
export const GOAL = 6;
export const WAIT = 55;
export const SEATS = 6;
/** The scoop: the spoon fills while you hold, and spills if it goes past the top. */
export const SCOOP_SECS = 1.3;
export const JUST = [0.58, 0.9];

export function newLunch({ random = Math.random } = {}) {
  return { random, orders: [], nextId: 1, served: 0, missed: 0, time: LUNCH_TIME, nextOrder: 1.5, gap: 9, done: false };
}

/** How a scoop went, from how full the spoon was (0 to 1) when Jinu let go. */
export function scoopResult(fill) {
  if (fill >= 1) return 'spill';
  if (fill < JUST[0]) return 'little';
  if (fill > JUST[1]) return 'heaped';
  return 'just';
}

/** A new order: 2 or 3 different foods, for a seat nobody is waiting at. */
export function makeOrder(lunch) {
  const taken = new Set(lunch.orders.map((o) => o.seat));
  const free = [...Array(SEATS).keys()].filter((s) => !taken.has(s));
  if (!free.length) return null;
  const seat = free[Math.floor(lunch.random() * free.length)];
  const pool = [...FOOD_KEYS];
  const n = lunch.random() < 0.4 ? 3 : 2;
  const items = [];
  while (items.length < n) items.push(pool.splice(Math.floor(lunch.random() * pool.length), 1)[0]);
  const o = { id: lunch.nextId++, seat, items, t: 0, max: WAIT + (n - 2) * 10 };
  lunch.orders.push(o);
  return o;
}

/** The word for the action button here (station: 'trays' | 'trash' | a food key | { seat }). */
export function prompt(lunch, station, held) {
  if (station === 'trays') return held ? null : 'TAKE TRAY';
  if (station === 'trash') return held && held.items.size ? 'EMPTY' : null;
  if (typeof station === 'string') {
    if (!held) return null;
    if (held.items.has(station)) return null;
    return FOODS[station].scoop ? 'SCOOP' : 'ADD';
  }
  if (station && 'seat' in station) return held && lunch.orders.some((o) => o.seat === station.seat) ? 'SERVE' : null;
  return null;
}

/** Add a food to the tray (for a scoop, only call this when it went 'just' right). */
export function addFood(held, food) {
  if (!held) return { ok: false, say: 'Get a tray first! They\'re at the start of the counter.' };
  if (held.items.has(food)) return { ok: false, say: `This tray already has ${FOODS[food].name}.` };
  held.items.add(food);
  return { ok: true };
}

/** Bring the tray to a seat. Returns { ok, order?, say? }. */
export function serve(lunch, seat, held) {
  const o = lunch.orders.find((x) => x.seat === seat);
  if (!o) return { ok: false };
  if (!held) return { ok: false, say: 'They want a tray of lunch!' };
  const want = [...o.items].sort().join(), got = [...held.items].sort().join();
  if (want !== got) {
    const missing = o.items.filter((f) => !held.items.has(f));
    const extra = [...held.items].filter((f) => !o.items.includes(f));
    if (!held.items.size) return { ok: false, say: 'That tray is empty!' };
    return { ok: false, say: missing.length ? `Not yet: they want ${missing.map((f) => FOODS[f].emoji).join(' ')} too.` : `They don't want ${extra.map((f) => FOODS[f].emoji).join(' ')}. Empty the tray in the bin and try again.` };
  }
  lunch.orders.splice(lunch.orders.indexOf(o), 1);
  lunch.served++;
  return { ok: true, order: o };
}

/** Time passes: new orders come, hungry kids give up. Returns { added, gaveUp }. */
export function tick(lunch, dt) {
  const ev = { added: [], gaveUp: [] };
  if (lunch.done) return ev;
  lunch.time -= dt;
  lunch.nextOrder -= dt;
  if (lunch.nextOrder <= 0 && lunch.orders.length < 3) {
    lunch.nextOrder = lunch.gap;
    const o = makeOrder(lunch);
    if (o) ev.added.push(o);
  }
  for (const o of [...lunch.orders]) {
    o.t += dt;
    if (o.t >= o.max) { lunch.orders.splice(lunch.orders.indexOf(o), 1); lunch.missed++; ev.gaveUp.push(o); }
  }
  if (lunch.served >= GOAL || lunch.time <= 0) lunch.done = true;
  return ev;
}
