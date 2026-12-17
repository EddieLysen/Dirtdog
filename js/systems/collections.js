'use strict';
// ---------- COLLECTIONS ----------
const COLL = [
  {
    id: 'fish',
    name: 'Fish',
    ids: () => FISH.map((f) => 'fish_' + f.id),
    rw: 'Angler Trophy',
    give: () => giveItem('t_trophy', 1),
  },
  {
    id: 'loot',
    name: 'Stolen goods',
    ids: () => Object.keys(LOOT),
    rw: 'Master Key',
    give: () => giveItem('t_masterkey', 1),
  },
  {
    id: 'weap',
    name: 'Weapons',
    ids: () => Object.keys(WEAPONS),
    rw: '$2,000 clean, 3 Cred',
    give: () => {
      S.clean += 2000;
      S.cred += 3;
    },
  },
  {
    id: 'wear',
    name: 'Clothing',
    ids: () => Object.keys(WEAR).filter((k) => !WEAR[k].crate),
    rw: 'Style Icon Pin',
    give: () => giveItem('t_style', 1),
  },
  {
    id: 'trink',
    name: 'Trinkets',
    ids: () => Object.keys(TRINKETS).filter((k) => !['t_masterkey', 't_trophy', 't_style'].includes(k)),
    rw: '$5,000 clean, 10 Cred',
    give: () => {
      S.clean += 5000;
      S.cred += 10;
    },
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
function collTab() {
  return (
    `<p class="k">Find one of everything. Completing a set pays out. Discovered: <b>${collCount()}</b></p>` +
    COLL.map((c) => {
      const ids = c.ids(),
        n = ids.filter(seenId).length,
        full = n >= ids.length,
        got = S.collect[c.id];
      return `<div class="item" style="display:block"><div style="display:flex;justify-content:space-between;align-items:center"><b>${c.name} <span class="k">${n}/${ids.length}</span></b>${got ? '<span class="up">CLAIMED</span>' : `<button class="mini" data-claim="${c.id}" ${full ? '' : 'disabled'}>Claim: ${c.rw}</button>`}</div>
   <div class="cgrid">${ids.map((id) => `<span class="cic" title="${seenId(id) ? ITEMS[id].name.replace(/"/g, '') + (id.startsWith('fish_') && S.fishRec && S.fishRec[id.slice(5)] ? ` (record ${S.fishRec[id.slice(5)]} lb)` : '') : 'Not found yet'}"><img class="${seenId(id) ? '' : 'unseen'}" src="${icon(id)}" alt=""></span>`).join('')}</div></div>`;
    }).join('')
  );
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
