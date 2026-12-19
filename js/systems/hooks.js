'use strict';
// ---------- hooks: achievements, crates and rarity, daily big score, payday, mastery ----------
const RAR = {
  common: { n: 'Common', c: '#b8b0a0' },
  rare: { n: 'Rare', c: '#4aa8ff' },
  epic: { n: 'Epic', c: '#b06aff' },
  legendary: { n: 'Legendary', c: '#ffb020' },
};
// Loot trinkets, on a ladder: Rare is a small edge, Epic is +15% XP in one skill, Legendary changes your whole game.
const NEWT = {
  t_shears: { name: 'Golden Shears', rar: 'epic', d: '+15% Grower XP.', fx: { xp_grow: 0.15 } },
  t_clip: {
    name: 'Diamond Money Clip',
    rar: 'legendary',
    d: 'All product sells for 10% more.',
    fx: { price: 0.1 },
  },
  t_brass: { name: 'Lucky Brass', rar: 'rare', d: '+5% odds in every fight.', fx: { fight: 0.05 } },
  t_mlure: { name: "Mermaid's Lure", rar: 'epic', d: '+15% Angler XP.', fx: { xp_fish: 0.15 } },
  t_dice: { name: 'Loaded Dice', rar: 'epic', d: '+15% Player XP.', fx: { xp_player: 0.15 } },
  t_skel: { name: 'Skeleton Key', rar: 'epic', d: '+15% Thief XP.', fx: { xp_thief: 0.15 } },
  t_beaker: { name: 'Cracked Beaker', rar: 'epic', d: '+15% Chemist XP.', fx: { xp_chem: 0.15 } },
  t_paw: {
    name: 'Paw Print Charm',
    rar: 'rare',
    d: '+10% Hustler XP. Your dog approves.',
    fx: { xp_hustle: 0.1 },
  },
  t_wings: {
    name: "Rook's Wings",
    rar: 'legendary',
    d: '+12% fight odds and +8% sale prices.',
    fx: { fight: 0.12, price: 0.08 },
  },
  t_halo: { name: 'Halo Pin', rar: 'legendary', d: 'Heat cools 50% faster.', fx: { heat: 0.5 } },
  t_crown: { name: 'Paper Crown', rar: 'legendary', d: '+12% XP in every skill.', fx: { xp: 0.12 } },
};
for (const k in NEWT) {
  TRINKETS[k] = { name: NEWT[k].name, d: NEWT[k].d, src: `${RAR[NEWT[k].rar].n} loot`, rar: NEWT[k].rar };
  ITEMS[k] = {
    name: NEWT[k].name,
    type: 'trinket',
    desc: NEWT[k].d + ' Equip it in your wardrobe (C).',
    p: 0,
  };
}
function trFx(k) {
  let v = 0;
  if (!S || !S.trink) return 0;
  for (const t of S.trink) if (t && NEWT[t] && NEWT[t].fx[k]) v += NEWT[t].fx[k];
  return v;
}
// mastery: XP past level 9 keeps paying
const masteryStars = (k) =>
  rawLvl(k) >= 9 ? Math.min(20, Math.floor(Math.max(0, (S.xp[k] || 0) - 3000) / 1500)) : 0;
