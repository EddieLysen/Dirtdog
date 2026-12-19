'use strict';
// ---------- INPUT ----------
// Keyboard and mouse. Keys map to the action names in actions.js; held keys
// stay in `keys` for moveInput(), runInput() and holdInput().
const keys = {};
let mouseDown = false;
const KEYMAP = {
  e: 'use',
  ' ': 'use',
  escape: 'back',
  p: 'phone',
  i: 'backpack',
  tab: 'backpack',
  j: 'journal',
  m: 'map',
  c: 'wardrobe',
  v: 'drive',
  h: 'hud',
  n: 'music',
};
// Number keys press a menu's shop or casino cards first (see shopGrid, casinoMenu), then its footer buttons.
function pressFoot(n) {
  const b = [...document.querySelectorAll('#body .sc, #body .ct, #foot button')][n - 1];
  if (b && !b.disabled) b.click();
}
addEventListener('keydown', (e) => {
  if ($('title').style.display !== 'none') return;
  const k = e.key.toLowerCase(),
    a = KEYMAP[k];
  if (CS) {
    act(k === 'enter' ? 'use' : a);
    e.preventDefault();
    return;
  }
  if (phoneOn && !lockModal && (a === 'phone' || a === 'back')) {
    act(a);
    e.preventDefault();
    return;
  }
  if (modalOpen) {
    // Typing in a text or number box (like the stash amount) must not press menu buttons.
    const t = e.target;
    if (t && t.tagName === 'INPUT' && !['range', 'checkbox'].includes(t.type) && k !== 'escape') return;
    if (!lockModal && (a === 'back' || (PANEL_ACTS.includes(a) && panelOpen))) {
      act(a);
      e.preventDefault();
    } else if (/^[1-9]$/.test(k)) pressFoot(+k);
    else if (sceneKey(e, k)) e.preventDefault();
    return;
  }
  if (e.repeat && a === 'use') return;
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  if (fishing) {
    if (a === 'use' || a === 'back') act(a);
    return;
  }
  const ki = KB.indexOf(e.key);
  if (ki >= 0) return act('slot', ki);
  if (a) act(a);
});
addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  mouseDown = false;
  padClear();
});
cv.addEventListener('mousedown', (e) => {
  if (modalOpen || !running) return;
  mouseDown = true;
  act('use');
});
addEventListener('mouseup', () => {
  mouseDown = false;
});
cv.addEventListener(
  'wheel',
  (e) => {
    if (modalOpen || !running) return;
    act('slotStep', e.deltaY > 0 ? 1 : -1);
    e.preventDefault();
  },
  { passive: false },
);
