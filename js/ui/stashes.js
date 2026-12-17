'use strict';
// ---------- STASHES: what you've stashed, and where ----------
// One list of every place that holds your stuff (stash chests, property chests, the car trunk and grow
// spots), with the district it's in. The Backpack's Stashes screen, the phone's "Check the stash", the
// map pins and the "Also stashed" line on item cards all read from stashSpots().

// Where a spot is on the town map, in world pixels.
function stashPos(k) {
  if (k === 'alley') return { x: HOME.chest.x * T + 8, y: HOME.chest.y * T + 12 };
  const pots = { lot: LOT_POTS, clear: CLEAR_POTS, farm: FARM_POTS }[k];
  if (pots && pots.length) {
    const xs = pots.map((p) => p[0]),
      ys = pots.map((p) => p[1]);
    return {
      x: ((Math.min(...xs) + Math.max(...xs)) / 2) * T + 8,
      y: ((Math.min(...ys) + Math.max(...ys)) / 2) * T + 8,
    };
  }
  if (k === 'car') return S.car && S.car.px != null ? { x: S.car.px, y: S.car.py } : null;
  const d = INTERIORS[k];
  return d && d.town ? { x: d.town.x * T + 8, y: d.town.y * T + 10 } : null;
}
// Plants growing at a spot, with how many are ready to harvest or need water today.
function stashPlants(k) {
  const arr = S.plants[k];
  if (!arr) return null;
  let n;
  if (k === 'alley') n = S.potsOwned;
  else if (INTERIORS[k]) n = (INTERIORS[k].pots || []).length;
  else n = arr.length;
  const ps = arr.slice(0, n).filter(Boolean);
  return {
    slots: n,
    n: ps.length,
    ready: ps.filter((p) => p.days >= growDays(p.strain)).length,
    dry: ps.filter((p) => p.days < growDays(p.strain) && !p.w).length,
    bugs: ps.filter((p) => p.pest).length,
  };
}
// Every place the player can keep things right now.
function stashSpots() {
  const out = [];
  const add = (k, name, chest) => {
    const pos = stashPos(k),
      ch = chest ? (S.chests[k] || []).filter(Boolean) : [];
    out.push({
      k,
      name,
      chest: !!chest,
      items: ch,
      count: ch.reduce((a, s) => a + s.n, 0),
      cash: k === 'alley' ? S.stashCash : 0,
      plants: stashPlants(k),
      pos,
      dist: pos ? districtAt(pos.x, pos.y).name : null,
    });
  };
  add('alley', 'Alley stash', true);
  for (const k in S.chests)
    if (k !== 'alley' && k !== 'car' && (S.props[k] || (k === 'motel' && S.room)))
      add(k, PROPS[k] ? PROPS[k].name : 'Motel room', true);
  if (S.visited.flats) add('lot', 'Vacant lot garden', false);
  if (S.unlock.canyon) add('clear', 'Canyon clearing', false);
  if (S.flags.farm) add('farm', 'Mesa farmland', false);
  if (S.chests.car && S.car) add('car', 'Car trunk', true);
  return out;
}
// Where an item is stashed: [[spot name, count], ...], most first.
function stashWhere(id) {
  const out = [];
  for (const sp of stashSpots()) {
    const n = sp.items.reduce((a, s) => a + (s.id === id ? s.n : 0), 0);
    if (n) out.push([sp.name, n]);
  }
  return out.sort((a, b) => b[1] - a[1]);
}
function stashWhereText(id) {
  const w = stashWhere(id);
  return w.length
    ? w.map(([nm, n]) => `${n} ${nm === 'Car trunk' ? 'in the trunk' : 'at ' + nm}`).join(', ')
    : '';
}
// Where the car is, in words.
function carWhere() {
  if (S.driving) return "You're driving it";
  if (!S.car || S.car.px == null) return 'Waiting at home. Press V outside and it comes to you.';
  return 'Parked · ' + districtAt(S.car.px, S.car.py).name;
}
// Point the on-screen arrow at a spot until you get there.
function stashGo(sp) {
  if (!sp.pos) return;
  NAV.pin = { x: sp.pos.x, y: sp.pos.y, place: sp.name, label: sp.name };
  NAV.t = 0;
  closeModal();
  toast(`The arrow points to your ${sp.name.toLowerCase().replace(/^the /, '')}.`);
}
function stashesMenu(back) {
  const spots = stashSpots(),
    acts = [];
  const rows = spots
    .map((sp) => {
      const items = sp.items.length
        ? sp.items
            .map(
              (s) =>
                `<span class="sv" data-id="${s.id}" data-n="${s.n}"><img class="ic" src="${icon(s.id)}" alt="">${s.n > 1 ? s.n : ''} ${ITEMS[s.id].name}</span>`,
            )
            .join('')
        : sp.chest
          ? '<span class="k">Chest is empty.</span>'
          : '';
      const p = sp.plants,
        grow =
          p && (p.n || !sp.chest)
            ? `<p class="k st-grow">${p.n ? `${p.n}/${p.slots} ${sp.chest ? 'pots' : 'plots'} growing` : `${p.slots} empty ${sp.chest ? 'pots' : 'plots'}`}${p.ready ? ` · <b class="up">${p.ready} ready to harvest</b>` : ''}${p.dry ? ` · <b class="down">${p.dry} need water</b>` : ''}${p.bugs ? ` · <b class="down">${p.bugs} with bugs</b>` : ''}</p>`
            : '';
      const where = sp.k === 'car' ? carWhere() : sp.dist;
      let btn = '';
      if (sp.pos) {
        acts.push(() => stashGo(sp));
        btn = `<button class="mini" data-a="${acts.length - 1}">Show the way</button>`;
      }
      return `<div class="st-spot"><div class="st-hd"><div><b>${sp.name}</b>${where ? `<br><span class="k">${where}</span>` : ''}</div>${btn}</div>
        ${sp.cash ? `<p class="k">Cash behind the brick: <b>${fmt(sp.cash)}</b></p>` : ''}${sp.items.length || sp.chest ? `<div class="svrow">${items}</div>` : ''}${grow}</div>`;
    })
    .join('');
  const total = spots.reduce((a, sp) => a + sp.count, 0);
  openModal(
    'Stashes',
    `<p class="k">${total ? `${total} item${total > 1 ? 's' : ''} stashed` : 'Nothing stashed yet'} across ${spots.length} spot${spots.length > 1 ? 's' : ''}. Stashes with stuff in them are marked on the map (M).</p>${rows}`,
    [back || { l: 'Backpack', f: invMenu }, { l: 'Close', f: closeModal }],
    acts,
  );
  panelOpen = true;
}
