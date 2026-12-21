'use strict';
// ---------- INTERACTIONS ----------
function potSets() {
  // [loc, positions(tile), plants array, offset fn]
  if (S.scene === 'town') {
    const o = [['alley', HOME.pots.slice(0, S.potsOwned), S.plants.alley]];
    if (S.visited.flats) o.push(['lot', LOT_POTS, S.plants.lot]);
    if (S.unlock.canyon) o.push(['clear', CLEAR_POTS, S.plants.clear]);
    if (S.flags.farm) o.push(['farm', FARM_POTS, S.plants.farm]);
    return o;
  }
  const d = INTERIORS[S.scene];
  if (!d.pots.length) return [];
  return [[S.scene, d.pots, S.plants[S.scene]]];
}
function nearWater() {
  if (S.scene !== 'town') return null;
  let best = null,
    bd = 1e9;
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      const tx = Math.floor(S.px / T) + dx,
        ty = Math.floor(S.py / T) + dy;
      const t = at(tx, ty);
      if (t !== 7 && t !== 11) continue;
      const cx = tx * T + 8,
        cy = ty * T + 8,
        d = Math.hypot(cx - S.px, cy - S.py);
      if (d < bd) {
        bd = d;
        best = { x: cx, y: cy, pool: t === 11 ? 'river' : tx >= 60 ? 'harbor' : 'ocean' };
      }
    }
  return bd < 26 ? best : null;
}
function getInteractable() {
  let best = null,
    bd = 1e9;
  const consider = (x, y, label, fn, r = 22) => {
    const d = Math.hypot(S.px - x, S.py - y);
    if (d < r && d < bd) {
      bd = d;
      best = { label, fn };
    }
  };
  const hd = heldDef(),
    hid = held() ? held().id : null;
  decorInteract(consider);
  petInteract(consider);
  serviceInteract(consider);
  for (const [loc, pos, arr] of potSets())
    pos.forEach(([tx, ty], i) => {
      const p = arr[i];
      let label;
      const pl = loc === 'lot' || loc === 'clear' || loc === 'farm' ? 'plot' : 'pot';
      if (!p)
        label =
          hd && hd.type === 'seed'
            ? `Plant ${STRAINS[hd.strain].name}${countItem('fert') > 0 ? ' + fertilizer' : ''}`
            : `Empty ${pl} (hold seeds to plant)`;
      else if (p.pest)
        label = `Bugs on the ${STRAINS[p.strain].short}! ${countItem('spray') ? 'Spray them' : 'Pick them off'}`;
      else if (p.days >= growDays(p.strain)) label = `Harvest ${STRAINS[p.strain].name}`;
      else if (!p.w)
        label =
          hid === 'can'
            ? `Water (${p.days}/${growDays(p.strain)} days)`
            : `Needs water (hold the watering can)`;
      else label = `Growing (${p.days}/${growDays(p.strain)} days, watered)`;
      consider(tx * T + 8, ty * T + 12, label, () => potAct(loc, i, pos, arr), 11);
    });
  if (S.scene === 'town') {
    consider(HOME.shelter.x * T + 18, HOME.shelter.y * T + 22, 'Sleep in your shelter', sleepMenu, 22);
    consider(
      HOME.chest.x * T + 8,
      HOME.chest.y * T + 10,
      'Open alley stash',
      () => chestMenu('alley', 'Alley stash'),
      16,
    );
    consider(BOARD.x * T + 11, BOARD.y * T + 12, 'Read the quest board', boardMenu, 22);
    runTownInteract(consider);
    for (const b of buildings)
      if (b.door) {
        const lbl =
          b.kind === 'prop' && !S.props[b.prop]
            ? `${PROPS[b.prop].name} · FOR SALE`
            : b.kind === 'motel' && S.room
              ? 'Go to your motel room'
              : 'Enter ' + b.name;
        consider(b.door.x * T + 8, (b.door.y + 1) * T + 6, lbl, () => enter(b), 16);
      }
    for (const n of npcs) {
      if (n.type === 'buyer' && !n.done)
        consider(
          n.x,
          n.y,
          n.want === 'any' ? 'Talk to buyer' : `Buyer wants ${ITEMS[itemOf(n.want)].name}`,
          () => buyerMenu(n),
          18,
        );
      if (n.type === 'contact')
        consider(
          n.x,
          n.y,
          n.id === 'pete' ? 'Talk to Sterling (fish & bait)' : 'Talk to ' + CONTACTS[n.id].name,
          () => contactMenu(n),
          18,
        );
    }
    for (const g of GATES)
      if (!gateOpen(g.id)) {
        const gi = GATE_INFO[g.id];
        consider(
          (g.x + g.w / 2) * T,
          (g.y + g.h / 2) * T,
          `${gi.name} · locked`,
          () => openModal(gi.name, `<p>Locked.</p><p class="k">${gi.need}</p>`, [closeBtn]),
          30,
        );
      }
    for (const b of BUS) if (S.visited[b.d]) consider(b.x * T + 8, b.y * T + 6, 'Take the bus', busMenu, 20);
    if (S.unlock.mesa)
      consider(
        FARM_SIGN.x * T + 8,
        FARM_SIGN.y * T + 8,
        S.flags.farm ? 'Your Mesa farm' : 'Farmland for sale',
        farmMenu,
        20,
      );
    for (const f of FERRY)
      if (f.at === 'bay' || S.unlock.harbor)
        consider(
          f.x * T + 8,
          f.y * T + 8,
          f.at === 'bay' ? 'Ferry back to the Harbor' : 'Ferry to Bayside Island',
          () => ferryMenu(f),
          20,
        );
    if (S.flags.crateReady && !S.flags.crate && !S.flags.crateDone)
      consider(
        101 * T + 8,
        42 * T + 8,
        "Pick up Ines's crate",
        () => {
          if (addItem('crate', 1) > 0) return toast('Make room in your backpack.', 'bad');
          S.flags.crate = true;
          toast('You hoist the crate. Take it to Sly in the Flats.');
        },
        22,
      );
    if (S.scene === 'town' && famOut())
      for (const w of ['jenn', 'nathan'])
        if (S.fam[w] && FOL[w])
          consider(
            FOL[w].x,
            FOL[w].y,
            `Talk to ${w === 'jenn' ? 'Jenn' : 'Nathan'}`,
            () => familyMenu(w),
            16,
          );
    for (const n of npcs) {
      if (n.type === 'side') consider(n.x, n.y, n.label, () => n.fn(n), 18);
      if (n.type === 'civ' && !n.done)
        consider(
          n.x,
          n.y,
          lvl('thief') < MARKS[n.mark || 'local'].lv
            ? `${MARKS[n.mark || 'local'].name[0].toUpperCase() + MARKS[n.mark || 'local'].name.slice(1)} (needs Thief Lv ${MARKS[n.mark || 'local'].lv})`
            : `Pickpocket the ${MARKS[n.mark || 'local'].name}${civOpen(n) ? ' (distracted)' : ''}`,
          () => pickpocket(n),
          20,
        );
    }
    if (darkness() > 0.3) {
      for (const c of CAR_SPOTS)
        if (S.hit[c.id] !== S.day)
          consider(
            c.x,
            c.y,
            lvl('thief') < 3
              ? 'Parked car (needs Thief Lv 3)'
              : countItem('lockpick')
                ? 'Break into the car'
                : 'Parked car (needs a lockpick set)',
            () => carJob(c),
            20,
          );
    }
    {
      const hh = S.min / 60;
      if (hh >= 22 || hh < 2)
        for (const hs of HOUSE_SPOTS)
          if (!(S.hit[hs.id] && S.day - S.hit[hs.id] < 5))
            consider(
              hs.x * T + 8,
              hs.y * T + 8,
              lvl('thief') < 5
                ? 'Back door (needs Thief Lv 5)'
                : countItem('crowbar')
                  ? 'Pry the back door'
                  : 'Back door (needs a crowbar)',
              () => houseJob(hs),
              20,
            );
    }
    dukeSpotsInteract(consider);
    if (S.car && S.car.px != null && !S.driving)
      consider(S.car.px, S.car.py, 'Your car · open trunk (V to drive)', () => chestMenu('car', 'Trunk'), 20);
    if (S.scene === 'town') {
      for (const p of potsHere())
        consider(p.x, p.y, p.catch ? 'Haul up the crab pot' : 'Check crab pot', () => checkCrabPot(p), 20);
    }
    if (!best && hid === 'crabpot') {
      const w = nearWater();
      if (w) best = { label: 'Drop a crab pot here', fn: () => placeCrabPot(w) };
    }
    if (!best && hid === 'rod') {
      const w = nearWater();
      if (w) best = { label: 'Cast your line', fn: () => startFishing(w) };
    }
  } else {
    const d = INTERIORS[S.scene];
    if (d.bed)
      consider(
        d.bed.x * T + 16,
        d.bed.y * T + 48,
        'Sleep',
        () =>
          openModal(
            'Bed',
            `<p>Call it a night?</p><p class="k">Restores ${BED_E[S.scene] || 100}% energy and cools heat.</p>`,
            [
              {
                l: 'Sleep until morning',
                f: () => {
                  closeModal();
                  endDay(S.scene);
                },
              },
              ...(S.scene === 'motel' && S.room ? [{ l: 'Check out of the motel', f: motelCheckOut }] : []),
              closeBtn,
            ],
          ),
        22,
      );
    // the family home has no bed of yours, but the couch is yours any night (Opening Day and Holiday Eve
    // ask you to sleep at home)
    if (S.scene === 'home')
      consider(
        HOME_COUCH.x,
        HOME_COUCH.y,
        'Sleep on the couch',
        () =>
          openModal(
            'Couch',
            `<p>The couch is lumpy, but it's home.</p><p class="k">Restores ${BED_E.home}% energy and cools heat. Ends the day at home.</p>`,
            [
              {
                l: 'Sleep until morning',
                f: () => {
                  closeModal();
                  endDay('home');
                },
              },
              closeBtn,
            ],
          ),
        22,
      );
    if (d.chest)
      consider(d.chest.x * T + 8, d.chest.y * T + 18, 'Open chest', () => chestMenu(S.scene, 'Chest'), 16);
    if (d.tv) consider(d.tv.x * T + 11, d.tv.y * T + 18, 'Watch TV', tvMenu, 18);
    if (drawingCanHang()) consider(15 * T + 16, 2 * T + 24, "Hang Nathan's drawing", drawingHang, 24);
    else if (S.scene === 'mansion' && S.flags.drawing === 'framed')
      consider(15 * T + 16, 2 * T + 24, "Look at Nathan's drawing", drawingLook, 24);
    if (d.register)
      consider(d.register.x * T + 16, d.register.y * T + 22, 'Use the register', laundryMenu, 22);
    for (const [pid, px_, py_] of peopleIn(S.scene))
      consider(
        px_ * T + 8,
        py_ * T + 8,
        pid === 'jenn' ? 'Talk to Jenn' : 'Talk to Nathan',
        () => familyMenu(pid),
        20,
      );
    if (d.lab)
      consider(d.lab.x * T + 18, d.lab.y * T + 24, S.lab ? 'Use the lab bench' : 'Workbench', labMenu, 22);
    runInteract(consider);
    for (const o of decorOf(S.scene))
      if (o.id === 'f_stove') consider(o.x * T + 8, o.y * T + 12, 'Cook at the stove', cookMenu, 16);
  }
  if (!best && hd && hd.type === 'trinket')
    best = {
      label: `Equip ${hd.name}`,
      fn: () => {
        const k = S.trink.indexOf(null);
        if (k < 0) return toast('Trinket slots full. Open your wardrobe (C).', 'bad');
        const id = held().id;
        removeItem(id, 1);
        S.trink[k] = id;
        toast('Equipped ' + ITEMS[id].name);
      },
    };
  if (!best && hd && hd.type === 'wear') best = { label: `Put on ${hd.name}`, fn: () => equip(held().id) };
  if (!best && hd && hd.type === 'food')
    best = { label: `Eat ${hd.name} (+${hd.energy} energy)`, fn: eatHeld };
  if (!best && hd && hd.type === 'fish')
    best = { label: `Eat ${hd.name} (+${hd.energy} energy)`, fn: eatHeld };
  return best;
}
function interact() {
  if (S.driving) {
    const it = getInteractable();
    if (it && /^(Street race|Midnight Run)/.test(it.label)) return it.fn();
    return toast('Park first (V) to do anything outside the car.');
  }
  const it = getInteractable();
  if (it) it.fn();
}
function eatHeld() {
  const s = held(),
    d = ITEMS[s.id];
  if (S.energy >= 100) return toast("You're full of energy already.");
  const e = Math.round(d.energy * (d.type === 'fish' && lvl('fish') >= 10 ? 1.5 : 1));
  S.energy = Math.min(100, S.energy + e);
  removeItem(s.id, 1);
  eatBuff(d);
  toast(`Ate ${d.name}. +${e} energy.`);
}
const motelRent = () => 200 + 100 * rankIdx();
function useEnergy(n) {
  n = restCost(n);
  if (S.energy < n) {
    toast('Too tired. Get some sleep or eat something.', 'bad');
    return false;
  }
  S.energy -= n;
  return true;
}
function potAct(loc, i, pos, arr) {
  const p = arr[i],
    hd = heldDef(),
    hid = held() ? held().id : null;
  if (p && p.pest) return treatPest(p);
  if (!p) {
    if (!hd || hd.type !== 'seed') {
      toast("Hold seeds in your hotbar to plant. Boone's sells them.");
      return;
    }
    if (!useEnergy(2)) return;
    const st = hd.strain;
    removeItem('seed_' + st, 1);
    const f = countItem('fert') > 0;
    if (f) removeItem('fert', 1);
    arr[i] = {
      strain: st,
      days: 0,
      w: (['alley', 'lot', 'clear', 'farm'].includes(loc) && S.rain) || S.gear.can >= 3,
      f,
    };
    S.stats.planted++;
    S.stats.plantedIn[loc] = (S.stats.plantedIn[loc] || 0) + 1;
    gainXP('grow', 3);
    let extra = 0;
    if (lvl('grow') >= 3) {
      for (let j = 0; j < arr.length; j++) {
        if (arr[j] || j === i || countItem('seed_' + st) < 1 || S.energy < 1) continue;
        removeItem('seed_' + st, 1);
        S.energy = Math.max(0, S.energy - 1);
        const f2 = countItem('fert') > 0;
        if (f2) removeItem('fert', 1);
        arr[j] = {
          strain: st,
          days: 0,
          w: (['alley', 'lot', 'clear', 'farm'].includes(loc) && S.rain) || S.gear.can >= 3,
          f: f2,
        };
        S.stats.planted++;
        S.stats.plantedIn[loc] = (S.stats.plantedIn[loc] || 0) + 1;
        gainXP('grow', 2);
        extra++;
      }
    }
    toast(
      'Planted ' +
        STRAINS[st].name +
        (f ? ' with fertilizer' : '') +
        (extra
          ? ` in ${extra + 1} ${loc === 'alley' ? 'pots' : 'plots'} (Grower 3: plant the whole row)`
          : ''),
    );
    return;
  }
  const st = STRAINS[p.strain];
  if (p.days >= growDays(p.strain)) {
    if (!useEnergy(3)) return;
    const n = baseYield(p.strain) + (p.f ? 2 : 0) + yieldBonus() + (rnd() < petFx('yield') ? 1 : 0);
    arr[i] = null;
    if (p.left || p.left2) leftoverHarvested(arr, i);
    S.stats.harvested++;
    S.stats.harvIn[loc] = (S.stats.harvIn[loc] || 0) + 1;
    S.stats.harvBy = S.stats.harvBy || {};
    S.stats.harvBy[p.strain] = (S.stats.harvBy[p.strain] || 0) + 1;
    if (!p.hadPest) S.stats.cleanHarv = (S.stats.cleanHarv || 0) + 1;
    if (lvl('grow') >= 8 && rnd() < 0.25) {
      giveItem('seed_' + p.strain, 1, loc);
      setTimeout(() => toast('Found a good seed in the harvest.'), 300);
    }
    gainXP('grow', 10 + (p.strain === 'glue' ? 5 : p.strain === 'violet' ? 10 : 0));
    if (st.hard) giveItem(st.raw, n, loc);
    else giveItem('bag_' + p.strain, n, loc);
    let more = 0,
      mb = 0;
    if (lvl('grow') >= 2) {
      for (let j = 0; j < arr.length; j++) {
        const q = arr[j];
        if (!q || q.pest || q.days < growDays(q.strain) || S.energy < 1) continue;
        S.energy = Math.max(0, S.energy - 1);
        const qs = STRAINS[q.strain],
          m = baseYield(q.strain) + (q.f ? 2 : 0) + yieldBonus();
        arr[j] = null;
        S.stats.harvested++;
        S.stats.harvIn[loc] = (S.stats.harvIn[loc] || 0) + 1;
        S.stats.harvBy[q.strain] = (S.stats.harvBy[q.strain] || 0) + 1;
        if (!q.hadPest) S.stats.cleanHarv = (S.stats.cleanHarv || 0) + 1;
        if (qs.hard) giveItem(qs.raw, m, loc);
        else giveItem('bag_' + q.strain, m, loc);
        gainXP('grow', 4);
        more++;
        mb += m;
      }
    }
    toast(
      `Harvested ${n + mb} ${st.hard ? ITEMS[st.raw].name : 'bags of ' + st.name}${more ? ` from ${more + 1} plants (Grower 2: harvest everything ready)` : ''}`,
      'good',
    );
    return;
  }
  if (!p.w) {
    if (hid !== 'can') {
      toast('Hold your watering can to water.');
      return;
    }
    if (S.gear.can >= 1) {
      if (!useEnergy(3)) return;
      const row = pos[i][1];
      let c = 0;
      pos.forEach((q, j) => {
        if ((S.gear.can >= 2 || q[1] === row) && arr[j] && !arr[j].w) {
          arr[j].w = true;
          c++;
        }
      });
      gainXP('grow', c);
      S.flags.opWater = true;
      toast(`Watered ${c} pot${c > 1 ? 's' : ''}`);
      return;
    }
    if (!useEnergy(2)) return;
    p.w = true;
    S.flags.opWater = true;
    gainXP('grow', 1);
    toast('Watered');
    return;
  }
  toast('Already watered today. Come back tomorrow.');
}
function sleepMenu() {
  const late = S.min >= 18 * 60 || S.min < 5 * 60;
  openModal(
    S.gear.tent ? 'Pop-up tent' : 'Your dumpster',
    `<p>${late ? 'The alley is quiet enough. Mostly.' : "It's early, but you could crash and skip ahead to tomorrow."}</p><p class="k">Restores ${S.gear.tent ? 90 : 70}% energy. A real bed (motel or your own place) restores 100%.</p><p class="k"><b>Be in bed by 2am.</b> Still on the street then and you pass out, lose a quarter of your dirty cash and wake with half your energy.</p>`,
    [
      {
        l: 'Sleep until morning',
        f: () => {
          closeModal();
          endDay('shelter');
        },
      },
      closeBtn,
    ],
  );
}
function tvMenu() {
  const lines = [
    ...S.news.slice(0, 3),
    `Weather: ${rnd('weather') < 0.3 ? 'showers likely tonight' : 'clear skies'}. Fishing report: ${pick(['halibut biting in the mornings', 'squid running after dark', 'snapper love the rain', 'mackerel everywhere'])}.`,
  ];
  openModal('Channel 6 News', lines.map((l) => `<p>· ${l}</p>`).join(''), [
    { l: 'Turn it off', f: closeModal },
  ]);
}
// Laundry upgrades: bought with dirty cash, each one raises how much the register can wash a night.
const LAUNDRY_UP = [
  ['Second row of machines', 12000, 1500],
  ['Dry-cleaning counter', 40000, 3000],
  ['Commercial contracts (hotels and the casino)', 120000, 6000],
];
const laundryCap = () =>
  1000 + 250 * lvl('player') + LAUNDRY_UP.slice(0, S.laundry.up || 0).reduce((a, u) => a + u[2], 0);
