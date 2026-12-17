'use strict';
// ---------- CARDS: shared blackjack helpers ----------
const rankOf = (c) => c.slice(0, -1);
const cval = (c) => {
  const r = rankOf(c);
  return r === 'A' ? 11 : ['10', 'J', 'Q', 'K'].includes(r) ? 10 : +r;
};
function hval(h) {
  let t = 0,
    a = 0;
  for (const c of h) {
    t += cval(c);
    if (rankOf(c) === 'A') a++;
  }
  while (t > 21 && a) {
    t -= 10;
    a--;
  }
  return { t, soft: a > 0 };
}
function hiLo(c) {
  const v = cval(c);
  return v >= 2 && v <= 6 ? 1 : v >= 10 ? -1 : 0;
}
const isBJ = (h) => h.length === 2 && hval(h).t === 21;
