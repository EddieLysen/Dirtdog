'use strict';
// ---------- CASINO ----------
const CASINO = 'Tidewater Casino';
// Comps: the share of the day's expected house take (S.today.theo) paid back in clean cash each morning.
const compShare = () => {
  const r = BAL.compRate;
  return (
    ((lvl('player') >= 6 ? r[0] : 0) + (hasT('t_coin') ? r[1] : 0) + (hasT('t_chip') ? r[2] : 0)) *
    (lvl('player') >= 10 ? 2 : 1)
  );
};
// game: the BAL.compEdge key, for comps
function wager(n, game) {
  S.chips -= n;
  S.today.wagered += n;
  S.today.theo += n * (BAL.compEdge[game] || 0);
  S.wash.owe = Math.max(0, S.wash.owe - n);
  gainXP('player', Math.max(1, Math.round(n / 25)));
}
// Casino play takes game time: each round moves the clock BAL.casinoMin[game] minutes (the frame loop, and
// so the clock, is stopped while the floor or a table is open). Call it as a round starts, before any chips
// are taken; false means the round must not start. At 2am the night is over: a round already paid for
// (free spins, a Hold & Spin, a craps bet that has to roll out) still plays, but nothing new starts and the
// player is walked off the floor, so update() ends the day (no bed here, so they pass out).
function casinoClock(game, paid) {
  if (pastLastCall()) {
    if (paid) return true;
    casinoLastCall();
    return false;
  }
  if (spendMinutes(BAL.casinoMin[game])) toast('2am. You lost track of time on the floor.', 'bad');
  tblClock();
  return true;
}
function casinoLastCall() {
  if (SL) SL.auto = 0;
  if (DL) DL.auto = false;
  if (TB) {
    if (TB.kind === 'cr') crPullAll();
    tblClose(false);
  }
  closeModal();
  toast('Last call. Security walks you out at 2am.', 'bad');
}
// The casino menu is the floor seen from above: a gold-trimmed carpet with one card per table (picture,
// short line, stakes), the cashier cage across the top with today's washing progress. Number keys 1-7
// pick the cards in order (pressFoot counts .ct cards before the footer buttons), 8 leaves.
function casTile(o, acts, n) {
  acts.push(o.f || (() => {}));
  const num = n < 9 && !TOUCH ? `<kbd class="ct-k">${n + 1}</kbd>` : '';
  return `<button class="ct ct-${o.id}${o.wide ? ' wide' : ''}" data-a="${acts.length - 1}" ${o.dis ? 'disabled' : ''}><span class="ct-pic"><img class="ic" src="${casinoIcon(o.id)}" alt=""></span><span class="ct-t"><b>${o.name}</b><small>${o.desc}</small>${o.extra || ''}<span class="ct-f"><i class="ct-stake">${o.stake}</i>${num}</span></span></button>`;
}
// A thin progress bar for the cage card: what you've done today against the line you shouldn't cross
const casMeter = (label, have, of, warn) =>
  `<span class="ct-m${warn ? ' warn' : ''}"><span>${label}</span><span class="ct-bar"><i style="width:${of ? Math.min(100, (have / of) * 100) : 100}%"></i></span><b>${fmt(have)} / ${fmt(of)}</b></span>`;
function casinoMenu() {
  const play = (k) => () => {
    closeModal();
    tblOpen(k);
  };
  const need = S.wash.need;
  const games = [
    {
      id: 'cage',
      wide: true,
      name: 'Cashier cage',
      desc: 'Buy chips with dirty cash, actually play, then cash out clean.',
      stake: S.chips > 0 ? `${fmt(S.chips)} in chips` : 'Chips & cash out',
      extra: `<span class="ct-ms">${casMeter('Bought in today', S.today.cageDirty, cageLimit(), S.today.cageDirty > cageLimit())}${need ? casMeter('Wagered to cash out clean', need - S.wash.owe, need, false) : ''}</span>`,
      f: cageMenu,
    },
    {
      id: 'bj',
      name: 'Blackjack',
      desc: 'Two decks, up to three spots.',
      stake: `${fmt(BJ2.min)}–${fmt(BJ2.max)}`,
      f: play('bj'),
    },
    {
      id: 'rl',
      name: 'Roulette',
      desc: 'American wheel in the high-limit room.',
      stake: `Up to ${fmt(RL_MAX)}`,
      f: play('rl'),
    },
    {
      id: 'cr',
      name: 'Crapless craps',
      desc: 'Every number is a point. Back it with odds.',
      stake: 'Up to $10,000',
      f: play('cr'),
    },
    {
      id: 'sl',
      name: 'Tidewater Riches',
      desc: '5 reels, 20 lines, free spins.',
      stake: `Jackpot ${fmt(Math.floor(S.jp))}`,
      f: play('sl'),
    },
    {
      id: 'dl',
      name: 'Dirt Dog Link',
      desc: 'Six paw coins start Hold & Spin. Four jackpots.',
      stake: `Grand ${fmt(Math.floor((S.ddl && S.ddl.grand) || 250000))}`,
      f: play('dl'),
    },
    { id: 'pg', name: 'Pai Gow', desc: "The table's still under a cover.", stake: 'Opening soon', dis: true },
  ];
  const acts = [];
  const tiles = games.map((o, i) => casTile(o, acts, i)).join('');
  openModal(
    CASINO,
    `<p class="cas-say">Gold carpet, no clocks, no windows. Machines chime somewhere in the dark. Nobody looks at anybody.</p>
  <div class="cas-wallet"><span class="chips">Chips <b>${fmt(S.chips)}</b></span><span>Dirty <b class="d">${fmt(S.dirty)}</b></span><span>Clean <b class="c">${fmt(S.clean)}</b></span></div>
  <div class="cas-floor">${tiles}</div>`,
    [closeBtn],
    acts,
  );
}
const cageLimit = () =>
  1000 +
  500 * lvl('player') +
  (hasT('t_fakeid') ? 1500 : 0) +
  (hasT('t_chip') ? 1000 : 0) +
  (lvl('player') >= 8 ? 2000 : 0);