function laundryMenu() {
  const cap = laundryCap();
  const nu = LAUNDRY_UP[S.laundry.up || 0];
  openModal(
    "Jeret's Laundry · Register",
    `<p>Dirty cash in the register gets rung up as wash-and-fold overnight and comes out clean in the morning, minus a ${Math.round(laundryFee() * 100)}% fee (the casino keeps ${Math.round(BAL.casinoFee * 100)}%).</p>
  <p class="k">In the register tonight: ${fmt(S.laundry.dep)} of ${fmt(cap)} max (the cap grows with your Player skill and upgrades).${nu ? ` Next upgrade: <b>${nu[0]}</b>, +${fmt(nu[2])} a night.` : ' Fully upgraded.'}<br>Dirty cash on you: ${fmt(S.dirty)}</p>`,
    [
      {
        l: 'Deposit $100',
        dis: S.dirty < 100 || S.laundry.dep + 100 > cap,
        f: () => {
          S.dirty -= 100;
          S.laundry.dep += 100;
          laundryMenu();
        },
      },
      {
        l: 'Deposit max',
        dis: S.dirty < 1 || S.laundry.dep >= cap,
        f: () => {
          const a = Math.min(S.dirty, cap - S.laundry.dep);
          S.dirty -= a;
          S.laundry.dep += a;
          laundryMenu();
        },
      },
      ...(nu
        ? [
            {
              l: `Upgrade: ${fmt(nu[1])} dirty`,
              dis: S.dirty < nu[1],
              f: () => {
                S.dirty -= nu[1];
                S.laundry.up = (S.laundry.up || 0) + 1;
                toast(`${nu[0]} installed. The register washes ${fmt(nu[2])} more a night.`, 'good');
                sfx('rare');
                laundryMenu();
              },
            },
          ]
        : []),
      {
        l: 'Take it back',
        dis: !S.laundry.dep,
        f: () => {
          S.dirty += S.laundry.dep;
          S.laundry.dep = 0;
          laundryMenu();
        },
      },
      closeBtn,
    ],
  );
}
const itemOf = (w) => (w.startsWith('hd_') ? w : 'bag_' + w);
function buyerMenu(n) {
  if (n.reg && S.regs[n.reg] && S.regs[n.reg].burned) return regBurnedMenu(n);
  const want =
    n.want === 'any'
      ? SKEYS.slice()
          .reverse()
          .find((k) => countItem('bag_' + k) > 0) || 'kush'
      : n.want;
  const id = itemOf(want),
    hard = id.startsWith('hd_'),
    name = ITEMS[id].name;
  const price = Math.round(
    (n.want === 'any' ? STRAINS[want].base * 0.95 * priceMult() * demand(curDist().id, want) : n.price) *
      (n.hag || 1),
  );
  const dmv = demand(n.dist || curDist().id, want);
  const have = countItem(id),
    mx = lvl('hustle') >= 5 ? 5 : 3;
  const copNear = npcs.some((c) => c.type === 'cop' && Math.hypot(c.x - S.px, c.y - S.py) < T * 7);
  const ttl = n.reg ? regTitle(n) : hard ? 'Buyer · hard product' : 'Buyer';
  const heatUp = (q) =>
    Math.round(((hard ? 6 : 3) * q + (copNear ? 12 : 0)) * (lvl('hustle') >= 7 ? 0.5 : 1));
  const bt = buyerType(n),
    base = Math.round(price / (n.hag || 1));
  const said =
    n.want === 'any'
      ? "You holding? I'll take whatever."
      : hard
        ? `You got ${name}? I need it bad.`
        : 'Heard you got ' + name + '.';
  const warn = [
    hard
      ? `Hard sale: more heat${countItem('strips') ? ", and you'll hand over a test strip (halves overdose risk)" : ", and a real risk of overdose. Test strips and Narcan from Boone's help"}.`
      : '',
    copNear ? '<span class="bad">A cop is close by. Selling now is risky.</span>' : '',
    dmv < 0.85
      ? `<span class="bad">This block is flooded with ${name}. Prices down ${Math.round((1 - dmv) * 100)}%.</span>`
      : '',
  ].filter(Boolean);
  const patLeft = n.hag == null ? bt.pat : n.hag > 1 ? bt.pat : 0;
  const hagTag =
    n.hag == null
      ? ''
      : n.hag > 1
        ? `<span class="dl-hag good">Haggled +${Math.round((n.hag - 1) * 100)}%</span>`
        : '<span class="dl-hag bad">Haggle blown: -10%</span>';
  openModal(
    ttl,
    `<div class="deal">
      <div class="dl-por" id="dlPor"><span class="dl-mood" style="background:${bt.col}">${bt.name}</span></div>
      <div class="dl-main">
        ${n.reg ? `<div class="dl-reg">${regGreeting(n)}</div>` : ''}
        <div class="dl-say">"${said}"</div>
        <div class="dl-price">${fmt(price)}<small> ${hard ? 'a hit' : 'a bag'}</small>${hagTag}</div>
        <div class="dl-tell">${bt.tell}</div>
        <div class="dl-lab">Patience</div>
        <div class="dl-pat">${Array.from({ length: bt.pat }, (_, i) => `<i class="${i < patLeft ? 'on' : ''}"></i>`).join('')}</div>
        <div class="dl-meta"><span>You have <b>${have}</b> ${name}</span><span class="bad">Heat +${heatUp(1)} each</span></div>
        ${warn.length ? `<div class="dl-warn">${warn.join(' ')}</div>` : ''}
      </div>
    </div>`,
    [
      { l: 'Haggle', dis: n.hag != null || have < 1, f: () => haggle(n, base) },
      { l: 'Sell 1', dis: have < 1, f: () => sell(n, want, price, 1) },
      { l: 'Sell ' + mx, dis: have < mx, f: () => sell(n, want, price, mx) },
      {
        l: 'Walk away',
        f: () => {
          regWalkOff(n);
          closeModal();
        },
      },
    ],
  );
  $('modal').classList.add('dealm');
  const por = $('dlPor');
  if (por && n.look) por.insertBefore(portraitCanvas(n.look), por.firstChild);
}
function sell(n, want, price, q) {
  if (famBlock('Take them home before you do business.')) return;
  sfx('cash');
  if (S.frenzy && nowAbs() <= S.frenzy.until && curDist().id === S.frenzy.d)
    S.stats.frenzySold = (S.stats.frenzySold || 0) + (q || 1);
  const id = itemOf(want),
    hard = id.startsWith('hd_');
  closeModal();
  removeItem(id, q);
  if (n.undercover) {
    S.heat = clamp(S.heat + (hard ? 60 : 45), 0, 100);
    npcs = npcs.filter((x) => x !== n);
    toast('It was an undercover cop. RUN.', 'bad');
    const p = randomSpot([1, 2, 0, 8, 9, 13, 14], S.px, S.py, 5);
    if (p)
      npcs.push({
        type: 'cop',
        x: p[0],
        y: p[1],
        tx: S.px,
        ty: S.py,
        spd: 44,
        cool: 0,
        face: 1,
        dir: 'down',
        chase: 12,
        look: randLook(true),
      });
    return;
  }
  S.dirty += price * q;
  led('sales', price * q);
  S.stats.sold += q;
  S.stats.soldBy = S.stats.soldBy || {};
  S.stats.soldBy[want] = (S.stats.soldBy[want] || 0) + q;
  demandHit(n.dist || curDist().id, want, q);
  addRep(q * (hard ? 4 : want === 'violet' ? 3 : want === 'glue' ? 2 : 1));
  gainXP('hustle', q * (hard ? 5 : 3));
  const dd = n.dist || curDist().id;
  S.stats.soldIn[dd] = (S.stats.soldIn[dd] || 0) + q;
  if (want === 'violet') S.stats.violetIn[dd] = (S.stats.violetIn[dd] || 0) + q;
  if (hard) S.stats.hardSold = (S.stats.hardSold || 0) + q;
  const copNear = npcs.some((c) => c.type === 'cop' && Math.hypot(c.x - S.px, c.y - S.py) < T * 7);
  S.heat = clamp(S.heat + ((hard ? 6 : 3) * q + (copNear ? 12 : 0)) * (lvl('hustle') >= 7 ? 0.5 : 1), 0, 100);
  n.life = 4;
  n.done = true;
  regDeal(n, q);
  toast(
    `Sold ${q} for ${fmt(price * q)}` + (copNear ? '. A cop saw something.' : ''),
    copNear ? 'bad' : 'good',
  );
  if (hard) {
    const strip = countItem('strips') > 0;
    if (strip) removeItem('strips', 1);
    const p1 = HARD[id.slice(3)].od * (strip ? 0.5 : 1);
    const pAny = 1 - Math.pow(1 - p1, q);
    if (rnd() < pAny) setTimeout(() => odEvent(n, id), 350);
  }
}
function odEvent(n, id) {
  const hasN = countItem('narcan') > 0,
    where = districtAt(n.x, n.y).name;
  const die = (how) => {
    S.stats.odDeaths = (S.stats.odDeaths || 0) + 1;
    regOverdose(n, true);
    S.heat = clamp(S.heat + (how === 'left' ? 40 : 25), 0, 100);
    S.rep = Math.max(0, S.rep - 10);
    S.heatFloor = { until: S.day + 3, min: 35 };
    S.news.unshift(
      `Day ${S.day}: Overdose death in ${where}. Police say ${ITEMS[id].name} was involved and they are looking for the dealer.`,
    );
    if (S.stats.odDeaths >= 2) {
      S.taskforce = S.day + 7;
      setTimeout(
        () => toast('The city formed a narcotics task force. Twice the cops for a week.', 'bad'),
        800,
      );
    }
    npcs = npcs.filter((x) => x !== n);
  };
  const live = (heat, msg) => {
    S.stats.odSaved = (S.stats.odSaved || 0) + 1;
    regOverdose(n, false);
    S.heat = clamp(S.heat + heat, 0, 100);
    npcs = npcs.filter((x) => x !== n);
    closeModal();
    toast(msg, 'good');
  };
  const btns = [];
  if (hasN)
    btns.push({
      l: 'Use Narcan',
      f: () => {
        removeItem('narcan', 1);
        addRep(2);
        live(6, 'They jolt awake, coughing. You saved a life. Heat +6.');
      },
    });
  btns.push(
    {
      l: 'Call 911 and stay',
      f: () => {
        closeModal();
        if (rnd() < 0.8) {
          live(18, 'Paramedics bring them back. The cops took your description. Heat +18.');
        } else {
          die('stay');
          openModal(
            'Too late',
            '<p>The paramedics work on them for a long time. It\'s not enough.</p><p class="k">Heat +25. The cops know your face now. Heat stays high for days.</p>',
            [closeBtn],
          );
        }
      },
    },
    {
      l: 'Call 911 and leave',
      f: () => {
        closeModal();
        if (rnd() < 0.55) {
          live(10, 'You hear sirens as you walk away. They made it. Heat +10.');
        } else {
          die('anon');
          openModal(
            'Morning news',
            '<p>The paramedics got there too late.</p><p class="k">Heat +25 and it won\'t drop below 35 for 3 days.</p>',
            [closeBtn],
          );
        }
      },
    },
    {
      l: 'Walk away',
      f: () => {
        closeModal();
        die('left');
        openModal(
          'Morning news',
          `<p>Day ${S.day}. A body was found in ${where}. Police are looking for whoever sold the ${ITEMS[id].name}.</p><p class="k">Heat +40 and it won't drop below 35 for 3 days. Rep -10.</p>`,
          [closeBtn],
        );
      },
    },
  );
  openModal(
    'Overdose',
    `<p style="font-size:19px">The buyer stumbles, then goes down hard. Lips turning blue. They're barely breathing.</p><p class="k">${hasN ? 'You have Narcan.' : "You don't have any Narcan. Boone's sells it."} What do you do?</p>`,
    btns,
  );
  lockModal = true;
}

