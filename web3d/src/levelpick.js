// "All 18 levels": an overview of the whole day, one card per level with a picture, its time,
// who plays it and what kind of game it is. Every page's pause card gets a button that opens it,
// and so does every title card. Tap a card to go to that level (or move with the arrow keys
// and press Enter; Esc closes the overview).
// © 2026 TM Hong. All rights reserved. Free to play for personal use.

import { DAY } from './kit/chain.js';

const KEEP = ['q', 'webgl', 'webgpu'];   // picture settings carry over to the next page

/** The link to a level's page, keeping the picture settings in `search`. */
export function levelHref(level, search = '') {
  const from = new URLSearchParams(search);
  const to = new URLSearchParams();
  for (const k of KEEP) if (from.has(k)) to.set(k, from.get(k));
  const q = to.toString().replace(/=(?=&|$)/g, '');
  return `./${level.page}${q ? `?${q}` : ''}`;
}

/** What kind of game each level is, and how it plays, in a few words a kid can read. */
export const KINDS = {
  1: { kind: 'Explore the house', play: 'Help Jinu and pack your bag before the bus comes.' },
  2: { kind: 'Math quiz', play: 'Answer each problem before its fuse burns down.' },
  3: { kind: 'Tag, through your own eyes', play: 'Tag all five friends in the hedge maze.' },
  4: { kind: 'Dress-up + kart race', play: 'Get Jinu dressed, then race to school.' },
  5: { kind: 'Jump and climb', play: 'Hop over pillow hills and find seven crayons.' },
  6: { kind: 'Photo ride', play: 'Ride the wagon and snap photos of happy memories.' },
  7: { kind: 'Aim and throw', play: 'Throw a drawing to each kid when the fan is calm.' },
  8: { kind: 'Lunch rush', play: 'Fill trays and feed six hungry big kids.' },
  9: { kind: 'Paddle game', play: 'Turn your book to bat the ball back. First to five!' },
  10: { kind: 'Hold hands, walk home', play: 'Keep hold of Jinu as he grabs shiny rocks.' },
  11: { kind: 'Rhythm', play: 'Tap to the beat to pull Jinu away from the games.' },
  12: { kind: 'Boxing', play: 'Duck, dodge and bop the big kid. Tag team!' },
  13: { kind: 'Search in the dark', play: 'Light up the field with fireworks to find the shoe.' },
  14: { kind: 'Three games in one', play: 'A text game, a sky shooter, then rock the baby.' },
  15: { kind: 'Quick little games', play: 'Lots of tiny games, faster and faster.' },
  16: { kind: 'Spot it + snack run', play: "Find Appa's car, make a snack, true or fib?" },
  17: { kind: 'Talk and type', play: 'Help Jinu brush, then tell Appa about your day.' },
  18: { kind: 'Dream: tower defense', play: 'Drift off, then shoo the bad dreams away.' },
};

const PARTS = [
  { name: 'Morning', from: 1 },
  { name: 'Afternoon', from: 9 },
  { name: 'Evening', from: 13 },
];

let ov = null;        // the overview, made the first time it opens
let opener = null;    // what had focus before it opened, to give focus back
let here = 0;         // this page's level number

