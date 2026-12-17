'use strict';
// ===================== ROULETTE (high-limit room, American wheel) =====================
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
const WHEEL_ORDER = [
  '0',
  '28',
  '9',
  '26',
  '30',
  '11',
  '7',
  '20',
  '32',
  '17',
  '5',
  '22',
  '34',
  '15',
  '3',
  '24',
  '36',
  '13',
  '1',
  '00',
  '27',
  '10',
  '25',
  '29',
  '12',
  '8',
  '19',
  '31',
  '18',
  '6',
  '21',
  '33',
  '16',
  '4',
  '23',
  '35',
  '14',
  '2',
];
let RL = null;
const RLW = { cx: 200, cy: 225, r: 165 };
const LAY = { x: 400, y: 70, cw: 38, ch: 62 };
const RL_MAX = 5000;
function rlInit() {
  if (!RL)
    RL = {
      chip: 25,
      bets: {},
      hist: [],
      last: null,
      lastBets: null,
      streak: 0,
      best: 0,
      sess: 0,
      wheelA: 0,
      ballA: 0,
      ballR: 0.92,
      spin: null,
      msg: 'Click the layout to place chips. Click near a line for splits, corners and streets. Space to spin.',
      freq: {},
    };
  RL.spin = null;
}
const rlNum = (c, r) => c * 3 + (3 - r);
const rlCol = (n) => (n === '0' || n === '00' ? '#1f8a3a' : REDS.has(+n) ? '#c8302a' : '#1a1418');
function rlBetAt(X, Y) {
  const { x: lx, y: ly, cw, ch } = LAY;
  const gx = (X - lx - cw) / cw,
    gy = (Y - ly) / ch;
  if (X >= lx && X < lx + cw && Y >= ly && Y < ly + ch * 3) {
    const fy = (Y - ly) / (ch * 1.5);
    if (Math.abs(fy - 1) < 0.12)
      return { k: 's0-00', nums: ['0', '00'], pay: 17, px: lx + cw / 2, py: ly + ch * 1.5, l: '0/00 split' };
    return fy < 1
      ? { k: 'n0', nums: ['0'], pay: 35, px: lx + cw / 2, py: ly + ch * 0.75, l: '0' }
      : { k: 'n00', nums: ['00'], pay: 35, px: lx + cw / 2, py: ly + ch * 2.25, l: '00' };
  }
  if (gx >= 0 && gx < 12 && gy >= 0 && gy < 3.18) {
    const c = Math.floor(gx),
      fx = gx - c;
    let r = Math.min(2, Math.floor(gy)),
      fy = gy - r;
    const nearR = fx > 0.78 && c < 11,
      nearL = fx < 0.22 && c > 0;
    const bottom = gy > 2.82;
    if (bottom) {
      const cc = nearR ? c : nearL ? c - 1 : c;
      if (nearR || nearL) {
        const ns = [];
        for (const k of [cc, cc + 1]) for (let q = 1; q <= 3; q++) ns.push(String(k * 3 + q));
        return {
          k: 'l' + cc,
          nums: ns,
          pay: 5,
          px: lx + cw + (cc + 1) * cw,
          py: ly + ch * 3,
          l: `Six line ${cc * 3 + 1}–${cc * 3 + 6}`,
        };
      }
      return {
        k: 't' + c,
        nums: [1, 2, 3].map((q) => String(c * 3 + q)),
        pay: 11,
        px: lx + cw + c * cw + cw / 2,
        py: ly + ch * 3,
        l: `Street ${c * 3 + 1}–${c * 3 + 3}`,
      };
    }
    const nearB = fy > 0.78 && r < 2,
      nearT = fy < 0.22 && r > 0;
    if ((nearR || nearL) && (nearB || nearT)) {
      const c0 = nearR ? c : c - 1,
        r0 = nearB ? r : r - 1;
      const ns = [rlNum(c0, r0), rlNum(c0 + 1, r0), rlNum(c0, r0 + 1), rlNum(c0 + 1, r0 + 1)].map(String);
      return {
        k: 'c' + ns.sort().join('-'),
        nums: ns,
        pay: 8,
        px: lx + cw + (c0 + 1) * cw,
        py: ly + (r0 + 1) * ch,
        l: `Corner ${ns
          .map(Number)
          .sort((a, b) => a - b)
          .join('/')}`,
      };
    }
    if (nearR || nearL) {
      const c0 = nearR ? c : c - 1;
      const a = rlNum(c0, r),
        b = rlNum(c0 + 1, r);
      return {
        k: 's' + a + '-' + b,
        nums: [String(a), String(b)],
        pay: 17,
        px: lx + cw + (c0 + 1) * cw,
        py: ly + r * ch + ch / 2,
        l: `Split ${a}/${b}`,
      };
    }
    if (nearB || nearT) {
      const r0 = nearB ? r : r - 1;
      const a = rlNum(c, r0),
        b = rlNum(c, r0 + 1);
      return {
        k: 's' + Math.min(a, b) + '-' + Math.max(a, b),
        nums: [String(a), String(b)],
        pay: 17,
        px: lx + cw + c * cw + cw / 2,
        py: ly + (r0 + 1) * ch,
        l: `Split ${Math.min(a, b)}/${Math.max(a, b)}`,
      };
    }
    const n = rlNum(c, r);
    return {
      k: 'n' + n,
      nums: [String(n)],
      pay: 35,
      px: lx + cw + c * cw + cw / 2,
      py: ly + r * ch + ch / 2,
      l: String(n),
    };
  }
  // 2:1 columns
  if (gx >= 12 && gx < 13 && gy >= 0 && gy < 3) {
    const r = Math.floor(gy);
    const q = [3, 2, 1][r];
    const ns = [];
    for (let c = 0; c < 12; c++) ns.push(String(c * 3 + q));
    return {
      k: 'col' + q,
      nums: ns,
      pay: 2,
      px: lx + cw * 13 + cw / 2,
      py: ly + r * ch + ch / 2,
      l: 'Column',
    };
  }
  if (gx >= 0 && gx < 12 && gy >= 3.18 && gy < 4) {
    const d = Math.floor(gx / 4);
    const ns = [];
    for (let i = d * 12 + 1; i <= d * 12 + 12; i++) ns.push(String(i));
    return {
      k: 'd' + d,
      nums: ns,
      pay: 2,
      px: lx + cw + d * 4 * cw + 2 * cw,
      py: ly + ch * 3.5,
      l: ['1st 12', '2nd 12', '3rd 12'][d],
    };
  }
  if (gx >= 0 && gx < 12 && gy >= 4 && gy < 5) {
    const o = Math.floor(gx / 2);
    const all = Array.from({ length: 36 }, (_, i) => i + 1);
    const def = [
      ['1–18', (n) => n <= 18],
      ['EVEN', (n) => n % 2 === 0],
      ['RED', (n) => REDS.has(n)],
      ['BLACK', (n) => !REDS.has(n)],
      ['ODD', (n) => n % 2 === 1],
      ['19–36', (n) => n >= 19],
    ][o];
    return {
      k: 'o' + o,
      nums: all.filter(def[1]).map(String),
      pay: 1,
      px: lx + cw + o * 2 * cw + cw,
      py: ly + ch * 4.5,
      l: def[0],
    };
  }
  return null;
}
const rlTot = () => Object.values(RL.bets).reduce((a, b) => a + b.amt, 0);
function rlPlace(X, Y, remove) {
  if (RL.spin) return;
  const b = rlBetAt(X, Y);
  if (!b) return;
  if (remove) {
    const cur = RL.bets[b.k];
    if (cur) {
      cur.amt -= RL.chip;
      if (cur.amt <= 0) delete RL.bets[b.k];
      tblBar();
    }
    return;
  }
  if (rlTot() + RL.chip > S.chips) return toast('Not enough chips. Buy more at the cage.', 'bad');
  if (rlTot() + RL.chip > RL_MAX) return toast(`Table max is ${fmt(RL_MAX)} per spin.`, 'bad');
  RL.bets[b.k] = RL.bets[b.k] ? { ...RL.bets[b.k], amt: RL.bets[b.k].amt + RL.chip } : { ...b, amt: RL.chip };
  RL.msg = `${b.l} · pays ${b.pay}:1 · ${fmt(RL.bets[b.k].amt)} on it`;
  tblBar();
}
function rlStartSpin() {
  if (RL.spin) return;
  const tot = rlTot();
  if (!tot) return toast('Place a bet first.', 'bad');
  if (tot > S.chips) return toast('Not enough chips.', 'bad');
  wager(tot);
  const res = WHEEL_ORDER[crand(38)];
  const dur = 6500 + crand(1500);
  const idx = WHEEL_ORDER.indexOf(res),
    seg = (2 * Math.PI) / 38;
  const w0 = RL.wheelA,
    wTurn = 2 * Math.PI * (1.6 + crand(100) / 100);
  const wEnd = w0 + wTurn;
  const pocketA = wEnd + (idx + 0.5) * seg;
  const b0 = RL.ballA;
  let bEnd = pocketA;
  while (bEnd > b0 - 2 * Math.PI * 6) bEnd -= 2 * Math.PI;
  RL.spin = { t0: performance.now(), dur, res, w0, wEnd, b0, bEnd, tot };
  RL.lastBets = JSON.parse(JSON.stringify(RL.bets));
  RL.msg = 'No more bets.';
  tblBar();
  setTimeout(rlResolve, dur + 80);
}
function rlResolve() {
  if (!RL || !RL.spin) return;
  const { res, tot } = RL.spin;
  let ret = 0;
  for (const b of Object.values(RL.bets)) if (b.nums.includes(res)) ret += b.amt * (b.pay + 1);
  S.chips += ret;
  if (ret > tot) S.stats.chipsWon += ret - tot;
  if (ret >= tot * 20) S.stats.jackpots++;
  const net = ret - tot;
  RL.sess += net;
  if (net > 0) {
    RL.streak = RL.streak > 0 ? RL.streak + 1 : 1;
  } else {
    RL.streak = RL.streak < 0 ? RL.streak - 1 : -1;
  }
  RL.best = Math.max(RL.best, RL.streak);
  if (RL.streak === 3 || RL.streak === 5) toast(`${RL.streak} winning spins in a row!`, 'lvl');
  RL.freq[res] = (RL.freq[res] || 0) + 1;
  RL.hist.unshift(res);
  RL.hist = RL.hist.slice(0, 18);
  RL.last = res;
  RL.wheelA = RL.spin.wEnd;
  RL.ballA = RL.spin.bEnd;
  RL.spin = null;
  RL.result = { res, net, t0: performance.now() };
  RL.winKeys = Object.values(RL.bets)
    .filter((b) => b.nums.includes(res))
    .map((b) => b.k);
  const col = res === '0' || res === '00' ? 'green' : REDS.has(+res) ? 'red' : 'black';
  RL.msg = `${res} ${col}. ${ret ? `You collect ${fmt(ret)} (${net >= 0 ? '+' : '−'}${fmt(Math.abs(net))}).` : `You lose ${fmt(tot)}.`} Space to spin again with the same bets.`;
  RL.bets = {};
  tblBar();
}
function rlRebet() {
  if (RL.spin || !RL.lastBets) return;
  const t = Object.values(RL.lastBets).reduce((a, b) => a + b.amt, 0);
  if (t > S.chips) return toast('Not enough chips for the same bets.', 'bad');
  RL.bets = JSON.parse(JSON.stringify(RL.lastBets));
  RL.result = null;
  tblBar();
}
function rlKey(k) {
  if (k === 'escape') {
    if (!RL.spin) tblClose();
    return;
  }
  if (RL.spin) return;
  if (k === ' ' || k === 'enter') {
    if (!rlTot() && RL.lastBets) rlRebet();
    if (rlTot()) rlStartSpin();
  }
  if (k === 'c') {
    RL.bets = {};
    tblBar();
  }
  const m = { 1: 5, 2: 25, 3: 100, 4: 500 };
  if (m[k]) {
    RL.chip = m[k];
    tblBar();
  }
}
function rlBarHTML() {
  const acts = [];
  const btn = (l, f, dis, main, kb) => {
    acts.push(f);
    return `<button data-t="${acts.length - 1}" class="tb${main ? ' main' : ''}" ${dis ? 'disabled' : ''}>${l}${kb ? `<kbd>${kb}</kbd>` : ''}</button>`;
  };
  const sp = !!RL.spin;
  let mid = [5, 25, 100, 500]
    .map((v, i) =>
      btn(
        `$${v}`,
        () => {
          RL.chip = v;
          tblBar();
        },
        sp,
        RL.chip === v,
        String(i + 1),
      ),
    )
    .join('');
  mid +=
    btn(
      'Clear',
      () => {
        RL.bets = {};
        tblBar();
      },
      sp || !rlTot(),
      false,
      'C',
    ) +
    btn('Same bets', rlRebet, sp || !RL.lastBets || rlTot() > 0, false) +
    btn(`Spin ${fmt(rlTot())}`, rlStartSpin, sp || !rlTot(), true, 'Space');
  const st =
    RL.streak > 0
      ? `<b style="color:#ffd77a">${RL.streak} win streak</b>`
      : RL.streak < 0
        ? `${-RL.streak} cold spins`
        : 'No streak';
  const html = `<div class="tl"><div class="tt">Roulette · High limit</div><div class="ts">${RL.msg}</div></div><div class="tm">${mid}</div>
   <div class="tr"><div class="tt">Chips ${fmt(S.chips)} · On table ${fmt(rlTot())}</div><div class="ts">${st} · best ${RL.best} · session ${RL.sess >= 0 ? '+' : ''}${fmt(RL.sess)}</div></div>
   ${sp ? '' : `<button data-t="${acts.push(tblClose) - 1}" class="tx" title="Leave table">✕</button>`}`;
  return { html, acts };
}
function rlDrawScene(x, now) {
  tpx(x, 0, 0, TW, TH, '#0b060e');
  tpx(x, 12, 12, TW - 24, TH - 24, '#0b060e');
  x.strokeStyle = '#5ff2ff';
  x.lineWidth = 3;
  x.strokeRect(16, 16, TW - 32, TH - 32);
  tpx(x, 22, 22, TW - 44, TH - 44, '#123a44');
  x.fillStyle = '#18464f';
  for (let j = 28; j < TH - 26; j += 15)
    for (let i = 28 + (j % 30 ? 0 : 7); i < TW - 26; i += 15) x.fillRect(i, j, 3, 3);
  const g = x.createRadialGradient(220, 230, 40, 220, 230, 420);
  g.addColorStop(0, 'rgba(255,233,176,.22)');
  g.addColorStop(1, 'rgba(255,233,176,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, TW, TH);
  // wheel state
  let wA = RL.wheelA,
    bA = RL.ballA,
    bR = 0.92;
  if (RL.spin) {
    const s = RL.spin,
      t = Math.min(1, (now - s.t0) / s.dur);
    const ew = 1 - Math.pow(1 - t, 2.2),
      eb = 1 - Math.pow(1 - t, 3);
    wA = s.w0 + (s.wEnd - s.w0) * ew;
    bA = s.b0 + (s.bEnd - s.b0) * eb;
    bR =
      t < 0.72
        ? 0.92
        : t < 0.9
          ? 0.92 - ((t - 0.72) / 0.18) * 0.2 + Math.abs(Math.sin(t * 60)) * 0.03 * (0.9 - t) * 10
          : 0.72;
  } else bR = RL.last ? 0.72 : 0.92;
  const { cx, cy, r } = RLW;
  const seg = (2 * Math.PI) / 38;
  x.fillStyle = '#140c14';
  x.beginPath();
  x.arc(cx, cy + 6, r + 18, 0, 7);
  x.fill();
  x.fillStyle = '#2a0a20';
  x.beginPath();
  x.arc(cx, cy, r + 14, 0, 7);
  x.fill();
  x.strokeStyle = '#ff4fd8';
  x.lineWidth = 3;
  x.beginPath();
  x.arc(cx, cy, r + 14, 0, 7);
  x.stroke();
  for (let i = 0; i < 38; i++) {
    const a0 = wA + i * seg - Math.PI / 2,
      a1 = a0 + seg;
    x.fillStyle = rlCol(WHEEL_ORDER[i]);
    x.beginPath();
    x.arc(cx, cy, r, a0, a1);
    x.arc(cx, cy, r * 0.68, a1, a0, true);
    x.closePath();
    x.fill();
    x.strokeStyle = '#c9a54a';
    x.lineWidth = 1.5;
    x.stroke();
    const am = a0 + seg / 2;
    x.save();
    x.translate(cx + Math.cos(am) * r * 0.85, cy + Math.sin(am) * r * 0.85);
    x.rotate(am + Math.PI / 2);
    tText(x, WHEEL_ORDER[i], 0, 0, 14, '#f3ead8', 'center', 'Nunito', 900);
    x.restore();
  }
  x.fillStyle = '#3a1030';
  x.beginPath();
  x.arc(cx, cy, r * 0.66, 0, 7);
  x.fill();
  x.fillStyle = '#5a1a40';
  x.beginPath();
  x.arc(cx, cy, r * 0.46, 0, 7);
  x.fill();
  x.strokeStyle = '#e8c040';
  x.lineWidth = 6;
  for (let k = 0; k < 4; k++) {
    const a = wA + (k * Math.PI) / 2;
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(cx + Math.cos(a) * r * 0.44, cy + Math.sin(a) * r * 0.44);
    x.stroke();
  }
  x.fillStyle = '#e8c040';
  x.beginPath();
  x.arc(cx, cy, 14, 0, 7);
  x.fill();
  const bx = cx + Math.cos(bA - Math.PI / 2) * r * bR,
    by = cy + Math.sin(bA - Math.PI / 2) * r * bR;
  x.fillStyle = '#140c14';
  x.beginPath();
  x.arc(bx + 1, by + 2, 9, 0, 7);
  x.fill();
  x.fillStyle = '#fbf6ea';
  x.beginPath();
  x.arc(bx, by, 8, 0, 7);
  x.fill();
  x.fillStyle = '#fff';
  x.fillRect(bx - 4, by - 4, 3, 3);
  // layout
  const { x: lx, y: ly, cw, ch } = LAY;
  const line = '#9ae8f0';
  const cell = (X, Y, W, H, fill) => {
    tpx(x, X, Y, W, H, fill);
    x.strokeStyle = line;
    x.lineWidth = 2;
    x.strokeRect(X, Y, W, H);
  };
  cell(lx, ly, cw, ch * 1.5, '#1f8a3a');
  tText(x, '0', lx + cw / 2, ly + ch * 0.75, 20, '#f3ead8');
  cell(lx, ly + ch * 1.5, cw, ch * 1.5, '#1f8a3a');
  tText(x, '00', lx + cw / 2, ly + ch * 2.25, 20, '#f3ead8');
  const win = RL.result && now - RL.result.t0 < 4000 ? RL.result.res : null;
  for (let c = 0; c < 12; c++)
    for (let rr = 0; rr < 3; rr++) {
      const n = String(rlNum(c, rr)),
        X = lx + cw + c * cw,
        Y = ly + rr * ch;
      cell(X, Y, cw, ch, '#123a44');
      x.fillStyle = rlCol(n);
      x.beginPath();
      x.ellipse(X + cw / 2, Y + ch / 2, cw * 0.36, ch * 0.3, 0, 0, 7);
      x.fill();
      tText(x, n, X + cw / 2, Y + ch / 2 + 1, 17, '#f3ead8');
      if (win === n) {
        x.strokeStyle = `rgba(255,215,122,${0.6 + 0.4 * Math.sin(now / 120)})`;
        x.lineWidth = 4;
        x.strokeRect(X + 3, Y + 3, cw - 6, ch - 6);
      }
    }
  if (win === '0' || win === '00') {
    x.strokeStyle = '#ffd77a';
    x.lineWidth = 4;
    x.strokeRect(lx + 3, ly + (win === '0' ? 0 : ch * 1.5) + 3, cw - 6, ch * 1.5 - 6);
  }
  for (let rr = 0; rr < 3; rr++) {
    cell(lx + cw * 13, ly + rr * ch, cw, ch, '#123a44');
    tText(x, '2:1', lx + cw * 13.5, ly + rr * ch + ch / 2, 13, line);
  }
  for (let i = 0; i < 3; i++) {
    cell(lx + cw + i * 4 * cw, ly + ch * 3, cw * 4, ch, '#123a44');
    tText(x, ['1st 12', '2nd 12', '3rd 12'][i], lx + cw + i * 4 * cw + cw * 2, ly + ch * 3.5, 15, line);
  }
  ['1–18', 'EVEN', 'RED', 'BLACK', 'ODD', '19–36'].forEach((l, i) => {
    const X = lx + cw + i * 2 * cw,
      Y = ly + ch * 4;
    cell(X, Y, cw * 2, ch, '#123a44');
    if (l === 'RED' || l === 'BLACK') {
      x.fillStyle = l === 'RED' ? '#c8302a' : '#1a1418';
      x.beginPath();
      x.moveTo(X + cw, Y + 8);
      x.lineTo(X + cw * 1.7, Y + ch / 2);
      x.lineTo(X + cw, Y + ch - 8);
      x.lineTo(X + cw * 0.3, Y + ch / 2);
      x.closePath();
      x.fill();
    } else tText(x, l, X + cw, Y + ch / 2, 14, line);
  });
  // hover target
  if (TB.mouse && !RL.spin) {
    const b = rlBetAt(TB.mouse[0], TB.mouse[1]);
    if (b) {
      x.fillStyle = 'rgba(255,215,122,.35)';
      x.beginPath();
      x.arc(b.px, b.py, 13, 0, 7);
      x.fill();
      tText(
        x,
        `${b.l} · ${b.pay}:1`,
        TB.mouse[0] + 14,
        TB.mouse[1] - 14,
        13,
        '#ffd77a',
        'left',
        'Nunito',
        900,
        ['#0b060e', 4],
      );
    }
  }
  // chips
  const show = RL.spin || !RL.result ? RL.bets : Object.keys(RL.bets).length ? RL.bets : {};
  for (const b of Object.values(show)) drawChipStack(x, b.px, b.py + 4, b.amt, 0.8);
  if (RL.result && !Object.keys(RL.bets).length && RL.lastBets && now - RL.result.t0 < 2500) {
    for (const b of Object.values(RL.lastBets)) {
      if (b.nums.includes(RL.result.res)) {
        x.globalAlpha = 1;
        drawChipStack(x, b.px, b.py + 4, b.amt * (b.pay + 1), 0.8);
      }
    }
  }
  // history + streak
  tpx(x, lx, ly + ch * 5 + 16, cw * 14, 34, '#0b060e');
  x.strokeStyle = '#ff4fd8';
  x.lineWidth = 2;
  x.strokeRect(lx, ly + ch * 5 + 16, cw * 14, 34);
  tText(x, 'LAST', lx + 26, ly + ch * 5 + 33, 12, '#ffd27a', 'center', 'Pixelify Sans', 700);
  RL.hist
    .slice(0, 16)
    .forEach((n, i) =>
      tText(
        x,
        n,
        lx + 62 + i * 30,
        ly + ch * 5 + 33,
        16,
        n === '0' || n === '00' ? '#5fd05f' : REDS.has(+n) ? '#ff6a5a' : '#e8e0d0',
      ),
    );
  if (RL.streak >= 2) {
    tpx(x, 40, 440, 180, 44, '#0b060e');
    x.strokeStyle = '#ff4fd8';
    x.lineWidth = 2;
    x.strokeRect(40, 440, 180, 44);
    tText(x, 'HOT STREAK', 130, 452, 12, '#ffd6f0', 'center', 'Pixelify Sans', 700);
    tText(x, `${RL.streak} WINS IN A ROW`, 130, 471, 16, '#ffd77a', 'center', 'Pixelify Sans', 700);
  }
  if (RL.result && now - RL.result.t0 < 3000) {
    const t = Math.min(1, (now - RL.result.t0) / 250);
    x.globalAlpha = t;
    const n = RL.result.res;
    tpx(x, cx - 48, cy - 34, 96, 68, '#0b060e');
    x.strokeStyle = rlCol(n) === '#1a1418' ? '#e8e0d0' : rlCol(n);
    x.lineWidth = 4;
    x.strokeRect(cx - 48, cy - 34, 96, 68);
    tText(
      x,
      n,
      cx,
      cy - 4,
      38,
      rlCol(n) === '#1a1418' ? '#f3ead8' : rlCol(n),
      'center',
      'Pixelify Sans',
      700,
    );
    tText(
      x,
      RL.result.net > 0 ? `+${fmt(RL.result.net)}` : RL.result.net < 0 ? `−${fmt(-RL.result.net)}` : 'even',
      cx,
      cy + 22,
      14,
      RL.result.net > 0 ? '#7ae86a' : '#ff9a8a',
    );
    x.globalAlpha = 1;
  }
  tText(
    x,
    'Straight 35:1 · Split 17:1 · Street 11:1 · Corner 8:1 · Six line 5:1 · Dozens/columns 2:1 · Even money 1:1 · House edge 5.26% · Right-click removes a chip',
    TW / 2,
    TH - 10,
    10,
    '#9ae8f0',
    'center',
    'Nunito',
    700,
  );
}