const masteryTotal = () => Object.keys(SKILLS).reduce((a, k) => a + masteryStars(k), 0);
const masteryPrice = () => Math.min(0.3, masteryTotal() * 0.01);
// crates
function giveCrate(r, why) {
  crState();
  S.crates[r]++;
  toast(`${RAR[r].n} crate! ${why || ''} Open it in Journal → Crates (J).`, 'lvl');
}
const CRATE_ODDS = {
  common: [60, 28, 10, 2],
  rare: [30, 45, 20, 5],
  epic: [0, 50, 40, 10],
  legendary: [0, 0, 0, 100],
};
// achievements
const sumObj = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
const ACH = [
  {
    id: 'grow',
    n: 'Green Thumb',
    d: 'Harvest plants',
    v: () => stt('harvested'),
    t: [10, 100, 500],
    rw: ['common', 'rare', 't_shears'],
  },
  {
    id: 'sell',
    n: 'Corner Office',
    d: 'Sell product',
    v: () => stt('sold'),
    t: [25, 250, 2000],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'fish',
    n: 'Salt in the Veins',
    d: 'Catch fish',
    v: () => stt('fished'),
    t: [10, 100, 400],
    rw: ['common', 'rare', 't_mlure'],
  },
  {
    id: 'species',
    n: 'Field Guide',
    d: 'Catch different species',
    v: () => Object.keys(S.stats.species || {}).length,
    t: [5, 15, 30],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'cook',
    n: 'Lab Rat',
    d: 'Cook batches',
    v: () => sumObj(S.stats.madeBy),
    t: [5, 50, 200],
    rw: ['common', 'rare', 't_beaker'],
  },
  {
    id: 'perfect',
    n: 'Steady Hands',
    d: 'Perfect cooks',
    v: () => stt('perfectCooks'),
    t: [3, 25, 100],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'launder',
    n: 'Spin Cycle',
    d: 'Launder dirty money',
    v: () => stt('laundered'),
    t: [5000, 100000, 1000000],
    rw: ['common', 'rare', 't_clip'],
  },
  {
    id: 'quests',
    n: 'Odd Jobs',
    d: 'Finish quest board jobs',
    v: () => stt('quests'),
    t: [5, 40, 150],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'fights',
    n: 'Hands Up',
    d: 'Win fights',
    v: () => stt('fightsWon'),
    t: [5, 40, 150],
    rw: ['common', 't_brass', 'epic'],
  },
  {
    id: 'pit',
    n: 'King of the Pit',
    d: 'Reach Pit rank',
    v: () => (S.pit && S.pit.best) || 0,
    t: [3, 6, 10],
    rw: ['rare', 'epic', 't_wings'],
  },
  {
    id: 'picks',
    n: 'Light Fingers',
    d: 'Pick pockets',
    v: () => stt('picks'),
    t: [10, 75, 300],
    rw: ['common', 'rare', 't_skel'],
  },
  {
    id: 'casino',
    n: 'House Money',
    d: 'Hit slot jackpots',
    v: () => stt('jackpots'),
    t: [1, 5, 20],
    rw: ['common', 't_dice', 'epic'],
  },
  {
    id: 'stocks',
    n: 'Wolf of Fifth Street',
    d: 'Stock market profit',
    v: () => Math.max(0, Math.round(stt('stockGain'))),
    t: [1000, 25000, 250000],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'runs',
    n: 'Low and Fast',
    d: 'Smuggling runs with Rook',
    v: () => stt('runs'),
    t: [3, 20, 60],
    rw: ['rare', 'epic', 'legendary'],
  },
  {
    id: 'props',
    n: 'Landlord',
    d: 'Own properties',
    v: () => Object.values(S.props || {}).filter(Boolean).length,
    t: [1, 3, 6],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'cars',
    n: 'Gearhead',
    d: 'Own cars',
    v: () => (S.garage || []).length,
    t: [1, 3, 6],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'crew',
    n: 'Payroll',
    d: 'Crew members hired at once',
    v: () => (S.crew || []).length,
    t: [1, 3, 5],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'family',
    n: 'Family First',
    d: 'Family outings',
    v: () => stt('famOutings'),
    t: [3, 20, 60],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'pets',
    n: 'Pack Leader',
    d: 'Pets adopted',
    v: () => (S.pets || []).length,
    t: [1, 3, 6],
    rw: ['common', 't_paw', 'epic'],
  },
  {
    id: 'finds',
    n: 'Good Nose',
    d: 'Things your dog dug up',
    v: () => stt('petFinds'),
    t: [5, 40, 150],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'pool',
    n: 'Cue Ball',
    d: "Pool racks won at Teal's",
    v: () => stt('poolWins'),
    t: [3, 25, 100],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'darts',
    n: 'Bullseye',
    d: 'Best darts score',
    v: () => stt('dartsBest'),
    t: [75, 110, 150],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'arcade',
    n: 'High Score',
    d: 'Best arcade score (either game)',
    v: () => Math.max(stt('swarmBest'), stt('mazeBest')),
    t: [2000, 10000, 40000],
    rw: ['common', 'rare', 'epic'],
  },
  {
    id: 'streak',
    n: 'Every Single Day',
    d: 'Big score streak',
    v: () => S.bsBest || 0,
    t: [3, 7, 21],
    rw: ['rare', 'epic', 'legendary'],
  },
  {
    id: 'crates',
    n: 'Unboxer',
    d: 'Crates opened',
    v: () => stt('crates'),
    t: [5, 25, 100],
    rw: ['rare', 'epic', 'legendary'],
  },
  {
    id: 'story',
    n: 'Gutter to Glory',
    d: 'Chapters finished',
    v: () => Math.min(S.story.ch, STORY.length),
    t: [3, 7, 13],
    rw: ['rare', 'epic', 't_crown'],
  },
  {
    id: 'good',
    n: 'Saint of the Streets',
    d: 'Good path',
    v: () => Math.max(0, S.karma || 0),
    t: [10, 25, 40],
    rw: ['common', 'rare', 't_halo'],
  },
  {
    id: 'bad',
    n: 'Cold Blooded',
    d: 'Ruthless path',
    v: () => Math.max(0, -(S.karma || 0)),
    t: [10, 25, 40],
    rw: ['common', 'rare', 'legendary'],
  },
  {
    id: 'master',
    n: 'Master of the Trade',
    d: 'Mastery stars across skills',
    v: () => masteryTotal(),
    t: [1, 10, 40],
    rw: ['rare', 'epic', 'legendary'],
  },
];
const TIERN = ['Bronze', 'Silver', 'Gold'],
  TIERC = ['#c08040', '#b8c0c8', '#ffd24a'];
