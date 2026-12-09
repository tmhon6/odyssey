// Points for the whole day, on every level. Good moments (the sounds that mean "nice!") give points,
// finishing a level gives a bonus, and a few levels add their own. Each level keeps its best score of
// the day; the day's total carries from level to level and shows top right while playing and on every
// end card. Starting Level 1 starts a new day. The best day ever is kept on this device.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

// Points for the sounds that mean something good just happened.
export const SOUND_POINTS = {
  star: 100, deliver: 100, tag: 150, pick: 25, pack: 50, marble: 50, starpunch: 100, punch: 10,
  chime: 50, pop: 25, wag: 50, splash: 10, boing: 10,
};
export const FINISH_BONUS = 500;
const KEY = 'odyssey-points';

function load() {
  try { return JSON.parse(localStorage.getItem(KEY)) || { day: {}, best: 0 }; } catch { return { day: {}, best: 0 }; }
}
function save(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* fine */ } }

/** Which level this page is (index.html is Level 1). */
export function pageLevel(path = typeof location !== 'undefined' ? location.pathname : '') {
  const m = /level(\d+)\.html/.exec(path);
  return m ? Number(m[1]) : 1;
}

const sum = (day) => Object.values(day).reduce((a, b) => a + b, 0);
const fmt = (n) => n.toLocaleString('en-US');

// this page's run
let level = 0, run = 0, finished = false, started = false, pill = null;

/** Start (or restart) this level's run. Level 1 starts a new day. */
export function startRun(n = pageLevel()) {
  level = n; run = 0; finished = false; started = true;
  if (n === 1) { const d = load(); d.day = {}; save(d); }
  show();
}

/** Points for something good, with an optional word for the little "+100" pop. */
export function addPoints(n, why = '') {
  if (!n) return;
  if (!started) startRun();
  run += n;
  const d = load();
  d.day[level] = Math.max(d.day[level] || 0, run);
  d.best = Math.max(d.best || 0, sum(d.day));
  save(d);
  show(`+${fmt(n)}${why ? ` ${why}` : ''}`);
}

/** Lose points (Level 18: Mom hears Minu say no to Appa). The level's score for the day goes down too. */
export function losePoints(n, why = '') {
  if (!n) return 0;
  if (!started) startRun();
  n = Math.min(n, dayTotal());           // the day's total never goes below zero
  if (n <= 0) { show('−0'); return 0; }
  run -= n;
  const d = load();
  d.day[level] = run;
  save(d);
  show(`−${fmt(n)}${why ? ` ${why}` : ''}`);
  return n;
}

export const runPoints = () => run;
export const dayTotal = () => sum(load().day);
export const bestTotal = () => load().best || 0;

/** Called by the sound player for every sound. */
export function soundPoints(name) {
  if (SOUND_POINTS[name] && started) addPoints(SOUND_POINTS[name]);
}

// -- on screen: a pill top right, a little pop for each gain, and a line on the end card --------------
function mount() {
  if (pill || typeof document === 'undefined' || !document.body) return;
  pill = document.createElement('div');
  pill.id = 'kpoints';
  pill.style.cssText = 'position:fixed;right:calc(10px + env(safe-area-inset-right, 0px));top:calc(58px + env(safe-area-inset-top, 0px));'
    + 'background:rgba(31,35,64,0.72);color:#ffd23f;font:800 15px/1 system-ui,-apple-system,sans-serif;padding:6px 10px;border-radius:12px;'
    + 'pointer-events:none;z-index:4;display:none';
  document.body.append(pill);
}
function show(pop) {
  mount();
  if (!pill) return;
  pill.style.display = started ? '' : 'none';
  pill.textContent = `⭐ ${fmt(dayTotal())}`;
  if (pop) {
    const p = document.createElement('div');
    p.textContent = pop;
    p.style.cssText = 'position:fixed;right:calc(14px + env(safe-area-inset-right, 0px));top:calc(88px + env(safe-area-inset-top, 0px));color:#ffd23f;'
      + 'font:800 16px system-ui,-apple-system,sans-serif;text-shadow:0 2px 6px rgba(0,0,0,.6);pointer-events:none;z-index:4;transition:transform .9s ease-out,opacity .9s ease-in';
    document.body.append(p);
    requestAnimationFrame(() => { p.style.transform = 'translateY(-26px)'; p.style.opacity = '0'; });
    setTimeout(() => p.remove(), 1000);
  }
}

// The end cards of all the pages: a win gives the finish bonus once, then says the points.
const WIN_CARDS = ['kdone', 'win', 'done', 'end'];
function onCard(card) {
  if (card.id === 'kdone' && document.getElementById('knext')?.hidden) return;   // the kit's Try again card
  if (!started) startRun();
  if (!finished) { finished = true; addPoints(FINISH_BONUS, 'Level done!'); }
  const box = card.querySelector('.card') || card;
  let line = box.querySelector('.kpoints-line');
  if (!line) {
    line = document.createElement('p');
    line.className = 'kpoints-line';
    line.style.cssText = 'margin:6px 0;font-weight:700;color:#b07a00';
    const at = box.querySelector('a.go, button.go, button');
    if (at) at.before(line); else box.append(line);
  }
  const day = dayTotal(), best = bestTotal();
  line.innerHTML = `⭐ This level: <b>${fmt(run)}</b> · Today: <b>${fmt(day)}</b>` + (level === 18 ? `<br>🏆 Final score for the day: <b>${fmt(day)}</b>${day >= best ? ' — a new best!' : ` (best ${fmt(best)})`}` : ` · Best day: ${fmt(best)}`);
}

if (typeof window !== 'undefined') {
  const watch = () => {
    new MutationObserver((list) => {
      for (const m of list) {
        const el = m.target;
        const card = WIN_CARDS.includes(el.id);
        if (card && !el.hidden) { onCard(el); el.dataset.kpShown = '1'; }
        // leaving the title card starts a run; leaving an end card (play again, try again) starts a new one
        else if (el.hidden && ((el.id === 'title' || el.id === 'ktitle') && !started || card && el.dataset.kpShown)) { delete el.dataset.kpShown; startRun(); }
      }
    }).observe(document.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', watch); else watch();
}
