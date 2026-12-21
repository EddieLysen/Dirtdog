'use strict';
// Goal layer for the playtest bot, driven by each story step's `need` (see the comment above STORY in
// js/data/game-data.js). Evaluated in the game's scope after tools/playbot/playbot.js, so the browser bot
// could load it too. It does not replace the bot's handlers; it steers the bot's daily routine toward what
// the current step asks for, for any step, not by step name:
// - money needs (clean, cash, own a property): hold back spending on property and crew until the target is
//   met, and wash dirty money every day instead of every other day
// - sell / make needs for a lab product: grow the crop its recipe needs, cook it, and sell it to buyers who
//   want it
// - sell / make / harvest needs for a crop: grow that crop
// Everything it does goes through the same game functions the bot already uses.
(() => {
  const A = window.__ap;
  if (!A || A.plannerOn) return;
  A.plannerOn = true;
  const L = (m) => A.L && A.L('plan: ' + m);
  const need = () => {
    const s = curStep();
    return s && s.need && typeof s.need === 'object' ? s.need : null;
  };
  const list = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v : v ? [v] : []);

  // ---------- money ----------
  A.goalMoney = () => {
    const n = need();
    if (!n) return null;
    if (n.clean) return { clean: n.clean };
    if (n.own && typeof PROPS !== 'undefined' && PROPS[n.own] && !S.props[n.own]) return { clean: PROPS[n.own].cost };
    if (n.cash) return { cash: n.cash };
    // the go-legit ending costs $250,000 clean; the casual persona saves for it (see the sit-down in playbot.js)
    if (n.choose === 'ending' && A.cfg.support < 1 && A.cfg.heatStop < 70) return { clean: 250000 };
    return null;
  };
  A.shortfall = () => {
    const g = A.goalMoney();
    if (!g) return 0;
    return g.clean ? Math.max(0, g.clean - S.clean) : Math.max(0, g.cash - (S.dirty + S.clean));
  };
  // income per day, from the change in money over the last week (spending included)
  const worth = [];
  A.income = () => (worth.length > 1 ? (worth[worth.length - 1] - worth[0]) / (worth.length - 1) : 0);
  const expand0 = A.expand;
  A.expand = () => {
    // Saving for the step: no new property or crew while the target is within about two weeks of income.
    // A target much further off than that (the $90,000 mansion) needs the income that crew and property
    // bring, so keep investing until it gets close.
    const short = A.shortfall();
    if (short > 0 && short <= Math.max(1500, 14 * A.income())) return;
    return expand0();
  };
  const wash = () => {
    const g = A.goalMoney();
    if (!g || !g.clean || S.clean >= g.clean || stt('laundered') < 300) return;
    const amt = Math.min(cageLimit(), Math.floor((S.dirty - 150) / 100) * 100);
    if (amt < 300) return;
    buyChips(amt);
    A.play(Math.ceil(amt * washReq()));
    cashOut();
    closeModal();
    L('washed ' + amt + ' toward $' + g.clean + ' clean (cage shortcut)');
  };

  // ---------- products ----------
  // which crop gives the raw input of a lab product, and how many plants to keep growing for it
  const cropFor = (item) => Object.keys(STRAINS).find((k) => STRAINS[k].raw === item);
  const wantedProducts = () => {
    const n = need();
    if (!n) return [];
    const out = [];
    // only what the step still needs: products already sold (or made, or harvested) enough are done
    for (const [p, cnt] of list(n.sell))
      if (p && p !== 'any' && sIn('soldBy', String(p).replace(/^bag_/, '')) < (cnt || 1)) out.push([p, cnt || 1]);
    for (const [p, cnt] of list(n.make))
      if (p && p !== 'any' && sIn('madeBy', String(p).replace(/^hd_/, '')) < (cnt || 1)) out.push([p, cnt || 1]);
    for (const [p, cnt] of list(n.harvest)) if (p && STRAINS[p] && sIn('harvBy', p) < (cnt || 1)) out.push([p, cnt || 1]);
    return out;
  };
  const labKey = (p) => (String(p).startsWith('hd_') ? p.slice(3) : HARD[p] ? p : null);
  const needs0 = A.needs;
  A.needs = () => {
    const n = needs0();
    for (const [p] of wantedProducts()) {
      const k = labKey(p);
      if (k && HARD[k]) {
        for (const [item, cnt] of HARD[k].recipe) {
          const crop = cropFor(item);
          if (crop && A.total(item) < cnt) n[crop] = Math.max(n[crop] || 0, 2);
        }
      } else {
        const crop = String(p).replace(/^bag_/, '');
        if (STRAINS[crop]) n[crop] = Math.max(n[crop] || 0, 3);
      }
    }
    return n;
  };
  // Chemist level each product needs, as in labMenu() (js/systems/lab.js)
  const LAB_CHEM = { white: 0, tar: 2, blue: 3, pink: 4 };
  const wantLab0 = A.wantLab;
  A.wantLab = () => {
    for (const [p] of wantedProducts()) {
      const k = labKey(p);
      if (!k || !HARD[k] || A.total('hd_' + k) >= 3 || S.energy < 12) continue;
      if (!hardOpen().includes(k) || lvl('chem') < (LAB_CHEM[k] || 0)) continue; // too green: practice below
      const ok = HARD[k].recipe.every(([item, cnt]) => A.total(item) >= cnt && A.fetch(item) >= cnt);
      if (ok) return k;
    }
    const k = wantLab0();
    // the bot's own lab habit cooks whatever it can; stop once a couple of weeks of it sit unsold
    // (one run had 40 White and 31 Tar in a chest at Kingpin while short of money)
    if (k && A.total('hd_' + k) < 15) return k;
    // still short of the Chemist level a wanted product needs: cook what you can to practice
    for (const [p] of wantedProducts()) {
      const want = labKey(p);
      if (!want || lvl('chem') >= (LAB_CHEM[want] || 0) || S.energy < 12) continue;
      const practice = ['white', 'tar', 'blue'].find(
        (x) => lvl('chem') >= LAB_CHEM[x] && hardOpen().includes(x) && HARD[x].recipe.every(([i, n]) => A.total(i) >= n && A.fetch(i) >= n),
      );
      if (practice) return practice;
    }
    return null;
  };
  // sell what the step asks for first, to buyers who want it, nearest buyers first: walking costs game time,
  // and the bot otherwise visits buyers in spawn order all over town
  // Rank (rep) gates: Kingpin wants rank 5 as well as the mansion. Rep comes from selling in person (1 to 4
  // a bag, hard product most); runners' sales give BAL.runnerRep a bag up to a daily cap. While a step is short of
  // rank, sell more in person.
  A.rankShort = () => {
    const st = curStep(),
      m = st && /rankIdx\(\)\s*>=\s*([\w.]+)/.exec(String(st.chk));
    return !!m && rankIdx() < Number(new Function('return ' + m[1])()); // a number or a BAL setting
  };
  const sell0 = A.sell;
  A.sell = (max = 6, want) => {
    let n = 0;
    if (A.rankShort()) max = Math.max(max, 6);
    npcs = npcs.slice().sort((a, b) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(b.x - S.px, b.y - S.py));
    for (const [p] of wantedProducts()) {
      const w = String(p).startsWith('hd_') ? p : String(p).replace(/^bag_/, '');
      if (countItem(itemOf(w)) > 0) n += sell0(max, w);
    }
    return n + sell0(Math.max(0, max - n), want);
  };

  // ---------- carry only a day's selling ----------
  // A bust takes everything in the backpack. The bot used to carry its whole stock (96 bags at once in one
  // run, all lost to one arrest); a player keeps a day's selling on them and the rest at home. Anything over
  // A.CARRY goes to the runners' chest until they have a couple of days of stock, then to a stash chest.
  // Moving it is instant (a shortcut: no walk home). The street skill calls A.carry() as the bot moves.
  A.CARRY = 20;
  const isProd = (id) => /^(bag_|hd_)/.test(id);
  const runnerKeys = () => new Set((S.crew || []).filter((c) => c.role === 'runner').map((c) => (S.chests[c.where] ? c.where : 'alley')));
  const stashKey = () => {
    const run = runnerKeys();
    // never the family home: product stashed there costs family bond every night (flHomeStash in family-life.js)
    for (const k of ['trap', 'wh', 'apt', 'cabin', 'mansion', 'alley'])
      if (S.chests[k] && !run.has(k) && (S.props[k] || k === 'alley') && !(k === 'mansion' && S.flags.movedIn)) return k;
    return 'alley';
  };
  A.carry = () => {
    const N = invSize();
    let over = productTotal() - A.CARRY;
    if (over <= 0) return;
    const keep = new Set(wantedProducts().map(([p]) => (String(p).startsWith('hd_') ? p : 'bag_' + String(p).replace(/^bag_/, ''))));
    for (const [p] of list((need() || {}).carry)) keep.add(p);
    const runners = (S.crew || []).filter((c) => c.role === 'runner').length;
    const rk = [...runnerKeys()][0];
    const slots = S.inv
      .slice(0, N)
      .filter((q) => q && isProd(q.id))
      .sort((a, b) => (keep.has(a.id) ? 1 : 0) - (keep.has(b.id) ? 1 : 0)); // stash what the story doesn't want first
    // keep a mix: buyers each want one product, so carry a few of every kind rather than 20 of one
    const kinds = new Set(slots.map((q) => q.id)).size;
    const per = Math.max(4, Math.floor(A.CARRY / Math.max(1, kinds)));
    const held = {};
    for (const q of slots) held[q.id] = (held[q.id] || 0) + q.n;
    for (const q of slots) {
      if (over <= 0) break;
      const id = q.id,
        n = Math.min(q.n, over, keep.has(id) ? over : Math.max(0, held[id] - per));
      if (n <= 0) continue;
      held[id] -= n;
      let left = n;
      if (rk && id.startsWith('bag_')) {
        const ch = S.chests[rk];
        const have = ch.reduce((a, x) => a + (x && x.id.startsWith('bag_') ? x.n : 0), 0);
        const room = Math.max(0, runners * 12 - have);
        if (room > 0) left = left - Math.min(left, room) + addItem(id, Math.min(left, room), ch, 36);
      }
      if (left > 0) left = addItem(id, left, S.chests[stashKey()], 36);
      const moved = n - left;
      if (moved > 0) {
        removeItem(id, moved);
        over -= moved;
      }
    }
  };

  // Runners sell 6 to 8 a day each from their chest, and hard product too from Hustler 6. Top their chest up
  // each morning from the stash and the backpack (story products stay out), or they go idle and get fired.
  A.stockRunners = () => {
    const runners = (S.crew || []).filter((c) => c.role === 'runner');
    const rk = [...runnerKeys()][0];
    if (!runners.length || !rk) return;
    // short of rank: hand-selling earns more rep a bag, so give runners only what earns their daily rep cap
    const repBags = BAL.runnerRep > 0 ? Math.ceil((BAL.repCaps.crew || 0) / BAL.runnerRep) : 0;
    if (A.rankShort() && !repBags) return;
    const ch = S.chests[rk];
    const ok = (id) => id.startsWith('bag_') || (id.startsWith('hd_') && lvl('hustle') >= 6);
    const keep = new Set(wantedProducts().map(([p]) => (String(p).startsWith('hd_') ? p : 'bag_' + String(p).replace(/^bag_/, ''))));
    let room = (A.rankShort() ? Math.min(repBags, runners.length * 16) : runners.length * 16) - ch.reduce((a, x) => a + (x && ok(x.id) ? x.n : 0), 0);
    for (const src of [S.chests[stashKey()], S.inv])
      for (const q of src.slice()) {
        if (room <= 0) return;
        if (!q || !ok(q.id) || keep.has(q.id)) continue;
        const n = Math.min(q.n, room),
          moved = n - addItem(q.id, n, ch, 36);
        if (moved > 0) {
          removeItem(q.id, moved, src, src === S.inv ? invSize() : 36);
          room -= moved;
        }
      }
  };

  // ---------- don't grow what can't be sold ----------
  // Selling, not growing, limits income by mid game: in a 130-day run the bot bought $46,000 of Violet seed
  // while bags piled up unsold. Plant money crops only while unsold bags are under about four days of sales.
  const sales = [];
  A.bagsOwned = () => Object.keys(STRAINS).reduce((a, k) => a + A.total('bag_' + k), 0);
  A.salesPerDay = () => (sales.length ? sales.reduce((a, b) => a + b, 0) / sales.length : 6);
  const nextCrop0 = A.nextCrop;
  A.nextCrop = () => {
    const story = A.needs();
    for (const k in story) if (strainOK(k) && A.growing(k) < story[k]) return nextCrop0(); // the story needs a crop
    // a step that wants a harvest from one bed (Hidden clearing: the canyon clearing) plants there whatever
    // the glut cap says; it used to sit 150 days with bags unsold and the clearing empty
    const st = curStep(),
      bed = st && st.need && st.need.harvest && st.need.in && S.plants[st.need.in];
    if (bed && !bed.some((p) => p)) return nextCrop0() || (strainOK('kush') ? 'kush' : null);
    const runners = (S.crew || []).filter((c) => c.role === 'runner').length;
    // bags, plants give about 3 to 5 each. The floor keeps a slow week from starving itself: low sales
    // because there was nothing to sell must not mean planting less (that spiral fired the runners).
    const cap = Math.max(40, 4 * (A.salesPerDay() * 3 + runners * 6));
    if (A.bagsOwned() + 4 * A.growingAll() > cap) return null;
    return nextCrop0();
  };
  A.growingAll = () =>
    Object.values(S.plants || {}).reduce((a, arr) => a + (arr || []).filter((p) => p && STRAINS[p.strain] && !STRAINS[p.strain].hard).length, 0);

  // ---------- tending ----------
  // The bot tends every bed about every 48 game minutes all day. Free when it teleported; walking, that is
  // most of its day. Only walk to a bed when one of its pots needs something.
  const potNeeds = (p) => {
    if (!p) {
      const c = A.nextCrop();
      if (!c) return false;
      return countItem('seed_' + c) > 0 || S.dirty + S.clean >= Math.round(STRAINS[c].seed * seedMult()) + 20;
    }
    return !!p.pest || p.days >= growDays(p.strain) || (!p.w && A.lazyDay !== S.day);
  };
  const bedNeeds = (arr, n) => {
    for (let k = 0; k < n; k++) if (potNeeds(arr[k])) return true;
    return false;
  };
  const tend0 = A.tend;
  A.tend = () => {
    const alley = bedNeeds(S.plants.alley, S.potsOwned);
    const lot = !!S.visited.flats && bedNeeds(S.plants.lot || [], LOT_POTS.length);
    const clear = !!S.unlock.canyon && bedNeeds(S.plants.clear || [], CLEAR_POTS.length);
    const rooms = ['apt', 'trap', 'wh', 'mansion'].some(
      (k) => S.props[k] && INTERIORS[k] && INTERIORS[k].pots.length && S.plants[k] && bedNeeds(S.plants[k], INTERIORS[k].pots.length),
    );
    if (!alley && !lot && !clear && !rooms) return;
    // hide the beds that need nothing from the bot's loop for this one call
    const fl = S.visited.flats,
      cn = S.unlock.canyon,
      po = S.potsOwned;
    try {
      if (!lot) S.visited.flats = false;
      if (!clear) S.unlock.canyon = false;
      if (!alley) S.potsOwned = 0;
      tend0();
    } finally {
      S.visited.flats = fl;
      S.unlock.canyon = cn;
      S.potsOwned = po;
    }
  };

  // ---------- talk windows ----------
  // A talk step with a `when` (Nathan's championship: Saturday 9am-2pm) only works inside its window. The
  // bot's routine runs the story hooks at set times, so it can spend the whole window selling. While the
  // window is open, do the talk before anything else.
  const windowOpen = () => {
    const s = curStep();
    return !!(s && s.talk && typeof s.when === 'function' && s.when());
  };
  const talkFirst = () => {
    if (!windowOpen() || A.windowTried === S.min) return false;
    A.windowTried = S.min;
    const before = curStep();
    try {
      A.hooks();
    } catch (e) {
      L('window talk error ' + e.message);
    }
    if (curStep() !== before) L('talked in the window: ' + before.t);
    return true;
  };
  for (const k of ['sell', 'board', 'tend']) {
    const f = A[k];
    A[k] = function () {
      if (talkFirst() && windowOpen()) return k === 'sell' ? 0 : undefined; // still waiting on the talk
      return f.apply(this, arguments);
    };
  }

  // ---------- daily hook ----------
  const morning0 = A.morning;
  A.morning = () => {
    const r = morning0();
    wash();
    A.stockRunners();
    return r;
  };
  // A step that asks for family bond: whatever the persona, eat dinner at home and keep heat low (dinner
  // counts for less above heat 60, and arrests cost bond), as a player who wants the next chapter would.
  // Rep by path, for the sweep report (report/ab.js): earnRep (js/systems/loop.js) is every capped path
  // that isn't the street (crew = runners, home, jobs, fish, biz, cook). Counted as the change in S.rep, so
  // rep multipliers are in. Runners sell overnight, so their rep lands on the next day's row.
  let repBy = {};
  const earn0 = window.earnRep;
  window.earnRep = function (src) {
    const b = S.rep,
      r = earn0.apply(this, arguments),
      d = S.rep - b;
    if (d > 0) repBy[src] = (repBy[src] || 0) + d;
    return r;
  };
  let persona = null,
    famCfg = null; // the persona is set by play.js after this file loads, so read it on each day
  const day0 = A.day;
  A.day = (resume) => {
    if (A.cfg !== famCfg) persona = A.cfg;
    const st = curStep();
    famCfg = st && /family bond/i.test(st.d || '') ? Object.assign({}, persona, { dinner: 1, heatStop: Math.min(persona.heatStop, 30) }) : null;
    A.cfg = famCfg || persona;
    const rec = day0(resume);
    if (rec && !rec.pause) {
      for (const k in repBy) repBy[k] = Math.round(repBy[k] * 10) / 10;
      rec.repBy = repBy;
      repBy = {};
      worth.push(S.dirty + S.clean);
      sales.push(rec.sold || 0);
      if (sales.length > 7) sales.shift();
      if (worth.length > 8) worth.shift();
      // after selling all day: wash tonight's dirty money too
      try {
        wash();
      } catch (e) {
        L('wash error ' + e.message);
      }
      rec.goal = A.goalMoney();
      rec.short = A.shortfall();
    }
    return rec;
  };
})();
