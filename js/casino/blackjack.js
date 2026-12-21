'use strict';
// ===================== BLACKJACK (2-deck shoe, up to 3 hands) =====================
const BJ2 = { decks: 2, min: 5, max: 500, cut: 0.68 };
const BJ2_RULES =
  '2 decks · Dealer stands on all 17s · Blackjack pays 3:2 · Double any two cards, also after splits · Split to 4 hands on one spot, 2 per spot when you play more than one (aces once, one card each) · Insurance 2:1 · $5–$500 per spot';
let BJS = null;
const SPOTX = [250, 480, 710];
function bjNewShoe() {
  const d = [];
  for (let k = 0; k < BJ2.decks; k++)
    for (const s of '♠♥♦♣')
      for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) d.push(r + s);
  cshuffle(d);
  BJS.shoe = d;
  BJS.count = 0;
  BJS.cutAt = Math.floor(d.length * (1 - BJ2.cut));
  BJS.spread = { min: 1e9, max: 0, warned: false };
}
function bjInit() {
  if (!BJS)
    BJS = {
      bets: [0, 10, 0],
      chip: 5,
      phase: 'bet',
      hands: [],
      dealer: [],
      msg: 'Click a circle to add chips (right-click removes). Space deals. Up to 3 hands.',
      sel: 1,
      streak: 0,
      best: 0,
      hist: [],
      sess: { w: 0, l: 0, p: 0, net: 0 },
      last: null,
      anim: [],
    };
  if (!BJS.shoe) bjNewShoe();
  BJS.phase = 'bet';
  BJS.hands = [];
  BJS.dealer = [];
  BJS.anim = [];
}
const bjTot = () => BJS.bets.reduce((a, b) => a + b, 0);
function bjAdd(spot, v) {
  if (BJS.phase !== 'bet') return;
  if (BJS.bets[spot] + v > BJ2.max) return toast('$500 max per spot.', 'bad');
  if (bjTot() + v > S.chips) return toast('Not enough chips. Buy more at the cage.', 'bad');
  BJS.bets[spot] += v;
  BJS.sel = spot;
  tblBar();
}
function bjDrawC() {
  if (!BJS.shoe.length) bjNewShoe();
  const c = BJS.shoe.pop();
  BJS.count += hiLo(c);
  return c;
}
async function bjDeal() {
  sfx('card');
  if (BJS.phase !== 'bet') return;
  const tot = bjTot();
  if (!tot) return toast('Put a bet on at least one spot.', 'bad');
  if (tot > S.chips) return toast('Not enough chips.', 'bad');
  if (BJS.bets.some((b) => b > 0 && b < BJ2.min)) return toast('$5 minimum per spot.', 'bad');
  if (!casinoClock('bj')) return;
  if (BJS.shoe.length <= BJS.cutAt) {
    bjNewShoe();
    BJS.msg = 'Cut card. The dealer shuffles two fresh decks.';
    toast('Fresh shoe. The count resets.');
  }
  for (let i = 0; i < 3; i++)
    if (BJS.bets[i]) {
      wager(BJS.bets[i]);
      S.stats.bjNet -= BJS.bets[i];
    }
  BJS.spread.min = Math.min(BJS.spread.min, tot);
  BJS.spread.max = Math.max(BJS.spread.max, tot);
  if (!BJS.spread.warned && BJS.spread.max >= BJS.spread.min * 8 && lvl('player') >= 3) {
    BJS.spread.warned = true;
    S.heat = clamp(S.heat + 4, 0, 100);
    toast('The pit boss is watching your bet spread.', 'bad');
  }
  BJS.lastBets = [...BJS.bets];
  BJS.phase = 'deal';
  BJS.dealer = [];
  BJS.ins = 0;
  BJS.hands = [0, 1, 2]
    .filter((i) => BJS.bets[i] > 0)
    .map((i) => ({ spot: i, cards: [], bet: BJS.bets[i], done: false, res: null, net: 0 }));
  BJS.msg = '';
  tblBar();
  for (let r = 0; r < 2; r++) {
    for (const h of BJS.hands) {
      const c = bjDrawC();
      h.cards.push({ c, t0: performance.now() });
      await tsleep(260);
    }
    const c = r === 0 ? bjDrawC() : BJS.shoe.pop();
    BJS.dealer.push({ c, t0: performance.now(), hole: r === 1 });
    await tsleep(260);
  }
  BJS.cur = 0;
  const up = BJS.dealer[0].c;
  if (rankOf(up) === 'A') {
    BJS.phase = 'ins';
    BJS.msg = 'Dealer shows an ace. Insurance? (Y / N)';
    tblBar();
    return;
  }
  await bjPeek();
}
const hc = (h) => h.cards.map((o) => o.c);
async function bjPeek() {
  const dc = BJS.dealer.map((o) => o.c),
    up = dc[0];
  if (cval(up) >= 10) {
    BJS.msg = 'Dealer checks for blackjack...';
    tblBar();
    await tsleep(700);
  }
  if (isBJ(dc)) {
    await bjReveal();
    if (BJS.ins) S.chips += BJS.ins * 3;
    return bjSettle('Dealer has blackjack.' + (BJS.ins ? ' Insurance pays 2:1.' : ''));
  }
  if (BJS.ins) {
    BJS.msg = 'No dealer blackjack. Insurance loses.';
  }
  BJS.phase = 'play';
  BJS.cur = -1;
  bjAdvance();
}
async function bjReveal() {
  const h = BJS.dealer[1];
  if (h.hole) {
    h.hole = false;
    h.flip = performance.now();
    BJS.count += hiLo(h.c);
    await tsleep(350);
  }
}
function bjAdvance() {
  // only one advance at a time can start the dealer, or the round settles twice
  if (BJS.phase !== 'play') return;
  while (true) {
    BJS.cur++;
    if (BJS.cur >= BJS.hands.length) return bjDealerPlay();
    const h = BJS.hands[BJS.cur];
    if (h.cards.length === 1) {
      h.cards.push({ c: bjDrawC(), t0: performance.now() });
    }
    if (h.fromAces || hval(hc(h)).t === 21 || (isBJ(hc(h)) && !h.split)) {
      h.done = true;
      continue;
    }
    BJS.msg =
      BJS.hands.length > 1
        ? `Hand ${BJS.cur + 1} of ${BJS.hands.length}: ${hval(hc(h)).soft ? 'soft ' : ''}${hval(hc(h)).t}`
        : 'Your move.';
    tblBar();
    return;
  }
}
function bjCan() {
  if (BJS.phase !== 'play') return {};
  const h = BJS.hands[BJS.cur];
  if (!h || h.done) return {};
  const two = h.cards.length === 2,
    cs = hc(h);
  const spotHands = BJS.hands.filter((x) => x.spot === h.spot).length,
    maxPer = BJS.hands.filter((x, i, a) => a.findIndex((y) => y.spot === x.spot) === i).length > 1 ? 2 : 4;
  return {
    hit: true,
    stand: true,
    double: two && S.chips >= h.bet,
    split: two && cval(cs[0]) === cval(cs[1]) && !h.fromAces && spotHands < maxPer && S.chips >= h.bet,
  };
}
async function bjHit() {
  if (!bjCan().hit || BJS.busy) return;
  BJS.busy = true;
  const h = BJS.hands[BJS.cur];
  h.cards.push({ c: bjDrawC(), t0: performance.now() });
  await tsleep(280);
  const v = hval(hc(h)).t;
  if (v > 21) {
    h.res = 'BUST';
    h.done = true;
    BJS.msg = 'Bust.';
    tblBar();
    // stay busy through the pause: a Hit or Stand here would act on the busted hand
    await tsleep(500);
    BJS.busy = false;
    return bjAdvance();
  }
  BJS.busy = false;
  if (v === 21) {
    h.done = true;
    return bjAdvance();
  }
  BJS.msg = `${hval(hc(h)).soft ? 'soft ' : ''}${v}`;
  tblBar();
}
function bjStand() {
  if (!bjCan().stand || BJS.busy) return;
  BJS.hands[BJS.cur].done = true;
  bjAdvance();
}
async function bjDouble() {
  if (!bjCan().double || BJS.busy) return;
  BJS.busy = true;
  const h = BJS.hands[BJS.cur];
  wager(h.bet);
  S.stats.bjNet -= h.bet;
  h.bet *= 2;
  h.dbl = true;
  h.cards.push({ c: bjDrawC(), t0: performance.now(), side: true });
  await tsleep(350);
  BJS.busy = false;
  if (hval(hc(h)).t > 21) h.res = 'BUST';
  h.done = true;
  bjAdvance();
}
async function bjSplit() {
  if (!bjCan().split || BJS.busy) return;
  BJS.busy = true;
  const h = BJS.hands[BJS.cur];
  wager(h.bet);
  S.stats.bjNet -= h.bet;
  const aces = rankOf(h.cards[0].c) === 'A';
  const c2 = h.cards.pop();
  const nh = {
    spot: h.spot,
    cards: [c2],
    bet: h.bet,
    done: false,
    res: null,
    net: 0,
    split: true,
    fromAces: aces,
  };
  h.split = true;
  h.fromAces = aces;
  BJS.hands.splice(BJS.cur + 1, 0, nh);
  h.cards.push({ c: bjDrawC(), t0: performance.now() });
  await tsleep(300);
  if (aces) {
    nh.cards.push({ c: bjDrawC(), t0: performance.now() });
    await tsleep(300);
  }
  BJS.busy = false;
  BJS.cur--;
  bjAdvance();
}
async function bjDealerPlay() {
  BJS.phase = 'dealer';
  BJS.msg = "Dealer's turn.";
  tblBar();
  await bjReveal();
  await tsleep(300);
  if (BJS.hands.some((h) => hval(hc(h)).t <= 21 && !(isBJ(hc(h)) && !h.split))) {
    while (hval(BJS.dealer.map((o) => o.c)).t < 17) {
      BJS.dealer.push({ c: bjDrawC(), t0: performance.now() });
      await tsleep(520);
    }
  }
  bjSettle();
}
function bjSettle(note) {
  const dc = BJS.dealer.map((o) => o.c),
    dv = hval(dc).t,
    dBJ = isBJ(dc);
  for (const h of BJS.hands) {
    const cs = hc(h),
      v = hval(cs).t,
      nat = isBJ(cs) && !h.split;
    let ret = 0;
    if (v > 21) h.res = 'BUST';
    else if (nat && !dBJ) {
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
  }
  const net = BJS.hands.reduce((a, h) => a + h.net, 0);
  BJS.sess.net += net;
  if (net > 0) {
    BJS.sess.w++;
    BJS.streak = BJS.streak > 0 ? BJS.streak + 1 : 1;
  } else if (net < 0) {
    BJS.sess.l++;
    BJS.streak = BJS.streak < 0 ? BJS.streak - 1 : -1;
  } else BJS.sess.p++;
  BJS.best = Math.max(BJS.best, BJS.streak);
  BJS.hist.unshift(net > 0 ? 'W' : net < 0 ? 'L' : 'P');
  BJS.hist = BJS.hist.slice(0, 14);
  if (BJS.streak === 3 || BJS.streak === 5 || BJS.streak === 8) toast(`${BJS.streak} wins in a row!`, 'lvl');
  BJS.phase = 'done';
  BJS.resultAt = performance.now();
  BJS.msg = `${note ? note + ' ' : ''}${dv > 21 ? 'Dealer busts. ' : ''}${net > 0 ? 'You win ' + fmt(net) : net < 0 ? 'You lose ' + fmt(-net) : 'Push'}. Space to rebet.`;
  for (let i = 0; i < 3; i++) if (BJS.lastBets[i] > S.chips) BJS.bets[i] = 0;
  tblBar();
}
function bjNextRound() {
  if (BJS.phase !== 'done') return;
  BJS.phase = 'bet';
  BJS.hands = [];
  BJS.dealer = [];
  BJS.bets = [...BJS.lastBets];
  if (bjTot() > S.chips) BJS.bets = [0, 0, 0];
  BJS.msg = 'Same bets? Space to deal, or change them.';
  tblBar();
}
function bjKey(k) {
  if (k === 'escape') {
    if (['bet', 'done'].includes(BJS.phase)) tblClose();
    return;
  }
  if (BJS.phase === 'ins') {
    if (k === 'y') {
      const half = Math.floor(BJS.hands.reduce((a, h) => a + h.bet, 0) / 2);
      if (S.chips < half) return;
      BJS.ins = half;
      wager(half);
      BJS.phase = 'peek';
      bjPeek();
    }
    if (k === 'n') {
      BJS.phase = 'peek';
      bjPeek();
    }
    return;
  }
  if (BJS.phase === 'play') {
    if (k === 'h') bjHit();
    if (k === 's') bjStand();
    if (k === 'd') bjDouble();
    if (k === 'p') bjSplit();
    return;
  }
  if (BJS.phase === 'done' && (k === ' ' || k === 'enter')) {
    bjNextRound();
    return;
  }
  if (BJS.phase === 'bet') {
    if (['1', '2', '3'].includes(k)) BJS.sel = +k - 1;
    if (k === ' ' || k === 'enter') bjDeal();
    if (k === 'c') {
      BJS.bets = [0, 0, 0];
    }
    if (k === '=' || k === '+') bjAdd(BJS.sel, BJS.chip);
    if (k === '-' || k === 'backspace') {
      BJS.bets[BJS.sel] = Math.max(0, BJS.bets[BJS.sel] - BJS.chip);
    }
    tblBar();
  }
}
function bjBarHTML() {
  const acts = [];
  const btn = (l, f, dis, main, kb) => {
    acts.push(f);
    return `<button data-t="${acts.length - 1}" class="tb${main ? ' main' : ''}" ${dis ? 'disabled' : ''}>${l}${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
  };
  let mid = '';
  if (BJS.phase === 'bet') {
    mid =
      [1, 5, 25, 100, 500]
        .map((v) =>
          btn(
            `$${v}`,
            () => {
              BJS.chip = v;
              bjAdd(BJS.sel, v);
            },
            S.chips < v,
            false,
          ),
        )
        .join('') +
      btn(
        'Clear',
        () => {
          BJS.bets = [0, 0, 0];
          tblBar();
        },
        !bjTot(),
        false,
        'C',
      ) +
      btn(`Deal ${fmt(bjTot())}`, bjDeal, !bjTot(), true, 'Space');
  } else if (BJS.phase === 'ins') {
    mid =
      btn('Insurance', () => bjKey('y'), false, true, 'Y') +
      btn('No thanks', () => bjKey('n'), false, false, 'N');
  } else if (BJS.phase === 'play') {
    const c = bjCan();
    mid =
      btn('Hit', bjHit, !c.hit, true, 'H') +
      btn('Stand', bjStand, !c.stand, false, 'S') +
      btn('Double', bjDouble, !c.double, false, 'D') +
      btn('Split', bjSplit, !c.split, false, 'P');
  } else if (BJS.phase === 'done') {
    mid = btn('Rebet', bjNextRound, false, true, 'Space') + btn('Leave table', tblClose, false, false, 'Esc');
  } else mid = '<span class="tmsg">Dealing...</span>';
  const st =
    BJS.streak > 0
      ? `<b style="color:#ffd77a">${BJS.streak} win streak</b>`
      : BJS.streak < 0
        ? `${-BJS.streak} losses in a row`
        : 'No streak';
  const html = `<div class="tl"><div class="tt">Blackjack · 2 decks</div><div class="ts">${BJS.msg || ''}</div></div><div class="tm">${mid}</div>
   <div class="tr"><div class="tt">Chips ${fmt(S.chips)}</div><div class="ts">${st} · best ${BJS.best} · session ${BJS.sess.net >= 0 ? '+' : ''}${fmt(BJS.sess.net)}</div></div>
   ${['bet', 'done'].includes(BJS.phase) ? `<button data-t="${acts.push(tblClose) - 1}" class="tx" title="Leave table">✕</button>` : ''}`;
  return { html, acts };
}
function bjClick(X, Y) {
  if (BJS.phase !== 'bet') return;
  for (let i = 0; i < 3; i++) {
    if (Math.hypot(X - SPOTX[i], (Y - 490) * 2) < 90) {
      BJS.sel = i;
      bjAdd(i, BJS.chip);
      return;
    }
  }
}
function bjDrawScene(x, now) {
  // room
  tpx(x, 0, 0, TW, TH, '#120a18');
  for (const b of BOKEH) {
    x.globalAlpha = 0.25 + 0.12 * Math.sin(now / 900 + b.p);
    x.fillStyle = b.c;
    x.beginPath();
    x.arc(b.x, b.y, b.r, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  for (let i = 0; i < TW; i += 78) {
    tpx(x, i + 6, 120, 60, 90, '#1a1020');
    tpx(x, i + 15, 132, 42, 24, Math.floor(now / 400 + i) % 3 ? '#3a2a50' : '#5a3a70');
    tpx(x, i + 15, 160, 42, 6, '#2a1a30');
  }
  // dealer
  const D = {
    id: 'dealer2',
    skin: '#d8a880',
    hair: '#2a1a10',
    style: 'short',
    top: '#1a1418',
    ts: 'jacket',
    inner: '#f3ead8',
    pants: '#1a1418',
    shoes: '#140c14',
    acc: 'bow',
  };
  const sp = charSprite(D, 'down', 0);
  const dsc = 7;
  x.drawImage(sp, TW / 2 - (sp.width * dsc) / 2, 40, sp.width * dsc, sp.height * dsc);
  // table
  tpx(x, 0, 232, TW, TH - 232, '#3a2010');
  tpx(x, 0, 240, TW, 14, '#7a4a24');
  tpx(x, 0, 252, TW, TH - 252, '#1f6a3a');
  x.fillStyle = '#2a7a46';
  for (let j = 258; j < TH; j += 15) for (let i = j % 30 ? 0 : 7; i < TW; i += 15) x.fillRect(i, j, 3, 3);
  // felt print
  // on a phone the table shows at about 40% size, so the print is drawn bigger to stay readable
  tText(
    x,
    'BLACKJACK PAYS 3 TO 2',
    TW / 2,
    TOUCH ? 354 : 362,
    TOUCH ? 32 : 20,
    '#e8c86a',
    'center',
    'Pixelify Sans',
    700,
  );
  tText(
    x,
    'DEALER MUST STAND ON ALL 17s · INSURANCE PAYS 2 TO 1',
    TW / 2,
    TOUCH ? 384 : 380,
    TOUCH ? 19 : 12,
    '#cfe8d0',
    'center',
    'Pixelify Sans',
    700,
  );
  // chip rack, shoe, discard
  tpx(x, 350, 252, 260, 26, '#140c14');
  tpx(x, 353, 255, 254, 20, '#3a2010');
  ['#c03a3a', '#3a8a3a', '#1a1418', '#7a3ab0', '#e8c040', '#f3ead8'].forEach((c, i) => {
    for (let k = 0; k < 6; k++) tpx(x, 358 + i * 42 + k * 6, 258, 5, 14, c);
  });
  tpx(x, 800, 262, 90, 52, '#140c14');
  tpx(x, 803, 265, 84, 46, '#5a3a2a');
  const shoeFrac = BJS.shoe.length / (BJ2.decks * 52);
  drawCard(x, '', 820, 270, 40, 34, false);
  tpx(x, 806, 306, 80 * shoeFrac, 4, '#e8c040');
  tpx(x, 806 + 80 * (BJS.cutAt / (BJ2.decks * 52)), 300, 3, 14, '#ff4fd8');
  tpx(x, 60, 264, 80, 46, '#140c14');
  tpx(x, 63, 267, 74, 40, '#2a2a34');
  const used = BJ2.decks * 52 - BJS.shoe.length;
  for (let i = 0; i < Math.min(12, Math.ceil(used / 8)); i++) tpx(x, 68, 300 - i * 3, 64, 2, '#b0303a');
  // dealer cards
  const dw = 60,
    dh = 84;
  const dn = BJS.dealer.length;
  BJS.dealer.forEach((o, i) => {
    const tx = TW / 2 - (dn * dw * 0.62) / 2 + i * dw * 0.62 - dw * 0.2,
      ty = 262;
    const t = Math.min(1, (now - o.t0) / 240);
    const sx = 840,
      sy = 280;
    const X = sx + (tx - sx) * t,
      Y = sy + (ty - sy) * t;
    let flip = 1,
      face = !o.hole;
    if (o.flip) {
      const ft = Math.min(1, (now - o.flip) / 300);
      flip = Math.cos(ft * Math.PI);
      face = ft > 0.5;
      flip = Math.abs(flip);
    }
    drawCard(x, o.c, X, Y, dw, dh, face, flip);
  });
  if (dn && BJS.phase !== 'deal') {
    const vis = BJS.dealer.filter((o) => !o.hole).map((o) => o.c);
    const v = hval(vis);
    tText(
      x,
      `${BJS.dealer.some((o) => o.hole) ? '' : v.soft && v.t < 17 ? 'soft ' : ''}${v.t}`,
      TW / 2 + (dn * dw * 0.62) / 2 + 36,
      300,
      20,
      '#fbf2dc',
      'center',
      'Nunito',
      900,
      ['#140c14', 5],
    );
  }
  // spots
  const nSpots = BJS.hands.length ? new Set(BJS.hands.map((h) => h.spot)).size : 1;
  for (let i = 0; i < 3; i++) {
    const sx = SPOTX[i],
      sy = 494,
      on = BJS.phase === 'bet' && BJS.sel === i;
    x.strokeStyle = on ? '#ffd77a' : '#cfe8d0';
    x.lineWidth = on ? 4 : 2;
    x.beginPath();
    x.ellipse(sx, sy, 56, 14, 0, 0, 7);
    x.stroke();
    if (BJS.phase === 'bet' && !BJS.bets[i])
      tText(x, `${i + 1}`, sx, sy, 18, '#cfe8d0aa', 'center', 'Nunito', 900);
    const bet =
      BJS.phase === 'bet'
        ? BJS.bets[i]
        : BJS.hands.filter((h) => h.spot === i).reduce((a, h) => a + h.bet, 0);
    if (bet) {
      drawChipStack(x, sx, sy + 2, bet, 1);
      tText(x, fmt(bet), sx + 70, sy, 15, '#fbf2dc', 'left', 'Nunito', 900, ['#140c14', 4]);
    }
  }
  // player hands
  const big = BJS.hands.length <= 1;
  const cw = big ? 62 : 50,
    ch = big ? 86 : 70;
  BJS.hands.forEach((h, hi) => {
    const same = BJS.hands.filter((z) => z.spot === h.spot),
      k = same.indexOf(h),
      n = same.length;
    const baseX = SPOTX[h.spot] + (k - (n - 1) / 2) * (cw * 1.25 + 10);
    const n2 = h.cards.length;
    h.cards.forEach((o, i) => {
      const tx = baseX - cw / 2 - ((n2 - 1) * cw * 0.32) / 2 + i * cw * 0.32,
        ty = (big ? 388 : 392) - i * 6;
      const t = Math.min(1, (now - o.t0) / 240);
      const X = 840 + (tx - 840) * t,
        Y = 280 + (ty - 280) * t;
      if (o.side) {
        x.save();
        x.translate(X + cw / 2, Y + ch / 2);
        x.rotate((Math.PI / 2) * t);
        drawCard(x, o.c, -cw / 2, -ch / 2, cw, ch);
        x.restore();
      } else drawCard(x, o.c, X, Y, cw, ch);
    });
    const v = hval(hc(h));
    const active = BJS.phase === 'play' && hi === BJS.cur;
    if (active) {
      const ax = baseX,
        ay = (big ? 388 : 392) - n2 * 6 - 14 + Math.sin(now / 150) * 4;
      x.fillStyle = '#ffd24a';
      x.beginPath();
      x.moveTo(ax, ay + 12);
      x.lineTo(ax - 12, ay);
      x.lineTo(ax + 12, ay);
      x.fill();
    }
    const lab = h.res
      ? h.res === 'BLACKJACK'
        ? 'BLACKJACK!'
        : h.res
      : `${v.soft && v.t < 21 ? 'soft ' : ''}${v.t}`;
    const col =
      h.res === 'WIN' || h.res === 'BLACKJACK'
        ? '#7ae86a'
        : h.res === 'LOSE' || h.res === 'BUST'
          ? '#ff7a6a'
          : h.res === 'PUSH'
            ? '#cfe8d0'
            : '#fbf2dc';
    if (n2)
      tText(
        x,
        lab + (h.dbl ? ' ×2' : ''),
        baseX,
        (big ? 388 : 392) + ch + 12,
        big ? 18 : 15,
        col,
        'center',
        'Nunito',
        900,
        ['#140c14', 5],
      );
  });
  // your arms on the rail
  tpx(x, 90, 470, 90, 40, '#140c14');
  tpx(x, 94, 474, 82, 36, '#e0a982');
  tpx(x, 76, 488, 30, 22, '#c03a3a');
  tpx(x, 780, 470, 90, 40, '#140c14');
  tpx(x, 784, 474, 82, 36, '#e0a982');
  tpx(x, 854, 488, 30, 22, '#c03a3a');
  // streak + history
  const st = BJS.streak;
  if (st >= 2) {
    x.fillStyle = `rgba(255,150,60,${0.15 + 0.15 * Math.sin(now / 200)})`;
    x.fillRect(0, TH - 8, TW, 8);
    tText(x, `HOT STREAK ×${st}`, TW / 2, 24, 18, '#ffd77a', 'center', 'Pixelify Sans', 700, ['#140c14', 5]);
  }
  BJS.hist.slice(0, 12).forEach((r, i) => {
    const X = 20 + i * 22,
      Y = 20;
    tpx(x, X, Y, 18, 18, '#140c14');
    tpx(x, X + 2, Y + 2, 14, 14, r === 'W' ? '#4fa832' : r === 'L' ? '#b4322a' : '#6a6a78');
    tText(x, r, X + 9, Y + 10, 11, '#fff', 'center');
  });
  ['2 DECKS · STANDS ON ALL 17s', 'DOUBLE AFTER SPLIT · RESPLIT TO 4 (1 SPOT)', '$5–$500 PER SPOT'].forEach(
    (l, i) =>
      tText(
        x,
        l,
        TW - 16,
        TOUCH ? 22 + i * 26 : 18 + i * 15,
        TOUCH ? 20 : 11,
        '#cfe8d0',
        'right',
        'Nunito',
        800,
        ['#120a18', 4],
      ),
  );
  if (lvl('player') >= 3) {
    const tc = BJS.count / Math.max(0.5, BJS.shoe.length / 52);
    tText(
      x,
      `Count ${BJS.count > 0 ? '+' : ''}${BJS.count} · true ${tc.toFixed(1)}`,
      20,
      52,
      13,
      '#5ff2ff',
      'left',
      'Nunito',
      800,
      ['#140c14', 4],
    );
  }
  if (BJS.phase === 'done') {
    const net = BJS.hands.reduce((a, h) => a + h.net, 0),
      t = Math.min(1, (now - BJS.resultAt) / 300);
    x.globalAlpha = t;
    tText(
      x,
      net > 0 ? `+${fmt(net)}` : net < 0 ? `−${fmt(-net)}` : 'PUSH',
      TW / 2,
      228,
      34,
      net > 0 ? '#7ae86a' : net < 0 ? '#ff7a6a' : '#fbf2dc',
      'center',
      'Pixelify Sans',
      700,
      ['#140c14', 7],
    );
    x.globalAlpha = 1;
  }
}
