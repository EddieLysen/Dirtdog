'use strict';
// ===================== SLOTS: Tidewater Riches (5 reels, 20 lines, free spins, progressive) =====================
// ---- slot math ----
const SLS = {
  cherry: { p: [5, 18, 50] },
  lemon: { p: [5, 18, 50] },
  bell: { p: [12, 35, 100] },
  bar: { p: [18, 60, 200] },
  seven: { p: [30, 150, 1000] },
  dia: { p: [60, 400, 3000] },
  wild: { p: [0, 0, 0] },
  star: { p: [0, 0, 0] },
  crown: { p: [0, 0, 0] },
};
const SL_W = [
  { cherry: 9, lemon: 9, bell: 7, bar: 5, seven: 3, dia: 2, wild: 0, star: 2, crown: 2 },
  { cherry: 9, lemon: 9, bell: 7, bar: 5, seven: 3, dia: 2, wild: 2, star: 0, crown: 2 },
  { cherry: 9, lemon: 9, bell: 7, bar: 5, seven: 3, dia: 2, wild: 2, star: 2, crown: 2 },
  { cherry: 9, lemon: 9, bell: 7, bar: 5, seven: 3, dia: 2, wild: 2, star: 0, crown: 2 },
  { cherry: 9, lemon: 9, bell: 7, bar: 5, seven: 3, dia: 2, wild: 0, star: 2, crown: 2 },
];
function slStrip(w, seed) {
  const a = [];
  for (const k in w) for (let i = 0; i < w[k]; i++) a.push(k);
  let s = seed;
  const r = () => {
    s = (s * 1103515245 + 12345) % 2147483648;
    return s / 2147483648;
  };
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const SL_STRIPS = SL_W.map((w, i) => slStrip(w, 1234 + i * 77));
const SL_LINES = [
  [1, 1, 1, 1, 1],
  [0, 0, 0, 0, 0],
  [2, 2, 2, 2, 2],
  [0, 1, 2, 1, 0],
  [2, 1, 0, 1, 2],
  [0, 0, 1, 2, 2],
  [2, 2, 1, 0, 0],
  [1, 0, 0, 0, 1],
  [1, 2, 2, 2, 1],
  [0, 1, 1, 1, 0],
  [2, 1, 1, 1, 2],
  [1, 0, 1, 2, 1],
  [1, 2, 1, 0, 1],
  [0, 1, 0, 1, 0],
  [2, 1, 2, 1, 2],
  [1, 1, 0, 1, 1],
  [1, 1, 2, 1, 1],
  [0, 2, 0, 2, 0],
  [2, 0, 2, 0, 2],
  [0, 2, 2, 2, 0],
];
function slGrid(rand) {
  return SL_STRIPS.map((st) => {
    const p = rand(st.length);
    return [st[p], st[(p + 1) % st.length], st[(p + 2) % st.length]];
  });
}
function slEval(g, lineBet, maxBet) {
  let win = 0,
    wins = [],
    jackpot = false;
  for (let li = 0; li < SL_LINES.length; li++) {
    const L = SL_LINES[li];
    const syms = L.map((r, c) => g[c][r]);
    let base = syms.find((s) => s !== 'wild');
    if (!base) base = 'seven';
    if (base === 'star' || base === 'crown') continue;
    let n = 0;
    for (const s of syms) {
      if (s === base || s === 'wild') n++;
      else break;
    }
    if (n >= 3) {
      let m = SLS[base].p[n - 3];
      if (m) {
        win += m * lineBet;
        wins.push({ li, n, base, amt: m * lineBet });
      }
    }
  }
  let stars = 0;
  for (const col of g) for (const s of col) if (s === 'star') stars++;
  const crownReels = g.filter((col) => col.includes('crown')).length;
  if (crownReels === 5) {
    if (maxBet) jackpot = true;
    else {
      win += 2000 * lineBet;
      wins.push({ crown: 5, amt: 2000 * lineBet });
    }
  } else if (crownReels === 4) {
    win += 100 * lineBet;
    wins.push({ crown: 4, amt: 100 * lineBet });
  } else if (crownReels === 3) {
    win += 10 * lineBet;
    wins.push({ crown: 3, amt: 10 * lineBet });
  }
  return { win, wins, stars, jackpot, crownReels };
}
// ---- the machine: state, spins, keys, drawing ----
let SL = null;
const SL_BETS = [1, 2, 5, 10, 25];
const SLX = 205,
  SLY = 150,
  SCW = 110,
  SCH = 88;
function slInit() {
  if (!SL)
    SL = {
      li: 0,
      grid: [
        ['seven', 'bar', 'bell'],
        ['seven', 'wild', 'bell'],
        ['seven', 'dia', 'bell'],
        ['seven', 'wild', 'bell'],
        ['seven', 'bar', 'bell'],
      ],
      spin: null,
      fs: 0,
      fsTot: 0,
      fsWin: 0,
      auto: 0,
      msg: 'Space to spin. 20 lines. Max bet for the progressive.',
      sess: 0,
      streak: 0,
      celebrate: null,
      last: null,
      winsShow: [],
    };
  SL.spin = null;
}
const slLine = () => SL_BETS[SL.li],
  slTotal = () => slLine() * 20,
  slMax = () => SL.li === SL_BETS.length - 1;
function slStart() {
  if (SL.spin || (SL.celebrate && performance.now() - SL.celebrate.t0 < 1500)) return;
  const free = SL.fs > 0;
  if (!free) {
    if (S.chips < slTotal()) {
      SL.auto = 0;
      return toast('Not enough chips. Buy more at the cage.', 'bad');
    }
    if (!casinoClock('sl')) return;
    wager(slTotal(), 'sl');
    S.jp += slTotal() * 0.02;
  } else {
    casinoClock('sl', true);
    SL.fs--;
  }
  const g = slGrid((n) => crand(n));
  SL.spin = {
    t0: performance.now(),
    g,
    free,
    stops: [700, 950, 1200, 1450, 1750].map((t) => t + (free ? 0 : 0)),
  };
  SL.winsShow = [];
  SL.celebrate = null;
  tblBar();
  setTimeout(slResolve, SL.spin.stops[4] + 60);
}
function slResolve() {
  if (!SL || !SL.spin) return;
  const { g, free } = SL.spin;
  SL.grid = g;
  SL.spin = null;
  const e = slEval(g, slLine(), slMax());
  let win = e.win * (free ? 3 : 1);
  let jp = 0;
  if (e.jackpot) {
    jp = S.jp;
    win += jp;
    S.jp = 25000;
    S.stats.jackpots++;
    S.news.unshift(`Day ${S.day}: Someone hit the Tidewater Riches progressive for ${fmt(jp)}.`);
    stockEvent('TWG', -0.03, 'pays out a record slot jackpot');
  }
  S.chips += win;
  const bet = free ? 0 : slTotal();
  if (win > bet) S.stats.chipsWon += win - bet;
  SL.sess += win - bet;
  if (free) SL.fsWin += win;
  if (e.stars >= 3) {
    const add = 10;
    SL.fs += add;
    SL.fsTot += add;
    toast(free ? `+${add} more free spins!` : `${e.stars} stars! ${add} FREE SPINS at 3x!`, 'lvl');
    if (!free) {
      SL.fsWin = 0;
    }
    SL.auto = 0;
  }
  const mult = win / slTotal();
  if (win > bet) SL.streak = SL.streak > 0 ? SL.streak + 1 : 1;
  else if (!free) SL.streak = SL.streak < 0 ? SL.streak - 1 : -1;
  SL.winsShow = e.wins;
  SL.last = { win, t0: performance.now() };
  if (jp) SL.celebrate = { kind: 'JACKPOT', amt: win, t0: performance.now() };
  else if (mult >= 100) SL.celebrate = { kind: 'MEGA WIN', amt: win, t0: performance.now() };
  else if (mult >= 25) SL.celebrate = { kind: 'BIG WIN', amt: win, t0: performance.now() };
  else if (mult >= 10) SL.celebrate = { kind: 'NICE WIN', amt: win, t0: performance.now() };
  if (SL.celebrate && SL.celebrate.kind !== 'NICE WIN') {
    SL.auto = 0;
    S.stats.slotBig = (S.stats.slotBig || 0) + 1;
  }
  SL.msg = jp
    ? `JACKPOT! ${fmt(jp)}!`
    : win
      ? `${free ? 'Free spin pays ' : 'Pays '}${fmt(win)}${free ? ' (3x)' : ''}.`
      : free
        ? 'Free spin: no win.'
        : 'No win.';
  if (SL.fs === 0 && free) {
    SL.msg += ` Free spins total: ${fmt(SL.fsWin)}.`;
    toast(`Free spins paid ${fmt(SL.fsWin)}`, 'good');
    SL.fsTot = 0;
  }
  tblBar();
  const next = SL.fs > 0 || SL.auto > 0;
  if (SL.auto > 0 && SL.fs === 0) SL.auto--;
  if (next)
    setTimeout(
      () => {
        if (TB && TB.kind === 'sl' && !SL.spin) slStart();
      },
      SL.celebrate ? 2600 : win ? 1100 : 600,
    );
}
function slKey(k) {
  if (k === 'escape') {
    if (!SL.spin && !SL.fs) {
      SL.auto = 0;
      tblClose();
    }
    return;
  }
  if (k === ' ' || k === 'enter') {
    if (SL.auto) {
      SL.auto = 0;
      tblBar();
      return;
    }
    slStart();
  }
  if (SL.spin || SL.fs) return;
  if (k === 'arrowup' || k === '=' || k === '+') {
    SL.li = Math.min(SL_BETS.length - 1, SL.li + 1);
    tblBar();
  }
  if (k === 'arrowdown' || k === '-') {
    SL.li = Math.max(0, SL.li - 1);
    tblBar();
  }
  if (k === 'm') {
    SL.li = SL_BETS.length - 1;
    tblBar();
  }
}
function slClick(X, Y) {
  if (X >= SLX && X < SLX + 5 * SCW && Y >= SLY && Y < SLY + 3 * SCH) slStart();
}
function slBarHTML() {
  const acts = [];
  const btn = (l, f, dis, main, kb) => {
    acts.push(f);
    return `<button data-t="${acts.length - 1}" class="tb${main ? ' main' : ''}" ${dis ? 'disabled' : ''}>${l}${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
  };
  const busy = !!SL.spin || SL.fs > 0;
  let mid =
    btn(
      '−',
      () => {
        SL.li = Math.max(0, SL.li - 1);
        tblBar();
      },
      busy || SL.li === 0,
      false,
      '↓',
    ) +
    `<span class="tmsg">${fmt(slLine())}/line · ${fmt(slTotal())}</span>` +
    btn(
      '+',
      () => {
        SL.li = Math.min(SL_BETS.length - 1, SL.li + 1);
        tblBar();
      },
      busy || slMax(),
      false,
      '↑',
    ) +
    btn(
      'Max bet',
      () => {
        SL.li = SL_BETS.length - 1;
        tblBar();
      },
      busy || slMax(),
      false,
      'M',
    );
  mid += SL.auto
    ? btn(
        `Stop auto (${SL.auto})`,
        () => {
          SL.auto = 0;
          tblBar();
        },
        false,
        false,
        'Space',
      )
    : btn(
        'Auto ×10',
        () => {
          SL.auto = 9;
          slStart();
        },
        busy || S.chips < slTotal(),
        false,
      );
  mid += btn(
    SL.fs ? `Free spin (${SL.fs})` : `Spin ${fmt(slTotal())}`,
    slStart,
    !!SL.spin || SL.fs > 0 || S.chips < slTotal(),
    true,
    'Space',
  );
  const st =
    SL.streak > 0
      ? `<b style="color:#ffd77a">${SL.streak} wins in a row</b>`
      : SL.streak < 0
        ? `${-SL.streak} dry spins`
        : '—';
  const html = `<div class="tl"><div class="tt">Tidewater Riches</div><div class="ts">${SL.msg}</div></div><div class="tm">${mid}</div>
   <div class="tr"><div class="tt">Chips ${fmt(S.chips)}</div><div class="ts">${st} · session ${SL.sess >= 0 ? '+' : ''}${fmt(SL.sess)}</div></div>
   ${
     busy
       ? ''
       : `<button data-t="${
           acts.push(() => {
             SL.auto = 0;
             tblClose();
           }) - 1
         }" class="tx" title="Leave machine">✕</button>`
   }`;
  return { html, acts };
}
function slSym(x, k, X, Y, s = 1) {
  const c = X + SCW / 2,
    m = Y + SCH / 2;
  x.save();
  x.translate(c, m);
  x.scale(s, s);
  const O = '#140c14';
  if (k === 'cherry') {
    x.strokeStyle = '#3a8a3a';
    x.lineWidth = 4;
    x.beginPath();
    x.moveTo(-10, 0);
    x.quadraticCurveTo(-4, -26, 10, -26);
    x.moveTo(12, 2);
    x.quadraticCurveTo(8, -18, 10, -26);
    x.stroke();
    for (const [dx, dy] of [
      [-12, 10],
      [12, 12],
    ]) {
      x.fillStyle = O;
      x.beginPath();
      x.arc(dx, dy, 14, 0, 7);
      x.fill();
      x.fillStyle = '#e03a3a';
      x.beginPath();
      x.arc(dx, dy, 11, 0, 7);
      x.fill();
      x.fillStyle = '#ff9a9a';
      x.fillRect(dx - 6, dy - 6, 4, 4);
    }
  } else if (k === 'lemon') {
    x.fillStyle = O;
    x.beginPath();
    x.ellipse(0, 0, 30, 22, 0, 0, 7);
    x.fill();
    x.fillStyle = '#f5d04a';
    x.beginPath();
    x.ellipse(0, 0, 27, 19, 0, 0, 7);
    x.fill();
    x.fillStyle = '#fff4a8';
    x.fillRect(-14, -10, 8, 4);
  } else if (k === 'bell') {
    x.fillStyle = O;
    x.beginPath();
    x.moveTo(-28, 18);
    x.quadraticCurveTo(-24, -28, 0, -28);
    x.quadraticCurveTo(24, -28, 28, 18);
    x.closePath();
    x.fill();
    x.fillStyle = '#e8c040';
    x.beginPath();
    x.moveTo(-24, 15);
    x.quadraticCurveTo(-20, -24, 0, -24);
    x.quadraticCurveTo(20, -24, 24, 15);
    x.closePath();
    x.fill();
    x.fillStyle = O;
    x.beginPath();
    x.arc(0, 20, 6, 0, 7);
    x.fill();
    x.fillStyle = '#fff0a0';
    x.fillRect(-12, -14, 5, 14);
  } else if (k === 'bar') {
    tpx(x, -36, -16, 72, 32, O);
    tpx(x, -33, -13, 66, 26, '#f3ead8');
    tText(x, 'BAR', 0, 1, 22, '#1a1418', 'center', 'Pixelify Sans', 700);
  } else if (k === 'seven') {
    tText(x, '7', 0, 2, 64, '#ff3a5a', 'center', 'Pixelify Sans', 700, [O, 8]);
  } else if (k === 'dia') {
    x.fillStyle = O;
    x.beginPath();
    x.moveTo(0, -32);
    x.lineTo(30, -6);
    x.lineTo(0, 32);
    x.lineTo(-30, -6);
    x.closePath();
    x.fill();
    x.fillStyle = '#5ff2ff';
    x.beginPath();
    x.moveTo(0, -27);
    x.lineTo(25, -6);
    x.lineTo(0, 26);
    x.lineTo(-25, -6);
    x.closePath();
    x.fill();
    x.fillStyle = '#d8ffff';
    x.beginPath();
    x.moveTo(-14, -8);
    x.lineTo(0, -22);
    x.lineTo(4, -8);
    x.closePath();
    x.fill();
  } else if (k === 'wild') {
    tpx(x, -40, -22, 80, 44, O);
    tpx(x, -37, -19, 74, 38, '#a8307a');
    tText(x, 'WILD', 0, 1, 26, '#ffe08a', 'center', 'Pixelify Sans', 700);
  } else if (k === 'star') {
    x.fillStyle = O;
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 14 : 32,
        a = (i * Math.PI) / 5 - Math.PI / 2;
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
    x.fillStyle = '#ffd24a';
    x.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 11 : 27,
        a = (i * Math.PI) / 5 - Math.PI / 2;
      x.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    x.closePath();
    x.fill();
    tText(x, 'FREE', 0, 3, 9, '#7a3a0a');
  } else if (k === 'crown') {
    x.fillStyle = O;
    x.beginPath();
    x.moveTo(-32, 18);
    x.lineTo(-32, -14);
    x.lineTo(-16, 2);
    x.lineTo(0, -22);
    x.lineTo(16, 2);
    x.lineTo(32, -14);
    x.lineTo(32, 18);
    x.closePath();
    x.fill();
    x.fillStyle = '#e8c040';
    x.beginPath();
    x.moveTo(-28, 15);
    x.lineTo(-28, -6);
    x.lineTo(-15, 7);
    x.lineTo(0, -16);
    x.lineTo(15, 7);
    x.lineTo(28, -6);
    x.lineTo(28, 15);
    x.closePath();
    x.fill();
    x.fillStyle = '#c03a3a';
    x.fillRect(-4, 4, 8, 8);
  }
  x.restore();
}
function slDrawScene(x, now) {
  tpx(x, 0, 0, TW, TH, '#0b060e');
  for (const b of BOKEH) {
    x.globalAlpha = 0.18 + 0.1 * Math.sin(now / 700 + b.p);
    x.fillStyle = b.c;
    x.beginPath();
    x.arc(b.x, b.y + 300, b.r, 0, 7);
    x.fill();
  }
  x.globalAlpha = 1;
  // cabinet
  tpx(x, 170, 14, 620, 490, '#8a6a24');
  tpx(x, 174, 18, 612, 482, '#e8c86a');
  tpx(x, 177, 21, 606, 476, '#2a0a20');
  x.strokeStyle = '#ff4fd8';
  x.lineWidth = 3;
  x.strokeRect(184, 28, 592, 462);
  // topper + jackpot meter
  tText(x, 'TIDEWATER RICHES', TW / 2, 52, 30, '#ffd6f0', 'center', 'Pixelify Sans', 700, ['#ff4fd8', 3]);
  tpx(x, 290, 68, 380, 60, '#8a6a24');
  tpx(x, 293, 71, 374, 54, '#0b060e');
  x.strokeStyle = '#ffe27a';
  x.lineWidth = 1;
  x.strokeRect(296.5, 74.5, 367, 47);
  const jpShow = Math.floor(S.jp + ((now / 1000) % 1) * 0);
  tText(x, 'PROGRESSIVE JACKPOT', TW / 2, 85, 13, '#ffe27a', 'center', 'Nunito', 900);
  tText(
    x,
    fmt(jpShow),
    TW / 2,
    108,
    30,
    Math.floor(now / 400) % 2 ? '#ffd77a' : '#fff3d8',
    'center',
    'Nunito',
    900,
    ['#5a3a0a', 4],
  );
  for (let i = 0; i < 14; i++) {
    const on = Math.floor(now / 120 + i) % 4 === 0;
    x.fillStyle = on ? '#ffd77a' : '#6a3a2a';
    x.beginPath();
    x.arc(196 + i * 45.5, 136, 3, 0, 7);
    x.fill();
  }
  // reels
  tpx(x, SLX - 8, SLY - 8, 5 * SCW + 16, 3 * SCH + 16, '#140c14');
  for (let c = 0; c < 5; c++) {
    const X = SLX + c * SCW;
    tpx(x, X + 2, SLY, SCW - 4, 3 * SCH, '#fbf6ea');
    const sp = SL.spin;
    const stopAt = sp ? sp.t0 + sp.stops[c] : 0;
    x.save();
    x.beginPath();
    x.rect(X + 2, SLY, SCW - 4, 3 * SCH);
    x.clip();
    if (sp && now < stopAt) {
      const st = SL_STRIPS[c],
        off = ((now - sp.t0) / 22) % st.length;
      const base = Math.floor(off),
        fr = off - base;
      for (let r = -1; r < 4; r++) {
        const k = st[(base + r + st.length * 10) % st.length];
        x.globalAlpha = 0.75;
        slSym(x, k, X, SLY + (r - fr) * SCH * -1 + SCH * 0, 0.95);
      }
      x.globalAlpha = 1;
      x.fillStyle = 'rgba(251,246,234,.35)';
      x.fillRect(X, SLY, SCW, 3 * SCH);
    } else {
      const g = sp ? sp.g : SL.grid;
      const bounce = sp ? Math.max(0, 1 - (now - stopAt) / 180) * 10 : 0;
      for (let r = 0; r < 3; r++) slSym(x, g[c][r], X, SLY + r * SCH + bounce);
    }
    x.restore();
    if (c) tpx(x, X - 1, SLY, 2, 3 * SCH, '#c9a54a');
  }
  // win lines
  if (!SL.spin && SL.winsShow.length) {
    const lw = SL.winsShow.filter((w) => w.li != null);
    if (lw.length) {
      const w = lw[Math.floor(now / 900) % lw.length];
      const L = SL_LINES[w.li];
      x.strokeStyle = ['#ffd24a', '#5ff2ff', '#ff6fd8', '#7ae86a'][w.li % 4];
      x.lineWidth = 5;
      x.beginPath();
      L.forEach((r, c) => {
        const X = SLX + c * SCW + SCW / 2,
          Y = SLY + r * SCH + SCH / 2;
        c ? x.lineTo(X, Y) : x.moveTo(X, Y);
      });
      x.stroke();
      for (let c = 0; c < w.n; c++) {
        const r = L[c];
        x.strokeStyle = '#ffd24a';
        x.lineWidth = 3;
        x.strokeRect(SLX + c * SCW + 6, SLY + r * SCH + 4, SCW - 12, SCH - 8);
      }
      if (!(SL.fs > 0))
        tText(
          x,
          `Line ${w.li + 1}: ${fmt(w.amt)}`,
          TW / 2,
          SLY + 3 * SCH + 14,
          15,
          '#ffd77a',
          'center',
          'Nunito',
          900,
          ['#140c14', 4],
        );
    }
  }
  // free spins banner
  if (SL.fs > 0 || (SL.spin && SL.spin.free)) {
    tpx(x, 182, SLY + 3 * SCH + 2, 596, 28, '#5a1a40');
    tText(
      x,
      `FREE SPINS ${SL.fsTot - SL.fs}/${SL.fsTot} · 3X · WON ${fmt(SL.fsWin)}`,
      TW / 2,
      SLY + 3 * SCH + 16,
      17,
      '#ffd77a',
      'center',
      'Nunito',
      900,
    );
  }
  // paytable strip
  const pt = [
    ['dia', '3000'],
    ['seven', '1000'],
    ['bar', '200'],
    ['bell', '100'],
    ['cherry', '50'],
  ];
  tText(x, '5 of a kind × line bet', TW / 2, TH - 68, 13, '#f0d0e8', 'center', 'Nunito', 800);
  pt.forEach(([k, v], i) => {
    const X = 230 + i * 104,
      Y = TH - 46;
    x.save();
    x.translate(X, Y);
    x.scale(0.4, 0.4);
    slSym(x, k, -SCW / 2, -SCH / 2);
    x.restore();
    tText(x, v, X + 40, Y, 17, '#ffd77a', 'center', 'Nunito', 900);
  });
  // the rules line, sized to fit inside the cabinet (12px unless the font runs wide)
  const rules =
    '3+ ★ = 10 free spins at 3x · 3/4/5 crowns pay 10/100/2000x · 5 crowns at max bet = progressive · WILD on reels 2–4';
  x.font = '800 12px Nunito';
  const rsz = Math.min(12, (12 * 560) / x.measureText(rules).width);
  tText(x, rules, TW / 2, TH - 24, rsz, '#f0d0e8', 'center', 'Nunito', 800);
  // celebration
  const C = SL.celebrate;
  if (C) {
    const t = (now - C.t0) / 1000;
    if (t < 3.2) {
      const a = Math.min(1, t * 3) * (t > 2.6 ? 1 - (t - 2.6) / 0.6 : 1);
      x.globalAlpha = a;
      x.fillStyle = 'rgba(10,5,15,.55)';
      x.fillRect(SLX - 8, SLY - 8, 5 * SCW + 16, 3 * SCH + 16);
      for (let i = 0; i < 40; i++) {
        const px2 = (i * 137 + (now / 3) * ((i % 3) + 1)) % TW,
          py2 = (i * 71 + t * 300 * ((i % 4) + 1)) % TH;
        x.fillStyle = '#e8c040';
        x.beginPath();
        x.ellipse(px2, py2, 6, 4, 0, 0, 7);
        x.fill();
      }
      const shown = Math.min(C.amt, Math.floor(C.amt * Math.min(1, t / 1.6)));
      tText(
        x,
        C.kind,
        TW / 2,
        SLY + 90,
        C.kind === 'JACKPOT' ? 60 : 52,
        C.kind === 'JACKPOT' ? '#ffd24a' : '#ff6fd8',
        'center',
        'Pixelify Sans',
        700,
        ['#140c14', 10],
      );
      tText(x, fmt(shown), TW / 2, SLY + 160, 44, '#ffeec0', 'center', 'Nunito', 900, ['#140c14', 8]);
      x.globalAlpha = 1;
    }
  } else if (SL.last && SL.last.win && now - SL.last.t0 < 1500) {
    tText(x, `+${fmt(SL.last.win)}`, TW / 2, SLY - 20, 24, '#7ae86a', 'center', 'Nunito', 900, [
      '#140c14',
      5,
    ]);
  }
}
