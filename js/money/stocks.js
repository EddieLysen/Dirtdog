'use strict';
// ---------- STOCKS ----------
// tier: Player level needed to trade it. div: yearly dividend yield, paid weekly on Mondays.
const STOCKS2 = [
  { s: 'TBIL', n: 'Treasury Money Fund', sec: 'Bonds', p: 100, vol: 0.0006, mu: 0.00014, div: 0.04, tier: 0 },
  {
    s: 'PPX',
    n: 'Port Paloma 500 ETF',
    sec: 'Index fund',
    p: 310,
    vol: 0.009,
    mu: 0.0004,
    div: 0.016,
    tier: 0,
  },
  { s: 'HCRE', n: 'Hillcrest REIT', sec: 'Real estate', p: 71, vol: 0.013, mu: 0.0003, div: 0.06, tier: 1 },
  { s: 'GCR', n: 'Golden Coast Resorts', sec: 'Casinos', p: 64, vol: 0.022, mu: 0.0004, div: 0.015, tier: 2 },
  { s: 'TWG', n: 'Tidewater Gaming', sec: 'Casinos', p: 38, vol: 0.025, mu: 0.0004, div: 0, tier: 2 },
  { s: 'GRNL', n: 'Greenleaf Holdings', sec: 'Cannabis', p: 12, vol: 0.045, mu: 0.0004, div: 0, tier: 3 },
  { s: 'PCOIN', n: 'PalomaCoin Trust', sec: 'Crypto', p: 46, vol: 0.08, mu: 0.0006, div: 0, tier: 4 },
];
const SDEF = (s) => STOCKS2.find((d) => d.s === s);
const SEC_NEWS = {
  Casinos: [
    ['tourism surges', 'record weekend crowds'],
    ['gaming tax hike proposed', 'convention cancellations'],
  ],
  Crypto: [
    ['big fund buys in', 'ETF approval rumors'],
    ['exchange hacked', 'regulators crack down'],
  ],
  Cannabis: [
    ['legalization bill advances', 'big retailer deal'],
    ['federal raid headlines', 'tax hike proposed'],
  ],
  'Real estate': [
    ['mortgage rates fall', 'home sales jump'],
    ['office vacancies climb', 'rates tick higher'],
  ],
};
// Prices are kept to a hundredth of a cent and charts to the cent. At full precision the price history was
// more than half of a save.
const stkP = (v) => Math.round(v * 1e4) / 1e4;
const stkC = (v) => Math.round(v * 100) / 100;
function stocksSync() {
  S.stocks = S.stocks || [];
  for (const d of STOCKS2) {
    let o = S.stocks.find((x) => x.s === d.s);
    if (!o) {
      const h = [d.p];
      for (let i = 0; i < 39; i++) h.unshift(h[0] * Math.exp(-d.mu + d.vol * randn('market') * 0.8));
      o = { s: d.s, p: d.p, open: d.p, hist: h.slice(0, -1).map(stkC) };
      S.stocks.push(o);
    }
    if (!o.earn) o.earn = S.day + 3 + Math.floor(rnd('market') * 10);
    if (!o.intra) o.intra = [stkC(o.p)];
  }
  S.stocks = STOCKS2.map((d) => S.stocks.find((x) => x.s === d.s));
}
function stepStocks(dt) {
  stocksSync();
  S.stocks.forEach((o) => {
    const d = SDEF(o.s);
    o.p = stkP(Math.max(0.5, o.p * Math.exp(d.mu * dt + d.vol * Math.sqrt(dt) * randn('market') * 1.4)));
    // which points the intraday chart keeps: its own stream, so it never shifts the market's rolls
    if (rnd('chart') < 0.25) {
      o.intra.push(stkC(o.p));
      if (o.intra.length > 80) o.intra.shift();
    }
  });
}
onMorning(() => overnightStocks(), 10);
function overnightStocks() {
  stocksSync();
  const crash = rnd('market') < 0.025,
    rally = rnd('market') < 0.035;
  if (crash) S.news.unshift(`Day ${S.day}: Markets tumble on recession fears.`);
  if (rally) S.news.unshift(`Day ${S.day}: Stocks rally after a rate cut.`);
  let secHit = null;
  // 4 sectors at 11% a weekday: the same odds per sector as when there were 9 at 25%
  if (isWeekday() && rnd('market') < 0.11) {
    const secs = Object.keys(SEC_NEWS);
    const sec = pick(secs),
      up = rnd('market') < 0.5;
    secHit = { sec, g: (up ? 1 : -1) * (0.03 + rnd('market') * 0.06) };
    S.news.unshift(
      `Day ${S.day}: ${sec}: ${pick(SEC_NEWS[sec][up ? 0 : 1])} (${up ? '+' : ''}${(secHit.g * 100).toFixed(0)}% sector move)`,
    );
  }
  const ev = S.mktEvents;
  S.mktEvents = [];
  S.stocks.forEach((o) => {
    const d = SDEF(o.s);
    let g = randn('market') * d.vol * 0.6;
    if (crash && d.sec !== 'Bonds') g -= (0.05 + rnd('market') * 0.05) * (d.vol / 0.02);
    if (rally && d.sec !== 'Bonds') g += (0.02 + rnd('market') * 0.03) * (d.vol / 0.02);
    if (secHit && secHit.sec === d.sec) g += secHit.g;
    for (const e of ev)
      if (e.s === o.s) {
        g += e.g;
        S.news.unshift(`Day ${S.day}: ${d.n} ${e.why} (${e.g > 0 ? '+' : ''}${(e.g * 100).toFixed(0)}%)`);
      }
    if (o.earn <= S.day && isWeekday() && d.sec !== 'Bonds' && d.sec !== 'Index fund') {
      const up = rnd('market') < 0.55,
        wild = d.sec === 'Crypto';
      const mag = (wild ? 0.12 + rnd('market') * 0.3 : 0.03 + rnd('market') * 0.13) * (up ? 1 : -1);
      g += mag;
      const pool = up ? NEWS_UP : NEWS_DN;
      S.news.unshift(
        `Day ${S.day}: EARNINGS · ${d.n} ${pick(pool)} (${up ? '+' : ''}${(mag * 100).toFixed(0)}%)`,
      );
      o.earn = S.day + 10 + Math.floor(rnd('market') * 6);
    }
    o.p = stkP(Math.max(0.5, o.p * Math.exp(g)));
    o.hist.push(stkC(o.p));
    if (o.hist.length > 60) o.hist.shift();
    o.open = o.p;
    o.intra = [stkC(o.p)];
  });
  // dividends on Monday
  if ((S.day - 1) % 7 === 0) {
    let paid = 0;
    for (const o of S.stocks) {
      const d = SDEF(o.s),
        sh = S.shares[o.s] || 0;
      if (d.div && sh > 0) paid += (sh * o.p * d.div) / 52;
    }
    if (paid >= 1) {
      paid = Math.round(paid);
      S.clean += paid;
      S.stats.divs = (S.stats.divs || 0) + paid;
      setTimeout(() => toast(`Dividends paid: ${fmt(paid)} clean.`, 'good'), 1400);
    }
  }
  S.news = S.news.slice(0, 10);
}
function stockEvent(s, g, why) {
  S.mktEvents.push({ s, g, why });
}
const portValue = () => (S.stocks || []).reduce((a, o) => a + (S.shares[o.s] || 0) * o.p, 0);
const stockTier = () => Math.min(4, [0, 1, 2, 3, 3, 4, 4, 4, 4, 4, 4][lvl('player')]);
function chartSVG(h, w = 560, ht = 150, col) {
  const mn = Math.min(...h),
    mx = Math.max(...h);
  const pts = h
    .map(
      (v, i) =>
        `${((i / (h.length - 1 || 1)) * w).toFixed(1)},${(ht - 6 - ((v - mn) / (mx - mn || 1)) * (ht - 12)).toFixed(1)}`,
    )
    .join(' ');
  const up = h[h.length - 1] >= h[0];
  const c = col || (up ? '#3a9a3a' : '#c8302a');
  return `<svg width="100%" viewBox="0 0 ${w} ${ht}" role="img" aria-label="Price chart" style="background:#fbf3df;border:2px solid #d8b88a;border-radius:6px"><polyline points="0,${ht} ${pts} ${w},${ht}" fill="${c}22" stroke="none"/><polyline points="${pts}" fill="none" stroke="${c}" stroke-width="2"/><text x="6" y="14" font-size="11" font-family="Nunito" font-weight="800" fill="#77502c">$${mx.toFixed(2)}</text><text x="6" y="${ht - 4}" font-size="11" font-family="Nunito" font-weight="800" fill="#77502c">$${mn.toFixed(2)}</text></svg>`;
}
function netMenu() {
  stocksSync();
  const open = marketOpen(),
    acts = [],
    tier = stockTier();
  const rows = S.stocks
    .map((o) => {
      const d = SDEF(o.s);
      const sh = S.shares[o.s] || 0;
      const ch = (o.p / o.open - 1) * 100,
        ch5 = (o.p / o.hist[Math.max(0, o.hist.length - 20)] - 1) * 100;
      const locked = d.tier > tier;
      acts.push(() => stockDetail(o.s));
      return `<tr style="${locked ? 'opacity:.5' : ''}"><td><b>${o.s}</b><br><span class="k">${d.n}</span></td><td class="k">${d.sec}${d.div ? `<br>${(d.div * 100).toFixed(1)}% div` : ''}</td><td>$${o.p.toFixed(2)}<br><span class="${ch >= 0 ? 'up' : 'down'}">${ch >= 0 ? '+' : ''}${ch.toFixed(1)}%</span></td><td>${spark(o.hist.slice(-20).concat([o.p]))}<br><span class="k ${ch5 >= 0 ? 'up' : 'down'}">20d ${ch5 >= 0 ? '+' : ''}${ch5.toFixed(1)}%</span></td><td class="k">${d.sec === 'Bonds' || d.sec === 'Index fund' ? '—' : `Day ${o.earn}`}</td><td>${sh ? `<b class="${sh < 0 ? 'down' : ''}">${sh < 0 ? 'Short ' : ''}${Math.abs(sh)}</b>` : '—'}</td>
    <td><button class="mini" data-a="${acts.length - 1}">${locked ? `Player ${[0, 1, 2, 3, 5][d.tier]}` : 'Trade'}</button></td></tr>`;
    })
    .join('');
  const unreal = S.stocks.reduce((a, o) => {
    const sh = S.shares[o.s] || 0;
    if (!sh) return a;
    return a + sh * o.p - (S.basis[o.s] || 0);
  }, 0);
  openModal(
    "Adel's Exchange · Brokerage terminal",
    `<p>Market is <b class="${open ? 'up' : 'down'}">${open ? 'OPEN' : 'CLOSED'}</b> <span class="k">(Mon–Fri 9:30am–4pm). Clean cash only.</span></p>
  <p>Clean ${fmt(S.clean)} · Portfolio ${fmt(portValue())} · Unrealized <b class="${unreal >= 0 ? 'up' : 'down'}">${unreal >= 0 ? '+' : ''}${fmt(Math.round(unreal))}</b> · Realized <b class="${S.stats.stockGain >= 0 ? 'up' : 'down'}">${fmt(Math.round(S.stats.stockGain))}</b>${S.stats.divs ? ` · Dividends ${fmt(S.stats.divs)}` : ''}</p>
  <p class="k stk-help">Your Player level unlocks riskier stocks: Lv 1 property, Lv 2 casinos, Lv 3 cannabis, Lv 5 crypto. Dividends pay every Monday. Earnings days move stocks hard.</p>
  <table class="stk"><tr><th>Ticker</th><th>Sector</th><th>Price</th><th>Trend</th><th>Earnings</th><th>Own</th><th></th></tr>${rows}</table>
  <p style="margin-top:12px" class="k">NEWS</p>${S.news.map((n) => `<p style="margin:0 0 4px">· ${n}</p>`).join('')}`,
    [closeBtn],
    acts,
  );
}
function stockDetail(sym, qty) {
  const o = S.stocks.find((x) => x.s === sym),
    d = SDEF(sym);
  const open = marketOpen(),
    tier = stockTier(),
    locked = d.tier > tier;
  const sh = S.shares[sym] || 0,
    b = S.basis[sym] || 0;
  const q = qty || (o.p > 200 ? 1 : o.p > 40 ? 5 : 10);
  const hist = o.hist.concat([o.p]);
  const hi = Math.max(...hist.slice(-30)),
    lo = Math.min(...hist.slice(-30));
  const avg = sh ? b / sh : 0,
    pl = sh * o.p - b;
  const maxBuy = Math.floor(S.clean / o.p);
  const btn = (l, dis, f) => ({ l, dis: dis || !open || locked, f });
  openModal(
    `${sym} · ${d.n}`,
    `<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><div style="font-size:30px;font-weight:900">$${o.p.toFixed(2)} <span class="${o.p >= o.open ? 'up' : 'down'}" style="font-size:16px">${o.p >= o.open ? '+' : ''}${((o.p / o.open - 1) * 100).toFixed(2)}% today</span></div><div class="k">${d.sec} · volatility ${d.vol < 0.01 ? 'very low' : d.vol < 0.02 ? 'low' : d.vol < 0.035 ? 'medium' : d.vol < 0.06 ? 'high' : 'extreme'}${d.div ? ` · ${(d.div * 100).toFixed(1)}% dividend` : ''}</div></div>
  <p class="k" style="margin:8px 0 4px">Last ${hist.length} days</p>${chartSVG(hist)}<p class="k" style="margin:8px 0 4px">Today</p>${chartSVG(o.intra.length > 1 ? o.intra.concat([o.p]) : [o.open, o.p], 560, 70)}
  <p>30-day high $${hi.toFixed(2)} · low $${lo.toFixed(2)}${d.sec !== 'Bonds' && d.sec !== 'Index fund' ? ` · next earnings Day ${o.earn}` : ''}</p>
  <p>${sh ? `You own <b>${sh}</b> at avg $${avg.toFixed(2)} · value ${fmt(Math.round(sh * o.p))} · P/L <b class="${pl >= 0 ? 'up' : 'down'}">${pl >= 0 ? '+' : ''}${fmt(Math.round(pl))}</b>` : 'No position.'}</p>
  <p>Order size: <b>${q}</b> shares (${fmt(Math.round(q * o.p))}) · Clean ${fmt(S.clean)}${locked ? ` · <b class="down">Needs Player Lv ${[0, 1, 2, 3, 5][d.tier]}</b>` : ''}${!open ? ' · <b class="down">Market closed</b>' : ''}</p>`,
    [
      { l: '−', f: () => stockDetail(sym, Math.max(1, Math.floor(q / 2))) },
      { l: '+', f: () => stockDetail(sym, q * 2) },
      btn(`Buy ${q}`, S.clean < o.p * q, () => {
        trade(o, q);
        stockDetail(sym, q);
      }),
      btn(`Buy max (${maxBuy})`, maxBuy < 1, () => {
        trade(o, maxBuy);
        stockDetail(sym, q);
      }),
      btn(`Sell ${Math.min(q, sh) || q}`, sh < 1, () => {
        trade(o, -Math.min(q, sh));
        stockDetail(sym, q);
      }),
      btn('Sell all', sh < 1, () => {
        trade(o, -sh);
        stockDetail(sym, q);
      }),
      { l: 'Back', f: netMenu },
    ],
  );
}
// Buy (q > 0) or sell (q < 0) shares with clean cash. You can only sell what you own.
function trade(o, q) {
  if (!q) return;
  if (stkView)
    return toast("Prices only. Trade at Adel's Exchange (or get an Encrypted phone and Player Lv 3).", 'bad');
  let pos = S.shares[o.s] || 0,
    basis = S.basis[o.s] || 0;
  const p = o.p;
  if (q > 0) {
    const cost = p * q;
    if (S.clean < cost) return toast('Not enough clean cash.', 'bad');
    S.clean -= cost;
    pos += q;
    basis += cost;
    // no XP for buying: Player XP comes from selling at a profit, so buying and selling back earns nothing
  } else {
    const c = Math.min(-q, pos);
    if (c < 1) return;
    const avg = basis / pos,
      gain = (p - avg) * c;
    basis -= avg * c;
    pos -= c;
    S.clean += p * c;
    S.stats.stockGain += gain;
    if (gain >= 1) gainXP('player', Math.min(40, Math.ceil(gain / 10))); // a real profit, not rounding
    if (pos === 0) basis = 0;
  }
  S.shares[o.s] = pos;
  S.basis[o.s] = basis;
  S.stats.portPeak = Math.max(S.stats.portPeak, portValue());
}
// Old saves, law and money (called from fromSave() before the save is merged over a new game):
//  - the case file is gone; a record now holds heat up, so a save whose heat is under that floor keeps it
//    until heat next climbs past the floor (S.recGrace, see heatFloor())
//  - short positions are bought back at the saved price with clean cash, then savings, never below zero
//  - shares of tickers that no longer trade are sold at their saved price (offshore ones stay offshore)
//  - S.stocks keeps the tickers that still trade, with prices and charts rounded
function migrateLawMoney(saved) {
  if (!saved) return;
  delete saved.caseFile;
  if (saved.recGrace === undefined)
    saved.recGrace =
      (saved.heat || 0) < Math.min(BAL.recordFloor.cap, BAL.recordFloor.per * (saved.record || 0));
  if (!Array.isArray(saved.stocks)) return;
  const st = saved.stats || {},
    sh = saved.shares || {},
    bs = saved.basis || {};
  const price = (sym, book) => {
    const o = saved.stocks.find((x) => x && x.s === sym);
    return o && o.p > 0 ? o.p : book;
  };
  const booked = (gain) => {
    if (saved.stats) st.stockGain = (st.stockGain || 0) + gain;
  };
  for (const sym of Object.keys(sh)) {
    const n = sh[sym] || 0,
      b = bs[sym] || 0;
    if (n < 0) {
      const cost = -n * price(sym, b / -n);
      let owe = cost;
      const fromClean = Math.min(owe, Math.max(0, saved.clean || 0));
      saved.clean = (saved.clean || 0) - fromClean;
      owe -= fromClean;
      if (owe > 0 && saved.bank && saved.bank.bal > 0) saved.bank.bal -= Math.min(owe, saved.bank.bal);
      booked(b - cost);
    } else if (!SDEF(sym)) {
      if (n > 0) {
        const got = n * price(sym, b / n);
        saved.clean = (saved.clean || 0) + got;
        booked(got - b);
      }
    } else continue;
    delete sh[sym];
    delete bs[sym];
  }
  const O = saved.off;
  if (O && O.sh)
    for (const sym of Object.keys(O.sh)) {
      if (SDEF(sym)) continue;
      const n = O.sh[sym] || 0,
        b = (O.basis && O.basis[sym]) || 0;
      if (n > 0) {
        const got = n * price(sym, b / n);
        O.clean = (O.clean || 0) + got;
        booked(got - b);
      }
      delete O.sh[sym];
      if (O.basis) delete O.basis[sym];
      if (O.held) delete O.held[sym];
    }
  delete st.shorts;
  saved.stocks = saved.stocks.filter((o) => o && SDEF(o.s));
  for (const o of saved.stocks) {
    o.p = stkP(o.p);
    if (o.open) o.open = stkP(o.open);
    for (const k of ['hist', 'intra']) if (Array.isArray(o[k])) o[k] = o[k].map(stkC);
  }
  if (saved.mktEvents) saved.mktEvents = saved.mktEvents.filter((e) => e && SDEF(e.s));
}

function spark(h) {
  const mn = Math.min(...h),
    mx = Math.max(...h),
    w = 90,
    ht = 20;
  const pts = h
    .map(
      (v, i) =>
        `${((i / (h.length - 1)) * w).toFixed(1)},${(ht - ((v - mn) / (mx - mn || 1)) * ht).toFixed(1)}`,
    )
    .join(' ');
  const up = h[h.length - 1] >= h[0];
  return `<svg width="${w}" height="${ht}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${up ? '#8fe07a' : '#ff6a5a'}" stroke-width="1.5"/></svg>`;
}
