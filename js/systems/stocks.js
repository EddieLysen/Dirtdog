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
  { s: 'PGRD', n: 'Pacific Grid', sec: 'Utilities', p: 42, vol: 0.012, mu: 0.0003, div: 0.045, tier: 1 },
  { s: 'WBF', n: 'Westbank Financial', sec: 'Banks', p: 53, vol: 0.018, mu: 0.0004, div: 0.03, tier: 1 },
  { s: 'HCRE', n: 'Hillcrest REIT', sec: 'Real estate', p: 71, vol: 0.013, mu: 0.0003, div: 0.06, tier: 1 },
  { s: 'BYLN', n: 'Bayline Shipping', sec: 'Industrials', p: 27, vol: 0.02, mu: 0.0003, div: 0.02, tier: 1 },
  { s: 'GCR', n: 'Golden Coast Resorts', sec: 'Casinos', p: 64, vol: 0.022, mu: 0.0004, div: 0.015, tier: 2 },
  { s: 'TWG', n: 'Tidewater Gaming', sec: 'Casinos', p: 38, vol: 0.025, mu: 0.0004, div: 0, tier: 2 },
  { s: 'BRNR', n: 'Burner Mobile', sec: 'Telecom', p: 19, vol: 0.022, mu: 0.0003, div: 0.02, tier: 2 },
  { s: 'NMBS', n: 'Nimbus Cloud', sec: 'Tech', p: 118, vol: 0.03, mu: 0.0008, div: 0, tier: 2 },
  { s: 'VLTA', n: 'Volta Motors', sec: 'EVs', p: 84, vol: 0.038, mu: 0.0007, div: 0, tier: 3 },
  { s: 'GRNL', n: 'Greenleaf Holdings', sec: 'Cannabis', p: 12, vol: 0.045, mu: 0.0004, div: 0, tier: 3 },
  { s: 'SNPH', n: 'Sunset Pharma', sec: 'Biotech', p: 9.5, vol: 0.05, mu: 0.0002, div: 0, tier: 3 },
  { s: 'PCOIN', n: 'PalomaCoin Trust', sec: 'Crypto', p: 46, vol: 0.08, mu: 0.0006, div: 0, tier: 4 },
];
const SDEF = (s) => STOCKS2.find((d) => d.s === s);
const SEC_NEWS = {
  Tech: [
    ['chip shortage eases', 'AI spending boom'],
    ['regulators eye big tech', 'ad spending slumps'],
  ],
  Banks: [
    ['strong deposit growth', 'loan demand jumps'],
    ['loan defaults rise', 'rate cut squeezes margins'],
  ],
  Casinos: [
    ['tourism surges', 'record weekend crowds'],
    ['gaming tax hike proposed', 'convention cancellations'],
  ],
  Biotech: [
    ['sector buyout rumors', 'FDA speeds reviews'],
    ['FDA tightens rules', 'drug pricing crackdown'],
  ],
  Crypto: [
    ['big fund buys in', 'ETF approval rumors'],
    ['exchange hacked', 'regulators crack down'],
  ],
  Cannabis: [
    ['legalization bill advances', 'big retailer deal'],
    ['federal raid headlines', 'tax hike proposed'],
  ],
  EVs: [
    ['battery breakthrough', 'tax credits extended'],
    ['charging network delays', 'lithium prices spike'],
  ],
  Industrials: [
    ['port strike ends', 'shipping rates spike'],
    ['port strike begins', 'freight demand falls'],
  ],
  'Real estate': [
    ['mortgage rates fall', 'home sales jump'],
    ['office vacancies climb', 'rates tick higher'],
  ],
};
function stocksSync() {
  S.stocks = S.stocks || [];
  for (const d of STOCKS2) {
    let o = S.stocks.find((x) => x.s === d.s);
    if (!o) {
      const h = [d.p];
      for (let i = 0; i < 39; i++) h.unshift(h[0] * Math.exp(-d.mu + d.vol * randn('market') * 0.8));
      o = { s: d.s, p: d.p, open: d.p, hist: h.slice(0, -1) };
      S.stocks.push(o);
    }
    if (!o.earn) o.earn = S.day + 3 + Math.floor(rnd('market') * 10);
    if (!o.intra) o.intra = [o.p];
  }
  S.stocks = STOCKS2.map((d) => S.stocks.find((x) => x.s === d.s));
}
function stepStocks(dt) {
  stocksSync();
  S.stocks.forEach((o) => {
    const d = SDEF(o.s);
    o.p = Math.max(0.5, o.p * Math.exp(d.mu * dt + d.vol * Math.sqrt(dt) * randn('market') * 1.4));
    if (Math.random() < 0.25) {
      o.intra.push(o.p);
      if (o.intra.length > 80) o.intra.shift();
    }
  });
}
function overnightStocks() {
  stocksSync();
  const crash = rnd('market') < 0.025,
    rally = rnd('market') < 0.035;
  if (crash) S.news.unshift(`Day ${S.day}: Markets tumble on recession fears.`);
  if (rally) S.news.unshift(`Day ${S.day}: Stocks rally after a rate cut.`);
  let secHit = null;
  if (isWeekday() && rnd('market') < 0.25) {
    const secs = Object.keys(SEC_NEWS);
    const sec = pick(secs),
      up = rnd('market') < 0.5;
    secHit = { sec, g: (up ? 1 : -1) * (0.03 + rnd('market') * 0.06) };
    S.news.unshift(
      `Day ${S.day}: ${sec}: ${pick(SEC_NEWS[sec][up ? 0 : 1])} (${up ? '+' : ''}${(secHit.g * 100).toFixed(0)}% sector move)`,
    );
  }
  const ev = S.mktEvents || [];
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
        bio = d.sec === 'Biotech' || d.sec === 'Crypto';
      const mag = (bio ? 0.12 + rnd('market') * 0.3 : 0.03 + rnd('market') * 0.13) * (up ? 1 : -1);
      g += mag;
      const pool = d.sec === 'Biotech' ? (up ? NEWS_BIO_UP : NEWS_BIO_DN) : up ? NEWS_UP : NEWS_DN;
      S.news.unshift(
        `Day ${S.day}: EARNINGS · ${d.n} ${pick(pool)} (${up ? '+' : ''}${(mag * 100).toFixed(0)}%)`,
      );
      o.earn = S.day + 10 + Math.floor(rnd('market') * 6);
    }
    o.p = Math.max(0.5, o.p * Math.exp(g));
    o.hist.push(o.p);
    if (o.hist.length > 60) o.hist.shift();
    o.open = o.p;
    o.intra = [o.p];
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
  // margin check on shorts: once your equity (clean cash + stock you own - what the shorts cost to buy
  // back) drops under 30% of the shorts, the broker buys them back with your clean cash, then savings
  const shortVal = S.stocks.reduce((a, o) => a + Math.max(0, -(S.shares[o.s] || 0)) * o.p, 0);
  if (shortVal > 0 && S.clean + portValue() < shortVal * 0.3) {
    const left = marginCover();
    setTimeout(
      () =>
        toast(
          left
            ? `MARGIN CALL: your broker bought back what your cash could cover. ${left} shares are still short.`
            : 'MARGIN CALL: your broker covered all your short positions.',
          'bad',
        ),
      1600,
    );
  }
  S.news = S.news.slice(0, 10);
}
// Buy back every short with clean cash, then savings. Returns how many shares stay short
// (only when you have spent the money the shorts brought in).
function marginCover() {
  let left = 0;
  const view = stkView;
  stkView = false; // the broker trades even while you're only looking at prices

  for (const o of S.stocks) {
    const pos = S.shares[o.s] || 0;
    if (pos >= 0) continue;
    const bank = S.bank ? Math.floor(S.bank.bal) : 0;
    const c = Math.min(-pos, Math.floor((S.clean + bank) / o.p));
    if (c > 0) {
      const short = Math.max(0, c * o.p - S.clean);
      if (short) {
        S.bank.bal -= short;
        S.clean += short;
      }
      trade(o, c);
    }
    left += -(S.shares[o.s] || 0);
  }
  stkView = view;
  return left;
}
function stockEvent(s, g, why) {
  (S.mktEvents = S.mktEvents || []).push({ s, g, why });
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
    const b = S.basis[o.s] || 0;
    return a + (sh > 0 ? sh * o.p - b : b - -sh * o.p);
  }, 0);
  openModal(
    "Adel's Exchange · Brokerage terminal",
    `<p>Market is <b class="${open ? 'up' : 'down'}">${open ? 'OPEN' : 'CLOSED'}</b> <span class="k">(Mon–Fri 9:30am–4pm). Clean cash only.</span></p>
  <p>Clean ${fmt(S.clean)} · Portfolio ${fmt(portValue())} · Unrealized <b class="${unreal >= 0 ? 'up' : 'down'}">${unreal >= 0 ? '+' : ''}${fmt(Math.round(unreal))}</b> · Realized <b class="${S.stats.stockGain >= 0 ? 'up' : 'down'}">${fmt(Math.round(S.stats.stockGain))}</b>${S.stats.divs ? ` · Dividends ${fmt(S.stats.divs)}` : ''}</p>
  <p class="k stk-help">Your Player level unlocks riskier stocks: Lv 1 blue chips, Lv 2 growth, Lv 3 speculative, Lv 5 crypto and short selling. Dividends pay every Monday. Earnings days move stocks hard.</p>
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
  const avg = sh ? Math.abs(b / sh) : 0,
    pl = sh > 0 ? sh * o.p - b : sh < 0 ? b - -sh * o.p : 0;
  const canShort = lvl('player') >= 5 && !['Bonds', 'Index fund'].includes(d.sec);
  const maxBuy = Math.floor(S.clean / o.p);
  const btn = (l, dis, f) => ({ l, dis: dis || !open || locked, f });
  openModal(
    `${sym} · ${d.n}`,
    `<div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><div style="font-size:30px;font-weight:900">$${o.p.toFixed(2)} <span class="${o.p >= o.open ? 'up' : 'down'}" style="font-size:16px">${o.p >= o.open ? '+' : ''}${((o.p / o.open - 1) * 100).toFixed(2)}% today</span></div><div class="k">${d.sec} · volatility ${d.vol < 0.01 ? 'very low' : d.vol < 0.02 ? 'low' : d.vol < 0.035 ? 'medium' : d.vol < 0.06 ? 'high' : 'extreme'}${d.div ? ` · ${(d.div * 100).toFixed(1)}% dividend` : ''}</div></div>
  <p class="k" style="margin:8px 0 4px">Last ${hist.length} days</p>${chartSVG(hist)}<p class="k" style="margin:8px 0 4px">Today</p>${chartSVG(o.intra.length > 1 ? o.intra.concat([o.p]) : [o.open, o.p], 560, 70)}
  <p>30-day high $${hi.toFixed(2)} · low $${lo.toFixed(2)}${d.sec !== 'Bonds' && d.sec !== 'Index fund' ? ` · next earnings Day ${o.earn}` : ''}</p>
  <p>${sh ? `You ${sh > 0 ? 'own' : 'are short'} <b>${Math.abs(sh)}</b> at avg $${avg.toFixed(2)} · ${sh > 0 ? 'value' : 'owed'} ${fmt(Math.round(Math.abs(sh) * o.p))} · P/L <b class="${pl >= 0 ? 'up' : 'down'}">${pl >= 0 ? '+' : ''}${fmt(Math.round(pl))}</b>` : 'No position.'}</p>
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
      btn(sh > 0 ? `Sell ${Math.min(q, sh)}` : canShort ? `Short ${q}` : 'Sell', sh <= 0 && !canShort, () => {
        trade(o, -(sh > 0 ? Math.min(q, sh) : q));
        stockDetail(sym, q);
      }),
      btn(sh > 0 ? 'Sell all' : sh < 0 ? 'Cover all' : 'Close', sh === 0, () => {
        trade(o, -sh);
        stockDetail(sym, q);
      }),
      { l: 'Back', f: netMenu },
    ],
  );
}
function trade(o, q) {
  if (!q) return;
  if (stkView)
    return toast("Prices only. Trade at Adel's Exchange (or get an Encrypted phone and Player Lv 3).", 'bad');
  let pos = S.shares[o.s] || 0,
    basis = S.basis[o.s] || 0;
  const p = o.p;
  // check the whole order before any of it happens, so a cover never goes through without the rest
  if (q > 0 && S.clean < p * q)
    return toast(pos < 0 ? 'Not enough clean cash to cover.' : 'Not enough clean cash.', 'bad');
  if (q < 0 && -q > Math.max(0, pos)) {
    const n = -q - Math.max(0, pos);
    if (lvl('player') < 5) return;
    if (S.clean + p * Math.max(0, pos) < p * n * 0.5)
      return toast('Shorting needs clean cash for 50% margin.', 'bad');
  }
  if (q > 0) {
    if (pos < 0) {
      const c = Math.min(q, -pos),
        avgS = basis / -pos,
        gain = (avgS - p) * c;
      if (S.clean < p * c) return toast('Not enough clean cash to cover.', 'bad');
      basis -= avgS * c;
      pos += c;
      S.clean -= p * c;
      S.stats.stockGain += gain;
      if (gain > 0) gainXP('player', Math.min(40, Math.ceil(gain / 10)));
      q -= c;
      if (pos === 0) basis = 0;
    }
    if (q > 0) {
      const cost = p * q;
      if (S.clean < cost) return toast('Not enough clean cash.', 'bad');
      S.clean -= cost;
      pos += q;
      basis += cost;
      gainXP('player', Math.min(10, 1 + Math.floor(cost / 500)));
    }
  } else {
    let n = -q;
    if (pos > 0) {
      const c = Math.min(n, pos),
        avg = basis / pos,
        gain = (p - avg) * c;
      basis -= avg * c;
      pos -= c;
      S.clean += p * c;
      S.stats.stockGain += gain;
      if (gain > 0) gainXP('player', Math.min(40, Math.ceil(gain / 10)));
      n -= c;
      if (pos === 0) basis = 0;
    }
    if (n > 0) {
      if (lvl('player') < 5) return;
      if (S.clean < p * n * 0.5) return toast('Shorting needs clean cash for 50% margin.', 'bad');
      pos -= n;
      basis += p * n;
      S.clean += p * n;
      S.stats.shorts = (S.stats.shorts || 0) + 1;
    }
  }
  S.shares[o.s] = pos;
  S.basis[o.s] = basis;
  S.stats.portPeak = Math.max(S.stats.portPeak, portValue());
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
