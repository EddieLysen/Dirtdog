'use strict';
// Planner skill: the story steps marked need: 'manual' (no declarative need fits them), main story and side
// stories alike. Each one walks to the real place, uses the game's own menu there and logs what it did
// ('manual: ...' in the bot's log). Steps that are minigames pause the day with 'page:<name>' and play it here
// in the page, on the sim's fake clock (see README.md).
//
// Main story:
//   Plant your seeds, Do a board job, Vacant lot, Night shipment: the bot's own tend/board/hooks do these
//     (they walk in the sim); nothing to add.
//   Be there, Make time for home: the bot's family outings, but it walks to the front door first instead of
//     appearing in the kitchen.
//   Lay low and Cold case (end 3 or 4 days under 20 heat): a guilty plea puts a 20 heat floor on for 7 days, so no day can count.
//     With a court date during Lay low, go to trial when a loss means county time (no floor) and book a spa day
//     on an evening when heat is 20-39 and no floor holds it up.
//   Low profile, high thread count / Sunset: ride the ferry ($15, its own menu) to Bayside Island, walk to the
//     Paloma Resort / Yacht Club door and book the spa day / sunset cruise there.
// Side stories (none start until the side-story skill picks them up):
//   Wait on the tip (Candy): check back with Candy at night once a day has passed.
//   Case the casino: walk into the Tidewater after 8pm, three different nights.
//   The job: wait at the Tidewater past midnight, go in, and pick the three locks (page:lockRun).
//   Find his stash spots (Snorlax): at night, walk to each spot and pick its padlock (page:lockRun).
//   Collect the tabs (Teal): at night, talk each deadbeat into paying (page:lockRun), or fight him (aggressive).
//   Fill the cooler: fish the water with the most species still to catch at this hour (page:fishRun).
// The lock and fishing players here are steady hands (press in the middle of the zone, keep the bar on the
// fish), not the skill bands of tools/sim/agents.
(() => {
  const A = window.__ap;
  if (!A || A.manualOn) return;
  A.manualOn = true;
  const L = (m) => A.L && A.L('manual: ' + m);
  const vis = () => !!modalOpen;
  const close = () => {
    if (vis()) {
      lockModal = false;
      closeModal();
    }
  };
  const bld = (kind, prop) => buildings.find((b) => b.kind === kind && (!prop || b.prop === prop));
  const doorAt = (b) => [b.door.x * T + 8, (b.door.y + 1) * T + 8];
  const onBay = () => S.scene === 'town' && districtAt(S.px, S.py).id === 'bay';
  // wait (game time passes) until the hour is reached; hours past midnight count as 24+
  const waitTill = (h) => {
    const at = () => (hr() < 6 ? hr() + 24 : hr());
    for (let i = 0; i < 400 && at() < h; i++) {
      A.tick(1.4);
      if (vis()) A.dialog();
    }
  };

  // ---------- getting places ----------
  // the ferry is the only way to Bayside Island: walk to the pier and buy a ticket at its menu
  const ferry = (toBay) => {
    if (S.scene !== 'town') {
      try {
        leaveInside();
      } catch (e) {
        S.scene = 'town';
      }
    }
    if (onBay() === toBay) return true;
    const f = FERRY.find((x) => x.at === (toBay ? 'harbor' : 'bay'));
    close();
    A.tp(f.x * T + 8, f.y * T + 8);
    ferryMenu(f);
    const b = A.btn(/Ride the ferry/);
    if (!b) {
      close();
      return false;
    }
    b.click();
    close();
    L('ferry to ' + (toBay ? 'Bayside Island' : 'the Harbor'));
    return onBay() === toBay;
  };
  // walk to a building's door and go in the way pressing E there does (enter(b) in js/world/buildings.js)
  const goIn = (b) => {
    if (!b) return false;
    const [x, y] = doorAt(b);
    if (!ferry(districtAt(x, y).id === 'bay')) return false;
    close();
    A.tp(x, y);
    close();
    enter(b);
    return true;
  };
  const leave = () => {
    close();
    if (S.scene !== 'town')
      try {
        leaveInside();
      } catch (e) {
        S.scene = 'town';
      }
  };

  // ---------- minigame players (run by play.js on the fake clock: pause 'page:<name>') ----------
  let after = null; // what to log once the minigame is over
  const pauseFor = (name, then) => {
    A.wantFight = 'page:' + name;
    after = then;
  };
  const flushAfter = () => {
    if (!after) return;
    const f = after;
    after = null;
    try {
      L(f());
    } catch (e) {
      L('after error ' + e.message);
    }
  };
  // every lock bar that opens until none has shown for about 2 s (the heist chains three)
  A.lockRun = () =>
    new Promise((res) => {
      let gone = 0,
        cool = 0,
        n = 0,
        presses = 0;
      (function f() {
        if (n++ > 6000) return res('timeout');
        const lk = document.getElementById('lk'),
          z = document.getElementById('lkz'),
          m = document.getElementById('lkm');
        // a finished lock only hides the modal, so its bar stays in the page: check the modal is open
        if (!modalOpen || !lk || !z || !m) {
          if (++gone > 120) return res(presses);
          return requestAnimationFrame(f);
        }
        gone = 0;
        const a = parseFloat(z.style.left),
          wd = parseFloat(z.style.width),
          x = parseFloat(m.style.left);
        if (cool > 0) cool--;
        else if (x > a + wd * 0.3 && x < a + wd * 0.7) {
          (lk.onclick || lk.onpointerdown || (() => {}))({ preventDefault() {} });
          presses++;
          cool = 12;
        }
        requestAnimationFrame(f);
      })();
    });
  const species = () => Object.keys(S.stats.species || {}).length;
  // cast, strike on the bite, keep the bar on the fish; up to 8 casts or until energy runs low
  A.fishRun = () =>
    new Promise((res) => {
      const s0 = species();
      let casts = 0,
        idle = 0,
        held = false,
        n = 0;
      const key = (down) => {
        dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { key: ' ', bubbles: true }));
        held = down;
      };
      (function f() {
        if (n++ > 20000 || (!fishing && (casts >= 8 || S.energy < 8 || species() >= 6))) {
          if (held) key(false);
          close();
          return res(species() - s0);
        }
        if (!fishing) {
          if (held) key(false);
          if (vis()) close();
          else if (++idle > 40) {
            idle = 0;
            const i = S.inv.findIndex((s) => s && s.id === 'rod');
            if (i < 0) return res(species() - s0);
            S.hot = i;
            interact();
            casts++;
          }
        } else if (fishing.phase === 'bite') fishPress();
        else if (fishing.phase === 'game') {
          const want = fishing.fy > fishing.bp + fishing.barH / 2;
          if (want !== held) key(want);
        }
        requestAnimationFrame(f);
      })();
    });

  // ---------- side stories ----------
  const SPOTS = { ocean: [10, 41], harbor: [66, 51], river: [147, 1] };
  const catchable = (pool) => {
    const h = hr(),
      night = h >= 19 || h < 6,
      tier = RODS[S.gear.rod || 0].tier,
      got = S.stats.species || {};
    return FISH.filter(
      (f) =>
        f.pool.includes(pool) &&
        !got[f.id] &&
        (!f.night || night) &&
        (!f.day || !night) &&
        (!f.rain || S.rain) &&
        (!f.minLv || lvl('fish') >= f.minLv) &&
        f.diff <= tier,
    ).length;
  };
  let fishedAt = '';
  const fillCooler = () => {
    const h = hr(),
      slot = S.day + (h >= 19 ? 'n' : 'd');
    if (fishedAt === slot || S.energy < 25 || !(h >= 9 || h < 1)) return null;
    fishedAt = slot;
    const pool = Object.keys(SPOTS).sort((a, b) => catchable(b) - catchable(a))[0];
    if (!catchable(pool)) return 'no new species to catch here at this hour';
    // a rod and bait the bot's usual way (A.buy: pays the shop price without the walk to Logan's)
    if (!A.total('rod') && S.dirty + S.clean >= 60) A.buy('rod', 25);
    if (A.fetch('rod') < 1) return 'no rod';
    for (let i = 0; i < 4 && countItem('bait') < 4 && S.dirty + S.clean >= 40; i++) A.buy('bait', ITEMS.bait.p);
    const [x, y] = SPOTS[pool];
    leave();
    A.tp(x * T + 8, y * T + 8);
    close();
    const s0 = species();
    pauseFor('fishRun', () => `Fill the cooler at the ${pool}: ${species() - s0} new, ${species()}/6 species`);
    return 'fishing the ' + pool + ' (' + catchable(pool) + ' species to find)';
  };
  const candyTip = (c) => {
    if (S.day <= (c.tipDay || 0) || !nightH() || A.tipTry === S.day) return null;
    A.tipTry = S.day;
    leave();
    A.tp(41.5 * T, 10 * T + 12); // outside the Seaview Motel, where Candy works
    syncSide();
    const n = npcs.find((x) => x.type === 'side' && x.key === 'candy');
    if (!n) return 'Candy is not out tonight';
    A.tp(n.x - 8, n.y + 4);
    close();
    candyTalk();
    A.dialog();
    return 'checked back with Candy: ' + (c.st >= 3 ? 'Rex is gone' : 'the tip went nowhere, back to Rex');
  };
  const caseCasino = (hz) => {
    if (hz.last === S.day || hr() < 19.3) return null;
    leave();
    const b = bld('casino');
    A.tp(...doorAt(b));
    waitTill(20.05);
    goIn(b);
    leave();
    return 'cased the Tidewater ' + hz.k + '/3';
  };
  const heistJob = (hz) => {
    if (hz.fail === S.day || A.jobTry === S.day || hr() < 20 || S.energy < 20) return null;
    A.jobTry = S.day;
    leave();
    const b = bld('casino');
    A.tp(...doorAt(b));
    waitTill(24.1); // the count room only opens to you between midnight and 2am
    goIn(b);
    const go = A.btn(/^\s*(\d+\.\s*)?Go\s*$/);
    if (!go) {
      leave();
      return 'no way in tonight';
    }
    go.click();
    pauseFor('lockRun', () => 'the Tidewater job: ' + (sq('heist').st >= 5 ? 'clean getaway, +$25,000' : 'alarm, heat ' + Math.round(S.heat)));
    return 'going in for the count room';
  };
  const stashSpots = (q) => {
    const h = hr();
    if (!(h >= 19.5 || h < 1.5)) return null;
    if (!A.spotTry || A.spotTry.day !== S.day) A.spotTry = { day: S.day, n: 0 };
    if (A.spotTry.n++ >= 3) return null; // three tries a night
    const i = DUKE_SPOTS.findIndex((sp, k) => !(q.found || []).includes(k) && (k !== 2 || gateOpen('hill')));
    if (i < 0) return null;
    const sp = DUKE_SPOTS[i];
    leave();
    A.tp(sp.x * T + 8, sp.y * T + 16);
    waitTill(20.05);
    // what pressing E there offers (dukeSpotsInteract in js/life/rival.js)
    let act = null;
    dukeSpotsInteract((x, y, label, fn) => {
      if (Math.hypot(x - (sp.x * T + 8), y - (sp.y * T + 8)) < 2) act = fn;
    });
    if (!act) return 'no stash spot at ' + sp.n;
    close();
    act();
    const f0 = (q.found || []).length;
    pauseFor('lockRun', () => `stash spot ${sp.n}: ${(q.found || []).length > f0 ? 'found' : 'guard spotted me'} (${(q.found || []).length}/3)`);
    return 'picking the padlock at ' + sp.n;
  };
  const tabs = (q) => {
    const h = hr();
    if (!(h >= 19.5 || h < 2.5) || A.tabTry === S.day + ':' + (q.tabs || 0)) return null;
    A.tabTry = S.day + ':' + (q.tabs || 0);
    // Teal works the bar inside the tavern: walk in, wait for the drinkers, and ask about the tabs
    const b = bld('tavern');
    leave();
    A.tp(...doorAt(b));
    waitTill(20.05);
    if (!goIn(b) || S.scene !== 'tavern') {
      leave();
      return 'the tavern is closed';
    }
    close();
    tealMenu();
    const ask = A.btn(/Collect the tabs/);
    if (!ask) {
      leave();
      return 'Teal has nothing about the tabs';
    }
    ask.click();
    const pick = A.cfg.heatStop >= 70 ? /Make it physical/ : /Talk him into it/;
    if (!A.adv(pick)) {
      A.dialog();
      leave();
      return 'no deadbeat to collect from';
    }
    const t0 = q.tabs || 0;
    A.btn(pick).click();
    const done = () => `collected tab ${t0 + 1}: ${(q.tabs || 0) > t0 ? 'paid' : 'not tonight'}`;
    if (/physical/.test(pick.source)) {
      A.wantFight = true; // the bot's real fight
      after = done;
    } else pauseFor('lockRun', done);
    return (/physical/.test(pick.source) ? 'leaning on' : 'talking to') + ' deadbeat ' + (t0 + 1);
  };
  const SIDE_DO = {
    'Wait on the tip': candyTip,
    'Case the casino': caseCasino,
    'The job': heistJob,
    'Find his stash spots': stashSpots,
    'Collect the tabs': tabs,
    'Fill the cooler': fillCooler,
  };
  // side stories under way whose current step is one of these, as [key, step title]
  const sideManual = () => {
    const out = [];
    if (typeof SIDE === 'undefined') return out;
    for (const k in SIDE) {
      const q = S.side[k];
      if (!q || q.st < 0 || !SIDE[k].avail() || q.st >= SIDE[k].steps.length) continue;
      const s = SIDE[k].steps[q.st];
      if (s && s.need === 'manual' && SIDE_DO[s.t]) out.push([k, s.t]);
    }
    return out;
  };
  // for the side-story skill: true while this file works side story k's current step
  A.manualSide = (k) => sideManual().some(([x]) => x === k);

  // ---------- main story ----------
  const spa = () => {
    if (S.flags.spaDay === S.day || S.clean < 380 || !S.unlock.bay || hr() < 9 || hr() >= 22) return null;
    if (!goIn(bld('resort'))) return 'could not get to the resort';
    const b = A.btn(/Spa day/);
    if (!b) {
      leave();
      return 'no spa day on offer';
    }
    b.click();
    leave();
    return 'spa day at the Paloma Resort, heat ' + Math.round(S.heat);
  };
  const MAIN_DO = {
    'Low profile, high thread count': spa,
    Sunset: () => {
      const h = hr();
      if (!S.unlock.bay || h < 16 || h >= 20.3 || S.clean < 630 || drip() < 8 || A.cruiseTry === S.day) return null;
      A.cruiseTry = S.day;
      const b = bld('yacht');
      if (!ferry(true)) return 'missed the ferry';
      A.tp(...doorAt(b));
      waitTill(17.05);
      close();
      enter(b);
      const c = A.btn(/Sunset cruise/);
      if (!c) {
        leave();
        return 'no cruise tonight';
      }
      c.click();
      A.dialog();
      return 'sunset cruise with Jenn, bond ' + Math.round(S.home.love);
    },
    'Lay low': () => {
      // a cool evening only counts if no heat floor holds the heat at 20 or more
      const floor = S.heatFloor && S.day <= S.heatFloor.until ? S.heatFloor.min : 0;
      if (hr() < 18 || S.heat < 20 || S.heat >= 40 || floor >= 20) return null;
      return spa();
    },
  };
  MAIN_DO['Cold case'] = MAIN_DO['Lay low']; // the same "end days under 20 heat", later in the Task Force
  // the steps here that replace the bot's own (shortcut) handler
  const OWN = new Set(['Low profile, high thread count', 'Sunset']);

  const hooks0 = A.hooks;
  A.hooks = () => {
    flushAfter();
    if (A.wantFight) return hooks0();
    const st = A.step(),
      cur = curStep();
    let r = null;
    try {
      r = service();
      if (r) L(r);
      else if (cur && cur.need === 'manual' && MAIN_DO[st]) r = MAIN_DO[st]();
      if (r && !/^community/.test(r)) L(st + ': ' + r);
      if (!r && !A.wantFight)
        for (const [k, t] of sideManual()) {
          r = SIDE_DO[t](S.side[k]);
          if (r) {
            L(SIDE[k].t + ' / ' + t + ': ' + r);
            break;
          }
        }
    } catch (e) {
      L('error in ' + st + ': ' + e.message);
      leave();
    }
    if (r || A.wantFight || OWN.has(st)) return r;
    return hooks0();
  };

  // Lay low: a guilty plea means 7 days with heat held at 20, which no cool day can beat. Go to trial when losing
  // only means county time (severity 4+, no heat floor), and otherwise ask for community service (the floor is
  // 15 for 5 days, and the bags get done below).
  const court0 = A.court;
  A.court = () => {
    const c = A.cfg,
      btn0 = A.btn,
      C = S.case;
    const ll = /^(Lay low|Cold case)$/.test(A.step()) && C && !C.heard && S.day >= C.day;
    const trial = ll && C.sev >= 4 && c.heatStop < 70;
    if (trial) A.cfg = Object.assign({}, c, { heatStop: 70 }); // the bot's own court code goes to trial at 70+
    else if (ll) A.btn = (re) => (/Plead guilty/.test(re.source) && btn0(/ask for community service/)) || btn0(re);
    try {
      court0();
    } finally {
      A.cfg = c;
      A.btn = btn0;
    }
    if (ll && A.did && A.did.court) L('Lay low: ' + (trial ? 'went to trial' : 'asked for community service') + ' (' + A.did.court + ')');
  };
  // community service: bag the trash in the Fifth Street park before it is due (skipping it means a warrant and
  // a week of heat at 40 or more)
  const service = () => {
    const c = S.cserv,
      h = hr();
    if (!c || h < 8 || h >= 19 || S.energy < 12) return null;
    let n = 0;
    c.spots.forEach((p, i) => {
      if (!p || !S.cserv || S.energy < 6) return;
      leave();
      A.tp(p[0] * T + 8, p[1] * T + 12);
      close();
      let act = null;
      serviceInteract((x, y, label, fn) => {
        if (Math.hypot(x - (p[0] * T + 8), y - (p[1] * T + 10)) < 2) act = fn;
      });
      if (act) {
        act();
        n++;
      }
    });
    return n ? 'community service: bagged ' + n + (S.cserv ? ', ' + S.cserv.done + '/' + S.cserv.need : ', done') : null;
  };

  // family outings: walk home to the front door before asking Jenn for today's plan
  const outing0 = A.outingStart;
  A.outingStart = () => {
    const hs = homeScene(),
      b = hs === 'home' ? bld('home') : bld('prop', hs);
    if (b && S.scene === 'town') {
      close();
      if (ferry(false)) A.tp(...doorAt(b));
    }
    return outing0();
  };
})();
