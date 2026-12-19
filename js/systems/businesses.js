'use strict';
// ---------- BUSINESSES: something new to run as the story goes on ----------
// Each business opens in its own chapter (BAL.biz in js/data/balance.js: washCh, stallCh, famCh...), so
// the story keeps handing you new toys the way its first chapters hand you products. Prices, unlock chapters
// and pay are read from BAL.biz each time, so admin tuning and the sim's --set take effect at once.
// Save: S.biz { wash, scanner, stall, stock: {id: n}, fam (name), exp: {item, n, pay, due}, expLast }.
const BZ = () => BAL.biz;
const BIZ_FAM_NAMES = ["Nathan's Bait & Tackle", "Jenn & Nate's Ice Cream", 'Home Plate Batting Cages'];
// What each business is called on the chapter payout screen, keyed by its BAL.biz chapter setting.
const BIZ_UNLOCKS = [
  ['washCh', 'buy a car wash that cleans cash every night'],
  ['scannerCh', 'a police scanner so cops notice you slower'],
  ['stallCh', 'a Boardwalk stall that sells for you overnight'],
  ['exportCh', 'export contracts with Rook, and an offshore account to wash big money through stocks'],
  ['famCh', 'open a family business and let Nathan name it'],
  ['cutCh', "the city's cut, a daily take from every district"],
];
// The unlock line for a chapter (0-based index into STORY, as S.story.ch), or '' if nothing opens there.
const bizPerk = (i) => {
  const l = BIZ_UNLOCKS.filter(([k]) => BZ()[k] === i + 1).map(([, t]) => t);
  return l.length ? 'New: ' + l.join('; ') : '';
};
// ch is the 1-based chapter players see (BAL.biz values); S.story.ch is 0-based.
const bizOpen = (ch) => S.story.ch + 1 >= ch;
const bizFirst = () => Math.min(...BIZ_UNLOCKS.map(([k]) => BZ()[k]));
const biz = () =>
  S.biz || (S.biz = { wash: false, scanner: false, stall: false, stock: {}, fam: '', exp: null, expLast: 0 });
const scannerOn = () => !!(S && S.biz && S.biz.scanner);
const bizUnit = (id) => (id.startsWith('hd_') ? HARD[id.slice(3)].base : STRAINS[id.slice(4)].base);
// product, and anything you've cooked: the stall has a second shelf and a first one
const bizSellable = () =>
  bulkItems()
    .concat(Object.keys(MEALS))
    .filter((id) => countItem(id) > 0);
