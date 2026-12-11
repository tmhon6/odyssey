// Level 12: Cyclops. 4:30 pm, a behind-the-back boxing bout in the park.
//
// Sy, the big kid in a one-lens visor, blocks the way home. Minu and Jinu box him as a tag team:
// TAG swaps who is in the ring. Watch his tell, dodge or duck, then punch while he is off balance. Cartoon punches only. These are the same rules as the 8-bit
// version (game/level12.py), written as plain data plus step(), so the tests can play a bout.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

export const ROUND_TIME = 180;
export const ROUNDS = 3;

//               name       damage recover dodge perfect
export const FIGHTERS = {
  minu: ['Minu', 6, 0.28, 0.42, 0.22],
  rhino: ['Rhino', 10, 0.46, 0.42, 0.22],
  bob: ['Bob', 4, 0.15, 0.42, 0.22],
  yellowy: ['Yellowy', 5, 0.25, 0.58, 0.32],
  jinu: ['Jinu', 5, 0.22, 0.42, 0.26],     // the little brother: lighter punches, quicker hands
};

export const TELL = { haymaker: 0.95, belly: 0.95, fake: 0.85 };
// Bob is the most helpful stuffie: he can help twice a bout (Rhino once). He throws his puzzle cube
// to make Sy dizzy, gives the boxer a hug (health back) and a star, then calls out Sy's next moves.
export const BOB_USES = 2;
export const BOB = { stam: 12, heal: 30, calls: 4 };
const CALLS = { haymaker: 'Bob: DUCK!', belly: 'Bob: DODGE!', fake: "Bob: It's a trick! Stay still!" };
export const TIPS = [
  'Bob: Watch the visor! When it flashes red, DUCK!',
  "Yellowy: When he stomps, he'll belly bump. Dodge left or right!",
  "Rhino: When he winks, it's a trick. Don't move!",
  'Bob: Dodge just in time when he swings, and you earn a star. Use it for a STAR punch!',
  'Yellowy: If Cerberus barks, toss him a treat!',
];

const uniform = (rnd, a, b) => a + (b - a) * rnd();

export function newFighter(kind, slot) {
  return { kind, slot, hp: 100, en: 100, state: 'idle', st: 0, age: 9, moved: false };
}

export function newBout({ roster = null, coop = false, rnd = Math.random } = {}) {
  roster ??= [['minu', 0], ['jinu', 0]];
  return {
    phase: 'intro', pt: 0, round: 1, clock: ROUND_TIME,
    sy: { stam: 100, mode: 'idle', t: 1.5, atk: '', kd: 0, flash: 0, count: 0 },
    f: roster.map(([k, s]) => newFighter(k, s)),
    act: 0, stars: 0, downs: 0, tagcool: 0,
    dog: { state: 'none', x: 1, t: 0, at: uniform(rnd, 40, 100) },
    rhino: coop ? 0 : 1, rx: -1,           // rx: Rhino's charge, 0..1 across the ring (-1 = not charging)
    bob: BOB_USES, bobCalls: 0,             // Bob's help: twice a bout, and he calls out Sy's next moves
    pops: [], msg: '', mt: 0, tip: TIPS[0],
    coop, fx: [], result: '', rnd, treat: false, maxStars: 0,
    combo: 0, bestCombo: 0, picked: false,   // punches landed in a row; the corner pick between rounds
  };
}

// -- little helpers --------------------------------------------------------------------------
const fx = (st, name) => st.fx.push(name);
function pop(st, text, at, color = 'y') {
  st.pops = st.pops.slice(-1);
  for (const p of st.pops) p.rise += 0.5;      // nudge the older one up so both can be read
  st.pops.push({ text, at, color, life: 0.9, rise: 0, id: Math.random() });
}
const say = (st, text, t = 1.6) => { st.msg = text; st.mt = t; };
export const mad = (st) => st.sy.stam <= 50;
const anyPressed = (inputs, ...names) => Object.values(inputs).some((i) => names.some((n) => i.pressed.has(n)));
const none = () => ({ held: new Set(), pressed: new Set() });

