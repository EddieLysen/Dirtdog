'use strict';
// ---------- buffs ----------
const buffMult = (k) => (S.buffs && S.buffs[k] && S.buffs[k].d === S.day ? S.buffs[k].m : 1);
function eatBuff(d) {
  if (d.buff) {
    (S.buffs = S.buffs || {})[d.buff] = { d: S.day, m: d.bm };
    toast(`${SKILLS[d.buff].name} XP +${Math.round((d.bm - 1) * 100)}% for the rest of today.`, 'good');
  }
}
