// Level 8's lunch-line rules. The giant big kids sit at their tables and call out what they want.
// Jinu takes an empty lunch tray, fills its little sections at the serving counter (scoops have to be
// "just right": hold to fill the spoon and let go in the green), and carries it to the kid who asked
// for it before they get too hungry and stomp off. Six happy kids before the lunch bell rings.
// Lunch helpers have chores too: a kid who has eaten leaves a dirty tray on the table (clear it and take
// the stack to the dish window, or the clean trays run out), big kids knock over their milk (mop it up,
// or a full tray goes flying when Jinu slips), and twice a lunch the cook puts out warm cookies for a
// few seconds (an extra cookie on a tray is a treat). Stars: finish, nobody stomps off, 2 treats.
// What Jinu holds is null, a tray ({ items: Set }), a stack of dirty trays ({ dirty: n }) or the mop ({ mop: true }).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const FOODS = {
  mac: { name: 'mac and cheese', emoji: '🧀', scoop: true },
  corn: { name: 'corn', emoji: '🌽', scoop: true },
  pizza: { name: 'pizza', emoji: '🍕' },
  apple: { name: 'apple', emoji: '🍎' },
  milk: { name: 'milk', emoji: '🥛' },
  cookie: { name: 'cookie', emoji: '🍪', treat: true },
};
/** What the big kids order (the cookie is only ever an extra). */
export const FOOD_KEYS = Object.keys(FOODS).filter((f) => !FOODS[f].treat);
export const LUNCH_TIME = 210;
export const GOAL = 6;
export const WAIT = 55;
export const SEATS = 6;
/** The scoop: the spoon fills while you hold, and spills if it goes past the top. */
export const SCOOP_SECS = 1.3;
export const JUST = [0.58, 0.9];
/** Clean trays in the stack at the start, and how many dirty ones Jinu can carry at once. */
export const CLEAN_TRAYS = 3;
export const CARRY_DIRTY = 3;
/** Milk spills: where they can happen (on the walkways), how often, and how long mopping takes. */
export const SPILL_SPOTS = [[-2.5, -1.2], [2.5, -1.2], [-2.5, 3.4], [2.5, 3.4], [-1.2, -4.8], [3.2, -4.8]];
export const SPILL_R = 0.6;
export const MOP_SECS = 1.2;
export const FIRST_SPILL = 32;
/** Warm cookies come out when this much lunch time is left, and stay out this long. */
export const COOKIE_AT = [150, 75];
export const COOKIE_SECS = 25;
export const COOKIES = 3;
export const TREATS_FOR_STAR = 2;

export function newLunch({ random = Math.random } = {}) {
  return {
    random, orders: [], nextId: 1, served: 0, missed: 0, time: LUNCH_TIME, nextOrder: 1.5, gap: 9, done: false,
    trays: CLEAN_TRAYS, dirty: new Set(), cleared: 0,
    spills: [], nextSpill: FIRST_SPILL, mopped: 0,
    cookies: 0, cookieT: 0, cookieRound: 0, treats: 0,
  };
}

const isTray = (held) => !!held && !!held.items;

/** How a scoop went, from how full the spoon was (0 to 1) when Jinu let go. */
export function scoopResult(fill) {
  if (fill >= 1) return 'spill';
  if (fill < JUST[0]) return 'little';
  if (fill > JUST[1]) return 'heaped';
  return 'just';
}

