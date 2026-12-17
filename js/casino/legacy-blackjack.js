'use strict';
// ===== BLACKJACK: single deck, H17, 3:2, split to 4, no DAS, insurance =====
let bjDeck = newDeck(),
  bjCount = 0,
  bj = null,
  bjBet = 10,
  bjSpread = { min: 1e9, max: 0, warned: false };
const rankOf = (c) => c.slice(0, -1);
const cval = (c) => {
  const r = rankOf(c);
  return r === 'A' ? 11 : ['10', 'J', 'Q', 'K'].includes(r) ? 10 : +r;
};
function hval(h) {
  let t = 0,
    a = 0;
  for (const c of h) {
    t += cval(c);
    if (rankOf(c) === 'A') a++;
  }
  while (t > 21 && a) {
    t -= 10;
    a--;
  }
  return { t, soft: a > 0 };
}
function bjDraw(count = true) {
  const c = bjDeck.pop();
  if (count) bjCount += hiLo(c);
  return c;
}
function hiLo(c) {
  const v = cval(c);
  return v >= 2 && v <= 6 ? 1 : v >= 10 ? -1 : 0;
}
const isBJ = (h) => h.length === 2 && hval(h).t === 21;
const BJ_RULES =
  'Single deck · Dealer hits soft 17 · Blackjack pays 3:2 · Double on any first two cards · Split to 4 hands · Split aces get one card each · No double after split · Insurance pays 2:1 · Limits $5-$500';
