'use strict';
// ---------- COLLECTIONS ----------
// The sets you can complete. Each one is an achievement (ACH in hooks.js) that pays `rw` when the set is full.
const COLL = [
  { id: 'fish', name: 'Every Fish', ids: () => FISH.map((f) => 'fish_' + f.id), rw: ['t_trophy'] },
  { id: 'loot', name: 'Every Stolen Good', ids: () => Object.keys(LOOT), rw: ['t_masterkey'] },
  { id: 'weap', name: 'Every Weapon', ids: () => Object.keys(WEAPONS), rw: [{ clean: 2000, cred: 3 }] },
  {
    id: 'wear',
    name: 'Every Outfit',
    ids: () => Object.keys(WEAR).filter((k) => !WEAR[k].crate),
    rw: ['t_style'],
  },
  {
    id: 'trink',
    name: 'Every Trinket',
    ids: () => Object.keys(TRINKETS).filter((k) => !['t_masterkey', 't_trophy', 't_style'].includes(k)),
    rw: [{ clean: 5000, cred: 10 }],
  },
];
const seenId = (id) => !!(S.seen[id] || (id.startsWith('fish_') && S.stats.species[id.slice(5)]));
const collCount = () => COLL.reduce((a, c) => a + c.ids().filter(seenId).length, 0);
function seedSeen() {
  const m = (id) => {
    if (id) S.seen[id] = 1;
  };
  for (const s of S.inv) if (s) m(s.id);
  for (const k in S.chests) for (const s of S.chests[k]) if (s) m(s.id);
  for (const t of S.trink) m(t);
  for (const k in S.wear) m(S.wear[k]);
}
function sideTab() {
  return SKEYS2.map((k) => {
    const Q = SIDE[k],
      st = sq(k).st,
      av = Q.avail(),
      done = sideDoneK(k);
    return `<div class="item" style="${av ? '' : 'opacity:.55'}"><div><b style="color:${done ? 'var(--wood2)' : 'var(--cyan)'}">${Q.t}</b> ${done ? '<span class="up">DONE</span>' : ''}<br>
   ${
     !av
       ? `<span class="k">Locked. ${Q.need}</span>`
       : Q.steps
           .map((s, i) => {
             const cur = i === Math.max(0, st) && !done,
               dn = done || i < st;
             return `<div style="${cur ? 'font-weight:700' : dn ? 'opacity:.6' : 'opacity:.4'}">${dn ? '✓' : cur ? '▸' : '·'} ${s.t}${cur ? `<br><span class="k" style="font-weight:400">${s.d}</span>` : ''}</div>`;
           })
           .join('')
   }
   <span class="k">Reward: ${Q.rw}</span></div></div>`;
  }).join('');
}
