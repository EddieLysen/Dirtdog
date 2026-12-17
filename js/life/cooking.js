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
function cookMenu() {
  const acts = [];
  const t = hr(),
    atHome = S.scene === 'home' || (S.scene === 'mansion' && S.flags.movedIn);
  const rows = Object.keys(MEALS)
    .map((k) => {
      const M = MEALS[k],
        can = mealCan(k);
      acts.push(() => cookIt(k));
      const need = [
        M.need.fish ? 'any fish' : '',
        M.need.shell ? 'crab, lobster or crayfish' : '',
        M.need.groceries ? `${M.need.groceries} groceries` : '',
      ]
        .filter(Boolean)
        .join(' + ');
      return `<div class="item"><img class="ic" src="${icon(k)}" alt=""><div><b>${M.name}</b><br><span class="k">${M.desc} Needs ${need}.</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>Cook</button></div>`;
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
      holdGame(
        {
          noChem: true,
          title: 'Cook family dinner',
          text: 'Keep the pan at the right heat. Nathan is "helping."',
          dur: 6,
          w: 0.3,
        },
        (sc) => {
          S.home.dinner = S.day;
          S.home.dinners = (S.home.dinners || 0) + 1;
          S.energy = 100;
          S.min = Math.max(S.min, 19 * 60);
          loveUp(sc >= 0.5 ? 11 : 8);
          S.stats.cooked = (S.stats.cooked || 0) + 1;
          openModal(
            'You cooked dinner',
            `<p style="font-size:18px">${sc >= 0.5 ? 'Jenn takes one bite and points her fork at you. "Okay. Who are you and what did you do with my husband?"' : "It's a little burnt. Nathan says it's the best thing he's ever eaten anyway."}</p><p class="k">Family bond up a lot. Energy full.</p>`,
            [closeBtn],
          );
        },
      );
    });
    fam = `<div class="item"><div><b>Cook family dinner</b><br><span class="k">3 groceries + any fish, at home, 5pm–9pm. Counts as dinner, and the family bond goes up even more than going out.</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>Cook</button></div>`;
  }
  openModal(
    'Stove',
    `<p class="k">Each dish is a short heat game. A perfect cook makes an extra portion. Groceries are $8 at Boone's (or delivered by phone).</p>${fam}${rows}`,
    [closeBtn],
    acts,
  );
}
function cookIt(k) {
  if (!mealCan(k)) return;
  const M = MEALS[k];
  if (M.need.groceries) removeItem('groceries', M.need.groceries);
  if (M.need.fish) removeItem(fishIds()[0], 1);
  if (M.need.shell) {
    const id = SHELL.find((x) => countItem(x));
    removeItem(id, 1);
  }
  holdGame(
    {
      noChem: true,
      title: `Cooking ${M.name}`,
      text: 'Keep it in the green. Too hot burns it, too cold and it never comes together.',
      dur: 5,
      w: 0.28,
    },
    (sc) => {
      const n = (M.make || 1) + (sc >= 0.7 ? 1 : 0);
      giveItem(k, n);
      S.stats.cooked = (S.stats.cooked || 0) + n;
      toast(`${sc >= 0.7 ? 'Perfect! ' : ''}Made ${n} ${M.name}.`, 'good');
      cookMenu();
    },
  );
}
const stoveHere = () =>
  S.scene === 'home' ||
  (INTERIORS[S.scene] && decorOf(S.scene).some((o) => o.id === 'f_stove')) ||
  S.scene === 'apt' ||
  S.scene === 'mansion' ||
  S.scene === 'cabin';
