'use strict';
// ---------- THE CENTRAL LOOP ----------
// Earn → invest → produce more → build your name and your people → unlock more → face more.
// This file is the connective tissue that makes every activity feed that loop:
//  1. the advisor names your current bottleneck and how to fix it;
//  2. every path builds your name (rep), not only the street;
//  3. how things are at home changes tomorrow;
//  4. a cooked meal can go to your crew, your family table or the stall.
// Save: S.repCap { day, src: n }, S.rest { day, k: 'good'|'bad' } (the one rested state); crew carry `fed` (day).

// ---- 2. rep from every path, with a daily cap per source so the street stays the fast lane ----
const REP_SRC = {
  fish: 'fishing',
  jobs: 'jobs',
  home: 'home',
  biz: 'business',
  cook: 'cooking',
  crew: 'runners',
};
function earnRep(src, n, cap) {
  if (BAL.repCaps[src] !== undefined) cap = BAL.repCaps[src]; // admin-tunable; the caller's cap is the old default
  if (!S || n <= 0) return 0;
  // late game: side paths give more and cap higher (BAL.repLate); runners keep their own rate
  if (src !== 'crew' && S.story.ch + 1 >= BAL.repLate.ch && BAL.repLate.mult !== 1) {
    n = Math.round(n * BAL.repLate.mult);
    cap = Math.round(cap * BAL.repLate.mult);
  }
  if (!S.repCap || S.repCap.day !== S.day) S.repCap = { day: S.day };
  const had = S.repCap[src] || 0,
    give = Math.max(0, Math.min(n, cap - had));
  if (!give) return 0;
  S.repCap[src] = had + give;
  addRep(give);
  if (S.dlog) {
    S.dlog.rep = S.dlog.rep || {};
    S.dlog.rep[src] = (S.dlog.rep[src] || 0) + give;
  }
  return give;
}
const repLine = (rep) => {
  const ks = Object.keys(rep || {}).filter((k) => rep[k]);
  return ks.length
    ? `Your name grew off the street: ${ks.map((k) => `${REP_SRC[k]} +${rep[k]}`).join(', ')} rep.`
    : '';
};

// ---- 3. home matters tomorrow ----
// One rested state for the day, decided by where and how you slept (`where` is what endDay() was given):
//  - Rested: you slept in a place of your own (the family home, your motel room, a property you own) and
//    either that place has REST_COMFORT comfort or the family bond is REST_GOOD or better.
//    +10% XP and 15% lower energy costs all day.
//  - Rough night: you passed out, or the family bond is under REST_BAD. 15% higher energy costs all day.
const REST_GOOD = 60,
  REST_BAD = 25,
  REST_COMFORT = 10,
  REST_XP = 1.1;
const bondCounts = () => !!(S.home && S.flags.metFamily && !flAway());
onMorning((where) => restNight(where), 60);
// Called as a new day starts.
function restNight(where) {
  S.rest = null;
  const love = bondCounts() ? S.home.love : null;
  if (where === 'passout' || (love !== null && love < REST_BAD)) S.rest = { day: S.day, k: 'bad' };
  else if (decorOK(where) && (comfortOf(where) >= REST_COMFORT || (love !== null && love >= REST_GOOD)))
    S.rest = { day: S.day, k: 'good' };
  if (S.rest) {
    const good = S.rest.k === 'good';
    setTimeout(
      () =>
        toast(
          good
            ? 'Rested: +10% XP and everything costs 15% less energy today.'
            : 'Rough night: everything costs 15% more energy today.',
          good ? 'good' : 'bad',
        ),
      1600,
    );
  }
}
const restK = () => (S.rest && S.rest.day === S.day ? S.rest.k : null);
const restCost = (n) => n * (restK() === 'good' ? 0.85 : restK() === 'bad' ? 1.15 : 1);
const restLine = () =>
  restK() === 'good'
    ? '<b style="color:var(--green)">Rested.</b> +10% XP and everything costs 15% less energy today.'
    : restK() === 'bad'
      ? '<b style="color:var(--red)">Rough night.</b> Everything costs 15% more energy today. Sleep in your own bed, and be home for dinner.'
      : '';

// ---- 4. a cooked meal has somewhere to go ----
const mealIds = () => Object.keys(MEALS).filter((k) => countItem(k) > 0);
// the best meal you carry (most energy)
const bestMeal = () => mealIds().sort((a, b) => MEALS[b].energy - MEALS[a].energy)[0] || null;
// What a meal is worth on the stall shelf (clean): by how filling it is.
const mealPrice = (id) => Math.round((MEALS[id].energy * 1.2 * (1 + 0.3 * S.story.ch)) / 5) * 5;
function feedCrew(c) {
  const id = bestMeal();
  if (!id) return toast('Cook something first: fish and groceries on a stove or grill.', 'bad');
  if (c.fed === S.day) return toast(`${c.name} already ate today.`);
  removeItem(id, 1);
  c.fed = S.day;
  c.loyal = Math.min(100, c.loyal + 8);
  earnRep('cook', 1, 3);
  toast(
    `${c.name} gets ${MEALS[id].name.toLowerCase()}. Loyalty up${c.role === 'runner' ? ', and a fed runner moves 2 more tonight' : ''}.`,
    'good',
  );
}
// Family dinner: bringing what you cooked counts for more.
function dinnerMeal() {
  const id = bestMeal();
  if (!id) return '';
  removeItem(id, 1);
  loveUp(3);
  earnRep('cook', 1, 3);
  return ` You brought ${MEALS[id].name.toLowerCase()} you cooked yourself. Nathan had seconds.`;
}

