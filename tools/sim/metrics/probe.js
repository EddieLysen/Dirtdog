'use strict';
// The in-game half of the metrics: plain browser code that recorder.js evals into the game's own
// global scope through the harness's ev(). It wraps game functions from the outside (the game files
// are never edited) and queues what it sees on window.__simM for the Node side to drain.
//
//   window.__simM.q      discrete events (story, arrest, raid, overdose, fight, case, fine, buy...)
//   window.__simM.days   one row per game day, taken just before endDay() runs
//   window.__simM.ring   the last 500 events and bot actions, for stall dumps
//
// Kept to ES2019 and no Node APIs, because it runs inside the page.
(() => {
  if (window.__simM) return;
  const RING = 500;
  const M = (window.__simM = { q: [], days: [], ring: [], wrapped: [], missing: [], day: null });
  const r0 = (n) => Math.round(n || 0);
  const ring = (e) => {
    M.ring.push(e);
    if (M.ring.length > RING) M.ring.shift();
  };
  const push = (t, data) => {
    const e = Object.assign({ t, d: S.day, m: r0(S.min) }, data);
    M.q.push(e);
    ring(e);
    return e;
  };
  M.push = push;
  // a bot action, from the driver: only goes in the ring (the stall dump), not the event log
  M.act = (a) => ring({ t: 'act', d: S.day, m: r0(S.min), a: String(a).slice(0, 200) });
  const fresh = () => ({ led: {}, got: {}, sold: 0, toastsBad: 0 });
  M.day = fresh();

  // Replace a global function with a wrapper. Works because the game's scripts are classic scripts:
  // a top-level function declaration is a writable property of window, and callers look it up there.
  const wrap = (name, fn) => {
    const orig = window[name];
    if (typeof orig !== 'function') return M.missing.push(name);
    window[name] = function () {
      return fn(orig, this, Array.prototype.slice.call(arguments));
    };
    M.wrapped.push(name);
  };
  const stepName = () => {
    const c = STORY[S.story.ch];
    const s = c && c.steps[S.story.st];
    return s ? s.t : null;
  };
  const skillLv = (k) => {
    try {
      return lvl(k);
    } catch (e) {
      return 0;
    }
  };
  const safe = (f, d) => {
    try {
      return f();
    } catch (e) {
      return d;
    }
  };

  // story progress
  wrap('storyAdvance', (o, me, a) => {
    const ch = S.story.ch,
      st = S.story.st,
      step = stepName();
    const r = o.apply(me, a);
    push('story', { ch: ch + 1, st, step, next: stepName(), nch: S.story.ch + 1 });
    return r;
  });
  // money in and out, as the game itself books it in the day's ledger (sales, rent, fines...)
  wrap('led', (o, me, a) => {
    const k = String(a[0]),
      n = r0(a[1]);
    if (n) M.day.led[k] = (M.day.led[k] || 0) + n;
    return o.apply(me, a);
  });
  // anything spent through pay(), which the ledger may not book
  wrap('pay', (o, me, a) => {
    const ok = o.apply(me, a);
    if (ok && a[0] > 0) M.day.led._pay = (M.day.led._pay || 0) - r0(a[0]);
    return ok;
  });
  // items that land in the backpack (not stash moves)
  wrap('addItem', (o, me, a) => {
    const before = a[2] === undefined || a[2] === S.inv ? countItem(a[0]) : null;
    const r = o.apply(me, a);
    if (before !== null) {
      const got = countItem(a[0]) - before;
      if (got > 0) M.day.got[a[0]] = (M.day.got[a[0]] || 0) + got;
    }
    return r;
  });
  wrap('sell', (o, me, a) => {
    const r = o.apply(me, a);
    M.day.sold++;
    return r;
  });
  // arrests
  wrap('bust0', (o, me, a) => {
    const dirty = S.dirty,
      clean = S.clean,
      heat = S.heat;
    const r = o.apply(me, a);
    push('arrest', {
      heat: r0(heat),
      lostDirty: r0(dirty - S.dirty),
      lostClean: r0(clean - S.clean),
      sev: S.case && S.case.sev,
    });
    return r;
  });
  // court
  wrap('courtCase', (o, me, a) => {
    const r = o.apply(me, a);
    if (S.case) push('case', { sev: S.case.sev, due: S.case.day, record: S.record || 0 });
    return r;
  });
  wrap('payFine', (o, me, a) => {
    push('fine', { n: r0(a[0]) });
    return o.apply(me, a);
  });
  wrap('courtSkip', (o, me, a) => {
    push('court', { what: 'skipped', sev: S.case && S.case.sev });
    return o.apply(me, a);
  });
  // shop purchases that go through buyOne (weapons, gear)
  wrap('buyOne', (o, me, a) => {
    const owned = safe(() => countOwned(a[0]), 0);
    const r = o.apply(me, a);
    if (safe(() => countOwned(a[0]), 0) > owned) push('buy', { what: a[0], cost: r0(a[1]) });
    return r;
  });
  // an overdose in front of you: died, saved with Narcan, or walked away from
  wrap('odEvent', (o, me, a) => {
    const d0 = S.stats.odDeaths || 0,
      s0 = S.stats.odSaved || 0;
    const r = o.apply(me, a);
    push('overdose', {
      product: a[1],
      died: (S.stats.odDeaths || 0) > d0,
      saved: (S.stats.odSaved || 0) > s0,
    });
    return r;
  });
  // raids and other bad news only show up as toasts
  wrap('toast', (o, me, a) => {
    const msg = String(a[0] || '');
    if (/raided/i.test(msg)) push('raid', { msg: msg.slice(0, 160) });
    if (a[1] === 'bad') M.day.toastsBad++;
    return o.apply(me, a);
  });

  // Counters and possessions are diffed instead of hooked, so nothing is missed whichever
  // code path changed them. Cheap enough to run every few updates.
  const STATS = {
    fightsWon: 'fight',
    fightsLost: 'fight',
    escapes: 'escape',
  };
  const snap = () => ({
    stats: Object.keys(STATS).reduce((o, k) => ((o[k] = (S.stats && S.stats[k]) || 0), o), {}),
    props: Object.keys(S.props || {}).filter((k) => S.props[k]),
    wear: JSON.stringify(S.wear || {}),
    pots: S.potsOwned || 0,
    record: S.record || 0,
    heard: !!(S.case && S.case.heard),
  });
  let prev = null;
  M.scan = () => {
    const now = snap();
    if (prev) {
      for (const k in STATS)
        if (now.stats[k] > prev.stats[k]) {
          const t = STATS[k];
          if (t === 'fight') push('fight', { won: k === 'fightsWon' });
          else push(t, {});
        }
      for (const p of now.props)
        if (prev.props.indexOf(p) < 0)
          push('buy', { what: 'prop:' + p, cost: safe(() => PROPS[p].cost, null) });
      if (now.wear !== prev.wear) push('buy', { what: 'wear', drip: safe(drip, null) });
      if (now.pots > prev.pots) push('buy', { what: 'pot', n: now.pots - prev.pots });
      if (now.record !== prev.record || (now.heard && !prev.heard))
        push('court', { what: 'heard', record: now.record });
    }
    prev = now;
  };
  M.scan();
  let n = 0;
  wrap('update', (o, me, a) => {
    const r = o.apply(me, a);
    if (++n % 8 === 0) M.scan();
    return r;
  });

  // one row per day, taken before endDay() runs (it clears the day's ledger and rolls the clock)
  M.row = (where) => {
    M.scan();
    const inc = {},
      exp = {};
    let revenue = 0,
      spend = 0;
    for (const k in M.day.led) {
      const v = M.day.led[k];
      if (v > 0) {
        inc[k] = v;
        revenue += v;
      } else {
        exp[k] = -v;
        spend -= v;
      }
    }
    const skills = {};
    for (const k of ['grow', 'hustle', 'chem', 'fish', 'player', 'cook'])
      if (typeof SKILLS === 'undefined' || SKILLS[k]) skills[k] = skillLv(k);
    return {
      day: S.day,
      where: where || null,
      ch: S.story.ch + 1,
      st: S.story.st,
      step: stepName(),
      dirty: r0(S.dirty),
      clean: r0(S.clean),
      cash: r0(S.dirty + S.clean),
      net: safe(() => r0(netWorth()), null),
      heat: r0(S.heat),
      rep: r0(S.rep),
      cred: S.cred || 0,
      energy: r0(S.energy),
      drip: safe(drip, null),
      rank: safe(rankIdx, null),
      skills,
      record: S.record || 0,
      caseOpen: !!(S.case && !S.case.heard),
      props: Object.keys(S.props || {}).filter((k) => S.props[k]),
      revenue,
      spend,
      inc,
      exp,
      got: M.day.got,
      sold: M.day.sold,
      toastsBad: M.day.toastsBad,
      ending: (S.flags && S.flags.ending) || null,
    };
  };
  wrap('endDay', (o, me, a) => {
    M.days.push(M.row(a[0]));
    M.day = fresh();
    return o.apply(me, a);
  });
  M.drain = () => {
    const out = { q: M.q, days: M.days };
    M.q = [];
    M.days = [];
    return JSON.stringify(out);
  };
})();
