'use strict';
// ---------- STATE ----------
let S = null;
const emptyInv = (n) => Array.from({ length: n }, () => null);
function newState() {
  const inv = emptyInv(36);
  inv[0] = { id: 'can', n: 1 };
  inv[1] = { id: 'seed_kush', n: 2 };
  return {
    v: SAVE_V,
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
      // the last tenant's plant, ready to pick, in a cracked third pot (js/story/opening.js)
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
    roomPaid: 0, // the day your first week at the motel runs through: no Monday rent until after it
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
      feast: 0,
      sent: 0,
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
    // rewards were merged into one list (migrateRewards in js/money/hooks.js); 1 = this save is converted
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
    // showing you the ropes (js/story/lessons.js): which lessons have been given, and today's errand
    learn: { seen: {}, done: false, go: null, goDay: 0, day: 0, n: 0, f: -1, dog: false },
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
    today: { wagered: 0, cageDirty: 0, theo: 0 },
    // the cage's play-before-cash-out rule: need = wager asked for the dirty chips bought since the last
    // cash-out, owe = what is still to wager. Kept over night, so chips held overnight still owe their play.
    wash: { need: 0, owe: 0 },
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
    dlog: null, // the day's log for payday (dayLogStart starts a new one at bedtime)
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
    heatFloor: null, // { min, until }: see heatFloor() in js/street/court.js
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
function fromSave(saved) {
  const s = newState();
  migrate(saved); // fixes to the raw save (js/state/migrate.js)
  mergeDefaults(s, saved);
  migrateLoaded(s, saved); // fixes that need the defaults filled in
  return s;
}
// Saves go to Firestore when Cloud is on (see the CLOUD SAVES script above), else to localStorage.
const CLOUD = !!(window.Cloud && Cloud.enabled);
let cloudSave = null; // the last save text read from or written to the cloud
let cloudOk = null; // the save text the cloud last confirmed it stored (see save())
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
    // Nothing has changed since the cloud confirmed this exact save (two saves in a row from a menu, say):
    // don't send it again.
    if (t === cloudOk && t === cloudSave) return Promise.resolve(true);
    cloudSave = t;
    return Cloud.save(t, S.day).then((ok) => {
      if (ok === true && cloudSave === t) cloudOk = t;
      return ok;
    });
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
// The story position is also written as the current step's id, so the save survives steps being added
// or moved (see storyFind in js/data/game-data.js); a finished story has no current step and no id.
function stateText() {
  const c = STORY[S.story.ch],
    step = c && c.steps[S.story.st];
  return JSON.stringify(step ? { ...S, story: { ...S.story, id: step.id } } : S);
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
