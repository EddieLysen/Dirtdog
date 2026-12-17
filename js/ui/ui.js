'use strict';
// ---------- UI ----------
let modalOpen = false,
  panelOpen = false,
  lockModal = false;
function openModal(title, html, btns = [], acts = [], sc = null) {
  if (phoneOn) return phoneApp(title, html, btns, acts);
  sceneReset();
  $('modal').classList.remove('jr');
  const wasOpen = modalOpen;
  modalOpen = true;
  panelOpen = false;
  for (const k in keys) keys[k] = false;
  padClear();
  // A new menu starts at the top; a menu redrawing itself keeps its scroll
  if (!wasOpen || $('mt').textContent !== title) $('box').scrollTop = 0;
  $('mt').textContent = title;
  $('body').innerHTML = tw(html);
  const f = $('foot');
  f.innerHTML = '';
  btns.forEach((b, i) => {
    const el = document.createElement('button');
    el.textContent = (i < 9 && !TOUCH ? i + 1 + '. ' : '') + b.l;
    el.disabled = !!b.dis;
    if (b.on) el.className = 'on';
    el.onclick = () => {
      sfx('click');
      b.f();
    };
    f.appendChild(el);
  });
  $('body')
    .querySelectorAll('[data-a]')
    .forEach((el) => {
      el.onclick = () => acts[+el.dataset.a]();
    });
  $('modal').style.display = 'flex';
  if (sc) sceneDecorate(sc.style, sc.o);
}
function closeModal() {
  if (phoneOn) {
    phoneOn = false;
    $('phone').style.display = 'none';
  }
  stkView = false;
  lockModal = false;
  modalOpen = false;
  panelOpen = false;
  $('modal').style.display = 'none';
  $('modal').classList.remove('jr');
  sceneReset();
  hotSig = '';
}
const closeBtn = { l: 'Leave', f: closeModal };
// Menus and HUD: neon noir by default, the original parchment look as a setting.
const uiTheme = () => (AU.set.theme === 'parchment' ? 'parchment' : 'noir');
function applyTheme() {
  document.body.classList.toggle('noir', uiTheme() === 'noir');
}
// Every notification also goes into the phone's Alerts app (this session only, not saved).
// On a phone they are small, sit under the status strip, and at most 2 show at once;
// tap one to open it (a text opens its thread), swipe it sideways to dismiss it.
let NOTES = [],
  notesUnseen = 0; // pushed off the screen before it could be read
