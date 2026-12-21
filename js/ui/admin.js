'use strict';
// ---------- ADMIN PAGE ----------
// A full-screen page for whitelisted admins, opened from the title screen's Admin button (shown once
// Cloud.isAdmin() says yes, on live and /dev/ alike). For now it edits the balance overrides in Firestore
// (config/dev and config/live; see js/data/tuning.js and docs/firebase-setup.md). The Dev panel's Balance
// tab shows the same editor.

// Plain-language help for every tunable setting: what it changes in the game, how the number works, and a
// live preview of what a value means for a player. Keyed by --set path; strain fields by field name.
// f: unit for the box ('$', 'x', '%', 'days', 'bags', 'pts', 'min'). fx(v, cur): the preview for value v, where
// cur(path) reads another setting as it stands in the boxes (so previews follow each other).
const chScale = (v, ch, g = BAL.jobGrowth) => Math.round((v * (1 + g * ch)) / 5) * 5;
const lastCh = () => (typeof STORY !== 'undefined' ? STORY.length - 1 : 7);
const money = (n) => '$' + Math.round(n).toLocaleString('en-US');
const pct = (f) => +(f * 100).toFixed(2) + '%';
const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;
const TUNE_SECTIONS = [
  ['grow', 'Growing', 'How much a plant gives at harvest.'],
  ['sell', 'Deliveries', 'Quest board delivery jobs: the main early way to move product.'],
  ['jobs', 'Other board jobs', 'Side jobs on the quest board. Their cash grows with the story chapter.'],
  [
    'wash',
    'Laundering',
    'Turning dirty cash into clean cash, which is what property, cars and the house need.',
  ],
  ['home', 'Family', 'Pressure at home before you move into the house on the hill.'],
  ['rank', 'Rep and ranks', 'Rep is your name on the street. It sets your rank from Nobody to Kingpin.'],
  [
    'heat',
    'Heat',
    'At what heat things start to go wrong. The HUD names the tiers: Noticeable at 25, Under Suspicion at 50, High Risk at 75, Critical at 90.',
  ],
  [
    'law',
    'Busts and court',
    'What getting caught costs: the bust itself, then the fine, the lawyer and priors in court.',
  ],
  [
    'biz',
    'Businesses',
    'Errands → Businesses: what the player can buy to earn without selling by hand, when each opens and what it pays.',
  ],
  ['street', 'Street and crew', 'Muggings, street fights and runners: what the street takes and pays.'],
  ['loot', 'Crates and Cred', 'What crates hold, what a duplicate pays and what Sly charges in Cred.'],
];
// Business unlock chapters: what else opens in the same chapter, for the previews.
const bizChFx = (key, cur) => {
  const n = cur('BAL.biz.' + key),
    story = typeof STORY !== 'undefined' && STORY[n - 1];
  return n > lastCh() + 1
    ? '<b>Never opens</b>: the story has ' + (lastCh() + 1) + ' chapters.'
    : `Opens in <b>Chapter ${n}</b>${story ? ` (${story.t})` : ''}, announced on the payout screen when Chapter ${n - 1} ends.`;
};
const bizCh = (key, name) => ({
  sec: 'biz',
  label: name + ': opens in chapter',
  f: 'ch',
  what: `The story chapter (1 to 13, as players see it) from which the ${name.toLowerCase()} shows up for sale in Errands → Businesses. Earlier chapters show it greyed out with "Opens in Chapter N".`,
  how: 'A chapter number, counted from 1. Owned businesses keep running if this is raised later.',
  fx: (v, cur) => bizChFx(key, cur),
});
// The game minutes one casino round takes (BAL.casinoMin), one entry per game
const casMin = (key, label, round) => ({
  sec: 'wash',
  label,
  f: 'min',
  what: `Game minutes the clock moves for ${round} at this game. The day still ends at 2am: a player who loses track of time at the tables passes out like anywhere else.`,
  how: 'Game minutes, fractions allowed. 0 makes the game take no time, as it did before.',
  fx: (v) =>
    v > 0
      ? `About <b>${Math.round(60 / v)} ${round.replace('a ', '')}s</b> an hour of game time.`
      : 'Takes <b>no time</b>.',
});
const compEdge = (key, game) => ({
  sec: 'wash',
  label: `Comps: ${game} edge`,
  f: '%',
  frac: true,
  what: `The share of each ${game} bet the casino expects to keep. Comps pay back a share of this expected take, not of the bet itself.`,
  how: 'A fraction. 0.005 means half a percent of every bet counts toward comps.',
  fx: (v) => `$10,000 bet counts <b>${money(10000 * v)}</b> toward comps.`,
});
const TUNE_INFO = {
  'BAL.mansionCost': {
    sec: 'wash',
    label: 'Hillcrest Mansion price',
    f: '$',
    what: 'What the Hillcrest Mansion costs, the last house a player can buy. Paid in clean cash, so it is the end goal for laundering.',
    how: 'Dollars of clean cash.',
    fx: (v) => `<b>${money(v)}</b> clean, about <b>${(v / 28000).toFixed(1)}x</b> the $28,000 log cabin.`,
  },
  'BAL.rankRep': {
    sec: 'rank',
    label: 'Rep needed for each rank',
    list: true,
    f: 'pts',
    what: 'How much rep each rank takes: Nobody, Corner Kid, Hustler, Known Name, Street Boss, Kingpin, in that order. Rank gates districts, contacts and story beats.',
    how: 'A list of six totals, lowest first. The first should stay 0 (Nobody). Each must be bigger than the one before.',
    fx: (v) =>
      ['Nobody', 'Corner Kid', 'Hustler', 'Known Name', 'Street Boss', 'Kingpin']
        .map((n, i) => `${n} <b>${v[i] ?? '?'}</b>`)
        .join(' · '),
  },
  'BAL.highSocietyRank': {
    sec: 'rank',
    label: 'Rank needed for "High society"',
    f: 'pts',
    what: 'The chapter 6 step "High society" (sell Velvet Violet in Hillcrest) also asks for this rank, so a player builds rep before the mansion step instead of during it.',
    how: 'A rank number: 0 = no rank needed, 1 Corner Kid, 2 Hustler, 3 Known Name, 4 Street Boss, 5 Kingpin.',
    fx: (v) =>
      v > 0
        ? `Needs <b>${['Nobody', 'Corner Kid', 'Hustler', 'Known Name', 'Street Boss', 'Kingpin'][v] || '?'}</b>.`
        : 'No rank needed.',
  },
  'BAL.repCaps.home': {
    sec: 'rank',
    label: 'Daily rep cap: family',
    f: 'pts',
    what: 'Most rep a player can earn in one day from home life (dinners, family moments and outings). Street selling has no cap, so caps keep it the fastest way up.',
    how: 'Rep points per day. 0 means home life gives no rep.',
  },
  'BAL.repCaps.jobs': {
    sec: 'rank',
    label: 'Daily rep cap: board jobs',
    f: 'pts',
    what: 'Most rep a player can earn in one day from quest board jobs.',
    how: 'Rep points per day. 0 means board jobs give no rep.',
  },
  'BAL.repCaps.fish': {
    sec: 'rank',
    label: 'Daily rep cap: fishing',
    f: 'pts',
    what: 'Most rep a player can earn in one day from fishing and crabbing.',
    how: 'Rep points per day. 0 means fishing gives no rep.',
  },
  'BAL.repCaps.biz': {
    sec: 'rank',
    label: 'Daily rep cap: businesses',
    f: 'pts',
    what: 'Most rep a player can earn in one day from owned businesses (the laundromat, the family business).',
    how: 'Rep points per day. 0 means businesses give no rep.',
  },
  'BAL.repCaps.cook': {
    sec: 'rank',
    label: 'Daily rep cap: cooking',
    f: 'pts',
    what: 'Most rep a player can earn in one day from cooking meals.',
    how: 'Rep points per day. 0 means cooking gives no rep.',
  },
  'BAL.repCaps.crew': {
    sec: 'rank',
    label: 'Daily rep cap: runners',
    f: 'pts',
    what: "Most rep a player can earn in one day from their runners' sales. Only matters when runner rep a bag (below) is above 0.",
    how: 'Rep points per day.',
  },
  'BAL.runnerRep': {
    sec: 'rank',
    label: 'Runner rep a bag',
    what: "Rep the player earns for each bag their runners sell, up to the runners' daily cap above.",
    how: 'Rep per bag, rounded per runner. 0 means runners earn money but no rep. Selling by hand earns 1 to 4 a bag.',
    fx: (v, cur) =>
      v > 0
        ? `10 bags sold by runners give <b>${Math.min(Math.round(10 * v), cur('BAL.repCaps.crew'))} rep</b> (capped at ${cur('BAL.repCaps.crew')} a day).`
        : 'Runners earn <b>no rep</b>.',
  },
  'BAL.repLate.ch': {
    sec: 'rank',
    label: 'Late-game side rep: from chapter',
    f: 'ch',
    what: 'From this chapter on, fishing, board jobs, home, business and cooking give more rep (the multiplier below), so a day off the corner still moves the rank. Runners are not included.',
    how: 'Chapter number, 1 for the first chapter. Chapter 6 is Kingpin.',
    fx: (v) => `From chapter <b>${v}</b> on.`,
  },
  'BAL.repLate.mult': {
    sec: 'rank',
    label: 'Late-game side rep: multiplier',
    f: 'x',
    what: 'From the chapter above, each side-path reward and its daily cap are multiplied by this and rounded (so a 1-rep reward becomes 2 at 1.5). 1 changes nothing.',
    how: 'A multiplier. 2 doubles both the rep per action and the daily cap.',
    fx: (v, cur) =>
      `Fishing cap ${cur('BAL.repCaps.fish')} becomes <b>${Math.round(cur('BAL.repCaps.fish') * v)}</b> a day; a 1-rep job gives <b>${Math.round(v)}</b>.`,
  },
  'BAL.bustTake': {
    sec: 'law',
    label: 'Bust: share of dirty cash taken',
    list: true,
    f: '%',
    frac: true,
    what: "Share of the player's dirty cash the cops take when they're busted. The second number applies while wearing the vest trinket.",
    how: 'Two fractions: [normal, with vest]. 0.6 means 60% of dirty cash is taken.',
    fx: (v) =>
      `Busted with $1,000 dirty: lose <b>${money(1000 * v[0])}</b>, or <b>${money(1000 * v[1])}</b> with the vest.`,
  },
  'BAL.bustHardExtra': {
    sec: 'law',
    label: 'Bust: extra take when holding hard product',
    f: '%',
    frac: true,
    what: 'If the player was holding hard product, the cops take this extra share of whatever dirty cash is left after the normal take.',
    how: 'A fraction of the remaining dirty cash. 0.3 means another 30%.',
    fx: (v, cur) => {
      const left = 1000 * (1 - cur('BAL.bustTake')[0]);
      return `Busted with $1,000 dirty and hard product: lose <b>${money(1000 - left + left * v)}</b> in all.`;
    },
  },
  'BAL.courtDebt.grow': {
    sec: 'law',
    label: 'Court debt: daily growth',
    f: '%',
    frac: true,
    what: "Court debt is what's left of a fine the player couldn't pay. Every morning, after the court's take, what's still owed grows by this share. It only stops growing while everything the player has (cash, savings, money behind the brick) is under the floor below.",
    how: 'A fraction. 0.02 means +2% a day.',
    fx: (v) => `$1,000 still owed after the take becomes <b>${money(1000 * (1 + v))}</b>.`,
  },
  'BAL.courtDebt.take': {
    sec: 'law',
    label: 'Court debt: share of cash taken each morning',
    f: '%',
    frac: true,
    what: "Each morning the court takes this share of the player's cash and bank savings (clean first, then dirty, then savings) toward the debt.",
    how: 'A fraction of dirty plus clean cash plus savings. 0.25 means a quarter.',
    fx: (v, cur) =>
      `With $2,000 on hand the court takes <b>${money(Math.min(2000 * v, 2000 - cur('BAL.courtDebt.floor')))}</b>.`,
  },
  'BAL.courtDebt.floor': {
    sec: 'law',
    label: 'Court debt: cash the court always leaves',
    f: '$',
    what: 'The court never takes the last of this many dollars, so a player in debt can still buy seeds and food.',
    how: 'Dollars of cash on hand plus savings.',
  },
  'BAL.lawyerCredit': {
    sec: 'law',
    label: 'Lawyer on credit: markup',
    f: 'x',
    what: "A player who can't pay Marisol up front can put her fee on their court debt, times this.",
    how: 'A multiplier on the lawyer fee. 1 means no markup.',
    fx: (v, cur) =>
      `A ${money(cur('BAL.lawyerPerSev') * 3)} fee (severity 3) adds <b>${money(cur('BAL.lawyerPerSev') * 3 * v)}</b> of debt.`,
  },
  'BAL.bankRate': {
    sec: 'wash',
    label: 'Savings interest a day',
    f: '%',
    frac: true,
    what: 'Interest the savings account (Burner phone → Bank) pays on clean money each morning. Savings are safe from busts.',
    how: 'A fraction a day. 0.001 means 0.1% a day.',
    fx: (v) =>
      `$10,000 saved earns <b>${money(10000 * v)}</b> a day, about <b>${money(10000 * (Math.pow(1 + v, 30) - 1))}</b> in 30 days.`,
  },
  'BAL.farmCost': {
    sec: 'wash',
    label: 'Mesa farm price',
    f: '$',
    what: 'What the 24-plot Mesa farm costs (needs Grow level 5). Paid in clean cash.',
    how: 'Dollars of clean cash.',
  },
  'BAL.legitCost': {
    sec: 'wash',
    label: 'Going legit: buy-out price',
    f: '$',
    what: 'What buying Nicky Snorlax out costs at the end of the story, the "go legit" ending. Paid in clean cash.',
    how: 'Dollars of clean cash.',
  },
  'BAL.cruiseCost': {
    sec: 'wash',
    label: 'Sunset cruise price',
    f: '$',
    what: 'What the weekly sunset cruise on the Boardwalk costs, in clean cash.',
    how: 'Dollars of clean cash.',
  },
  'BAL.spaCost': {
    sec: 'wash',
    label: 'Spa day price',
    f: '$',
    what: 'What a spa day costs, in clean cash.',
    how: 'Dollars of clean cash.',
  },
  'BAL.sendHome': {
    sec: 'home',
    label: 'Money sent home',
    f: '$',
    what: 'Errands → Pay bills → Send money for the house: clean cash sent home once a day for a little family bond.',
    how: 'Dollars of clean cash each time.',
  },
  'BAL.tealOwner.base': {
    sec: 'biz',
    label: "Teal's: nightly share",
    f: '$',
    what: "Once the player owns a piece of Teal's, the tavern pays this much clean every night, plus the per-rep amount below.",
    how: 'Dollars of clean cash a night.',
  },
  'BAL.tealOwner.perRep': {
    sec: 'biz',
    label: "Teal's: share per rep point",
    f: '$',
    what: "Extra clean cash Teal's pays each night for every rep point the player has.",
    how: 'Dollars per rep point.',
    fx: (v, cur) => `At 600 rep the nightly share is <b>${money(cur('BAL.tealOwner.base') + 600 * v)}</b>.`,
  },
  'BAL.tealOwner.wash': {
    sec: 'biz',
    label: "Teal's register: share washed",
    f: '%',
    frac: true,
    what: "Dirty cash the player puts through Teal's register comes back clean overnight, at this share.",
    how: 'A fraction. 0.85 means $1,000 in comes back as $850 clean.',
  },
  'BAL.runner.cut': {
    sec: 'street',
    label: 'Runners: share of street price',
    f: '%',
    frac: true,
    what: 'Runners sell bags from their stash overnight at this share of street price.',
    how: 'A fraction. 0.75 means a $40 bag pays $30.',
  },
  'BAL.runner.bags': {
    sec: 'street',
    label: 'Runners: bags a night',
    f: 'bags',
    what: 'Most bags one runner sells in a night.',
    how: 'Bags per runner per night.',
  },
  'BAL.runner.fedBags': {
    sec: 'street',
    label: 'Runners: extra bags when fed',
    f: 'bags',
    what: 'Extra bags a runner sells on a night after the player fed them.',
    how: 'Bags added to the nightly limit.',
  },
  'BAL.runner.bust': {
    sec: 'street',
    label: 'Runners: bust odds divisor',
    f: 'pts',
    what: "Each night a runner sells, the chance they get picked up is the player's heat divided by this. A busted runner is gone and heat goes up 10.",
    how: 'Bigger is safer. 400 means 10% a night at heat 40.',
    fx: (v) =>
      `At heat 40: <b>${pct(Math.min(1, 40 / v))}</b> a night. At heat 80: <b>${pct(Math.min(1, 80 / v))}</b>.`,
  },
  'BAL.mugLost': {
    sec: 'street',
    label: 'Losing a street fight: dirty cash lost',
    list: true,
    what: 'What losing a fight (a mugger or a street brawl) costs: a share of dirty cash, up to a cap.',
    how: 'Two numbers: [share as a fraction, most dollars]. [0.2, 2000] means 20%, at most $2,000.',
    fx: (v) => `With $5,000 dirty: lose <b>${money(Math.min(v[1], 5000 * v[0]))}</b>.`,
  },
  'BAL.mugHand': {
    sec: 'street',
    label: 'Handing it over to a mugger',
    list: true,
    what: 'What handing your cash to a mugger costs, instead of fighting or running: a share of dirty cash, up to a cap.',
    how: 'Two numbers: [share as a fraction, most dollars].',
    fx: (v) => `With $5,000 dirty: hand over <b>${money(Math.min(v[1], 5000 * v[0]))}</b>.`,
  },
  'BAL.mugCaught': {
    sec: 'street',
    label: 'Running and getting caught',
    list: true,
    what: 'What running from a mugger and getting caught costs: a share of dirty cash, up to a cap.',
    how: 'Two numbers: [share as a fraction, most dollars].',
    fx: (v) => `With $5,000 dirty: lose <b>${money(Math.min(v[1], 5000 * v[0]))}</b>.`,
  },
  'BAL.pistolFee': {
    sec: 'law',
    label: 'Busted with a pistol: legal fees',
    f: '%',
    frac: true,
    what: 'Busted while carrying a pistol: on top of the bust, this share of clean cash goes on legal fees.',
    how: 'A fraction of clean cash. 0.2 means 20%.',
  },
  'BAL.passoutTake': {
    sec: 'street',
    label: 'Passing out: dirty cash lifted',
    f: '%',
    frac: true,
    what: 'Staying up past 2am away from a bed: the player passes out and someone lifts this share of their dirty cash.',
    how: 'A fraction of dirty cash. 0.25 means a quarter.',
  },
  'BAL.crateItemChance': {
    sec: 'loot',
    label: 'Crates: chance a pull is an item',
    list: true,
    f: '%',
    frac: true,
    what: 'Once a crate rolls its tier, the chance the pull is an item (clothes or a trinket) rather than cash. One number per tier.',
    how: `Four fractions: Common, Rare, Epic, Legendary.`,
    fx: (v) =>
      ['Common', 'Rare', 'Epic', 'Legendary'].map((n, i) => `${n} <b>${pct(v[i] || 0)}</b>`).join(' · '),
  },
  'BAL.crateDupeCred': {
    sec: 'loot',
    label: 'Crates: Cred for a duplicate',
    list: true,
    f: 'pts',
    what: 'A crate item the player already has pays this much Cred instead. One number per tier.',
    how: 'Four Cred amounts: Common, Rare, Epic, Legendary.',
    fx: (v) =>
      ['Common', 'Rare', 'Epic', 'Legendary'].map((n, i) => `${n} <b>${v[i] ?? '?'}</b>`).join(' · '),
  },
  'BAL.slyLootCred': {
    sec: 'loot',
    label: "Sly's price for a missing crate item",
    list: true,
    f: 'pts',
    what: 'Sly (the Flats) sells any crate item the player has not found yet, for this much Cred. One number per tier.',
    how: 'Four Cred amounts: Common, Rare, Epic, Legendary.',
    fx: (v) =>
      ['Common', 'Rare', 'Epic', 'Legendary'].map((n, i) => `${n} <b>${v[i] ?? '?'}</b>`).join(' · '),
  },
  'BAL.finePerSev': {
    sec: 'law',
    label: 'Court fine per severity point',
    f: '$',
    what: 'The fine a judge hands down, per point of case severity (1 to 7). Unpaid fines become court debt.',
    how: 'Dollars per severity point.',
    fx: (v) =>
      `Severity 1: <b>${money(v)}</b> · severity 4: <b>${money(4 * v)}</b> · severity 7: <b>${money(7 * v)}</b>.`,
  },
  'BAL.lawyerPerSev': {
    sec: 'law',
    label: 'Lawyer fee per severity point',
    f: '$',
    what: "What hiring Marisol costs for a case, per point of severity. The lawyer raises the player's odds at trial.",
    how: 'Dollars per severity point.',
    fx: (v) =>
      `Severity 1: <b>${money(v)}</b> · severity 4: <b>${money(4 * v)}</b> · severity 7: <b>${money(7 * v)}</b>.`,
  },
  'BAL.priorsCap': {
    sec: 'law',
    label: 'Most priors counted',
    f: 'pts',
    what: "Each past conviction adds a point to a new case's severity, up to this many. Higher punishes repeat offenders harder.",
    how: 'Whole severity points. Severity itself never goes above 7.',
  },
  'BAL.recordFloor.per': {
    sec: 'law',
    label: 'Heat held per conviction',
    f: 'pts',
    what: "Each conviction on a player's record keeps their heat from dropping below this much more. Sealing a prior at the clerk lowers it again.",
    how: 'Heat points per conviction, 0 to 100. 0 turns the rule off.',
    fx: (v) =>
      `One conviction: heat stays at <b>${v}</b> or more · three: <b>${Math.min(BAL.recordFloor.cap, 3 * v)}</b>.`,
  },
  'BAL.recordFloor.cap': {
    sec: 'law',
    label: 'Most heat a record can hold',
    f: 'pts',
    what: 'The highest floor a long record can put under heat. Keep it under 20: two story steps ask the player to end days with heat under 20.',
    how: 'Heat, 0 to 100.',
    fx: (v) => `Heat floor tops out at <b>${v}</b>: the <b>${heatBand(v)[1]}</b> tier.`,
  },
  'BAL.kushYield': {
    sec: 'grow',
    label: 'Alley Kush bags per plant',
    f: 'bags',
    list: true,
    what: 'How many bags one Kush plant gives when picked, before fertilizer (+2), Grow skill and perk bonuses and pets.',
    how: 'A list of equally likely outcomes. Each harvest picks one at random, so [3,4,4,5] means 3 bags one time in four, 4 bags half the time, 5 bags one time in four. Other strains always give 3 or 4.',
    fx: (v) =>
      `Average <b>${+avg(v).toFixed(2)} bags</b> a plant (${Math.min(...v)} to ${Math.max(...v)}). Other strains average 3.5.`,
  },
  'BAL.rumorMin': {
    sec: 'sell',
    label: "Teal's rumor: minutes it lasts",
    f: 'min',
    what: "Once a day Teal names a district where buyers pay 50% more. This is how long that tip lasts, in game minutes from when he tells you. Teal's line rounds it to hours.",
    how: 'Game minutes. Longer gives the player time to travel there and sell.',
    fx: (v) => `The tip lasts about <b>${Math.round(v / 60)} game hours</b>.`,
  },
  'BAL.firstDelivery.n': {
    sec: 'sell',
    label: 'First delivery: bags asked',
    f: 'bags',
    what: 'The very first delivery job a player ever gets is a fixed Kush order. This is how many bags it asks for. It only shows once the player could have that many today (in hand or ready to pick).',
    how: 'Whole bags. Higher means the first payday comes later, since the player has to grow more first.',
    fx: (v, cur) =>
      `Asks for <b>${v} Kush</b> and pays ${money(cur('BAL.firstDelivery.pay'))}, about <b>${money(cur('BAL.firstDelivery.pay') / Math.max(1, v))} a bag</b> (street price is ${money(cur('STRAINS.kush.base'))}).`,
  },
  'BAL.firstDelivery.pay': {
    sec: 'sell',
    label: 'First delivery: pay',
    f: '$',
    what: 'Flat dirty-cash reward for that first delivery. It is an introductory premium meant to show the player that deliveries are worth it.',
    how: 'Dollars, paid once per save. Not affected by skills or the multiplier below.',
    fx: (v, cur) => {
      const street = cur('BAL.firstDelivery.n') * cur('STRAINS.kush.base');
      return `<b>${money(v)}</b> for ${cur('BAL.firstDelivery.n')} bags that sell for about ${money(street)} on the street: <b>${street ? (v / street).toFixed(1) : '?'}x</b> street price.`;
    },
  },
  'BAL.deliveryMult': {
    sec: 'sell',
    label: 'Delivery pay multiplier',
    f: 'x',
    what: 'Every delivery job after the first pays bags × street price × the player’s price bonus (Hustler, gear, pets) × this number, rounded to $5. The Mo crew perk adds 15% on top.',
    how: '1 pays exactly street price; 1.2 pays 20% more than selling the same bags to a buyer. Below 1 makes deliveries worse than street sales.',
    fx: (v, cur) =>
      `A 3-bag Kush order pays <b>${money(Math.round((3 * cur('STRAINS.kush.base') * v) / 5) * 5)}</b>; a 3-bag Glue order <b>${money(Math.round((3 * cur('STRAINS.glue.base') * v) / 5) * 5)}</b> (no price bonus). That is <b>${v >= 1 ? '+' : ''}${pct(v - 1)}</b> over the street.`,
  },
  'BAL.layLow.cash': {
    sec: 'jobs',
    label: 'Lay low: cash',
    f: '$',
    what: 'Dirty cash for the "Lay low" job: keep heat under 25 until you sleep. The real reward is meant to be the cooler heat.',
    how: 'Dollars at chapter 1. Like other board jobs it grows each chapter (see Board job growth), rounded to $5.',
    fx: (v) =>
      `Pays <b>${money(chScale(v, 0))}</b> in chapter 1, ${money(chScale(v, 2))} in chapter 3, ${money(chScale(v, lastCh()))} in the last chapter.`,
  },
  'BAL.layLow.rep': {
    sec: 'jobs',
    label: 'Lay low: reputation',
    f: 'pts',
    what: 'Street reputation for finishing "Lay low". Rep unlocks ranks, contacts and story steps.',
    how: 'Rep points, flat (does not grow with the chapter).',
    fx: (v) => `<b>+${v} rep</b> each time.`,
  },
  'BAL.labJob.cash': {
    sec: 'jobs',
    label: 'Back-room order: cash per batch',
    f: '$',
    what: 'The "Back-room order" job asks for 1 or 2 lab batches cooked today (only offered when the player carries enough to cook). This is the dirty cash per batch, on top of what the product itself is worth.',
    how: 'Dollars per batch at chapter 1, then grows each chapter (see Board job growth), rounded to $5.',
    fx: (v) =>
      `One batch: <b>${money(chScale(v, 0))}</b> in chapter 1, ${money(chScale(v, lastCh()))} in the last chapter. Two batches: ${money(chScale(2 * v, 0))} / ${money(chScale(2 * v, lastCh()))}.`,
  },
  'BAL.labJob.xp': {
    sec: 'jobs',
    label: 'Back-room order: Chemist XP',
    f: 'XP',
    what: 'Bonus Chemist skill XP for finishing a Back-room order (cooking already gives its own XP).',
    how: 'XP points, flat.',
    fx: (v) => `<b>+${v} Chemist XP</b> per order.`,
  },
  'BAL.jobGrowth': {
    sec: 'jobs',
    label: 'Board job growth per chapter',
    f: 'x',
    what: 'How fast flat board-job cash (Move product, Fresh crop, Morning routine, Back-room order, Lay low, Day trader, Catch of the day) grows with the story. Deliveries follow street prices instead.',
    how: 'Share of the chapter-1 pay added each chapter: 0.7 means chapter 6 pays 1 + 0.7 x 5 = 4.5 times chapter 1.',
    fx: (v) =>
      `Morning routine ($30 base): <b>${money(chScale(30, 0, v))}</b> in chapter 1, ${money(chScale(30, 5, v))} in chapter 6, ${money(chScale(30, lastCh(), v))} in the last chapter.`,
  },
  'BAL.fishGrowth': {
    sec: 'jobs',
    label: 'Fish price growth per chapter',
    f: 'x',
    what: "How much more fish sell for at Sterling's and the Port Office as the story goes on (also Sterling's pick and trophy photos), so fishing stays worth a player's time.",
    how: 'Share added per chapter: 0.05 means +5% a chapter, +25% by chapter 6.',
    fx: (v) =>
      `A $40 Mackerel sells for <b>${money(40 * (1 + v * 5))}</b> in chapter 6 and ${money(40 * (1 + v * lastCh()))} in the last chapter (before the daily market).`,
  },
  'BAL.lateSaleBonus': {
    sec: 'jobs',
    label: 'Late-game sale bonus',
    f: 'x',
    what: 'From chapter 8 on, every product sells for this much more. It keeps the last chapters moving.',
    how: 'Share added to sale prices: 0.08 means +8%. It adds to trinket and clothing sale bonuses, and the usual cap on stacked bonuses still applies. 0 turns it off.',
    fx: (v) =>
      `A bag that sold for $500 in chapter 7 sells for about <b>${money(500 * (1 + v))}</b> from chapter 8 on.`,
  },
  'BAL.casinoFee': {
    sec: 'wash',
    label: 'Casino laundering fee',
    f: '%',
    frac: true,
    what: 'Chips bought with dirty cash come back as clean cash when cashed out, minus this share. Chips bought with clean cash are never charged.',
    how: 'A fraction: 0.12 is 12%. Higher makes the casino a worse laundry and Jeret’s Laundry more valuable.',
    fx: (v) =>
      `Keeps <b>${pct(v)}</b>: $1,000 dirty washed through chips comes out as <b>${money(1000 - Math.round(1000 * v))} clean</b>.`,
  },
  'BAL.casinoMin.bj': casMin('bj', 'Blackjack: minutes a hand', 'a hand'),
  'BAL.casinoMin.rl': casMin('rl', 'Roulette: minutes a spin', 'a spin'),
  'BAL.casinoMin.cr': casMin('cr', 'Craps: minutes a roll', 'a roll'),
  'BAL.casinoMin.sl': casMin('sl', 'Tidewater Riches: minutes a spin', 'a spin'),
  'BAL.casinoMin.dl': casMin('dl', 'Dirt Dog Link: minutes a spin', 'a spin'),
  'BAL.compEdge.bj': compEdge('bj', 'Blackjack'),
  'BAL.compEdge.rl': compEdge('rl', 'Roulette'),
  'BAL.compEdge.cr': compEdge('cr', 'Craps'),
  'BAL.compEdge.sl': compEdge('sl', 'Tidewater Riches'),
  'BAL.compEdge.dl': compEdge('dl', 'Dirt Dog Link'),
  'BAL.compRate': {
    sec: 'wash',
    label: 'Comps: share of the house take paid back',
    f: '%',
    frac: true,
    what: "Each morning the casino pays back, in clean cash, a share of what it expected to win from the player's bets the day before (each bet times its game's comp edge). [at Player 6, with the Lucky coin, with the Chip trinket]; they add up, and Player 10 doubles the total.",
    how: 'Fractions. Keep the doubled total under 1, or comps beat the house.',
    fx: (v) => {
      const t = v.reduce((a, b) => a + b, 0);
      return `All three at Player 10: <b>${Math.round(t * 200)}%</b> of the house take back.`;
    },
  },
  'BAL.casinoMin.cage': {
    sec: 'wash',
    label: 'Cage: minutes to cash out',
    f: 'min',
    what: 'Game minutes the cashier takes to count out your chips when you cash out.',
    how: 'Game minutes. 0 makes cashing out instant.',
    fx: (v) => `Cashing out moves the clock <b>${v} min</b>.`,
  },
  'BAL.laundryFee': {
    sec: 'wash',
    label: "Jeret's Laundry fee",
    f: '%',
    frac: true,
    list: true,
    what: "Once the player owns Jeret's Laundry, dirty cash left in the register comes out clean the next morning minus this share. It should stay below the casino fee: that is what owning it buys.",
    how: 'Two fractions: [normal, from Player level 5]. [0.06,0.03] is 6%, then 3%.',
    fx: (v, cur) => {
      const c = cur('BAL.casinoFee'),
        warn = v.some((x) => x >= c)
          ? ` <span class="bad">Not cheaper than the casino (${pct(c)}).</span>`
          : '';
      return `$1,000 dirty comes out as <b>${money(1000 - Math.round(1000 * v[0]))}</b> (${pct(v[0])})${v[1] !== undefined ? `, <b>${money(1000 - Math.round(1000 * v[1]))}</b> at Player 5 (${pct(v[1])})` : ''}.${warn}`;
    },
  },
  'BAL.biz.washCh': bizCh('washCh', 'Car wash'),
  'BAL.biz.washCost': {
    sec: 'biz',
    label: 'Car wash: price',
    f: '$',
    what: 'What the car wash costs, in clean cash.',
    how: 'Dollars, clean only.',
    fx: (v, cur) => {
      const save = cur('BAL.biz.washCap') * (cur('BAL.casinoFee') - cur('BAL.biz.washFee'));
      return `<b>${money(v)} clean</b>. Run full every night it saves ${money(save)} a night against the casino fee, about <b>${save > 0 ? Math.ceil(v / save) + ' days' : 'never'}</b> to pay for itself that way.`;
    },
  },
  'BAL.biz.washCap': {
    sec: 'biz',
    label: 'Car wash: dirty cash cleaned a night',
    f: '$',
    what: 'Every night the car wash takes up to this much of the dirty cash the player carries and turns it clean, minus its fee.',
    how: 'Dollars a night.',
    fx: (v, cur) =>
      `Up to <b>${money(v)}</b> a night comes out as ${money(v * (1 - cur('BAL.biz.washFee')))} clean.`,
  },
  'BAL.biz.washFee': {
    sec: 'biz',
    label: 'Car wash: fee',
    f: '%',
    frac: true,
    what: 'Share the car wash keeps of what it cleans. Booked as a laundering fee, like the casino’s.',
    how: 'A fraction: 0.12 is 12%.',
    fx: (v) => `$1,000 dirty comes out as <b>${money(1000 - Math.round(1000 * v))} clean</b>.`,
  },
  'BAL.biz.scannerCh': bizCh('scannerCh', 'Police scanner'),
  'BAL.biz.scannerCost': {
    sec: 'biz',
    label: 'Police scanner: price',
    f: '$',
    what: 'What the police scanner costs (dirty or clean). It makes cops take about a third longer to get suspicious.',
    how: 'Dollars.',
    fx: (v) => `<b>${money(v)}</b>, once.`,
  },
  'BAL.biz.stallCh': bizCh('stallCh', 'Boardwalk stall'),
  'BAL.biz.stallCost': {
    sec: 'biz',
    label: 'Boardwalk stall: price',
    f: '$',
    what: 'What the Boardwalk stall costs (dirty or clean).',
    how: 'Dollars.',
    fx: (v, cur) => {
      const night = cur('BAL.biz.stallPerDay') * cur('STRAINS.glue.base') * cur('BAL.biz.stallCut');
      return `<b>${money(v)}</b>. Stocked with Gutter Glue it takes about ${money(night)} a night (before price bonuses and Boardwalk demand): <b>${night > 0 ? Math.ceil(v / night) : '?'} nights</b> to pay back.`;
    },
  },
  'BAL.biz.stallPerDay': {
    sec: 'biz',
    label: 'Boardwalk stall: bags sold a night',
    f: 'bags',
    what: 'How many units of stocked product the stall sells each night, priciest first. Cooked plates (up to 4) sell on top.',
    how: 'Units a night.',
    fx: (v) => `Sells up to <b>${v}</b> a night, ${v * 7} a week, with no heat.`,
  },
  'BAL.biz.stallCut': {
    sec: 'biz',
    label: 'Boardwalk stall: price share',
    f: '%',
    frac: true,
    what: 'The stall sells at this share of what a Boardwalk buyer would pay, in dirty cash.',
    how: 'A fraction: 0.85 is 85%.',
    fx: (v, cur) =>
      `A Glue bag sells for about <b>${money(cur('STRAINS.glue.base') * v)}</b> (street ${money(cur('STRAINS.glue.base'))}).`,
  },
  'BAL.biz.exportCh': bizCh('exportCh', 'Export contracts'),
  'BAL.biz.famCh': bizCh('famCh', 'Family business'),
  'BAL.biz.famCost': {
    sec: 'biz',
    label: 'Family business: price',
    f: '$',
    what: 'What opening the family business costs, in clean cash.',
    how: 'Dollars, clean only.',
    fx: (v, cur) =>
      `<b>${money(v)} clean</b>, paid back in <b>${cur('BAL.biz.famPay') > 0 ? Math.ceil(v / cur('BAL.biz.famPay')) + ' days' : 'never'}</b> of its pay.`,
  },
  'BAL.biz.famPay': {
    sec: 'biz',
    label: 'Family business: clean pay a day',
    f: '$',
    what: 'Clean cash the family business brings in every night, with a little family bond.',
    how: 'Dollars a day, clean.',
    fx: (v) => `<b>${money(v)}</b> a day, ${money(v * 30)} a month, clean.`,
  },
  'BAL.biz.cutCh': bizCh('cutCh', "City's cut"),
  'BAL.biz.cutPerDistrict': {
    sec: 'biz',
    label: "City's cut: per district a day",
    f: '$',
    what: 'From its chapter on, every district the player has opened pays this much dirty cash a night, with nothing to buy.',
    how: 'Dollars a day per district.',
    fx: (v) => `<b>${money(v)}</b> a night per district: ${money(v * 5)} with five open.`,
  },
  'BAL.offshoreFee': {
    sec: 'wash',
    label: 'Offshore wire fee',
    f: '%',
    frac: true,
    what: 'From Chapter 11, dirty cash wired to the offshore account lands two nights later minus this share. It has to ride the stock market before it comes home clean, up to a weekly cap.',
    how: 'A fraction: 0.05 is 5%.',
    fx: (v) => `$10,000 wired lands as <b>${money(10000 - Math.round(10000 * v))}</b> to invest.`,
  },
  'BAL.missedDinner': {
    sec: 'home',
    label: 'Missed dinner bond loss',
    f: 'pts',
    what: 'Before the player has a bed at home, each night they skip family dinner lowers the family bond by half this much. The bond runs 0 to 100: under 25 there is a confrontation, and at 5 or lower (after three warnings at 30, 20 and 10, each at least 6 days apart) the family leaves.',
    how: 'Points per missed dinner; the bond drops by half of it. Halved again once the family knows what the player does.',
    fx: (v) =>
      v > 0
        ? `From a starting bond of 40, missed dinners alone take <b>${Math.ceil(30 / v)} nights</b> to reach a confrontation (under 25) and ${Math.ceil(70 / v)} to the leaving point (5). Not coming home at all costs 2 more a night.`
        : 'Missing dinner costs nothing.',
  },
  'BAL.heatAt.lotRaid': {
    sec: 'heat',
    label: 'Vacant lot raids',
    f: 'pts',
    what: 'Above this heat, each night there is a 35% chance cops pull a plant from the free vacant lot in the Flats (until Grow level 5).',
    how: 'Heat, 0 to 100. Higher means players can run hotter before this kicks in.',
    fx: (v) => `Starts at heat <b>${v}</b>: the <b>${heatBand(v)[1]}</b> tier.`,
  },
  'BAL.heatAt.family': {
    sec: 'heat',
    label: 'Family worry',
    f: 'pts',
    what: 'From this heat, detectives come by the house (a family moment) and every night the family bond drops by half a point for each 10 heat above it.',
    how: 'Heat, 0 to 100. Higher means players can run hotter before this kicks in.',
    fx: (v) => `Starts at heat <b>${v}</b>: the <b>${heatBand(v)[1]}</b> tier.`,
  },
  'BAL.heatAt.patrol': {
    sec: 'heat',
    label: 'Patrol called on a sale',
    f: 'pts',
    what: 'Above this heat, a sale with no cop in sight still sends a patrol to the area.',
    how: 'Heat, 0 to 100. Higher means players can run hotter before this kicks in.',
    fx: (v) => `Starts at heat <b>${v}</b>: the <b>${heatBand(v)[1]}</b> tier.`,
  },
  'BAL.heatAt.homeHot': {
    sec: 'heat',
    label: 'Dinner under a cloud',
    f: 'pts',
    what: 'Above this heat, family dinner restores less love (3 instead of 7), Jenn’s lines change and the loop advice says heat is holding you back.',
    how: 'Heat, 0 to 100. Higher means players can run hotter before this kicks in.',
    fx: (v) => `Starts at heat <b>${v}</b>: the <b>${heatBand(v)[1]}</b> tier.`,
  },
  'BAL.bustCapDays': {
    sec: 'law',
    label: 'Bust cap: days of income',
    f: 'days',
    what: 'The most one bust can take, counted in days of the player’s recent dirty income (street and crew sales, averaged over the last 7 days). Keeps a late bust from wiping out weeks of saving.',
    how: '0 turns the cap off. 3 means a bust never takes more than about 3 days of sales. Never below the minimum below.',
    fx: (v, cur) =>
      v > 0
        ? `Earning $1,500 a day, a bust takes at most <b>${money(Math.max(cur('BAL.bustCapMin'), 1500 * v))}</b>, however much the player carries.`
        : 'No cap: a bust always takes its full share.',
  },
  'BAL.bustCapMin': {
    sec: 'law',
    label: 'Bust cap: minimum',
    f: '$',
    what: 'The cap above never drops below this, so a player with little recent income still loses something real.',
    how: 'Dollars. Only used while the cap is on.',
    fx: (v) => `A bust can always take up to <b>${money(v)}</b> (if the share allows it).`,
  },
};
// Strain fields, the same for every strain. s is the strain id.
const TUNE_STRAIN_INFO = {
  seed: {
    label: 'Seed price',
    f: '$',
    what: 'What one seed costs in the shop. Grow level 7 takes 20% off and the Rosa crew perk 10%. Selling a seed back pays half.',
    how: 'Dollars per seed.',
  },
  base: {
    label: 'Street price',
    f: '$',
    what: 'Price of one bag before bonuses. Buyers, deliveries, regulars, bulk orders, crew sales and errands all start from it, then apply Hustler, haggling, district demand and perks.',
    how: 'Dollars per bag. The biggest money lever in the game.',
  },
  days: {
    label: 'Grow days',
    f: 'days',
    what: 'Days from planting to harvest (the plant must be watered each day). Grow level 4 takes a day off and each grow light another, never below 2.',
    how: 'Whole days.',
  },
};
// The one-line economics for a strain at the values in the boxes.
function strainFx(s, cur) {
  const seed = cur(`STRAINS.${s}.seed`),
    days = Math.max(2, cur(`STRAINS.${s}.days`));
  const H = TUNE_DEFAULTS.STRAINS[s];
  if (H.hard)
    return `Harvests about 3.5 raw ${H.raw === 'raw_leaf' ? 'leaves' : 'pods'} a plant every <b>${days} days</b> for a <b>${money(seed)}</b> seed. The raw crop is cooked at a lab bench into hard product, which is priced separately (not tunable here yet).`;
  const bags = s === 'kush' ? avg(cur('BAL.kushYield')) : 3.5,
    gross = bags * cur(`STRAINS.${s}.base`),
    net = gross - seed;
  return `One plant: <b>${money(seed)}</b> seed → about ${+bags.toFixed(2)} bags × ${money(cur(`STRAINS.${s}.base`))} = ${money(gross)} in ${days} days. <b>Profit ≈ ${money(net)}</b>, about <b>${money(net / days)} a day per pot</b> (before skills, fertilizer, haggling and pets).`;
}
const tuneInfo = (path) => {
  if (TUNE_INFO[path]) return TUNE_INFO[path];
  const m = /^STRAINS\.(\w+)\.(\w+)$/.exec(path);
  return m && TUNE_STRAIN_INFO[m[2]] ? { ...TUNE_STRAIN_INFO[m[2]], strain: m[1], field: m[2] } : null;
};