const stallCount = () => Object.values(biz().stock).reduce((a, n) => a + n, 0);
const districtsOpen = () => DISTRICTS.filter((d) => S.visited && S.visited[d.id]).length || 1;
function expNew() {
  const B = biz(),
    items = bulkItems();
  if (!items.length) return;
  const item = items[items.length - 1],
    n = 20 + 5 * rankIdx(),
    pay = Math.round((n * bizUnit(item) * priceMult() * 0.8) / 50) * 50;
  B.exp = { item, n, pay, due: S.day + 5 };
  B.expLast = S.day;
  sms(
    'Rook',
    `Got a buyer across the water. ${n} ${ITEMS[item].name} at the airfield within 5 days. ${fmt(pay)}, wired clean.`,
    'good',
  );
}
// Every night. Returns nothing; tells you what came in.
function bizDay() {
  if (!S.biz && !bizOpen(bizFirst())) return;
  const B = biz(),
    out = [];
  if (B.wash && S.dirty > 0) {
    const a = Math.min(S.dirty, BZ().washCap),
      net = Math.round(a * (1 - BZ().washFee));
    S.dirty -= a;
    S.clean += net;
    led('wash', net - a); // the fee is a laundering cost, not business income
    S.stats.laundered = (S.stats.laundered || 0) + a;
    out.push(`car wash cleaned ${fmt(a)} (+${fmt(net)} clean)`);
    earnRep('biz', 1, 4);
  }
  if (B.stall && stallCount()) {
    let left = BZ().stallPerDay,
      cash = 0,
      sold = 0;
    // cooked food sells over the counter for clean money, up to 4 plates a night
    let plates = 0,
      food = 0;
    for (const id of Object.keys(B.stock).filter((k) => MEALS[k])) {
      const q = Math.min(4 - plates, B.stock[id]);
      if (q <= 0) continue;
      B.stock[id] -= q;
      if (!B.stock[id]) delete B.stock[id];
      plates += q;
      food += q * mealPrice(id);
    }
    if (plates) {
      S.clean += food;
      led('biz', food);
      earnRep('cook', 1, 3);
      out.push(`the stall served ${plates} plate${plates > 1 ? 's' : ''} for ${fmt(food)} clean`);
    }
    const ids = Object.keys(B.stock)
      .filter((k) => !MEALS[k])
      .sort((a, b) => bizUnit(b) - bizUnit(a));
    for (const id of ids) {
      const q = Math.min(left, B.stock[id]);
      if (!q) continue;
      B.stock[id] -= q;
      if (!B.stock[id]) delete B.stock[id];
      left -= q;
      sold += q;
      cash += Math.round(q * bizUnit(id) * priceMult() * DIST.board.buy * BZ().stallCut);
    }
    S.dirty += cash;
    led('biz', cash);
    S.stats.sold = (S.stats.sold || 0) + sold;
    if (sold) out.push(`the stall sold ${sold} for ${fmt(cash)}${stallCount() ? '' : ' and is empty'}`);
    if (sold) earnRep('biz', 1, 4);
  }
  if (B.fam) {
    S.clean += BZ().famPay;
    led('biz', BZ().famPay);
    if (!flAway()) loveUp(1);
    out.push(`${B.fam} made ${fmt(BZ().famPay)} clean`);
    earnRep('biz', 2, 4);
  }
  if (bizOpen(BZ().cutCh)) {
    const t = BZ().cutPerDistrict * districtsOpen();
    S.dirty += t;
    led('biz', t);
    out.push(`the city's cut came to ${fmt(t)}`);
  }
  if (bizOpen(BZ().exportCh)) {
    if (B.exp && S.day > B.exp.due) {
      B.exp = null;
      sms('Rook', 'Buyer walked. I will call when there is another.', 'bad');
    } else if (!B.exp && S.day - (B.expLast || 0) >= 7) expNew();
  }
  if (out.length) toast('Overnight: ' + out.join(', ') + '.', 'good');
}
function bizMenu() {
  const B = biz(),
    acts = [];
  const row = (ch, title, body, btn, dis, f) => {
    if (!bizOpen(ch))
      return `<div class="item" style="opacity:.5"><div><b>${title}</b><br><span class="k">Opens in Chapter ${ch}.</span></div></div>`;
    let b = '';
    if (btn) {
      acts.push(f);
      b = `<button class="mini" data-a="${acts.length - 1}" ${dis ? 'disabled' : ''}>${btn}</button>`;
    }
    return `<div class="item"><div style="flex:1"><b>${title}</b><br><span class="k">${body}</span></div>${b}</div>`;
  };
  const buy = (cost, clean, done) => () => {
    if (clean) S.clean -= cost;
    else pay(cost);
    done();
    sfx('rare');
    bizMenu();
  };
  const ex = B.exp,
    atMesa = S.scene === 'town' && districtAt(S.px, S.py).id === 'mesa';
  const html =
    row(
      BZ().washCh,
      'Suds & Shine Car Wash',
      B.wash
        ? `Yours. Every night it cleans up to ${fmt(BZ().washCap)} of the dirty cash on you for a ${Math.round(BZ().washFee * 100)}% fee. Nothing to do.`
        : `Teal knows a seller. Cleans up to ${fmt(BZ().washCap)} of your dirty cash every night for a ${Math.round(BZ().washFee * 100)}% fee, on top of the laundry and the casino.`,
      B.wash ? '' : `Buy · ${fmt(BZ().washCost)} clean`,
      S.clean < BZ().washCost,
      buy(BZ().washCost, true, () => {
        B.wash = true;
        toast('The car wash is yours. It starts tonight.', 'lvl');
      }),
    ) +
    row(
      BZ().scannerCh,
      'Police scanner',
      B.scanner
        ? 'Clipped to your belt. Cops take about a third longer to get suspicious of you.'
        : 'Sly can get one. You hear patrols coming, so cops take about a third longer to get suspicious of you.',
      B.scanner ? '' : `Buy · ${fmt(BZ().scannerCost)}`,
      S.clean + S.dirty < BZ().scannerCost,
      buy(BZ().scannerCost, false, () => {
        B.scanner = true;
        toast('Scanner on. You can hear them coming now.', 'lvl');
      }),
    ) +
    row(
      BZ().stallCh,
      'Boardwalk stall',
      B.stall
        ? `Stocked with ${stallCount()}. Sells up to ${BZ().stallPerDay} a night at ${Math.round(BZ().stallCut * 100)}% of Boardwalk prices, plus up to 4 plates of anything you cooked for clean money. No heat, no flooding.`
        : `A souvenir stand with a second shelf. Stock it with product and it sells up to ${BZ().stallPerDay} a night at ${Math.round(BZ().stallCut * 100)}% of Boardwalk prices, with no heat.`,
      B.stall ? (bizSellable().length ? 'Stock everything you carry' : '') : `Buy · ${fmt(BZ().stallCost)}`,
      B.stall ? false : S.clean + S.dirty < BZ().stallCost,
      B.stall
        ? () => {
            let n = 0;
            for (const id of bizSellable()) {
              const q = countItem(id);
              removeItem(id, q);
              B.stock[id] = (B.stock[id] || 0) + q;
              n += q;
            }
            toast(`${n} put on the shelf. The stall holds ${stallCount()}.`, 'good');
            bizMenu();
          }
        : buy(BZ().stallCost, false, () => {
            B.stall = true;
            toast('The stall is yours. Stock it from this menu.', 'lvl');
          }),
    ) +
    row(
      BZ().exportCh,
      'Export contract',
      ex
        ? `Rook wants <b>${ex.n} ${ITEMS[ex.item].name}</b> at Mesa Airfield by Day ${ex.due}. Pays <b>${fmt(ex.pay)} clean</b>. You carry ${countItem(ex.item)}.${atMesa ? '' : ' Get to the airfield to hand it over.'}`
        : 'No contract right now. Rook texts a new one about once a week: a big load, paid in clean money.',
      ex ? `Hand over ${ex.n}` : '',
      !ex || !atMesa || countItem(ex.item) < ex.n,
      () => {
        removeItem(ex.item, ex.n);
        S.clean += ex.pay;
        led('jobs', ex.pay);
        S.stats.sold = (S.stats.sold || 0) + ex.n;
        S.stats.exports = (S.stats.exports || 0) + 1;
        gainXP('hustle', ex.n * 4);
        B.exp = null;
        closeModal();
        celebrate({
          kind: 'goal',
          kicker: 'EXPORT DELIVERED',
          title: `+${fmt(ex.pay)}`,
          sub: 'Wired clean.',
          col: '#7cf0a0',
          listHead: 'ON THE PLANE',
          list: [`${ex.n} ${ITEMS[ex.item].name}`],
          dur: 4500,
          sound: 'rare',
        });
      },
    ) +
    row(
      BZ().exportCh,
      'Offshore account',
      `Rook's banker across the water. Wire dirty cash out, buy stock with it, sell, and it comes home clean: up to ${fmt(offCap())} a week. Slow, and the market can bite.`,
      'Open',
      false,
      offMenu,
    ) +
    row(
      BZ().famCh,
      B.fam || 'A family business',
      B.fam
        ? `Open for business. Brings in ${fmt(BZ().famPay)} clean a day and a little family bond. Nathan picked the name.`
        : `Something real, with your name nowhere near anything else. ${fmt(BZ().famPay)} clean a day and family bond. Nathan gets to name it.`,
      B.fam ? '' : `Open one · ${fmt(BZ().famCost)} clean`,
      S.clean < BZ().famCost || flAway(),
      () => bizName(),
    ) +
    row(
      BZ().cutCh,
      "The city's cut",
      `Every district you've opened pays ${fmt(BZ().cutPerDistrict)} a day, dirty. Right now: ${fmt(BZ().cutPerDistrict * districtsOpen())} a night from ${districtsOpen()} districts.`,
    );
  openModal('Businesses', `<p class="k">More of these open as the story goes on.</p>${html}`, [erBack], acts);
}
function bizName() {
  talk({
    style: 'scene',
    look: NATHAN,
    name: 'Nathan',
    tag: 'FAMILY',
    title: 'What do we call it?',
    text: '<p>Nathan hands you a list of business names. Most of them involve sharks.</p>',
    choices: BIZ_FAM_NAMES.map((nm) => ({
      l: nm,
      fx: [['Bond +8', 'up']],
      f: () => {
        S.clean -= BZ().famCost;
        biz().fam = nm;
        loveUp(8);
        closeModal();
        celebrate({
          kind: 'ch',
          kicker: 'GRAND OPENING',
          title: nm,
          col: '#ffd56a',
          listHead: 'YOU GOT',
          list: [`${fmt(BZ().famPay)} clean every day`, 'Family bond every day'],
          sound: 'rare',
        });
      },
    })).concat([{ l: 'Not yet', f: closeModal }]),
  });
}
