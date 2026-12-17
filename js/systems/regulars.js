'use strict';
// Regulars: buyers who come back and remember you. Each district has a handful of named
// regulars. Deals build trust (better prices, tips at the top); haggling and walking off,
// or an overdose on your product, burns them until you make it right.
const REG_NAMES = {
  down: ['Lefty Ray', 'Mrs. Pham', 'Tommy Two-Shoes', 'Dee Dee', 'Professor Flint', 'Big Gus'],
  flats: ['Shorty', 'Marisa', 'Old Man Briggs', 'Kiki', 'Duck', 'Hector Jr.'],
  harbor: ['Salty Pete', 'Nadia', 'Cranes', 'Little Bo', 'Marco', 'Fishhook'],
  hill: ['Chad Worthington', 'Ms. Delacroix', 'Trip', 'Bunny', 'Dr. Vance', 'Sloane'],
  canyon: ['Ranger Dave', 'Moonbeam', 'Hank', 'Juniper'],
  rail: ['Sparks', 'Rusty', 'Boxcar Bill', 'Wren'],
  board: ['Skate Mike', 'Coco', 'Neon Nancy', 'Pier Paul', 'Lulu'],
  mesa: ['Dusty', 'Cactus Jack', 'Rae'],
  bay: ['Trevor Ashcombe III', 'Pippa', 'Commodore Banks', 'Gigi'],
};
const REG_MAX_TRUST = 5;
const regTrust = (r) => Math.min(REG_MAX_TRUST, Math.floor(r.deals / 3));
function regPick(dist) {
  const names = REG_NAMES[dist];
  if (!names) return null;
  S.regs = S.regs || {};
  const onMap = new Set(npcs.filter((n) => n.reg).map((n) => n.reg));
  const ids = names.map((_, i) => dist + '_' + i).filter((id) => !onMap.has(id));
  if (!ids.length) return null;
  // people you already know come back more often
  const known = ids.filter((id) => S.regs[id] && !S.regs[id].gone);
  const id = known.length && rnd() < 0.65 ? pick(known) : pick(ids);
  if (S.regs[id] && S.regs[id].gone) return null;
  if (!S.regs[id])
    S.regs[id] = {
      name: names[+id.split('_')[1]],
      dist,
      look: randLook(false),
      deals: 0,
      burned: false,
      met: S.day,
    };
  return id;
}
// spawnBuyer calls this with the buyer it just made; about 45% of buyers are regulars.
function regAssign(n) {
  if (rnd() > 0.45) return;
  const id = regPick(n.dist);
  if (!id) return;
  const r = S.regs[id];
  n.reg = id;
  n.look = r.look;
  n.undercover = false;
  n.price = Math.round(n.price * (1 + 0.04 * regTrust(r)));
}
function regGreeting(n) {
  const r = S.regs[n.reg],
    t = regTrust(r);
  if (r.burned)
    return r.burned === 'od'
      ? '"You almost killed me. You know that?"'
      : '"You again? You wasted my time last time."';
  if (!r.deals) return '"Never seen you before. You holding?"';
  return [
    '"Hey, it\'s you. Good."',
    '"Back again. You\'re reliable, I like that."',
    '"My guy! The usual?"',
    '"Wouldn\'t buy from anybody else, honestly."',
    '"Family discount, right? Kidding. Mostly."',
    '"There he is. Best on the block."',
  ][t];
}
function regTitle(n) {
  const r = S.regs[n.reg];
  if (!r) return '';
  const t = regTrust(r);
  return `${r.name}${r.deals ? ` · regular ${'★'.repeat(t)}${'☆'.repeat(REG_MAX_TRUST - t)}` : ''}`;
}
function regBurnedMenu(n) {
  const r = S.regs[n.reg],
    cost = r.burned === 'od' ? 500 : 100;
  openModal(
    r.name,
    `<p style="font-size:18px">${regGreeting(n)}</p><p class="k">${r.name} won't buy from you until you make it right.</p>`,
    [
      {
        l: `Make it right (${fmt(cost)})`,
        dis: S.dirty + S.clean < cost,
        f: () => {
          pay(cost);
          r.burned = false;
          r.deals = Math.max(0, r.deals - 3);
          if (cost > 100) addKarma(2);
          toast(`${r.name} takes the money and nods. "We're square."`, 'good');
          buyerMenu(n);
        },
      },
      { l: 'Walk away', f: closeModal },
    ],
  );
}
function regDeal(n, q) {
  const r = n.reg && S.regs[n.reg];
  if (!r) return;
  const t0 = regTrust(r);
  r.deals += q;
  r.last = S.day;
  const t1 = regTrust(r);
  if (t1 > t0)
    setTimeout(
      () =>
        toast(
          `${r.name} trusts you more: ${'★'.repeat(t1)}. They pay ${t1 * 4}% more now.${t1 === REG_MAX_TRUST ? ' Top tier: they tip.' : ''}`,
          'lvl',
        ),
      500,
    );
  if (t1 === REG_MAX_TRUST && rnd() < 0.2) {
    const tip = 20 + Math.floor(rnd() * 41);
    S.dirty += tip;
    setTimeout(() => toast(`${r.name} tips you ${fmt(tip)}.`, 'good'), 900);
  }
  S.stats.regDeals = (S.stats.regDeals || 0) + q;
}
// Haggling and then walking off annoys a regular.
function regWalkOff(n) {
  const r = n.reg && S.regs[n.reg];
  if (!r || n.done || n.hag == null) return;
  r.burned = 'walk';
  toast(`${r.name} is annoyed you wasted their time.`, 'bad');
}
function regOverdose(n, died) {
  const r = n.reg && S.regs[n.reg];
  if (!r) return;
  if (died) r.gone = true;
  else r.burned = 'od';
}
const regCount = () => Object.values(S.regs || {}).filter((r) => r.deals && !r.gone).length;
