'use strict';
// ---------- GUEST PLAY ----------
// On the hosted game, saves live in the player's Google account. A guest can start playing right
// away without signing in; nothing is saved until they do. Signing in mid-game keeps the game
// they are playing. This file only talks to window.Cloud through the same calls the title uses.
// GUEST itself is declared in js/state/state.js so save() can check it.
const GUEST_KEY = 'g2g_guest';
function guestStart() {
  GUEST = true;
  startNew();
}
function guestChip() {
  let el = $('guestChip');
  if (!GUEST) {
    if (el) el.remove();
    return;
  }
  if (!el) {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<button id="guestChip" type="button"><b>Guest</b><span> · not saved</span> <u>Sign in to save</u></button>',
    );
    el = $('guestChip');
    el.onclick = guestMenu;
  }
}
// save() calls this instead of writing anything.
let guestNagDay = 0;
function guestNag() {
  if (!S || guestNagDay === S.day) return;
  guestNagDay = S.day;
  toast("You're playing as a guest, so this isn't saved. Sign in to keep your game.", 'bad');
}
function guestMenu() {
  openModal(
    'Playing as a guest',
    `<p style="font-size:18px">Your game isn't being saved. Close the tab and it's gone.</p><p>Sign in with Google and this game, Day ${S.day}, is saved to your account from here on. You can pick it up on any device.</p>`,
    [
      { l: 'Sign in and save this game', f: () => guestSignIn() },
      { l: 'Keep playing unsaved', f: closeModal },
    ],
  );
}
// Phones that block popups sign in with a full-page redirect, which reloads the game.
// The guest game rides along in this tab's session storage so it can be picked back up.
function guestStash() {
  try {
    sessionStorage.setItem(GUEST_KEY, stateText());
  } catch (e) {}
}
function guestStashed() {
  try {
    const t = sessionStorage.getItem(GUEST_KEY);
    sessionStorage.removeItem(GUEST_KEY);
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}
async function guestSignIn() {
  closeModal();
  guestStash();
  let r;
  try {
    if (!(await Cloud.signIn())) return; // redirect in progress
    r = await Cloud.load();
  } catch (e) {
    guestStashed();
    if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
    console.error(e);
    return toast(
      "Couldn't sign in" + (e && e.code ? ' (' + e.code + ')' : '') + '. Your game is still running.',
      'bad',
    );
  }
  guestStashed();
  guestAdopt(r && r.save);
}
// Signed in with a guest game running. If the account already has a game, the player picks one.
function guestAdopt(existing) {
  const keep = () => {
    GUEST = false;
    guestChip();
    closeModal();
    save();
    toast('Saved to your Google account. From now on your game saves every time you sleep.', 'good');
  };
  let o = null;
  try {
    o = existing ? JSON.parse(existing) : null;
  } catch (e) {}
  if (!o) return keep();
  openModal(
    'You already have a saved game',
    `<p style="font-size:18px">This account has a game on <b>Day ${o.day}</b>. The game you're playing now is on <b>Day ${S.day}</b>.</p><p class="k">Whichever you don't pick is kept as your backup save.</p>`,
    [
      {
        l: `Keep playing this one (Day ${S.day})`,
        f: () => {
          lockModal = false;
          Cloud.backup(existing, o.day || 0);
          keep();
        },
      },
      {
        l: `Load my saved game (Day ${o.day})`,
        f: () => {
          lockModal = false;
          Cloud.backup(stateText(), S.day);
          location.reload();
        },
      },
    ],
  );
  lockModal = true;
}
// Title screen, after a redirect sign-in: offer the guest game that was in progress.
function guestResume() {
  const g = guestStashed();
  if (!g) return false;
  S = fromSave(g);
  begin();
  GUEST = true;
  guestAdopt(cloudSave);
  return true;
}
