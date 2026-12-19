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
    potsOwned: 4,
    potsMax: 4,
    plants: {
      // the last tenant's plant, ready to pick, in a cracked third pot (js/systems/opening.js)
      alley: [
        null,
        null,
        // ...and a young one beside it that is ready on day 3 if you water it, so harvests are staggered
        { strain: 'kush', days: 1, w: false, f: false, left2: true },
        { strain: 'kush', days: 9, w: true, f: false, left: true },
        null,
        null,
        null,
        null,
      ],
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
    laundry: { dep: 0, up: 0 },
    room: false,
    unlockGlue: false,
    scene: 'town',
    story: { ch: 0, st: 0 },
    storyV: STORY_V,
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
    lab: false,
    wear: { top: 'top_red_hoodie', pants: 'pants_jeans', shoes: 'shoes_white', hat: null, acc: null },
    hood: true,
    hair: { style: 'short', color: '#3a2a22' },
    skin: '#e0a982',
    beard: null,
    names: { partner: 'Jenn', kid: 'Nathan' },
    looked: false,
    regs: {},
    fl: {
      warn: 0,
      warnDay: 0,
      knows: false,
      away: 0,
      left: 0,
      next: 3,
      pend: null,
      seen: {},
      flags: {},
      lies: 0,
      conf: 0,
      nightsOut: 0,
      busted: false,
      last: null,
      found: false,
    },
    cserv: null,
    ach: {},
    cfound: {},
    crates: { common: 0, rare: 0, epic: 0, legendary: 0 },
    // rewards were merged into one list (migrateRewards in js/systems/hooks.js); 1 = this save is converted
    rwV: 1,
    celLog: [],
    pin: null,
    bulk: null,
    beats: {},
    prom: { cur: null, last: 0, mem: {} },
    biz: { wash: false, scanner: false, stall: false, stock: {}, fam: '', exp: null, expLast: 0 },
    off: { wires: [], cash: 0, clean: 0, sh: {}, basis: {}, held: {}, wk: -1, out: 0, intro: false },
    cst: { active: null, st: {} },
    bulkLast: 0,
    laborDay: 0,
    laborWk: { wk: 0, n: 0 },
    repCap: null,
    jobLog: [],
    popSeen: 0,
    // showing you the ropes (js/systems/lessons.js): which lessons have been given, and today's errand
    learn: { seen: {}, done: false, go: null, goDay: 0, day: 0, n: 0 },
    sex: 'm',
    mate: { sex: 'f', look: 0 },
    rest: null,
    runs: { smug: 0, heists: 0, best: 0, last: {} },
    drops: [],
    regText: {},
    karma: 0,
    ddl: { major: 50000, grand: 250000 }, // Dirt Dog Link progressives, at max-bet size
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
      return { s: o.s, p: o.p, open: o.p, hist: h.slice(0, -1).map(stkC) };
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
    recGrace: false, // an old save whose heat was under its record's floor on load; see heatFloor()
    courtDebt: 0,
    earnLog: [],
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
    hit: {},
    shares: {},
    basis: {},
    news: ['Markets open Monday 9:30.'],
    dev: null,
    // --- fields that used to be created on first use. `null` means "not yet" (or "not today"):
    // the code that owns each one fills it in. ---
    dlog: null, // the day's log for payday (hookTick starts a new one each morning)
    tut: null, // tutorial progress, once the tutorial is offered
    legacyLv: null, // skill levels an old save already had before level caps (see migrate())
    fishRec: {}, // heaviest catch per fish
    fspots: null, // today's fishing spots
    fmkt: null, // today's fish market
    cpots: [], // crab pots in the water
    baitSel: 'bait',
    frenzy: null, // feeding frenzy { d, until }
    pit: { rank: 0, day: 0, n: 0 },
    tav: null, // today's tavern visit
    tavE: null, // today's tavern event
    tav2: { dep: 0 }, // cash in the tavern's register
    lb: {}, // arcade leaderboards
    tickets: 0,
    jp: 25000, // Tidewater slots jackpot
    paws: null, // today's pet events
    petWalk: null, // today's pet walk
    pp: null, // today's catch-of-the-day fish at Sterling's
    wary: null, // marks who are wary of you today
    taskforce: 0, // the last day of a police task force
    warrant: 0, // the day a warrant runs out
    probation: 0, // the day probation ends
    heatFloor: null, // { min, until }: see heatFloor() in js/life/court.js
    labTier: 0,
    mktEvents: [],
    _dist: null, // the district last announced on screen, so loading a save doesn't announce it again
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
const NEVER_NULL =
  'cs prom biz regs demand ach cfound crates beats cst decor orders bank garage texts crew pets buffs regText drops fishRec cpots pit tav2 lb jp tickets record mktEvents'.split(
    ' ',
  );
function fromSave(saved) {
  const s = newState();
  // players who already sat down to the first dinner get Nathan's drawing as well
  if (saved && saved.flags && saved.flags.opDinner && !saved.flags.drawing) saved.flags.drawing = 'owed';
  // For a day on staging Nathan's drawing was handed out under another item's id (`drawing`, since removed;
  // migrateHome() takes that item away). Give Nathan's back under its own id.
  if (saved && saved.flags && saved.flags.drawing === 'kept') {
    const all = (saved.inv || []).concat(...Object.values(saved.chests || {}).map((c) => c || []));
    if (!all.some((x) => x && x.id === 'nathan_drawing')) saved.flags.drawing = 'owed';
  }
  // someone already playing does not get the beginner pacing for alerts
  if (saved && saved.popSeen === undefined && (saved.day || 1) > 2) saved.popSeen = 99;
  // a save from before the lessons that is already past the opening does not get them
  if (saved && saved.learn === undefined && (saved.day || 1) > 3) saved.learn = { seen: {}, done: true };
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
  // values old builds wrote into the save that are not state: the removed stash-packing game, and
  // per-frame movement values that now live in MV (js/core/time.js)
  if (saved) for (const k of ['pack', '_passed', 'moving', 'wd']) delete saved[k];
  migrateLawMoney(saved);
  migrateRewards(saved);
  // one bond meter, one family, one rested state (js/systems/family-life.js)
  migrateHome(saved);
  mergeDefaults(s, saved);
  // these used to be created on first use, so an old save may hold null or nothing: give it the default
  {
    const d = newState();
    for (const k of NEVER_NULL) if (s[k] == null || Array.isArray(s[k]) !== Array.isArray(d[k])) s[k] = d[k];
  }
  // only brand-new games get the leftover plant and its cracked third pot
  if (saved && saved.potsOwned == null) s.potsOwned = 2;
  // the tutorial was rebuilt: anyone part-way through the old one is past the basics
  if (s.tut && s.tut.on && s.tut.v !== 2) s.tut.on = false;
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
      if (stp.rw && stp.t === 'Sell 3 bags') s.unlockGlue = true;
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
  // story steps added since storyV 2: [storyV that added it, chapter, title]. A save from before keeps its
  // place: if it was at or past the new step's spot in that chapter, move it up one.
  for (const [v, ch, t] of STEP_ADDS)
    if (saved.storyV && saved.storyV < v && s.story.ch === ch) {
      const i = STORY[ch].steps.findIndex((x) => x.t === t);
      if (i >= 0 && s.story.st >= i) s.story.st++;
    }
  s.storyV = STORY_V;
  if (s.scene === 'run' || (s.scene !== 'town' && !INTERIORS[s.scene])) {
    if (s.scene === 'run') {
      s.px = 178 * T + 8;
      s.py = 18 * T + 8;
    }
    s.scene = 'town';
  }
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
// True while someone plays on the hosted game without signing in: nothing is written anywhere (js/ui/guest.js).
let GUEST = false;
function save() {
  if (GUEST) {
    guestNag();
    return Promise.resolve(false);
  }
  const t = stateText();
  lastSaved = t;
  if (CLOUD) {
    cloudSave = t;
    return Cloud.save(t, S.day);
  }
  try {
    localStorage.setItem('g2g_save', t);
  } catch (e) {}
  return Promise.resolve(true);
}
function storeBackup(t) {
  if (!t || GUEST) return Promise.resolve();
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
// The game being played right now as save text. Everything that writes a save, a backup or the
// guest's game goes through here, so there is one place that decides what a save holds.
function stateText() {
  return JSON.stringify(S);
}
// The stored save (what Load would open), or the game in play if nothing is stored yet.
function saveText() {
  return (CLOUD ? cloudSave : localStorage.getItem('g2g_save')) || (S ? stateText() : null);
}
function load() {
  try {
    const t = CLOUD ? cloudSave : localStorage.getItem('g2g_save');
    return t ? JSON.parse(t) : null;
  } catch (e) {
    return null;
  }
}
