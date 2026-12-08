// Captions for sounds, on every level: when a sound plays, a short line at the bottom of the screen
// says what it was ("🔔 The bell rings"), so the game can be followed with the sound off.
// On by default; the pause menu has a Captions button, and C toggles them on a keyboard.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

// What each sound says. Sounds left out (footsteps, typing, menu clicks, hops) happen too often to caption.
export const SOUND_CAPTIONS = {
  bell: '🔔 The bell rings',
  punch: '👊 Pow!',
  starpunch: '⭐ Star punch!',
  block: '🛡️ Blocked',
  whoosh: '💨 Whoosh',
  stomp: '🦶 Stomp, stomp',
  star: '✨ Sparkle',
  hit: '💥 Bonk!',
  boom: '💥 KABOOM!',
  lose: '🎵 Uh-oh tune',
  bark: '🐶 Woof woof!',
  wag: '🐶 Happy whimper',
  tag: '👋 Tag!',
  splash: '💦 Splash',
  chime: '🎐 Chimes',
  shush: '🤫 Shhhh!',
  page: '📖 A page turns',
  clank: '⛓️ Clank! (book bounce)',
  pick: '✋ Picked up',
  drop: '⬇️ Dropped',
  bounce: '🏀 Boing',
  click: '🔘 Click',
  hum: '〰️ Microwave humming',
  ding: '🔔 DING!',
  flush: '🚽 FLUSH!',
  clang: '🍳 Clang!',
  whoosh: '💨 Whoosh',
  pack: '🎒 Into the backpack',
  pour: '🥣 Pouring',
  deliver: '✅ Ta-da!',
  flutter: '📄 A drawing blows away',
  wrong: '❌ Bzzt, not that one',
  pop: '🎈 Pop',
  honk: '🚗 HONK!',
  whistle: '📣 Tweet tweet! (the crossing guard)',
  drum: '🥁 Boom, boom (the school band)',
  rock: '✨ A shiny rock!',
  rhino: '🦏 Rhino snorts',
  peek: '👀 Bob turns around!',
  win: '🎉 Hooray tune',
  knock: '🚪 Knock knock',
  mad: '😡 Jinu stomps and yells',
  doorbell: '🔔 Ding dong!',
  tv: '📺 Cartoon music',
  fridge: '🧊 Fridge door slams',
  washer: '🌀 The washer rumbles and thumps',
  stairs: '👣 Footsteps on the stairs',
  boing: '🌀 Boing!',
  marble: '🔮 Clink',
  yawn: '🥱 Yaaawn',
  shutter: '📸 Click! (a photo)',
};

const KEY = 'odyssey-captions';
let on = true;
try { on = localStorage.getItem(KEY) !== '0'; } catch { /* fine */ }
let box = null;
const lines = [];          // { el, text, n, until }
const last = {};           // when each sound was last captioned, so rapid repeats count up instead
let timer = null;

export function captionsOn() { return on; }

export function setCaptions(v) {
  on = v;
  try { localStorage.setItem(KEY, v ? '1' : '0'); } catch { /* fine */ }
  if (!v) clear();
  for (const b of document.querySelectorAll('.kcc-toggle')) b.textContent = label();
}

const label = () => `Captions: ${on ? 'on' : 'off'}`;

function mount() {
  if (box || typeof document === 'undefined' || !document.body) return;
  box = document.createElement('div');
  box.id = 'kcc';
  box.setAttribute('aria-live', 'polite');
  box.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(16px + env(safe-area-inset-bottom, 0px));'
    + 'max-width:min(58vw,440px);display:flex;flex-direction:column;align-items:center;gap:4px;pointer-events:none;z-index:4';
  document.body.append(box);
}

function clear() {
  for (const l of lines) l.el.remove();
  lines.length = 0;
}

function tick() {
  const now = performance.now();
  for (let i = lines.length - 1; i >= 0; i--) {
    const l = lines[i];
    if (now > l.until) { l.el.remove(); lines.splice(i, 1); } else if (now > l.until - 400) l.el.style.opacity = '0';
  }
  timer = lines.length ? setTimeout(tick, 150) : null;
}

/** Show a caption line at the bottom of the screen for a few seconds. */
export function caption(text, secs = 2.2) {
  if (!on || !text) return;
  mount();
  if (!box) return;
  const now = performance.now();
  const same = lines.find((l) => l.text === text);
  if (same) {
    same.n++; same.until = now + secs * 1000; same.el.style.opacity = '1';
    same.el.textContent = `${text} ×${same.n}`;
  } else {
    const el = document.createElement('div');
    el.textContent = text;
    el.style.cssText = 'background:rgba(15,18,32,0.82);color:#fff;font:600 15px/1.25 system-ui,-apple-system,sans-serif;'
      + 'padding:5px 12px;border-radius:10px;text-align:center;transition:opacity .35s';
    box.append(el);
    lines.push({ el, text, n: 1, until: now + secs * 1000 });
    while (lines.length > 2) lines.shift().el.remove();
  }
  if (!timer) timer = setTimeout(tick, 150);
}

/** Called by the sound player for every sound, heard or muted. */
export function soundCaption(name) {
  const text = SOUND_CAPTIONS[name];
  if (!text || !on) return;
  const now = typeof performance !== 'undefined' ? performance.now() : 0;
  if (last[name] && now - last[name] < 250) return;      // one sound made of several quick plays
  last[name] = now;
  caption(text);
}

// The Captions button goes in each page's pause menu, right under the Sound button.
function addToggle() {
  for (const snd of document.querySelectorAll('#ksound, #sound')) {
    if (snd.parentNode.querySelector('.kcc-toggle')) continue;
    const b = document.createElement('button');
    b.className = `${snd.className} kcc-toggle`;
    b.textContent = label();
    b.onclick = () => setCaptions(!on);
    snd.after(b);
  }
}
if (typeof window !== 'undefined') {
  const ready = () => { addToggle(); setTimeout(addToggle, 1500); };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', ready); else ready();
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyC' || e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA/.test(e.target?.tagName)) return;
    setCaptions(!on);
    const was = on; on = true; caption(`Captions ${was ? 'on' : 'off'}`, 1.4); on = was;
  });
}
