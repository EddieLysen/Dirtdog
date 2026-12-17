'use strict';
// ===== CRAPLESS CRAPS =====
const TRUE_ODDS = { 2: 6, 12: 6, 3: 3, 11: 3, 4: 2, 10: 2, 5: 1.5, 9: 1.5, 6: 1.2, 8: 1.2 };
const PLACE_PAY = { 2: 5.5, 12: 5.5, 3: 2.75, 11: 2.75, 4: 1.8, 10: 1.8, 5: 1.4, 9: 1.4, 6: 7 / 6, 8: 7 / 6 };
const PLACE_NUMS = [2, 3, 4, 5, 6, 8, 9, 10, 11, 12];
let cr = { chip: 5, point: null, pass: 0, odds: 0, place: {}, dice: null, log: [] };
const DIE = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
function crView(msg) {
  const acts = [];
  const act = (f) => {
    acts.push(f);
    return acts.length - 1;
  };
  const placeCells = PLACE_NUMS.map(
    (n) =>
      `<button class="rl" style="background:${cr.point === n ? '#8a6a2a' : '#2a5a3a'};min-width:52px" data-a="${act(
        () => {
          if (cr.chip > S.chips) return toast('Not enough chips.', 'bad');
          wager(cr.chip);
          cr.place[n] = (cr.place[n] || 0) + cr.chip;
          crView();
        },
      )}">${n}${cr.place[n] ? `<i>${cr.place[n]}</i>` : ''}<br><span style="font-size:7px;opacity:.8">${PLACE_PAY[n] === 7 / 6 ? '7:6' : PLACE_PAY[n] + ':1'}</span></button>`,
  ).join('');
  const dice = cr.dice
    ? `<div style="font-size:54px;line-height:1">${DIE[cr.dice[0]]}${DIE[cr.dice[1]]}</div>`
    : '';
  openModal(
    'Crapless craps',
    `<div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">${dice}<div><p style="margin:0">${msg || (cr.point ? `Point is <b style="color:var(--amber)">${cr.point}</b>. Roll it again before a 7.` : 'Coming out. Bet the pass line.')}</p><p class="k" style="margin:0">Last rolls: ${cr.log.slice(0, 10).join(' ') || 'none'}</p></div></div>
  <p>Pass line ${fmt(cr.pass)} · Odds ${fmt(cr.odds)}</p>
  <p class="k">Place bets (click to add a chip, they stay up until a 7 and are off on the come-out):</p><div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:10px">${placeCells}</div>
  <p class="k">Crapless: no craps on the come-out. 7 wins, every other number becomes the point, including 2, 3, 11 and 12. Pass pays 1:1. Odds pay true odds (2/12 6:1, 3/11 3:1, 4/10 2:1, 5/9 3:2, 6/8 6:5), up to 3x your pass bet.<br>Chip ${fmt(cr.chip)} · Chips ${fmt(S.chips)}</p>`,
    [
      ...[5, 25, 100].map((v) => ({
        l: `$${v}`,
        on: cr.chip === v,
        f: () => {
          cr.chip = v;
          crView(msg);
        },
      })),
      {
        l: 'Pass line +',
        dis: !!cr.point || S.chips < cr.chip,
        f: () => {
          wager(cr.chip);
          cr.pass += cr.chip;
          crView();
        },
      },
      {
        l: 'Odds +',
        dis: !cr.point || cr.odds + cr.chip > cr.pass * 3 || S.chips < cr.chip,
        f: () => {
          wager(cr.chip);
          cr.odds += cr.chip;
          crView();
        },
      },
      {
        l: 'Take down places',
        dis: !Object.values(cr.place).some(Boolean),
        f: () => {
          for (const n in cr.place) {
            S.chips += cr.place[n];
            S.today.wagered -= cr.place[n];
          }
          cr.place = {};
          crView();
        },
      },
      { l: 'ROLL', dis: !cr.pass && !Object.values(cr.place).some(Boolean), f: crRoll },
      { l: 'Back', dis: !!cr.point && cr.pass > 0, f: casinoMenu },
    ],
    acts,
  );
}
function crRoll() {
  const a = 1 + Math.floor(rnd() * 6),
    b = 1 + Math.floor(rnd() * 6),
    s = a + b;
  cr.dice = [a, b];
  cr.log.unshift(s);
  let m = `Rolled ${s}. `,
    win = 0;
  const pay = (amt) => {
    S.chips += amt;
    win += amt;
  };
  if (cr.point) {
    if (cr.place[s]) {
      const p = Math.floor(cr.place[s] * PLACE_PAY[s]);
      pay(p);
      m += `Place ${s} pays ${fmt(p)}. `;
    }
    if (s === 7) {
      m += 'Seven out. ';
      const lost = cr.pass + cr.odds + Object.values(cr.place).reduce((x, y) => x + y, 0);
      if (lost) m += `You lose ${fmt(lost)} on the table.`;
      cr.pass = 0;
      cr.odds = 0;
      cr.place = {};
      cr.point = null;
    } else if (s === cr.point) {
      const w = cr.pass * 2 + cr.odds + Math.floor(cr.odds * TRUE_ODDS[s]);
      pay(w);
      m += `Point made! Pass and odds pay ${fmt(w)}.`;
      cr.pass = 0;
      cr.odds = 0;
      cr.point = null;
    }
  } else {
    if (s === 7) {
      if (cr.pass) {
        pay(cr.pass * 2);
        m += `Natural. Pass pays ${fmt(cr.pass * 2)}.`;
      }
      cr.pass = 0;
    } else if (cr.pass) {
      cr.point = s;
      m += `The point is ${s}.`;
    } else m += 'No pass bet, place bets are off on the come-out.';
  }
  if (win > 0) S.stats.chipsWon += win;
  crView(m);
}
