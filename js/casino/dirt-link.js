'use strict';
// ===================== SLOTS: Dirt Dog Link (5 reels, 243 ways, Hold & Spin, 4 jackpots) =====================
// A link-style machine. Golden paw coins carry a cash value (a multiple of the bet) or a jackpot. Six or more
// coins anywhere start Hold & Spin: the coins lock, the rest of the reels go dark and you get 3 respins.
// Every new coin locks and resets the respins to 3. Fill all 15 spots for the GRAND. Three dog bowls on
// reels 2-4 give 6 free games on richer reels (retrigger with 3 more). MINI and MINOR are fixed multiples of
// the bet; MAJOR and GRAND are progressives kept in the save at max-bet size and pay your bet's share.
// The math part (strips, grid, ways, coins, the feature) is pure so the test can simulate the payback.
const DL_BETS = [25, 50, 100, 250, 500];
const DL_MAXBET = 500;
const DL_BASE = { major: 50000, grand: 250000 }; // at max bet: 100x and 500x
const DL_FIX = { mini: 10, minor: 25 }; // x total bet
// Line pays per way, in tenths of the total bet, for 3/4/5 of a kind
const DL_PAY = {
  dog: [18, 75, 300],
  bone: [15, 50, 180],
  hyd: [12, 36, 150],
  tag: [10, 30, 120],
  A: [6, 15, 60],
  K: [6, 15, 60],
  Q: [5, 12, 36],
  J: [5, 12, 36],
  T: [4, 10, 30],
};
const DL_RW = (o) =>
  Object.assign({ dog: 3, bone: 4, hyd: 5, tag: 5, A: 7, K: 7, Q: 8, J: 8, T: 8, paw: 9 }, o);
const DL_W = [
  DL_RW({}),
  DL_RW({ wild: 2, bowl: 4 }),
  DL_RW({ wild: 2, bowl: 4 }),
  DL_RW({ wild: 2, bowl: 4 }),
  DL_RW({ wild: 2 }),
];
// Free games: more dogs and wilds on every reel, the coins stay
const DL_WF = DL_W.map((w, i) => Object.assign({}, w, { dog: 10, wild: i ? 4 : 0, paw: 12 }));
function dlStrip(w, seed) {
  const a = [];
  for (const k in w) for (let i = 0; i < w[k]; i++) a.push(k);
  let s = seed;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) % 2147483648;
    const j = Math.floor((s / 2147483648) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const DL_STRIPS = DL_W.map((w, i) => dlStrip(w, 4242 + i * 91));
const DL_FSTRIPS = DL_WF.map((w, i) => dlStrip(w, 777 + i * 53));
// What a coin carries: x bet, or a jackpot name
const DL_COIN = [
  [1, 160],
  [2, 200],
  [3, 150],
  [5, 130],
  [8, 60],
  [10, 40],
  [15, 25],
  ['mini', 40],
  ['minor', 12],
  ['major', 2],
];
const DL_COINW = DL_COIN.reduce((a, c) => a + c[1], 0);
function dlCoin(rand) {
  let r = rand(DL_COINW);
  for (const [v, w] of DL_COIN) if ((r -= w) < 0) return v;
  return 1;
}
// Chance (out of 1000) that a dark spot lands a coin on each Hold & Spin respin
const DL_HS_Q = 50;
// grid[c][r] is a symbol; vals[c][r] is a coin's value (only where the symbol is 'paw')
function dlGrid(rand, free) {
  const strips = free ? DL_FSTRIPS : DL_STRIPS;
  const g = [],
    vals = [];
  for (const st of strips) {
    const p = rand(st.length);
    const col = [st[p], st[(p + 1) % st.length], st[(p + 2) % st.length]];
    g.push(col);
    vals.push(col.map((k) => (k === 'paw' ? dlCoin(rand) : null)));
  }
  return { g, vals };
}
// 243 ways, left to right: a symbol (or a wild on reels 2-5) on each reel in a row from reel 1
function dlEval(g, bet) {
  let win = 0;
  const wins = [];
  for (const k in DL_PAY) {
    let ways = 1,
      n = 0;
    for (let c = 0; c < 5; c++) {
      const m = g[c].filter((s) => s === k || s === 'wild').length;
      if (!m) break;
      ways *= m;
      n++;
    }
    if (n >= 3 && g[0].includes(k)) {
      const amt = (DL_PAY[k][n - 3] * ways * bet) / 10;
      win += amt;
      wins.push({ k, n, ways, amt });
    }
  }
  let coins = 0,
    bowls = 0;
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 3; r++) {
      if (g[c][r] === 'paw') coins++;
      if (g[c][r] === 'bowl') bowls++;
    }
  return { win, wins, coins, bowls };
}
// One Hold & Spin respin over 15 cells (null = dark). Returns how many coins landed.
function dlHsStep(cells, rand) {
  let got = 0;
  for (let i = 0; i < 15; i++)
    if (cells[i] == null && rand(1000) < DL_HS_Q) {
      cells[i] = { v: dlCoin(rand), t: 1 };
      got++;
    }
  return got;
}
// A coin's worth in chips at this bet (jp holds the progressives at max-bet size)
function dlCoinAmt(v, bet, jp) {
  if (typeof v === 'number') return v * bet;
  if (v === 'mini' || v === 'minor') return DL_FIX[v] * bet;
  return Math.floor((jp[v] * bet) / DL_MAXBET);
}
// Simulate n paid spins at bet 100 (progressives at their base). Returns payback and feature counts.
function dlSim(n, rand = (m) => Math.floor(Math.random() * m)) {
  const bet = 100,
    jp = DL_BASE;
  let paid = 0,
    won = 0,
    hs = 0,
    fg = 0,
    grand = 0;
  const feature = (cells) => {
    hs++;
    let left = 3;
    while (left > 0 && cells.some((c) => c == null)) left = dlHsStep(cells, rand) ? 3 : left - 1;
    let t = cells.reduce((a, c) => a + (c ? dlCoinAmt(c.v, bet, jp) : 0), 0);
    if (cells.every((c) => c)) {
      t += dlCoinAmt('grand', bet, jp);
      grand++;
    }
    return t;
  };
  const one = (free) => {
    const { g, vals } = dlGrid(rand, free);
    const e = dlEval(g, bet);
    let w = e.win;
    if (e.coins >= 6) w += feature(dlCells(g, vals));
    return { w, bowls: e.bowls >= 3 };
  };
  for (let i = 0; i < n; i++) {
    paid += bet;
    const r = one(false);
    won += r.w;
    if (r.bowls) {
      fg++;
      for (let f = 6; f > 0; f--) {
        const q = one(true);
        won += q.w;
        if (q.bowls) f += 6;
      }
    }
  }
  return { rtp: won / paid, hs: hs / n, fg: fg / n, grand };
}
// The locked coins of a grid, as Hold & Spin cells (index = c * 3 + r)
function dlCells(g, vals) {
  const cells = Array(15).fill(null);
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 3; r++) if (g[c][r] === 'paw') cells[c * 3 + r] = { v: vals[c][r] };
  return cells;
}

