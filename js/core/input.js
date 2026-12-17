'use strict';
// ---------- INPUT ----------
const keys = {};
let mouseDown = false;
addEventListener('keydown', (e) => {
  if ($('title').style.display !== 'none') return;
  const k = e.key.toLowerCase();
  if (CS) {
    if (k === 'escape') csEnd();
    else if ([' ', 'enter', 'e'].includes(k)) csNext();
    e.preventDefault();
    return;
  }
  if (phoneOn && !lockModal && (k === 'p' || k === 'escape')) {
    closeModal();
    e.preventDefault();
    return;
  }
  if (modalOpen) {
    if (lockModal) {
      if (/^[1-9]$/.test(k)) {
        const b = document.querySelectorAll('#foot button')[+k - 1];
        if (b && !b.disabled) b.click();
      }
      return;
    }
    if (k === 'escape' || ((k === 'j' || k === 'i' || k === 'tab' || k === 'c' || k === 'm') && panelOpen)) {
      closeModal();
      e.preventDefault();
    } else if (/^[1-9]$/.test(k)) {
      const b = document.querySelectorAll('#foot button')[+k - 1];
      if (b && !b.disabled) b.click();
    }
    return;
  }
  if (e.repeat && (k === 'e' || k === ' ')) return;
  keys[k] = true;
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].includes(k)) e.preventDefault();
  if (fishing) {
    if (k === 'e' || k === ' ') fishPress();
    if (k === 'escape') endFishing('You reel in.');
    return;
  }
  const ki = KB.indexOf(e.key);
  if (ki >= 0) {
    S.hot = ki;
    return;
  }
  if (k === 'e' || k === ' ') interact();
  if (k === 'h') {
    UI.all = !UI.all;
    if (!UI.all) UI.help = false;
    uiSave();
    toast(UI.all ? 'HUD hidden. Press H to bring it back.' : 'HUD shown.');
  }
  if (k === 'j') journal('story');
  if (k === 'm') worldMap();
  if (k === 'c') wardrobe();
  if (k === 'p') phoneMenu();
  if (k === 'v') toggleDrive();
  if (k === 'n') {
    auInit();
    AU.set.music = !AU.set.music;
    auSave();
    auVol();
    toast(AU.set.music ? 'Music on.' : 'Music off. Press N to turn it back on.');
  }
  if (k === 'i' || k === 'tab') invMenu();
  if (k === 'escape') pauseMenu();
});
addEventListener('keyup', (e) => {
  keys[e.key.toLowerCase()] = false;
});
addEventListener('blur', () => {
  for (const k in keys) keys[k] = false;
  mouseDown = false;
});
cv.addEventListener('mousedown', (e) => {
  if (modalOpen || !running) return;
  mouseDown = true;
  if (fishing) fishPress();
  else interact();
});
addEventListener('mouseup', () => {
  mouseDown = false;
});
cv.addEventListener(
  'wheel',
  (e) => {
    if (modalOpen || !running) return;
    S.hot = (S.hot + (e.deltaY > 0 ? 1 : 11)) % 12;
    e.preventDefault();
  },
  { passive: false },
);
