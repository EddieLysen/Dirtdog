'use strict';
// ===== ROULETTE: American double-zero =====
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
let rl = { chip: 5, bets: {}, hist: [], last: null, lastBets: null };
const rlColor = (n) => (n === '0' || n === '00' ? '#1a7a3a' : REDS.has(+n) ? '#b8282a' : '#1a1418');
const RL_OUT = {
  red: ['Red', 1],
  black: ['Black', 1],
  odd: ['Odd', 1],
  even: ['Even', 1],
  low: ['1-18', 1],
  high: ['19-36', 1],
  d1: ['1st 12', 2],
  d2: ['2nd 12', 2],
  d3: ['3rd 12', 2],
  c1: ['Col 1', 2],
  c2: ['Col 2', 2],
  c3: ['Col 3', 2],
};
function rlWins(key, res) {
  if (key.startsWith('n')) return key.slice(1) === res;
  if (res === '0' || res === '00') return false;
  const n = +res;
  return {
    red: REDS.has(n),
    black: !REDS.has(n),
    odd: n % 2 === 1,
    even: n % 2 === 0,
    low: n <= 18,
    high: n >= 19,
    d1: n <= 12,
    d2: n > 12 && n <= 24,
    d3: n > 24,
    c1: n % 3 === 1,
    c2: n % 3 === 2,
    c3: n % 3 === 0,
  }[key];
}
const rlTotal = () => Object.values(rl.bets).reduce((a, b) => a + b, 0);
function rlView(msg) {
  const acts = [];
  const add = (k) => {
    acts.push(() => {
      if (rlTotal() + rl.chip > S.chips) return toast('Not enough chips.', 'bad');
      if (rlTotal() + rl.chip > 2000) return toast('Table max is $2,000 per spin.', 'bad');
      rl.bets[k] = (rl.bets[k] || 0) + rl.chip;
      rlView(msg);
    });
    return acts.length - 1;
  };
  const cell = (k, label, bgc, span = '') =>
    `<button class="rl" data-a="${add(k)}" style="background:${bgc};${span}">${label}${rl.bets[k] ? `<i>${rl.bets[k]}</i>` : ''}</button>`;
  let grid = '<div class="rlg">';
  grid +=
    cell('n0', '0', '#1a7a3a', 'grid-row:1/3;grid-column:1') +
    cell('n00', '00', '#1a7a3a', 'grid-row:3/4;grid-column:1');
  for (let col = 0; col < 12; col++)
    for (let row = 0; row < 3; row++) {
      const n = col * 3 + (3 - row);
      grid += cell('n' + n, n, rlColor(String(n)), `grid-row:${row + 1};grid-column:${col + 2}`);
    }
  ['c3', 'c2', 'c1'].forEach(
    (k, i) => (grid += cell(k, '2:1', '#3a2a20', `grid-row:${i + 1};grid-column:14`)),
  );
  grid +=
    cell('d1', '1st 12', '#2a5a3a', 'grid-row:4;grid-column:2/6') +
    cell('d2', '2nd 12', '#2a5a3a', 'grid-row:4;grid-column:6/10') +
    cell('d3', '3rd 12', '#2a5a3a', 'grid-row:4;grid-column:10/14');
  grid +=
    cell('low', '1-18', '#2a5a3a', 'grid-row:5;grid-column:2/4') +
    cell('even', 'EVEN', '#2a5a3a', 'grid-row:5;grid-column:4/6') +
    cell('red', 'RED', '#b8282a', 'grid-row:5;grid-column:6/8') +
    cell('black', 'BLACK', '#1a1418', 'grid-row:5;grid-column:8/10') +
    cell('odd', 'ODD', '#2a5a3a', 'grid-row:5;grid-column:10/12') +
    cell('high', '19-36', '#2a5a3a', 'grid-row:5;grid-column:12/14');
  grid += '</div>';
  const hist = rl.hist
    .slice(0, 12)
    .map((n) => `<span class="rh" style="background:${rlColor(n)}">${n}</span>`)
    .join('');
  const lastBall = rl.last
    ? `<div class="rball" style="background:${rlColor(rl.last)}">${rl.last}</div>`
    : '';
  openModal(
    'Roulette · American double zero',
    `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${lastBall}<div><p style="margin:0">${msg || 'Place your bets. Click a spot to drop a chip.'}</p><p class="k" style="margin:0">Last spins: ${hist || 'none yet'}</p></div></div>${grid}
  <p class="k">Chip ${fmt(rl.chip)} · On the table ${fmt(rlTotal())} · Chips ${fmt(S.chips)}<br>Straight up 35:1 · Dozens and columns 2:1 · Red/black, odd/even, high/low 1:1 (lose on 0 and 00). House edge 5.26%.</p>`,
    [
      ...[1, 5, 25, 100].map((v) => ({
        l: `$${v}`,
        on: rl.chip === v,
        f: () => {
          rl.chip = v;
          rlView(msg);
        },
      })),
      {
        l: 'Clear',
        dis: !rlTotal(),
        f: () => {
          rl.bets = {};
          rlView();
        },
      },
      {
        l: 'Rebet',
        dis: !rl.lastBets || rlTotal() > 0,
        f: () => {
          const t = Object.values(rl.lastBets).reduce((a, b) => a + b, 0);
          if (t > S.chips) return toast('Not enough chips.', 'bad');
          rl.bets = { ...rl.lastBets };
          rlView();
        },
      },
      { l: 'SPIN', dis: !rlTotal() || rlTotal() > S.chips, f: rlSpin },
      {
        l: 'Back',
        f: () => {
          rl.bets = {};
          casinoMenu();
        },
      },
    ],
    acts,
  );
}
function rlSpin() {
  const tot = rlTotal();
  wager(tot);
  const pockets = ['0', '00', ...Array.from({ length: 36 }, (_, i) => String(i + 1))];
  const res = pick(pockets);
  let ret = 0;
  for (const [k, b] of Object.entries(rl.bets)) {
    if (rlWins(k, res)) {
      const m = k.startsWith('n') ? 35 : RL_OUT[k][1];
      ret += b * (m + 1);
    }
  }
  S.chips += ret;
  if (ret > tot) S.stats.chipsWon += ret - tot;
  if (ret >= tot * 20) S.stats.jackpots++;
  rl.lastBets = { ...rl.bets };
  rl.bets = {};
  rl.last = res;
  rl.hist.unshift(res);
  const col = res === '0' || res === '00' ? 'green' : REDS.has(+res) ? 'red' : 'black';
  rlView(
    `The ball drops on <b>${res} ${col}</b>. ${ret ? `You collect ${fmt(ret)} (net ${ret - tot >= 0 ? '+' : '-'}${fmt(Math.abs(ret - tot))}).` : `You lose ${fmt(tot)}.`}`,
  );
}
