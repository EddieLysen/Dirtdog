'use strict';
// ---------- OLD-SAVE FIXES ----------
// Every fix an old save needs on load lives here, in the order it runs. fromSave() (js/state/state.js)
// calls migrate(saved) on the raw save, merges it over newState(), then calls migrateLoaded(s, saved).
//
// Rules for a fix:
// - It checks its own condition (a missing field, an old marker) and does nothing to a save that is
//   already fine, so running it twice is harmless. There is no version ladder: never skip a fix because
//   of the save's `v`.
// - A system's own conversions go in one function in that system's file (migrateRewards in
//   js/money/hooks.js) and get one call below.
// - Old saves must keep loading: tests/test_save_old_build_loads.py and the test_save_* files check it.

// The save format number, for information only (support, the admin tools). Bump it when a fix is added.
// 3: everything before this file existed. 4: migrate(), story position saved by step id.
const SAVE_V = 4;

// Fields that used to be created on first use. An old save may hold null for one: it gets the default.
const NEVER_NULL =
  'cs prom biz regs demand ach cfound crates beats cst decor orders bank garage texts crew pets buffs regText drops fishRec cpots pit tav2 lb jp tickets record mktEvents'.split(
    ' ',
  );

// Fixes to the raw save, before the defaults are merged in.
function migrate(saved) {
  if (!saved) return;
  // players who already sat down to the first dinner get Nathan's drawing as well
  if (saved.flags && saved.flags.opDinner && !saved.flags.drawing) saved.flags.drawing = 'owed';
  // For a day on staging Nathan's drawing was handed out under another item's id (`drawing`, since removed;
  // migrateHome() takes that item away). Give Nathan's back under its own id.
  if (saved.flags && saved.flags.drawing === 'kept') {
    const all = (saved.inv || []).concat(...Object.values(saved.chests || {}).map((c) => c || []));
    if (!all.some((x) => x && x.id === 'nathan_drawing')) saved.flags.drawing = 'owed';
  }
  // someone already playing does not get the beginner pacing for alerts
  if (saved.popSeen === undefined && (saved.day || 1) > 2) saved.popSeen = 99;
  // a save from before the lessons that is already past the opening does not get them
  if (saved.learn === undefined && (saved.day || 1) > 3) saved.learn = { seen: {}, done: true };
  if (!saved.capsV && saved.xp) {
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
  for (const k of ['pack', '_passed', 'moving', 'wd']) delete saved[k];
  // --- one call per system, oldest first ---
  migrateLawMoney(saved); // js/money/stocks.js: shorts, removed tickers, the old case file
  migrateRewards(saved); // js/money/hooks.js: challenges, collections, keys and Scrap into achievements
  migrateHome(saved); // js/family/family-life.js: one bond meter, one family, one rested state
  migrateMenus(saved); // js/story/lessons.js: the tutorial became first-day lessons
  // --- add new migrateX(saved) calls here, at the end ---
}

// Fixes to the loaded state `s` (the save merged over newState()); `saved` is the raw save.
function migrateLoaded(s, saved) {
  // these used to be created on first use, so an old save may hold null or nothing: give it the default
  {
    const d = newState();
    for (const k of NEVER_NULL) if (s[k] == null || Array.isArray(s[k]) !== Array.isArray(d[k])) s[k] = d[k];
  }
  // only brand-new games get the leftover plant and its cracked third pot
  if (saved && saved.potsOwned == null) s.potsOwned = 2;
  if (!saved.inv) {
    // a very old save (format 2): seeds, bags and tools were counters, not backpack slots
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
  // A save that names its step (story.id, see stepSlug in js/data/game-data.js) loads at that step, wherever
  // the step is now. An id that no longer exists keeps the chapter and step numbers. The id is only in the
  // save text: in play the position is story.ch and story.st.
  if (s.story && s.story.id != null) {
    const at = storyFind(s.story.id);
    if (at) [s.story.ch, s.story.st] = at;
    delete s.story.id;
  }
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
  // a car bought before the garage existed is the garage's first car; a car that no longer exists is gone
  if (s.car && (!s.garage || !s.garage.length)) s.garage = [s.car.id];
  if (s.car && !carDef(s.car.id)) s.car = null;
  // a court case from before charges were itemised
  if (s.case && !s.case.parts) {
    s.case.raw = s.case.sev;
    s.case.sev = Math.min(7, s.case.sev);
    s.case.parts = [['Charges from your arrest', s.case.raw]];
  }
  // Ines's crate was trashed (Trash used to allow it): bring the pickup back so the story can go on
  if (crateLost(s)) s.flags.crate = false;
  // --- add new fixes to the loaded state here, at the end ---
  // the cage's play-before-cash-out rule moved from today's counters to S.wash (kept over night): a save
  // holding dirty chips bought today keeps what it still owes
  if (s.today && s.today.dirtyChips != null) {
    const need = Math.ceil(s.today.dirtyChips * 0.2);
    if (s.chips > 0 && need > s.today.wagered) s.wash = { need, owe: need - s.today.wagered };
    delete s.today.dirtyChips;
  }
  s.v = SAVE_V;
}
