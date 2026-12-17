'use strict';
// ---------- HAGGLE ----------
function haggle(n) {
  lockGame(
    {
      title: 'Haggle',
      text: 'Hold their eye and name your price. Time it right and they pay more. Miss and they want a discount.',
      pins: 1,
      speed: 1.15,
      zone: 0.09 + 0.012 * lvl('hustle'),
      misses: 0,
    },
    (ok, ab) => {
      if (ab) {
        buyerMenu(n);
        return;
      }
      if (ok) {
        n.hag = 1.25 + 0.02 * lvl('hustle');
        S.stats.haggles = (S.stats.haggles || 0) + 1;
        gainXP('hustle', 4);
        toast(`They grumble, then agree: +${Math.round((n.hag - 1) * 100)}%.`, 'good');
      } else {
        n.hag = 0.9;
        toast('They laugh at you. Now they want 10% off.', 'bad');
      }
      buyerMenu(n);
    },
  );
}
// ---------- DEMAND ----------
const dmKey = (d, w) => d + ':' + w;
const demand = (d, w) => (S.demand && S.demand[dmKey(d, w)]) || 1;
function demandHit(d, w, q) {
  S.demand = S.demand || {};
  S.demand[dmKey(d, w)] = Math.max(0.5, demand(d, w) - 0.035 * q);
}
function demandDay() {
  if (!S.demand) return;
  const r = lvl('hustle') >= 4 ? 0.2 : 0.1;
  for (const k in S.demand) {
    S.demand[k] += r;
    if (S.demand[k] >= 1) delete S.demand[k];
  }
}
