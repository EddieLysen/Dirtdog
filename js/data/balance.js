'use strict';
// ---------- BALANCE ----------
// Tunable numbers from the December 2026 balance pass, in one place. Strain prices, seed costs and grow
// days stay in STRAINS (js/data/items.js); everything else that pass touched is here.
const BAL = {
  // Kush gives 3 to 5 bags, 4 on average. Other strains keep 3 or 4.
  kushYield: [3, 4, 4, 5],
  // Board deliveries: the first one ever is a flat introductory premium; after that they pay street price
  // plus this much.
  firstDelivery: { n: 3, pay: 145 },
  deliveryMult: 1.2,
  // Lay low pays little: its real reward is the cooler heat.
  layLow: { cash: 25, rep: 3 },
  // The lab board job: cash per batch (grows with the story like other jobs) and bonus Chemist XP.
  labJob: { cash: 60, xp: 20 },
  // Suspicion at home for a night you missed dinner (before you live in the house). Was 3.
  missedDinner: 2,
  // The casino keeps this share of dirty money you turn into clean through chips. Chips bought with clean
  // cash are never charged.
  casinoFee: 0.12,
  // Jeret's Laundry keeps less than the casino: that is what owning it buys you. [normal, at Player 5]
  laundryFee: [0.06, 0.03],
  // Kingpin: what the Hillcrest Mansion costs (PROPS.mansion.cost reads this).
  mansionCost: 90000,
  // Rep needed for each rank, Nobody to Kingpin (RANKS reads this; names stay in game-data.js).
  rankRep: [0, 30, 100, 250, 600, 1500],
  // Daily rep caps for each path that isn't street selling (earnRep in loop.js), so the street stays the
  // fast lane. crew = runners' sales, at runnerRep a bag (0: runners earn no rep).
  repCaps: { home: 4, jobs: 4, fish: 6, biz: 4, cook: 3, crew: 0 },
  runnerRep: 0,
  // A bust: share of dirty cash taken [normal, with the vest], and the extra share when holding hard product.
  bustTake: [0.6, 0.3],
  bustHardExtra: 0.3,
  // Court: fine and lawyer fee per point of severity (1 to 7), and how many priors count toward it.
  finePerSev: 300,
  lawyerPerSev: 400,
  priorsCap: 3,
  // Businesses (Errands → Businesses, js/systems/businesses.js): the chapter each one opens in (1-based, as
  // players see it), what it costs and what it makes. Car wash, stall and scanner cost dirty or clean as
  // their menus say; the car wash and family business want clean.
  // The family business opens in Chapter 7 (Home) for $25,000 clean and pays $400 a day (was Chapter 12,
  // $40,000, $500): a 30-seed sim sweep put businesses at about 7% of income in Chapter 8 (was 0%) with
  // chapter lengths and the ending day unchanged. Opening the stall in Chapter 8 instead gave about 32%.
  biz: {
    washCh: 8,
    washCost: 30000,
    washCap: 3000,
    washFee: 0.12,
    scannerCh: 9,
    scannerCost: 4000,
    stallCh: 10,
    stallCost: 15000,
    stallPerDay: 8,
    stallCut: 0.85,
    exportCh: 11,
    famCh: 7,
    famCost: 25000,
    famPay: 400,
    cutCh: 13,
    cutPerDistrict: 400,
  },
  // Player-facing names for heat. Informational only: the game's own thresholds are unchanged.
  heatBands: [
    [90, 'Critical', 'One slip from a raid. Stop selling and lie low.'],
    [75, 'High Risk', 'Cops are looking for you by name.'],
    [50, 'Under Suspicion', 'Patrols are asking about you. Every sale is a risk.'],
    [25, 'Noticeable', 'People have started to notice. Lay low jobs fail above this.'],
    [0, 'Low Profile', 'Nobody is looking at you.'],
  ],
};
// How a property's price splits: as much dirty as the seller takes (PROPS[id].dirtyShare), the rest clean.
const propSplit = (id) => {
  const p = PROPS[id],
    dirty = Math.min(S.dirty, Math.floor(p.cost * (p.dirtyShare || 0)));
  return { dirty, clean: p.cost - dirty, ok: S.clean >= p.cost - dirty };
};
const laundryFee = () => BAL.laundryFee[lvl('player') >= 5 ? 1 : 0];
const heatBand = (h = S.heat) => BAL.heatBands.find((b) => h >= b[0]);
// base bags from one plant, before fertilizer, perks and pets
const baseYield = (strain) => (strain === 'kush' ? pick(BAL.kushYield) : 3 + (rnd() < 0.5 ? 1 : 0));
// Say when heat moves into a new band, and name a big jump nothing else explained.
let heatSeen = null;
function heatWatch() {
  if (!S) return;
  const h = S.heat;
  if (heatSeen === null || heatSeen.day > S.day) heatSeen = { h, band: heatBand(h)[1], day: S.day };
  const b = heatBand(h),
    up = h - heatSeen.h;
  if (b[1] !== heatSeen.band) {
    const rising = b[0] > heatBand(heatSeen.h)[0];
    toast(`Heat: ${b[1]}. ${rising ? b[2] : 'It is cooling off.'}`, rising ? 'bad' : 'good');
  } else if (up >= 8) {
    // most sources say why themselves; only speak up when nothing just did
    const told = NOTES.slice(0, 3).some(
      (n) => /heat/i.test(n.msg) && n.day === S.day && Math.abs(n.t - Math.floor(S.min)) <= 3,
    );
    if (!told) toast(`Heat +${Math.round(up)}. You are ${b[1].toLowerCase()}.`, 'bad');
  }
  heatSeen = { h, band: b[1], day: S.day };
}