function bjTable(msg) {
  if (!bj || bj.phase === 'done') {
    const html =
      bjBoard(msg || 'Place your bet.') + `<p>Bet: <b style="color:var(--amber)">${fmt(bjBet)}</b></p>`;
    openModal('Blackjack · Single deck', html, [
      {
        l: '-',
        dis: bjBet <= 5,
        f: () => {
          bjBet = Math.max(5, bjBet - (bjBet > 100 ? 25 : 5));
          bjTable(msg);
        },
      },
      {
        l: '+',
        dis: bjBet >= 500,
        f: () => {
          bjBet = Math.min(500, bjBet + (bjBet >= 100 ? 25 : 5));
          bjTable(msg);
        },
      },
      { l: `Deal ${fmt(bjBet)}`, dis: S.chips < bjBet, f: bjDeal },
      {
        l: 'Back',
        f: () => {
          bj = null;
          casinoMenu();
        },
      },
    ]);
    return;
  }
  const h = bj.hands[bj.cur],
    acts = [];
  if (bj.phase === 'ins') {
    openModal('Blackjack · Single deck', bjBoard('Dealer shows an ace. Insurance?'), [
      {
        l: `Insurance ${fmt(Math.floor(bj.hands[0].bet / 2))}`,
        dis: S.chips < Math.floor(bj.hands[0].bet / 2),
        f: () => {
          bj.ins = Math.floor(bj.hands[0].bet / 2);
          wager(bj.ins);
          bjPeek();
        },
      },
      { l: 'No insurance', f: bjPeek },
    ]);
    return;
  }
  const two = h.cards.length === 2,
    canSplit =
      two && cval(h.cards[0]) === cval(h.cards[1]) && bj.hands.length < 4 && !h.fromAces && S.chips >= h.bet;
  const canDouble = two && !bj.split && S.chips >= h.bet;
  openModal(
    'Blackjack · Single deck',
    bjBoard(
      msg || (bj.hands.length > 1 ? `Playing hand ${bj.cur + 1} of ${bj.hands.length}.` : 'Your move.'),
    ),
    [
      { l: 'Hit', f: bjHit },
      { l: 'Stand', f: bjStand },
      { l: 'Double', dis: !canDouble, f: bjDouble },
      { l: 'Split', dis: !canSplit, f: bjSplit },
    ],
  );
}
function bjBoard(msg) {
  const showHole = !bj || bj.phase === 'done' || bj.phase === 'dealer';
  const d = bj ? bj.dealer : [];
  const dv =
    bj && showHole
      ? ` (${hval(d).t})`
      : bj && d[0]
        ? ` (${cval(d[0]) === 11 ? 'A' : cval(d[0])} showing)`
        : '';
  let html = `<p class="k">Dealer${dv}</p><div class="cards">${d.map((c, i) => cardHTML(c, i === 1 && !showHole)).join('') || '<div class="card back" style="opacity:.2"></div>'}</div>`;
  if (bj)
    html += `<div style="display:flex;flex-wrap:wrap;gap:18px">${bj.hands
      .map((h, i) => {
        const v = hval(h.cards);
        return `<div style="${bj.phase === 'play' && i === bj.cur ? 'outline:2px solid var(--amber);outline-offset:4px;' : ''}border-radius:4px"><p class="k" style="margin:0">Hand ${i + 1} · ${fmt(h.bet)}${h.res ? ` · <span class="${h.net > 0 ? 'up' : h.net < 0 ? 'down' : ''}">${h.res}</span>` : ''}</p><div class="cards">${h.cards.map((c) => cardHTML(c)).join('')}</div><p class="k" style="margin:0">${v.soft && v.t < 21 ? 'soft ' : ''}${v.t}</p></div>`;
      })
      .join('')}</div>`;
  html += `<p style="margin-top:8px">${msg}</p><p class="k">Chips ${fmt(S.chips)} · ${bjDeck.length} cards left in the deck${lvl('player') >= 3 ? ` · <span style="color:var(--cyan)">Running count ${bjCount > 0 ? '+' : ''}${bjCount}, true count ${(bjCount / Math.max(0.5, bjDeck.length / 52)).toFixed(1)}</span>` : ''}</p><p class="k" style="font-size:8px">${BJ_RULES}</p>`;
  return html;
}
function bjDeal() {
  if (bjDeck.length < 20) {
    bjDeck = newDeck();
    bjCount = 0;
    bjSpread = { min: 1e9, max: 0, warned: false };
    toast('The dealer shuffles a fresh deck.');
  }
  wager(bjBet);
  S.stats.bjNet -= bjBet;
  bjSpread.min = Math.min(bjSpread.min, bjBet);
  bjSpread.max = Math.max(bjSpread.max, bjBet);
  if (!bjSpread.warned && bjSpread.max >= bjSpread.min * 8 && lvl('player') >= 3) {
    bjSpread.warned = true;
    S.heat = clamp(S.heat + 4, 0, 100);
    toast('The pit boss is watching your bet spread.', 'bad');
  }
  const p1 = bjDraw(),
    u = bjDraw(),
    p2 = bjDraw(),
    hole = bjDraw(false);
  bj = {
    hands: [{ cards: [p1, p2], bet: bjBet, done: false }],
    dealer: [u, hole],
    cur: 0,
    phase: 'play',
    ins: 0,
    split: false,
  };
  if (rankOf(u) === 'A') {
    bj.phase = 'ins';
    return bjTable();
  }
  if (cval(u) === 10) return bjPeek();
  if (isBJ(bj.hands[0].cards)) return bjSettle();
  bjTable();
}
function bjHole() {
  if (!bj.holeCounted) {
    bjCount += hiLo(bj.dealer[1]);
    bj.holeCounted = true;
  }
}
function bjPeek() {
  bj.phase = 'play';
  if (isBJ(bj.dealer)) {
    bjHole();
    if (bj.ins) {
      S.chips += bj.ins * 3;
    }
    return bjSettle('Dealer has blackjack.' + (bj.ins ? ' Insurance pays 2:1.' : ''));
  }
  if (isBJ(bj.hands[0].cards)) return bjSettle();
  bjTable(bj.ins ? 'Dealer checks. No blackjack. Insurance loses.' : undefined);
}
function bjNext() {
  const h = bj.hands[bj.cur];
  h.done = true;
  while (bj.cur < bj.hands.length - 1) {
    bj.cur++;
    const n = bj.hands[bj.cur];
    if (n.cards.length === 1) n.cards.push(bjDraw());
    if (n.fromAces) {
      n.done = true;
      continue;
    }
    if (hval(n.cards).t === 21) {
      n.done = true;
      continue;
    }
    return bjTable();
  }
  bjDealerPlay();
}
function bjHit() {
  const h = bj.hands[bj.cur];
  h.cards.push(bjDraw());
  const v = hval(h.cards).t;
  if (v > 21) {
    h.res = 'BUST';
    return bjNext();
  }
  if (v === 21) return bjNext();
  bjTable();
}
function bjStand() {
  bjNext();
}
function bjDouble() {
  const h = bj.hands[bj.cur];
  wager(h.bet);
  S.stats.bjNet -= h.bet;
  h.bet *= 2;
  h.cards.push(bjDraw());
  if (hval(h.cards).t > 21) h.res = 'BUST';
  bjNext();
}
function bjSplit() {
  const h = bj.hands[bj.cur];
  wager(h.bet);
  S.stats.bjNet -= h.bet;
  bj.split = true;
  const aces = rankOf(h.cards[0]) === 'A';
  const c2 = h.cards.pop();
  const nh = { cards: [c2], bet: h.bet, done: false, fromAces: aces };
  h.fromAces = aces;
  bj.hands.splice(bj.cur + 1, 0, nh);
  h.cards.push(bjDraw());
  if (aces) {
    nh.cards.push(bjDraw());
    h.done = nh.done = true;
    bj.cur = bj.hands.length - 1;
    return bjDealerPlay();
  }
  if (hval(h.cards).t === 21) return bjNext();
  bjTable();
}
function bjDealerPlay() {
  bj.phase = 'dealer';
  bjHole();
  if (bj.hands.some((h) => hval(h.cards).t <= 21)) {
    while (true) {
      const v = hval(bj.dealer);
      if (v.t < 17 || (v.t === 17 && v.soft)) bj.dealer.push(bjDraw());
      else break;
    }
  }
  bjSettle();
}
function bjSettle(note) {
  bjHole();
  const dv = hval(bj.dealer).t,
    dBJ = isBJ(bj.dealer);
  let out = [];
  for (const h of bj.hands) {
    const v = hval(h.cards).t,
      nat = isBJ(h.cards) && !bj.split;
    let ret = 0;
    if (v > 21) {
      h.res = 'BUST';
    } else if (nat && !dBJ) {
      ret = h.bet + Math.floor(h.bet * 1.5);
      h.res = 'BLACKJACK';
    } else if (dBJ) {
      ret = nat ? h.bet : 0;
      h.res = nat ? 'PUSH' : 'LOSE';
    } else if (dv > 21 || v > dv) {
      ret = h.bet * 2;
      h.res = 'WIN';
    } else if (v === dv) {
      ret = h.bet;
      h.res = 'PUSH';
    } else h.res = 'LOSE';
    h.net = ret - h.bet;
    S.chips += ret;
    S.stats.bjNet += ret;
    if (ret > h.bet) S.stats.chipsWon += ret - h.bet;
    out.push(h.res);
  }
  bj.phase = 'done';
  const net = bj.hands.reduce((a, h) => a + h.net, 0);
  bjTable(
    `${note ? note + ' ' : ''}${dv > 21 ? 'Dealer busts. ' : ''}${net > 0 ? 'You win ' + fmt(net) : net < 0 ? 'You lose ' + fmt(-net) : 'Push'}.`,
  );
}