function build() {
  const box = document.createElement('div');
  box.className = 'lp-ov';
  box.hidden = true;
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'All 18 levels');
  const parts = PARTS.map((p, i) => {
    const to = (PARTS[i + 1]?.from ?? 19) - 1;
    const cards = DAY.filter((l) => l.n >= p.from && l.n <= to).map((l) => {
      const k = KINDS[l.n] || { kind: '', play: l.blurb };
      const now = l.n === here;
      const href = l.soon ? '' : `href="${levelHref(l, location.search)}"`;
      return `<a class="lp-card${now ? ' here' : ''}${l.soon ? ' soon' : ''}" ${href} role="listitem"
          aria-label="Level ${l.n}, ${l.name}. ${k.kind}. ${k.play}${now ? ' You are playing this one now.' : ''}"
          ${now ? 'aria-current="page"' : ''} ${l.soon ? 'aria-disabled="true"' : ''}>
        <span class="lp-pic" style="background-image:url(./cards/level${l.n}.webp)">
          <span class="lp-num">${l.n}</span>
          ${now ? '<span class="lp-now">You are here</span>' : ''}
          <span class="lp-kind">${k.kind}</span>
        </span>
        <span class="lp-body">
          <span class="lp-name">${l.name}</span>
          <span class="lp-meta">${l.time} · ${l.who}</span>
          <span class="lp-play">${k.play}</span>
        </span>
      </a>`;
    }).join('');
    return `<h3 class="lp-part">${p.name}</h3><div class="lp-grid" role="list">${cards}</div>`;
  }).join('');
  box.innerHTML = `
    <div class="lp-top">
      <div><div class="lp-kick">Odyssey · one whole day</div><h2>All 18 levels</h2></div>
      <button class="lp-x" type="button" aria-label="Close">✕</button>
    </div>
    <div class="lp-scroll">${parts}<p class="lp-foot"><a href="../">Choose another version</a></p></div>`;
  box.querySelector('.lp-x').addEventListener('click', close);
  // Taps and clicks on the overview stay here, away from the game's thumb controls.
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'touchstart', 'mousedown', 'wheel'])
    box.addEventListener(t, (e) => e.stopPropagation(), { passive: true });
  box.addEventListener('click', (e) => { if (e.target === box) close(); });
  document.body.appendChild(box);
  return box;
}

const cardsOf = () => [...ov.querySelectorAll('.lp-card')];

// While the overview is open, keys belong to it: arrows move between cards, Enter opens one,
// Esc closes. Nothing reaches the game underneath (Tab still moves focus).
function onKey(e) {
  if (!ov || ov.hidden) return;
  if (e.key === 'Tab') return;
  e.stopImmediatePropagation();
  if (e.key === 'Escape') { e.preventDefault(); close(); return; }
  const cards = cardsOf();
  const i = cards.indexOf(document.activeElement);
  if (!/^Arrow/.test(e.key)) return;
  e.preventDefault();
  if (i < 0) { (cards.find((c) => c.classList.contains('here')) || cards[0]).focus(); return; }
  const me = cards[i].getBoundingClientRect();
  let best = null, bestD = Infinity;
  for (const c of cards) {
    if (c === cards[i]) continue;
    const r = c.getBoundingClientRect();
    const dx = (r.left + r.width / 2) - (me.left + me.width / 2);
    const dy = (r.top + r.height / 2) - (me.top + me.height / 2);
    const ok = { ArrowLeft: dx < -4 && Math.abs(dy) < me.height / 2, ArrowRight: dx > 4 && Math.abs(dy) < me.height / 2,
      ArrowUp: dy < -4, ArrowDown: dy > 4 }[e.key];
    if (!ok) continue;
    const d = e.key === 'ArrowUp' || e.key === 'ArrowDown' ? Math.abs(dy) * 4 + Math.abs(dx) : Math.abs(dx);
    if (d < bestD) { bestD = d; best = c; }
  }
  if (!best && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) best = cards[i + (e.key === 'ArrowRight' ? 1 : -1)];
  if (best) { best.focus(); best.scrollIntoView({ block: 'nearest' }); }
}

/** Open the overview of all the levels. */
export function openOverview() {
  if (!ov) ov = build();
  opener = document.activeElement;
  ov.hidden = false;
  const now = ov.querySelector('.lp-card.here') || ov.querySelector('.lp-card');
  now.scrollIntoView({ block: 'center' });
  if (matchMedia('(pointer: fine)').matches) now.focus({ preventScroll: true });
  else ov.querySelector('.lp-x').focus({ preventScroll: true });
}

