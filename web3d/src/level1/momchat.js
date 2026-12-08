// Level 1: the box for talking with Mom. Walk up to her and press A: she says her line, and a box
// opens where the player types what Minu says back. She answers whatever was typed (mom.js).
// The morning holds still while they talk, and typing never sets off the game's own keys.
// © 2026 TM Hong. All rights reserved. Free to play for personal use.
import { momSays } from './mom.js';
import { MAX_ANSWER } from '../level18/answer.js';

const CSS = `
#momchat { position: fixed; left: 50%; bottom: calc(14px + env(safe-area-inset-bottom, 0px)); transform: translateX(-50%);
  width: min(520px, calc(100% - 24px)); max-height: 60vh; display: flex; flex-direction: column; gap: 8px;
  background: rgba(255, 250, 240, 0.97); color: #2a2230; border: 3px solid #b0476b; border-radius: 18px;
  padding: 12px 14px 10px; box-shadow: 0 6px 24px rgba(0,0,0,0.3); z-index: 40; font-size: 15px; }
#momchat[hidden] { display: none; }
#momchat .log { overflow-y: auto; display: flex; flex-direction: column; gap: 6px; min-height: 0; }
#momchat .log p { margin: 0; line-height: 1.35; }
#momchat .log .mom b { color: #b0476b; }
#momchat .log .minu { color: #3d5f8a; text-align: right; }
#momchat .row { display: flex; gap: 8px; }
#momchat input { flex: 1 1 auto; width: auto; min-width: 0; box-sizing: border-box; font-size: 17px; padding: 9px 12px; border-radius: 12px;
  border: 2px solid #b0476b; background: #fff; color: #222; }
#momchat .send { width: auto; margin: 0; box-shadow: none; flex: 0 0 auto; padding: 9px 14px; font-size: 16px; font-weight: bold; border-radius: 12px; border: 0;
  background: #b0476b; color: #fff; white-space: nowrap; }
#momchat .bye { align-self: center; width: auto; margin: 0; background: transparent; border: 0; color: #7a5a8a; text-decoration: underline; font-size: 14px; padding: 2px 10px; }
/* while talking, the walk and look zones and the A tag rest */
body.momtalk #stickzone, body.momtalk #lookzone, body.momtalk #tag, body.momtalk #pad { display: none !important; }
`;

const esc = (t) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/**
 * Puts the chat box on the page. getLevel() gives the current Level1; onOpen/onClose let the page
 * switch its own mode so the stick, buttons and keys rest while the box is open.
 */
export function mountMomChat({ getLevel, audio, coarse, onOpen, onClose }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const box = document.createElement('div');
  box.id = 'momchat';
  box.hidden = true;
  box.innerHTML = `<div class="log" aria-live="polite"></div>
    <form class="row" autocomplete="off">
      <input type="text" maxlength="${MAX_ANSWER}" enterkeyhint="send" autocapitalize="sentences" autocorrect="on"
        spellcheck="false" placeholder="Say something to Mom..." aria-label="What Minu says to Mom" />
      <button type="submit" class="send">Tell Mom</button>
    </form>
    <button type="button" class="bye">Bye, Mom</button>`;
  document.body.appendChild(box);
  const log = box.querySelector('.log');
  const field = box.querySelector('input');
  // Nothing in the box reaches the game: no walking, looking, or shortcut keys.
  for (const ev of ['pointerdown', 'pointerup', 'pointermove', 'touchstart', 'wheel']) box.addEventListener(ev, (e) => e.stopPropagation());
  field.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') close();
  });
  field.addEventListener('keyup', (e) => e.stopPropagation());

  let open = false, talks = 0, closeT = 0;
  const add = (who, text) => {
    const p = document.createElement('p');
    p.className = who;
    p.innerHTML = who === 'mom' ? `<b>Mom:</b> ${esc(text)}` : esc(text);
    log.appendChild(p);
    while (log.children.length > 12) log.firstChild.remove();
    log.scrollTop = log.scrollHeight;
  };

  function context() {
    const lv = getLevel();
    return {
      hint: lv.state === 'play' ? lv.makeHint() : '',
      clock: lv.clock,
      packed: lv.packed,
      cross: lv.madT > 0 || Object.values(lv.pranks).some((n) => n >= 5),
      talks,
    };
  }

  function show(firstLine) {
    if (open) return;
    const lv = getLevel();
    if (lv.state !== 'play') return;
    clearTimeout(closeT);
    open = true; talks = 0;
    lv.chatting = true;
    lv.setSteer(0, 0);
    log.textContent = '';
    add('mom', firstLine);
    field.value = '';
    box.hidden = false;
    document.body.classList.add('momtalk');
    onOpen?.();
    // On a computer the cursor goes straight into the box. On a phone, tapping it brings up the
    // keyboard (popping it up by itself would cover Mom).
    if (!coarse) setTimeout(() => field.focus(), 30);
  }

  function close() {
    if (!open) return;
    open = false;
    clearTimeout(closeT);
    field.blur();
    box.hidden = true;
    const lv = getLevel();
    lv.chatting = false;
    lv.momT = 1.5;
    lv.progress();                    // talking to Mom counts as doing something (no Bob hint yet)
    document.body.classList.remove('momtalk');
    onClose?.();
  }

  function send(text) {
    if (!open) return;
    const r = momSays(text, context());
    talks++;
    add('minu', r.said);
    add('mom', r.mom);
    field.value = '';
    audio?.play('blip');
    getLevel().say(`Mom: "${r.mom}"`, 4);
    if (r.end) {
      field.blur();
      // a rude word: once the box closes, Mom comes over for a big telling-off (see momscold.js)
      closeT = setTimeout(() => { close(); if (r.scold) getLevel().scold(r.scold); }, r.scold ? 1200 : 2200);
    }
  }

  box.querySelector('form').addEventListener('submit', (e) => { e.preventDefault(); send(field.value); });
  box.querySelector('.bye').addEventListener('click', () => send(''));

  return { show, close, isOpen: () => open };
}
