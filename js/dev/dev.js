'use strict';
// Dirtdogs dev tools: jump into any game state without playing there.
//
// Loaded by js/test-hook.js for whitelisted admins after Google sign-in, or with ?dev=1 on a
// local copy (file://, localhost) for tests.
// Everything is on window.__dev; open the browser console and try:
//
//   __dev.scenarios()                 list the named scenarios
//   __dev.load('harbor')              start a fresh character at the Harbor chapter
//   __dev.load('busted',{seed:7})     same, with fixed randomness
//   __dev.story(4,2)                  walk the story forward to Chapter 5, step 3
//   __dev.skill('fish',7)             set a skill level
//   __dev.fillBag('hard')             fill the backpack with product to sell (weed, hard, all)
//   __dev.sleep(10)                   pass 10 real nights (rent, growth, court, texts)
//   __dev.check()                     list anything inconsistent in the save
//   __dev.event('copStop')            fire an event now (__dev.events() lists them)
//
// Every change goes through the game's own code where the game has it (story rewards,
// overnight ticks), so the result is a save a real player could have. Saves touched by
// these tools carry S.dev = {touched:true, ...} so they can be told apart later.
(() => {
  'use strict';
  const B = window.__devBridge;
  if (!B) return;
  const g = (name) => B(name); // read a game binding: g('S'), g('STORY')
  const setS = B('v=>{S=v}'); // replace the whole state
  const quiet = (ms) => B(`devQuietUntil=performance.now()+${ms | 0}`);
  const S = () => g('S');

  // ---------- helpers ----------
  function mark(what) {
    const s = S();
    if (!s) return;
    s.dev = s.dev || { touched: true, since: s.day, log: [] };
    s.dev.touched = true;
    s.dev.log.push(`d${s.day} ${what}`);
    if (s.dev.log.length > 40) s.dev.log.shift();
  }
  function seenCutscenes() {
    const s = S(),
      q = g('csQ');
    s.cs = s.cs || {};
    for (const id of q) s.cs[id] = true;
    q.length = 0;
  }
  function done(what, extra) {
    mark(what);
    seenCutscenes();
    quiet(3000);
    const r = check();
    return Object.assign({ ok: !r.length, did: what }, extra || {}, r.length ? { problems: r } : {});
  }
  function needS() {
    if (!S()) throw new Error('No game running. Call __dev.load("fresh") first.');
    sandbox();
  }
  // Signed-in admins: from the first change on, saves go to the sandbox slot, never the real save.
  const cloudOn = () => !!(window.Cloud && Cloud.enabled && Cloud.user);
  function sandbox() {
    if (cloudOn() && Cloud.slot !== 'sandbox' && Cloud.useSandbox())
      console.log(
        '%c[dev] Saving to your sandbox slot now. Reload the page to get back to your real save.',
        'color:#ffb347',
      );
  }

  // ---------- randomness ----------
  const realRandom = Math.random;
  let seedVal = null;
  function seed(n) {
    if (n == null) {
      Math.random = realRandom;
      seedVal = null;
      return 'Randomness is back to normal.';
    }
    let a = n >>> 0 || 1;
    seedVal = n;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    return `Seeded with ${n}.`;
  }

  // ---------- story ----------
  // Walks forward one step at a time through storyAdvance(), so every step's reward and
  // onStart runs (unlocks, flags, pots, trinkets) exactly as in play. Never goes backward.
  function story(ch, st = 0) {
    needS();
    const STORY = g('STORY'),
      s = S();
    ch = Math.max(0, Math.min(ch, STORY.length));
    st = ch >= STORY.length ? 0 : Math.max(0, Math.min(st, STORY[ch].steps.length - 1));
    if (s.story.ch > ch || (s.story.ch === ch && s.story.st > st))
      throw new Error(`Story is already past Chapter ${ch + 1} step ${st + 1}. Load a scenario to go back.`);
    quiet(3000);
    let n = 0;
    while (
      (s.story.ch < ch || (s.story.ch === ch && s.story.st < st)) &&
      s.story.ch < STORY.length &&
      n < 200
    ) {
      const need = PREREQ[STORY[s.story.ch].steps[s.story.st].t];
      if (need) need(s);
      g('storyAdvance')();
      n++;
    }
    if (typeof celClear === 'function') celClear();
    return done(`story ${ch},${st}`, { steps: n, at: where() });
  }
  // Steps whose check is about what you own or wear: forcing them sets that up too,
  // so later steps (moving day needs the mansion) stay consistent.
  const PREREQ = {
    'Off the street': (s) => {
      if (!s.room && !Object.values(s.props).some(Boolean)) s.room = true;
    },
    'Dress the part': (s) => {
      s.visited.hill = true;
      if (g('drip')() < 6) drip(6);
    },
    Kingpin: (s) => {
      s.props.mansion = true;
      const R = g('RANKS');
      s.rep = Math.max(s.rep, R[R.length - 1][0]);
    },
    'Be there': (s) => {
      s.home.love = Math.max(s.home.love, 80);
      s.home.lastSeen = s.day;
    },
    'The sit-down': (s) => {
      if (!s.flags.ending) s.flags.ending = 'kingpin';
    },
  };
  function where() {
    const s = S(),
      STORY = g('STORY'),
      c = STORY[s.story.ch];
    return c
      ? `Chapter ${s.story.ch + 1} "${c.t}", step ${s.story.st + 1} "${c.steps[s.story.st].t}"`
      : 'Story complete';
  }

  // ---------- skills ----------
  // skill('fish',7) sets XP to that level. Level caps need other skills and a chapter:
  // by default other skills are raised to what the cap needs; {ignoreCaps:true} skips caps
  // the same way an old save's legacy levels do.
  function skill(k, L, o = {}) {
    needS();
    const s = S(),
      SK = g('SKILLS'),
      XPL = g('XPL');
    const keys = k === 'all' ? Object.keys(SK) : [k];
    for (const key of keys) {
      if (!SK[key]) throw new Error(`No skill "${key}". Skills: ${Object.keys(SK).join(', ')}`);
      L = Math.max(0, Math.min(10, L | 0));
      s.xp[key] = XPL[L];
      if (o.ignoreCaps) {
        s.legacyLv = s.legacyLv || {};
        s.legacyLv[key] = L;
      }
    }
    const warn = [];
    if (!o.ignoreCaps) {
      for (const [at, others, ch] of g('CAPS')) {
        if (L < at) continue;
        for (const j of Object.keys(SK))
          if (!keys.includes(j) && g('rawLvl')(j) < others && !(j === 'chem' && !g('unl')('white')))
            s.xp[j] = XPL[others];
        if (s.story.ch < ch)
          warn.push(
            `Level ${at}+ needs Chapter ${ch + 1}; ${keys.join(', ')} stays capped until the story gets there (or use {ignoreCaps:true}).`,
          );
      }
    }
    const lv = {};
    for (const j of Object.keys(SK)) lv[j] = g('lvl')(j);
    return done(`skill ${k} ${L}`, { levels: lv, ...(warn.length ? { warn: [...new Set(warn)] } : {}) });
  }

  // ---------- money, rank, items ----------
  function money(o) {
    needS();
    const s = S();
    for (const k of ['dirty', 'clean', 'chips', 'cred']) if (o[k] != null) s[k] = o[k];
    if (o.bank != null) s.bank.bal = o.bank;
    return done('money ' + JSON.stringify(o), {
      dirty: s.dirty,
      clean: s.clean,
      bank: s.bank.bal,
      chips: s.chips,
    });
  }
  function rank(name) {
    needS();
    const R = g('RANKS'),
      i =
        typeof name === 'number'
          ? name
          : R.findIndex((r) => r[1].toLowerCase() === String(name).toLowerCase());
    if (i < 0 || !R[i]) throw new Error(`Ranks: ${R.map((r) => r[1]).join(', ')}`);
    // Sets rep to the rank's threshold, so this can move rank down as well as up.
    S().rep = R[i][0];
    return done(`rank ${R[i][1]}`, { rep: S().rep });
  }
  function give(id, n = 1) {
    needS();
    const I = g('ITEMS');
    if (!I[id]) throw new Error(`No item "${id}".`);
    g('giveItem')(id, n);
    return done(`give ${id} x${n}`);
  }
  // Fill every free backpack slot with full stacks (99) of product to sell, cycling through the
  // kinds. 'weed' = the bagged strains, 'hard' = hd_*, 'all' = both. Tops up product stacks
  // already in the bag too. Nothing spills into chests. A bigger bag first: __dev.gear('bag', 2).
  function fillBag(kind = 'all') {
    needS();
    const P = g('PRODUCT_IDS');
    const ids =
      kind === 'weed'
        ? P.filter((k) => k.startsWith('bag_'))
        : kind === 'hard'
          ? P.filter((k) => k.startsWith('hd_'))
          : kind === 'all'
            ? P
            : null;
    if (!ids) throw new Error('fillBag: weed, hard or all.');
    const s = S(),
      size = g('invSize')();
    let n = 0,
      j = 0;
    for (let i = 0; i < size; i++) {
      const slot = s.inv[i];
      if (slot && ids.includes(slot.id)) {
        n += 99 - slot.n;
        slot.n = 99;
      } else if (!slot) {
        s.inv[i] = { id: ids[j++ % ids.length], n: 99 };
        n += 99;
      }
    }
    for (const id of ids) s.seen[id] = 1;
    return done(`fill bag ${kind}`, { added: n });
  }

  // ---------- places, gear, cars, crew, pets, trinkets ----------
  function own(...ids) {
    needS();
    const s = S(),
      P = g('PROPS');
    for (const id of ids) {
      if (id === 'motel') {
        s.room = true;
        continue;
      }
      if (!P[id]) throw new Error(`Properties: motel, ${Object.keys(P).join(', ')}`);
      s.props[id] = true;
    }
    return done('own ' + ids.join(','));
  }
  function gear(k, lv) {
    needS();
    const s = S();
    if (!(k in s.gear)) throw new Error(`Gear: ${Object.keys(s.gear).join(', ')}`);
    s.gear[k] = lv;
    if (k === 'rod' && !g('countItem')('rod')) g('addItem')('rod', 1);
    return done(`gear ${k} ${lv}`);
  }
  function car(id) {
    needS();
    const s = S(),
      c = g('carDef')(id);
    if (!c)
      throw new Error(
        `Cars: ${g('CARS')
          .map((c) => c.id)
          .join(', ')}`,
      );
    if (!s.garage.includes(id)) s.garage.push(id);
    s.car = { id, px: null, py: null };
    s.driving = false;
    if (!s.chests.car) s.chests.car = g('emptyInv')(36);
    return done('car ' + id);
  }
  function crew(role, n = 1) {
    needS();
    const s = S(),
      R = g('CREW_ROLES');
    if (!R[role]) throw new Error(`Crew roles: ${Object.keys(R).join(', ')}`);
    for (let i = 0; i < n; i++) {
      const free = g('CNAMES').filter((x) => !s.crew.some((c) => c.name === x));
      const where =
        role === 'cook'
          ? s.props.trap
            ? 'trap'
            : 'wh'
          : role === 'grower' || role === 'runner'
            ? 'alley'
            : null;
      s.crew.push({
        name: free[0] || 'Crew' + s.crew.length,
        role,
        wage: R[role].wage,
        loyal: 60,
        where,
        hired: s.day,
      });
    }
    return done(`crew ${role} x${n}`);
  }
  function pet(kind = 'dog', name) {
    needS();
    const T = g('PET_TYPES');
    if (!T[kind]) throw new Error(`Pets: ${Object.keys(T).join(', ')}`);
    S().pets.push(g('newPet')(kind, 0, name));
    return done('pet ' + kind);
  }
  function trinket(id) {
    needS();
    const s = S(),
      T = g('TRINKETS');
    if (!T[id]) throw new Error(`No trinket "${id}".`);
    if (!g('countItem')(id) && !s.trink.includes(id)) g('giveItem')(id, 1);
    const k = s.trink.indexOf(null);
    if (k >= 0 && !s.trink.includes(id)) s.trink[k] = id;
    return done('trinket ' + id, { equipped: s.trink.includes(id) });
  }
  function drip(n) {
    needS();
    const s = S(),
      W = g('WEAR'),
      best = {};
    for (const [k, v] of Object.entries(W))
      if (!best[v.slot] || W[best[v.slot]].style < v.style) best[v.slot] = k;
    for (const slot of ['top', 'shoes', 'acc', 'hat', 'pants']) {
      if (g('drip')() >= n) break;
      s.wear[slot] = best[slot];
    }
    return done(`drip ${n}`, { drip: g('drip')() });
  }

  // ---------- family, law, side stories ----------
  function family(o) {
    needS();
    const s = S();
    if (o.love != null) s.home.love = o.love;
    s.home.lastSeen = s.day;
    if (o.movedIn != null) s.flags.movedIn = !!o.movedIn;
    return done('family ' + JSON.stringify(o), { love: s.home.love });
  }
  function law(o) {
    needS();
    const s = S();
    if (o.heat != null) s.heat = o.heat;
    if (o.record != null) s.record = o.record;
    if (o.debt != null) s.courtDebt = o.debt;
    if (o.warrant != null) s.warrant = s.day + o.warrant;
    if (o.courtIn != null) {
      const sev = o.sev || 3;
      s.case = {
        day: s.day + o.courtIn,
        sev,
        raw: sev,
        parts: [['Charges from your arrest', sev]],
        lawyer: !!o.lawyer,
      };
    }
    return done('law ' + JSON.stringify(o), { heat: s.heat, case: s.case });
  }
  function side(k, st) {
    needS();
    const s = S(),
      SD = g('SIDE');
    if (!SD[k]) throw new Error(`Side stories: ${Object.keys(SD).join(', ')}`);
    if (st === 'done') st = SD[k].steps.length;
    s.side[k].st = st;
    return done(`side ${k} ${st}`, {
      step: st >= SD[k].steps.length ? 'complete' : SD[k].steps[st] && SD[k].steps[st].t,
    });
  }

  // ---------- Act II: karma and endings ----------
  function karma(n) {
    needS();
    S().karma = Math.max(-100, Math.min(100, n | 0));
    return done('karma ' + n, { karma: S().karma, path: g('karmaName')() });
  }
  function ending(k) {
    needS();
    const E = g('ENDINGS');
    if (!E[k]) throw new Error(`Endings: ${Object.keys(E).join(', ')}`);
    S().flags.ending = k;
    return done('ending ' + k);
  }

  // ---------- time ----------
  // sleep(n): the honest way to pass time. Runs the real endDay() n times in the best bed
  // you own. Stops early after a night that brings a court date, so you can play it.
  function bestBed() {
    const s = S();
    for (const p of ['mansion', 'cabin', 'wh', 'trap', 'apt']) if (s.props[p]) return p;
    return s.room ? 'motel' : 'shelter';
  }
  function sleep(n = 1, bed) {
    needS();
    const s = S();
    let i = 0,
      stopped = null;
    quiet(4000);
    for (; i < n; i++) {
      const court = s.case && s.day + 1 >= s.case.day;
      g('endDay')(bed || bestBed());
      quiet(4000);
      if (court) {
        i++;
        stopped = 'court date';
        break;
      }
    }
    return done(`sleep ${i}`, {
      slept: i,
      day: s.day,
      season: g('seasonName')(),
      ...(stopped ? { stopped } : {}),
    });
  }
  // day(n) jumps the calendar without running nights (no rent, growth or court). Use it for
  // season and festival tests. season('Winter',1) and festival('Harvest Fair') build on it.
  // Timers stored as day numbers move with the jump, so nothing falls overdue just because
  // the calendar moved (support payments, family visits, pets, court, warrants).
  function shiftTimers(s, d) {
    const sh = (o, k) => {
      if (o && typeof o[k] === 'number' && o[k] > 0) o[k] += d;
    };
    if (s.family) for (const k of ['next', 'due', 'visitDay']) sh(s.family, k);
    for (const k of ['lastSeen', 'dinner', 'play', 'hug', 'game', 'fish', 'beach', 'feast']) sh(s.home, k);
    for (const p of s.pets || []) for (const k of ['fed', 'pet', 'play', 'born']) sh(p, k);
    for (const c of s.crew || []) sh(c, 'hired');
    sh(s.case, 'day');
    sh(s.heatFloor, 'until');
    for (const k of ['warrant', 'probation', 'taskforce', 'restedFor']) sh(s, k);
  }
  function day(n) {
    needS();
    const s = S();
    n = Math.max(1, n | 0);
    if (n < s.day)
      console.warn('[dev] Moving the calendar backward can confuse timers (court dates, pets, crew).');
    shiftTimers(s, n - s.day);
    s.day = n;
    if (s.boardDay !== s.day) g('genBoard')();
    return done('day ' + n, { day: s.day, season: g('seasonName')() });
  }
  function season(name, d = 1) {
    needS();
    const i = g('SEASONS').findIndex((x) => x.toLowerCase() === String(name).toLowerCase());
    if (i < 0) throw new Error(`Seasons: ${g('SEASONS').join(', ')}`);
    const s = S(),
      year = Math.floor((s.day - 1) / 80);
    let t = year * 80 + i * 20 + d;
    if (t < s.day) t += 80;
    return day(t);
  }
  function festival(name) {
    const f = g('FEST').find((x) => x.n.toLowerCase() === String(name).toLowerCase());
    if (!f)
      throw new Error(
        `Festivals: ${g('FEST')
          .map((x) => x.n)
          .join(', ')}`,
      );
    return season(g('SEASONS')[f.s], f.d);
  }
  function clock(h) {
    needS();
    S().min = Math.round(h * 60);
    return done('clock ' + h);
  }
  function grow() {
    needS();
    const s = S(),
      gd = g('growDays');
    let n = 0;
    for (const loc in s.plants)
      for (const p of s.plants[loc])
        if (p) {
          p.days = Math.max(p.days, gd(p.strain));
          n++;
        }
    return done('grow', { plants: n });
  }
  function plant(loc, strain = 'kush', n = 99) {
    needS();
    const s = S();
    const arr = s.plants[loc];
    if (!arr) throw new Error(`Grow spots: ${Object.keys(s.plants).join(', ')}`);
    let k = 0;
    for (let i = 0; i < arr.length && k < n; i++)
      if (!arr[i]) {
        arr[i] = { strain, days: 0, w: true };
        k++;
      }
    return done(`plant ${loc} ${strain} x${k}`);
  }

  // ---------- events ----------
  // Things that normally wait on luck, a timer or an NPC walking up. Each event sets up what
  // it needs (an NPC to talk to, a started quest, a forced dice roll) and then calls the
  // game's own function, so what you see is exactly what a player would get.
  // __dev.events() lists them; __dev.event('copStop') fires one.
  function nearNpc(cop) {
    const s = S();
    return { x: s.px + 12, y: s.py, look: g('randLook')(!!cop) };
  }
  // Run fn with the next n random rolls forced to v, then back to normal (or to the seed).
  function forceRolls(v, n, fn) {
    const r = Math.random;
    let left = n;
    Math.random = () => (left-- > 0 ? v : r());
    try {
      return fn();
    } finally {
      Math.random = r;
    }
  }
  const EVENTS = {
    copStop: {
      d: 'An officer stops you for three questions. Answer two calmly to walk away.',
      f: () => g('copStop')(nearNpc(true)),
    },
    bust: { d: 'Get arrested on the spot: lose product and cash, open a court case.', f: () => g('bust')() },
    mugging: {
      d: 'A mugger jumps you. Win the fight to keep your cash.',
      f: () => g('mugEvent')(nearNpc(false)),
    },
    overdose: {
      d: 'A buyer overdoses on White Line in front of you. Narcan or walk away.',
      f: () => g('odEvent')(nearNpc(false), 'hd_white'),
    },
    rivalHit: {
      d: "Nicky Snorlax's crew hits your operation tonight (plants, a tip to the cops, or a crew member).",
      f: () => {
        const q = S().side.duke;
        if (q.st < 0 || q.path === 'peace' || g('sideDoneK')('duke')) {
          q.st = 0;
          delete q.path;
        }
        q.warned = 1;
        forceRolls(0, 1, () => g('dukeNight')());
      },
    },
    courtToday: {
      d: 'Your court date is today (the clock moves to 9am if court is closed): the summons arrives and the judge waits.',
      f: () => {
        const s = S();
        if (!s.case) law({ courtIn: 0, sev: 3 });
        s.case.day = s.day;
        // Court sits 9am to 4pm; outside those hours the game counts it as skipped.
        const h = (s.min % 1440) / 60;
        if (h < 9 || h >= 16) s.min = Math.floor(s.min / 1440) * 1440 + 9 * 60;
        delete s.case.heard;
        delete s.case.summoned;
        g('courtDay')();
      },
    },
    payday: {
      d: "Tonight's Payday summary card (money, sales, XP, big score).",
      f: () => {
        const s = S();
        s.dlog = s.dlog || { day: s.day, dirty: 0, clean: 0, sold: 0, fished: 0, xp: 0, ach: 0 };
        g('paydayQueue')('town');
      },
    },
    crate: {
      d: 'Get a rare loot crate (open it in Journal → Achievements).',
      f: () => g('giveCrate')('rare', 'From the Dev panel.'),
    },
    questBoard: {
      d: 'Fresh notes on the quest board, then open it.',
      f: () => {
        S().boardDay = 0;
        g('genBoard')();
        g('boardMenu')();
      },
    },
    nextMorning: { d: 'Sleep one night in your best bed (same as Time → Sleep 1).', f: () => sleep(1) },
  };
  function events() {
    return Object.fromEntries(Object.entries(EVENTS).map(([k, v]) => [k, v.d]));
  }
  function event(k) {
    needS();
    const e = EVENTS[k];
    if (!e) throw new Error(`Events: ${Object.keys(EVENTS).join(', ')}`);
    g('closeModal')();
    const r = e.f();
    mark('event ' + k);
    return r && r.did ? r : `Fired ${k}.`;
  }
  // Replay any cutscene, even one already seen.
  function cutscene(id) {
    needS();
    const C = g('CUTS');
    if (!C[id]) throw new Error(`Cutscenes: ${Object.keys(C).join(', ')}`);
    g('closeModal')();
    g('csPlay')(id, () => {}, true);
    return `Playing cutscene ${id}.`;
  }

  // ---------- invariants ----------
  // Things no real playthrough can produce. Every lever runs this and reports problems.
  function check() {
    const s = S();
    if (!s) return ['No game running.'];
    const P = [],
      STORY = g('STORY');
    for (const k of ['dirty', 'clean', 'chips']) if (!(s[k] >= 0)) P.push(`${k} is ${s[k]}`);
    if (!(s.heat >= 0 && s.heat <= 100)) P.push(`heat ${s.heat} is outside 0-100`);
    if (s.story.ch > STORY.length || (STORY[s.story.ch] && s.story.st >= STORY[s.story.ch].steps.length))
      P.push('story position is past the end of its chapter');
    if (s.story.ch >= 3 && !s.unlock.harbor) P.push('Chapter 4+ but the Harbor is locked');
    if (s.story.ch >= 4 && !s.unlock.canyon) P.push('Chapter 5+ but Pinewood is locked');
    if (s.story.ch >= 5 && !s.unlock.hill) P.push('Chapter 6+ but Hillcrest is locked');
    if (s.story.ch >= STORY.length && !s.flags.ending) P.push('story complete but no ending chosen');
    if (s.flags.movedIn && !s.props.mansion) P.push('family moved in without a mansion');
    const size = g('invSize')();
    for (let i = size; i < s.inv.length; i++)
      if (s.inv[i]) P.push(`inventory slot ${i + 1} is filled but the bag holds ${size}`);
    for (const loc in s.plants) if (!Array.isArray(s.plants[loc])) P.push(`plants.${loc} is not a list`);
    if (s.car && !s.garage.includes(s.car.id)) P.push('driving a car that is not in the garage');
    for (const k in s.side) {
      const SD = g('SIDE')[k];
      if (SD && s.side[k].st > SD.steps.length) P.push(`side story ${k} is past its last step`);
    }
    if (s.trink.length !== 3) P.push('trinket slots are not 3');
    try {
      JSON.parse(JSON.stringify(s));
    } catch (e) {
      P.push('state does not serialize: ' + e.message);
    }
    return P;
  }

  // ---------- scenarios ----------
  // A scenario is a recipe of the levers above, not a saved blob, so it stays valid when
  // newState() gains fields. Each can take overrides: load('harbor',{clean:0,seed:3}).
  const SC = {
    fresh: { d: 'New game, intro skipped.', f: () => {} },
    flats: {
      d: 'Chapter 3 start: Grower 4, Hustler 3, motel room, $2k.',
      f: (D) => {
        D.story(2);
        D.skill('grow', 4);
        D.skill('hustle', 3);
        D.skill('player', 1);
        D.skill('fish', 1);
        D.own('motel');
        D.gear('bag', 1);
        D.gear('shoes', 1);
        D.gear('can', 1);
        D.money({ dirty: 2000, clean: 500 });
        D.rank('Hustler');
        D.day(12);
      },
    },
    harbor: {
      d: 'Chapter 4 start: apartment, Chemist 2, $6k clean.',
      f: (D) => {
        SC.flats.f(D);
        D.story(3);
        D.skill('grow', 5);
        D.skill('hustle', 4);
        D.skill('player', 3);
        D.skill('fish', 2);
        D.skill('thief', 1);
        D.skill('chem', 2);
        D.own('apt');
        D.gear('phone', 1);
        D.gear('lights', 1);
        D.gear('pots', 1);
        D.money({ dirty: 3000, clean: 6000 });
        D.rank('Known Name');
        D.day(25);
      },
    },
    pinewood: {
      d: 'Chapter 5 start: trap house and warehouse, Angler 5, Kingfisher rod.',
      f: (D) => {
        SC.harbor.f(D);
        D.story(4);
        D.skill('grow', 6);
        D.skill('hustle', 5);
        D.skill('player', 4);
        D.skill('fish', 5);
        D.skill('thief', 3);
        D.skill('chem', 3);
        D.own('trap', 'wh');
        D.gear('rod', 3);
        D.gear('bag', 2);
        D.gear('phone', 2);
        D.money({ dirty: 8000, clean: 20000 });
        D.rank('Street Boss');
        D.day(40);
      },
    },
    hillcrest: {
      d: 'Chapter 6 start: 6+ drip, cabin, mansion money in the bank.',
      f: (D) => {
        SC.pinewood.f(D);
        D.story(5);
        D.skill('grow', 7);
        D.skill('hustle', 7);
        D.skill('player', 6);
        D.skill('fish', 6);
        D.skill('thief', 5);
        D.skill('chem', 5);
        D.own('cabin', 'laundry');
        D.drip(6);
        D.gear('can', 3);
        D.gear('lights', 2);
        D.gear('pots', 2);
        D.money({ dirty: 20000, clean: 100000 });
        D.rank('Street Boss');
        D.day(60);
      },
    },
    kingpin: {
      d: 'Chapter 7: mansion, all skills 8, two crew, a GT, family bond 60.',
      f: (D) => {
        SC.hillcrest.f(D);
        D.own('mansion');
        D.rank('Kingpin');
        D.story(6);
        D.skill('all', 8);
        D.crew('lookout');
        D.crew('grower');
        D.car('gt');
        D.family({ love: 60 });
        D.money({ dirty: 50000, clean: 200000 });
        D.day(80);
      },
    },
    act2: {
      d: 'Chapter 8 (Act II) start: family moved in, all skills 8, $300k clean.',
      f: (D) => {
        SC.kingpin.f(D);
        D.family({ love: 85 });
        D.story(7);
        D.money({ dirty: 60000, clean: 300000 });
        D.day(95);
      },
    },
    boardwalk: {
      d: 'Chapter 10 start: the Pit, Moose and the Boardwalk.',
      f: (D) => {
        SC.act2.f(D);
        D.story(9);
        D.skill('all', 9);
        D.karma(0);
        D.day(110);
      },
    },
    finale: {
      d: 'Chapter 13 start: one step from the sit-down, $300k clean, bond 85. Add {karma:40} or -40 for a path.',
      f: (D) => {
        SC.boardwalk.f(D);
        D.story(12);
        D.family({ love: 85 });
        D.money({ clean: 300000 });
        D.day(130);
      },
    },
    postgame: {
      d: 'Act II done (Kingpin ending), side stories done, every skill 10, $1M clean. Change the ending with __dev.ending().',
      f: (D) => {
        SC.finale.f(D);
        D.family({ love: 100 });
        D.story(g('STORY').length);
        D.skill('all', 10);
        for (const k in g('SIDE')) D.side(k, 'done');
        D.trinket('t_ring');
        D.car('kaiser');
        D.money({ dirty: 250000, clean: 1000000, bank: 500000 });
        D.day(150);
      },
    },
    busted: {
      d: 'Chapter 3, heat 60, a court date tomorrow and $500 court debt.',
      f: (D) => {
        SC.flats.f(D);
        D.law({ heat: 60, record: 1, courtIn: 1, sev: 3, debt: 500 });
      },
    },
    winter: {
      d: 'Chapter 4 on the first day of Winter, outdoor plants growing.',
      f: (D) => {
        SC.harbor.f(D);
        D.season('Winter', 1);
        D.plant('alley', 'kush', 4);
        D.plant('lot', 'glue', 3);
      },
    },
  };
  function scenarios() {
    return Object.fromEntries(Object.entries(SC).map(([k, v]) => [k, v.d]));
  }
  function load(name = 'fresh', o = {}) {
    const sc = SC[name];
    if (!sc) throw new Error(`Scenarios: ${Object.keys(SC).join(', ')}`);
    if (o.seed != null) seed(o.seed);
    g('closeModal')();
    sandbox();
    const s = g('newState')();
    s.flags.metFamily = true;
    s.looked = true;
    s.cs = { intro: true };
    setS(s);
    quiet(5000);
    sc.f(API);
    const ov = { ...o };
    delete ov.seed;
    const moneyKeys = ['dirty', 'clean', 'chips', 'cred', 'bank'];
    const m = {};
    for (const k of moneyKeys)
      if (k in ov) {
        m[k] = ov[k];
        delete ov[k];
      }
    if (Object.keys(m).length) money(m);
    if ('karma' in ov) {
      karma(ov.karma);
      delete ov.karma;
    }
    if ('ending' in ov) {
      ending(ov.ending);
      delete ov.ending;
    }
    for (const k in ov) S()[k] = ov[k];
    S().dev = { touched: true, since: S().day, scenario: name, seed: seedVal, log: [`load ${name}`] };
    setS(g('fromSave')(JSON.parse(JSON.stringify(S())))); // prove it round-trips like a real save
    g('begin')();
    seenCutscenes();
    g('closeModal')();
    g('save')();
    quiet(3000);
    const P = check();
    return { ok: !P.length, scenario: name, at: where(), day: S().day, ...(P.length ? { problems: P } : {}) };
  }

  // ---------- snapshots ----------
  // Named copies of the whole save. Signed-in admins share them through Firestore
  // (devSnapshots); local copies and tests keep them in this browser.
  const SNAP_KEY = 'g2g_devsnaps';
  const local = () => {
    try {
      return JSON.parse(localStorage.getItem(SNAP_KEY) || '{}');
    } catch (e) {
      return {};
    }
  };
  const putLocal = (all) => localStorage.setItem(SNAP_KEY, JSON.stringify(all));
  const snapId = (name) =>
    String(name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_-]+/g, '-')
      .slice(0, 60) || 'snap';
  async function snap(name) {
    needS();
    if (!String(name || '').trim()) throw new Error('Give the snapshot a name.');
    const o = { name: String(name), data: JSON.stringify(S()), day: S().day, where: where() };
    if (cloudOn()) await Cloud.dev.snapPut(snapId(name), o);
    else {
      const all = local();
      all[snapId(name)] = { ...o, at: Date.now() };
      putLocal(all);
    }
    return `Saved snapshot "${name}" (Day ${o.day})${cloudOn() ? ' for all admins' : ''}.`;
  }
  async function restore(name) {
    const id = snapId(name);
    const x = cloudOn() ? await Cloud.dev.snapGet(id) : local()[id];
    if (!x)
      throw new Error(
        `No snapshot "${name}". Snapshots: ${Object.keys(await listSnaps()).join(', ') || 'none yet'}`,
      );
    return importState(x.data || x.state, 'restore ' + name);
  }
  async function listSnaps() {
    if (cloudOn()) {
      const l = await Cloud.dev.snapList();
      return Object.fromEntries(l.map((v) => [v.id, `${v.name}: Day ${v.day}, ${v.where} (${v.by})`]));
    }
    return Object.fromEntries(
      Object.entries(local()).map(([k, v]) => [k, `${v.name || k}: Day ${v.day}, ${v.where}`]),
    );
  }
  async function dropSnap(name) {
    const id = snapId(name);
    if (cloudOn()) await Cloud.dev.snapDel(id);
    else {
      const all = local();
      delete all[id];
      putLocal(all);
    }
    return `Deleted "${name}".`;
  }
  function exportState() {
    needS();
    return JSON.stringify(S());
  }
  function importState(json, why = 'import') {
    const o = typeof json === 'string' ? JSON.parse(json) : json;
    g('closeModal')();
    sandbox();
    setS(g('fromSave')(o));
    g('begin')();
    seenCutscenes();
    g('save')();
    mark(why);
    quiet(3000);
    const P = check();
    return { ok: !P.length, day: S().day, at: where(), ...(P.length ? { problems: P } : {}) };
  }
  // A player's save, read-only, loaded into your sandbox to reproduce a bug. Admins only.
  async function player(who, which = 'main') {
    if (!cloudOn()) throw new Error('Sign in with an admin Google account to load player saves.');
    const r = await Cloud.dev.playerSave(String(who).trim(), which);
    if (!r) throw new Error(`No player with email ${who}.`);
    if (!r.data) throw new Error(`That player has no ${which} save.`);
    return { ...importState(r.data, `player ${who} ${which}`), player: r.uid };
  }

  const API = {
    karma,
    ending,
    load,
    scenarios,
    story,
    where,
    skill,
    money,
    rank,
    give,
    fillBag,
    own,
    gear,
    car,
    crew,
    pet,
    trinket,
    drip,
    family,
    law,
    side,
    sleep,
    day,
    season,
    festival,
    clock,
    grow,
    plant,
    seed,
    check,
    snap,
    restore,
    snaps: listSnaps,
    dropSnap,
    exportState,
    importState,
    player,
    events,
    event,
    cutscene,
    help: () =>
      'Dirtdogs dev tools. See js/dev/dev.js for every command. Start with __dev.scenarios() and __dev.load(name).',
  };
  window.__dev = API;
  if (!window.__devNoPanel) {
    const el = document.createElement('script');
    el.src = 'js/dev/panel.js' + (window.__devVersion || '');
    document.head.appendChild(el);
  }
  console.log('%c[dev] Dirtdogs dev tools ready: __dev.help()', 'color:#5ff2ff');
})();