export function closeOverview() { close(); }
function close() {
  if (!ov || ov.hidden) return;
  ov.hidden = true;
  if (opener && opener.focus) opener.focus({ preventScroll: true });
}

function button(text, cls) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = cls;
  b.innerHTML = `<span class="lp-icon" aria-hidden="true"><i></i><i></i><i></i><i></i></span>${text}`;
  b.addEventListener('pointerdown', (e) => e.stopPropagation());
  // Enter or Space on this button opens the overview; it must not also start the level.
  b.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') e.stopPropagation(); });
  b.addEventListener('click', (e) => { e.stopPropagation(); openOverview(); });
  return b;
}

/**
 * Put an "All 18 levels" button in `into` (a pause card), under its "Keep playing" button (else before `before`), and one on the title
 * card (`title`, else #titlelevels or .knav, if the page has one). current: this page's level.
 */
export function mountLevelPicker({ into, current, before = null, title = null }) {
  here = current;
  style();
  if (!window.__lpKeys) { window.addEventListener('keydown', onKey, true); window.__lpKeys = true; }
  const box = document.createElement('div');
  box.className = 'lp-pause levelpick';
  box.appendChild(button('All 18 levels', 'plain lp-open'));
  // Right under "Keep playing", so it shows even on a phone held sideways.
  const go = into.querySelector(':scope > .go');
  if (go) go.after(box); else into.insertBefore(box, before);
  title = title || document.getElementById('titlelevels') || document.querySelector('.knav');
  if (title) {
    title.innerHTML = '<span class="lp-other"><a href="../">Choose another version</a></span>';
    title.classList.add('lp-title');
    title.prepend(button('See all 18 levels', 'plain lp-open'));
  }
  return box;
}

