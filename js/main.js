'use strict';
applyTheme();
// ---------- LOOP ----------
let running = false;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  frameDt = dt;
  if (running && !modalOpen && !touchBlocked() && !LSN) update(dt);
  if (running) csTick();
  if (running) {
    render();
    drawHUD();
    drawHotbar();
    const it = modalOpen || fishing ? null : getInteractable();
    const pr = $('prompt');
    if (fishing) {
      pr.style.display = 'block';
      pr.dataset.l = '';
      setText(
        pr,
        fishing.phase === 'wait'
          ? `Waiting for a bite... (${TOUCH ? 'Reel' : 'E'} to reel in)`
          : fishing.phase === 'bite'
            ? `! BITE! ${TOUCH ? 'Tap Reel' : 'Press E'} now!`
            : !TOUCH
              ? fishing.fish.diff >= 4
                ? 'Hold E, Space or the mouse to raise the bar · let go when the line turns red'
                : 'Hold E, Space or the mouse to keep the fish in the green bar!'
              : fishing.fish.diff >= 4
                ? 'Hold Reel to raise the bar · let go when the line turns red'
                : 'Hold Reel to keep the fish in the green bar!',
      );
    } else if (it) {
      pr.style.display = 'block';
      if (pr.dataset.l !== it.label) {
        pr.dataset.l = it.label;
        pr.innerHTML = '<kbd>E</kbd><span></span>';
        pr.lastChild.textContent = it.label;
      }
    } else {
      pr.style.display = 'none';
      pr.dataset.l = '';
    }
  }
  touchTick();
  navFrame();
  requestAnimationFrame(frame);
}
function begin() {
  $('title').style.display = 'none';
  guestChip();
  NOTES = []; // a new or loaded game starts with an empty Alerts list
  notesUnseen = 0;
  running = true;
  MV.passed = false;
  seedSeen();
  npcs = [];
  spawnContacts();
  // a brand-new game starts with a quiet block: patrols show up after your first sale
  if (!(S.day === 1 && stt('sold') < 1)) for (let i = 0; i < 3; i++) spawnCop();
  if (S.boardDay !== S.day) genBoard();
  hotSig = '';
  last = performance.now();
  lastSaved = CLOUD ? cloudSave : localStorage.getItem('g2g_save');
}
function startNew() {
  S = newState();
  S.flags.metFamily = true;
  if (!navigator.webdriver && !S.looked) {
    S.looked = true;
    return creator(true, () => {
      closeModal();
      startNew2();
    });
  }
  startNew2();
}
function startNew2() {
  begin();
  csPlay('intro', () => setTimeout(lessonOffer, 200));
  // with the first-day tips running, Jenn's text waits for the dinner step (lsnFirstTick)
  setTimeout(() => {
    if (!lsnFirstBefore(6)) dinnerText();
  }, 25000);
}
buildWorld();
buildExpansion();
for (const k in INTERIORS) buildInterior(k);
$('hudTog').onclick = () => {
  UI.hud = !UI.hud;
  uiSave();
};
$('qTog').onclick = () => {
  UI.q = !UI.q;
  uiSave();
};
$('helpX').onclick = () => {
  UI.help = true;
  uiSave();
  toast('Controls bar hidden. Pause menu (Esc) → Show all panels brings it back.');
};
{
  const c = $('tblc');
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return [((e.clientX - r.left) * TW) / r.width, ((e.clientY - r.top) * TH) / r.height];
  };
  c.addEventListener('mousemove', (e) => {
    // ignore the mouse event a phone fakes after a tap, or the bet label sticks
    if (TB && !(TB.touchT && performance.now() - TB.touchT < 800)) TB.mouse = pos(e);
  });
  c.addEventListener('mouseleave', () => {
    if (TB) TB.mouse = null;
  });
  c.addEventListener('click', (e) => {
    if (!TB) return;
    const [X, Y] = pos(e);
    if (TB.kind === 'bj') bjClick(X, Y);
    else if (TB.kind === 'cr') crBet(X, Y, false);
    else if (TB.kind === 'sl') slClick(X, Y);
    else if (TB.kind === 'dl') dlClick(X, Y);
    else rlPlace(X, Y, false);
  });
  c.addEventListener('contextmenu', (e) => {
    e.preventDefault();
    if (!TB) return;
    const [X, Y] = pos(e);
    if (TB.kind === 'rl') rlPlace(X, Y, true);
    else if (TB.kind === 'cr') crBet(X, Y, true);
    else if (BJS && BJS.phase === 'bet') {
      for (let i = 0; i < 3; i++)
        if (Math.hypot(X - SPOTX[i], (Y - 490) * 2) < 90) {
          BJS.bets[i] = Math.max(0, BJS.bets[i] - BJS.chip);
          tblBar();
        }
    }
  });
}
$('btnNew').onclick = () => {
  if (!saved) return startNew();
  openModal(
    'Start over?',
    `<p style="font-size:18px">You already have a game on Day ${saved.day}. A new game replaces it.</p><p class="k">Your current game is kept as your backup save.</p>`,
    [
      {
        l: 'Start a new game',
        f: () => {
          closeModal();
          storeBackup(JSON.stringify(saved));
          startNew();
        },
      },
      { l: 'Cancel', f: closeModal },
    ],
  );
};
$('btnHow').onclick = guideModal;
$('btnGuest').onclick = guestStart;
showVersion();
addEventListener('keydown', (e) => {
  if (!running && modalOpen && !lockModal && e.key === 'Escape') closeModal();
});
let saved = null;
function titleButtons() {
  const inn = !CLOUD || !!Cloud.user,
    show = (id, v) => {
      $(id).style.display = v ? '' : 'none';
    };
  show('btnSignIn', !inn);
  show('btnNew', inn);
  show('btnGuest', !inn);
  show('btnLoad', inn && saved);
  if (!(CLOUD && Cloud.user)) show('btnAdmin', false);
  // One button stands out: Continue when there is a game to continue, else the way to start one.
  const cta = !inn ? 'btnSignIn' : saved ? 'btnLoad' : 'btnNew';
  for (const id of ['btnSignIn', 'btnNew', 'btnLoad']) $(id).classList.toggle('cta', id === cta);
  const a = $('acct');
  a.style.display = CLOUD && Cloud.user ? '' : 'none';
  if (CLOUD && Cloud.user) {
    a.innerHTML = '';
    a.append(
      'Saving to your Google account' + (Cloud.user.email ? ' (' + Cloud.user.email + ')' : '') + '. ',
    );
    const l = (t, f) => {
      const b = document.createElement('a');
      b.href = '#';
      b.textContent = t;
      b.onclick = (e) => {
        e.preventDefault();
        f();
      };
      return b;
    };
    a.append(
      l('Sign out', async () => {
        await Cloud.signOut();
        cloudSave = null;
        saved = null;
        titleButtons();
      }),
      ' · ',
      l('Delete cloud save', deleteCloudModal),
    );
  }
}
function titleMsg(t) {
  const a = $('acct');
  a.style.display = t ? '' : 'none';
  a.textContent = t || '';
}
function deleteCloudModal() {
  openModal(
    'Delete cloud save?',
    `<p style="font-size:18px">This deletes your saved game and settings from your Google account on every device. It can't be undone.</p>`,
    [
      {
        l: 'Delete it',
        f: async () => {
          try {
            await Cloud.deleteAll();
          } catch (e) {
            return toast("Couldn't delete. Check your connection.", 'bad');
          }
          await Cloud.signOut();
          location.reload();
        },
      },
      { l: 'Cancel', f: closeModal },
    ],
  );
}
// A save left in this browser from before cloud saves moves into the Google account once.
function importLocal() {
  const old = localStorage.getItem('g2g_save'),
    oldUI = localStorage.getItem('g2g_ui'),
    oldBk = localStorage.getItem('g2g_save_backup');
  const clear = () => {
    for (const k of ['g2g_save', 'g2g_save_backup', 'g2g_ui']) localStorage.removeItem(k);
  };
  try {
    if (oldUI && !Object.keys(UI).length) {
      Object.assign(UI, JSON.parse(oldUI));
      uiSave();
    }
  } catch (e) {}
  let o = null;
  try {
    o = old && JSON.parse(old);
  } catch (e) {}
  if (!o) {
    clear();
    return Promise.resolve();
  }
  if (!cloudSave) {
    return Promise.all([oldBk ? storeBackup(oldBk) : null, ((cloudSave = old), Cloud.save(old, o.day))]).then(
      (ok) => {
        if (ok[1] !== false) {
          clear();
          toast(`Your Day ${o.day} game on this browser now saves to your Google account.`, 'good');
        }
      },
    );
  }
  let c = null;
  try {
    c = JSON.parse(cloudSave);
  } catch (e) {}
  if (cloudSave === old) {
    clear();
    return Promise.resolve();
  }
  return new Promise((res) => {
    openModal(
      'Which game do you want?',
      `<p style="font-size:18px">Your Google account has a Day ${c ? c.day : '?'} game. This browser also has a Day ${o.day} game from before cloud saves.</p><p class="k">The one you don't pick is kept as your backup save.</p>`,
      [
        {
          l: `Google account: Day ${c ? c.day : '?'}`,
          f: () => {
            closeModal();
            storeBackup(old);
            clear();
            res();
          },
        },
        {
          l: `This browser: Day ${o.day}`,
          f: () => {
            closeModal();
            storeBackup(cloudSave);
            cloudSave = old;
            Cloud.save(old, o.day).then((ok) => {
              if (ok !== false) clear();
            });
            res();
          },
        },
      ],
    );
    lockModal = true;
  });
}
async function afterSignIn() {
  titleMsg('Loading your game…');
  $('btnSignIn').style.display = 'none';
  let r;
  try {
    r = await Cloud.load();
  } catch (e) {
    console.error(e);
    // Without this the title screen would sit on "Loading your game…" forever.
    titleMsg(
      e && e.code === 'permission-denied'
        ? 'The save server refused to load your game (its rules may be out of date). Try again later.'
        : "Couldn't load your game" +
            (e && e.code ? ' (' + e.code + ')' : '') +
            '. Check your connection, then reload.',
    );
    return;
  }
  cloudSave = r.save;
  if (r.ui) Object.assign(UI, r.ui);
  await importLocal();
  saved = load();
  titleMsg('');
  titleButtons();
  GUEST = false;
  if (guestResume()) return;
  // Admins get the title screen's Admin button (balance settings) on every copy. On live they play like
  // everyone else, without the Dev panel, unless the address has ?dev=1 (devWanted, test-hook.js).
  if (Cloud.isAdmin)
    Cloud.isAdmin().then(
      (a) => {
        if (!a) return;
        $('btnAdmin').style.display = '';
        if (devWanted(Cloud.env)) devTools();
      },
      () => {},
    );
}
if (CLOUD) {
  Cloud.onStatus = (st) => {
    const el = $('cloudSt');
    el.textContent =
      {
        saved: 'Saved to cloud',
        saving: 'Saving…',
        offline: 'Offline: will sync when back online',
        paused: 'Saving paused',
      }[st] || '';
    el.className = st;
  };
  const takeover = (why) => {
    if (running) running = false;
    closeModal();
    openModal(
      'Game open somewhere else',
      `<p style="font-size:18px">${why}</p><p class="k">Saving is paused here so the two don't overwrite each other.</p>`,
      [{ l: 'Play here instead', f: () => location.reload() }],
    );
    lockModal = true;
  };
  Cloud.onTakeover = () => takeover('This game was just opened on another device or tab.');
  Cloud.onConflict = () =>
    takeover(
      'A newer save from another device reached the cloud first. Your progress here was kept as your backup save.',
    );
  Cloud.onError = () => toast("The cloud didn't accept that save. Export your save to keep a copy.", 'bad');
  $('btnSignIn').onclick = async () => {
    try {
      if (await Cloud.signIn()) await afterSignIn();
    } catch (e) {
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      console.error(e);
      // Toasts sit behind the title screen, so show the reason on it.
      titleMsg(
        e && e.code === 'auth/unauthorized-domain'
          ? "Sign-in isn't allowed on this site yet (add it to Firebase's authorized domains)."
          : "Couldn't sign in" + (e && e.code ? ' (' + e.code + ')' : '') + '. Try again.',
      );
    }
  };
  titleButtons();
  $('btnSignIn').style.display = 'none';
  titleMsg('Connecting…');
  Cloud.init().then(
    (u) => {
      // Balance overrides from Firestore, once, before any game starts (js/data/tuning.js).
      if (Cloud.config) applyTuning(Cloud.config.overrides, Cloud.config.rev);
      return u ? afterSignIn() : (titleMsg(''), titleButtons());
    },
    () => titleMsg("Couldn't reach the save server. Check your connection, then reload."),
  );
} else {
  saved = load();
  titleButtons();
}
$('btnAdmin').onclick = () => adminOpen();
$('btnLoad').onclick = () => {
  storeBackup(saveText());
  S = fromSave(saved);
  begin();
  toast('Welcome back. Day ' + S.day + '.');
  if (!S.flags.metFamily) {
    S.flags.metFamily = true;
    setTimeout(
      () =>
        toast(
          'Jenn texts: "Dinner is at 6. Anytime before 9 is fine. Nathan wants to show you something." Home is at the south end of Fifth Street (press M).',
          'lvl',
        ),
      1800,
    );
  }
};
// Save when the player switches away or closes the tab, so progress since the last sleep or
// cutscene isn't lost (phones often kill a backgrounded tab). Skipped when nothing changed.
// If the stored save changed since this page last saved (an import, another tab), it's left alone.
function saveOnLeave() {
  if (!running || !S || GUEST) return;
  const stored = CLOUD ? cloudSave : localStorage.getItem('g2g_save');
  if (stored === lastSaved && stateText() !== stored) save();
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') saveOnLeave();
});
addEventListener('pagehide', saveOnLeave);
requestAnimationFrame(frame);
titleScene();
