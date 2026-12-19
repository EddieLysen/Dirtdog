'use strict';
// Businesses (Errands → Businesses, js/systems/businesses.js): buy the ones that pay back, keep the Boardwalk
// stall stocked and hand Rook's export contracts over at the airfield. Prices and unlock chapters come from
// BAL.biz, so a sweep can move them (--set BAL.biz.stallCh=7).
// - Buys through the game's own menu buttons (bizMenu, and Nathan's naming choice for the family business).
// - Buys only what pays for itself within PAYBACK days at what it would earn, costs no more than COST_DAYS
//   of the bot's income, leaves a cash buffer, and never while the planner is saving for a story money goal
//   that is within about three weeks of income (A.shortfall()).
// - Stocks the stall each morning to a few nights of sales, from the stash chest first and then what the
//   backpack holds over a day's selling, never the products the current step still needs. Taking from the
//   stash is the planner's no-walk chest shortcut (as A.stockRunners).
// - An export contract: once the bot holds the load (stash included), it fetches it into the backpack, walks
//   to Mesa Airfield (A.tp) and hands it over through the menu.
(() => {
  const A = window.__ap;
  if (!A || !A.plannerOn || A.bizOn) return;
  A.bizOn = true;
  const L = (m) => A.L && A.L('biz: ' + m);
  const vis = () => {
    const m = document.getElementById('modal');
    return m && getComputedStyle(m).display !== 'none';
  };
  const PAYBACK = 45, // days a business may take to pay for itself (the family business also buys bond: 1.5x)
    COST_DAYS = 25, // and it may cost at most this many days of income
    BUFFER = 2500; // cash left after buying
  const B = () => biz();
  const did = (what) => {
    if (A.did && A.did.buy) A.did.buy.push(what);
    L(what);
  };
  // the planner's hold: a story money goal close enough that spending now would delay it
  const holding = () => {
    const short = A.shortfall();
    return short > 0 && short <= Math.max(3000, 21 * A.income());
  };
  const affordable = (cost, clean) => {
    const income = Math.max(0, A.income());
    if (cost > COST_DAYS * income) return false;
    return clean ? S.clean >= cost + BUFFER : S.clean + S.dirty >= cost + BUFFER;
  };
  // press the menu button on the Businesses row whose text matches
  const press = (rowRe, btnRe) => {
    if (vis()) closeModal();
    bizMenu();
    const it = [...document.querySelectorAll('#body .item')].find((e) => rowRe.test(e.innerText));
    const b = it && [...it.querySelectorAll('button')].find((x) => btnRe.test(x.innerText) && !x.disabled);
    if (b) b.click();
    return !!b;
  };
  const done = () => {
    let n = 0;
    while (vis() && n++ < 6) {
      const b = A.btn(/Got it|Back|Close|OK/i);
      if (!b) break;
      b.click();
    }
    if (vis()) closeModal();
  };

  // ---------- what the stall can sell ----------
  const prodOk = (id) => /^(bag_|hd_)/.test(id);
  const keepSet = () => {
    const s = curStep(),
      n = s && s.need && typeof s.need === 'object' ? s.need : {};
    const out = new Set();
    const lst = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v : v ? [v] : []);
    for (const k of ['sell', 'make', 'carry', 'harvest'])
      for (const [p] of lst(n[k])) {
        if (!p || p === 'any') continue;
        const id = String(p);
        if (id.startsWith('hd_') || id.startsWith('bag_')) out.add(id);
        else if (typeof HARD !== 'undefined' && HARD[id]) out.add('hd_' + id);
        else out.add('bag_' + id);
      }
    const ex = S.biz && S.biz.exp;
    if (ex) out.add(ex.item);
    return out;
  };
  const sellable = () => {
    const keep = keepSet(),
      have = {};
    const add = (q) => {
      if (q && prodOk(q.id) && !keep.has(q.id) && bizUnitOk(q.id)) have[q.id] = (have[q.id] || 0) + q.n;
    };
    S.inv.slice(0, invSize()).forEach(add);
    for (const k in S.chests || {}) (S.chests[k] || []).forEach(add);
    return have;
  };
  const bizUnitOk = (id) => {
    try {
      return bizUnit(id) > 0;
    } catch (e) {
      return false;
    }
  };
  const unitPay = (id) => bizUnit(id) * priceMult() * DIST.board.buy * BAL.biz.stallCut;
  // what a night at the stall would bring in from what the bot holds now (cheapest first: a fair guess)
  const stallNight = () => {
    const have = sellable(),
      ids = Object.keys(have).sort((a, b) => unitPay(a) - unitPay(b));
    let left = BAL.biz.stallPerDay,
      cash = 0;
    for (const id of ids) {
      const q = Math.min(left, have[id]);
      cash += q * unitPay(id);
      left -= q;
    }
    // the bot grows to its sales: half a night's stock in hand is enough to count on the rest
    return left <= BAL.biz.stallPerDay / 2 ? (cash * BAL.biz.stallPerDay) / (BAL.biz.stallPerDay - left) : 0;
  };

  // ---------- buying ----------
  const buy = () => {
    const b = B(),
      Z = BAL.biz;
    if (holding()) return;
    // the stall: sells product overnight with no heat
    if (bizOpen(Z.stallCh) && !b.stall) {
      const night = stallNight();
      if (night > 0 && Z.stallCost / night <= PAYBACK && affordable(Z.stallCost, false))
        if (press(/Boardwalk stall/, /^Buy/)) {
          done();
          did(`bought the Boardwalk stall (${Z.stallCost}, ~${Math.round(night)}/night)`);
          return;
        }
    }
    // the family business: clean pay every day, and family bond
    if (bizOpen(Z.famCh) && !b.fam && !flAway() && S.flags.metFamily !== false) {
      if (Z.famPay > 0 && Z.famCost / Z.famPay <= PAYBACK * 1.5 && affordable(Z.famCost, true))
        if (press(/family business/i, /^Open one/)) {
          const c = A.btn(new RegExp(BIZ_FAM_NAMES[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
          if (c) c.click();
          done();
          if (S.biz.fam) {
            did(`opened ${S.biz.fam} (${Z.famCost} clean)`);
            return;
          }
        } else if (vis()) closeModal();
    }
    // the scanner: no income, but fewer arrests; cheap once money is easy
    if (bizOpen(Z.scannerCh) && !b.scanner && S.clean + S.dirty >= 4 * Z.scannerCost + BUFFER)
      if (press(/Police scanner/, /^Buy/)) {
        done();
        did('bought the police scanner');
        return;
      }
    // the car wash only saves the casino's fee difference and a trip to the cage: buy it once rich
    if (bizOpen(Z.washCh) && !b.wash && S.clean >= 2 * Z.washCost + BUFFER && affordable(Z.washCost, true))
      if (press(/Car Wash/, /^Buy/)) {
        done();
        did('bought the car wash');
      }
    if (vis()) closeModal();
  };

  // ---------- stocking the stall ----------
  const stock = () => {
    const b = B();
    if (!b.stall) return;
    const want = 3 * BAL.biz.stallPerDay - stallCount();
    if (want <= 0) return;
    const keep = keepSet();
    let room = want,
      n = 0;
    const take = (src, size, spare) => {
      const ids = [...new Set(src.slice(0, size).filter((q) => q && prodOk(q.id) && !keep.has(q.id) && bizUnitOk(q.id)).map((q) => q.id))].sort(
        (x, y) => unitPay(y) - unitPay(x),
      );
      for (const id of ids) {
        if (room <= 0) return;
        const have = src.slice(0, size).reduce((a, q) => a + (q && q.id === id ? q.n : 0), 0);
        const q = Math.min(room, have - spare(id));
        if (q <= 0) continue;
        removeItem(id, q, src, size);
        b.stock[id] = (b.stock[id] || 0) + q;
        room -= q;
        n += q;
      }
    };
    // stash chests (never the runners' chest), then what the backpack holds over a day's selling
    const runners = new Set((S.crew || []).filter((c) => c.role === 'runner').map((c) => (S.chests[c.where] ? c.where : 'alley')));
    for (const k of ['trap', 'wh', 'apt', 'cabin', 'mansion', 'alley'])
      if (S.chests[k] && !runners.has(k)) take(S.chests[k], 36, () => 0);
    take(S.inv, invSize(), () => 6);
    if (n) L(`stocked the stall with ${n} (holds ${stallCount()})`);
  };
  // stall sales count as sales when the planner decides how much to plant
  const spd0 = A.salesPerDay;
  A.salesPerDay = () => spd0() + (S.biz && S.biz.stall ? BAL.biz.stallPerDay / 3 : 0);

  // ---------- Rook's export contracts ----------
  const exportRun = () => {
    const ex = S.biz && S.biz.exp;
    if (!ex || A.total(ex.item) < ex.n || hr() < 8 || hr() >= 19 || S.heat >= 75) return;
    if (A.fetch(ex.item) < ex.n) return; // backpack full
    const d = DIST.mesa;
    A.tp((d.x + d.w / 2) * T, (d.y + d.h / 2) * T);
    if (districtAt(S.px, S.py).id !== 'mesa' || countItem(ex.item) < ex.n) return;
    const pay = ex.pay;
    if (press(/Export contract/, /^Hand over/)) {
      done();
      did(`export: ${ex.n} ${ex.item} for ${pay} clean`);
    }
    if (vis()) closeModal();
  };

  const morning0 = A.morning;
  A.morning = () => {
    const r = morning0();
    try {
      buy();
      stock();
    } catch (e) {
      L('error ' + e.message);
    }
    return r;
  };
  const hooks0 = A.hooks;
  A.hooks = () => {
    const r = hooks0();
    if (!r && A.exportDay !== S.day && S.biz && S.biz.exp) {
      try {
        const before = S.biz.exp;
        exportRun();
        if (S.biz.exp !== before) A.exportDay = S.day;
      } catch (e) {
        L('export error ' + e.message);
      }
    }
    return r;
  };
})();