/** Move the bout on by dt seconds. inputs: { slot: { held: Set, pressed: Set } }. */
export function step(st, inputs, dt) {
  const sy = st.sy;
  st.pt += dt;
  for (const p of st.pops) { p.life -= dt; p.rise += dt; }
  st.pops = st.pops.filter((p) => p.life > 0);
  if (st.mt > 0) st.mt -= dt;
  sy.flash = Math.max(0, sy.flash - dt);
  st.tagcool = Math.max(0, st.tagcool - dt);
  const ph = st.phase;

  if (ph === 'intro') {
    if (st.pt > 2.5) { st.phase = 'fight'; st.pt = 0; fx(st, 'bell'); }
    return;
  }
  if (ph === 'corner') {
    if (st.pt > 6 || (st.pt > 1.5 && anyPressed(inputs, 'a', 'start'))) { st.phase = 'intro'; st.pt = 0; }
    return;
  }
  if (ph === 'win' || ph === 'lose') return;
  if (ph === 'sydown') { stepSyDown(st); restBench(st, dt); return; }
  if (ph === 'fdown') {
    if (st.pt > 3) {
      const f = st.f[st.act];
      f.hp = 60; f.state = 'idle'; f.st = 0;
      // In a tag team the brother who is still standing jumps in to help.
      if (!st.coop && st.f.length > 1) {
        st.act = (st.act + 1) % st.f.length;
        const nf = st.f[st.act];
        nf.state = 'idle'; nf.st = 0; nf.moved = false;
        st.tagcool = 1.2;
        fx(st, 'tag');
        say(st, `${FIGHTERS[nf.kind][0]} jumps in!`, 2);
      }
      st.phase = 'fight'; st.pt = 0;
      sy.mode = 'idle'; sy.t = 1.5;
    }
    return;
  }

  // -- the fight --
  st.clock -= dt;
  if (st.clock <= 0) {
    st.clock = 0;
    fx(st, 'bell');
    if (st.round >= ROUNDS) {
      st.phase = 'win'; st.pt = 0; st.result = 'time';
      fx(st, 'win');
    } else {
      st.round += 1;
      st.clock = ROUND_TIME;
      st.phase = 'corner'; st.pt = 0; st.picked = false;
      st.tip = TIPS[(st.round - 1 + Math.floor(st.rnd() * 3)) % TIPS.length];
      st.downs = 0;
      for (const f of st.f) { f.hp = Math.min(100, f.hp + 35); f.en = 100; f.state = 'idle'; f.st = 0; }
      sy.mode = 'idle'; sy.t = 2;
      Object.assign(st.dog, { state: 'none', x: 1, at: uniform(st.rnd, 40, 100) });
    }
    return;
  }
  restBench(st, dt);
  stepTag(st, inputs);
  stepFighter(st, inputs, dt);
  stepSy(st, dt);
  stepDog(st, inputs, dt);
  stepRhino(st, dt);
  st.maxStars = Math.max(st.maxStars, st.stars);
}

function restBench(st, dt) {
  st.f.forEach((f, i) => {
    if (i === st.act) f.en = Math.min(100, f.en + 2 * dt);
    else { f.en = Math.min(100, f.en + 12 * dt); f.hp = Math.min(100, f.hp + 3 * dt); }
  });
}

/** Swap the brothers (one player, tag team): the other one climbs in and the tired one rests. */
export function swap(st) {
  if (st.coop || st.f.length < 2 || st.tagcool > 0) return false;
  const cur = st.f[st.act];
  if (cur.state === 'hit' || cur.state === 'down') return false;
  st.act = (st.act + 1) % st.f.length;
  st.tagcool = 1.2;
  const nf = st.f[st.act];
  nf.state = 'idle'; nf.st = 0; nf.moved = false;
  fx(st, 'tag');
  pop(st, 'TAG!', 'me', 'y');
  say(st, `${FIGHTERS[nf.kind][0]} jumps in!`);
  return true;
}