// ---- a slow day ----
// Nothing ready to pick and nothing in your pockets to sell: say what else pays today.
const slowDay = () => !!S && S.day >= 2 && productTotal() < 1 && readyPlants() < 1;
function slowDayWays() {
  const w = ['a job from the board by the park'];
  if (laborOpen()) w.push(`day labor on your phone (P, then Errands): ${fmt(laborPay())} clean for 4 hours`);
  if (hasRod()) w.push('fishing off the pier: Sterling buys the catch for clean cash');
  else if (S.story.ch >= 1)
    w.push('a $25 rod from Sterling at the end of the pier, then fish for clean cash');
  return w;
}
onMorning(() => slowDayNote(), 70);
// One note each slow morning (called when a day starts).
function slowDayNote() {
  if (!slowDay() || S.flags.slowNote === S.day) return;
  S.flags.slowNote = S.day;
  setTimeout(() => toast(`Nothing to pick today. Ways to earn: ${slowDayWays().join(' · ')}.`, 'good'), 4200);
}

// ---- 1. the advisor ----
// Rough number of units you can move by hand in a day at your rank.
const sellCapacity = () => 6 + 4 * rankIdx() + (lvl('hustle') >= 5 ? 6 : 0);
function stockEverywhere() {
  let n = productTotal();
  for (const k in S.chests || {})
    for (const s of S.chests[k] || []) if (s && (s.id.startsWith('bag_') || s.id.startsWith('hd_'))) n += s.n;
  return n;
}
function emptyPots() {
  let n = 0;
  for (let i = 0; i < S.potsOwned; i++) if (!S.plants.alley[i]) n++;
  return n;
}
// The first rule that applies wins. Each one names the limit and the way through it.
function loopAdvice() {
  const cash = S.dirty + S.clean,
    rk = rankIdx();
  if (S.heat >= BAL.heatAt.homeHot)
    return {
      t: 'Heat is holding you back',
      d: 'Every sale now is a risk. Lie low until it drops, sell in a different district, or put a lookout on your crew.',
    };
  if (S.courtDebt > 0 && cash < 300)
    return {
      t: 'The court has you squeezed',
      d: 'Day labor in Errands pays clean, and the court leaves you $150 a day to work with.',
    };
  if (bondCounts() && S.home.love < REST_BAD)
    return {
      t: 'Home is slipping',
      d: 'You sleep badly and everything costs more energy. Be home for dinner (5pm to 9pm) a few nights running.',
    };
  const capped = Object.keys(SKILLS).find((k) => capOf(k) && lvl(k) >= capOf(k) && rawLvl(k) > lvl(k));
  if (capped)
    return {
      t: `${SKILLS[capped].name} is capped`,
      d: `You're banking XP you can't use. Your other skills have to catch up first: see Journal → Skills for which ones.`,
    };
  if (S.dirty > 3000 && S.dirty > S.clean * 6)
    return {
      t: 'Dirty cash is piling up',
      d: `You have ${fmt(S.dirty)} you can't spend on property. Wash it: the Tidewater cage, Jeret's Laundry (and its upgrades)${bizOpen(BAL.biz.washCh) ? ', the car wash in Businesses' : ''}.`,
    };
  if (stockEverywhere() > sellCapacity() * 2)
    return {
      t: "You're growing more than you can sell",
      d: `${stockEverywhere()} units are sitting. ${S.crew && S.crew.some((c) => c.role === 'runner') ? '' : 'Hire a runner to sell from a stash. '}Sell in a second district so prices don't flood${bizOpen(BAL.biz.stallCh) ? ', or stock the Boardwalk stall' : ''}.`,
    };
  if (emptyPots() >= Math.max(1, Math.ceil(S.potsOwned / 2)) && S.day > 1)
    return {
      t: 'Empty pots earn nothing',
      d: `${emptyPots()} of your alley pots are empty. Seeds are at Boone's.`,
    };
  if (slowDay())
    return {
      t: 'A slow day',
      d: `Nothing to pick or sell today. Ways to earn: ${slowDayWays().join(' · ')}.`,
    };
  if (!stockEverywhere() && !readyPlants() && S.day > 3 && stt('sold') > 10)
    return {
      t: "You're selling out",
      d: `Buyers are there and you have nothing to hand them. More pots from Boone's, a property with grow space, or a grower on your crew.`,
    };
  const up =
    typeof goalTargets === 'function' && goalTargets().find((g) => g.k === 'gear' && goalMoney(g) >= g.cost);
  if (up)
    return {
      t: 'You can afford an upgrade',
      d: `${up.name} is ${fmt(up.cost)} at Logan's Pawn. Tools pay for themselves.`,
    };
  if (S.crew && S.crew.length < crewMax() && rk >= 1 && S.dirty > 800)
    return {
      t: 'Room on your crew',
      d: `You can run ${crewMax()} and have ${S.crew.length}. More hands means more done while you sleep (Crew app).`,
    };
  const nx = RANKS[rk + 1];
  if (nx)
    return {
      t: `${nx[0] - Math.floor(S.rep)} rep to ${nx[1]}`,
      d: 'Your next rank raises prices and crew size. Sales build it fastest; fishing, board jobs, cooking for people, your businesses and being there at home all build it too.',
    };
  return { t: 'The city is yours', d: 'Nothing is holding you back. Keep it that way.' };
}
const adviceHtml = () => {
  const a = loopAdvice();
  return `<div class="item advice"><div style="flex:1"><span class="lbl" style="color:var(--amber)">What's holding you back</span><br><b>${a.t}</b><br><span class="k">${a.d}</span></div></div>`;
};