// Renders the balance editor into root. say(text, isError) reports results (defaults to a line in root).
function balanceEditor(root, say) {
  const C = window.Cloud;
  if (!(C && C.enabled && C.user && C.dev && C.dev.configGet)) {
    root.innerHTML =
      '<p class="k">Sign in with an admin Google account (on the live site or /dev/) to tune balance values.</p>';
    return;
  }
  const esc = (t) =>
    String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const st = { env: C.env === 'live' ? 'live' : 'dev', doc: null, log: [], stale: {} };
  const list = tuneList();
  const q = (s) => root.querySelector(s);
  const box = (path) => q(`[data-p="${path}"]`);
  say =
    say ||
    ((t, err) => {
      const el = q('.adm-say');
      el.textContent = t;
      el.classList.toggle('err', !!err);
    });
  const run = async (f) => {
    try {
      say(await f());
    } catch (e) {
      say(e.message || String(e), true);
    }
  };
  const show = (v) => (Array.isArray(v) ? v.join(', ') : String(v));
  // A box's text as a value: undefined when blank. Lists can be typed with or without brackets.
  const parse = (t) => {
    t = t.trim();
    if (t === '') return undefined;
    for (const s of [t, `[${t}]`])
      try {
        return JSON.parse(s);
      } catch (e) {}
    return t;
  };
  // A setting as it stands in the boxes: the typed value when it is usable, else the default.
  const cur = (path) => {
    const el = box(path),
      v = el ? parse(el.value) : undefined;
    return v !== undefined && !tuneProblem(path, v) ? v : tuneDefault(path);
  };
  const unit = (i) => (i.frac ? '' : { $: '$', x: '×' }[i.f] || '');
  const unitAfter = (i) => (i.frac ? 'fraction' : ({ $: '', x: '' }[i.f] ?? i.f));

  // Box values -> overrides map (only values that differ from the default). Throws listing bad boxes.
  const read = () => {
    const out = {},
      errs = [];
    for (const r of list) {
      const v = parse(box(r.path).value);
      if (v === undefined) continue;
      const why = tuneProblem(r.path, v);
      if (why) errs.push(`${r.path}: ${why}`);
      else if (JSON.stringify(v) !== JSON.stringify(r.def)) out[r.path] = v;
    }
    if (errs.length) throw new Error(errs.join('\n'));
    return out;
  };
  const fill = (ov) => {
    for (const el of root.querySelectorAll('[data-p]')) {
      const v = ov[el.dataset.p];
      el.value = v === undefined ? '' : JSON.stringify(v);
    }
    refresh();
  };
  // Re-draw every preview, mark changed and bad boxes, and list what differs from what is saved.
  function refresh() {
    const saved = (st.doc && st.doc.overrides) || {},
      edits = [];
    for (const el of root.querySelectorAll('[data-p]')) {
      const path = el.dataset.p,
        v = parse(el.value),
        why = v === undefined ? '' : tuneProblem(path, v),
        def = tuneDefault(path),
        on = v !== undefined && !why && JSON.stringify(v) !== JSON.stringify(def);
      el.classList.toggle('bad', !!why);
      const set = el.closest('.adm-set');
      if (set) set.classList.toggle('set', on);
      const note = root.querySelector(`[data-n="${path}"]`);
      if (note) {
        let t = `Default ${esc(show(def))}`;
        if (why) t = `<span class="bad">${esc(why)}</span>`;
        else if (on && typeof def === 'number' && def)
          t += ` → <b>${esc(show(v))}</b> (${v >= def ? '+' : ''}${Math.round((v / def - 1) * 100)}%)`;
        else if (on) t += ` → <b>${esc(show(v))}</b>`;
        const live = tuneSlot(path) && tuneSlot(path).o[tuneSlot(path).k];
        if (JSON.stringify(live) !== JSON.stringify(def)) t += ` · running now: ${esc(show(live))}`;
        note.innerHTML = t;
      }
      const was = saved[path];
      if (JSON.stringify(on ? v : undefined) !== JSON.stringify(was))
        edits.push(
          `${path.replace(/^BAL\./, '')} ${was === undefined ? 'default' : show(was)} → ${on ? show(v) : 'default'}`,
        );
    }
    for (const fx of root.querySelectorAll('[data-fx]')) {
      const p = fx.dataset.fx,
        m = /^STRAINS\.(\w+)$/.exec(p);
      try {
        fx.innerHTML = m ? strainFx(m[1], cur) : TUNE_INFO[p].fx(cur(p), cur);
      } catch (e) {
        fx.textContent = '';
      }
    }
    const sum = q('.adm-sum');
    if (sum)
      sum.innerHTML = edits.length
        ? `<b>${edits.length} unsaved change${edits.length === 1 ? '' : 's'}:</b> ${esc(edits.join(' · '))}`
        : 'No unsaved changes.';
  }

  // One setting as a card: name, box, what it does, how the number works, and a live preview.
  const input = (path, i) =>
    `<span class="adm-in">${unit(i) ? `<i>${unit(i)}</i>` : ''}<input data-p="${esc(path)}" inputmode="${i.list ? 'text' : 'decimal'}" autocomplete="off" placeholder="${esc(show(tuneDefault(path)))}">${unitAfter(i) ? `<i>${esc(unitAfter(i))}</i>` : ''}</span>`;
  const card = (r) => {
    const i = tuneInfo(r.path) || { label: r.path, what: '', how: '' };
    return `<div class="adm-set"><div class="adm-top"><div class="adm-name"><b>${esc(i.label)}</b><code>${esc(r.path)}</code></div>${input(r.path, i)}</div>
      ${i.what ? `<p class="adm-what">${esc(i.what)}</p>` : ''}${i.how ? `<p class="adm-how"><span>The number:</span> ${esc(i.how)}</p>` : ''}
      ${i.fx ? `<div class="adm-fx" data-fx="${esc(r.path)}"></div>` : ''}<div class="adm-def" data-n="${esc(r.path)}"></div></div>`;
  };
  const strainCard = (s, rows) =>
    `<div class="adm-set adm-strain"><div class="adm-name"><b>${esc(TUNE_DEFAULTS.STRAINS[s].name)}</b>${TUNE_DEFAULTS.STRAINS[s].hard ? '<span class="adm-tag">hard crop</span>' : ''}</div>
      <div class="adm-fields">${rows
        .map((r) => {
          const i = tuneInfo(r.path);
          return `<label class="adm-field"><span>${esc(i.label)}</span>${input(r.path, i)}<span class="adm-def" data-n="${esc(r.path)}"></span></label>`;
        })
        .join('')}</div><div class="adm-fx" data-fx="STRAINS.${esc(s)}"></div></div>`;

  function paint() {
    const applied = Object.keys(TUNE.applied).length,
      refused = Object.keys(TUNE.refused);
    const secs = TUNE_SECTIONS.map(([id, name, d]) => {
      const rows = list.filter((r) => (TUNE_INFO[r.path] || {}).sec === id);
      return rows.length
        ? `<section><h4>${esc(name)}</h4><p class="adm-sec k">${esc(d)}</p>${rows.map(card).join('')}</section>`
        : '';
    }).join('');
    const other = list.filter((r) => r.group === 'Balance' && !TUNE_INFO[r.path]);
    const strains = Object.keys(TUNE_DEFAULTS.STRAINS)
      .map((s) => [s, list.filter((r) => r.path.startsWith(`STRAINS.${s}.`))])
      .filter(([, rows]) => rows.length);
    root.innerHTML = `<div class="adm-bar"><label>Editing</label><select class="adm-env">${[
      ['dev', 'config/dev (staging)'],
      ['live', 'config/live (players!)'],
    ]
      .map(([v, l]) => `<option value="${v}"${v === st.env ? ' selected' : ''}>${l}</option>`)
      .join('')}</select>${st.env === 'live' ? '<button data-a="copy">Fill from dev</button>' : ''}</div>
    <div class="adm-head k">Loading…</div>
    <details class="adm-intro"><summary>How this page works</summary>
      <p><b>What this page does.</b> Every number here has a default in the game's code. Type a value to override it for everyone; leave a box blank to use the default. Each card says what the setting changes in the game, how the number works, and previews what your value means for a player.</p>
      <p><b>When it takes effect.</b> Players get a change the next time they load the game. Try it on <b>config/dev</b> (staging) first, then use <b>Fill from dev</b> on live. The small grey name on each card is the same path the sim's <code>--set</code> takes, so you can test a value in the sim before saving it.</p>
      <p class="k">This page loaded rev ${TUNE.rev} of config/${esc(C.env)} with ${applied} override${applied === 1 ? '' : 's'}${refused.length ? ', refused: ' + esc(refused.join(', ')) : ''}.</p></details>
    <div class="adm-rows">${secs}${other.length ? `<section><h4>Other</h4>${other.map(card).join('')}</section>` : ''}
      <section><h4>Strains</h4><p class="adm-sec k">Each crop's seed price, street price and grow time. The line under each one works out what a single pot earns at the values in the boxes.</p>
      <div class="adm-legend">${Object.values(TUNE_STRAIN_INFO)
        .map((i) => `<p><b>${esc(i.label)}:</b> ${esc(i.what)} ${esc(i.how)}</p>`)
        .join('')}</div>${strains.map(([s, rows]) => strainCard(s, rows)).join('')}</section></div>
    <div class="adm-savebar"><div class="adm-sum k"></div>
    <div class="adm-bar"><input class="adm-note" placeholder="What and why, e.g. kush 35 to 40 per sim sweep"><button data-a="save" class="${st.env === 'live' ? 'live' : ''}">Save to config/${st.env}</button><button data-a="clear">Clear all boxes</button></div>
    <div class="adm-say k"></div></div>
    <div class="adm-hist"><h4>History</h4><p class="adm-sec k">Load an old revision into the boxes, then Save to roll back to it.</p><div class="adm-log k">Loading…</div></div>`;
    q('.adm-env').onchange = (e) => {
      st.env = e.target.value;
      paint();
    };
    root.oninput = (e) => {
      if (e.target.dataset && e.target.dataset.p) refresh();
    };
    refresh();
    load().catch((e) => {
      q('.adm-head').textContent = e.message;
    });
  }

  async function load() {
    st.doc = await C.dev.configGet(st.env);
    const ov = st.doc.overrides || {},
      known = new Set(list.map((r) => r.path)),
      stale = Object.keys(ov).filter((k) => !known.has(k));
    st.stale = Object.fromEntries(stale.map((k) => [k, ov[k]]));
    q('.adm-head').innerHTML =
      `config/${st.env}: rev ${st.doc.rev || 0}${st.doc.by ? ' by ' + esc(st.doc.by) : ''}${st.doc.note ? ' · ' + esc(st.doc.note) : ''}` +
      (stale.length
        ? `<br><span class="bad">Not in this build (kept, but ignored): ${esc(stale.join(', '))}</span>`
        : '');
    fill(ov);
    try {
      st.log = await C.dev.configLog(st.env);
      q('.adm-log').innerHTML = st.log.length
        ? st.log
            .map(
              (x, i) =>
                `<div class="adm-row"><span class="adm-grow"><b>rev ${x.rev}</b> ${esc(x.by || '')}${x.note ? ': ' + esc(x.note) : ''}<br><span class="k">${esc((x.changed || []).join(', ') || 'no changes listed')}</span></span><button data-a="rev:${i}">Load</button></div>`,
            )
            .join('')
        : 'No changes yet.';
    } catch (e) {
      q('.adm-log').textContent = e.message;
    }
  }

  const acts = {
    clear: () => (fill({}), say('Cleared. Save to go back to the defaults.')),
    copy: () =>
      run(async () => {
        const d = await C.dev.configGet('dev');
        fill(d.overrides || {});
        return `Filled with config/dev rev ${d.rev || 0}. Check it, then Save to push it to live.`;
      }),
    rev: (i) =>
      run(() => {
        const x = st.log[+i];
        fill(x.overrides || {});
        q('.adm-note').value = 'Roll back to rev ' + x.rev;
        return `Loaded rev ${x.rev} into the boxes. Save to make it current.`;
      }),
    save: () =>
      run(async () => {
        const ov = { ...st.stale, ...read() },
          old = (st.doc && st.doc.overrides) || {};
        const changed = [...new Set([...Object.keys(ov), ...Object.keys(old)])].filter(
          (k) => JSON.stringify(ov[k]) !== JSON.stringify(old[k]),
        );
        if (!changed.length) return 'Nothing changed.';
        const rev = ((st.doc && st.doc.rev) || 0) + 1;
        await C.dev.configPut(st.env, ov, rev, q('.adm-note').value, changed);
        q('.adm-note').value = '';
        await load();
        return `Saved config/${st.env} rev ${rev}: ${changed.join(', ')}. Reload to play with it.`;
      }),
  };
  root.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    const [k, arg] = b.dataset.a.split(':');
    if (acts[k]) acts[k](arg);
  };
  paint();
}

// The full-screen page. Keys typed in it never reach the game.
function adminOpen() {
  if ($('adminPage')) return;
  const p = document.createElement('div');
  p.id = 'adminPage';
  p.className = 'night';
  p.innerHTML = `<header><b>Admin</b><span>Balance settings</span><button data-close>Close</button></header><main></main>`;
  for (const t of ['keydown', 'keyup', 'keypress']) p.addEventListener(t, (e) => e.stopPropagation());
  p.querySelector('[data-close]').onclick = () => p.remove();
  document.body.appendChild(p);
  balanceEditor(p.querySelector('main'));
}
