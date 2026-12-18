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
  const expand0 = A.expand;
  A.expand = () => {
    if (A.shortfall() > 0) return; // saving for the step: no new property or crew today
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
    for (const [p, cnt] of list(n.sell).concat(list(n.make))) if (p && p !== 'any') out.push([p, cnt || 1]);
    for (const [p, cnt] of list(n.harvest)) if (p && STRAINS[p]) out.push([p, cnt || 1]);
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
  const wantLab0 = A.wantLab;
  A.wantLab = () => {
    for (const [p] of wantedProducts()) {
      const k = labKey(p);
      if (!k || !HARD[k] || A.total('hd_' + k) >= 3 || S.energy < 12) continue;
      if (!hardOpen().includes(k)) continue;
      const ok = HARD[k].recipe.every(([item, cnt]) => A.total(item) >= cnt && A.fetch(item) >= cnt);
      if (ok) return k;
    }
    return wantLab0();
  };
  // sell what the step asks for first, to buyers who want it
  const sell0 = A.sell;
  A.sell = (max = 6, want) => {
    let n = 0;
    for (const [p] of wantedProducts()) {
      const w = String(p).startsWith('hd_') ? p : String(p).replace(/^bag_/, '');
      if (countItem(itemOf(w)) > 0) n += sell0(max, w);
    }
    return n + sell0(Math.max(0, max - n), want);
  };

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
