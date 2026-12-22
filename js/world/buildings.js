'use strict';
// ---------- BUILDINGS / SHOPS ----------
function goInside(id) {
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
  }
  if (id === homeScene() && peopleIn(id).length) {
    S.home.lastSeen = S.day;
  }
  const d = INTERIORS[id];
  S.scene = id;
  S.px = d.exit * T + 8;
  S.py = (d.h - 1) * T + 2;
  S.dir = 'up';
  toast(d.name);
  if (id === homeScene()) flHome();
}
function leaveInside() {
  const d = INTERIORS[S.scene];
  S.scene = 'town';
  S.px = d.town.x * T + 8;
  S.py = d.town.y * T + 10;
  S.dir = 'down';
}
function enter(b) {
  const h = S.min / 60;
  if ((b.kind === 'threads' || b.kind === 'rico') && famEnterHook(b.kind)) return;
  if (b.kind === 'casino' && S.fam && S.fam.nathan && famOut())
    return toast('Not with Nathan. The Tidewater is no place for a kid.', 'bad');
  if (b.kind === 'prop') {
    if (S.props[b.prop]) return goInside(b.prop);
    return propMenu(b.prop);
  }
  if (b.kind === 'rico') {
    if (h < 7) return toast("Boone's opens at 7am.");
    return booneMenu();
  }
  if (b.kind === 'threads') {
    if (h < 9 || h >= 21) return toast("Megan's is open 9am-9pm.");
    return threadsMenu();
  }
  if (b.kind === 'pawn') {
    if (h < 8 || h >= 22) return toast("Logan's is open 8am-10pm.");
    return pawnMenu();
  }
  if (b.kind === 'motel') {
    if (S.room) return goInside('motel');
    return motelMenu();
  }
  if (b.kind === 'net') {
    if (h < 7 || h >= 23) return toast("Adel's Exchange is open 7am-11pm.");
    return netMenu();
  }
  if (b.kind === 'casino') {
    if (h >= 4 && h < 10) return toast('The Tidewater opens at 10am.');
    if (heistHook(h)) return;
    return casinoMenu();
  }
  if (b.kind === 'home') {
    if (S.flags.movedIn) return toast('Jenn and Nathan live with you in Hillcrest now.');
    return goInside('home');
  }
  if (b.kind === 'fence') return slyMenu();
  if (b.kind === 'port') return inesMenu();
  if (b.kind === 'boutique') {
    if (h < 10 || h >= 20) return toast('The Boutique is open 10am-8pm.');
    return boutiqueMenu();
  }
  if (b.kind === 'ranger') return toast('The station is locked. Ranger Cole is usually out front.');
  if (b.kind === 'court') return enterCourt();
  if (b.kind === 'tavern') {
    if (h >= 3 && h < 11) return toast("Teal's opens at 11am. Closes at 3am.");
    return goInside('tavern');
  }
  if (b.kind === 'arcade') {
    if (h >= 1 && h < 10) return toast('The arcade opens at 10am.');
    return goInside('arcade');
  }
  if (b.kind === 'diner') return dinerMenu(b);
  if (b.kind === 'chop') return chopMenu();
  if (b.kind === 'pit') return pitMenu();
  if (b.kind === 'hangar') return hangarMenu();
  if (b.kind === 'yacht') return yachtMenu();
  if (b.kind === 'resort') return resortMenu();
}
function boutiqueMenu() {
  const acts = [];
  const items = Object.keys(WEAR)
    .filter((k) => WEAR[k].lux)
    .map((k) => ({
      id: k,
      name: WEAR[k].name,
      d: `${SLOT_NAMES[WEAR[k].slot]} · +${WEAR[k].style} drip`,
      cost: WEAR[k].p,
    }))
    .concat(
      ['t_watch', 't_rollie'].map((k) => ({
        id: k,
        name: TRINKETS[k].name,
        d: TRINKETS[k].d,
        cost: TRINKETS[k].cost,
      })),
    );
  const rows = shopGrid(
    items.map((it) => ({
      id: it.id,
      name: it.name,
      desc: it.d,
      price: it.cost,
      clean: true,
      f: () => {
        if (S.clean < it.cost) return;
        if (addItem(it.id, 1) > 0) return toast('Backpack full.', 'bad');
        S.clean -= it.cost;
        toast('Bought ' + it.name, 'good');
        boutiqueMenu();
      },
    })),
    acts,
  );
  openModal(
    'Hillcrest Boutique',
    `<p>"We accept clean money only. Naturally."</p>${shopWallet(true)}<p class="k">Drip from your outfit and watches raises what buyers pay.</p>${rows}`,
    [closeBtn],
    acts,
  );
}
function busMenu() {
  const free = hasT('t_compass');
  const opts = DISTRICTS.filter(
    (d) => d.id !== 'bay' && S.visited[d.id] && distOpen(d) && d.id !== curDist().id,
  );
  openModal(
    'Bus stop',
    `<p>Where to?</p><p class="k">${free ? 'Your Old Compass gets you there free and instantly.' : '$5 fare, takes 30 minutes.'} Only districts you've already visited.</p>`,
    opts
      .map((d) => ({
        l: d.name,
        dis: !free && S.dirty + S.clean < 5,
        f: () => {
          if (!free) {
            pay(5);
            S.min += 30;
          }
          const b = BUS.find((x) => x.d === d.id);
          S.px = b.x * T + 8;
          S.py = (b.y + 1) * T + 4;
          S.dir = 'down';
          closeModal();
          npcs = npcs.filter((n) => n.type === 'contact');
          toast(`You ride the bus to ${d.name}.`);
        },
      }))
      .concat([closeBtn]),
  );
}
function propMenu(id) {
  const p = PROPS[id],
    sp = propSplit(id),
    share = p.dirtyShare || 0;
  openModal(
    p.name + ' · FOR SALE',
    `<p>${p.d}</p><p>Asking <b style="color:var(--amber)">${fmt(p.cost)}</b>${
      share
        ? `. The seller takes up to <b>${fmt(Math.floor(p.cost * share))}</b> of it in dirty cash, the rest clean.`
        : ' in clean money. The realtor needs a paper trail.'
    }</p><p class="k">You have ${fmt(S.clean)} clean${share ? ` and ${fmt(S.dirty)} dirty. You'd pay ${fmt(sp.dirty)} dirty and ${fmt(sp.clean)} clean` : ''}.</p>`,
    [
      {
        l: 'Buy it',
        dis: !sp.ok,
        f: () => {
          const s2 = propSplit(id);
          if (!s2.ok) return;
          S.dirty -= s2.dirty;
          S.clean -= s2.clean;
          S.props[id] = true;
          S.rep += 15;
          closeModal();
          toast(`You own ${p.name}!`, 'lvl');
          if (!(S.cs && S.cs.prop)) csPlay('prop', () => goInside(id));
          else goInside(id);
        },
      },
      closeBtn,
    ],
  );
}
function booneMenu() {
  // One purchase: pay, add to the backpack, refresh the menu
  const buy = (id, c) => () => {
    if (addItem(id, 1) > 0) toast('Backpack full.', 'bad');
    else if (!pay(c)) removeItem(id, 1);
    else toast('Bought ' + ITEMS[id].name);
    booneMenu();
  };
  const card = (id, c, lockIf, lockTxt) => ({
    id,
    price: c,
    lock: lockIf ? lockTxt || 'Later in the story' : '',
    f: buy(id, c),
  });
  const seeds = SKEYS.map((k) => {
    const c = Math.round(STRAINS[k].seed * seedMult());
    return card('seed_' + k, c, !strainOK(k));
  });
  const acts = [];
  const grid = shopGrid(
    [
      { h: 'Grow' },
      ...seeds,
      card('fert', 25),
      card('spray', 12, !unl('glue')),
      {
        name: 'Flower pot',
        desc: `Another pot in the alley. You have ${S.potsOwned} of ${S.potsMax}.`,
        icon: potIcon(),
        price: 50,
        owned: S.potsOwned >= S.potsMax ? 'Alley full' : '',
        f: () => {
          if (pay(50)) {
            S.potsOwned++;
            toast('New pot set up in the alley');
          }
          booneMenu();
        },
      },
      { h: 'Everyday' },
      card('groceries', 8),
      card('drink', 8),
      card('petfood', 4),
      ...(sq('fair').st === 2 && !countItem('poster') ? [card('poster', 20)] : []),
      { h: 'Behind the counter' },
      card('narcan', 40, !unl('white')),
      card('strips', 5, !unl('white')),
    ],
    acts,
  );
  openModal(
    "Boone's Corner Store",
    `<p>"Cash only. I don't ask, you don't tell."</p>${shopWallet()}
  <p class="k">Pays with dirty cash first. New strains unlock as the story moves on. Seeds are ${lvl('grow') >= 7 ? '20% off (Grower Lv7)' : 'full price'}.</p>${grid}`,
    [closeBtn],
    acts,
  );
}
function pawnMenu() {
  const acts = [];
  const again = () => pawnMenu();
  const gear = GEAR.map((g) => {
    const own = S.gear[g.id] >= g.lv,
      prev = S.gear[g.id] >= g.lv - 1,
      reqOK = !g.req || lvl(g.req[0]) >= g.req[1];
    return {
      name: g.name,
      desc: g.d,
      icon: gearIcon(g.id),
      price: g.cost,
      owned: own,
      lock: !prev ? 'Needs the one before' : !reqOK ? `Needs ${SKILLS[g.req[0]].name} Lv${g.req[1]}` : '',
      f: () => {
        if (pay(g.cost)) {
          S.gear[g.id] = g.lv;
          toast('Got the ' + g.name + '!', 'good');
        }
        pawnMenu();
      },
    };
  });
  const tool = (id, price) => ({
    id,
    price,
    noHave: true,
    owned: countOwned(id) > 0,
    f: () => buyOne(id, price, 0, again),
  });
  const grid = shopGrid(
    [
      { h: 'Upgrades' },
      ...gear,
      ...(sq('pete').st === 1 ? [{ h: 'For Sterling' }, tool('parts', 600)] : []),
      { h: 'Self defense & hardware' },
      ...[
        ['w_knucks', 80],
        ['w_bat', 120],
        ['w_taser', 300],
        ['crowbar', 60],
      ].map(([id, c]) => tool(id, c)),
    ],
    acts,
  );
  const fv = fenceValue();
  acts.push(() => {
    sellLoot(0.4, true, 'Logan');
    pawnMenu();
  });
  const sell = `<div class="shop-h">Sell</div><div class="item"><div><b>Sell "secondhand" goods</b><br><span class="k">Logan pays 40% of value, in clean money, and doesn't ask. Sly pays 70% in dirty cash.</span></div><button class="mini" data-a="${acts.length - 1}" ${fv ? '' : 'disabled'}>${fmt(Math.round(fv * 0.4))}</button></div>`;
  openModal(
    "Logan's Pawn & Hardware",
    `<p>"Everything's secondhand. Nothing's stolen. Officially."</p>${shopWallet()}${grid}${sell}`,
    [{ l: 'Furniture floor', f: furnMenu }, closeBtn],
    acts,
  );
}
function peteMenu() {
  const fishInv = S.inv
    .slice(0, invSize())
    .map((s, i) => (s && (ITEMS[s.id].type === 'fish' || ITEMS[s.id].type === 'trash') ? i : -1))
    .filter((i) => i >= 0);
  const total = fishInv.reduce((a, i) => a + ITEMS[S.inv[i].id].p * S.inv[i].n * fishMult(S.inv[i].id), 0);
  const q = S.active.find((a) => a.type === 'bringfish');
  const btns = [];
  if (!S.pp || S.pp.day !== S.day) {
    const opts = FISH.filter(
      (f) =>
        f.pool.includes('ocean') &&
        !LEGENDS.includes(f.id) &&
        !f.exotic &&
        f.diff <= Math.min(RODS[S.gear.rod || 0].tier, 2 + Math.floor(lvl('fish') / 2)),
    );
    S.pp = { day: S.day, id: pick(opts).id, done: false };
  }
  const pf = FISH.find((f) => f.id === S.pp.id),
    ppPay = Math.round(ITEMS['fish_' + pf.id].p * 3 * fishChMult());
  if (!S.pp.done)
    btns.push({
      l: `Sterling's pick: ${pf.name} (${fmt(ppPay)} clean)`,
      dis: countItem('fish_' + pf.id) < 1,
      f: () => {
        removeItem('fish_' + pf.id, 1);
        S.pp.done = true;
        S.clean += ppPay;
        led('fish', ppPay);
        gainXP('fish', 25);
        S.stats.peteP = (S.stats.peteP || 0) + 1;
        toast(`Sterling grins. "That's the one." +${fmt(ppPay)} clean.`, 'good');
        peteMenu();
      },
    });
  if (q)
    btns.push({
      l: `Hand over ${ITEMS['fish_' + q.fid].name}`,
      dis: countItem('fish_' + q.fid) < 1,
      f: () => {
        removeItem('fish_' + q.fid, 1);
        closeModal();
        completeQuest(q);
      },
    });
  btns.push(
    {
      l: `Sell all fish (${fmt(total)} clean)`,
      dis: !total,
      f: () => {
        sellFish('Sterling');
        peteMenu();
      },
    },
    {
      l: `On the hook: ${(BAITS.find((b) => b[0] === (S.baitSel || 'bait')) || BAITS[0])[1]}`,
      f: () => {
        const i = BAITS.findIndex((b) => b[0] === (S.baitSel || 'bait'));
        S.baitSel = BAITS[(i + 1) % BAITS.length][0];
        peteMenu();
      },
    },
    closeBtn,
  );
  const A = SKILLS.fish.name;
  const bait = (id, n, c) => ({
    id,
    qty: n,
    price: c,
    f: () => {
      if (addItem(id, n) > 0) return toast('Backpack full.', 'bad');
      pay(c);
      peteMenu();
    },
  });
  const rod = (i, lockTxt) => ({
    name: RODS[i].name,
    desc: `Hooks fish up to ★${RODS[i].tier}.`,
    icon: icon('rod'),
    price: RODS[i].cost,
    owned: S.gear.rod >= i,
    lock: lockTxt,
    f: () => {
      pay(RODS[i].cost);
      S.gear.rod = i;
      if (!countItem('rod')) addItem('rod', 1);
      toast(
        i === 4
          ? 'Tournament Pro rod! The rarest fish take notice.'
          : `${RODS[i].name}! Now you can hook ★${RODS[i].tier} fish.`,
        i === 4 ? 'lvl' : 'good',
      );
      peteMenu();
    },
  });
  const acts = [];
  const grid = shopGrid(
    [
      { h: 'Bait' },
      bait('bait', 10, 15),
      bait('bait_shrimp', 10, 35),
      { ...bait('bait_squid', 10, 70), lock: lvl('fish') < 3 ? `Needs ${A} Lv3` : '' },
      { h: 'Gear' },
      {
        name: 'Bamboo rod',
        desc: 'A starter rod. Hold it by the water and press E to cast.',
        icon: icon('rod'),
        price: 25,
        owned: countItem('rod') > 0,
        f: () => {
          if (addItem('rod', 1) > 0) return toast('Backpack full.', 'bad');
          pay(25);
          toast('Got a fishing rod!', 'good');
          peteMenu();
        },
      },
      rod(1, lvl('fish') < 2 ? `Needs ${A} Lv2` : ''),
      {
        id: 'crabpot',
        price: 120,
        lock: lvl('fish') < 2 ? `Needs ${A} Lv2` : '',
        f: () => {
          if (addItem('crabpot', 1) > 0) return toast('Backpack full.', 'bad');
          pay(120);
          toast('Hold it by the water and press E to drop it.', 'good');
          peteMenu();
        },
      },
      rod(4, lvl('fish') < 8 || !crossOK(RODS[4].cross) ? `Needs ${A} Lv8, ${crossTxt(RODS[4].cross)}` : ''),
    ],
    acts,
  );
  openModal(
    "Sterling's Bait & Fish",
    `<p class="k" style="margin:0 0 6px"><b>Market today:</b> ${fishMarket()
      .hot.map((k) => FISH.find((f) => f.id === k).name)
      .join(
        ' and ',
      )} sell for +50%. Too much ${FISH.find((f) => f.id === fishMarket().glut[0]).name} around: −40%.<br><b>Rods:</b> ${RODS.map((r, i) => `${r.name} (★${r.tier})${i === (S.gear.rod || 0) ? ' ✓' : ''}${r.cost && i > (S.gear.rod || 0) ? ` (Angler ${r.req}${r.cross ? ', ' + crossTxt(r.cross) : ''})` : ''}`).join(' · ')}. Better rods hook bigger, rarer, tougher fish. Bubbling water = a hot spot: faster bites, rarer fish.</p><p class="k" style="margin:0 0 6px"><b>Sterling's pick today:</b> ${S.pp.done ? 'done, come back tomorrow' : `a ${pf.name}, pays triple in clean cash`}.</p><p>"${pick(["Ocean don't care who you are, kid.", 'Fish money spends clean. Nobody audits a mackerel.', 'Rain brings up the snapper. Night brings the squid and eels.', "Folks say there's a Kingfish out there. Gold as a coin."])}"</p>
  <p class="k">Sterling buys fish for clean cash. Fiberglass rod needs Angler Lv2. Bait makes fish bite faster.</p>${q ? `<p>Order: ${ITEMS['fish_' + q.fid].name}</p>` : ''}${shopWallet()}${grid}`,
    btns,
    acts,
  );
}
// Give the room up: no refund, no more Monday rent. You can rent again later at the desk.
function motelCheckOut() {
  if ((S.chests.motel || []).some(Boolean)) return toast('Empty the room chest before you check out.', 'bad');
  openModal(
    'Check out',
    `<p>Hand back the key? No refund, and no more ${fmt(motelRent())} rent on Mondays. You can rent again later for $400.</p>`,
    [
      {
        l: 'Check out',
        f: () => {
          S.room = false;
          S.roomPaid = 0;
          for (const c of S.crew || []) if (c.where === 'motel') c.where = 'alley';
          closeModal();
          leaveInside();
          toast('You checked out of the Seaview Motel. No more rent.', 'good');
        },
      },
      closeBtn,
    ],
  );
}
function motelMenu() {
  openModal(
    'Seaview Motel',
    `<p>The manager looks you up and down. "First week plus deposit, $400. Clean money. I don't want trouble."</p><p class="k">You get a room with a bed and a chest. After your first week, ${fmt(motelRent())} rent every Monday. Check out any time from your room.</p>`,
    [
      {
        l: 'Rent a room ($400 clean)',
        dis: S.clean < 400,
        f: () => {
          S.clean -= 400;
          S.room = true;
          // the $400 covers today and the next six days; the first Monday rent after that is the first charge
          S.roomPaid = S.day + 6;
          toast('You got a room!', 'good');
          closeModal();
          goInside('motel');
        },
      },
      closeBtn,
    ],
  );
}