function noteBadge() {
  const b = $('tPhone');
  if (b) b.classList.toggle('dot', notesUnseen > 0 || (S && S.unread > 0));
}
function toast(msg, cls = '', from = '') {
  if (performance.now() < devQuietUntil) return;
  if (cls === 'lvl') sfx('level');
  else if (cls === 'good') sfx('coin');
  else if (cls === 'bad') sfx('bad');
  const box = $('toasts');
  const last = NOTES[0];
  if (last && last.msg === msg && S && last.day === S.day && Math.abs(S.min - last.t) < 30) last.n++;
  else {
    NOTES.unshift({ msg, cls, from, n: 1, day: S ? S.day : 1, t: S ? Math.floor(S.min) : 0 });
    if (NOTES.length > 40) NOTES.length = 40;
  }
  // the same message again: count it on one notification instead of stacking another
  let n = 1;
  for (const el of box.children)
    if (el.dataset.m === msg) {
      n = (+el.dataset.n || 1) + 1;
      el.remove();
    }
  const t = document.createElement('div');
  t.className = 'toast pnl ' + cls;
  t.dataset.m = msg;
  t.dataset.n = n;
  const ic = { bad: '!', good: '✓', lvl: '★' }[cls] || '•';
  t.innerHTML = `<span class="tic">${ic}</span><span></span>${n > 1 ? `<b class="tx">×${n}</b>` : ''}`;
  const safe = String(msg).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
  if (TOUCH && tw(safe) !== safe) t.children[1].innerHTML = tw(safe);
  else t.children[1].textContent = msg;
  if (PHONE) toastTouch(t, from);
  box.appendChild(t);
  const gone = () => {
    t.style.opacity = '0';
    t.style.transform = 'translateY(-6px)';
    setTimeout(() => t.remove(), 300);
  };
  setTimeout(gone, PHONE ? (cls === 'lvl' ? 4500 : 3000) : cls === 'lvl' ? 5200 : 3800);
  while (box.children.length > (PHONE ? 2 : 3)) {
    box.firstChild.remove();
    notesUnseen++;
  }
  noteBadge();
}
// Phone notifications: tap opens it, a sideways swipe dismisses it
function toastTouch(t, from) {
  let x0 = null,
    dx = 0;
  t.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    x0 = e.clientX;
    dx = 0;
    t.setPointerCapture(e.pointerId);
  });
  t.addEventListener('pointermove', (e) => {
    if (x0 === null) return;
    dx = e.clientX - x0;
    t.style.transition = 'none';
    t.style.transform = `translateX(${dx}px)`;
    t.style.opacity = String(Math.max(0.2, 1 - Math.abs(dx) / 160));
  });
  t.addEventListener('pointerup', () => {
    if (x0 === null) return;
    x0 = null;
    t.style.transition = '';
    if (Math.abs(dx) > 50) return t.remove();
    t.style.transform = '';
    t.style.opacity = '';
    if (Math.abs(dx) < 10) {
      t.remove();
      noteOpen(from);
    }
  });
  t.addEventListener('pointercancel', () => {
    x0 = null;
    t.style.transform = '';
    t.style.opacity = '';
  });
}
// Open what a notification is about: a text's thread, otherwise the Alerts app
function noteOpen(from) {
  if (typeof running !== 'undefined' && !running) return;
  if (CS || TB || lockModal) return;
  if (!phoneOn) {
    closeModal();
    phoneMenu();
  }
  if (from && (S.texts || []).some((x) => x.from === from)) {
    S.unread = Math.max(0, (S.unread || 0) - 1); // that text is read now
    noteBadge();
    textThread(from);
  } else alertsApp();
}
function pay(n) {
  if (S.dirty >= n) {
    S.dirty -= n;
    return true;
  }
  if (S.dirty + S.clean >= n) {
    S.clean -= n - S.dirty;
    S.dirty = 0;
    return true;
  }
  return false;
}
const bar = (v, c) => `<div class="bar"><i style="width:${clamp(v, 0, 100)}%;background:${c}"></i></div>`;
let hudSig = {};
function setHTML(id, h) {
  if (hudSig[id] !== h) {
    hudSig[id] = h;
    $(id).innerHTML = tw(h);
  }
}
const UI = (() => {
  if (CLOUD) return {};
  try {
    return JSON.parse(localStorage.getItem('g2g_ui')) || {};
  } catch (e) {
    return {};
  }
})(); // cloud settings arrive after sign-in
function uiSave() {
  if (CLOUD) return Cloud.saveUI({ ...UI });
  try {
    localStorage.setItem('g2g_ui', JSON.stringify(UI));
  } catch (e) {}
}
function uiApply() {
  const all = !!UI.all;
  const show = (id, v) => {
    const el = $(id);
    const d = v ? '' : 'none';
    if (el.style.display !== d) el.style.display = d;
  };
  show('hud', !all && !UI.hud);
  show('quests', !all && !UI.q);
  show('clock', !all);
  show('help', !all && !UI.help);
  show('hudTog', !all);
  show('qTog', !all);
  const ht = $('hudTog'),
    qt = $('qTog');
  ht.classList.toggle('min', !!UI.hud);
  qt.classList.toggle('min', !!UI.q);
  const hTxt = UI.hud
    ? `▸ <b style="color:var(--red)">${fmt(S.dirty)}</b> · <b style="color:var(--green)">${fmt(S.clean)}</b> · Heat ${Math.round(S.heat)}`
    : '–';
  if (ht.dataset.t !== hTxt) {
    ht.dataset.t = hTxt;
    ht.innerHTML = hTxt;
  }
  const qTxt = UI.q ? 'Goals ◂' : '–';
  if (qt.dataset.t !== qTxt) {
    qt.dataset.t = qTxt;
    qt.innerHTML = qTxt;
  }
}
function drawHUD() {
  uiApply();
  tutTick();
  setHTML(
    'hud',
    `
  <div class="row"><span class="lbl">Dirty</span><span class="money" style="color:var(--red)">${fmt(S.dirty)}</span></div>
  <div class="row"><span class="lbl">Clean</span><span class="money" style="color:var(--green)">${fmt(S.clean)}</span></div>
  ${S.chips ? `<div class="row"><span class="lbl">Chips</span><span class="money" style="color:var(--amber)">${fmt(S.chips)}</span></div>` : ''}
  <div class="lbl" style="margin-top:8px">Energy</div>${bar(Math.round(S.energy), 'linear-gradient(#9ae86a,#4fa832)')}
  <div class="lbl">Heat${S.heatFloor && S.day <= S.heatFloor.until ? ' <span style="color:var(--red)">· wanted</span>' : ''}${starsHtml()}</div>${bar(Math.round(S.heat), S.heat > 60 ? 'linear-gradient(#ff7a5a,#d0301e)' : S.heat > 30 ? 'linear-gradient(#ffb05a,#e0702a)' : 'linear-gradient(#ffe08a,#e0b040)')}
  <div class="sk">${Object.keys(SKILLS)
    .map(
      (k) =>
        `<div><b>${lvl(k)}</b><span>${{ grow: 'Grow', hustle: 'Hustle', player: 'Player', fish: 'Fish', thief: 'Thief', chem: 'Chem' }[k]}</span></div>`,
    )
    .join('')}</div>
  <div class="row" style="margin-top:8px"><span class="lbl">Completion</span><span style="font-weight:900;font-size:15px;color:var(--wood2)">${completion().toFixed(1)}%</span></div>${bar(completion(), 'linear-gradient(90deg,#e8a040,#ff6fd8,#5ac8d8)')}`,
  );
  setHTML(
    'clock',
    `<div class="lbl">${seasonName()} ${seasonDay()} · Day ${S.day}${S.unread ? ` · <span style="color:var(--cyan)">✉${S.unread}</span>` : ''}</div><div class="big">${clockStr()}</div><div style="color:var(--pink);font-weight:700">${RANKS[rankIdx()][1]}${S.cred ? ` <span style="color:var(--cyan)">· ${S.cred} Cred</span>` : ''}</div><div class="k" style="font-weight:600">${S.scene === 'town' ? curDist().name : INTERIORS[S.scene].name}${S.rain && darkness() > 0.2 ? ' · rain' : ''}</div>`,
  );
  const m = curStep(),
    ch = STORY[S.story.ch];
  const row = (tag, col, title, desc) =>
    `<div class="q"><div class="lbl" style="color:${col}">${tag}</div><div style="font-weight:700">${title}</div>${desc ? `<div class="qd">${desc}</div>` : ''}</div>`;
  let q = m
    ? row(`Chapter ${S.story.ch + 1} · ${ch.t}`, 'var(--amber)', m.t, m.d)
    : row('Story', 'var(--amber)', 'Story complete', 'The city is yours. Keep stacking.');
  const sq = typeof sideCurrent === 'function' ? sideCurrent() : null;
  if (sq) q += row(`Side · ${sq.q.t}`, 'var(--cyan)', sq.s.t, sq.s.d);
  if (flAway())
    q += row(
      'Family',
      '#c03a3a',
      "At her mom's",
      `Jenn and Nathan are back Day ${S.fl.away}. Stay out of trouble.`,
    );
  if (RUN)
    q =
      row(
        RUN.kind === 'heist'
          ? `Heist · room ${RUN.sec + 1} of ${RUN.nSec}`
          : `Smuggler run · section ${RUN.sec + 1} of ${RUN.nSec}`,
        '#ff4fae',
        RUN.kind === 'heist'
          ? `Alarm ${Math.floor(RUN.alarm)}% · take ${fmt(RUN.take)}`
          : `Carrying ${RUN.load} bags · pays ${fmt(runPay())}`,
        RUN.kind === 'heist'
          ? `Your cut so far: ${fmt(runCut())}. Walk back out the left side to leave with it.`
          : 'Head right. Stay out of the flashlights. Running is loud.',
      ) + q;
  {
    const pr = packRow();
    if (pr) q += row('Stash', '#4a8a3a', pr.t, pr.d);
  }
  {
    const sv = serviceRow();
    if (sv) q += row(sv.t, '#c03a3a', `${S.cserv.done}/${S.cserv.need} bags`, sv.d);
  }
  {
    const bs = bigScore();
    if (bs)
      q += row(
        `Today's big score${bs.streak > 1 ? ` · ${bs.streak} day streak` : ''}`,
        '#c8641e',
        bs.done ? 'Done! Crate earned.' : `${bs.label} (${Math.min(bs.prog, bs.target)}/${bs.target})`,
        bs.done
          ? 'Open it in Journal → Achievements.'
          : `Reward: ${bs.crate} crate. Streaks give better crates.`,
      );
  }
  {
    const fm = famMissionCur();
    if (fm) q += row('Family', '#2a8a7a', fm.def.t, fm.def.d);
    else if (famOut())
      q += row(
        'Family',
        '#2a8a7a',
        `Out with ${famWho()}`,
        "They head home at 9pm. No business while they're with you.",
      );
  }
  if (S.family.owed > 0)
    q += row(
      'Child support',
      'var(--red)',
      `${fmt(S.family.owed)} due Day ${S.family.due}`,
      'Pay Jess on Fifth Street or she calls the police.',
    );
  for (const a of S.active) {
    const [p, goal] = qProg(a);
    q += row(
      'Quest',
      'var(--wood)',
      `${a.title}${goal > 1 ? ` · ${Math.min(p, goal)}/${goal}` : ''}`,
      a.short,
    );
  }
  setHTML('quests', q);
}
// Saves, waits for the write (up to 4 s), then reloads to the title screen.
function saveAndQuit() {
  openModal('Saving…', '<p style="font-size:18px">Saving your game, then back to the title screen.</p>', []);
  lockModal = true;
  running = false;
  Promise.race([save(), new Promise((r) => setTimeout(r, 4000))]).then(() => location.reload());
}
// Same safeguard as the title screen's New game: confirm and back up the current run first.
function startOverMenu() {
  openModal(
    'Start over?',
    `<p style="font-size:18px">You're on Day ${S.day}. A new game replaces this one.</p><p class="k">Your current game is backed up first.</p>`,
    [
      {
        l: 'Start a new game',
        f: () => {
          closeModal();
          storeBackup(JSON.stringify(S));
          startNew();
        },
      },
      { l: 'Cancel', f: pauseMenu },
    ],
  );
}
function pauseMenu() {
  openModal('Paused', `<p>Day ${S.day}. Progress saves automatically every time you sleep.</p>`, [
    { l: 'Resume', f: closeModal },
    { l: 'Backpack', f: invMenu },
    { l: 'Wardrobe', f: wardrobe },
    { l: 'Mirror & names', f: () => creator(false) },
    { l: 'Sound', f: soundMenu },
    {
      l: quickFights() ? 'Fights: quick (dice)' : 'Fights: action',
      f: () => {
        AU.set.quickFight = !quickFights();
        auSave();
        toast(
          AU.set.quickFight
            ? 'Fights resolve instantly with the odds shown.'
            : 'Fights are real-time brawls.',
        );
        pauseMenu();
      },
    },
    {
      l: `Look: ${uiTheme() === 'noir' ? 'neon noir' : 'parchment'}`,
      f: () => {
        AU.set.theme = uiTheme() === 'noir' ? 'parchment' : 'noir';
        auSave();
        applyTheme();
        pauseMenu();
      },
    },
    {
      l: `Cutscenes: ${{ all: 'all', story: 'story only', off: 'off' }[csMode()]}`,
      f: () => {
        AU.set.cutscenes = { all: 'story', story: 'off', off: 'all' }[csMode()];
        auSave();
        toast(
          {
            all: 'Every cutscene plays once.',
            story: 'Only chapter scenes play. Rewatch any of them in the Memories app.',
            off: 'Cutscenes are off. Rewatch any of them in the Memories app.',
          }[csMode()],
        );
        pauseMenu();
      },
    },
    { l: 'Journal', f: () => journal('story') },
    { l: 'Map', f: () => worldMap() },
    { l: 'How to play', f: guideModal },
    { l: 'Patch notes', f: () => patchNotes(pauseMenu) },
    {
      l: 'Show all panels',
      f: () => {
        UI.all = false;
        UI.hud = false;
        UI.q = false;
        UI.help = false;
        UI.tut = false;
        uiSave();
        closeModal();
      },
    },
    {
      l: 'Restart tutorial',
      f: () => {
        closeModal();
        tutStart();
        tutSig = '';
      },
    },
    {
      l: 'Save now',
      f: () => {
        save();
        toast('Saved');
        closeModal();
      },
    },
    { l: 'Save and quit', f: saveAndQuit },
    { l: 'Start over', f: startOverMenu },
  ]);
}