// ---------- the machine ----------
let DL = null;
const DLX = 205,
  DLY = 150,
  DCW = 110,
  DCH = 88;
const dlBet = () => DL_BETS[DL.bi],
  dlBusy = () => !!(DL.spin || DL.hs || DL.fs > 0 || DL.fsReady || DL.wait),
  // a bonus that has landed and waits for the player's tap to begin
  dlReady = () => !!((DL.hs && !DL.hs.go) || (DL.fsReady && !DL.hs));
function dlInit() {
  if (!S.ddl || !S.ddl.major) S.ddl = { major: DL_BASE.major, grand: DL_BASE.grand };
  if (!DL)
    DL = {
      bi: 0,
      grid: [
        ['dog', 'A', 'paw'],
        ['bone', 'dog', 'K'],
        ['paw', 'wild', 'dog'],
        ['Q', 'dog', 'hyd'],
        ['dog', 'tag', 'paw'],
      ],
      vals: [
        [null, null, 2],
        [null, null, null],
        ['mini', null, null],
        [null, null, null],
        [null, null, 5],
      ],
      spin: null,
      hs: null,
      fs: 0,
      fsTot: 0,
      fsWin: 0,
      fsBet: 0,
      auto: false,
      fsReady: false,
      sess: 0,
      wins: [],
      last: null,
      celebrate: null,
      msg: 'Space to spin. Six paw coins start Hold & Spin.',
    };
  DL.spin = null;
  DL.wait = false;
  // A feature left mid-way (the page closed) is paid out rather than lost
  if (DL.hs) dlHsEnd();
}
function dlStart() {
  // A landed bonus waits for this tap, so the player sees it before it plays
  if (DL.hs) {
    if (!DL.hs.go) {
      DL.hs.go = true;
      dlHsSpin();
    }
    return;
  }
  if (DL.fsReady) {
    DL.fsReady = false;
    DL.msg = 'Free games!';
  }
  if (DL.spin || DL.wait) return;
  if (DL.celebrate && performance.now() - DL.celebrate.t0 < 1500) return;
  const free = DL.fs > 0;
  const bet = free ? DL.fsBet : dlBet();
  if (!free) {
    if (S.chips < bet) {
      DL.auto = false;
      tblBar();
      return toast('Not enough chips. Buy more at the cage.', 'bad');
    }
    if (!casinoClock('dl')) return;
    wager(bet, 'dl');
    S.ddl.major += 5;
    S.ddl.grand += 2.5;
    DL.sess -= bet;
  } else {
    casinoClock('dl', true);
    DL.fs--;
  }
  sfx('slots');
  const { g, vals } = dlGrid(crand, free);
  DL.spin = { t0: performance.now(), g, vals, free, bet, stops: [650, 900, 1150, 1400, 1700] };
  DL.wins = [];
  DL.celebrate = null;
  tblBar();
  setTimeout(dlResolve, DL.spin.stops[4] + 60);
}
function dlResolve() {
  if (!DL || !DL.spin) return;
  const { g, vals, free, bet } = DL.spin;
  DL.grid = g;
  DL.vals = vals;
  DL.spin = null;
  const e = dlEval(g, bet);
  dlPay(e.win, bet);
  DL.wins = e.wins;
  if (free) DL.fsWin += e.win;
  DL.msg = e.win
    ? `${free ? 'Free game pays ' : 'Pays '}${fmt(e.win)}.`
    : free
      ? 'Free game: no win.'
      : 'No win.';
  if (e.bowls >= 3) {
    DL.fs += 6;
    DL.fsTot += 6;
    if (!free) {
      DL.fsWin = 0;
      DL.fsBet = bet;
    }
    DL.auto = false;
    if (!free) DL.fsReady = true;
    DL.msg += free ? ' Three bowls: +6 free games!' : ' Three bowls: 6 FREE GAMES! Space to start them.';
    toast(free ? '+6 more free games!' : 'Three bowls! 6 FREE GAMES', 'lvl');
  }
  if (e.coins >= 6) {
    DL.hs = { cells: dlCells(g, vals), left: 3, bet, spin: null, free, go: false };
    DL.auto = false;
    DL.msg = `${e.coins} paw coins! HOLD & SPIN: 3 respins, each new coin resets them. Space to start.`;
    toast('HOLD & SPIN!', 'lvl');
    sfx('coin');
    tblBar();
    return;
  }
  dlCelebrate(e.win, bet);
  dlNext(e.win);
}
function dlPay(win, bet) {
  if (!win) return;
  S.chips += win;
  DL.sess += win;
  DL.last = { win, t0: performance.now() };
  if (win > bet) S.stats.chipsWon += win - bet;
}
function dlCelebrate(win, bet, kind) {
  const m = win / bet;
  if (!kind) kind = m >= 100 ? 'MEGA WIN' : m >= 25 ? 'BIG WIN' : m >= 10 ? 'NICE WIN' : '';
  if (!kind) return;
  DL.celebrate = { kind, amt: win, t0: performance.now() };
  if (kind !== 'NICE WIN') {
    DL.auto = false;
    S.stats.slotBig = (S.stats.slotBig || 0) + 1;
  }
}
// After a spin or a feature: finish free games, or run the next free game / auto spin.
// Free games that just landed wait for the player's tap.
function dlNext(win) {
  if (DL.fsReady) {
    if (!/Space to start/.test(DL.msg)) DL.msg += ' Space to start your free games.';
    return tblBar();
  }
  if (DL.fs === 0 && DL.fsTot) {
    DL.msg += ` Free games paid ${fmt(DL.fsWin)}.`;
    toast(`Free games paid ${fmt(DL.fsWin)}`, 'good');
    DL.fsTot = 0;
  }
  tblBar();
  if (DL.fs > 0 || DL.auto)
    setTimeout(
      () => {
        if (TB && TB.kind === 'dl' && DL && !DL.spin && !DL.hs && !DL.fsReady && (DL.fs > 0 || DL.auto))
          dlStart();
      },
      DL.celebrate ? 2600 : win ? 1100 : 600,
    );
}
function dlHsSpin() {
  const H = DL && DL.hs;
  if (!H || H.spin) return;
  for (const c of H.cells) if (c) c.t = 0;
  H.spin = performance.now();
  sfx('slots');
  tblBar();
  setTimeout(() => {
    if (!DL || DL.hs !== H) return;
    H.spin = null;
    const got = dlHsStep(H.cells, crand);
    H.left = got ? 3 : H.left - 1;
    const n = H.cells.filter((c) => c).length;
    if (got) sfx('coin');
    DL.msg = got
      ? `${got > 1 ? got + ' coins' : 'A coin'} landed. Respins back to 3. ${n} of 15.`
      : `${H.left} respin${H.left === 1 ? '' : 's'} left. ${n} of 15.`;
    tblBar();
    if (H.left > 0 && n < 15) setTimeout(dlHsSpin, got ? 900 : 650);
    else setTimeout(dlHsEnd, 900);
  }, 950);
}
function dlHsEnd() {
  const H = DL.hs;
  if (!H) return;
  const bet = H.bet;
  let total = 0,
    top = '';
  const hit = (k) => {
    if (k === 'major' || k === 'grand') {
      S.stats.jackpots++;
      S.news.unshift(
        `Day ${S.day}: Someone hit the Dirt Dog Link ${k.toUpperCase()} for ${fmt(dlCoinAmt(k, bet, S.ddl))}.`,
      );
    }
  };
  for (const c of H.cells)
    if (c) {
      total += dlCoinAmt(c.v, bet, S.ddl);
      if (typeof c.v === 'string') {
        hit(c.v);
        if (['mini', 'minor', 'major'].indexOf(c.v) > ['mini', 'minor', 'major'].indexOf(top)) top = c.v;
      }
    }
  const full = H.cells.every((c) => c);
  if (full) {
    total += dlCoinAmt('grand', bet, S.ddl);
    hit('grand');
    S.ddl.grand = DL_BASE.grand;
    top = 'grand';
    stockEvent('TWG', -0.03, 'pays out a record slot jackpot');
  }
  if (H.cells.some((c) => c && c.v === 'major')) S.ddl.major = DL_BASE.major;
  DL.hs = null;
  // Show the coins that paid on the reels until the next spin
  for (let c = 0; c < 5; c++)
    for (let r = 0; r < 3; r++) {
      const cell = H.cells[c * 3 + r];
      DL.grid[c][r] = cell ? 'paw' : 'blank';
      DL.vals[c][r] = cell ? cell.v : null;
    }
  dlPay(total, bet);
  if (H.free) DL.fsWin += total;
  DL.msg = `Hold & Spin paid ${fmt(total)}${top ? ` with the ${top.toUpperCase()}` : ''}.`;
  dlCelebrate(total, bet, top === 'grand' || top === 'major' ? top.toUpperCase() : '');
  if (!DL.celebrate) DL.celebrate = { kind: 'HOLD & SPIN', amt: total, t0: performance.now() };
  dlNext(total);
}
function dlKey(k) {
  if (k === 'escape') {
    if (!dlBusy()) {
      DL.auto = false;
      tblClose();
    }
    return;
  }
  if (k === ' ' || k === 'enter') {
    if (DL.auto) {
      DL.auto = false;
      return tblBar();
    }
    return dlStart();
  }
  if (k === 'a') return dlAuto();
  if (dlBusy()) return;
  if (k === 'arrowup' || k === '=' || k === '+') DL.bi = Math.min(DL_BETS.length - 1, DL.bi + 1);
  else if (k === 'arrowdown' || k === '-') DL.bi = Math.max(0, DL.bi - 1);
  else if (k === 'm') DL.bi = DL_BETS.length - 1;
  else return;
  tblBar();
}
// Auto spin is a switch: on, it keeps spinning until you turn it off, a bonus lands, a big win
// stops it or the chips run out.
function dlAuto() {
  if (DL.auto) DL.auto = false;
  else if (!dlBusy() && S.chips >= dlBet()) {
    DL.auto = true;
    dlStart();
  }
  tblBar();
}
function dlClick(X, Y) {
  if (X >= DLX && X < DLX + 5 * DCW && Y >= DLY && Y < DLY + 3 * DCH) dlStart();
}
function dlBarHTML() {
  const acts = [];
  const btn = (l, f, dis, main, kb) => {
    acts.push(f);
    return `<button data-t="${acts.length - 1}" class="tb${main ? ' main' : ''}" ${dis ? 'disabled' : ''}>${l}${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
  };
  const busy = dlBusy();
  const setB = (i) => () => {
    DL.bi = i;
    tblBar();
  };
  let mid =
    btn('−', setB(Math.max(0, DL.bi - 1)), busy || DL.bi === 0, false, '↓') +
    `<span class="tmsg">Bet ${fmt(dlBet())}</span>` +
    btn(
      '+',
      setB(Math.min(DL_BETS.length - 1, DL.bi + 1)),
      busy || DL.bi === DL_BETS.length - 1,
      false,
      '↑',
    ) +
    btn('Max bet', setB(DL_BETS.length - 1), busy || DL.bi === DL_BETS.length - 1, false, 'M');
  mid += btn(`Auto: ${DL.auto ? 'On' : 'Off'}`, dlAuto, !DL.auto && (busy || S.chips < dlBet()), false, 'A');
  const H = DL.hs;
  const ready = dlReady();
  const lbl =
    H && !H.go
      ? 'Start Hold & Spin'
      : H
        ? `Respins ${H.left}`
        : DL.fsReady
          ? 'Start free games'
          : DL.fs
            ? `Free game (${DL.fs})`
            : `Spin ${fmt(dlBet())}`;
  mid += btn(lbl, dlStart, !ready && (busy || S.chips < dlBet()), true, 'Space');
  const html = `<div class="tl"><div class="tt">Dirt Dog Link</div><div class="ts">${DL.msg}</div></div><div class="tm">${mid}</div>
   <div class="tr"><div class="tt">Chips ${fmt(S.chips)}</div><div class="ts">session ${DL.sess >= 0 ? '+' : ''}${fmt(DL.sess)}</div></div>
   ${
     busy
       ? ''
       : `<button data-t="${
           acts.push(() => {
             DL.auto = false;
             tblClose();
           }) - 1
         }" class="tx" title="Leave machine">✕</button>`
   }`;
  return { html, acts };
}

// ---------- drawing ----------
const DL_JPC = { mini: '#3aa860', minor: '#2a7ae0', major: '#9a3ad0', grand: '#e0303a' };
function dlCoinLabel(v, bet) {
  if (typeof v === 'number') return fmt(v * bet);
  return v.toUpperCase();
}
// A symbol centred at (cx, cy). v is a coin's value; bet sizes its label.
function dlSym(x, k, cx, cy, s = 1, v = null, bet = 25) {
  const O = '#140c14';
  x.save();
  x.translate(cx, cy);
  x.scale(s, s);
  const blob = (pts, col) => {
    x.fillStyle = col;
    x.beginPath();
    pts.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b)));
    x.closePath();
    x.fill();
  };
  const circ = (a, b, r, col) => {
    x.fillStyle = col;
    x.beginPath();
    x.arc(a, b, r, 0, 7);
    x.fill();
  };
  if (k === 'dog') {
    // a scruffy mutt: floppy ears, muzzle, a scar over one eye
    x.fillStyle = O;
    x.beginPath();
    x.ellipse(-22, -6, 12, 22, 0.35, 0, 7);
    x.ellipse(22, -6, 12, 22, -0.35, 0, 7);
    x.fill();
    x.fillStyle = '#6a3a1a';
    x.beginPath();
    x.ellipse(-22, -6, 9, 19, 0.35, 0, 7);
    x.ellipse(22, -6, 9, 19, -0.35, 0, 7);
    x.fill();
    circ(0, 0, 27, O);
    circ(0, 0, 24, '#b87838');
    x.fillStyle = '#e8c08a';
    x.beginPath();
    x.ellipse(0, 12, 15, 11, 0, 0, 7);
    x.fill();
    circ(-9, -6, 4, O);
    circ(9, -6, 4, O);
    circ(0, 6, 5, O);
    x.strokeStyle = '#7a2a1a';
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(5, -16);
    x.lineTo(14, -2);
    x.stroke();
    x.fillStyle = '#e0506a';
    x.fillRect(-3, 15, 6, 6);
  } else if (k === 'bone') {
    x.save();
    x.rotate(-0.4);
    for (const [col, g] of [
      [O, 4],
      ['#f3ead8', 0],
    ]) {
      x.fillStyle = col;
      x.fillRect(-24 - g / 2, -7 - g / 2, 48 + g, 14 + g);
      for (const a of [-26, 26]) for (const b of [-8, 8]) circ(a, b, 10 + g / 2, col);
    }
    x.fillStyle = '#fffaf0';
    x.fillRect(-18, -5, 20, 3);
    x.restore();
  } else if (k === 'hyd') {
    tpx(x, -18, -14, 36, 42, O);
    tpx(x, -15, -11, 30, 36, '#d8303a');
    tpx(x, -26, -2, 52, 12, O);
    tpx(x, -23, 1, 46, 6, '#d8303a');
    x.fillStyle = O;
    x.beginPath();
    x.arc(0, -14, 17, Math.PI, 0);
    x.fill();
    x.fillStyle = '#e8403a';
    x.beginPath();
    x.arc(0, -14, 14, Math.PI, 0);
    x.fill();
    tpx(x, -4, -34, 8, 6, O);
    tpx(x, -10, 2, 4, 20, '#ff8a7a');
  } else if (k === 'tag') {
    x.save();
    x.rotate(0.2);
    blob(
      [
        [0, -30],
        [24, -16],
        [24, 16],
        [0, 30],
        [-24, 16],
        [-24, -16],
      ],
      O,
    );
    blob(
      [
        [0, -26],
        [20, -14],
        [20, 14],
        [0, 26],
        [-20, 14],
        [-20, -14],
      ],
      '#c8c8d0',
    );
    circ(0, -18, 4, O);
    tText(x, 'DD', 0, 6, 18, '#3a3a48', 'center', 'Pixelify Sans', 700);
    x.restore();
  } else if (k in { A: 1, K: 1, Q: 1, J: 1, T: 1 }) {
    const col = { A: '#e0303a', K: '#2a7ae0', Q: '#3aa860', J: '#e8a030', T: '#9a3ad0' }[k];
    tText(x, k === 'T' ? '10' : k, 0, 2, 50, col, 'center', 'Pixelify Sans', 700, [O, 7]);
  } else if (k === 'wild') {
    tpx(x, -42, -24, 84, 48, O);
    tpx(x, -39, -21, 78, 42, '#7a4a1a');
    tpx(x, -39, -21, 78, 6, '#a86a2a');
    tText(x, 'WILD', 0, 2, 26, '#ffd77a', 'center', 'Pixelify Sans', 700, [O, 4]);
  } else if (k === 'bowl') {
    blob(
      [
        [-34, -4],
        [34, -4],
        [26, 22],
        [-26, 22],
      ],
      O,
    );
    blob(
      [
        [-30, -1],
        [30, -1],
        [23, 19],
        [-23, 19],
      ],
      '#2a7ae0',
    );
    x.fillStyle = '#c87a3a';
    x.beginPath();
    x.ellipse(0, -4, 30, 7, 0, 0, 7);
    x.fill();
    for (let i = -3; i <= 3; i++) circ(i * 7, -6 + (i % 2) * 2, 3, '#8a4a1a');
    tText(x, 'FREE', 0, 11, 12, '#fff', 'center', 'Nunito', 900);
    tText(x, 'GAMES', 0, -22, 11, '#ffd77a', 'center', 'Nunito', 900, [O, 3]);
  } else if (k === 'paw') {
    const jc = typeof v === 'string' ? DL_JPC[v] : null;
    circ(0, -8, 27, O);
    circ(0, -8, 24, jc || '#e8b830');
    circ(0, -8, 19, jc ? '#ffffff33' : '#ffd860');
    // a paw print
    circ(0, -3, 8, O);
    for (const [a, b] of [
      [-10, -14],
      [-4, -20],
      [4, -20],
      [10, -14],
    ])
      circ(a, b, 3.5, O);
    if (v != null) {
      const s2 = dlCoinLabel(v, bet);
      tText(x, s2, 0, 28, s2.length > 6 ? 15 : 18, '#fff4c0', 'center', 'Nunito', 900, [O, 5]);
    }
  }
  x.restore();
}
function dlCabinet(x, now) {
  tpx(x, 0, 0, TW, TH, '#0b060e');
  for (const b of BOKEH) {
    x.globalAlpha = 0.16 + 0.1 * Math.sin(now / 700 + b.p);
    x.fillStyle = b.c;
    x.beginPath();
    x.arc(b.x, b.y + 300, b.r, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  tpx(x, 170, 6, 620, 500, '#8a6a24');
  tpx(x, 174, 10, 612, 492, '#e8c86a');
  tpx(x, 177, 13, 606, 486, '#2a1a10');
  x.strokeStyle = '#e8963a';
  x.lineWidth = 3;
  x.strokeRect(182, 18, 596, 476);
  tText(x, 'DIRT DOG LINK', TW / 2, 38, 28, '#ffe0b0', 'center', 'Pixelify Sans', 700, ['#a8501a', 4]);
  // the four jackpot plaques, valued at the current bet
  const bet = DL.hs ? DL.hs.bet : DL.fs ? DL.fsBet : dlBet();
  ['grand', 'major', 'minor', 'mini'].forEach((k, i) => {
    const X = 196 + i * 144,
      Y = 58;
    tpx(x, X, Y, 136, 50, '#140c14');
    tpx(x, X + 3, Y + 3, 130, 44, DL_JPC[k]);
    tpx(x, X + 6, Y + 19, 124, 25, '#140c14');
    tText(x, k.toUpperCase(), X + 68, Y + 11, 12, '#fff', 'center', 'Nunito', 900);
    const flick =
      k === 'grand' || k === 'major' ? (Math.floor(now / 450) % 2 ? '#ffd77a' : '#fff0c0') : '#ffe7b0';
    tText(x, fmt(dlCoinAmt(k, bet, S.ddl)), X + 68, Y + 32, 18, flick, 'center', 'Nunito', 900);
  });
  for (let i = 0; i < 14; i++) {
    x.fillStyle = Math.floor(now / 120 + i) % 4 === 0 ? '#ffd77a' : '#6a3a1a';
    x.beginPath();
    x.arc(196 + i * 45.5, 124, 3, 0, 7);
    x.fill();
  }
}
function dlDrawScene(x, now) {
  dlCabinet(x, now);
  const H = DL.hs;
  const bet = H ? H.bet : DL.spin ? DL.spin.bet : DL.fs ? DL.fsBet : dlBet();
  tpx(x, DLX - 8, DLY - 8, 5 * DCW + 16, 3 * DCH + 16, '#140c14');
  for (let c = 0; c < 5; c++) {
    const X = DLX + c * DCW;
    x.save();
    x.beginPath();
    x.rect(X + 2, DLY, DCW - 4, 3 * DCH);
    x.clip();
    if (H) {
      // Hold & Spin: locked coins on dark spots; the empty spots flicker while they respin
      for (let r = 0; r < 3; r++) {
        const cell = H.cells[c * 3 + r],
          Y = DLY + r * DCH;
        tpx(x, X + 2, Y + 1, DCW - 4, DCH - 2, cell ? '#3a2410' : '#1e1018');
        if (cell) {
          const pop = cell.t ? 1 + 0.15 * Math.max(0, Math.sin(now / 90)) : 1;
          dlSym(x, 'paw', X + DCW / 2, Y + DCH / 2, pop * 0.95, cell.v, bet);
        } else if (H.spin) {
          x.globalAlpha = 0.25 + 0.2 * Math.sin(now / 60 + c + r);
          dlSym(x, 'paw', X + DCW / 2, Y + DCH / 2, 0.8);
          x.globalAlpha = 1;
        }
      }
    } else {
      tpx(x, X + 2, DLY, DCW - 4, 3 * DCH, DL.fs > 0 || (DL.spin && DL.spin.free) ? '#f4e2c4' : '#fbf6ea');
      const sp = DL.spin;
      const stopAt = sp ? sp.t0 + sp.stops[c] : 0;
      if (sp && now < stopAt) {
        const st = (sp.free ? DL_FSTRIPS : DL_STRIPS)[c],
          off = ((now - sp.t0) / 22) % st.length;
        const base = Math.floor(off),
          fr = off - base;
        x.globalAlpha = 0.75;
        for (let r = -1; r < 4; r++)
          dlSym(
            x,
            st[(base + r + st.length * 10) % st.length],
            X + DCW / 2,
            DLY + (fr - r) * DCH + DCH / 2,
            0.9,
          );
        x.globalAlpha = 1;
        x.fillStyle = 'rgba(251,246,234,.35)';
        x.fillRect(X, DLY, DCW, 3 * DCH);
      } else {
        const g = sp ? sp.g : DL.grid,
          vals = sp ? sp.vals : DL.vals;
        const bounce = sp ? Math.max(0, 1 - (now - stopAt) / 180) * 10 : 0;
        for (let r = 0; r < 3; r++)
          dlSym(x, g[c][r], X + DCW / 2, DLY + r * DCH + DCH / 2 + bounce, 1, vals[c][r], sp ? sp.bet : bet);
      }
    }
    x.restore();
    if (c) tpx(x, X - 1, DLY, 2, 3 * DCH, '#c8863a');
  }
  // the winning ways: box every symbol of the shown win, one win at a time
  if (!DL.spin && !H && DL.wins.length) {
    const w = DL.wins[Math.floor(now / 1000) % DL.wins.length];
    x.strokeStyle = '#ffd24a';
    x.lineWidth = 3;
    for (let c = 0; c < w.n; c++)
      for (let r = 0; r < 3; r++)
        if (DL.grid[c][r] === w.k || DL.grid[c][r] === 'wild')
          x.strokeRect(DLX + c * DCW + 6, DLY + r * DCH + 4, DCW - 12, DCH - 8);
    tText(
      x,
      `${w.n} × ${w.k === 'T' ? '10' : w.k.length > 1 ? w.k.toUpperCase() : w.k} · ${w.ways} way${w.ways > 1 ? 's' : ''}: ${fmt(w.amt)}`,
      TW / 2,
      DLY + 3 * DCH + 14,
      15,
      '#ffd77a',
      'center',
      'Nunito',
      900,
      ['#140c14', 4],
    );
  }
  // feature banners
  const band = (s, col) => {
    tpx(x, 182, DLY + 3 * DCH + 2, 596, 28, col);
    tText(x, s, TW / 2, DLY + 3 * DCH + 16, 16, '#ffd77a', 'center', 'Nunito', 900);
  };
  if (H) {
    const n = H.cells.filter((c) => c).length;
    const pips = [0, 1, 2].map((i) => (i < H.left ? '●' : '○')).join(' ');
    band(`HOLD & SPIN · RESPINS ${pips} · ${n}/15 · FILL ALL 15 FOR THE GRAND`, '#5a2a10');
  } else if (DL.fs > 0 || (DL.spin && DL.spin.free))
    band(`FREE GAMES ${DL.fsTot - DL.fs}/${DL.fsTot} · WON ${fmt(DL.fsWin)}`, '#1a3a6a');
  // pays strip
  if (!H) {
    tText(x, '5 of a kind, per way × bet', TW / 2, TH - 70, 11, '#e8d0b0', 'center', 'Nunito', 800);
    [
      ['dog', 'dog'],
      ['bone', 'bone'],
      ['hyd', 'hyd'],
      ['tag', 'tag'],
    ].forEach(([k], i) => {
      const X = 250 + i * 130,
        Y = TH - 48;
      dlSym(x, k, X, Y, 0.42);
      tText(x, `${DL_PAY[k][2] / 10}×`, X + 40, Y, 15, '#ffd77a', 'center', 'Nunito', 900);
    });
  }
  // the rules line, sized to fit inside the cabinet
  const rules =
    '243 ways · 6+ paw coins = HOLD & SPIN · 3 bowls on reels 2–4 = 6 free games · wilds on reels 2–5';
  x.font = '800 12px Nunito';
  tText(
    x,
    rules,
    TW / 2,
    TH - 22,
    Math.min(12, (12 * 560) / x.measureText(rules).width),
    '#f0dcc0',
    'center',
    'Nunito',
    800,
  );
  // celebration
  const C = DL.celebrate;
  if (C && now - C.t0 < 3200) {
    const t = (now - C.t0) / 1000;
    x.globalAlpha = Math.min(1, t * 3) * (t > 2.6 ? 1 - (t - 2.6) / 0.6 : 1);
    x.fillStyle = 'rgba(10,5,15,.55)';
    x.fillRect(DLX - 8, DLY - 8, 5 * DCW + 16, 3 * DCH + 16);
    for (let i = 0; i < 36; i++) {
      const px = (i * 137 + (now / 3) * ((i % 3) + 1)) % TW,
        py = (i * 71 + t * 300 * ((i % 4) + 1)) % TH;
      x.fillStyle = '#e8b830';
      x.beginPath();
      x.ellipse(px, py, 6, 4, 0, 0, 7);
      x.fill();
    }
    const big = C.kind === 'GRAND' || C.kind === 'MAJOR';
    tText(
      x,
      C.kind,
      TW / 2,
      DLY + 90,
      big ? 60 : 48,
      big ? '#ffd24a' : '#ffb060',
      'center',
      'Pixelify Sans',
      700,
      ['#140c14', 10],
    );
    tText(
      x,
      fmt(Math.floor(C.amt * Math.min(1, t / 1.6))),
      TW / 2,
      DLY + 160,
      42,
      '#ffeec0',
      'center',
      'Nunito',
      900,
      ['#140c14', 8],
    );
    x.globalAlpha = 1;
  } else if (DL.last && now - DL.last.t0 < 1500)
    tText(x, `+${fmt(DL.last.win)}`, TW / 2, DLY - 18, 22, '#7ae86a', 'center', 'Nunito', 900, [
      '#140c14',
      5,
    ]);
}
