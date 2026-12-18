'use strict';
// ===== SLOTS: 3-reel, 64-stop virtual reels =====
const SL_SYM = {
  blank: { w: 28, g: '', c: '#5a5a62' },
  cherry: { w: 4, g: '🍒', c: '#e03a3a', t: 'CH' },
  b1: { w: 11, g: 'BAR', c: '#e8e0d0' },
  b2: { w: 9, g: 'BAR<br>BAR', c: '#f5c66a' },
  b3: { w: 6, g: 'BAR<br>BAR<br>BAR', c: '#ff9a4a' },
  seven: { w: 4, g: '7', c: '#ff3a6a' },
  dia: { w: 2, g: '◆', c: '#5ff2ff' },
};
let sl = {
  coins: 1,
  reels: ['seven', 'seven', 'seven'],
  msg: 'Classic 3-reel. $5 a coin, up to 3 coins. Max bet triples the diamond jackpot bonus.',
  credits: 0,
};
function slSpinSym() {
  let r = rnd() * 64;
  for (const k in SL_SYM) {
    r -= SL_SYM[k].w;
    if (r < 0) return k;
  }
  return 'blank';
}
function slPay(s, coins) {
  if (s.every((x) => x === 'dia')) return coins === 3 ? 4800 : 800 * coins;
  if (s.every((x) => x === 'seven')) return 150 * coins;
  if (s.every((x) => x === 'b3')) return 40 * coins;
  if (s.every((x) => x === 'cherry')) return 30 * coins;
  if (s.every((x) => x === 'b2')) return 25 * coins;
  if (s.every((x) => x === 'b1')) return 10 * coins;
  if (s.every((x) => ['b1', 'b2', 'b3'].includes(x))) return 5 * coins;
  const ch = s.filter((x) => x === 'cherry').length;
  return ch === 2 ? 5 * coins : ch === 1 ? 2 * coins : 0;
}
function slView() {
  const reels = sl.reels
    .map((k) => {
      const s = SL_SYM[k];
      return `<div class="reel" style="color:${s.c};font-size:${k.startsWith('b') ? '10px' : '26px'};line-height:1.3;text-align:center">${s.g === '🍒' ? '<span style="font-size:26px">&#127826;</span>' : s.g}</div>`;
    })
    .join('');
  const pt = [
    ['◆ ◆ ◆', '800 / 1600 / 4800'],
    ['7 7 7', '150'],
    ['3BAR ×3', '40'],
    ['🍒 🍒 🍒', '30'],
    ['2BAR ×3', '25'],
    ['1BAR ×3', '10'],
    ['Any 3 bars', '5'],
    ['Any 2 cherries', '5'],
    ['Any 1 cherry', '2'],
  ];
  openModal(
    'Slots · Diamond Line',
    `<div class="cas-floor cs-floor">
    <div class="cs-cab"><div class="reels">${reels}</div><p class="cs-msg">${sl.msg}</p>
      <div class="cas-wallet"><span class="chips">Chips <b>${fmt(S.chips)}</b></span><span>Bet <b>${sl.coins} coin${sl.coins > 1 ? 's' : ''} · ${fmt(sl.coins * 5)}</b></span></div></div>
    <div class="cs-pay"><b>Pays per coin</b>${pt.map((r) => `<div><span>${r[0]}</span><span>${r[1]}</span></div>`).join('')}<small>Payback about 89-91%</small></div>
  </div>`,
    [
      {
        l: 'Bet 1 coin',
        on: sl.coins === 1,
        f: () => {
          sl.coins = 1;
          slView();
        },
      },
      {
        l: 'Bet 2 coins',
        on: sl.coins === 2,
        f: () => {
          sl.coins = 2;
          slView();
        },
      },
      {
        l: 'Bet max (3)',
        on: sl.coins === 3,
        f: () => {
          sl.coins = 3;
          slView();
        },
      },
      { l: 'SPIN', dis: S.chips < sl.coins * 5, f: slSpin },
      { l: 'Back', f: casinoMenu },
    ],
  );
}
function slSpin() {
  sfx('slots');
  const bet = sl.coins * 5;
  wager(bet);
  sl.reels = [slSpinSym(), slSpinSym(), slSpinSym()];
  const won = slPay(sl.reels, sl.coins) * 5;
  S.chips += won;
  if (won > bet) S.stats.chipsWon += won - bet;
  if (won >= bet * 25) S.stats.jackpots++;
  sl.msg = won ? (won >= bet * 100 ? `JACKPOT! ${fmt(won)}!` : `Pays ${fmt(won)}.`) : 'No win.';
  slView();
}