function style() {
  if (document.getElementById('levelpick-style')) return;
  const css = document.createElement('style');
  css.id = 'levelpick-style';
  css.textContent = `
    .lp-open { display: flex; align-items: center; justify-content: center; gap: 10px; font-weight: bold; color: #1f2340; cursor: pointer; }
    .lp-open:hover, .lp-open:focus-visible { border-color: #ffd23f; outline: 3px solid #1f2340; outline-offset: 1px; }
    .lp-icon { display: inline-grid; grid-template-columns: 8px 8px; gap: 2px; }
    .lp-icon i { width: 8px; height: 6px; border-radius: 2px; background: #3d7fd9; }
    .lp-icon i:nth-child(2) { background: #e0a43a; } .lp-icon i:nth-child(3) { background: #5aa469; } .lp-icon i:nth-child(4) { background: #8a6cd1; }
    .lp-pause .lp-open { border-color: #e8c78a; background: #fff8e6; }
    .lp-title { margin: 6px 0 2px !important; }
    .lp-title .lp-open { margin: 0 0 8px; }
    .lp-other { display: block; }

    .lp-ov { position: fixed; inset: 0; z-index: 200; display: flex; flex-direction: column;
      background: radial-gradient(120% 90% at 50% 0%, #24284c, #0a0b18);
      color: #f4ecd8; font-family: var(--font, system-ui, sans-serif); touch-action: pan-y;
      padding: calc(10px + env(safe-area-inset-top)) calc(12px + env(safe-area-inset-right)) 0 calc(12px + env(safe-area-inset-left)); }
    .lp-ov[hidden] { display: none; }
    .lp-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; max-width: 1180px; width: 100%; margin: 0 auto 6px; }
    .lp-top h2 { margin: 0; font-size: 24px; letter-spacing: 0.01em; }
    .lp-kick { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #e8c78a; font-weight: bold; }
    .lp-x { flex: none; width: 44px; height: 44px; border-radius: 50%; border: 1px solid rgba(255, 226, 168, 0.4);
      background: rgba(255,255,255,0.08); color: #f4ecd8; font-size: 20px; cursor: pointer; }
    .lp-x:hover, .lp-x:focus-visible { background: rgba(255,255,255,0.2); outline: 2px solid #ffd23f; }
    .lp-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; touch-action: pan-y;
      max-width: 1180px; width: 100%; margin: 0 auto; padding: 0 2px calc(16px + env(safe-area-inset-bottom)); }
    .lp-part { margin: 12px 2px 8px; font-size: 13px; letter-spacing: 0.1em; text-transform: uppercase; color: #b9b2d6; font-weight: bold; }
    .lp-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 210px), 1fr)); gap: 12px; }
    .lp-card { display: flex; flex-direction: column; border-radius: 16px; overflow: hidden; text-decoration: none; color: inherit;
      background: #1b1e38; border: 1px solid rgba(255, 226, 168, 0.18); box-shadow: 0 6px 18px rgba(0,0,0,0.35);
      transition: transform 0.12s, border-color 0.12s; -webkit-tap-highlight-color: transparent; }
    .lp-card:hover, .lp-card:focus-visible { transform: translateY(-2px); border-color: #ffd23f; outline: 3px solid #ffd23f; outline-offset: 1px; }
    .lp-card:active { transform: scale(0.98); }
    .lp-card.here { border-color: #ffd23f; box-shadow: 0 0 0 2px #ffd23f, 0 6px 24px rgba(255, 210, 63, 0.25); }
    .lp-card.soon { opacity: 0.45; pointer-events: none; }
    .lp-pic { position: relative; display: block; aspect-ratio: 16 / 9; background: #0c0d1c center / cover no-repeat; }
    .lp-pic::after { content: ''; position: absolute; inset: 0; background: linear-gradient(180deg, rgba(0,0,0,0.25) 0%, rgba(0,0,0,0) 35%, rgba(0,0,0,0) 55%, rgba(8,9,20,0.85) 100%); }
    .lp-num { position: absolute; z-index: 1; left: 8px; top: 8px; min-width: 30px; height: 30px; padding: 0 6px; border-radius: 15px;
      display: grid; place-items: center; background: rgba(12, 13, 28, 0.75); color: #fff; font-weight: bold; font-size: 16px;
      border: 1px solid rgba(255,255,255,0.35); }
    .lp-now { position: absolute; z-index: 1; right: 8px; top: 8px; padding: 4px 9px; border-radius: 12px; background: #ffd23f; color: #1f2340;
      font-size: 11px; font-weight: bold; text-transform: uppercase; letter-spacing: 0.05em; }
    .lp-kind { position: absolute; z-index: 1; left: 8px; bottom: 7px; right: 8px; font-weight: bold; font-size: 15px; color: #fff;
      text-shadow: 0 1px 3px rgba(0,0,0,0.8); }
    .lp-body { display: flex; flex-direction: column; gap: 2px; padding: 8px 10px 11px; }
    .lp-name { font-weight: bold; font-size: 15px; color: #f4ecd8; }
    .lp-meta { font-size: 12px; color: #e8c78a; }
    .lp-play { font-size: 13px; line-height: 1.35; color: #cfc9e6; margin-top: 2px; }
    .lp-foot { text-align: center; font-size: 13px; margin: 18px 0 4px; }
    .lp-foot a { color: #e8c78a; }
    /* Phone held upright: two cards side by side. */
    @media (max-width: 520px) {
      .lp-grid { grid-template-columns: 1fr 1fr; gap: 9px; }
      .lp-kind { font-size: 13px; }
      .lp-name { font-size: 14px; }
      .lp-play { font-size: 12px; }
      .lp-body { padding: 6px 8px 9px; }
    }
    /* Phone on its side: a smaller header so more cards show. */
    @media (max-height: 500px) {
      .lp-top h2 { font-size: 19px; }
      .lp-kick { display: none; }
      .lp-x { width: 38px; height: 38px; }
      .lp-grid { grid-template-columns: repeat(auto-fill, minmax(170px, 1fr)); gap: 9px; }
      .lp-part { margin: 8px 2px 6px; }
    }`;
  document.head.appendChild(css);
}
