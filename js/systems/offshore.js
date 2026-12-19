'use strict';
// ---------- OFFSHORE ACCOUNT: the big, slow way to wash money through the stock market ----------
// Opens in Chapter 11 (Across the Bay), when Rook puts you onto his banker across the water.
// Wire dirty cash out (it lands 2 nights later, less a wire fee), put it into stocks there, and once
// you sell, the proceeds are clean and can be wired home, up to a weekly cap that grows with Player.
// Wired money can only buy stock, so every dollar rides the market for at least one night: shares
// bought today can't be sold until tomorrow. No Treasury fund (no hiding in cash).
// Save: S.off { wires: [{a, day}], cash, clean, sh: {sym: n}, basis: {sym: $}, held: {sym: day},
//               wk (week number of the last withdrawal), out (withdrawn that week), intro }.
const OFF = { min: 1000, nights: 2, ch: 10, capBase: 50000, capPer: 10000 };
const offFee = () => (typeof BAL !== 'undefined' && BAL.offshoreFee != null ? BAL.offshoreFee : 0.05);
const off = () =>
  S.off ||
  (S.off = { wires: [], cash: 0, clean: 0, sh: {}, basis: {}, held: {}, wk: -1, out: 0, intro: false });
const offOpen = () => S.story.ch >= OFF.ch;
const offWeek = () => Math.floor((S.day - 1) / 7);
const offCap = () => OFF.capBase + OFF.capPer * lvl('player');
const offLeft = () => {
  const O = off();
  return Math.max(0, offCap() - (O.wk === offWeek() ? O.out : 0));
};
const offStocks = () => STOCKS2.filter((d) => d.sec !== 'Bonds');
const offPort = () => (S.stocks || []).reduce((a, o) => a + (off().sh[o.s] || 0) * o.p, 0);
const offPending = () => off().wires.reduce((a, w) => a + w.a, 0);
// Send dirty cash out. Returns true if it went.
function offWire(a) {
  a = Math.floor(a);
  if (!offOpen()) return false;
  if (a < OFF.min) return (toast(`The bank won't take a wire under ${fmt(OFF.min)}.`, 'bad'), false);
  if (S.dirty < a) return (toast('Not enough dirty cash.', 'bad'), false);
  S.dirty -= a;
  off().wires.push({ a, day: S.day });
  toast(`Wired ${fmt(a)} offshore. It lands in ${OFF.nights} nights.`, 'good');
  return true;
}
onMorning(() => offNight(), 100);
// Every night: wires that have waited long enough land in the account, less the fee.
function offNight() {
  if (!S.off && !offOpen()) return;
  const O = off();
  if (offOpen() && !O.intro) {
    O.intro = true;
    sms(
      'Rook',
      'The man who handles my money across the water will take yours. Wire it to him, buy something that trades, sell it, and it comes home clean. Big money, slow money. Errands → Businesses, or the Bank app on your phone.',
      'good',
    );
  }
  const land = O.wires.filter((w) => S.day - w.day >= OFF.nights);
  if (!land.length) return;
  O.wires = O.wires.filter((w) => S.day - w.day < OFF.nights);
  const a = land.reduce((t, w) => t + w.a, 0),
    fee = Math.round(a * offFee());
  O.cash += a - fee;
  led('wash', -fee);
  S.stats.laundered = (S.stats.laundered || 0) + a;
  S.stats.offWired = (S.stats.offWired || 0) + a;
  setTimeout(
    () =>
      toast(`Offshore: ${fmt(a - fee)} landed (${fmt(fee)} wire fee). Put it into stock to wash it.`, 'good'),
    1600,
  );
}
// Buy (q > 0) or sell (q < 0) shares in the offshore account. Buys spend wired cash first.
function offTrade(sym, q) {
  const O = off(),
    o = S.stocks.find((x) => x.s === sym),
    d = SDEF(sym);
  if (!q || !o || d.sec === 'Bonds') return false;
  if (!marketOpen()) return (toast('Market is closed.', 'bad'), false);
  if (d.tier > stockTier()) return (toast(`Needs Player Lv ${[0, 1, 2, 3, 5][d.tier]}.`, 'bad'), false);
  const pos = O.sh[sym] || 0;
  if (q > 0) {
    const cost = o.p * q;
    if (O.cash + O.clean < cost) return (toast('Not enough in the account.', 'bad'), false);
    const fromCash = Math.min(O.cash, cost);
    O.cash -= fromCash;
    O.clean -= cost - fromCash;
    O.sh[sym] = pos + q;
    O.basis[sym] = (O.basis[sym] || 0) + cost;
    O.held[sym] = S.day;
    gainXP('player', Math.min(10, 1 + Math.floor(cost / 2000)));
    return true;
  }
  const n = Math.min(-q, pos);
  if (n < 1) return false;
  if (O.held[sym] === S.day)
    return (toast('Bought today. The bank lets you sell it tomorrow.', 'bad'), false);
  const avg = O.basis[sym] / pos,
    gain = (o.p - avg) * n;
  O.basis[sym] -= avg * n;
  O.sh[sym] = pos - n;
  if (!O.sh[sym]) {
    delete O.sh[sym];
    delete O.basis[sym];
    delete O.held[sym];
  }
  O.clean += o.p * n;
  S.stats.stockGain += gain;
  if (gain > 0) gainXP('player', Math.min(40, Math.ceil(gain / 25)));
  return true;
}
// Wire clean money home, up to what's left of this week's cap.
function offHome(a) {
  const O = off();
  a = Math.floor(Math.min(a, O.clean, offLeft()));
  if (a < 1) return false;
  if (O.wk !== offWeek()) {
    O.wk = offWeek();
    O.out = 0;
  }
  O.clean -= a;
  O.out += a;
  S.clean += a;
  toast(`${fmt(a)} wired home, clean.`, 'good');
  return true;
}
function offMenu() {
  if (!offOpen()) return toast('Opens in Chapter 11.', 'bad');
  stocksSync();
  const O = off(),
    acts = [],
    open = marketOpen(),
    tier = stockTier();
  const rows = offStocks()
    .map((d) => {
      const o = S.stocks.find((x) => x.s === d.s),
        sh = O.sh[d.s] || 0,
        ch = (o.p / o.open - 1) * 100,
        locked = d.tier > tier;
      acts.push(() => offDetail(d.s));
      return `<tr style="${locked ? 'opacity:.5' : ''}"><td><b>${d.s}</b><br><span class="k">${d.n}</span></td><td>$${o.p.toFixed(2)}<br><span class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%</span></td><td>${spark(o.hist.slice(-20).concat([o.p]))}</td><td>${sh ? `<b>${sh}</b>${O.held[d.s] === S.day ? '<br><span class="k">sell tomorrow</span>' : ''}` : '—'}</td><td><button class="mini" data-a="${acts.length - 1}">${locked ? `Player ${[0, 1, 2, 3, 5][d.tier]}` : 'Trade'}</button></td></tr>`;
    })
    .join('');
  const pend = O.wires.length
    ? O.wires.map((w) => `${fmt(w.a)} lands Day ${w.day + OFF.nights}`).join(' · ')
    : 'none';
  const left = offLeft();
  const wire = (a) => () => {
    offWire(a);
    offMenu();
  };
  const home = () => {
    offHome(O.clean);
    offMenu();
  };
  openModal(
    'Offshore account · Bayside Trust',
    `<p class="k">Wire dirty cash out, buy stock with it, sell, and the proceeds come home clean. Wires take ${OFF.nights} nights and cost ${Math.round(offFee() * 100)}%. Shares can't be sold the day you buy them. The market can eat your money.</p>
  <p>Wired cash <b>${fmt(Math.floor(O.cash))}</b> <span class="k">(stock only)</span> · In stock <b>${fmt(Math.round(offPort()))}</b> · Clean, ready to send home <b class="up">${fmt(Math.floor(O.clean))}</b></p>
  <p>On the way: <span class="k">${pend}</span></p>
  <p>Can send home this week: <b>${fmt(left)}</b> of ${fmt(offCap())} <span class="k">(resets Monday; grows with Player level)</span> · Dirty on you ${fmt(Math.floor(S.dirty))}</p>
  <p>Market is <b class="${open ? 'up' : 'down'}">${open ? 'OPEN' : 'CLOSED'}</b> <span class="k">(Mon–Fri 9:30am–4pm)</span></p>
  <table class="stk"><tr><th>Ticker</th><th>Price</th><th>Trend</th><th>Own</th><th></th></tr>${rows}</table>`,
    [
      { l: `Wire ${fmt(5000)}`, dis: S.dirty < 5000, f: wire(5000) },
      { l: `Wire ${fmt(25000)}`, dis: S.dirty < 25000, f: wire(25000) },
      {
        l: `Wire all (${fmt(Math.floor(S.dirty))})`,
        dis: S.dirty < OFF.min,
        f: wire(S.dirty),
      },
      { l: `Send home ${fmt(Math.floor(Math.min(O.clean, left)))}`, dis: O.clean < 1 || left < 1, f: home },
      closeBtn,
    ],
    acts,
  );
}
function offDetail(sym, qty) {
  const O = off(),
    o = S.stocks.find((x) => x.s === sym),
    d = SDEF(sym),
    sh = O.sh[sym] || 0,
    funds = O.cash + O.clean;
  const q = qty || (o.p > 200 ? 10 : o.p > 40 ? 50 : 100);
  const maxBuy = Math.floor(funds / o.p),
    pl = sh ? sh * o.p - O.basis[sym] : 0,
    today = O.held[sym] === S.day;
  const go = (n) => () => {
    offTrade(sym, n);
    offDetail(sym, q);
  };
  const shut = !marketOpen() || d.tier > stockTier();
  openModal(
    `Offshore · ${sym} · ${d.n}`,
    `<div style="font-size:28px;font-weight:900">$${o.p.toFixed(2)} <span class="${o.p >= o.open ? 'up' : 'down'}" style="font-size:15px">${o.p >= o.open ? '+' : ''}${((o.p / o.open - 1) * 100).toFixed(2)}% today</span></div>
  <p class="k">${d.sec} · volatility ${d.vol < 0.01 ? 'very low' : d.vol < 0.02 ? 'low' : d.vol < 0.035 ? 'medium' : d.vol < 0.06 ? 'high' : 'extreme'}</p>${chartSVG(o.hist.concat([o.p]))}
  <p>${sh ? `You own <b>${sh}</b> · worth ${fmt(Math.round(sh * o.p))} · P/L <b class="${pl >= 0 ? 'up' : 'down'}">${pl >= 0 ? '+' : ''}${fmt(Math.round(pl))}</b>${today ? ' · <b class="down">bought today, sell tomorrow</b>' : ''}` : 'No position.'}</p>
  <p>Order: <b>${q}</b> shares (${fmt(Math.round(q * o.p))}) · Account ${fmt(Math.floor(funds))}${!marketOpen() ? ' · <b class="down">Market closed</b>' : ''}</p>`,
    [
      { l: '−', f: () => offDetail(sym, Math.max(1, Math.floor(q / 2))) },
      { l: '+', f: () => offDetail(sym, q * 2) },
      { l: `Buy ${q}`, dis: shut || funds < o.p * q, f: go(q) },
      { l: `Buy max (${maxBuy})`, dis: shut || maxBuy < 1, f: go(maxBuy) },
      { l: `Sell ${Math.min(q, sh)}`, dis: shut || sh < 1 || today, f: go(-Math.min(q, sh)) },
      { l: 'Sell all', dis: shut || sh < 1 || today, f: go(-sh) },
      { l: 'Back', f: offMenu },
    ],
  );
}
