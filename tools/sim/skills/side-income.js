'use strict';
// Side income: fishing trips and fishing board jobs, the way a player who sells for a living would use them.
// The bot goes fishing for about two game hours (once a day, 9am to 6pm) when:
// - it holds a "Catch of the day" board job, or
// - it can't sell: heat is at or over the persona's stop line, or it has no product anywhere, or
// - fishing has paid more per hour than today's street sales so far (it tries one trip a week to find out).
// After a trip it sells the catch at Sterling's (his daily pick first) through his menu. Each trip goes on the
// day row as row.trips = [{min, cash}] for tools/sim/report/income.js. Shortcuts: rods and bait are bought the
// bot's usual way (A.buy, no walk to the shop), and the Fiberglass rod is paid for in place at Fisher 2.
(() => {
  const A = window.__ap;
  if (!A || A.sideIncomeOn) return;
  A.sideIncomeOn = true;
  const L = (m) => A.L && A.L('side: ' + m);
  const PIER = [10, 41];
  const wealth = () => S.dirty + S.clean;
  const close = () => {
    if (modalOpen) closeModal();
  };
  let trips = [], // today's trips, for the day row
    fishHr = null, // $ per game hour over past trips
    lastTry = -99,
    trip = null;

  const salesHr = () => {
    const led = (S.dlog && S.dlog.led) || {},
      h = Math.max(1, S.min / 60 - 7);
    return (led.sales || 0) / h;
  };
  const productAnywhere = () =>
    Object.keys(STRAINS).some((k) => A.total('bag_' + k) > 0) ||
    Object.keys(HARD).some((k) => A.total('hd_' + k) > 0);
  const heatBlocked = () => S.heat >= A.cfg.heatStop;
  const fishJob = () => S.active.find((q) => q.type === 'fish');
  const why = () => {
    if (fishJob()) return 'catch-of-the-day job';
    if (heatBlocked()) return 'heat ' + Math.round(S.heat) + ', not selling';
    if (!productAnywhere()) return 'nothing to sell';
    if (fishHr != null && fishHr > salesHr() && S.min / 60 >= 11) return `fishing pays $${Math.round(fishHr)}/h`;
    if (S.day - lastTry >= 7 && S.min / 60 >= 11 && S.day > 5) return 'trying a trip';
    return null;
  };

  const sellCatch = () => {
    const n = npcs.find((x) => x.type === 'contact' && x.id === 'pete');
    if (!n) return 0;
    const c0 = S.clean;
    close();
    A.tp(n.x - 8, n.y + 4);
    peteMenu();
    for (const re of [/^Sterling's pick/, /^Hand over/]) {
      const b = A.btn(re);
      if (b && !b.disabled) b.click();
    }
    const s = A.btn(/Sell all fish/);
    if (s && !s.disabled) s.click();
    close();
    return S.clean - c0;
  };

  const start = (reason) => {
    if (!countItem('rod') && A.fetch('rod') < 1 && !(wealth() >= 60 && A.buy('rod', 25))) return null;
    if (lvl('fish') >= 2 && (S.gear.rod || 0) < 1 && wealth() >= RODS[1].cost + 2000) {
      pay(RODS[1].cost);
      S.gear.rod = 1;
      L('bought the Fiberglass rod');
    }
    for (let i = 0; i < 3 && countItem('bait') < 6 && wealth() >= 60; i++) A.buy('bait', 15);
    close();
    A.tp(PIER[0] * T + 8, PIER[1] * T + 8);
    close();
    lastTry = S.day;
    trip = { t0: S.day * 1440 + S.min, c0: S.clean, reason };
    A.wantFight = 'page:fishTrip';
    return reason;
  };
  const finish = () => {
    if (!trip) return;
    const sold = sellCatch(),
      min = Math.max(1, S.day * 1440 + S.min - trip.t0),
      cash = Math.max(0, S.clean - trip.c0);
    trips.push({ min: Math.round(min), cash: Math.round(cash), why: trip.reason });
    const hr = (cash / min) * 60;
    fishHr = fishHr == null ? hr : 0.7 * fishHr + 0.3 * hr;
    L(`fished ${Math.round(min)} min (${trip.reason}), sold $${Math.round(sold)}, now $${Math.round(fishHr)}/h`);
    trip = null;
  };

  // cast, strike on the bite, keep the bar on the fish; about two game hours or until energy runs low
  A.fishTrip = () =>
    new Promise((res) => {
      const t0 = S.min;
      let idle = 0,
        held = false,
        n = 0;
      const key = (down) => {
        dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: ' ', bubbles: true }));
        held = down;
      };
      const spent = () => (S.min - t0 + 1440) % 1440;
      (function f() {
        if (n++ > 30000 || (!fishing && (spent() >= 120 || S.energy < 15 || S.min / 60 >= 20))) {
          if (held) key(false);
          close();
          return res(spent());
        }
        if (!fishing) {
          if (held) key(false);
          if (modalOpen) close();
          else if (++idle > 40) {
            idle = 0;
            const i = S.inv.findIndex((s) => s && s.id === 'rod');
            if (i < 0) return res(spent());
            S.hot = i;
            interact();
          }
        } else if (fishing.phase === 'bite') fishPress();
        else if (fishing.phase === 'game') {
          const want = fishing.fy > fishing.bp + fishing.barH / 2;
          if (want !== held) key(want);
        }
        requestAnimationFrame(f);
      })();
    });

  const hooks0 = A.hooks;
  A.hooks = () => {
    finish();
    if (A.wantFight) return hooks0();
    const h = S.min / 60;
    if (A.tripDay !== S.day && h >= 9 && h < 18 && S.energy >= 35 && S.scene === 'town') {
      const r = why();
      if (r) {
        A.tripDay = S.day;
        const ok = start(r);
        if (ok) return 'fishing: ' + ok;
      }
    }
    return hooks0();
  };

  // the quest board: take a catch-of-the-day job when one is up and the persona has room for it
  const board0 = A.board;
  A.board = (type) => {
    if (!type && S.board.some((q) => q.type === 'fish') && (countItem('rod') || A.total('rod') || wealth() >= 60))
      return board0('fish');
    return board0(type);
  };

  const day0 = A.day;
  A.day = (resume) => {
    if (!resume) trips = [];
    const rec = day0(resume);
    if (rec && !rec.pause) {
      finish();
      if (trips.length) rec.trips = trips.slice();
    }
    return rec;
  };
})();
