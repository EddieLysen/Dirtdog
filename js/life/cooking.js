'use strict';
// ---------- cooking ----------
ITEMS.groceries = {
  name: 'Groceries',
  type: 'food',
  desc: 'Eggs, tortillas, veggies, spices. Cook with it on a stove, or eat it raw for a little energy.',
  energy: 5,
  p: 0,
};
const MEALS = {
  meal_grill: { name: 'Grilled fish', energy: 40, desc: 'Simple and good. +40 energy.', need: { fish: 1 } },
  meal_tacos: {
    name: 'Fish tacos',
    energy: 50,
    buff: 'hustle',
    bm: 1.15,
    desc: '+50 energy and +15% Hustler XP for the rest of the day.',
    need: { fish: 1, groceries: 1 },
  },
  meal_boil: {
    name: 'Seafood boil',
    energy: 70,
    buff: 'fish',
    bm: 1.2,
    desc: '+70 energy and +20% Angler XP for the rest of the day.',
    need: { shell: 1, groceries: 1 },
  },
  meal_stew: {
    name: "Fisherman's stew",
    energy: 60,
    buff: 'grow',
    bm: 1.15,
    desc: '+60 energy and +15% Grower XP for the rest of the day.',
    need: { fish: 1, groceries: 2 },
  },
  meal_bar: {
    name: 'Trail bars',
    energy: 30,
    desc: 'Pocket food. +30 energy.',
    need: { groceries: 2 },
    make: 2,
  },
};
for (const k in MEALS)
  ITEMS[k] = {
    name: MEALS[k].name,
    type: 'food',
    desc: MEALS[k].desc + ' Hold it and press E to eat.',
    energy: MEALS[k].energy,
    buff: MEALS[k].buff,
    bm: MEALS[k].bm,
    p: 0,
  };
