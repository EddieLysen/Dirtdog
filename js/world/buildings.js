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
  const rows = items
    .map((it) => {
      acts.push(() => {
        if (S.clean < it.cost) return;
        if (addItem(it.id, 1) > 0) return toast('Backpack full.', 'bad');
        S.clean -= it.cost;
        toast('Bought ' + it.name, 'good');
        boutiqueMenu();
      });
      return `<div class="item"><img class="ic" src="${icon(it.id)}" alt=""><div><b>${it.name}</b> ${haveTag(it.id)}<br><span class="k">${it.d}</span></div><button class="mini" data-a="${acts.length - 1}" ${S.clean < it.cost ? 'disabled' : ''}>${fmt(it.cost)}</button></div>`;
    })
    .join('');
  openModal(
    'Hillcrest Boutique',
    `<p>"We accept clean money only. Naturally."</p><p class="k">Clean cash ${fmt(S.clean)}. Drip from your outfit and watches raises what buyers pay.</p>${rows}`,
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
  const p = PROPS[id];
  openModal(
    p.name + ' · FOR SALE',
    `<p>${p.d}</p><p>Asking <b style="color:var(--amber)">${fmt(p.cost)}</b> in clean money. The realtor needs a paper trail.</p><p class="k">You have ${fmt(S.clean)} clean.</p>`,
    [
      {
        l: 'Buy it',
        dis: S.clean < p.cost,
        f: () => {
          S.clean -= p.cost;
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
  const items = [
    { l: `Narcan ${fmt(40)}`, c: 40, id: 'narcan', lock: !unl('white') },
    { l: `Test strips ${fmt(5)}`, c: 5, id: 'strips', lock: !unl('white') },
    { l: `Bug spray ${fmt(12)}`, c: 12, id: 'spray', lock: !unl('glue') },
    ...SKEYS.map((k) => ({
      l: `${STRAINS[k].name} seeds ${fmt(Math.round(STRAINS[k].seed * seedMult()))}`,
      c: Math.round(STRAINS[k].seed * seedMult()),
      id: 'seed_' + k,
      lock: !strainOK(k),
    })),
    { l: `Fertilizer ${fmt(25)}`, c: 25, id: 'fert' },
    ...(sq('fair').st === 2 && !countItem('poster')
      ? [{ l: `Poster kit ${fmt(20)}`, c: 20, id: 'poster' }]
      : []),
    { l: `Groceries ${fmt(8)}`, c: 8, id: 'groceries' },
    { l: `Pet food ${fmt(4)}`, c: 4, id: 'petfood' },
    { l: `Energy drink ${fmt(8)}`, c: 8, id: 'drink' },
    { l: `Flower pot ${fmt(50)}`, c: 50, pot: true, lock: S.potsOwned >= S.potsMax },
  ];
  openModal(
    "Boone's Corner Store",
    `<p>"Cash only. I don't ask, you don't tell."</p>
  <p class="k">Pays with dirty cash first. Alley pots ${S.potsOwned}/${S.potsMax}.<br>New strains unlock as the story moves on. Seeds are ${lvl('grow') >= 7 ? '20% off (Grower Lv7)' : 'full price'}.</p>`,
    [
      ...items.map((it) => ({
        l: it.l + (it.lock ? ' (locked)' : ''),
        have: it.lock ? null : it.id,
        dis: it.lock || S.dirty + S.clean < it.c,
        f: () => {
          if (it.pot) {
            if (pay(it.c)) {
              S.potsOwned++;
              toast('New pot set up in the alley');
            }
          } else {
            if (addItem(it.id, 1) > 0) {
              toast('Backpack full.', 'bad');
            } else if (!pay(it.c)) {
              removeItem(it.id, 1);
            } else toast('Bought ' + ITEMS[it.id].name);
          }
          booneMenu();
        },
      })),
      closeBtn,
    ],
  );
}
function pawnMenu() {
  const acts = [];
  const rows = GEAR.map((g) => {
    const own = S.gear[g.id] >= g.lv,
      prev = S.gear[g.id] >= g.lv - 1,
      reqOK = !g.req || lvl(g.req[0]) >= g.req[1];
    let btn;
    if (own) btn = '<span class="up">OWNED</span>';
    else {
      acts.push(() => {
        if (pay(g.cost)) {
          S.gear[g.id] = g.lv;
          toast('Got the ' + g.name + '!', 'good');
        }
        pawnMenu();
      });
      btn = `<button class="mini" data-a="${acts.length - 1}" ${!prev || !reqOK || S.dirty + S.clean < g.cost ? 'disabled' : ''}>${fmt(g.cost)}</button>`;
    }
    return `<div class="item"><div><b>${g.name}</b><br><span class="k">${g.d}${g.req ? ` Needs ${SKILLS[g.req[0]].name} Lv${g.req[1]}.` : ''}${!prev ? ' Needs the previous upgrade.' : ''}</span></div>${btn}</div>`;
  }).join('');
  const again = () => pawnMenu();
  let more =
    (sq('pete').st === 1
      ? '<p style="margin-top:14px"><b>For Sterling</b></p>' + shopRow('parts', 600, acts, again)
      : '') +
    '<p style="margin-top:14px"><b>Self defense & hardware</b></p>' +
    [
      ['w_knucks', 80],
      ['w_bat', 120],
      ['w_taser', 300],
      ['crowbar', 60],
    ]
      .map(([id, c]) => shopRow(id, c, acts, again))
      .join('');
  const fv = fenceValue();
  acts.push(() => {
    sellLoot(0.4, true, 'Logan');
    pawnMenu();
  });
  more += `<div class="item"><div><b>Sell "secondhand" goods</b><br><span class="k">Logan pays 40% of value, in clean money, and doesn't ask. Sly pays 70% in dirty cash.</span></div><button class="mini" data-a="${acts.length - 1}" ${fv ? '' : 'disabled'}>${fmt(Math.round(fv * 0.4))}</button></div>`;
  openModal(
    "Logan's Pawn & Hardware",
    `<p>"Everything's secondhand. Nothing's stolen. Officially."</p>${rows}${more}`,
    [{ l: 'Furniture floor', f: furnMenu }, { l: `Scrap trade (${S.scrap || 0})`, f: scrapMenu }, closeBtn],
    acts,
  );
}
function peteMenu() {
  const fishInv = S.inv
    .slice(0, invSize())
    .map((s, i) => (s && (ITEMS[s.id].type === 'fish' || ITEMS[s.id].type === 'trash') ? i : -1))
    .filter((i) => i >= 0);
  const total = fishInv.reduce((a, i) => a + ITEMS[S.inv[i].id].p * S.inv[i].n, 0);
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
    ppPay = ITEMS['fish_' + pf.id].p * 3;
  if (!S.pp.done)
    btns.push({
      l: `Sterling's pick: ${pf.name} (${fmt(ppPay)} clean)`,
      dis: countItem('fish_' + pf.id) < 1,
      f: () => {
        removeItem('fish_' + pf.id, 1);
        S.pp.done = true;
        S.clean += ppPay;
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
      l: 'Bamboo rod $25',
      have: 'rod',
      dis: countItem('rod') > 0 || S.dirty + S.clean < 25,
      f: () => {
        if (addItem('rod', 1) > 0) return toast('Backpack full.', 'bad');
        pay(25);
        toast('Got a fishing rod!', 'good');
        peteMenu();
      },
    },
    {
      l: 'Fiberglass rod $350',
      dis: S.gear.rod > 0 || lvl('fish') < 2 || S.dirty + S.clean < 350,
      f: () => {
        pay(350);
        S.gear.rod = 1;
        if (!countItem('rod')) addItem('rod', 1);
        toast('Fiberglass rod! Now you can hook ★4 fish.', 'good');
        peteMenu();
      },
    },
    {
      l: 'Worms ×10 $15',
      have: 'bait',
      dis: S.dirty + S.clean < 15,
      f: () => {
        if (addItem('bait', 10) > 0) return toast('Backpack full.', 'bad');
        pay(15);
        peteMenu();
      },
    },
    {
      l: 'Shrimp ×10 $35',
      have: 'bait_shrimp',
      dis: S.dirty + S.clean < 35,
      f: () => {
        if (addItem('bait_shrimp', 10) > 0) return toast('Backpack full.', 'bad');
        pay(35);
        peteMenu();
      },
    },
    {
      l: lvl('fish') < 3 ? 'Squid ×10 (Angler 3)' : 'Squid ×10 $70',
      have: 'bait_squid',
      dis: lvl('fish') < 3 || S.dirty + S.clean < 70,
      f: () => {
        if (addItem('bait_squid', 10) > 0) return toast('Backpack full.', 'bad');
        pay(70);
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
    {
      l: lvl('fish') < 2 ? 'Crab pot (Angler 2)' : 'Crab pot $120',
      have: 'crabpot',
      dis: lvl('fish') < 2 || S.dirty + S.clean < 120,
      f: () => {
        if (addItem('crabpot', 1) > 0) return toast('Backpack full.', 'bad');
        pay(120);
        toast('Hold it by the water and press E to drop it.', 'good');
        peteMenu();
      },
    },
    {
      l: S.gear.rod >= 4 ? 'Tournament Pro (owned)' : `Tournament Pro rod $6,000`,
      dis: S.gear.rod >= 4 || lvl('fish') < 8 || !crossOK(RODS[4].cross) || S.dirty + S.clean < 6000,
      f: () => {
        pay(6000);
        S.gear.rod = 4;
        if (!countItem('rod')) addItem('rod', 1);
        toast('Tournament Pro rod! The rarest fish take notice.', 'lvl');
        peteMenu();
      },
    },
    closeBtn,
  );
  openModal(
    "Sterling's Bait & Fish",
    `<p class="k" style="margin:0 0 6px"><b>Market today:</b> ${fishMarket()
      .hot.map((k) => FISH.find((f) => f.id === k).name)
      .join(
        ' and ',
      )} sell for +50%. Too much ${FISH.find((f) => f.id === fishMarket().glut[0]).name} around: −40%.<br><b>Rods:</b> ${RODS.map((r, i) => `${r.name} (★${r.tier})${i === (S.gear.rod || 0) ? ' ✓' : ''}${r.cost && i > (S.gear.rod || 0) ? ` (Angler ${r.req}${r.cross ? ', ' + crossTxt(r.cross) : ''})` : ''}`).join(' · ')}. Better rods hook bigger, rarer, tougher fish. Bubbling water = a hot spot: faster bites, rarer fish.</p><p class="k" style="margin:0 0 6px"><b>Sterling's pick today:</b> ${S.pp.done ? 'done, come back tomorrow' : `a ${pf.name}, pays triple in clean cash`}.</p><p>"${pick(["Ocean don't care who you are, kid.", 'Fish money spends clean. Nobody audits a mackerel.', 'Rain brings up the snapper. Night brings the squid and eels.', "Folks say there's a Kingfish out there. Gold as a coin."])}"</p>
  <p class="k">Sterling buys fish for clean cash. Fiberglass rod needs Angler Lv2. Bait makes fish bite faster.</p>${q ? `<p>Order: ${ITEMS['fish_' + q.fid].name}</p>` : ''}`,
    btns,
  );
}
function motelMenu() {
  openModal(
    'Seaview Motel',
    `<p>The manager looks you up and down. "First week plus deposit, $400. Clean money. I don't want trouble."</p><p class="k">You get a room with a bed and a chest. $200 rent every Monday.</p>`,
    [
      {
        l: 'Rent a room ($400 clean)',
        dis: S.clean < 400,
        f: () => {
          S.clean -= 400;
          S.room = true;
          toast('You got a room!', 'good');
          closeModal();
          goInside('motel');
        },
      },
      closeBtn,
    ],
  );
}
