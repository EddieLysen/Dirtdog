'use strict';
// ---------- CASINO ----------
const CASINO = 'Tidewater Casino';
function wager(n) {
  S.chips -= n;
  S.today.wagered += n;
  gainXP('player', Math.max(1, Math.round(n / 25)));
}
function chipRow(cur, set) {
  return [1, 5, 25, 100, 500].map((v) => ({ l: `$${v} chip`, on: cur === v, f: () => set(v) }));
}
function casinoMenu() {
  openModal(
    'Tidewater Casino',
    `<p>Gold carpet, no clocks, no windows. Machines chime somewhere in the dark. Nobody looks at anybody.</p>
  <p class="k">Chips ${fmt(S.chips)} · Dirty ${fmt(S.dirty)} · Clean ${fmt(S.clean)}<br>Washing money: buy chips with dirty cash at the cage, actually play, then cash out clean.</p>`,
    [
      { l: 'Cashier cage', f: cageMenu },
      {
        l: 'Blackjack (2 decks)',
        f: () => {
          closeModal();
          tblOpen('bj');
        },
      },
      {
        l: 'Roulette (high limit)',
        f: () => {
          closeModal();
          tblOpen('rl');
        },
      },
      {
        l: 'Crapless craps',
        f: () => {
          closeModal();
          tblOpen('cr');
        },
      },
      {
        l: 'Tidewater Riches slots',
        f: () => {
          closeModal();
          tblOpen('sl');
        },
      },
      { l: 'Classic slots', f: slView },
      { l: 'Pai Gow (soon)', dis: true, f: () => {} },
      closeBtn,
    ],
  );
}
const cageLimit = () =>
  1000 +
  500 * lvl('player') +
  (hasT('t_fakeid') ? 1500 : 0) +
  (hasT('t_chip') ? 1000 : 0) +
  (lvl('player') >= 8 ? 2000 : 0);
const washReq = () => (lvl('player') >= 4 ? 0.2 : 0.3);
function cageMenu() {
  const need = Math.ceil(S.today.dirtyChips * washReq());
  openModal(
    'Cashier cage',
    `<p>Chips <b style="color:var(--amber)">${fmt(S.chips)}</b> · Dirty ${fmt(S.dirty)} · Clean ${fmt(S.clean)}</p>
  <p class="k">Dirty cash bought in today: ${fmt(S.today.cageDirty)} of ${fmt(cageLimit())} before the cashier gets curious.<br>Wagered today: ${fmt(S.today.wagered)}. Cash out without suspicion after wagering ${fmt(need)}.</p>`,
    [
      { l: 'Buy $50 (dirty)', dis: S.dirty < 50, f: () => buyChips(50) },
      { l: 'Buy $200 (dirty)', dis: S.dirty < 200, f: () => buyChips(200) },
      { l: 'Buy $1000 (dirty)', dis: S.dirty < 1000, f: () => buyChips(1000) },
      {
        l: 'Buy $100 (clean)',
        dis: S.clean < 100,
        f: () => {
          S.clean -= 100;
          S.chips += 100;
          cageMenu();
        },
      },
      { l: 'Cash out all chips', dis: S.chips <= 0, f: cashOut },
      { l: 'Back', f: casinoMenu },
    ],
  );
}
function buyChips(n) {
  S.dirty -= n;
  S.chips += n;
  S.today.cageDirty += n;
  S.today.dirtyChips += n;
  S.dirtyChipsOut += n;
  if (S.today.cageDirty > cageLimit()) {
    S.heat = clamp(S.heat + 10, 0, 100);
    toast('The cashier makes a note. Heat up.', 'bad');
  }
  cageMenu();
}
function cashOut() {
  const amt = S.chips;
  const need = Math.ceil(S.today.dirtyChips * washReq());
  if (S.today.wagered < need) {
    S.heat = clamp(S.heat + 10, 0, 100);
    toast('"Not much of a gambler, huh?" Heat up.', 'bad');
  }
  const washed = Math.min(amt, S.dirtyChipsOut);
  S.dirtyChipsOut -= washed;
  S.stats.laundered += washed;
  if (washed) gainXP('player', Math.ceil(washed / 40));
  S.chips = 0;
  S.clean += amt;
  toast(`Cashed out ${fmt(amt)} clean` + (washed ? ` (${fmt(washed)} laundered)` : ''), 'good');
  cageMenu();
}
const SUIT_RED = (c) => /[♥♦]/.test(c);
const cardHTML = (c, hide) =>
  hide
    ? '<div class="card back"></div>'
    : `<div class="card ${SUIT_RED(c) ? 'r' : ''}"><span class="cr">${c.slice(0, -1)}</span><span class="cs">${c.slice(-1)}</span></div>`;
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function newDeck(n = 1) {
  const d = [];
  for (let k = 0; k < n; k++)
    for (const s of '♠♥♦♣')
      for (const r of ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']) d.push(r + s);
  return shuffle(d);
}
