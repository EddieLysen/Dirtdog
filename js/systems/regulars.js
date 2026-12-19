'use strict';
// Regulars: buyers who come back and remember you. Each district has a handful of named
// regulars. Deals build trust (better prices, tips at the top); haggling and walking off,
// or an overdose on your product, burns them until you make it right.
const REG_NAMES = {
  down: ['Lefty Ray', 'Mrs. Pham', 'Tommy Two-Shoes', 'Dee Dee', 'Professor Flint', 'Big Gus'],
  flats: ['Shorty', 'Marisa', 'Old Man Briggs', 'Kiki', 'Duck', 'Hector Jr.'],
  harbor: ['Salty Pete', 'Nadia', 'Cranes', 'Little Bo', 'Marco', 'Fishhook'],
  hill: ['Chad Worthington', 'Ms. Delacroix', 'Trip', 'Bunny', 'Dr. Vance', 'Sloane'],
  canyon: ['Ranger Dave', 'Moonbeam', 'Hank', 'Juniper'],
  rail: ['Sparks', 'Rusty', 'Boxcar Bill', 'Wren'],
  board: ['Skate Mike', 'Coco', 'Neon Nancy', 'Pier Paul', 'Lulu'],
  mesa: ['Dusty', 'Cactus Jack', 'Rae'],
  bay: ['Trevor Ashcombe III', 'Pippa', 'Commodore Banks', 'Gigi'],
};
const REG_MAX_TRUST = 5;
const regTrust = (r) => Math.min(REG_MAX_TRUST, Math.floor(r.deals / 3));
function regPick(dist) {
  const names = REG_NAMES[dist];
  if (!names) return null;
  const onMap = new Set(npcs.filter((n) => n.reg).map((n) => n.reg));
  const ids = names.map((_, i) => dist + '_' + i).filter((id) => !onMap.has(id));
  if (!ids.length) return null;
  // people you already know come back more often
  const known = ids.filter((id) => S.regs[id] && !S.regs[id].gone);
  const id = known.length && rnd() < 0.65 ? pick(known) : pick(ids);
  if (S.regs[id] && S.regs[id].gone) return null;
  if (!S.regs[id])
    S.regs[id] = {
      name: names[+id.split('_')[1]],
      dist,
      look: randLook(false),
      deals: 0,
      burned: false,
      met: S.day,
    };
  return id;
}
// spawnBuyer calls this with the buyer it just made; about 45% of buyers are regulars.
function regAssign(n) {
  if (rnd() > 0.45) return;
  const id = regPick(n.dist);
  if (!id) return;
  const r = S.regs[id];
  n.reg = id;
  n.look = r.look;
  n.undercover = false;
  n.price = Math.round(n.price * (1 + 0.04 * regTrust(r)));
}
function regGreeting(n) {
  const r = S.regs[n.reg],
    t = regTrust(r);
  if (r.burned)
    return r.burned === 'od'
      ? '"You almost killed me. You know that?"'
      : '"You\'re kidding. I waited all day last time."';
  if (!r.deals) return '"Never seen you before. You holding?"';
  return [
    '"Oh, hey. Good to see you."',
    '"There you are. Thought you\'d forgotten about me."',
    '"Hey! Same as last time?"',
    '"Glad it\'s you. I\'m not in the mood to meet new people."',
    '"Loyalty discount? No? Had to try."',
    '"Hey, you\'re back!"',
  ][t];
}
function regTitle(n) {
  const r = S.regs[n.reg];
  if (!r) return '';
  const t = regTrust(r);
  return `${r.name}${r.deals ? ` · regular ${'★'.repeat(t)}${'☆'.repeat(REG_MAX_TRUST - t)}` : ''}`;
}
function regBurnedMenu(n) {
  const r = S.regs[n.reg],
    cost = r.burned === 'od' ? 500 : 100;
  openModal(
    r.name,
    `<p style="font-size:18px">${regGreeting(n)}</p><p class="k">${r.name} won't buy from you until you make it right.</p>`,
    [
      {
        l: `Make it right (${fmt(cost)})`,
        dis: S.dirty + S.clean < cost,
        f: () => {
          pay(cost);
          r.burned = false;
          r.deals = Math.max(0, r.deals - 3);
          if (cost > 100) addKarma(2);
          toast(`${r.name} takes the money and nods. "We're square."`, 'good');
          buyerMenu(n);
        },
      },
      { l: 'Walk away', f: closeModal },
    ],
  );
}
function regDeal(n, q) {
  const r = n.reg && S.regs[n.reg];
  if (!r) return;
  const t0 = regTrust(r);
  r.deals += q;
  r.last = S.day;
  const t1 = regTrust(r);
  if (t1 > t0)
    setTimeout(
      () =>
        toast(
          `${r.name} trusts you more: ${'★'.repeat(t1)}. They pay ${t1 * 4}% more now.${t1 === REG_MAX_TRUST ? ' Top tier: they tip.' : ''}`,
          'lvl',
        ),
      500,
    );
  if (t1 === REG_MAX_TRUST && rnd() < 0.2) {
    const tip = 20 + Math.floor(rnd() * 41);
    S.dirty += tip;
    setTimeout(() => toast(`${r.name} tips you ${fmt(tip)}.`, 'good'), 900);
  }
  S.stats.regDeals = (S.stats.regDeals || 0) + q;
}
// Haggling and then walking off annoys a regular.
function regWalkOff(n) {
  const r = n.reg && S.regs[n.reg];
  if (!r || n.done || n.hag == null) return;
  r.burned = 'walk';
  toast(`${r.name} is annoyed you wasted their time.`, 'bad');
}
function regOverdose(n, died) {
  const r = n.reg && S.regs[n.reg];
  if (!r) return;
  if (died) r.gone = true;
  else r.burned = 'od';
}
const regCount = () => Object.values(S.regs || {}).filter((r) => r.deals && !r.gone).length;
// ---------- big orders ----------
// A regular who trusts you (2 stars or more) sometimes texts a big order with a deadline.
// It pays above street price for the whole lot and doesn't flood the block. Miss it and they trust you less.
const bulkItems = () =>
  SKEYS.filter((k) => STRAINS[k].base && strainOK(k))
    .map((k) => 'bag_' + k)
    .concat(hardOpen().map((k) => 'hd_' + k));