const washReq = () => (lvl('player') >= 2 ? 0.2 : 0.3);
// The cage: chips you can buy laid out as real casino chips, the same meters as the floor card, and cash out.
function cageMenu() {
  const need = S.wash.need;
  const acts = [];
  let n = 0;
  const chip = (amt, money, col, dis, f) => {
    acts.push(f);
    const num = n < 9 && !TOUCH ? `<kbd class="ct-k">${n + 1}</kbd>` : '';
    n++;
    return `<button class="ct chipb" data-a="${acts.length - 1}" ${dis ? 'disabled' : ''} style="--chip:${col}"><span class="chip"><b>${amt >= 1000 ? amt / 1000 + 'K' : amt}</b></span><span class="ct-t"><b>Buy ${fmt(amt)}</b><small>${money}</small></span>${num}</button>`;
  };
  const chips =
    chip(50, `Dirty cash · ${Math.round(BAL.casinoFee * 100)}% fee`, '#d8303a', S.dirty < 50, () =>
      buyChips(50),
    ) +
    chip(200, `Dirty cash · ${Math.round(BAL.casinoFee * 100)}% fee`, '#2a7ae0', S.dirty < 200, () =>
      buyChips(200),
    ) +
    chip(1000, `Dirty cash · ${Math.round(BAL.casinoFee * 100)}% fee`, '#1a1626', S.dirty < 1000, () =>
      buyChips(1000),
    ) +
    chip(100, 'Clean cash · no fee', '#2a8a4a', S.clean < 100, () => {
      // dirty chips already lost at the tables owe no fee: only the ones still held do
      S.dirtyChipsOut = Math.min(S.dirtyChipsOut, S.chips);
      S.clean -= 100;
      S.chips += 100;
      cageMenu();
    });
  acts.push(cashOut);
  const out = `<button class="ct cashout" data-a="${acts.length - 1}" ${S.chips <= 0 ? 'disabled' : ''}><span class="ct-pic"><img class="ic" src="${casinoIcon('cage')}" alt=""></span><span class="ct-t"><b>Cash out all chips</b><small>${S.chips > 0 ? `${fmt(S.chips)} comes back clean.` : 'No chips to cash out.'}</small></span>${n < 9 && !TOUCH ? `<kbd class="ct-k">${n + 1}</kbd>` : ''}</button>`;
  openModal(
    'Cashier cage',
    `<div class="cas-wallet"><span class="chips">Chips <b>${fmt(S.chips)}</b></span><span>Dirty <b class="d">${fmt(S.dirty)}</b></span><span>Clean <b class="c">${fmt(S.clean)}</b></span></div>
  <div class="cas-floor cage">
    <p class="k">Chips bought with dirty cash come back clean, less a <b>${Math.round(BAL.casinoFee * 100)}% house fee</b> taken when you cash out${S.dirtyChipsOut > 0 ? ` (right now: about ${fmt(casinoFee(Math.min(S.chips, S.dirtyChipsOut)))})` : ''}. Chips bought with clean cash are never charged.</p>
    <div class="cage-ms">${casMeter('Dirty cash bought in today', S.today.cageDirty, cageLimit(), S.today.cageDirty > cageLimit())}${casMeter('Wagered, to cash out clean', need - S.wash.owe, need, false)}</div>
    <p class="cage-note">Buy in past the limit and the cashier gets curious. Cash out before you've wagered enough and they'll remember you.</p>
    <div class="chips-row">${chips}</div>${out}
  </div>`,
    [{ l: 'Back', f: casinoMenu }],
    acts,
  );
}
// What the cage keeps when dirty-bought chips are cashed out.
const casinoFee = (washed) => Math.round(washed * BAL.casinoFee);
function buyChips(n) {
  S.dirty -= n;
  S.chips += n;
  S.today.cageDirty += n;
  const w = Math.ceil(n * washReq());
  S.wash.need += w;
  S.wash.owe += w;
  S.dirtyChipsOut += n;
  if (S.today.cageDirty > cageLimit()) {
    S.heat = clamp(S.heat + 10, 0, 100);
    toast('The cashier makes a note. Heat up.', 'bad');
  }
  cageMenu();
}
function cashOut() {
  const amt = S.chips;
  spendMinutes(BAL.casinoMin.cage);
  if (S.wash.owe > 0) {
    S.heat = clamp(S.heat + 10, 0, 100);
    toast('"Not much of a gambler, huh?" Heat up.', 'bad');
  }
  S.wash = { need: 0, owe: 0 };
  const washed = Math.min(amt, S.dirtyChipsOut);
  // every chip goes back to the cage, so nothing is left to charge a fee on later
  S.dirtyChipsOut = 0;
  S.stats.laundered += washed;
  if (washed) gainXP('player', Math.ceil(washed / 40));
  // the house keeps its cut of the dirty money only, once, here
  const fee = casinoFee(washed);
  S.chips = 0;
  S.clean += amt - fee;
  if (fee) led('wash', -fee);
  toast(
    `Cashed out ${fmt(amt - fee)} clean` +
      (washed ? ` (${fmt(washed)} laundered, ${fmt(fee)} house fee)` : ''),
    'good',
  );
  cageMenu();
}
