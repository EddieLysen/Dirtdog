'use strict';
// ---------- hooks: achievements, crates and rarity, payday ----------
const RAR = {
  common: { n: 'Common', c: '#b8b0a0' },
  rare: { n: 'Rare', c: '#4aa8ff' },
  epic: { n: 'Epic', c: '#b06aff' },
  legendary: { n: 'Legendary', c: '#ffb020' },
};
// Rarity colour for words on a panel: the bright ones wash out on the parchment theme's cream, so it uses darker inks.
const RAR_INK = { common: '#5a5040', rare: '#1a5aa8', epic: '#7426b8', legendary: '#985400' };
const rarText = (r) => (uiTheme() === 'parchment' ? RAR_INK[r] : RAR[r].c);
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
// crates
function giveCrate(r, why) {
  crState();
  S.crates[r]++;
  toast(`${RAR[r].n} crate! ${why || ''} Open it in Journal → Rewards (J).`, 'lvl');
}
const CRATE_ODDS = {
  common: [60, 28, 10, 2],
  rare: [30, 45, 20, 5],
  epic: [0, 50, 40, 10],
  legendary: [0, 0, 0, 100],
};
// ---------- achievements: the one list of long-term goals ----------
// Each has tiers: `t` is what `v()` must reach for each tier, `rw` what that tier pays. A reward is a list of:
// a crate rarity ('common'...), an item id, 'ROD3' (the Kingfisher rod), or a pay packet { clean, cred, xp }.
// S.ach[id] counts the tiers already paid. Collections (COLL) are added below as one-tier achievements.
const sumObj = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
// The standard pay packet, bigger each time: clean cash, Cred and XP in one skill.
const achPay = (k, sk) => ({
  clean: [100, 400, 1500, 5000][k],
  cred: 1 + Math.floor(k / 2),
  xp: [sk, [40, 100, 250, 600][k]],
});
const achPays = (sk, n = 4) => Array.from({ length: n }, (_, k) => [achPay(k, sk)]);
const ACH = [
  {
    id: 'grow',
    n: 'Green Thumb',
    d: 'Harvest plants',
    v: () => stt('harvested'),
    t: [10, 40, 100, 150, 400, 500],
    rw: [
      ['common', achPay(0, 'grow')],
      [achPay(1, 'grow'), 't_gloves'],
      ['rare'],
      [achPay(2, 'grow')],
      [achPay(3, 'grow')],
      ['t_shears'],
    ],
  },
  {
    id: 'sell',
    n: 'Corner Office',
    d: 'Sell product',
    v: () => stt('sold'),
    t: [25, 100, 250, 400, 1000, 2000],
    rw: [
      ['common', achPay(0, 'hustle')],
      [achPay(1, 'hustle'), 't_grill'],
      ['rare'],
      [achPay(2, 'hustle')],
      [achPay(3, 'hustle')],
      ['epic'],
    ],
  },
  {
    id: 'fish',
    n: 'Salt in the Veins',
    d: 'Catch fish',
    v: () => stt('fished'),
    t: [10, 50, 100, 200, 400, 500],
    rw: [
      ['common', achPay(0, 'fish'), 't_lure'],
      [achPay(1, 'fish')],
      ['rare'],
      [achPay(2, 'fish'), 'ROD3'],
      ['t_mlure'],
      [achPay(3, 'fish')],
    ],
  },
  {
    id: 'species',
    n: 'Field Guide',
    d: 'Catch different species',
    v: () => Object.keys(S.stats.species || {}).length,
    t: [5, 10, 15, 20, 30],
    rw: [
      ['common', achPay(0, 'fish')],
      [achPay(1, 'fish')],
      ['rare', achPay(2, 'fish')],
      [achPay(3, 'fish')],
      ['epic'],
    ],
  },
  {
    id: 'perfish',
    n: 'Perfect Form',
    d: 'Perfect catches',
    v: () => stt('perfectFish'),
    t: [3, 15, 40, 100],
    rw: achPays('fish'),
  },
  {
    id: 'trophy',
    n: 'Wall of Fame',
    d: 'Trophy fish',
    v: () => stt('trophies'),
    t: [1, 5, 15, 40],
    rw: achPays('fish'),
  },
  {
    id: 'cook',
    n: 'Lab Rat',
    d: 'Cook batches',
    v: () => sumObj(S.stats.madeBy),
    t: [5, 50, 200],
    rw: [['common'], ['rare'], ['t_beaker']],
  },
  {
    id: 'perfect',
    n: 'Steady Hands',
    d: 'Perfect cooks',
    v: () => stt('perfectCooks'),
    t: [3, 10, 25, 30, 80, 100],
    rw: [
      ['common', achPay(0, 'grow')],
      [achPay(1, 'grow')],
      ['rare'],
      [achPay(2, 'grow')],
      [achPay(3, 'grow')],
      ['epic'],
    ],
  },
  {
    id: 'bugs',
    n: 'Pest Control',
    d: 'Infestations treated',
    v: () => stt('pestsFixed'),
    t: [5, 20, 60, 150],
    rw: achPays('grow'),
  },
  {
    id: 'launder',
    n: 'Spin Cycle',
    d: 'Launder dirty money',
    money: true,
    v: () => stt('laundered'),
    t: [1000, 5000, 10000, 50000, 100000, 250000, 1000000],
    rw: [
      [achPay(0, 'player')],
      ['common'],
      [achPay(1, 'player')],
      [achPay(2, 'player')],
      ['rare'],
      [achPay(3, 'player')],
      ['t_clip'],
    ],
  },
  {
    id: 'quests',
    n: 'Odd Jobs',
    d: 'Finish quest board jobs',
    v: () => stt('quests'),
    t: [5, 20, 40, 60, 150],
    rw: [
      ['common', achPay(0, 'hustle')],
      [achPay(1, 'hustle')],
      ['rare'],
      [achPay(2, 'hustle')],
      ['epic', achPay(3, 'hustle')],
    ],
  },
  {
    id: 'streak',
    n: 'Front Page',
    d: 'Finish featured jobs',
    v: () => stt('featured'),
    t: [3, 10, 30],
    rw: [['rare'], ['epic'], ['legendary']],
  },
  {
    id: 'haggle',
    n: 'Silver Tongue',
    d: 'Successful haggles',
    v: () => stt('haggles'),
    t: [5, 20, 60, 150],
    rw: achPays('hustle'),
  },
  {
    id: 'fights',
    n: 'Hands Up',
    d: 'Win fights',
    v: () => stt('fightsWon'),
    t: [5, 20, 40, 60, 150],
    rw: [
      ['common', achPay(0, 'hustle')],
      [achPay(1, 'hustle'), 'w_bat'],
      ['t_brass'],
      [achPay(2, 'hustle')],
      ['epic', achPay(3, 'hustle')],
    ],
  },
  {
    id: 'pit',
    n: 'King of the Pit',
    d: 'Reach Pit rank',
    v: () => (S.pit && S.pit.best) || 0,
    t: [3, 6, 10],
    rw: [['rare'], ['epic'], ['t_wings']],
  },
  {
    id: 'picks',
    n: 'Light Fingers',
    d: 'Pick pockets',
    v: () => stt('picks'),
    t: [5, 10, 20, 60, 75, 150, 300],
    rw: [
      [achPay(0, 'hustle')],
      ['common'],
      [achPay(1, 'hustle')],
      [achPay(2, 'hustle')],
      ['rare'],
      [achPay(3, 'hustle')],
      ['t_skel'],
    ],
  },
  {
    id: 'burg',
    n: 'Night Shift',
    d: 'Cars and homes hit',
    v: () => stt('cars') + stt('burgs'),
    t: [5, 20, 60, 150],
    rw: [
      [achPay(0, 'hustle'), 'w_knucks'],
      [achPay(1, 'hustle')],
      [achPay(2, 'hustle')],
      [achPay(3, 'hustle')],
    ],
  },
  {
    id: 'cool',
    n: 'Cool Customer',
    d: 'Cop stops talked out of',
    v: () => stt('stopsPassed'),
    t: [3, 10, 25, 60],
    rw: achPays('hustle'),
  },
  {
    id: 'escape',
    n: 'Slippery',
    d: 'Chases escaped',
    v: () => stt('escapes'),
    t: [1, 5, 15, 40],
    rw: achPays('hustle'),
  },
  {
    id: 'casino',
    n: 'House Money',
    d: 'Hit slot jackpots',
    v: () => stt('jackpots'),
    t: [1, 5, 20],
    rw: [['common'], ['t_dice'], ['epic']],
  },
  {
    id: 'won',
    n: 'High Roller',
    d: 'Chips won',
    v: () => stt('chipsWon'),
    t: [500, 5000, 25000, 100000],
    rw: [
      [achPay(0, 'player'), 't_coin'],
      [achPay(1, 'player')],
      [achPay(2, 'player')],
      [achPay(3, 'player')],
    ],
  },
  {
    id: 'stocks',
    n: 'Wolf of Fifth Street',
    d: 'Stock market profit',
    money: true,
    v: () => Math.max(0, Math.round(stt('stockGain'))),
    t: [1000, 25000, 250000],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'port',
    n: 'Wall Street',
    d: 'Portfolio peak',
    money: true,
    v: () => stt('portPeak'),
    t: [1000, 10000, 50000, 250000],
    rw: achPays('player'),
  },
  {
    id: 'runs',
    n: 'Low and Fast',
    d: 'Smuggling runs with Rook',
    v: () => stt('runs'),
    t: [3, 20, 60],
    rw: [['rare'], ['epic'], ['legendary']],
  },
  {
    id: 'props',
    n: 'Landlord',
    d: 'Own properties',
    v: () => Object.values(S.props || {}).filter(Boolean).length,
    t: [1, 3, 5, 6],
    rw: [
      ['common', achPay(0, 'hustle')],
      ['rare', achPay(1, 'hustle')],
      [achPay(2, 'hustle')],
      ['epic', achPay(3, 'hustle')],
    ],
  },
  {
    id: 'cars',
    n: 'Gearhead',
    d: 'Own cars',
    v: () => (S.garage || []).length,
    t: [1, 3, 6],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'crew',
    n: 'Payroll',
    d: 'Crew members hired at once',
    v: () => (S.crew || []).length,
    t: [1, 3, 5],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'family',
    n: 'Family First',
    d: 'Family outings',
    v: () => stt('famOutings'),
    t: [3, 10, 20, 25, 60],
    rw: [
      ['common', achPay(0, 'player')],
      [achPay(1, 'player')],
      ['rare'],
      [achPay(2, 'player')],
      ['epic', achPay(3, 'player')],
    ],
  },
  {
    id: 'pets',
    n: 'Pack Leader',
    d: 'Pets adopted',
    v: () => (S.pets || []).length,
    t: [1, 3, 6],
    rw: [['common'], ['t_paw'], ['epic']],
  },
  {
    id: 'finds',
    n: 'Good Nose',
    d: 'Things your dog dug up',
    v: () => stt('petFinds'),
    t: [5, 40, 150],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'pool',
    n: 'Cue Ball',
    d: "Pool racks won at Teal's",
    v: () => stt('poolWins'),
    t: [3, 25, 100],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'darts',
    n: 'Bullseye',
    d: 'Best darts score',
    v: () => stt('dartsBest'),
    t: [75, 110, 150],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'arcade',
    n: 'High Score',
    d: 'Best arcade score (either game)',
    v: () => Math.max(stt('swarmBest'), stt('mazeBest')),
    t: [2000, 10000, 40000],
    rw: [['common'], ['rare'], ['epic']],
  },
  {
    id: 'crates',
    n: 'Unboxer',
    d: 'Crates opened',
    v: () => stt('crates'),
    t: [5, 25, 100],
    rw: [['rare'], ['epic'], ['legendary']],
  },
  {
    id: 'story',
    n: 'Gutter to Glory',
    d: 'Chapters finished',
    v: () => Math.min(S.story.ch, STORY.length),
    t: [3, 7, 13],
    rw: [['rare'], ['epic'], ['t_crown']],
  },
  {
    id: 'sides',
    n: 'Loose Ends',
    d: 'Side stories finished',
    v: () => sideDone(),
    t: [1, 2, 3],
    rw: achPays('hustle', 3),
  },
  {
    id: 'explore',
    n: 'Explorer',
    d: 'Districts discovered',
    v: () => Object.keys(S.visited || {}).length,
    t: [2, 3, 4, 5],
    rw: achPays('hustle'),
  },
  {
    id: 'collect',
    n: 'Collector',
    d: 'Items discovered',
    v: () => collCount(),
    t: [20, 45, 70, 100],
    rw: achPays('player'),
  },
  // one path or the other: these two are left out of the completion percentage, and never show their number
  {
    id: 'good',
    n: 'Saint of the Streets',
    d: 'Make good choices in the story',
    path: true,
    v: () => Math.max(0, S.karma || 0),
    t: [10, 25, 40],
    rw: [['common'], ['rare'], ['t_halo']],
  },
  {
    id: 'bad',
    n: 'Cold Blooded',
    d: 'Make ruthless choices in the story',
    path: true,
    v: () => Math.max(0, -(S.karma || 0)),
    t: [10, 25, 40],
    rw: [['common'], ['rare'], ['legendary']],
  },
  // a collection: done when you have found one of everything in the set
  ...COLL.map((c) => ({
    id: 'c_' + c.id,
    n: c.name,
    d: 'Found',
    ids: c.ids,
    v: () => c.ids().filter(seenId).length,
    t: () => [c.ids().length],
    rw: [c.rw],
  })),
];
const achT = (a) => (typeof a.t === 'function' ? a.t() : a.t);
const achVal = (a) => {
  try {
    return a.v() || 0;
  } catch (e) {
    return 0;
  }
};
const achNum = (a, v) => (a.money ? fmt(v) : Math.floor(v).toLocaleString());
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
// bronze, silver, gold: gold is always the last tier
const TIERC = ['#c08040', '#b8c0c8', '#ffd24a'];
const achCol = (i, n) => TIERC[i >= n - 1 ? 2 : i >= (n - 1) / 2 ? 1 : 0];
// What a tier pays, in words (hl: rarities in their colours, for the Journal).
function achRwTxt(list, hl) {
  const col = (r, t) => (hl ? `<b style="color:${rarText(r)}">${t}</b>` : t);
  return list
    .map((x) => {
      if (typeof x !== 'string')
        return [
          x.clean ? `${fmt(x.clean)} clean` : '',
          x.cred ? `${x.cred} Cred` : '',
          x.xp ? `${x.xp[1]} ${SKILLS[x.xp[0]].name} XP` : '',
        ]
          .filter(Boolean)
          .join(', ');
      if (RAR[x]) return col(x, `${RAR[x].n} crate`);
      if (x === 'ROD3') return 'Kingfisher rod';
      return NEWT[x] ? col(NEWT[x].rar, NEWT[x].name) : ITEMS[x].name;
    })
    .join(', ');
}
function achGive(list) {
  for (const x of list) {
    if (typeof x !== 'string') {
      S.clean += x.clean || 0;
      S.cred += x.cred || 0;
      if (x.xp) gainXP(x.xp[0], x.xp[1]);
    } else if (RAR[x]) {
      crState();
      S.crates[x]++;
    } else if (x === 'ROD3') {
      S.gear.rod = 3;
      if (!countOwned('rod')) giveItem('rod', 1);
    } else {
      giveItem(x, 1);
      if (NEWT[x]) flashFind(RAR[NEWT[x].rar].n.toUpperCase(), '', RAR[NEWT[x].rar].c);
    }
  }
}
// Pays one tier a tick, so two medals never land on top of each other.
function achCheck() {
  for (const a of ACH) {
    const t = achT(a),
      have = S.ach[a.id] || 0;
    if (have >= t.length) continue;
    if (achVal(a) >= t[have]) {
      S.ach[a.id] = have + 1;
      sfx('rare');
      const tier = t.length > 1 ? ` ${ROMAN[have]}` : '',
        what = a.path ? a.d : `${a.d} (${achNum(a, t[have])})`,
        rw = a.rw[have];
      toast(`ACHIEVEMENT · ${a.n}${tier}: ${what}. You got ${achRwTxt(rw)}.`, 'lvl');
      celAch({ n: a.n, d: what }, tier, achCol(have, t.length), achRwTxt(rw));
      achGive(rw);
      return;
    }
  }
}
const achDone = (path) =>
  ACH.reduce((s, a) => s + (a.path && !path ? 0 : Math.min(S.ach[a.id] || 0, achT(a).length)), 0);
