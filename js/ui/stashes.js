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
// The Stashes screen: a summary strip, then either every spot grouped by district ("By place") or every
// item with where it's kept ("By item"). Empty spots fold into one row of chips at the bottom.
let stView = 'place';
function stashesMenu(back) {
  const spots = stashSpots(),
    acts = [];
  const go = (sp, label) => {
    if (!sp.pos) return '';
    acts.push(() => stashGo(sp));
    return `<button class="mini st-go" data-a="${acts.length - 1}">${label || 'Show the way'}</button>`;
  };
  const items = spots.reduce((a, sp) => a + sp.count, 0),
    cash = spots.reduce((a, sp) => a + sp.cash, 0),
    ready = spots.reduce((a, sp) => a + (sp.plants ? sp.plants.ready : 0), 0),
    dry = spots.reduce((a, sp) => a + (sp.plants ? sp.plants.dry : 0), 0);
  const stat = (n, t, cls = '') => `<div class="st-stat ${cls}"><b>${n}</b><span>${t}</span></div>`;
  let html = `<div class="st-sum">${stat(items, items === 1 ? 'item stashed' : 'items stashed')}${stat(fmt(cash), 'cash hidden')}${stat(ready, 'plants ready', ready ? 'good' : '')}${stat(dry, 'need water', dry ? 'bad' : '')}</div>`;
  const row = (id, n, right) =>
    `<div class="st-row" data-id="${id}" data-n="${n}"><img class="ic" src="${icon(id)}" alt=""><span class="st-nm">${ITEMS[id].name}</span><span class="st-n">${right}</span></div>`;
  if (stView === 'item') {
    const all = {};
    for (const sp of spots)
      for (const s of sp.items) {
        const e = (all[s.id] = all[s.id] || { n: 0, at: {} });
        e.n += s.n;
        e.at[sp.name] = (e.at[sp.name] || 0) + s.n;
      }
    const ids = Object.keys(all).sort((a, b) => all[b].n - all[a].n);
    html += ids.length
      ? `<div class="st-list">${ids
          .map(
            (id) =>
              `<div class="st-it">${row(id, all[id].n, '×' + all[id].n)}<div class="st-at">${Object.entries(
                all[id].at,
              )
                .sort((a, b) => b[1] - a[1])
                .map(([nm, n]) => `<span>${nm} <b>${n}</b></span>`)
                .join('')}</div></div>`,
          )
          .join('')}</div>`
      : '<p class="k">Nothing stashed yet. Open a stash chest and click an item to put it away.</p>';
  } else {
    const full = spots.filter((sp) => sp.count || sp.cash || (sp.plants && sp.plants.n)),
      empty = spots.filter((sp) => !full.includes(sp));
    // One grid of cards, ordered by district, so a few cards fill the width instead of one per row
    const dOrder = (sp) => (sp.k === 'car' ? 99 : DISTRICTS.findIndex((d) => d.name === sp.dist));
    full.sort((a, b) => dOrder(a) - dOrder(b));
    if (full.length) html += '<div class="st-grid">';
    for (const sp of full) {
      const p = sp.plants,
        pills = [];
      if (sp.cash) pills.push(`<span class="st-pill cash">${fmt(sp.cash)} cash</span>`);
      if (p && p.n) {
        pills.push(`<span class="st-pill">${p.n}/${p.slots} growing</span>`);
        if (p.ready) pills.push(`<span class="st-pill good">${p.ready} ready</span>`);
        if (p.dry) pills.push(`<span class="st-pill bad">${p.dry} need water</span>`);
        if (p.bugs) pills.push(`<span class="st-pill bad">${p.bugs} with bugs</span>`);
      }
      const sub =
        sp.k === 'car'
          ? carWhere()
          : [sp.dist || '', sp.count ? `${sp.count} item${sp.count > 1 ? 's' : ''}` : '']
              .filter(Boolean)
              .join(' · ');
      html += `<div class="st-card"><div class="st-top"><div><b>${sp.name}</b>${sub ? `<small>${sub}</small>` : ''}</div>${go(sp, 'Go')}</div>${pills.length ? `<div class="st-pills">${pills.join('')}</div>` : ''}${sp.items.map((s) => row(s.id, s.n, s.n > 1 ? '×' + s.n : '')).join('')}</div>`;
    }
    if (full.length) html += '</div>';
    if (!full.length)
      html += '<p class="k">Nothing stashed yet. Open a stash chest and click an item to put it away.</p>';
    if (empty.length)
      html += `<h4 class="st-h">Empty spots</h4><div class="st-empty">${empty
        .map((sp) => {
          if (!sp.pos) return `<span class="st-chip">${sp.name}</span>`;
          acts.push(() => stashGo(sp));
          return `<button class="st-chip" data-a="${acts.length - 1}" title="Show the way">${sp.name}<small>${sp.k === 'car' ? '' : sp.dist || ''}</small></button>`;
        })
        .join('')}</div>`;
  }
  const view = (v) => () => {
    stView = v;
    stashesMenu(back);
    $('box').scrollTop = 0;
  };
  openModal(
    'Stashes',
    html,
    [
      { l: 'By place', on: stView === 'place', f: view('place') },
      { l: 'By item', on: stView === 'item', f: view('item') },
      back || { l: 'Backpack', f: invMenu },
      { l: 'Close', f: closeModal },
    ],
    acts,
  );
  panelOpen = true;
}
