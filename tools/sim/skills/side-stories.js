'use strict';
// Planner skill: side stories (SIDE, js/systems/side-stories.js and side-story-steps.js) and contact stories
// (CST, js/systems/story-threads.js). They run beside the main story, so this skill only steps in when the
// bot's own hook found nothing to do for the main story, does at most a few errands a day, and never spends
// money the main step is saving for. It picks each story up when it is offered and works its steps by
// `need`:
//   talk      walk to the person (a contact, a side-story stranger, Nathan at home) and talk, pressing the
//             choices the scene offers (hand-ins, payments, the final pick)
//   carry     buy the item where the game sells it (Logan's, Boone's, Sly's, Sal), right before a hand-in, or
//             once the bot has enough of the product a step wants, keep that much out of its sales
//   cash      pay from what the bot has, only with the main story's savings target covered
//   win       fight the side-story crews and bosses (handed to the runner's fight agent), play the trim lock
//             game in the page
//   harvest   fish: hand the runner a fishing trip; plants: the bot harvests anyway
//   manual    left to tools/sim/skills/manual-steps.js (Wait on the tip, Case the casino, The job, Fill the
//             cooler)
// Day rows get `side` (each started story's step, "done" when finished) and `sideDid` (today's errands).
// window.__ap.sideLog keeps the day each story was picked up and finished. Set __ap.sideOff = true to switch
// the skill off in a run.
//
// Shortcuts (beyond the bot's own): entering home is S.scene = homeScene() as the bot's dinner does; product
// kept for a hand-in sits in the alley stash while the bot sells; the trim lock game is played here by running
// its frame callback at a steady 16 ms instead of waiting for the browser loop.
(() => {
  const A = window.__ap;
  if (!A || A.sideOn) return;
  A.sideOn = true;
  const L = (m) => A.L && A.L('side: ' + m);
  const vis = () => typeof modalOpen !== 'undefined' && modalOpen;
  const wealth = () => S.dirty + S.clean;
  // Errands a day at most, so the main story keeps most of the day: none while the main step is saving up
  // (a step that asks for money), two otherwise. Walking across town for a story costs about an hour.
  const perDay = () => (A.shortfall && A.shortfall() > 0 ? 0 : 2);
  // a fight worth walking to: the game's own odds (fightOdds, js/systems/crime.js), with a bolder line for the
  // aggressive persona
  const fightOk = (diff) => S.energy >= 40 && fightOdds(diff).c >= (A.cfg.heatStop >= 70 ? 0.35 : 0.45);
  A.sideLog = A.sideLog || {};
  let did = [],
    tries = {};
  const wait = {}; // story step -> day to try again after an errand that changed nothing

  // ---------- what is open ----------
  // [{ id, kind: 'side'|'cst', k, st, s }] for every story with a step to work right now
  const open = () => {
    const out = [];
    for (const k of SKEYS2) {
      if (!SIDE[k].avail() || sideDoneK(k)) continue;
      const st = Math.max(0, sq(k).st);
      out.push({ id: k, kind: 'side', k, st, s: SIDE[k].steps[st] });
    }
    for (const k of CST_KEYS) {
      if (!cstWants(k)) continue;
      const i = cstStep(k),
        s = CST[k].steps[i];
      // the contact says "come back tomorrow" between scenes
      if (i > 0 && cst().day === S.day && !s.give) continue;
      out.push({ id: 'c:' + k, kind: 'cst', k, st: i, s });
    }
    return out;
  };
  const list = (v) => (Array.isArray(v) && Array.isArray(v[0]) ? v : v ? [v] : []);
  // money a side story may spend: what is left above the main step's savings target, plus a cushion
  const target = () => {
    const g = A.goalMoney && A.goalMoney();
    return g ? g.clean || g.cash || 0 : 0;
  };
  const spare = () => wealth() - target() - 1000;

  // ---------- moving and talking ----------
  const npcOf = (id) =>
    npcs.find((n) => n.type === 'contact' && n.id === id) || npcs.find((n) => n.type === 'side' && n.key === id);
  const walkTo = (n) => {
    if (vis()) closeModal();
    A.tp(n.x - 8, n.y + 4);
    if (vis()) A.dialog(); // a cop or a mugger on the way
    S.px = n.x - 8;
    S.py = n.y + 4;
  };
  const door = (kind) => {
    const b = buildings.find((x) => x.kind === kind && x.door);
    return b ? { x: b.door.x * T + 16, y: (b.door.y + 1) * T + 4 } : null;
  };
  // button labels carry a key number in front ("1. Fight", "2Not yet")
  const label = (b) => b.textContent.trim().replace(/^\d+\.?\s*/, '');
  const btn = (re) => [...document.querySelectorAll('#foot button, #modal button')].find((b) => !b.disabled && re.test(label(b)));
  const esc = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // The trim lock game, played here: run its frame callback at 16 ms steps and press while the marker is in
  // the middle of the gold zone (the same rule as the runner's pickpocket agent).
  let frames = null;
  const raf0 = window.requestAnimationFrame;
  const capture = () => {
    frames = [];
    window.requestAnimationFrame = (cb) => (frames.push(cb), frames.length);
  };
  const release = () => {
    window.requestAnimationFrame = raf0;
    const q = frames || [];
    frames = null;
    for (const cb of q) raf0(cb);
  };
  const playLock = () => {
    let t = performance.now(),
      cool = 0;
    for (let f = 0; f < 4000; f++) {
      const lk = document.getElementById('lk'),
        z = document.getElementById('lkz'),
        m = document.getElementById('lkm');
      if (!lk || !z || !m) break;
      const q = frames.splice(0);
      t += 16;
      for (const cb of q) cb(t);
      const a = parseFloat(z.style.left),
        wd = parseFloat(z.style.width),
        x = parseFloat(m.style.left);
      if (cool > 0) cool--;
      else if (x > a + wd * 0.3 && x < a + wd * 0.7) {
        lk.onclick && lk.onclick();
        cool = 12;
      }
      // a finished lock closes on a timer: let the game clock run
      if (f % 20 === 19) A.tick(0.1);
    }
    A.tick(0.5);
  };

  // Click through a conversation. prefer: regexes for the choice to take, in order. Returns 'fight' or 'hold'
  // when it handed a minigame to the runner.
  const converse = (prefer = []) => {
    for (let n = 0; n < 24 && vis(); n++) {
      if (document.getElementById('lk')) {
        playLock();
        continue;
      }
      if (document.getElementById('hgz')) return (A.wantFight = 'hold');
      const f = btn(/^Fight \(/);
      if (f) {
        // a fight the game calls very tough (or tough, for a careful player) can wait until the bot is stronger
        if (/very tough/.test(label(f)) || (/\(tough/.test(label(f)) && A.cfg.heatStop < 45)) {
          const w = btn(/^Walk away|^Leave|^Run/);
          if (w) w.click();
          if (vis()) closeModal();
          return 'too tough: ' + label(f);
        }
        return (A.wantFight = true);
      }
      const b = prefer.map(btn).find(Boolean) || btn(/Got it|Next|Continue|^OK|Close/i);
      if (!b) {
        A.sideStuck = [...document.querySelectorAll('#foot button, #modal button')].map(
          (x) => label(x) + (x.disabled ? ' (off)' : ''),
        );
        L('left a menu: ' + A.sideStuck.join(' / '));
        break;
      }
      b.click();
    }
    if (vis()) closeModal();
    return null;
  };

  // Talk to someone about a story. Returns what happened, or null if they are not around.
  const talkTo = (id, prefer) => {
    if (id === 'nathan' || id === 'jenn') {
      const d = !S.flags.movedIn && door('home');
      if (d) A.tp(d.x, d.y);
      if (vis()) closeModal();
      const px = S.px,
        py = S.py;
      S.scene = homeScene();
      capture();
      let r;
      try {
        familyMenu(id);
        r = converse(prefer);
      } finally {
        release();
      }
      if (r !== 'hold') {
        S.scene = 'town';
        S.px = px;
        S.py = py;
      }
      return r || 'talked';
    }
    const n = npcOf(id);
    if (!n) return null;
    walkTo(n);
    capture();
    try {
      interact();
      return converse(prefer) || 'talked';
    } finally {
      release();
    }
  };

  // ---------- items ----------
  // where the game sells what a step asks you to carry: [door kind, menu, $, Cred]
  const SHOPS = {
    parts: ['pawn', () => pawnMenu(), 600, 0],
    poster: ['rico', () => booneMenu(), 20, 0],
    fert: ['rico', () => booneMenu(), 12, 0],
    lockpick: ['fence', () => slyMenu(), 0, 2],
  };
  const buy = (id, n) => {
    const sh = SHOPS[id];
    if (!sh) return 'skip';
    const [kind, menu, cost, cred] = sh;
    // the bot's backpack tidying moves tools to the alley stash, and the shops sell only one of each
    if (A.total(id) > countItem(id)) A.fetch(id);
    const want = n - countItem(id);
    if (want <= 0) return true;
    if (spare() < cost * want || S.cred < cred * want || !A.room()) return 'skip';
    const d = door(kind);
    if (d) A.tp(d.x, d.y);
    if (vis()) closeModal();
    for (let i = 0; i < want; i++) {
      menu();
      const card = [...document.querySelectorAll('#body button.sc')].find(
        (b) => !b.disabled && b.querySelector('b') && b.querySelector('b').textContent === ITEMS[id].name,
      );
      if (!card) {
        L(`no ${ITEMS[id].name} card: ` + [...document.querySelectorAll('#body button.sc b')].map((b) => b.textContent).join(', '));
        break;
      }
      card.click();
    }
    if (vis()) closeModal();
    L(`bought ${countItem(id)} ${ITEMS[id].name}`);
    return countItem(id) >= n;
  };
  // product a step wants handed in: keep it out of the bot's sales
  const keep = () => {
    const out = {};
    for (const o of open())
      if (o.s && typeof o.s.need === 'object')
        for (const [id, n] of list(o.s.need.carry)) if (/^(bag_|hd_|l_)/.test(id)) out[id] = Math.max(out[id] || 0, n);
    return out;
  };
  const sell0 = A.sell;
  A.sell = (max, want) => {
    if (A.sideOff) return sell0(max, want);
    const k = keep(),
      held = [];
    // only once the bot has enough for the hand-in: holding product back for days costs the early game more
    // than the story gives
    for (const id in k) {
      const n = countItem(id);
      if (n >= k[id] && removeItem(id, k[id])) held.push([id, k[id]]);
    }
    try {
      return sell0(max, want);
    } finally {
      for (const [id, n] of held) {
        const left = addItem(id, n);
        if (left > 0) addItem(id, left, S.chests.alley, 36);
      }
    }
  };
  // ---------- one errand ----------
  const pickFor = (o) => {
    // the final choice of a contact story: the soft option, unless this persona plays fast and loose
    const ps = o.kind === 'cst' && o.s.pick ? o.s.pick.map((c) => c.l) : [];
    if (A.cfg.heatStop >= 70) ps.reverse();
    return ps.map((l) => new RegExp('^' + esc(l)));
  };
  const errand = (o) => {
    const s = o.s,
      nd = s && typeof s.need === 'object' ? s.need : null;
    if (!nd) return null; // 'manual': manual-steps.js
    const key = o.id + ':' + o.st;
    if ((tries[key] || 0) >= 2 || (wait[key] || 0) > S.day) return null;
    // Don't pick up a story the bot can't finish: a later 'manual' step needs manual-steps.js
    // (window.__ap.manualSide). Half-done stories can cost: Nicky Snorlax wrecks plants and calls in tips
    // every night until he is dealt with. Candy's manual step is only on the tip path, which this skill avoids.
    if (o.kind === 'side' && o.st === 0 && o.k !== 'candy' && typeof A.manualSide !== 'function')
      if (SIDE[o.k].steps.some((x) => x.need === 'manual')) return null;
    const h = hr();
    // ---- the hand-made stories in side-stories.js ----
    if (o.kind === 'side' && !SIDE[o.k].gen) {
      if (o.k === 'candy') {
        if (!nightH()) return null;
        if (o.st === 1) {
          // Rex: pay him off when rich, otherwise fight (tipping the police is the manual wait step)
          const pay = spare() >= 2000 + 1500;
          if (!pay && !fightOk(0.35)) return null;
          return talkTo('rex', [pay ? /^Pay \$2,000/ : /^Fight him/]);
        }
        return talkTo('candy');
      }
      if (o.k === 'vipers') {
        if (o.st === 1) {
          if (!fightOk(0.22)) return null;
          const v = npcs.find((n) => n.type === 'side' && /^viper/.test(n.key));
          return v ? talkTo(v.key) : null;
        }
        if (o.st === 2) return (h >= 22 || h < 2) && fightOk(0.45) ? talkTo('kane') : null;
        return talkTo('dre');
      }
      if (o.k === 'heist') {
        if (o.st === 1) {
          const b = buy('lockpick', 1);
          if (b !== true) return b === false ? 'could not buy lockpick' : null;
          if (!countItem('uniform') && spare() < 500) return null;
          return talkTo('sal', [/^Buy uniform/]);
        }
        if (o.st === 3) return spare() >= 1000 ? talkTo('coop', [/^Pay \$1,000/]) : null;
        if (o.st === 0) return talkTo('sal');
        return null;
      }
    }
    // ---- everything else, by need ----
    if (nd.harvest && list(nd.harvest).some(([w]) => w === 'fish')) {
      // a fishing trip takes hours of the day: only once the hustle makes $400 a day
      if (S.energy < 25 || h >= 19 || (A.income && A.income() < 400)) return null;
      return (A.wantFight = 'sidefish');
    }
    if (s.when && !s.when()) return null;
    // money handed over
    if (nd.cash || nd.clean) {
      const amt = nd.clean || nd.cash;
      const g = A.goalMoney && A.goalMoney();
      const cleanSpare = S.clean - ((g && g.clean) || 0) - 1000;
      if ((nd.clean ? Math.min(spare(), cleanSpare) : spare()) < amt) return null;
    }
    // things to carry: buy them now, or wait for the product to be grown
    for (const [id, n] of list(nd.carry)) {
      if (A.total(id) >= n) A.fetch(id);
      if (countItem(id) >= n) continue;
      const b = buy(id, n);
      if (b !== true) return b === false ? 'could not buy ' + id : null;
    }
    if (!nd.talk) return null;
    const prefer = [/^Hand over/, /^Pay \$/].concat(pickFor(o));
    return talkTo(nd.talk, prefer);
  };

  const errands = () => {
    if (A.sideOff || did.length >= perDay() || vis() || A.wantFight || S.scene !== 'town') return;
    for (const o of open()) {
      if (A.wantFight || vis()) break;
      const before = o.kind === 'side' ? sq(o.k).st : cstStep(o.k);
      let r;
      try {
        r = errand(o);
      } catch (e) {
        L('error ' + o.id + ': ' + e.message);
        r = 'error';
      }
      if (!r) continue;
      const key = o.id + ':' + o.st;
      tries[key] = (tries[key] || 0) + 1;
      const after = o.kind === 'side' ? sq(o.k).st : cstStep(o.k);
      // nothing changed and no minigame started: try again tomorrow, or in three days after a fight that
      // looked too tough
      if (after === before && !A.wantFight) wait[key] = S.day + (/^too tough/.test(r) ? 3 : 1);
      const what = `${o.id} "${o.s ? o.s.t : '?'}": ${r}${after !== before ? ' -> step ' + after : ''}`;
      did.push(what);
      L(what);
      return; // one errand per hook
    }
  };

  // ---------- fishing trips for a story, through the runner's outing pause ----------
  const outStart0 = A.outingStart,
    outEnd0 = A.outingEnd;
  A.outingStart = () => (A.sideFishing ? true : outStart0());
  A.outingEnd = () => {
    if (A.sideFishing) {
      A.sideFishing = false;
      return stt('famOutings');
    }
    return outEnd0();
  };

  // ---------- daily hooks ----------
  const hooks0 = A.hooks;
  A.hooks = () => {
    const r = hooks0();
    if (!r && !A.wantFight) errands();
    if (A.wantFight === 'sidefish') A.sideFishing = true;
    return r;
  };
  const morning0 = A.morning;
  A.morning = () => {
    did = [];
    tries = {};
    // stay up for Kane (10pm to 2am) on a day the bot would take the fight; every late night out with cash
    // risks a mugging, so only then. Candy and Rex are around from 8pm, before any persona's bedtime.
    const base = A.cfg._base || A.cfg;
    A.cfg = base;
    if (!A.sideOff && base.bed < 23 && open().some((o) => o.k === 'vipers' && o.st === 2) && fightOk(0.45))
      A.cfg = Object.assign({}, base, { bed: 23, _base: base });
    return morning0();
  };
  const day0 = A.day;
  A.day = (resume) => {
    const rec = day0(resume);
    if (rec && !rec.pause) {
      const side = {};
      const note = (id, st, done) => {
        const g = (A.sideLog[id] = A.sideLog[id] || {});
        if (st > 0 && g.start == null) g.start = S.day;
        if (done && g.done == null) g.done = S.day;
        if (st > 0 || done) side[id] = done ? 'done' : st;
      };
      for (const k of SKEYS2) note(k, Math.max(0, sq(k).st), sideDoneK(k));
      for (const k of CST_KEYS) note('c:' + k, cstStep(k) || (cst().active === k ? 0.5 : 0), cstDone(k));
      rec.side = side;
      rec.sideDid = did.slice();
    }
    return rec;
  };
})();