const achTotal = (path) => ACH.reduce((s, a) => s + (a.path && !path ? 0 : achT(a).length), 0);
// Journal → Rewards: the achievements list. A collection also shows what you have found so far.
function achList() {
  const rows = ACH.map((a) => {
    const t = achT(a),
      h = Math.min(S.ach[a.id] || 0, t.length),
      v = achVal(a),
      next = t[Math.min(h, t.length - 1)],
      pct = h >= t.length ? 100 : Math.min(100, (v / next) * 100);
    const medals = t
      .map(
        (_, i) =>
          `<span class="medal" style="background:${i < h ? achCol(i, t.length) : '#5a4a3a33'}"></span>`,
      )
      .join('');
    const grid = a.ids
      ? `<details class="ach-set"><summary>Show the set</summary><div class="cgrid">${a
          .ids()
          .map(
            (id) =>
              `<span class="cic" title="${seenId(id) ? ITEMS[id].name.replace(/"/g, '') + (id.startsWith('fish_') && S.fishRec && S.fishRec[id.slice(5)] ? ` (record ${S.fishRec[id.slice(5)]} lb)` : '') : 'Not found yet'}"><img class="${seenId(id) ? '' : 'unseen'}" src="${icon(id)}" alt=""></span>`,
          )
          .join('')}</div></details>`
      : '';
    return `<div class="item"><div style="flex:1"><b>${a.n}</b> ${medals}<br><span class="k">${a.d}${a.path ? '' : ': ' + achNum(a, v)}${h < t.length ? `${a.path ? '' : ' / ' + achNum(a, next)} · Reward: ${achRwTxt(a.rw[h], true)}` : ' · <b>Done</b>'}</span>${bar(pct, `linear-gradient(${achCol(Math.min(h, t.length - 1), t.length)},#a8743a)`)}${grid}</div></div>`;
  }).join('');
  return `<div class="lbl" style="margin-top:14px">Achievements · ${achDone(true)} of ${achTotal(true)} medals</div><p class="k">Every medal pays out the moment you earn it: crates, clean cash, Cred, XP or a one-of-a-kind item. The ${achTotal(true) - achTotal()} Good path and Ruthless path medals don't count toward Completion %.</p>${rows}`;
}
// Twice a second: start the day's log on a new day (bedtime normally starts it, see below), then pay out any medal that is due.
onTick(() => hookTick(), 160);
function hookTick() {
  if (!S) return;
  if (!S.dlog || S.dlog.day !== S.day) dayLogStart(S.day);
  achCheck();
}
// Start the log for `day`. At bedtime, right after the payday summary is taken, so everything paid overnight
// (Jeret's Laundry, rent, businesses, crew, bank, court) lands in the next payday under its own rows.
onNight(() => dayLogStart(S.day + 1), 50);
function dayLogStart(day) {
  // the finished day's dirty income, for the bust cap (recentIncome in balance.js)
  if (S.dlog && S.dlog.led && S.dlog.day < day) {
    const L = S.dlog.led;
    S.earnLog = (S.earnLog || []).concat(Math.max(0, (L.sales || 0) + (L.crew || 0))).slice(-7);
  }
  S.dlog = {
    day,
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
// The day's ledger: where money came from and went. Anything not logged shows as "everything else".
// 'xfer' (savings deposits and withdrawals, offshore wires) is money moved, not made or lost: it stays out of the net.
const LED = [
  ['sales', 'Street sales'],
  ['jobs', 'Jobs and orders'],
  ['fish', 'Fish sales'],
  ['biz', 'Businesses'],
  ['crew', 'Crew'],
  ['rent', 'Rent'],
  ['court', 'Court'],
  ['wash', 'Laundering fees'],
];
function led(k, n) {
  if (S && S.dlog && S.dlog.led && n) S.dlog.led[k] = (S.dlog.led[k] || 0) + Math.round(n);
}
const netWorth = () => Math.round(S.dirty + S.clean + ((S.bank && S.bank.bal) || 0));
// True from bedtime until the Payday card opens, so a first-day tip can't jump in ahead of it (lessons.js).
let paydayWait = false;
onNight((where) => paydayQueue(where), 40);
// payday summary after you sleep
function paydayQueue(where) {
  if (where === 'jail' || !S.dlog) return;
  const L = S.dlog;
  const sum = {
    day: L.day,
    dirty: Math.round(S.dirty - L.dirty),
    clean: Math.round(S.clean - L.clean),
    sold: stt('sold') - L.sold,
    fished: stt('fished') - L.fished,
    xp: Object.values(S.xp).reduce((a, c) => a + (c || 0), 0) - L.xp,
    ach: Object.values(S.ach || {}).reduce((a, c) => a + c, 0) - L.ach,
    led: { ...(L.led || {}) },
    rep: { ...(L.rep || {}) },
  };
  let tries = 0;
  paydayWait = true;
  const iv = setInterval(() => {
    if (++tries > 40) {
      paydayWait = false;
      return clearInterval(iv);
    }
    if (modalOpen || lockModal || (typeof CS !== 'undefined' && CS) || (typeof LSN !== 'undefined' && LSN))
      return;
    clearInterval(iv);
    paydayWait = false;
    paydayModal(sum);
  }, 500);
}
function paydayModal(x) {
  const sg = (v) =>
    `<b style="color:${v >= 0 ? 'var(--green)' : 'var(--red)'}">${v >= 0 ? '+' : ''}${fmt(Math.abs(v)).replace('$', v < 0 ? '-$' : '$')}</b>`;
  const L = x.led || {},
    xfer = L.xfer || 0,
    net = x.dirty + x.clean - xfer,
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
  if (S.bulk) ahead.push(`Big order due ${S.bulk.due === S.day ? 'today' : 'tomorrow'}`);
  const f = typeof festToday === 'function' && festToday();
  if (f) ahead.push(`<b style="color:var(--amber)">Today: ${f.n}</b>`);
  openModal(
    `Payday · Day ${x.day}`,
    `<table class="ledger">${rows}<tr><td>Everything else <span class="k">(shopping, casino, thefts)</span></td><td>${sg(other)}</td></tr>
   ${xfer ? `<tr><td class="k">Moved ${xfer < 0 ? 'into' : 'out of'} savings and offshore (not counted)</td><td class="k">${fmt(Math.abs(xfer))}</td></tr>` : ''}
   <tr class="tot"><td>Net for the day</td><td>${sg(net)}</td></tr></table>
   <div class="payday">
   <div><span>Net worth</span><b>${fmt(netWorth())}</b></div><div><span>Dirty / clean</span><b>${sg(x.dirty)} / ${sg(x.clean)}</b></div>
   <div><span>Product sold</span><b>${x.sold}</b></div><div><span>Fish caught</span><b>${x.fished}</b></div>
   <div><span>XP earned</span><b>${x.xp}</b></div><div><span>Medals</span><b>${x.ach}</b></div></div>
   ${ahead.length ? `<div class="lbl" style="margin-top:12px">Coming up</div><p style="margin:4px 0">${ahead.join('<br>')}</p>` : ''}
   <p class="k" style="margin-top:10px">A new featured job is on the quest board today.</p>`,
    [{ l: 'Rise and grind', f: closeModal }],
  );
}
// ---------- old saves: challenges, collections, the big score, Scrap and keys fold into the above ----------
// What the medals and challenges asked for before they became one list: [old medal goals, old challenge, its goals].
const ACH_OLD = {
  grow: [[10, 100, 500], 'harv', [10, 40, 150, 400]],
  sell: [[25, 250, 2000], 'sold', [25, 100, 400, 1000]],
  fish: [[10, 100, 400], 'fished', [10, 50, 200, 500]],
  species: [[5, 15, 30], 'species', [5, 10, 15, 20]],
  perfect: [[3, 25, 100], 'chef', [3, 10, 30, 80]],
  launder: [[5000, 100000, 1000000], 'wash', [1000, 10000, 50000, 250000]],
  quests: [[5, 40, 150], 'quests', [5, 20, 60, 150]],
  fights: [[5, 40, 150], 'brawl', [5, 20, 60, 150]],
  picks: [[10, 75, 300], 'pick', [5, 20, 60, 150]],
  props: [[1, 3, 6], 'props', [1, 3, 5, 6]],
  family: [[3, 20, 60], 'family', [3, 10, 25, 60]],
};
// Challenges that became an achievement of their own, under the same id.
const CHAL_KEPT = [
  'perfish',
  'trophy',
  'bugs',
  'cool',
  'haggle',
  'burg',
  'collect',
  'sides',
  'won',
  'escape',
  'explore',
  'port',
];
// 4 Scrap is worth 1 Cred: a missing Legendary cost 120 Scrap and now costs 30 Cred at Sly's.
const SCRAP_PER_CRED = 4;
// Runs on the raw save, before it is merged over a new game (fromSave in state.js).
function migrateRewards(saved) {
  if (!saved || saved.rwV) return;
  saved.rwV = 1;
  const ach = { ...(saved.ach || {}) },
    chal = saved.chal || {};
  // A tier counts as paid if either of the old rewards at that goal was paid, and so does every tier below
  // it, so nothing is ever paid twice.
  for (const id in ACH_OLD) {
    const [at, cid, ct] = ACH_OLD[id],
      a = Math.min(ach[id] || 0, at.length),
      c = Math.min(chal[cid] || 0, ct.length),
      top = Math.max(a ? at[a - 1] : 0, c ? ct[c - 1] : 0);
    ach[id] = ACH.find((x) => x.id === id).t.filter((v) => v <= top).length;
  }
  for (const id of CHAL_KEPT) if (chal[id]) ach[id] = chal[id];
  for (const id in saved.collect || {}) if (saved.collect[id]) ach['c_' + id] = 1;
  delete ach.master;
  saved.ach = ach;
  delete saved.chal;
  delete saved.collect;
  // the big score is now the featured job on the quest board
  if (saved.bsBest) {
    saved.stats = saved.stats || {};
    saved.stats.featured = Math.max(saved.stats.featured || 0, saved.bsBest);
  }
  delete saved.bs;
  delete saved.bsBest;
  // crates: street crates become Common ones, Scrap becomes Cred, keys and luck counters go
  if (saved.crates && saved.crates.street) {
    saved.crates.common = (saved.crates.common || 0) + saved.crates.street;
  }
  if (saved.crates) delete saved.crates.street;
  if (saved.scrap) saved.cred = (saved.cred || 0) + Math.round(saved.scrap / SCRAP_PER_CRED);
  for (const id in saved.cfound || {}) saved.cfound[id] = saved.cfound[id] ? 1 : 0;
  for (const k of ['scrap', 'keys', 'pity', 'csets']) delete saved[k];
}