/** A new order: 2 or 3 different foods, for a seat nobody is waiting at. */
export function makeOrder(lunch) {
  const taken = new Set([...lunch.orders.map((o) => o.seat), ...lunch.dirty]);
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

/** The word for the action button here.
 * station: 'trays' | 'trash' | 'dish' | 'bucket' | a food key | { seat } | { spill } */
export function prompt(lunch, station, held) {
  if (station === 'trays') return !held ? 'TAKE TRAY' : isTray(held) && !held.items.size ? 'PUT BACK' : null;
  if (station === 'trash') return isTray(held) && held.items.size ? 'EMPTY' : null;
  if (station === 'dish') return held && held.dirty ? 'RETURN' : null;
  if (station === 'bucket') return !held ? 'TAKE MOP' : held.mop ? 'PUT MOP' : null;
  if (typeof station === 'string') {
    if (!isTray(held)) return null;
    if (held.items.has(station)) return null;
    if (FOODS[station].treat && !lunch.cookies) return null;
    return FOODS[station].scoop ? 'SCOOP' : 'ADD';
  }
  if (station && 'spill' in station) return held && held.mop ? 'MOP' : null;
  if (station && 'seat' in station) {
    if (isTray(held) && lunch.orders.some((o) => o.seat === station.seat)) return 'SERVE';
    if (lunch.dirty.has(station.seat) && (!held || (held.dirty && held.dirty < CARRY_DIRTY))) return 'CLEAR';
    return null;
  }
  return null;
}

/** Take a clean tray from the stack. Returns { held } or { say } when the stack is empty. */
export function takeTray(lunch) {
  if (lunch.trays <= 0) return { say: 'No clean trays left! Clear the dirty ones off the tables and take them to the dish window.' };
  lunch.trays--;
  return { held: { items: new Set() } };
}

/** Put an empty tray back on the stack (to free Jinu's hands for the mop). */
export function putBack(lunch, held) {
  if (!isTray(held) || held.items.size) return false;
  lunch.trays++;
  return true;
}

/** A big kid finished eating: their tray stays on the table, dirty, until Jinu clears it. */
export function doneEating(lunch, seat) { lunch.dirty.add(seat); }

/** Pick up a dirty tray from a table (onto the stack Jinu carries). Returns what Jinu holds now. */
export function clearTable(lunch, seat, held) {
  if (!lunch.dirty.has(seat)) return held;
  if (held && !(held.dirty && held.dirty < CARRY_DIRTY)) return held;
  lunch.dirty.delete(seat);
  lunch.cleared++;
  return { dirty: (held ? held.dirty : 0) + 1 };
}

/** Hand the dirty trays in at the dish window: they come back clean on the stack. Returns how many. */
export function returnTrays(lunch, held) {
  if (!held || !held.dirty) return 0;
  lunch.trays += held.dirty;
  return held.dirty;
}

/** The milk puddle at (x, z), if Jinu is standing in one. */
export function spillAt(lunch, x, z) {
  return lunch.spills.find((p) => Math.hypot(p.x - x, p.z - z) < SPILL_R) || null;
}

/** Mop a puddle a bit. Returns true when it is all clean. */
export function mop(lunch, spill, dt) {
  if (!lunch.spills.includes(spill)) return false;
  spill.left -= dt / MOP_SECS;
  if (spill.left > 0) return false;
  lunch.spills.splice(lunch.spills.indexOf(spill), 1);
  lunch.mopped++;
  return true;
}

/** 1 to 3 stars for a finished lunch: done, nobody stomped off, and enough cookie treats. */
export function stars(lunch) {
  if (lunch.served < GOAL) return 0;
  return 1 + (lunch.missed === 0 ? 1 : 0) + (lunch.treats >= TREATS_FOR_STAR ? 1 : 0);
}

/** Add a food to the tray (for a scoop, only call this when it went 'just' right). A cookie comes off the
 * cookie plate, so pass the lunch for it. */
export function addFood(held, food, lunch = null) {
  if (!isTray(held)) return { ok: false, say: 'Get a tray first! They\'re at the start of the counter.' };
  if (held.items.has(food)) return { ok: false, say: `This tray already has ${FOODS[food].name}.` };
  if (FOODS[food].treat) {
    if (!lunch || lunch.cookies <= 0) return { ok: false, say: 'The cookies are all gone!' };
    lunch.cookies--;
  }
  held.items.add(food);
  return { ok: true };
}

/** Bring the tray to a seat. Returns { ok, order?, say? }. */
export function serve(lunch, seat, held) {
  const o = lunch.orders.find((x) => x.seat === seat);
  if (!o) return { ok: false };
  if (!isTray(held)) return { ok: false, say: 'They want a tray of lunch!' };
  // a cookie is always a welcome extra
  const food = [...held.items].filter((f) => !FOODS[f].treat);
  const treat = food.length < held.items.size;
  const want = [...o.items].sort().join(), got = food.sort().join();
  if (want !== got) {
    const missing = o.items.filter((f) => !held.items.has(f));
    const extra = food.filter((f) => !o.items.includes(f));
    if (!held.items.size) return { ok: false, say: 'That tray is empty!' };
    return { ok: false, say: missing.length ? `Not yet: they want ${missing.map((f) => FOODS[f].emoji).join(' ')} too.` : `They don't want ${extra.map((f) => FOODS[f].emoji).join(' ')}. Empty the tray in the bin and try again.` };
  }
  lunch.orders.splice(lunch.orders.indexOf(o), 1);
  lunch.served++;
  if (treat) lunch.treats++;
  return { ok: true, order: o, treat };
}

/** Time passes: new orders come, hungry kids give up, milk gets spilled, cookies come out.
 * Returns { added, gaveUp, spilled, cookies, cookiesGone }. */
export function tick(lunch, dt) {
  const ev = { added: [], gaveUp: [], spilled: [], cookies: false, cookiesGone: false };
  if (lunch.done) return ev;
  lunch.time -= dt;
  // a big kid knocks over their milk
  lunch.nextSpill -= dt;
  if (lunch.nextSpill <= 0) {
    lunch.nextSpill = 26 + lunch.random() * 14;
    const free = SPILL_SPOTS.filter(([x, z]) => !lunch.spills.some((p) => p.x === x && p.z === z));
    if (lunch.spills.length < 2 && free.length) {
      const [x, z] = free[Math.floor(lunch.random() * free.length)];
      const p = { x, z, left: 1 };
      lunch.spills.push(p); ev.spilled.push(p);
    }
  }
  // warm cookies from the oven, for a little while
  if (lunch.cookieRound < COOKIE_AT.length && lunch.time <= COOKIE_AT[lunch.cookieRound]) {
    lunch.cookieRound++; lunch.cookies = COOKIES; lunch.cookieT = COOKIE_SECS; ev.cookies = true;
  } else if (lunch.cookieT > 0) {
    lunch.cookieT -= dt;
    if (lunch.cookieT <= 0 || lunch.cookies <= 0) { lunch.cookieT = 0; if (lunch.cookies > 0) ev.cookiesGone = true; lunch.cookies = 0; }
  }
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
