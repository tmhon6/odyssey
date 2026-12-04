// Switching between this smooth 3D version and the 8-bit one while playing.
// A tap on the "8-BIT" button asks "Sure?" once, so a stray tap doesn't end the level;
// Tab on a keyboard switches at once. The 8-bit game starts at the same level.

export const CONFIRM_MS = 3000;

/** The 8-bit page for a level, from any page in /3d/ (index.html or levelN.html). */
export function url8bit(level) {
  return Number.isInteger(level) ? `../8bit/#level=${level}` : '../8bit/';
}

/**
 * Put the switch button in `into` (the HUD's top bar) and listen for Tab.
 * level: the level this page plays. Returns the button.
 */
export function mountSwitch({ level, into, before = null, go = (u) => { location.href = u; } }) {
  const btn = document.createElement('button');
  btn.id = 'switch8';
  btn.className = 'pill switch8';
  btn.type = 'button';
  btn.setAttribute('aria-label', 'Switch to the 8-bit version');
  btn.textContent = '8-BIT';
  let armed = 0;
  let timer = null;
  const leave = () => go(url8bit(level));
  const reset = () => { armed = 0; btn.textContent = '8-BIT'; btn.classList.remove('sure'); };
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    if (armed && performance.now() - armed < CONFIRM_MS) { leave(); return; }
    armed = performance.now();
    btn.textContent = 'Sure?';
    btn.classList.add('sure');
    clearTimeout(timer);
    timer = setTimeout(reset, CONFIRM_MS);
  });
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Tab' && !e.altKey && !e.ctrlKey && !e.metaKey) { e.preventDefault(); leave(); }
  });
  if (!document.getElementById('switch8-style')) {
    const css = document.createElement('style');
    css.id = 'switch8-style';
    css.textContent = `
      .switch8 { border: 0; flex: none; cursor: pointer; pointer-events: auto; font-size: 13px; letter-spacing: 0.04em; }
      .switch8.sure { background: #ffd23f; color: #1f2340; }`;
    document.head.appendChild(css);
  }
  into.insertBefore(btn, before);
  return btn;
}