function bust() {
  if (!(S.cs && S.cs.bust)) {
    npcs = npcs.filter((n) => !n.chase);
    if (fishing) fishing = null;
    return csPlay('bust', bust0);
  }
  bust0();
}
function bust0() {
  flBusted();
  sfx('busted');
  const vest = hasT('t_vest');
  let lost = 0;
  const hardHeld = hardTotal() > 0;
  const cash = bustTakeOf(S.dirty, vest, hardHeld);
  for (const id of PRODUCT_IDS) {
    const c = countItem(id),
      t = vest ? Math.ceil(c / 2) : c;
    lost += t;
    removeItem(id, t);
  }
  S.dirty -= cash;
  S.heat = 25;
  S.rep = Math.max(0, S.rep - 5);
  let extra = '';
  const lootN = Object.keys(LOOT).reduce((a, k) => a + countItem(k), 0);
  if (lootN) {
    for (const k in LOOT) removeItem(k, countItem(k));
    extra += `<p>They also took ${lootN} stolen item${lootN > 1 ? 's' : ''}.</p>`;
  }
  for (const k of ['w_knife', 'w_pistol'])
    if (countItem(k)) {
      removeItem(k, 1);
      extra += `<p>Your ${ITEMS[k].name.toLowerCase()} was confiscated.</p>`;
      if (k === 'w_pistol') {
        const f = Math.floor(S.clean * BAL.pistolFee);
        S.clean -= f;
        S.heat = 40;
        extra += `<p>Weapons charge: ${fmt(f)} in legal fees from your clean money.</p>`;
      }
    }
  npcs = npcs.filter((n) => !n.chase);
  if (fishing) fishing = null;
  S.home.love = Math.max(0, S.home.love - 8);
  for (const q of S.active) if (q.type === 'lowheat') jobLog(q, 'failed', 'you got busted');
  S.active = S.active.filter((q) => q.type !== 'lowheat');
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
  }
  courtCase(hardHeld, /confiscated/.test(extra));
  extra += `<div class="sevbox"><p><b>Court date: Day ${S.case.day}</b> · severity <b>${S.case.sev} of 7</b></p>${sevMeter(S.case.sev)}<p class="k">${S.case.parts.map((x) => `${x[0]} +${x[1]}`).join(' · ')}${S.case.raw > 7 ? ' (capped at 7)' : ''}</p><p class="k">Open the Lawyer app on your phone (P) to see your odds and options.</p></div>`;
  openModal(
    'BUSTED',
    `<p>"Hands where I can see 'em."</p><p>They took ${lost} bags and ${fmt(cash)} of your cash. You spent the night in holding.</p>${extra}<p class="k">Tip: keep product in a chest and only carry what you're selling. Cops can't follow you indoors.</p>`,
    [
      {
        l: 'Walk out in the morning',
        f: () => {
          closeModal();
          endDay('jail');
        },
      },
    ],
  );
  lockModal = true;
}
function endDay(where) {
  if (S.fam && famOut()) famSendHome();
  runNight(where);
  if (S.heat < 20) S.stats.coolDays = (S.stats.coolDays || 0) + 1;
  for (const q of [...S.active]) if (q.type === 'lowheat' && !q.failed && where !== 'jail') completeQuest(q);
  if (S.active.length)
    toast(`${S.active.length} unfinished quest${S.active.length > 1 ? 's' : ''} expired.`, 'bad');
  for (const q of S.active) jobLog(q, 'failed', 'not finished before bed');
  S.active = [];
  if (fishing) fishing = null;
  let bedE = { ...BED_E, shelter: S.gear.tent ? 90 : 70, jail: 60, passout: 50 }[where] || 70;
  if (hasT('t_photo')) bedE = Math.max(bedE, 80);
  S.energy = Math.max(S.energy * (where === 'passout' || where === 'jail' ? 0 : 1), bedE);
  if (where === 'passout') {
    const l = Math.floor(S.dirty * BAL.passoutTake);
    S.dirty -= l;
    toast(`You passed out. Someone lifted ${fmt(l)}.`, 'bad');
  }
  const LOCS = Object.keys(S.plants);
  const fx = festToday();
  if (fx && where === homeScene() && (fx.n === 'Opening Day' || fx.n === 'Holiday Eve')) {
    loveUp(fx.n === 'Holiday Eve' ? 12 : 8);
    setTimeout(
      () =>
        toast(
          fx.n === 'Holiday Eve'
            ? 'Holiday Eve at home. Nathan made you a card with a fish on it. Jenn kept a plate warm. Family bond way up.'
            : 'Nathan hit a double in his opener and talked about it all through dinner. Family bond up.',
          'lvl',
        ),
      2400,
    );
  }
  for (const loc of LOCS)
    for (const p of S.plants[loc])
      if (p) {
        if (
          p.w &&
          !p.pest &&
          !(seasonI() === 3 && ['alley', 'lot', 'clear', 'farm'].includes(loc) && rnd() < 0.5)
        )
          p.days++;
        p.w = false;
      }
  if (S.heat > BAL.heatAt.lotRaid && lvl('grow') < 5 && rnd() < 0.35) {
    const ps = S.plants.lot.map((p, i) => (p ? i : -1)).filter((i) => i >= 0);
    if (ps.length) {
      const k = pick(ps);
      S.plants.lot[k] = null;
      setTimeout(
        () => toast('Cops raided the vacant lot overnight and pulled a plant. Keep your heat down.', 'bad'),
        600,
      );
    }
  }
  const hadOpener = !!(festToday() && festToday().n === 'Opening Day'),
    wasAtOpener = !!S.flags['pitch' + S.day];
  S.day++;
  S.min = 6 * 60 + 30;
  S.heat = clamp(
    S.heat -
      (BED_E[where] && where !== 'shelter' ? 20 : 12) *
        (hasT('t_ghost') ? 2 : 1) *
        (hasT('t_locket') ? 1.25 : 1) *
        (hasLookout() ? 1.5 : 1),
    0,
    100,
  );
  S.heat = Math.max(S.heat, heatFloor());
  S.rain = rnd('weather') < seasonRain();
  if (S.rain)
    for (const loc of ['alley', 'lot', 'clear', 'farm']) for (const p of S.plants[loc]) if (p) p.w = true;
  if (S.gear.can >= 3) for (const loc of LOCS) for (const p of S.plants[loc]) if (p) p.w = true;
  const comp = (lvl('player') >= 6 ? 0.01 : 0) + (hasT('t_coin') ? 0.01 : 0) + (hasT('t_chip') ? 0.02 : 0);
  const comp2 = comp * (lvl('player') >= 10 ? 2 : 1);
  if (comp2 && S.today.wagered > 0) {
    const c = Math.floor(S.today.wagered * comp2);
    if (c) {
      S.clean += c;
      toast(`Tidewater comps: ${fmt(c)} clean.`);
    }
  }
  S.today = { dirtyChips: 0, wagered: 0, cageDirty: 0 };
  if (S.props.laundry && S.laundry.dep > 0) {
    const net = Math.floor(S.laundry.dep * (1 - laundryFee()));
    S.clean += net;
    S.stats.laundered += S.laundry.dep;
    gainXP('player', Math.ceil(S.laundry.dep / 50));
    toast(`Jeret's Laundry washed ${fmt(S.laundry.dep)}. +${fmt(net)} clean.`, 'good');
    S.laundry.dep = 0;
  }
  if (S.room && (S.day - 1) % 7 === 0 && S.day > S.roomPaid) {
    const rent = motelRent();
    if (S.clean >= rent) {
      S.clean -= rent;
      led('rent', -rent);
      toast(`Paid ${fmt(rent)} motel rent (clean).`);
    } else {
      S.room = false;
      toast("Couldn't cover rent. The motel kicked you out.", 'bad');
    }
  }
  runMorning(where, { hadOpener, wasAtOpener });
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
  }
  if (where === 'jail' || where === 'passout' || where === 'shelter') {
    S.scene = 'town';
    S.px = 4 * T + 8;
    S.py = 9 * T + 8;
  } else if (INTERIORS[where] && (where !== 'motel' || S.room)) {
    S.scene = where;
    const d = INTERIORS[where];
    S.px = d.bed ? d.bed.x * T + 16 : d.exit * T + 8;
    S.py = d.bed ? d.bed.y * T + 54 : (d.h - 1) * T;
  } else {
    S.scene = 'town';
    S.px = 4 * T + 8;
    S.py = 9 * T + 8;
  }
  S.dir = 'down';
  npcs = [];
  spawnContacts();
  for (let i = 0; i < 3; i++) spawnCop();
  save();
  toast(
    `${DAYS[(S.day - 1) % 7]}, Day ${S.day}. New notes on the quest board.` +
      (S.rain ? (seasonI() === 3 ? ' Cold rain' : ' Rain') + ' watered the alley.' : '') +
      (S.gear.can >= 3 ? ' Drip system watered your pots.' : ''),
  );
}