// Combos: punches landed in a row without getting hit.
export const COMBO = 5;
export const COMBO_BONUS = 4;

// Between rounds, the team picks one thing from the corner bag.
export const CORNER = {
  juice: { label: '🧃 Juice box', what: '+25 health for both' },
  pep: { label: '⭐ Yellowy\'s pep talk', what: 'Start the round with a star' },
  cube: { label: '🐱 Bob\'s spare cube', what: 'Bob can help one more time' },
};

/** Pick one thing from the corner bag between rounds (once per corner). */
export function cornerPick(st, kind) {
  if (st.phase !== 'corner' || st.picked || !CORNER[kind]) return false;
  st.picked = true;
  if (kind === 'juice') for (const f of st.f) f.hp = Math.min(100, f.hp + 25);
  if (kind === 'pep') st.stars = Math.min(3, st.stars + 1);
  if (kind === 'cube') st.bob += 1;
  return true;
}

/** Bob helps: a dizzy Sy, a hug, a star, and tips for Sy's next few moves. */
export function bobHelps(st) {
  if (st.bob <= 0 || st.phase !== 'fight') return false;
  st.bob -= 1;
  const sy = st.sy, f = st.f[st.act];
  sy.stam = Math.max(1, sy.stam - BOB.stam);
  sy.mode = 'open'; sy.t = 2.0; sy.flash = 0.2;
  f.hp = Math.min(100, f.hp + BOB.heal);
  f.en = Math.min(100, f.en + 40);
  if (st.stars < 3) st.stars += 1;
  st.bobCalls = BOB.calls;
  fx(st, 'starpunch');
  pop(st, 'BOB TO THE RESCUE!', 'sy', 'y');
  say(st, `Bob throws his cube! Sy is dizzy. ${FIGHTERS[f.kind][0]} gets a hug and a star.`, 2.4);
  return true;
}

function stepTag(st, inputs) {
  for (const [slot, inp] of Object.entries(inputs)) {
    if (inp.pressed.has('swap')) swap(st);
    if (inp.pressed.has('bob')) bobHelps(st);
    if (!inp.pressed.has('tag')) continue;
    if (!st.coop) {
      if (st.rhino > 0 && st.rx < 0) {
        st.rhino -= 1;
        st.rx = 0;
        fx(st, 'rhino');
        say(st, 'RHINO CHARGES IN!');
      }
      continue;
    }
    const idx = st.f.findIndex((f) => String(f.slot) === String(slot));
    const cur = st.f[st.act];
    if (idx < 0 || idx === st.act || st.tagcool > 0) continue;
    if (cur.state === 'hit' || cur.state === 'down') continue;
    st.act = idx;
    st.tagcool = 1.2;
    const nf = st.f[idx];
    nf.state = 'idle'; nf.st = 0;
    fx(st, 'tag');
    pop(st, 'TAG!', 'me', 'y');
    say(st, `${FIGHTERS[nf.kind][0]} jumps in!`);
  }
}