const bulkBase = (id) => (id.startsWith('hd_') ? HARD[id.slice(3)].base : STRAINS[id.slice(4)].base);
onMorning(() => bulkDay(), 30);
function bulkDay() {
  const B = S.bulk;
  if (B && S.day > B.due) {
    const r = S.regs[B.reg];
    if (r) {
      r.deals = Math.max(1, r.deals - 3);
      sms(r.name, `Waited all day. Found somebody else. Don't text me for a while.`, 'bad');
    }
    S.bulk = null;
    S.bulkLast = S.day;
    return;
  }
  if (B || rankIdx() < 1 || S.day - (S.bulkLast || 0) < 2 || rnd() > 0.45) return;
  const ids = Object.keys(S.regs || {}).filter((id) => {
    const r = S.regs[id];
    return !r.gone && !r.burned && regTrust(r) >= 2;
  });
  const items = bulkItems();
  if (!ids.length || !items.length) return;
  const reg = pick(ids),
    r = S.regs[reg],
    item = pick(items.slice(-3)),
    n = 6 + 3 * regTrust(r) + 3 * rankIdx() + Math.floor(rnd() * 4),
    pay = Math.round((n * bulkBase(item) * priceMult() * DIST[r.dist].buy * 1.15) / 5) * 5;
  S.bulk = { reg, item, n, pay, due: S.day + 1 };
  sms(
    r.name,
    `Big one. I need ${n} ${ITEMS[item].name} by tomorrow night, ${DIST[r.dist].name}. ${fmt(pay)} for the lot. Text me when you're here (Errands → Big order).`,
    'good',
  );
}
function bulkMenu() {
  const B = S.bulk;
  if (!B)
    return openModal(
      'Big order',
      `<p>No big order right now.</p><p class="k">Regulars at 2 stars or more text one every few days once you're a Corner Kid. They pay above street price for the whole lot, and it doesn't flood the block.</p>`,
      [erBack],
    );
  const r = S.regs[B.reg],
    d = DIST[r.dist],
    have = countItem(B.item),
    here = S.scene === 'town' && districtAt(S.px, S.py).id === r.dist;
  openModal(
    'Big order',
    `<p><b>${r.name}</b> wants <b>${B.n} ${ITEMS[B.item].name}</b> in <b>${d.name}</b> by the end of ${B.due === S.day ? 'today' : 'tomorrow'}.</p><p>Pays <b style="color:var(--green)">${fmt(B.pay)}</b> dirty for the lot.</p><p class="k">You're carrying ${have} of ${B.n}. ${here ? "You're in the right part of town." : `Get to ${d.name} first.`} Miss the deadline and ${r.name} trusts you less.</p>`,
    [
      {
        l: `Hand over ${B.n}`,
        dis: have < B.n || !here,
        f: () => {
          removeItem(B.item, B.n);
          S.dirty += B.pay;
          led('jobs', B.pay);
          S.stats.sold = (S.stats.sold || 0) + B.n;
          S.stats.bulk = (S.stats.bulk || 0) + 1;
          S.heat = clamp(S.heat + 6, 0, 100);
          r.deals += 2;
          addRep(4);
          gainXP('hustle', B.n * 4);
          S.bulk = null;
          S.bulkLast = S.day;
          closeModal();
          celebrate({
            kind: 'goal',
            kicker: 'BIG ORDER',
            title: `+${fmt(B.pay)}`,
            sub: `${r.name} is happy. Trust up.`,
            col: '#7cf0a0',
            listHead: 'DELIVERED',
            list: [`${B.n} ${ITEMS[B.item].name}`],
            dur: 4500,
            sound: 'rare',
          });
        },
      },
      erBack,
    ],
  );
}
