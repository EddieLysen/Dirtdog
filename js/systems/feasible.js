'use strict';
// ---------- WHAT'S POSSIBLE TODAY ----------
// Goals (big scores, board jobs) and cash prizes (crates) are sized from here, so nothing asks
// for more than you could do today and no prize is out of step with what you earn.
// Plants that can be harvested right now, optionally of one strain.
function readyPlants(st) {
  let n = 0;
  for (const loc in S.plants)
    for (const p of S.plants[loc] || [])
      if (p && (!st || p.strain === st) && STRAINS[p.strain] && p.days >= growDays(p.strain)) n++;
  return n;
}
// A ready plant gives at least 3 bags.
const BAGS_PER_PLANT = 3;
// Bags of one strain you could have in hand today.
const canHaveToday = (st) =>
  countItem('bag_' + st) + (STRAINS[st].base ? readyPlants(st) * BAGS_PER_PLANT : 0);
// Units of anything you could sell today: what you carry plus what's ready to pick.
function canSellToday() {
  let n = productTotal();
  for (const st of SKEYS) if (STRAINS[st].base) n += readyPlants(st) * BAGS_PER_PLANT;
  return n;
}
const hasRod = () => countItem('rod') > 0 || (S.gear.rod || 0) > 0;
// Roughly one ordinary day's take at this point in the game: your best product at your
// prices, times how much of it a player at your rank moves in a day.
function dayIncome() {
  let best = 0;
  for (const st of SKEYS) if (STRAINS[st].base && strainOK(st)) best = Math.max(best, STRAINS[st].base);
  for (const k of hardOpen()) best = Math.max(best, HARD[k].base);
  const units = 4 + 4 * rankIdx();
  return Math.max(120, best * priceMult() * units);
}
// Round money to something that reads like a prize.
function niceCash(v) {
  const step = v < 200 ? 5 : v < 1000 ? 25 : v < 10000 ? 100 : v < 100000 ? 500 : 5000;
  return Math.max(step, Math.round(v / step) * step);
}
// Crate cash by rarity, in days of income: a common is a good morning, a legendary is most of a week (clean).
const CRATE_DAYS = { common: [0.3, 0.6], rare: [0.9, 1.6], epic: [2.2, 3.5], legendary: [4, 4] };
function crateCash(r) {
  const [a, b] = CRATE_DAYS[r];
  return niceCash(dayIncome() * (a + rnd() * (b - a)));
}
