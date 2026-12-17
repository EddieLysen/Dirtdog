'use strict';
// ---------- hooks: achievements, crates and rarity, daily big score, payday, mastery ----------
const RAR = {
  common: { n: 'Common', c: '#b8b0a0' },
  rare: { n: 'Rare', c: '#4aa8ff' },
  epic: { n: 'Epic', c: '#b06aff' },
  legendary: { n: 'Legendary', c: '#ffb020' },
};
const NEWT = {
  t_shears: { name: 'Golden Shears', rar: 'epic', d: '+10% Grower XP.', fx: { xp_grow: 0.1 } },
  t_clip: {
    name: 'Diamond Money Clip',
    rar: 'legendary',
    d: 'All product sells for 5% more.',
    fx: { price: 0.05 },
  },
  t_brass: { name: 'Lucky Brass', rar: 'rare', d: '+5% odds in every fight.', fx: { fight: 0.05 } },
  t_mlure: { name: "Mermaid's Lure", rar: 'epic', d: '+10% Angler XP.', fx: { xp_fish: 0.1 } },
  t_dice: { name: 'Loaded Dice', rar: 'epic', d: '+10% Player XP.', fx: { xp_player: 0.1 } },
  t_skel: { name: 'Skeleton Key', rar: 'epic', d: '+10% Thief XP.', fx: { xp_thief: 0.1 } },
  t_beaker: { name: 'Cracked Beaker', rar: 'epic', d: '+10% Chemist XP.', fx: { xp_chem: 0.1 } },
  t_paw: {
    name: 'Paw Print Charm',
    rar: 'rare',
    d: '+10% Hustler XP. Your dog approves.',
    fx: { xp_hustle: 0.1 },
  },
  t_wings: {
    name: "Rook's Wings",
    rar: 'legendary',
    d: '+8% fight odds and +5% sale prices.',
    fx: { fight: 0.08, price: 0.05 },
  },
  t_halo: { name: 'Halo Pin', rar: 'legendary', d: 'Heat cools 50% faster.', fx: { heat: 0.5 } },
  t_crown: { name: 'Paper Crown', rar: 'legendary', d: '+8% XP in every skill.', fx: { xp: 0.08 } },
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
  S.crates = S.crates || { common: 0, rare: 0, epic: 0, legendary: 0 };
  S.crates[r]++;
  toast(`${RAR[r].n} crate! ${why || ''} Open it in Journal → Achievements.`, 'lvl');
}
const CRATE_ODDS = {
  common: [60, 28, 10, 2],
  rare: [30, 45, 20, 5],
  epic: [0, 50, 40, 10],
  legendary: [0, 0, 0, 100],
};
function rollRarity(crate) {
  const o = CRATE_ODDS[crate];
  let r = rnd() * 100;
  const ks = ['common', 'rare', 'epic', 'legendary'];
  for (let i = 0; i < 4; i++) {
    r -= o[i];
    if (r < 0) return ks[i];
  }
  return 'legendary';
}
function lootFor(r) {
  const own = (k) => hasT(k) || countItem(k) > 0;
  const tr = Object.keys(NEWT).filter((k) => NEWT[k].rar === r && !own(k));
  if ((r === 'epic' || r === 'legendary') && tr.length && rnd() < 0.6) {
    const k = pick(tr);
    giveItem(k, 1);
    return `${NEWT[k].name} (${NEWT[k].d})`;
  }
  if (r === 'common') {
    const g = 200 + Math.floor(rnd() * 400);
    S.dirty += g;
    if (rnd() < 0.5) {
      giveItem('drink', 2);
      return `${fmt(g)} dirty and 2 energy drinks`;
    }
    giveItem('fert', 3);
    return `${fmt(g)} dirty and 3 fertilizer`;
  }
  if (r === 'rare') {
    if (rnd() < 0.35) {
      const k = pick(Object.keys(NEWT).filter((k) => NEWT[k].rar === 'rare' && !own(k)));
      if (k) {
        giveItem(k, 1);
        return `${NEWT[k].name} (${NEWT[k].d})`;
      }
    }
    const g = 1000 + Math.floor(rnd() * 2000);
    S.dirty += g;
    S.cred += 1;
    return `${fmt(g)} dirty and 1 Cred`;
  }
  if (r === 'epic') {
    const g = 4000 + Math.floor(rnd() * 4000);
    S.dirty += g;
    S.cred += 3;
    return `${fmt(g)} dirty and 3 Cred`;
  }
  const g = 25000;
  S.clean += g;
  S.cred += 8;
  return `${fmt(g)} clean and 8 Cred`;
}
function openCrate(c) {
  S.crates = S.crates || {};
  if (!S.crates[c]) return;
  S.crates[c]--;
  const r = rollRarity(c),
    ks = ['common', 'rare', 'epic', 'legendary'];
  let i = 0,
    ticks = 0;
  openModal(
    'Opening crate',
    `<div class="crate"><div id="crRoll" class="crRoll">...</div><p class="k" id="crTxt">Cracking it open...</p></div>`,
    [],
  );
  lockModal = true;
  const iv = setInterval(
    () => {
      ticks++;
      const k = ks[i++ % 4];
      const el = $('crRoll');
      if (el) {
        el.textContent = RAR[k].n.toUpperCase();
        el.style.color = RAR[k].c;
      }
      sfx('click');
      if (ticks > 14) {
        clearInterval(iv);
        const what = lootFor(r);
        const el2 = $('crRoll');
        if (el2) {
          el2.textContent = RAR[r].n.toUpperCase();
          el2.style.color = RAR[r].c;
          el2.classList.add('crHit');
        }
        if (r === 'epic' || r === 'legendary') flashFind(RAR[r].n.toUpperCase(), '', RAR[r].c);
        else sfx('coin');
        $('crTxt').innerHTML = `<b style="font-size:18px">${what}</b>`;
        S.stats.crates = (S.stats.crates || 0) + 1;
        lockModal = false;
        $('foot').innerHTML = '';
        const b = document.createElement('button');
        b.textContent = '1. Nice';
        b.onclick = () => journal('ach');
        $('foot').appendChild(b);
      }
    },
    80 + ticks * 4,
  );
}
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
  const crates = ['common', 'rare', 'epic', 'legendary']
    .map(
      (r) =>
        `<button class="mini crbtn" data-crate="${r}" ${S.crates[r] ? '' : 'disabled'} style="border-color:${RAR[r].c}">${RAR[r].n} ×${S.crates[r] || 0}</button>`,
    )
    .join(' ');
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
    .map((k) => `${SKILLS[k].name} ${'★'.repeat(masteryStars(k)) || '·'}`)
    .join(' · ');
  setTimeout(
    () =>
      document
        .querySelectorAll('[data-crate]')
        .forEach((b) => (b.onclick = () => openCrate(b.dataset.crate))),
    0,
  );
  return `<div class="item"><div><b>Crates</b> <span class="k">· tap to open</span><br>${crates}</div></div>
   <div class="item"><div><b>Mastery</b> <span class="k">· every 1,500 XP past level 9 earns a star. Each star across all skills adds +1% to sale prices (max +30%). Now: +${Math.round(masteryPrice() * 100)}%</span><br><span class="k">${ms}</span></div></div>
   <p class="k">${got} of ${ACH.length * 3} medals. Every medal pays a crate or a trinket. Trinkets go in your 3 wardrobe slots (C).</p>${rows}`;
}
// daily big score
const BS_TYPES = [
  {
    k: 'sell',
    l: (n) => `Sell ${n} product`,
    v: () => stt('sold'),
    n: () => 8 + rankIdx() * 5,
    ok: () => true,
  },
  {
    k: 'harvest',
    l: (n) => `Harvest ${n} plants`,
    v: () => stt('harvested'),
    n: () => 4 + Math.floor(lvl('grow') * 0.8),
    ok: () => true,
  },
  {
    k: 'fish',
    l: (n) => `Catch ${n} fish`,
    v: () => stt('fished'),
    n: () => 3 + Math.floor(lvl('fish') * 0.6),
    ok: () => countItem('rod') > 0 || S.gear.rod > 0,
  },
  { k: 'quests', l: (n) => `Finish ${n} board jobs`, v: () => stt('quests'), n: () => 2, ok: () => true },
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
}
function hookTick() {
  if (S) {
    courtTick();
    serviceTick();
    flTick();
  }
  if (!S) return;
  if (!S.bs || S.bs.day !== S.day) {
    bsNewDay();
    S.dlog = {
      day: S.day,
      dirty: S.dirty,
      clean: S.clean,
      sold: stt('sold'),
      fished: stt('fished'),
      xp: Object.values(S.xp).reduce((a, b) => a + (b || 0), 0),
      ach: Object.values(S.ach || {}).reduce((a, b) => a + b, 0),
    };
  }
  const b = bigScore();
  if (b && !b.done && b.prog >= b.target) {
    S.bs.done = true;
    S.bsBest = Math.max(S.bsBest || 0, S.bs.streak);
    sfx('level');
    giveCrate(b.crate, `Big score done${b.streak > 1 ? `, ${b.streak} days in a row` : ''}.`);
  }
  achCheck();
}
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
  openModal(
    `Payday · Day ${x.day}`,
    `<div class="payday">
   <div><span>Dirty cash</span>${sg(x.dirty)}</div><div><span>Clean cash</span>${sg(x.clean)}</div>
   <div><span>Product sold</span><b>${x.sold}</b></div><div><span>Fish caught</span><b>${x.fished}</b></div>
   <div><span>XP earned</span><b>${x.xp}</b></div><div><span>Medals</span><b>${x.ach}</b></div></div>
   <p class="k" style="margin-top:10px">${x.bs ? (x.bs.done ? `<b style="color:var(--green)">Big score done.</b> Streak: ${x.bs.streak} day${x.bs.streak > 1 ? 's' : ''}. Keep it going for better crates.` : `<b style="color:var(--red)">Big score missed.</b> Your streak resets.`) : ''} A new big score is waiting today.</p>`,
    [{ l: 'Rise and grind', f: closeModal }],
  );
}