function achGrant(rw, why) {
  if (rw.startsWith('t_')) {
    giveItem(rw, 1);
    const T = NEWT[rw];
    flashFind(RAR[T.rar].n.toUpperCase(), '', RAR[T.rar].c);
    toast(`${RAR[T.rar].n} trinket: ${T.name}! ${T.d}`, 'lvl');
  } else giveCrate(rw, why);
}
function achCheck() {
  S.ach = S.ach || {};
  for (const a of ACH) {
    const have = S.ach[a.id] || 0;
    if (have >= 3) continue;
    let v = 0;
    try {
      v = a.v();
    } catch (e) {
      continue;
    }
    if (v >= a.t[have]) {
      S.ach[a.id] = have + 1;
      sfx('rare');
      toast(`ACHIEVEMENT · ${a.n} ${TIERN[have]}: ${a.d} (${a.t[have].toLocaleString()})`, 'lvl');
      const rw = a.rw[have];
      celAch(
        { n: a.n, d: `${a.d} (${a.t[have].toLocaleString()})` },
        have,
        rw.startsWith('t_') ? `${NEWT[rw].name} (trinket)` : `${RAR[rw].n} crate`,
      );
      achGrant(rw, '');
      return;
    }
  }
}
function achTab() {
  S.ach = S.ach || {};
  S.crates = S.crates || { common: 0, rare: 0, epic: 0, legendary: 0 };
  const got = Object.values(S.ach).reduce((a, b) => a + b, 0);
  const rows = ACH.map((a) => {
    const h = S.ach[a.id] || 0,
      v = (() => {
        try {
          return a.v();
        } catch (e) {
          return 0;
        }
      })(),
      next = a.t[Math.min(h, 2)],
      pct = h >= 3 ? 100 : Math.min(100, (v / next) * 100),
      rw = h >= 3 ? '' : a.rw[h];
    const rwTxt = !rw
      ? 'All tiers done'
      : rw.startsWith('t_')
        ? `<b style="color:${RAR[NEWT[rw].rar].c}">${NEWT[rw].name}</b> (${RAR[NEWT[rw].rar].n})`
        : `<b style="color:${RAR[rw].c}">${RAR[rw].n} crate</b>`;
    return `<div class="item"><div style="flex:1"><b>${a.n}</b> ${[0, 1, 2].map((i) => `<span class="medal" style="background:${i < h ? TIERC[i] : '#5a4a3a33'}"></span>`).join('')}<br><span class="k">${a.d}: ${Math.floor(v).toLocaleString()}${h < 3 ? ` / ${next.toLocaleString()} for ${TIERN[h]}` : ''} · Next reward: ${rwTxt}</span>${bar(pct, `linear-gradient(${TIERC[Math.min(h, 2)]},#a8743a)`)}</div></div>`;
  }).join('');
  const ms = Object.keys(SKILLS)
    .map((k) => {
      const n = masteryStars(k);
      return `<span class="mst${n ? ' on' : ''}">${SKILLS[k].name} <b>${n}</b><i>★</i></span>`;
    })
    .join('');
  setTimeout(
    () =>
      document
        .querySelectorAll('[data-crate]')
        .forEach((b) => (b.onclick = () => crateInfo(b.dataset.crate))),
    0,
  );
  return `<div class="item"><div><b>Mastery</b> <span class="k">· every 1,500 XP past level 9 earns a star. Each star across all skills adds +1% to sale prices (max +30%). Now: +${Math.round(masteryPrice() * 100)}%</span><div class="msts">${ms}</div></div></div>
   <p class="k">${got} of ${ACH.length * 3} medals. Every medal pays a crate or a trinket. Trinkets go in your 3 wardrobe slots (C).</p>${rows}`;
}
// daily big score
const BS_TYPES = [
  {
    k: 'sell',
    l: (n) => `Sell ${n} product`,
    v: () => stt('sold'),
    // never more than most of what you carry plus what's ready to pick
    n: () => Math.max(2, Math.min(8 + rankIdx() * 5, Math.floor(canSellToday() * 0.8))),
    ok: () => canSellToday() >= 3,
  },
  {
    k: 'harvest',
    l: (n) => `Harvest ${n} plants`,
    v: () => stt('harvested'),
    n: () => Math.max(1, Math.min(4 + Math.floor(lvl('grow') * 0.8), readyPlants())),
    ok: () => readyPlants() >= 1,
  },
  {
    k: 'fish',
    l: (n) => `Catch ${n} fish`,
    v: () => stt('fished'),
    n: () => 3 + Math.floor(lvl('fish') * 0.6),
    ok: () => hasRod(),
  },
  {
    k: 'quests',
    l: (n) => `Finish ${n} board job${n > 1 ? 's' : ''}`,
    v: () => stt('quests'),
    n: () => Math.max(1, Math.min(2, (S.board || []).length + S.active.length)),
    ok: () => (S.board || []).length + S.active.length >= 1,
  },
  {
    k: 'cook',
    l: (n) => `Cook ${n} batches`,
    v: () => sumObj(S.stats.madeBy),
    n: () => 2 + Math.floor(lvl('chem') / 3),
    ok: () => unl('white'),
  },
  {
    k: 'launder',
    l: (n) => `Launder ${fmt(n)}`,
    v: () => stt('laundered'),
    n: () => Math.round((500 + rankIdx() * 1500) / 100) * 100,
    ok: () => stt('laundered') > 0,
  },
  {
    k: 'fights',
    l: (n) => `Win ${n} fights`,
    v: () => stt('fightsWon'),
    n: () => 2,
    ok: () => stt('fightsWon') > 2,
  },
];
function bigScore() {
  if (!S || !S.bs || S.bs.day !== S.day) return null;
  const T = BS_TYPES.find((t) => t.k === S.bs.k);
  if (!T) return null;
  const prog = Math.max(0, T.v() - S.bs.base);
  const cr =
    S.bs.streak >= 14 && S.bs.streak % 14 === 0
      ? 'legendary'
      : S.bs.streak >= 7
        ? 'epic'
        : S.bs.streak >= 3
          ? 'rare'
          : 'common';
  return {
    label: T.l(S.bs.target),
    prog,
    target: S.bs.target,
    done: S.bs.done,
    streak: S.bs.streak,
    crate: cr,
  };
}
function bsNewDay() {
  const prev = S.bs;
  let streak = 1;
  if (prev && prev.done && prev.day === S.day - 1) streak = (prev.streak || 1) + 1;
  const opts = BS_TYPES.filter((t) => {
    try {
      return t.ok();
    } catch (e) {
      return false;
    }
  });
  const T = pick(opts.length ? opts : BS_TYPES);
  S.bs = { day: S.day, k: T.k, target: T.n(), base: T.v(), done: false, streak };
  // day one can't be failed by a goal nobody could reach: it's your first sale
  if (S.day === 1) S.bs = { day: 1, k: 'sell', target: 1, base: stt('sold'), done: false, streak: 1 };
}
function hookTick() {
  if (S) {
    heatWatch();
    if (S.flags.drawing === 'owed') {
      S.flags.drawing = '';
      drawingGive();
    }
    courtTick();
    serviceTick();
    flTick();
    beatTick();
    openingTick();
    lessonTick();
    promTick();
    festTick();
  }
  if (!S) return;
  if (!S.bs || S.bs.day !== S.day) {
    // yesterday's dirty income, for the bust cap (recentIncome in balance.js)
    if (S.dlog && S.dlog.led && S.dlog.day < S.day) {
      const L = S.dlog.led;
      S.earnLog = (S.earnLog || []).concat(Math.max(0, (L.sales || 0) + (L.crew || 0))).slice(-7);
    }
    bsNewDay();
    S.dlog = {
      day: S.day,
      dirty: S.dirty,
      clean: S.clean,
      sold: stt('sold'),
      fished: stt('fished'),
      xp: Object.values(S.xp).reduce((a, b) => a + (b || 0), 0),
      ach: Object.values(S.ach || {}).reduce((a, b) => a + b, 0),
      led: {},
      rep: {},
    };
  }
  const b = bigScore();
  if (b && !b.done && b.prog >= b.target) {
    S.bs.done = true;
    S.bsBest = Math.max(S.bsBest || 0, S.bs.streak);
    sfx('level');
    // earned during the tutorial: the crate is handed over when the tutorial is done (tutRelease)
    if (tutQuiet()) S.flags.tutCrate = b.crate;
    else giveCrate(b.crate, `Big score done${b.streak > 1 ? `, ${b.streak} days in a row` : ''}.`);
    if (b.streak >= 2) giveKey(1, 'Big-score streak.');
  }
  achCheck();
}
// The day's ledger: where money came from and went. Anything not logged shows as "everything else".
const LED = [
  ['sales', 'Street sales'],
  ['jobs', 'Jobs and orders'],
  ['fish', 'Fish sales'],
  ['biz', 'Businesses'],
  ['crew', 'Crew'],
  ['family', 'Family'],
  ['rent', 'Rent'],
  ['court', 'Court'],
  ['wash', 'Laundering fees'],
];
function led(k, n) {
  if (S && S.dlog && S.dlog.led && n) S.dlog.led[k] = (S.dlog.led[k] || 0) + Math.round(n);
}
const netWorth = () => Math.round(S.dirty + S.clean + ((S.bank && S.bank.bal) || 0));
// payday summary after you sleep
function paydayQueue(where) {
  if (where === 'jail' || !S.dlog) return;
  const L = S.dlog,
    b = bigScore();
  const sum = {
    day: L.day,
    dirty: Math.round(S.dirty - L.dirty),
    clean: Math.round(S.clean - L.clean),
    sold: stt('sold') - L.sold,
    fished: stt('fished') - L.fished,
    xp: Object.values(S.xp).reduce((a, c) => a + (c || 0), 0) - L.xp,
    ach: Object.values(S.ach || {}).reduce((a, c) => a + c, 0) - L.ach,
    bs: b,
    led: { ...(L.led || {}) },
    rep: { ...(L.rep || {}) },
  };
  let tries = 0;
  const iv = setInterval(() => {
    if (++tries > 40) return clearInterval(iv);
    if (modalOpen || lockModal || (typeof CS !== 'undefined' && CS)) return;
    clearInterval(iv);
    paydayModal(sum);
  }, 500);
}
function paydayModal(x) {
  const sg = (v) =>
    `<b style="color:${v >= 0 ? 'var(--green)' : 'var(--red)'}">${v >= 0 ? '+' : ''}${fmt(Math.abs(v)).replace('$', v < 0 ? '-$' : '$')}</b>`;
  const L = x.led || {},
    net = x.dirty + x.clean,
    other = net - LED.reduce((a, [k]) => a + (L[k] || 0), 0);
  const rows = LED.filter(([k]) => L[k])
    .map(([k, n]) => `<tr><td>${n}</td><td>${sg(L[k])}</td></tr>`)
    .join('');
  const g = S.pin && typeof goalCur === 'function' ? goalCur() : null;
  const ahead = [];
  const adv = loopAdvice();
  ahead.push(`<b style="color:var(--amber)">${adv.t}.</b> ${adv.d}`);
  if (restLine()) ahead.push(restLine());
  if (repLine(x.rep)) ahead.push(repLine(x.rep));
  if (g)
    ahead.push(
      `<b>${g.name}:</b> ${goalMoney(g) >= g.cost ? '<b style="color:var(--green)">you can afford it</b>' : `${fmt(g.cost - goalMoney(g))}${g.clean ? ' clean' : ''} to go`}`,
    );
  if (S.case)
    ahead.push(
      `<b style="color:var(--red)">Court on Day ${S.case.day}</b>${S.case.day === S.day ? ' (today, 9am to 4pm)' : ''}`,
    );
  if (S.courtDebt > 0) ahead.push(`Court debt: ${fmt(Math.round(S.courtDebt))}`);
  if (S.family && S.family.owed > 0) ahead.push(`Support due Day ${S.family.due}: ${fmt(S.family.owed)}`);
  if (S.bulk) ahead.push(`Big order due ${S.bulk.due === S.day ? 'today' : 'tomorrow'}`);
  const f = typeof festToday === 'function' && festToday();
  if (f) ahead.push(`<b style="color:var(--amber)">Today: ${f.n}</b>`);
  openModal(
    `Payday · Day ${x.day}`,
    `<table class="ledger">${rows}<tr><td>Everything else <span class="k">(shopping, washing fees, casino, thefts)</span></td><td>${sg(other)}</td></tr>
   <tr class="tot"><td>Net for the day</td><td>${sg(net)}</td></tr></table>
   <div class="payday">
   <div><span>Net worth</span><b>${fmt(netWorth())}</b></div><div><span>Dirty / clean</span><b>${sg(x.dirty)} / ${sg(x.clean)}</b></div>
   <div><span>Product sold</span><b>${x.sold}</b></div><div><span>Fish caught</span><b>${x.fished}</b></div>
   <div><span>XP earned</span><b>${x.xp}</b></div><div><span>Medals</span><b>${x.ach}</b></div></div>
   ${ahead.length ? `<div class="lbl" style="margin-top:12px">Coming up</div><p style="margin:4px 0">${ahead.join('<br>')}</p>` : ''}
   <p class="k" style="margin-top:10px">${x.bs ? (x.bs.done ? `<b style="color:var(--green)">Big score done.</b> Streak: ${x.bs.streak} day${x.bs.streak > 1 ? 's' : ''}. Keep it going for better crates.` : `<b style="color:var(--red)">Big score missed.</b> Your streak resets.`) : ''} A new big score is waiting today.</p>`,
    [{ l: 'Rise and grind', f: closeModal }],
  );
}