function stepFighter(st, inputs, dt) {
  const f = st.f[st.act];
  const sy = st.sy;
  const kind = FIGHTERS[f.kind];
  const { held, pressed } = inputs[f.slot] ?? none();
  f.age += dt;
  if (f.st > 0) {
    f.st -= dt;
    if (f.st <= 0) f.state = 'idle';
  }
  if (f.state !== 'idle') return;
  const tired = f.en < 25;
  const treating = held.has('down') && pressed.has('b') && st.dog.state === 'bark';
  if (!treating) {
    if (pressed.has('left')) { Object.assign(f, { state: 'dodgeL', st: kind[3], age: 0, moved: true }); return; }
    if (pressed.has('right')) { Object.assign(f, { state: 'dodgeR', st: kind[3], age: 0, moved: true }); return; }
    if (pressed.has('down')) { Object.assign(f, { state: 'duck', st: kind[3] + 0.05, age: 0, moved: true }); return; }
  }
  if (pressed.has('a') && held.has('up') && st.stars > 0) {
    st.stars -= 1;
    f.state = 'star'; f.st = 0.5;
    land(st, 25 * (tired ? 0.6 : 1), true);
    f.en = Math.max(0, f.en - 12);
    return;
  }
  const side = pressed.has('a') ? 'punchL' : pressed.has('b') ? 'punchR' : null;
  if (side && !(held.has('down') && st.dog.state === 'bark')) {
    f.state = side; f.st = kind[2] * (tired ? 1.5 : 1);
    f.en = Math.max(0, f.en - 7);
    if (sy.mode === 'open') land(st, kind[1] * (tired ? 0.5 : 1), false, side);
    else if (sy.mode === 'idle' || sy.mode === 'recover') {
      fx(st, 'block');
      pop(st, 'BLOCK', side === 'punchL' ? 'syL' : 'syR', 'G');
    }
    if (tired && st.rnd() < 0.3) say(st, `${FIGHTERS[f.kind][0]} is tired!${st.coop || st.f.length > 1 ? ' TAG!' : ''}`);
  }
}

function land(st, dmg, big, side = 'punchL') {
  const sy = st.sy;
  // a combo: every COMBO punches in a row without getting hit, the park crowd cheers and Sy wobbles
  st.combo += 1;
  st.bestCombo = Math.max(st.bestCombo, st.combo);
  if (st.combo % COMBO === 0) { dmg += COMBO_BONUS; fx(st, 'chime'); say(st, `Combo ×${st.combo}! The whole park cheers!`, 1.6); }
  sy.stam = Math.max(0, sy.stam - dmg);
  sy.flash = 0.15;
  fx(st, big ? 'starpunch' : 'punch');
  const words = ['POW!', 'BAM!', 'BOP!'];
  pop(st, big ? 'STAR POW!' : words[Math.floor(st.rnd() * 3)], big ? 'sy' : side === 'punchL' ? 'syL' : 'syR', 'y');
  if (big) { sy.mode = 'open'; sy.t = 1.2; }
  if (sy.stam <= 0) {
    st.phase = 'sydown'; st.pt = 0;
    sy.count = 0; sy.mode = 'down';
    fx(st, 'hit');
  }
}

function stepSyDown(st) {
  const sy = st.sy;
  const n = Math.floor(st.pt / 0.75);
  if (n > sy.count) { sy.count = n; fx(st, 'count'); }
  if (sy.kd === 0 && sy.count >= 6) {
    sy.kd += 1;
    sy.stam = 45;
    sy.mode = 'idle'; sy.t = 1.2;
    st.phase = 'fight'; st.pt = 0;
    say(st, "Sy: Grr! Now I'm MAD!", 2);
  } else if (sy.count >= 10) {
    st.phase = 'win'; st.pt = 0; st.result = 'ko';
    fx(st, 'win');
  }
}

