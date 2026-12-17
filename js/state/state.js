'use strict';
// ---------- STATE ----------
let S = null;
const emptyInv = (n) => Array.from({ length: n }, () => null);
function newState() {
  const inv = emptyInv(36);
  inv[0] = { id: 'can', n: 1 };
  inv[1] = { id: 'seed_kush', n: 2 };
  return {
    v: 3,
    day: 1,
    min: 7 * 60,
    dirty: 40,
    clean: 0,
    chips: 0,
    energy: 100,
    heat: 0,
    rep: 0,
    inv,
    hot: 0,
    potsOwned: 2,
    potsMax: 4,
    plants: {
      alley: emptyInv(8),
      apt: emptyInv(8),
      wh: emptyInv(16),
      trap: emptyInv(6),
      cabin: emptyInv(4),
      mansion: emptyInv(10),
      lot: emptyInv(6),
      clear: emptyInv(8),
      farm: emptyInv(24),
    },
    chests: {
      alley: emptyInv(36),
      apt: emptyInv(36),
      motel: emptyInv(36),
      wh: emptyInv(36),
      trap: emptyInv(36),
      cabin: emptyInv(36),
      mansion: emptyInv(36),
    },
    stashCash: 0,
    props: { apt: false, laundry: false, wh: false, trap: false, cabin: false, mansion: false },
    laundry: { dep: 0 },
    room: false,
    unlockGlue: false,
    scene: 'town',
    story: { ch: 0, st: 0 },
    storyV: 2,
    capsV: 1,
    demand: {},
    unlock: { harbor: false, canyon: false, hill: false, rail: false, mesa: false, bay: false },
    flags: {},
    cred: 0,
    trink: [null, null, null],
    visited: { down: true },
    home: {
      love: 40,
      lastSeen: 1,
      dinner: 0,
      dinners: 0,
      hug: 0,
      play: 0,
      fish: 0,
      game: 0,
      beach: 0,
      got: {},
    },
    family: { rel: 50, owed: 0, due: 0, next: 3, strikes: 0, visitDay: 0, drawing: false, paid: 0 },
    lab: false,
    wear: { top: 'top_red_hoodie', pants: 'pants_jeans', shoes: 'shoes_white', hat: null, acc: null },
    hood: true,
    hair: { style: 'short', color: '#3a2a22' },
    skin: '#e0a982',
    beard: null,
    names: { partner: 'Jenn', kid: 'Nathan' },
    looked: false,
    karma: 0,
    pets: [],
    petOut: -1,
    xp: { grow: 0, hustle: 0, player: 0, fish: 0, thief: 0, chem: 0 },
    gear: { can: 0, pots: 0, lights: 0, bag: 0, shoes: 0, phone: 0, tent: 0, rod: 0 },
    stats: {
      planted: 0,
      harvested: 0,
      sold: 0,
      laundered: 0,
      quests: 0,
      chipsWon: 0,
      bjNet: 0,
      jackpots: 0,
      stockGain: 0,
      portPeak: 0,
      fished: 0,
      escapes: 0,
      species: {},
      plantedIn: {},
      soldIn: {},
      harvIn: {},
      fishIn: {},
      violetIn: {},
    },
    chal: {},
    board: [],
    boardDay: 0,
    active: [],
    today: { dirtyChips: 0, wagered: 0, cageDirty: 0 },
    dirtyChipsOut: 0,
    rain: false,
    px: 4 * T + 8,
    py: 9 * T + 8,
    face: 1,
    dir: 'down',
    stocks: STOCKS2.map((o) => {
      const h = [o.p];
      for (let i = 0; i < 39; i++) h.unshift(h[0] * Math.exp(-o.mu + o.vol * randn()));
      return { s: o.s, p: o.p, open: o.p, hist: h.slice(0, -1) };
    }),
    fam: { jenn: false, nathan: false, mission: null, done: 0 },
    decor: {},
    texts: [],
    unread: 0,
    garage: [],
    cs: {},
    bank: { bal: 0, earned: 0 },
    orders: [],
    crew: [],
    car: null,
    driving: false,
    case: null,
    record: 0,
    courtDebt: 0,
    buffs: {},
    side: {
      teal: { st: -1 },
      candy: { st: -1 },
      vipers: { st: -1, beat: [] },
      heist: { st: -1, k: 0 },
      pete: { st: -1 },
      rosa: { st: -1 },
      fair: { st: -1 },
      duke: { st: -1 },
    },
    seen: {},
    collect: {},
    hit: {},
    shares: {},
    basis: {},
    news: ['Markets open Monday 9:30.'],
    dev: null,
  };
}
// Copy a save over the defaults from newState(). Plain objects are merged at every depth, so a
// field added to newState() anywhere gets its default in older saves. Arrays and other values
// are taken from the save as they are.
const isPlainObj = (o) => !!o && typeof o === 'object' && !Array.isArray(o);
function mergeDefaults(d, v) {
  for (const k in v) {
    if (isPlainObj(d[k]) && isPlainObj(v[k])) mergeDefaults(d[k], v[k]);
    else d[k] = v[k];
  }
  return d;
}
function fromSave(saved) {
  const s = newState();
  if (saved && !saved.capsV && saved.xp) {
    const L = {};
    for (const k in saved.xp) {
      const x = saved.xp[k] || 0;
      let l = 0;
      while (l < 10 && x >= XPL[l + 1]) l++;
      L[k] = l;
    }
    saved.legacyLv = L;
    saved.capsV = 1;
  }
  mergeDefaults(s, saved);
  if (!saved.inv) {
    // migrate v2 save
    s.inv = emptyInv(36);
    S = s;
    addItem('can', 1);
    for (const k of SKEYS) {
      if (saved.seeds && saved.seeds[k]) addItem('seed_' + k, saved.seeds[k]);
      if (saved.bags && saved.bags[k]) addItem('bag_' + k, saved.bags[k]);
    }
    if (saved.fert) addItem('fert', saved.fert);
    s.plants = {
      alley: (saved.pots || []).concat(emptyInv(8)).slice(0, 8),
      apt: emptyInv(8),
      wh: emptyInv(16),
    };
    s.chests = { alley: emptyInv(36), apt: emptyInv(36), motel: emptyInv(36), wh: emptyInv(36) };
    if (saved.stash) {
      let i = 0;
      for (const k of SKEYS) if (saved.stash[k]) s.chests.alley[i++] = { id: 'bag_' + k, n: saved.stash[k] };
      s.stashCash = saved.stash.cash || 0;
    }
    s.scene = 'town';
  }
  for (const o of s.stocks) {
    const sh = s.shares[o.s] || 0;
    if (sh && !s.basis[o.s]) s.basis[o.s] = sh * o.p;
  }
  const d0 = newState();
  for (const k of ['plants', 'chests']) s[k] = { ...d0[k], ...s[k] };
  if (!saved.story) {
    S = s;
    if (saved.gear && saved.gear.can === 2) s.gear.can = 3;
    let guard = 0;
    while (guard++ < 40) {
      const c = STORY[s.story.ch];
      if (!c) break;
      const stp = c.steps[s.story.st];
      if (stp.talk) {
        if (s.story.ch === 0 && (saved.mi || 0) >= 5) {
        } else break;
      } else if (!stp.chk()) break;
      if (stp.rw && stp.t === 'First hustle') s.unlockGlue = true;
      s.story.st++;
      if (s.story.st >= c.steps.length) {
        s.story.ch++;
        s.story.st = 0;
      }
    }
  }
  if (saved.story && !saved.storyV) {
    const o = OLD_STEPS[s.story.ch];
    if (o && o[s.story.st]) {
      const ni = STORY[s.story.ch].steps.findIndex((x) => x.t === o[s.story.st]);
      if (ni >= 0) s.story.st = ni;
    }
  }
  s.storyV = 2;
  if (s.scene !== 'town' && !INTERIORS[s.scene]) s.scene = 'town';
  s.fam = { ...newState().fam, ...(s.fam || {}), jenn: false, nathan: false };
  if (s.xp.thief == null) {
    const st = s.stats || {};
    s.xp.thief = (st.picks || 0) * 8 + (st.cars || 0) * 12 + (st.burgs || 0) * 30;
  }
  if (s.xp.chem == null) {
    const mb = (s.stats && s.stats.madeBy) || {};
    s.xp.chem = Object.values(mb).reduce((a, b) => a + b, 0) * 25;
  }
  const d1 = newState().side;
  for (const k in d1) s.side[k] = { ...d1[k], ...(s.side[k] || {}) };
  {
    const S0 = S;
    S = s;
    seedSeen();
    S = S0;
  }
  return s;
}
// Saves go to Firestore when Cloud is on (see the CLOUD SAVES script above), else to localStorage.
const CLOUD = !!(window.Cloud && Cloud.enabled);
let cloudSave = null; // the last save text read from or written to the cloud
let lastSaved = null; // the save text this page last loaded or wrote (see saveOnLeave in main.js)
function save() {
  const t = JSON.stringify(S);
  lastSaved = t;
  if (CLOUD) {
    cloudSave = t;
    Cloud.save(t, S.day);
    return;
  }
  try {
    localStorage.setItem('g2g_save', t);
  } catch (e) {}
}
function storeBackup(t) {
  if (!t) return Promise.resolve();
  if (CLOUD) {
    let d = 0;
    try {
      d = JSON.parse(t).day;
    } catch (e) {}
    return Cloud.backup(t, d);
  }
  try {
    localStorage.setItem('g2g_save_backup', t);
  } catch (e) {}
  return Promise.resolve();
}
let dlP = null;
function dlCap() {
  if (!dlP)
    dlP =
      window.claude && window.claude.use
        ? Promise.race([
            window.claude.use('downloads'),
            new Promise((r) => setTimeout(() => r(null), 4000)),
          ]).catch(() => null)
        : Promise.resolve(undefined);
  return dlP;
}
setTimeout(dlCap, 50);
function saveText() {
  return (CLOUD ? cloudSave : localStorage.getItem('g2g_save')) || (S ? JSON.stringify(S) : null);
}
async function exportSave() {
  const t = saveText();
  if (!t) return toast('No save yet.');
  let d = '';
  try {
    d = '-day' + JSON.parse(t).day;
  } catch (e) {}
  const fn = `dirtdogs-save${d}.json`;
  const dl = await dlCap();
  if (dl) {
    try {
      await dl.save({ filename: fn, data: t });
      toast('Save file downloaded. Keep it somewhere safe.', 'good');
      return;
    } catch (e) {
      return saveCodeModal(t, 'The download was cancelled or blocked.');
    }
  }
  if (dl === null) return saveCodeModal(t);
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' }));
    a.download = fn;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast('Save file downloaded. Keep it somewhere safe.', 'good');
  } catch (e) {
    saveCodeModal(t);
  }
}
function saveCodeModal(t, why) {
  const code = btoa(unescape(encodeURIComponent(t)));
  openModal(
    'Your save code',
    `${why ? `<p class="k">${why}</p>` : ''}<p>Copy this code and keep it somewhere safe (a note on your phone, a message to yourself). To restore, choose <b>Import save</b> on the title screen and paste it.</p><textarea id="saveCode" readonly style="width:100%;height:150px;font:12px monospace;border-radius:10px;padding:8px">${code}</textarea>`,
    [
      {
        l: 'Copy code',
        f: () => {
          const el = $('saveCode');
          el.select();
          let ok = false;
          try {
            ok = document.execCommand('copy');
          } catch (e) {}
          if (navigator.clipboard)
            navigator.clipboard.writeText(code).then(
              () => toast('Save code copied.', 'good'),
              () => {
                if (!ok) toast('Select the text and copy it by hand.', 'bad');
                else toast('Save code copied.', 'good');
              },
            );
          else toast(ok ? 'Save code copied.' : 'Select the text and copy it by hand.', ok ? 'good' : 'bad');
        },
      },
      closeBtn,
    ],
  );
}
function applySave(txt) {
  let o;
  try {
    o = JSON.parse(txt);
  } catch (e) {
    try {
      txt = decodeURIComponent(escape(atob(txt.trim())));
      o = JSON.parse(txt);
    } catch (e2) {
      o = null;
    }
  }
  if (!o || typeof o.day !== 'number' || !Array.isArray(o.inv)) {
    toast("That isn't a Dirtdogs save.", 'bad');
    return;
  }
  let done = Promise.resolve();
  if (CLOUD) {
    if (!Cloud.user) return toast('Sign in first.', 'bad');
    if (cloudSave) storeBackup(cloudSave);
    cloudSave = txt;
    done = Cloud.save(txt, o.day);
  } else {
    const cur = localStorage.getItem('g2g_save');
    if (cur) localStorage.setItem('g2g_save_backup', cur);
    localStorage.setItem('g2g_save', txt);
  }
  openModal(
    'Save loaded',
    `<p style="font-size:18px">Day ${o.day} save loaded. The game will restart to pick it up.</p>`,
    [
      {
        l: 'Restart now',
        f: () => Promise.race([done, new Promise((r) => setTimeout(r, 4000))]).then(() => location.reload()),
      },
    ],
  );
  lockModal = true;
}
function importSave(file) {
  const r = new FileReader();
  r.onload = () => applySave(r.result);
  r.readAsText(file);
}
function importMenu() {
  openModal(
    'Import save',
    `<p>Load a save file, or paste a save code.</p><textarea id="impCode" placeholder="Paste your save code here" style="width:100%;height:110px;font:12px monospace;border-radius:10px;padding:8px"></textarea><p class="k">Your current save is backed up first.</p>`,
    [
      {
        l: 'Load pasted code',
        f: () => {
          const v = $('impCode').value.trim();
          if (!v) return toast('Paste a code first.', 'bad');
          applySave(v);
        },
      },
      { l: 'Choose a file', f: () => $('impFile').click() },
      closeBtn,
    ],
  );
}
function load() {
  try {
    const t = CLOUD ? cloudSave : localStorage.getItem('g2g_save');
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}
