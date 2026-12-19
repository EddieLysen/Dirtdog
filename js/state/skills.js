'use strict';
// ---------- skills ----------
const rawLvl = (k) => {
  const x = S.xp[k] || 0;
  let l = 0;
  while (l < 10 && x >= XPL[l + 1]) l++;
  return l;
};
const CAPS = [
  [5, 1, 1],
  [7, 3, 3],
  [9, 5, 5],
];
function capOf(k) {
  const l = rawLvl(k);
  for (const [L, o, ch] of CAPS) {
    if (l >= L) {
      const miss = Object.keys(SKILLS).filter(
        (j) => j !== k && rawLvl(j) < o && !(j === 'chem' && !unl('white')),
      );
      if (miss.length || S.story.ch < ch) {
        const lg = (S.legacyLv && S.legacyLv[k]) || 0;
        if (lg >= l) return null;
        return { at: Math.max(L - 1, lg), need: o, ch, miss };
      }
    }
  }
  return null;
}
const lvl = (k) => {
  const c = capOf(k);
  return c ? c.at : rawLvl(k);
};
const capTxt = (k) => {
  const c = capOf(k);
  if (!c) return '';
  return `Capped at Lv ${c.at}. To go higher: ${c.miss.length ? c.miss.map((j) => SKILLS[j].name).join(', ') + ` to Lv ${c.need}` : ''}${c.miss.length && S.story.ch < c.ch ? ', and ' : ''}${S.story.ch < c.ch ? `reach Chapter ${c.ch + 1}` : ''}.`;
};
function gainXP(k, n) {
  if (S.flags && S.flags.ending === 'vanish') n = Math.round(n * 1.25);
  n = Math.round(n * (1 + trFx('xp_' + k) + trFx('xp')));
  if (hasT('drawing')) n = Math.round(n * 1.1);
  if (typeof petFx === 'function') n = Math.round(n * (1 + petFx('xp_' + k)));
  if (typeof buffMult === 'function') n = Math.round(n * buffMult(k));
  if (S.restedFor && S.restedFor === S.day) n = Math.round(n * 1.1);
  const rb = rawLvl(k);
  const b = lvl(k);
  setTimeout(() => {
    if (rawLvl(k) > rb && lvl(k) === b && capOf(k))
      toast(
        `${SKILLS[k].name} XP is banked, but the skill is ${capTxt(k).replace('Capped', 'capped')}`,
        'bad',
      );
  }, 0);
  S.xp[k] = (S.xp[k] || 0) + n;
  const a = lvl(k);
  if (a > b) {
    toast(`${SKILLS[k].name} reached level ${a}!`, 'lvl');
    if (typeof celLevel === 'function') celLevel(k, a, b);
  }
}
const growDays = (st) => Math.max(2, STRAINS[st].days - (lvl('grow') >= 4 ? 1 : 0) - (S.gear.lights || 0));
const yieldBonus = () =>
  (lvl('grow') >= 10 ? 1 : 0) +
  (hasT('t_ribbon') ? 1 : 0) +
  (lvl('grow') >= 2 ? 1 : 0) +
  (lvl('grow') >= 6 ? 1 : 0) +
  (lvl('grow') >= 9 ? 1 : 0) +
  (S.gear.pots || 0) +
  (hasT('t_gloves') ? 1 : 0);
// Sale bonuses stack, but past 3x each extra point only counts half.
const PRICE_SOFT = 3;
const priceSoft = (m) => (m > PRICE_SOFT ? PRICE_SOFT + (m - PRICE_SOFT) / 2 : m);
const priceMult = () => priceSoft(priceRaw());
// From chapter 8 on, product sells for a little more (BAL.lateSaleBonus).
const lateSale = () => (S.story.ch >= 7 ? BAL.lateSaleBonus : 0);
const priceRaw = () =>
  frenzyMult() *
  (1 + petFx('price')) *
  (1 + trFx('price') + lateSale() + wearFx('price')) *
  (typeof festToday === 'function' && festToday() && festToday().n === 'Boardwalk Festival' ? 1.2 : 1) *
  (hasT('t_signet') ? 1.1 : 1) *
  (1 + rankIdx() * 0.08) *
  (1 + lvl('hustle') * 0.05) *
  (1 + dripBonus()) *
  (hasT('t_grill') ? 1.1 : 1) *
  (hasT('t_ring') ? 1.05 : 1);
const addRep = (n) => {
  S.rep += n * (hasT('t_ring') ? 1.25 : 1) * (lvl('hustle') >= 10 ? 1.5 : 1);
};
const seedMult = () => (lvl('grow') >= 7 ? 0.8 : 1) * (cstPerk('rosa') ? 0.9 : 1);
const strainOK = (k) => k === 'kush' || unl(k);
function rankIdx() {
  let i = 0;
  RANKS.forEach((r, k) => {
    if (S.rep >= r[0]) i = k;
  });
  return i;
}