function stepSy(st, dt) {
  const sy = st.sy;
  const f = st.f[st.act];
  const speed = mad(st) ? 0.65 : 1;
  sy.t -= dt;
  const mode = sy.mode;
  if (mode === 'idle' || mode === 'recover' || mode === 'open') {
    if (sy.t <= 0) {
      const r = st.rnd();
      const atk = r < 0.42 ? 'haymaker' : r < 0.78 ? 'belly' : 'fake';
      sy.mode = 'tell'; sy.atk = atk; sy.t = TELL[atk] * speed;
      f.moved = false;
      if (st.bobCalls > 0) { st.bobCalls -= 1; say(st, CALLS[atk], TELL[atk] * speed + 0.3); }
      if (atk === 'belly') fx(st, 'stomp');
    }
    return;
  }
  if (mode === 'tell' && sy.t <= 0) {
    const atk = sy.atk;
    const kind = FIGHTERS[f.kind];
    if (atk === 'fake') {
      if (f.moved) { sy.mode = 'recover'; sy.t = 0.9; say(st, 'Sy: Ha! Gotcha!'); }
      else { sy.mode = 'open'; sy.t = 1.1; say(st, "Sy: Huh? You didn't fall for it!"); }
      return;
    }
    const need = atk === 'haymaker' ? ['duck'] : ['dodgeL', 'dodgeR'];
    if (need.includes(f.state)) {
      sy.mode = 'open'; sy.t = 1.1;
      fx(st, 'whoosh');
      if (f.age <= kind[4] + kind[3] * 0.5 && st.stars < 3) {
        st.stars += 1;
        fx(st, 'star');
        pop(st, 'PERFECT! +STAR', 'me', 'Y');
      }
    } else {
      f.hp -= atk === 'haymaker' ? 18 : 14;
      st.combo = 0;
      f.state = 'hit'; f.st = 0.6;
      fx(st, 'hit');
      pop(st, 'OOF!', 'me', 'R');
      sy.mode = 'recover'; sy.t = 0.7;
      if (f.hp <= 0) {
        f.hp = 0;
        f.state = 'down'; f.st = 99;
        st.downs += 1;
        if (st.downs >= 3) { st.phase = 'lose'; st.pt = 0; fx(st, 'lose'); }
        else { st.phase = 'fdown'; st.pt = 0; say(st, 'Get up! You can do it!', 2.5); }
      }
    }
    return;
  }
  if (mode === 'open' && sy.t <= 0) { sy.mode = 'idle'; sy.t = uniform(st.rnd, 0.8, 1.6) * speed; }
}

// Cerberus runs in from the side (x goes 1 -> 0.3), barks, and sits for a treat.
function stepDog(st, inputs, dt) {
  const d = st.dog;
  const elapsed = ROUND_TIME - st.clock;
  const f = st.f[st.act];
  const inp = inputs[f.slot] ?? none();
  if (d.state === 'none' && elapsed > d.at) {
    d.state = 'run'; d.t = 0;
    fx(st, 'bark');
    say(st, 'Here comes Cerberus! Give him a treat!', 2.5);
  }
  d.t += dt;
  if (d.state === 'run') {
    d.x -= 0.55 * dt;
    if (d.x <= 0.3) { d.state = 'bark'; d.t = 0; }
  } else if (d.state === 'bark') {
    if (Math.floor(d.t / 0.7) !== Math.floor((d.t - dt) / 0.7)) fx(st, 'bark');
    if (inp.held.has('down') && inp.pressed.has('b')) {
      d.state = 'sit'; d.t = 0;
      fx(st, 'wag');
      pop(st, 'GOOD BOY!', 'dog', 'E');
      st.treat = true;
      if (st.stars < 3) st.stars += 1;
    } else if (d.t > 4.5) {
      d.state = 'leave'; d.t = 0;
      if (f.state === 'idle') { f.state = 'hit'; f.st = 0.8; }
      pop(st, 'WOOF!', 'dog', 'R');
      say(st, `Cerberus jumped up! ${FIGHTERS[f.kind][0]} wobbles.`);
    }
  } else if (d.state === 'leave') {
    d.x += 0.7 * dt;
    if (d.x > 1.1) d.state = 'gone';
  }
}

// Rhino charges across the ring and bumps Sy halfway.
function stepRhino(st, dt) {
  if (st.rx < 0) return;
  const before = st.rx;
  st.rx += 0.75 * dt;
  if (before < 0.45 && st.rx >= 0.45) {
    const sy = st.sy;
    sy.stam = Math.max(1, sy.stam - 20);
    sy.mode = 'open'; sy.t = 1.6;
    sy.flash = 0.2;
    fx(st, 'starpunch');
    pop(st, 'RHINO BUMP!', 'sy', 'y');
  }
  if (st.rx > 1) st.rx = -1;
}
