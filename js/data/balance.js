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
  // How long Teal's rumor tip (+50% sale prices in one district) lasts, in game minutes. Was 180; the Dec
  // 2026 bot runs often reached the district after the tip was nearly gone.
  rumorMin: 300,
  // Lay low pays little: its real reward is the cooler heat.
  layLow: { cash: 25, rep: 3 },
  // The lab board job: cash per batch (grows with the story like other jobs) and bonus Chemist XP.
  labJob: { cash: 60, xp: 20 },
  // Flat board-job cash (everything but deliveries) grows by this share of its chapter-1 value each chapter,
  // so side jobs keep up with the story. Was 0.4 before the side-income pass, then 0.7. 1.4 (Dec 21 sweep, 30
  // paired games with the bot selling full stacks): board jobs 3% -> 5-6% of income in chapters 6-8, jobs and
  // fishing together about 20% there, chapter lengths and the ending day unchanged.
  jobGrowth: 1.4,
  // Fish sell for this much more each chapter (0.05: +25% by chapter 6), so fishing keeps up with the story.
  fishGrowth: 0.05,
  // From chapter 8 on, all product sells for this much more (0.08: +8%), added with trinket and clothing
  // sale bonuses, so the last chapters keep their pace.
  lateSaleBonus: 0.08,
  // How much a missed dinner strains the family bond (before you live in the house): flStrain() in
  // js/family/family-life.js.
  missedDinner: 2,
  // The casino keeps this share of dirty money you turn into clean through chips. Chips bought with clean
  // cash are never charged.
  casinoFee: 0.12,
  // Game minutes each casino round takes (a blackjack hand, a roulette spin, a craps roll, a slot spin,
  // free spins included) and a cash-out at the cage. The clock is stopped while a menu is open, so without
  // these an evening at the tables took no time at all. casinoClock() in js/casino/casino.js.
  casinoMin: { bj: 2, rl: 2, cr: 1, sl: 0.5, dl: 0.5, cage: 5 },
  // Comps pay back a share of what the house expects to win from your play: each bet counts its game's edge
  // here (blackjack about 0.5% with real-world play, American roulette 5.3%, craps bets about 3%, slots
  // about 10%), and each morning comps pays compRate of that total. compRate: [at Player 6, the coin
  // trinket, the chip trinket], all doubled at Player 10. Kept under 1 in total so comps never beat the
  // house: on raw wagers (before Dec 2026) max-bet blackjack paid up to 8% back and made money.
  compEdge: { bj: 0.005, rl: 0.053, cr: 0.03, sl: 0.1, dl: 0.1 },
  compRate: [0.15, 0.1, 0.15],
  // Jeret's Laundry keeps less than the casino: that is what owning it buys you. [normal, at Player 5]
  laundryFee: [0.06, 0.03],
  // The offshore bank (Chapter 11) keeps this share of every dirty wire. The trade-off for the big weekly
  // cap is the wait and the market risk, not the fee.
  offshoreFee: 0.05,
  // Kingpin: what the Hillcrest Mansion costs (PROPS.mansion.cost reads this). Was 90000; the bot spent
  // about a third of the game on this one step (tuning plan phase 1). 60000 made the chapter ~30 days in the
  // final baseline, under its 35-55 band, so 70000.
  mansionCost: 70000,
  // Rep needed for each rank, Nobody to Kingpin (RANKS reads this; names stay in game-data.js).
  rankRep: [0, 30, 100, 250, 600, 1200],
  // Rank the "High society" step also asks for (index into RANKS; 0 = none), so rep builds while the
  // money for the mansion does, instead of all at Kingpin. 4 = Street Boss.
  highSocietyRank: 4,
  // Daily rep caps for each path that isn't street selling (earnRep in loop.js), so the street stays the
  // fast lane. crew = runners' sales, at runnerRep a bag (0: runners earn no rep). 0.5 a bag, cap 6 (PR 2.1
  // sweep): runners make about 17% of Kingpin-chapter rep and hand-selling about 78%.
  repCaps: { home: 4, jobs: 4, fish: 6, biz: 4, cook: 3, crew: 6 },
  runnerRep: 0.5,
  // From chapter repLate.ch on (1 = the first chapter), the side paths (every repCaps source but crew) give
  // repLate.mult times the rep, up to repLate.mult times their cap, so a day spent fishing, on board jobs or
  // at home still moves the rank in the long late chapters. 1.5 (PR 2.2 sweep, 15 paired games): side rep a
  // day in Kingpin 0.9 -> 1.5, hand-selling still about 75% of that chapter's rep, chapter lengths unchanged.
  repLate: { ch: 6, mult: 1.5 },
  // A bust: share of dirty cash taken [normal, with the vest], and the extra share when holding hard product.
  bustTake: [0.6, 0.3],
  bustHardExtra: 0.3,
  // Cap on what one bust takes, in days of your recent dirty income (street and crew sales, averaged over
  // the last 7 days), never below bustCapMin. 0 = no cap. 1 picked from a sweep (Dec 2026): aggressive play
  // lost about half as much to busts, careful play about the same.
  bustCapDays: 1,
  bustCapMin: 500,
  // Court: fine and lawyer fee per point of severity (1 to 7), and how many priors count toward it. The fine
  // was $300 until the Dec 2026 sweep: at $200 aggressive play pays about $23k in fines a run instead of $41k.
  finePerSev: 200,
  lawyerPerSev: 400,
  priorsCap: 3,
  // Your record holds heat up: heat never drops below `per` for each conviction, up to `cap` (heatFloor() in
  // js/street/court.js). Keep cap under 20: the story's "end a day with heat under 20" steps could not be
  // done otherwise.
  recordFloor: { per: 5, cap: 15 },
  // Court debt (what a fine you couldn't pay turns into, debtDay() in js/street/court.js): each morning the
  // court takes `take` of your cash on hand but never your last `floor` dollars, and on a day it collects the
  // debt first grows by `grow`. Paying Marisol on credit adds the fee times lawyerCredit to the debt.
  courtDebt: { grow: 0.02, take: 0.25, floor: 150 },
  lawyerCredit: 1.25,
  // Savings account interest a day (bankDay() in js/money/bank.js). 0.001 = 0.1%.
  bankRate: 0.001,
  // Crates (js/money/crates.js), one number per crate tier [common, rare, epic, legendary]: the chance a pull
  // of that tier is an item rather than cash, the Cred a duplicate item pays, and what Sly charges in Cred
  // for a crate item you haven't found.
  crateItemChance: [0.45, 0.5, 0.6, 0.7],
  crateDupeCred: [1, 2, 4, 10],
  slyLootCred: [3, 6, 12, 30],
  // Runners (crewDay() in js/street/crew.js): share of street price they get for each bag, bags a night (and
  // extra on a day you fed them), and bust odds a night: heat / runnerBust.
  runner: { cut: 0.75, bags: 6, fedBags: 2, bust: 400 },
  // Owning Teal's (after the tavern side story): nightly clean share = base + perRep x your rep, and the share
  // of a register deposit that comes back clean.
  tealOwner: { base: 250, perRep: 2, wash: 0.85 },
  // Muggings and street fights (js/street/crime.js): [share of dirty cash, at most this many dollars] lost
  // when you lose the fight, hand it over, or run and get caught.
  mugLost: [0.2, 2000],
  mugHand: [0.3, 1500],
  mugCaught: [0.1, 800],
  // Busted with a pistol: this share of clean cash goes on legal fees. Passing out on the street: this share
  // of dirty cash gets lifted.
  pistolFee: 0.2,
  passoutTake: 0.25,
  // Big clean-cash prices: the Mesa farm, going legit (Snorlax's ending), the sunset cruise, a spa day, and
  // money sent home from Errands.
  farmCost: 60000,
  legitCost: 250000,
  cruiseCost: 600,
  spaCost: 350,
  sendHome: 200,
  // Businesses (Errands → Businesses, js/money/businesses.js): the chapter each one opens in (1-based, as
  // players see it), what it costs and what it makes. Car wash, stall and scanner cost dirty or clean as
  // their menus say; the car wash and family business want clean.
  // The family business opens in Chapter 7 (Home) for $25,000 clean and pays $400 a day (was Chapter 12,
  // $40,000, $500): a 30-seed sim sweep put businesses at about 7% of income in Chapter 8 (was 0%) with
  // chapter lengths and the ending day unchanged. Opening the stall in Chapter 8 instead gave about 32%.
  // Dec 19 final baseline: with the stall at 8 a night and 85%, businesses made 55-75% of all money from the
  // Boardwalk on and the last chapters cleared in 1-2 days, so the stall sells 5 a night at 70%.
  biz: {
    washCh: 8,
    washCost: 30000,
    washCap: 3000,
    washFee: 0.12,
    scannerCh: 9,
    scannerCost: 4000,
    stallCh: 10,
    stallCost: 15000,
    stallPerDay: 5,
    stallCut: 0.7,
    exportCh: 11,
    famCh: 7,
    famCost: 25000,
    famPay: 300,
    cutCh: 13,
    cutPerDistrict: 400,
  },
  // Heat levels where things start to happen (0 to 100). heatBands below names the tiers players see.
  //   lotRaid: cops may raid the vacant lot overnight; family: detectives visit and the family bond takes strain
  //   each night; patrol: a sale with no cop in sight still calls a patrol over; homeHot: dinner calms less
  //   and the loop advice says heat is the problem.
  // Lined up with the named tiers below (Dec 2026; were 40, 40, 55, 60 and 70).
  heatAt: { lotRaid: 50, family: 50, patrol: 50, homeHot: 50 },
  // Player-facing names for heat: [from, name, what it means].
  heatBands: [
    [90, 'Critical', 'One slip from a raid. Stop selling and lie low.'],
    [75, 'High Risk', 'Cops are looking for you by name.'],
    [50, 'Under Suspicion', 'Every sale brings a patrol, cops raid the vacant lot, and it follows you home.'],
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
// board-job cash in a chapter (0-based), rounded to $5; fish prices in the current chapter
const jobPay = (v, ch = S.story.ch) => Math.round((v * (1 + BAL.jobGrowth * ch)) / 5) * 5;
const fishChMult = () => 1 + BAL.fishGrowth * (typeof S !== 'undefined' && S ? S.story.ch : 0);
const laundryFee = () => BAL.laundryFee[lvl('player') >= 5 ? 1 : 0];
// Dirty income per day lately: street and crew sales over the last days kept in S.earnLog (7 at most).
const recentIncome = () => {
  const a = S.earnLog || [];
  return a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
};
// What a bust takes from dirty cash: a share (less with the vest), more when holding hard product, and
// no more than bustCapDays of recent income when that cap is on.
function bustTakeOf(dirty, vest, hard) {
  let take = Math.floor(dirty * BAL.bustTake[vest ? 1 : 0]);
  if (hard) take += Math.floor((dirty - take) * BAL.bustHardExtra);
  if (BAL.bustCapDays > 0)
    take = Math.min(take, Math.max(BAL.bustCapMin, Math.round(BAL.bustCapDays * recentIncome())));
  return Math.max(0, Math.min(Math.floor(dirty), take));
}
const heatBand = (h = S.heat) => BAL.heatBands.find((b) => h >= b[0]);
// base bags from one plant, before fertilizer, perks and pets
const baseYield = (strain) => (strain === 'kush' ? pick(BAL.kushYield) : 3 + (rnd() < 0.5 ? 1 : 0));
// Say when heat moves into a new band, and name a big jump nothing else explained.
let heatSeen = null;
onTick(() => heatWatch(), 60);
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