FURN.f_stove = { name: 'Kitchen stove', c: 250, cf: 1, w: 1, h: 1, d: 'Cook meals from fish and groceries.' };
ITEMS.f_stove = {
  name: 'Kitchen stove',
  type: 'furn',
  desc: 'Cook meals from fish and groceries. Comfort +1. Hold it inside a place you own and press E to place it.',
  p: 0,
};
const SHELL0 = 0;
const SHELL = ['crab', 'lobster', 'crayfish'];
const fishIds = () => S.inv.filter((s) => s && s.id.startsWith('fish_')).map((s) => s.id);
function mealCan(m) {
  const n = MEALS[m].need;
  if (n.groceries && countItem('groceries') < n.groceries) return false;
  if (n.fish && !fishIds().length) return false;
  if (n.shell && !SHELL.some((id) => countItem(id))) return false;
  return true;
}
// How many times you could cook this dish with what you carry.
function mealSets(m) {
  const n = MEALS[m].need;
  let c = 99;
  if (n.groceries) c = Math.min(c, Math.floor(countItem('groceries') / n.groceries));
  if (n.fish)
    c = Math.min(
      c,
      fishIds().reduce((a, id) => a + countItem(id), 0),
    );
  if (n.shell)
    c = Math.min(
      c,
      SHELL.reduce((a, id) => a + countItem(id), 0),
    );
  return c === 99 ? 0 : c;
}
const COOK_BATCH = 5;
function cookMenu() {
  const acts = [];
  const t = hr(),
    atHome = S.scene === 'home' || (S.scene === 'mansion' && S.flags.movedIn);
  const rows = Object.keys(MEALS)
    .map((k) => {
      const M = MEALS[k],
        can = mealCan(k);
      const sets = Math.min(COOK_BATCH, mealSets(k));
      acts.push(() => cookIt(k, 1));
      if (sets > 1) acts.push(() => cookIt(k, sets));
      const need = [
        M.need.fish ? 'any fish' : '',
        M.need.shell ? 'crab, lobster or crayfish' : '',
        M.need.groceries ? `${M.need.groceries} groceries` : '',
      ]
        .filter(Boolean)
        .join(' + ');
      return `<div class="item"><img class="ic" src="${icon(k)}" alt=""><div><b>${M.name}</b><br><span class="k">${M.desc} Needs ${need}.</span></div><span style="display:flex;gap:4px">${sets > 1 ? `<button class="mini" data-a="${acts.length - 2}">Cook</button><button class="mini" data-a="${acts.length - 1}">Cook ×${sets}</button>` : `<button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>Cook</button>`}</span></div>`;
    })
    .join('');
  let fam = '';
  if (atHome) {
    const can =
      countItem('groceries') >= 3 && fishIds().length && S.home.dinner !== S.day && t >= 17 && t < 21;
    acts.push(() => {
      if (!countItem('groceries')) return;
      removeItem('groceries', 3);
      removeItem(fishIds()[0], 1);
      cookGame('dinner', 'Cook family dinner', (st, sc) => {
        {
          S.home.dinner = S.day;
          S.home.dinners = (S.home.dinners || 0) + 1;
          S.energy = 100;
          S.min = Math.max(S.min, 19 * 60);
          loveUp(sc >= 0.5 ? 11 : 8);
          S.stats.cooked = (S.stats.cooked || 0) + 1;
          openModal(
            'You cooked dinner',
            `<p class="cgq">${starStr(st)}</p><p style="font-size:18px">${sc >= 0.5 ? 'Jenn takes one bite and points her\u2063 fork at you. "Okay. Who are you and what did you do with my husband\u2061?"' : "It's a little burnt. Nathan says it's the best thing he's ever eaten anyway."}</p><p class="k">Family bond up a lot. Energy full.</p>`,
            [closeBtn],
          );
        }
      });
    });
    fam = `<div class="item"><div><b>Cook family dinner</b><br><span class="k">3 groceries + any fish, at home, 5pm–9pm. Counts as dinner, and the family bond goes up even more than going out.</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>Cook</button></div>`;
  }
  openModal(
    'Stove',
    `<p class="k">Each dish is three quick steps: chop on the beat, stop the heat in the green, and season from memory. 4 stars makes an extra portion, 5 stars makes the gold version. Cook a batch of up to 5 and one game sets them all. Groceries are $8 at Boone's (or delivered by phone).</p>${fam}${rows}`,
    [closeBtn],
    acts,
  );
}
function cookIt(k, sets = 1) {
  sets = Math.min(sets, mealSets(k));
  if (sets < 1) return;
  const M = MEALS[k];
  for (let i = 0; i < sets; i++) {
    if (M.need.groceries) removeItem('groceries', M.need.groceries);
    if (M.need.fish) removeItem(fishIds()[0], 1);
    if (M.need.shell)
      removeItem(
        SHELL.find((x) => countItem(x)),
        1,
      );
  }
  cookGame(k, sets > 1 ? `Cooking ${sets}× ${M.name}` : `Cooking ${M.name}`, (st) => {
    const r = mealResult(k, st, sets);
    giveItem(r.id, r.n);
    S.stats.cooked = (S.stats.cooked || 0) + r.n;
    gainXP('fish', 2 * sets * st);
    openModal(
      st === 5 ? 'Gold dish!' : 'Done',
      `<p class="cgq">${starStr(st)}</p><p>You made <b>${r.n} ${ITEMS[r.id].name}</b>.</p><p class="k">${st === 5 ? 'Gold: more energy and a stronger buff.' : st === 4 ? 'An extra portion for a clean cook. Hit all three steps for gold.' : 'Hit the beat, the green and the recipe for 4+ stars.'}</p>`,
      [{ l: 'Back to the stove', f: cookMenu }, closeBtn],
    );
  });
}
const stoveHere = () =>
  S.scene === 'home' ||
  (INTERIORS[S.scene] && decorOf(S.scene).some((o) => o.id === 'f_stove')) ||
  S.scene === 'apt' ||
  S.scene === 'mansion' ||
  S.scene === 'cabin';
