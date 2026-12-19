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
    wager(Math.ceil(amt * 0.35));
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
    if (k) return k;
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
  const sell0 = A.sell;
  A.sell = (max = 6, want) => {
    let n = 0;
    npcs = npcs.slice().sort((a, b) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(b.x - S.px, b.y - S.py));
    for (const [p] of wantedProducts()) {
      const w = String(p).startsWith('hd_') ? p : String(p).replace(/^bag_/, '');
      if (countItem(itemOf(w)) > 0) n += sell0(max, w);
    }
    return n + sell0(Math.max(0, max - n), want);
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
    const runners = (S.crew || []).filter((c) => c.role === 'runner').length;
    const cap = Math.max(12, 4 * (A.salesPerDay() * 3 + runners * 6)); // bags, plants give about 3 to 5 each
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
    return r;
  };
  const day0 = A.day;
  A.day = (resume) => {
    const rec = day0(resume);
    if (rec && !rec.pause) {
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
