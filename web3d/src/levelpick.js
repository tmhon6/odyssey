// "Go to a level": a grid of the day's 18 levels, put in every page's pause card,
// so a player can jump to any level at any moment (tap it, or Tab to it and press Enter;
// the arrow keys move around the grid).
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

/** Add the grid to `into` (a pause card), before `before`. current: this page's level number. */
export function mountLevelPicker({ into, current, before = null }) {
  const box = document.createElement('div');
  box.className = 'levelpick';
  box.innerHTML = `<div class="lp-head">Go to a level</div><div class="lp-grid" role="list"></div><div class="lp-name" aria-live="polite"></div>`;
  const grid = box.querySelector('.lp-grid');
  const name = box.querySelector('.lp-name');
  const say = (l) => { name.textContent = l ? `${l.n}. ${l.name} · ${l.time} · ${l.blurb}` : ''; };
  const cells = DAY.map((l) => {
    const a = document.createElement('a');
    a.className = 'lp-n' + (l.n === current ? ' here' : '') + (l.soon ? ' soon' : '');
    a.textContent = String(l.n);
    a.title = `Level ${l.n}: ${l.name}`;
    a.setAttribute('role', 'listitem');
    a.setAttribute('aria-label', `Level ${l.n}, ${l.name}${l.n === current ? ' (playing now)' : ''}`);
    if (l.soon) a.setAttribute('aria-disabled', 'true');
    else a.href = levelHref(l, location.search);
    if (l.n === current) a.setAttribute('aria-current', 'page');
    a.addEventListener('focus', () => say(l));
    a.addEventListener('pointerenter', () => say(l));
    a.addEventListener('pointerdown', (e) => e.stopPropagation());
    grid.appendChild(a);
    return a;
  });
  // Arrow keys move through the grid; Enter follows the link. Keep these keys away from the game.
  grid.addEventListener('keydown', (e) => {
    const i = cells.indexOf(document.activeElement);
    if (i < 0) return;
    const cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length || 6;
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
    if (step) {
      e.preventDefault();
      cells[Math.max(0, Math.min(cells.length - 1, i + step))].focus();
    }
    if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation();
  });
  grid.addEventListener('focusout', () => setTimeout(() => { if (!grid.contains(document.activeElement)) say(null); }, 0));
  if (!document.getElementById('levelpick-style')) {
    const css = document.createElement('style');
    css.id = 'levelpick-style';
    css.textContent = `
      .levelpick { margin: 12px 0 4px; }
      .lp-head { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; font-weight: bold; color: #6a6f90; margin-bottom: 6px; }
      .lp-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }
      .lp-n { display: grid; place-items: center; min-height: 40px; border-radius: 12px; background: #e9e4f5; color: #1f2340;
        font-weight: bold; font-size: 17px; text-decoration: none; -webkit-tap-highlight-color: transparent; }
      .lp-n:hover, .lp-n:focus-visible { background: #ffd23f; outline: 3px solid #1f2340; outline-offset: 1px; }
      .lp-n:active { filter: brightness(0.92); }
      .lp-n.here { background: #3b6fd8; color: #fff; }
      .lp-n.soon { opacity: 0.4; pointer-events: none; }
      .lp-name { min-height: 1.3em; font-size: 13px; color: #6a6f90; margin-top: 6px; }
      /* Phones held sideways and short computer windows: a wider pause card, the level grid right
         under "Keep playing", the other buttons two by two, so the levels always show. */
      @media (max-height: 500px) { .lp-n { min-height: 34px; } }
      @media (max-height: 860px) {
        .lp-grid { grid-template-columns: repeat(9, 1fr); }
        .card:has(> .levelpick) { max-width: 640px; display: grid; grid-template-columns: 1fr 1fr; column-gap: 8px; align-items: start; }
        .card:has(> .levelpick) > * { grid-column: 1 / -1; order: 3; }
        .card:has(> .levelpick) > h2 { order: 0; margin: 0 0 4px; }
        .card:has(> .levelpick) > .go { order: 1; margin: 4px 0; padding: 10px; font-size: 19px; }
        .card:has(> .levelpick) > .levelpick { order: 2; margin: 6px 0; }
        .card:has(> .levelpick) > .plain { grid-column: auto; order: 3; margin: 3px 0; padding: 8px; }
        .card:has(> .levelpick) > p { order: 4; }
      }`;
    document.head.appendChild(css);
  }
  into.insertBefore(box, before);
  return box;
}
