'use strict';
// ---------- ACTIONS ----------
// Every player command goes through act(name, arg). The keyboard (input.js)
// maps keys to these names, and the touch controls will call the same names,
// so both play the game the same way.
//
//   use        interact, advance a cutscene, or hook/reel a fish
//   back       close the open menu, skip a cutscene, stop fishing, or open the pause menu
//   phone      open or close the phone
//   backpack, journal, map, wardrobe   open (or close, when a panel is open)
//   drive      get in or out of your car
//   hud        hide or show the HUD
//   music      music on or off
//   slot       pick hotbar slot `arg` (0-11)
//   slotStep   move the hotbar selection by `arg` (+1 or -1)
//
// Held inputs (movement, run, holding the reel) are read each frame through
// moveInput(), runInput() and holdInput(). The keyboard fills `keys`; touch
// controls fill PAD.
const PAD = { x: 0, y: 0, run: false, hold: false };
// Touch screens get on-screen controls (ui/touch.js). ?touch=1 forces them.
const TOUCH = matchMedia('(pointer: coarse)').matches || /[?&]touch=1/.test(location.search);
const PHONE = TOUCH && Math.min(screen.width, screen.height) < 600;

// Text written for a keyboard ("press E", <kbd>M</kbd>) reworded for touch
// controls. Every menu, toast, tooltip, goal and lesson goes through it.
const TOUCH_KEYS = {
  e: '<b>Use</b>',
  space: '<b>Use</b>',
  p: '<b>Phone</b>',
  i: '<b>Bag</b>',
  tab: '<b>Bag</b>',
  v: '<b>Car</b>',
  esc: '<b>×</b>',
  m: '<b>Menu</b> → Map',
  j: '<b>Menu</b> → Journal',
  c: '<b>Menu</b> → Wardrobe',
  n: '<b>Menu</b> → Sound',
  h: '<b>Menu</b> → Show all panels',
};
function tw(s) {
  if (!TOUCH || typeof s !== 'string' || !/press|kbd|click|\(C\)|\(M\)|arrow keys/i.test(s)) return s;
  const key = (k) => {
    k = k.toLowerCase();
    return TOUCH_KEYS[k] || (/^[0-9]$/.test(k) ? `hotbar slot <b>${k}</b>` : null);
  };
  return (
    s
      .replace(/\b(R|r)ight-click(s|ing)?\b/g, (m, R) => (R === 'R' ? 'Press and hold' : 'press and hold'))
      .replace(
        /\b(C|c)lick(s|ing|ed)?\b/g,
        (m, C, e) =>
          (C === 'C' ? 'Tap' : 'tap') + (e === 's' ? 's' : e === 'ing' ? 'ping' : e === 'ed' ? 'ped' : ''),
      )
      .replace(/<kbd>W<\/kbd><kbd>A<\/kbd><kbd>S<\/kbd><kbd>D<\/kbd>( or the arrow keys)?/g, 'the joystick')
      .replace(/\b(P|p)ress (?:<kbd>)?([A-Za-z0-9]+)(?:<\/kbd>)?( \(\w+\))?/g, (m, P, k, paren) => {
        const t = key(k);
        return t ? `${P === 'P' ? 'Tap' : 'tap'} ${t}` : m;
      })
      .replace(/\(P or Esc again[^)]*\)/g, '(<b>×</b> puts it away)')
      // reeling: one button on touch, so "hold E, Space or the mouse" is just Reel
      .replace(
        /\b(h|H)old (?:<kbd>)?E(?:<\/kbd>)?, (?:<kbd>)?Space(?:<\/kbd>)? or the mouse/g,
        (m, H) => `${H}old <b>Reel</b>`,
      )
      .replace(/\b(h|H)old (?:<kbd>)?(E|Space)(?:<\/kbd>)?(?![A-Za-z])/g, (m, H) => `${H}old <b>Use</b>`)
      .replace(/\((C|M)\)/g, (m, k) => `(${key(k)})`)
      // a bare key in a list of keys: only the buttons a touch screen has (Use, Phone, Bag, Car, ×, hotbar);
      // a menu key (J, M, C, N, H) only when it's written as "press J" or "(M)", above
      .replace(/<kbd>([^<]+)<\/kbd>/g, (m, k) => (/^[jcmnh]$/i.test(k) ? m : key(k) || m))
  );
}
const PANEL_ACTS = ['journal', 'backpack', 'wardrobe', 'map'];

function act(a, arg) {
  if ($('title').style.display !== 'none') return;
  if (CS) {
    if (a === 'back') csEnd();
    else if (a === 'use') csNext();
    return;
  }
  if (TB) {
    // full-screen casino table: back works like Esc there
    if (a === 'back') tblKey({ key: 'Escape', preventDefault() {}, stopImmediatePropagation() {} });
    return;
  }
  if (phoneOn && !lockModal && (a === 'phone' || a === 'back')) return closeModal();
  if (modalOpen) {
    if (!lockModal && (a === 'back' || (PANEL_ACTS.includes(a) && panelOpen))) closeModal();
    return;
  }
  if (fishing) {
    if (a === 'use') fishPress();
    if (a === 'back') endFishing('You reel in.');
    return;
  }
  switch (a) {
    case 'use':
      return interact();
    case 'slot':
      S.hot = arg;
      return;
    case 'slotStep':
      S.hot = (S.hot + (arg > 0 ? 1 : 11)) % 12;
      return;
    case 'hud':
      UI.all = !UI.all;
      if (!UI.all) UI.help = false;
      uiSave();
      toast(UI.all ? 'HUD hidden. Press H to bring it back.' : 'HUD shown.');
      return;
    case 'journal':
      return journal('story');
    case 'map':
      return worldMap();
    case 'wardrobe':
      return wardrobe();
    case 'phone':
      return phoneMenu();
    case 'drive':
      return toggleDrive();
    case 'music':
      auInit();
      AU.set.music = !AU.set.music;
      auSave();
      auVol();
      toast(AU.set.music ? 'Music on.' : 'Music off. Press N to turn it back on.');
      return;
    case 'backpack':
      return invMenu();
    case 'back':
      return pauseMenu();
  }
}

// Movement as a vector: keyboard gives -1, 0 or 1 per axis; a touch stick
// gives anything in between.
function moveInput() {
  const x = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + PAD.x,
    y = (keys.s || keys.arrowdown ? 1 : 0) - (keys.w || keys.arrowup ? 1 : 0) + PAD.y;
  return { x: Math.max(-1, Math.min(1, x)), y: Math.max(-1, Math.min(1, y)) };
}
const runInput = () => !!(keys.shift || PAD.run);
const holdInput = () => !!(keys.e || keys[' '] || mouseDown || PAD.hold);
function padClear() {
  PAD.x = PAD.y = 0;
  PAD.run = PAD.hold = false;
}
