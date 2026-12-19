'use strict';
// ---------- delivery ----------
const DELIV = [
  ['groceries', 8],
  ['bait', 1.5],
  ['bait_shrimp', 3.5],
  ['fert', 25],
  ['spray', 12],
  ['seed_kush', null],
  ['seed_glue', null],
  ['seed_violet', null],
  ['narcan', null],
];
function deliveryMenu() {
  const acts = [];
  const opts = DELIV.filter(
    ([id]) =>
      ITEMS[id] && (!id.startsWith('seed_') || strainOK(id.slice(5))) && (id !== 'narcan' || unl('white')),
  );
  const price = (id) => {
    const d = DELIV.find((x) => x[0] === id);
    let p = d[1];
    if (p == null) {
      if (id.startsWith('seed_')) p = Math.round(STRAINS[id.slice(5)].seed * seedMult());
      else p = 40;
    }
    return Math.ceil(p * 1.25);
  };
  const rows = opts
    .map(([id]) => {
      acts.push(() => {
        const q = id.startsWith('bait') ? 10 : id === 'groceries' ? 5 : 1;
        const c = price(id) * q;
        if (S.dirty + S.clean < c) return toast('Not enough cash.', 'bad');
        pay(c);
        S.orders.push([id, q]);
        toast(`Ordered ${q} ${ITEMS[id].name}. Arrives tomorrow morning.`, 'good');
        deliveryMenu();
      });
      const q = id.startsWith('bait') ? 10 : id === 'groceries' ? 5 : 1;
      return `<div class="item"><img class="ic" src="${icon(id)}" alt=""><div><b>${q > 1 ? q + '× ' : ''}${ITEMS[id].name}</b><br><span class="k">Delivered tomorrow morning. 25% delivery fee.</span></div><button class="mini" data-a="${acts.length - 1}">${fmt(price(id) * q)}</button></div>`;
    })
    .join('');
  openModal(
    'DropBox Delivery',
    `<p class="k">Order supplies without walking to the store. Pending: ${(S.orders || []).map((o) => o[1] + '× ' + ITEMS[o[0]].name).join(', ') || 'nothing'}.</p>${rows}`,
    [{ l: 'Back', f: phoneMenu }],
    acts,
  );
}
onMorning(() => deliveryDay(), 170);
function deliveryDay() {
  if (!S.orders || !S.orders.length) return;
  const txt = S.orders.map((o) => o[1] + '× ' + ITEMS[o[0]].name).join(', ');
  for (const [id, q] of S.orders) giveItem(id, q);
  setTimeout(() => toast(`DropBox delivery arrived: ${txt}.`, 'good'), 2200);
  S.orders = [];
}
