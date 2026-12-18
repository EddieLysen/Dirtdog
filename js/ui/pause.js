'use strict';
// ---------- PAUSE MENU (Esc) ----------
// A console-style menu: big words down the left, the chosen page on the right. Pages that are other screens
// (journal, map, backpack...) open them; Overview, Settings, Help and Save show here.
// The left list is the modal's own button row, restyled by #modal.pm (css/nav.css), so number keys work.
const PM_ITEMS = [
  ['Resume', () => closeModal()],
  ['Journal', () => journal('story')],
  ['Map', () => worldMap()],
  ['Backpack', () => invMenu()],
  ['Wardrobe', () => wardrobe()],
  ['Mirror & names', () => creator(false)],
  ['Settings', () => pauseMenu('settings')],
  ['Help', () => pauseMenu('help')],
  ['Save & quit', () => pauseMenu('save')],
];
function pmSeg(label, sub, opts, cur, set, acts) {
  return `<div class="pm-row"><div><b>${label}</b>${sub ? `<small>${sub}</small>` : ''}</div><div class="pm-seg">${opts
    .map(([v, t]) => {
      acts.push(() => {
        set(v);
        pauseMenu('settings');
      });
      return `<button class="mini ${v === cur ? 'on' : ''}" data-a="${acts.length - 1}">${t}</button>`;
    })
    .join('')}</div></div>`;
}
function pmPage(page, acts) {
  if (page === 'settings') {
    const A = AU.set;
    const vols = (k) =>
      `<input type="range" class="pm-vol" data-k="${k}" min="0" max="100" value="${Math.round(A[k] * 100)}">`;
    return `<h3>Settings</h3>
      <div class="pm-g">Gameplay</div>
      ${pmSeg(
        'Fights',
        'Boxing matches where you read and dodge, or quick dice with the odds shown',
        [
          [false, 'Action'],
          [true, 'Quick'],
        ],
        quickFights(),
        (v) => {
          AU.set.quickFight = v;
          auSave();
        },
        acts,
      )}
      ${pmSeg(
        'Cutscenes',
        'Rewatch any of them in the Memories app',
        [
          ['all', 'All'],
          ['story', 'Story'],
          ['off', 'Off'],
        ],
        csMode(),
        (v) => {
          AU.set.cutscenes = v;
          auSave();
        },
        acts,
      )}
      <div class="pm-g">Display</div>
      ${pmSeg(
        'Look',
        'Menus and HUD. The phone keeps its own look.',
        [
          ['noir', 'Neon noir'],
          ['parchment', 'Parchment'],
        ],
        uiTheme(),
        (v) => {
          AU.set.theme = v;
          auSave();
          applyTheme();
        },
        acts,
      )}
      ${pmSeg(
        'Where to go next',
        'The objective bar and arrow',
        [
          [true, 'On'],
          [false, 'Off'],
        ],
        !UI.nonav,
        (v) => {
          UI.nonav = !v;
          uiSave();
        },
        acts,
      )}
      ${pmSeg(
        'Controls bar',
        'The key hints along the bottom',
        [
          [true, 'On'],
          [false, 'Off'],
        ],
        !UI.help,
        (v) => {
          UI.help = !v;
          uiSave();
        },
        acts,
      )}
      ${(() => {
        acts.push(() => {
          UI.all = false;
          UI.hud = false;
          UI.q = false;
          UI.help = false;
          UI.tut = false;
          uiSave();
          toast('All panels are showing.');
          pauseMenu('settings');
        });
        return `<div class="pm-row"><div><b>Hidden panels</b><small>Bring back anything you collapsed</small></div><button class="mini" data-a="${acts.length - 1}">Show all panels</button></div>`;
      })()}
      <div class="pm-g">Sound</div>
      <div class="pm-row"><div><b>Volume</b></div>${volCtlHTML()}</div>
      ${pmSeg(
        'Music',
        AU.on && musicNowName() !== 'nothing'
          ? `Now playing: ${musicNowName()}`
          : 'Each district has its own mood',
        [
          [true, 'On'],
          [false, 'Off'],
        ],
        !!A.music,
        (v) => {
          A.music = v;
          auSave();
          auVol();
        },
        acts,
      )}
      <div class="pm-row"><div><b>Music volume</b></div>${vols('mvol')}</div>
      ${pmSeg(
        'Sound effects',
        '',
        [
          [true, 'On'],
          [false, 'Off'],
        ],
        !!A.sfx,
        (v) => {
          A.sfx = v;
          auSave();
          auVol();
        },
        acts,
      )}
      <div class="pm-row"><div><b>Effects volume</b></div>${vols('svol')}</div>
      <div class="pm-row"><div><b>Ambience volume</b><small>Wind, the city, wildlife, distant sounds</small></div>${vols('avol')}</div>
      <div class="pm-row"><div><b>Weather volume</b><small>Rain and thunder</small></div>${vols('wvol')}</div>`;
  }
  if (page === 'help') {
    const b = (t, d, f) => {
      acts.push(f);
      return `<div class="pm-row"><div><b>${t}</b><small>${d}</small></div><button class="mini" data-a="${acts.length - 1}">${t}</button></div>`;
    };
    return `<h3>Help</h3>${b('How to play', 'Controls, the first week, and how everything works', guideModal)}${b('Patch notes', "What's new in each version", () => patchNotes(pauseMenu))}${b(
      'Restart tutorial',
      'The first-day tips again, from the top',
      () => {
        closeModal();
        tutStart();
        tutSig = '';
      },
    )}`;
  }
  if (page === 'save') {
    const b = (t, d, f, cls = '') => {
      acts.push(f);
      return `<div class="pm-row"><div><b>${t}</b><small>${d}</small></div><button class="mini ${cls}" data-a="${acts.length - 1}">${t}</button></div>`;
    };
    return `<h3>Save</h3><p class="k">The game saves by itself every time you sleep.</p>${b(
      'Save now',
      'Save right here, right now',
      () => {
        save();
        toast('Saved');
        closeModal();
      },
    )}${b('Save and quit', 'Save and go back to the title screen', saveAndQuit)}${b('Start over', 'Erase this game and begin again (a backup is kept)', startOverMenu, 'pm-danger')}`;
  }
  // overview
  const t = typeof navTarget === 'function' ? navTarget() : null;
  const pct = completion().toFixed(1) + '%';
  return `<h3>Day ${S.day} · ${seasonName()} ${seasonDay()}</h3>
    <div class="pm-card"><div class="pm-por"></div><div>
      <b class="pm-big">${RANKS[rankIdx()][1]}</b>
      <div class="pm-st"><span>Dirty</span><b style="color:var(--dirty)">${fmt(S.dirty)}</b><span>Clean</span><b style="color:var(--green)">${fmt(S.clean)}</b><span>Completion</span><b>${pct}</b><span>Path</span><b>${karmaName()}</b></div>
    </div></div>
    ${t ? `<div class="pm-g">Up next</div><div class="pm-row"><div><b>${t.label}</b><small>${t.kind}${t.place ? ' · ' + t.place : ''}</small></div></div>` : ''}
    <p class="k" style="margin-top:14px">Progress saves every time you sleep. Esc closes this menu.</p>`;
}
function pauseMenu(page = 'home') {
  const acts = [];
  const body = pmPage(page, acts);
  openModal(
    'Paused',
    body,
    PM_ITEMS.map(([l, f]) => ({
      l,
      on:
        (page === 'settings' && l === 'Settings') ||
        (page === 'help' && l === 'Help') ||
        (page === 'save' && l === 'Save & quit'),
      f,
    })),
    acts,
  );
  const M = $('modal');
  M.classList.add('pm');
  document.body.classList.add('scn-on');
  $('foot')
    .querySelectorAll('button')
    .forEach((b) => (b.textContent = b.textContent.replace(/^\d\. /, '')));
  const por = M.querySelector('.pm-por');
  if (por) {
    const c = charSprite(playerLook(), 'down', 0),
      o = document.createElement('canvas');
    o.width = c.width;
    o.height = c.height;
    o.getContext('2d').drawImage(c, 0, 0);
    por.appendChild(o);
  }
  M.querySelectorAll('.pm-vol').forEach(
    (r) =>
      (r.oninput = () => {
        AU.set[r.dataset.k] = r.value / 100;
        auSave();
        auVol();
      }),
  );
  if (typeof volCtlSync === 'function') volCtlSync();
}
