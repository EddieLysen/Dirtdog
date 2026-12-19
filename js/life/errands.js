'use strict';
// ---------- PHONE: ERRANDS ----------
// Shortcuts for things you'd otherwise walk across town for. Each costs a fee, time or risk, so walking still pays.
const RIDE_FARE = 40,
  RIDE_MIN = 45,
  PICKUP_FEE = 50,
  DROP_MAX = 10;
const ER_LIST = [
  [
    'Delivery',
    'Seeds, groceries, bait and more to your door. 25% fee, arrives tomorrow morning.',
    () => deliveryMenu(),
  ],
  ['Pay bills', "Jess's support, court costs, and money for the house.", () => billsMenu()],
  [
    'Contacts',
    'Your regulars and how much they trust you. Text a 3-star regular to meet up.',
    () => contactsMenu(),
  ],
  [
    'Rideshare',
    `Get dropped in any district you've unlocked. ${fmt(RIDE_FARE)} and ${RIDE_MIN} minutes.`,
    () => rideMenu(),
  ],
  ['Big order', 'When a regular texts a big order, see it and hand it over here.', () => bulkMenu()],
  [
    'Businesses',
    'The car wash, scanner, Boardwalk stall, exports and the rest. One opens each late chapter.',
    () => bizMenu(),
  ],
  ['Crew jobs', 'Send your crew on a drop or have them bring product from a stash.', () => crewJobs()],
  ['Check the stash', 'What is in every stash, fridge and trunk, from anywhere.', () => stashView()],
];
// Day labor: a way back up when you're nearly broke. Clean pay, half a day, once a day.
const LABOR_MAX = 600;
const laborPay = () => 90 + 30 * S.story.ch;
// Also open on a slow day in the first two chapters: nothing to pick and nothing to sell.
// Slow-day shifts are capped at three a week; being nearly broke always opens it.
const LABOR_WEEK = 3;
const laborBroke = () => S.dirty + S.clean + ((S.bank && S.bank.bal) || 0) < LABOR_MAX;
const laborWk = () => {
  const wk = Math.floor((S.day - 1) / 7);
  if (!S.laborWk || S.laborWk.wk !== wk) S.laborWk = { wk, n: 0 };
  return S.laborWk;
};
const laborOpen = () => laborBroke() || (S.story.ch <= 1 && slowDay() && laborWk().n < LABOR_WEEK);
function laborMenu() {
  const done = S.laborDay === S.day,
    late = S.min / 60 >= 20 || S.min / 60 < 6;
  openModal(
    'Day labor',
    `<p>A guy with a truck picks up whoever is standing outside Boone's. Loading, hauling, no questions.</p><p>Pays <b style="color:var(--green)">${fmt(laborPay())} clean</b> for 4 hours and 30 energy. Once a day, daytime only.</p><p class="k">${laborBroke() ? `This shows up when you have less than ${fmt(LABOR_MAX)} to your name. It is a way back up, not a career.` : `A slow day: nothing to pick and nothing to sell. Slow-day shifts this week: ${laborWk().n} of ${LABOR_WEEK}.`}</p>`,
    [
      {
        l: done ? 'Already worked today' : late ? 'The truck is gone for the night' : 'Work the shift',
        dis: done || late || S.energy < 30,
        f: () => {
          S.laborDay = S.day;
          if (!laborBroke()) laborWk().n++;
          S.energy -= 30;
          S.min += 240;
          S.clean += laborPay();
          led('jobs', laborPay());
          S.stats.labor = (S.stats.labor || 0) + 1;
          closeModal();
          toast(`Four hours of boxes. +${fmt(laborPay())} clean.`, 'good');
        },
      },
      erBack,
    ],
  );
}
function errandsApp() {
  const list = laborOpen()
    ? [
        [
          'Day labor',
          `${slowDay() ? 'Slow day?' : 'Nearly broke?'} Four hours of honest work for ${fmt(laborPay())} clean.`,
          () => laborMenu(),
        ],
        ...ER_LIST,
      ]
    : ER_LIST;
  return errandsList(list);
}
function errandsList(ER_LIST) {
  const acts = ER_LIST.map((e) => e[2]);
  openModal(
    'Errands',
    ER_LIST.map(
      (e, i) =>
        `<div class="item"><div><b>${e[0]}</b><br><span class="k">${e[1]}</span></div><button class="mini" data-a="${i}">Open</button></div>`,
    ).join(''),
    [{ l: 'Back', f: phoneMenu }],
    acts,
  );
}
const erBack = { l: 'Back', f: () => errandsApp() };
// ----- bills -----
function billsMenu() {
  const F = S.family,
    acts = [],
    rows = [];
  const line = (t, d, amt, f, dis) => {
    acts.push(f);
    rows.push(
      `<div class="item"><div><b>${t}</b><br><span class="k">${d}</span></div><button class="mini" data-a="${acts.length - 1}" ${dis || S.dirty + S.clean < amt ? 'disabled' : ''}>Pay ${fmt(amt)}</button></div>`,
    );
  };
  if (F && F.owed > 0)
    line(
      "Mia's support (Jess)",
      `Due Day ${F.due}${S.day >= F.due ? ', today or late' : ''}.`,
      F.owed,
      () => {
        const late = S.day >= F.due;
        if (!pay(F.owed)) return;
        F.owed = 0;
        F.paid = (F.paid || 0) + 1;
        F.rel = Math.min(100, F.rel + (late ? 5 : 10));
        sms('Jess', 'Got it. Thanks.');
        checkDrawing();
        billsMenu();
      },
    );
  if (S.courtDebt > 0)
    line('Court costs', 'Unpaid fines from the county.', S.courtDebt, () => {
      if (!pay(S.courtDebt)) return;
      S.courtDebt = 0;
      toast('Court costs paid.', 'good');
      billsMenu();
    });
  if (S.flags.metFamily && !flAway())
    line(
      'Send money for the house',
      S.home.sent === S.day
        ? 'Already sent today.'
        : "Clean money, so she\u2063 doesn't ask questions. Family bond up a little.",
      200,
      () => {
        if (S.clean < 200) return toast('This one has to be clean money.', 'bad');
        S.clean -= 200;
        S.home.sent = S.day;
        loveUp(3);
        sms('Jenn', 'Saw the transfer. Thank you ❤');
        billsMenu();
      },
      S.home.sent === S.day || S.clean < 200,
    );
  openModal('Pay bills', rows.join('') || '<p>Nothing due. Look at you.</p>', [erBack], acts);
}
// ----- contacts -----
function contactsMenu() {
  const acts = [];
  const list = Object.entries(S.regs || {})
    .filter(([, r]) => r.deals > 0 && !r.gone)
    .sort((a, b) => b[1].deals - a[1].deals);
  const rows = list
    .map(([id, r]) => {
      const t = regTrust(r),
        d = DISTRICTS.find((x) => x.id === r.dist);
      const can = !r.burned && t >= 3 && (S.regText || {})[id] !== S.day;
      acts.push(() => regMeet(id));
      return `<div class="item"><div><b>${r.name}</b> <span style="color:var(--amber)">${'★'.repeat(t)}${'☆'.repeat(REG_MAX_TRUST - t)}</span><br><span class="k">${d ? d.name : ''} · ${r.deals} deal${r.deals > 1 ? 's' : ''}${r.burned ? ' · <b style="color:var(--red)">won\'t buy from you</b>' : ''}${(S.regText || {})[id] === S.day ? ' · texted today' : ''}</span></div><button class="mini" data-a="${acts.length - 1}" ${can ? '' : 'disabled'}>Text</button></div>`;
    })
    .join('');
  openModal(
    'Contacts',
    `<p class="k">Regulars at 3 stars or more come meet you when you text, once a day each. You have to be in their part of town.</p>${rows || "<p>No regulars yet. Sell to the same faces and they'll start remembering you.</p>"}`,
    [erBack],
    acts,
  );
}
function regMeet(id) {
  const r = S.regs[id];
  if (!r || r.burned || regTrust(r) < 3) return;
  if (S.scene !== 'town') return toast('Step outside first.', 'bad');
  const here = districtAt(S.px, S.py);
  if (here.id !== r.dist) {
    const d = DISTRICTS.find((x) => x.id === r.dist);
    return toast(`${r.name} only buys in ${d ? d.name : 'their part of town'}.`, 'bad');
  }
  const n0 = npcs.length;
  spawnBuyer();
  const n = npcs[npcs.length - 1];
  if (npcs.length === n0 || !n || n.type !== 'buyer')
    return toast('No good spot to meet right now. Try again.', 'bad');
  n.reg = id;
  n.look = r.look;
  n.undercover = false;
  n.dist = r.dist;
  n.life = 600;
  n.price = Math.round(n.price * (1 + 0.04 * regTrust(r)));
  (S.regText = S.regText || {})[id] = S.day;
  closeModal();
  if (phoneOn) phoneExit();
  sms(r.name, pick(['omw', 'be there in 5', 'same spot?', 'coming now, have it ready']));
}
// ----- rideshare -----
function rideMenu() {
  const acts = [];
  const opts = DISTRICTS.filter((d) => d.id !== 'bay' && distOpen(d) && S.visited[d.id]);
  const here = S.scene === 'town' ? districtAt(S.px, S.py).id : null;
  const rows = opts
    .map((d) => {
      acts.push(() => rideTo(d.id));
      return `<div class="item"><div><b>${d.name}</b><br><span class="k">${d.sub || ''}</span></div><button class="mini" data-a="${acts.length - 1}" ${d.id === here || S.dirty + S.clean < RIDE_FARE ? 'disabled' : ''}>${d.id === here ? 'Here' : fmt(RIDE_FARE)}</button></div>`;
    })
    .join('');
  openModal(
    'Rideshare',
    `<p class="k">${fmt(RIDE_FARE)} a ride, ${RIDE_MIN} minutes. Drivers don't go to Bayside Island (take the ferry), and they won't pick you up in a chase.</p>${rows}`,
    [erBack],
    acts,
  );
}
function rideTo(id) {
  const d = DISTRICTS.find((x) => x.id === id);
  if (!d) return;
  if (npcs.some((n) => n.chase)) return toast('No driver is picking you up in the middle of a chase.', 'bad');
  if (!pay(RIDE_FARE)) return toast('Not enough cash.', 'bad');
  if (S.scene !== 'town') {
    const I = INTERIORS[S.scene];
    S.scene = 'town';
    if (I && I.town) {
      S.px = I.town.x * T + 8;
      S.py = I.town.y * T + 10;
    }
  }
  if (S.driving) {
    S.driving = false;
    S.car.px = S.px;
    S.car.py = S.py;
  }
  const [px, py] = findWalk(Math.floor(d.x + d.w / 2), Math.floor(d.y + d.h / 2));
  S.px = px;
  S.py = py;
  S.min += RIDE_MIN;
  S.stats.rides = stt('rides') + 1;
  closeModal();
  if (phoneOn) phoneExit();
  toast(`Your driver drops you in ${d.name}.`, 'good');
}
// ----- crew jobs -----
const bagValue = (id) => {
  const hard = id.startsWith('hd_'),
    k = id.replace('bag_', '').replace('hd_', '');
  return Math.round((hard ? HARD[k].price || 200 : STRAINS[k].base) * priceMult());
};
function crewJobs() {
  S.crew = S.crew || [];
  const acts = [];
  const held = PRODUCT_IDS.reduce((a, id) => a + countItem(id), 0);
  const rows = S.crew
    .map((c) => {
      const busy = c.job === S.day;
      acts.push(() => crewDrop(c));
      const a1 = acts.length - 1;
      acts.push(() => crewPickupMenu(c));
      return `<div class="item"><div><b>${c.name}</b> · ${CREW_ROLES[c.role].name}<br><span class="k">${busy ? 'Busy until tomorrow.' : `Loyalty ${Math.round(c.loyal)}.`}</span></div><div style="display:flex;gap:4px;flex-wrap:wrap"><button class="mini" data-a="${a1}" ${busy || !held ? 'disabled' : ''}>Drop ${Math.min(DROP_MAX, held)} bags</button><button class="mini" data-a="${acts.length - 1}" ${busy ? 'disabled' : ''}>Pickup</button></div></div>`;
    })
    .join('');
  openModal(
    'Crew jobs',
    `<p class="k"><b>Drop:</b> they take up to ${DROP_MAX} bags off you and sell them across town tonight at 75% street price. Cash comes in tomorrow morning. Riskier with high heat, safer with a Lookout on the crew.</p><p class="k"><b>Pickup:</b> they bring the product from one of your stashes to you. ${fmt(PICKUP_FEE)} and an hour.</p>${rows || '<p>No crew yet. Hire them from the Crew app.</p>'}`,
    [erBack],
    acts,
  );
}
const dropRisk = () =>
  clamp(0.06 + S.heat / 500 - (S.crew.some((c) => c.role === 'lookout') ? 0.04 : 0), 0.02, 0.3);
function crewDrop(c) {
  if (c.job === S.day) return;
  const bags = {};
  let left = DROP_MAX;
  for (const id of PRODUCT_IDS) {
    if (!left) break;
    const n = Math.min(left, countItem(id));
    if (n) {
      removeItem(id, n);
      bags[id] = n;
      left -= n;
    }
  }
  const n = DROP_MAX - left;
  if (!n) return toast("You're not carrying anything to drop.", 'bad');
  c.job = S.day;
  (S.drops = S.drops || []).push({ name: c.name, bags, day: S.day });
  sms(c.name, `Got ${n}. I'll hit you tomorrow.`);
  crewJobs();
}
// Morning: drops come back as cash, or don't.
function dropsMorning() {
  if (!S.drops || !S.drops.length) return;
  const due = S.drops.filter((d) => d.day < S.day);
  S.drops = S.drops.filter((d) => d.day >= S.day);
  for (const d of due) {
    const c = (S.crew || []).find((x) => x.name === d.name);
    const n = Object.values(d.bags).reduce((a, b) => a + b, 0);
    if (rnd() < dropRisk()) {
      S.heat = clamp(S.heat + 8, 0, 100);
      if (c) c.loyal = Math.max(0, c.loyal - 10);
      sms(d.name, `Cops rolled up on me. Had to ditch all ${n}. Sorry.`, 'bad');
      continue;
    }
    const cash = Object.entries(d.bags).reduce((a, [id, k]) => a + Math.round(bagValue(id) * 0.75) * k, 0);
    S.dirty += cash;
    S.stats.sold += n;
    S.heat = clamp(S.heat + 2, 0, 100);
    gainXP('hustle', n);
    sms(d.name, `Moved all ${n}. ${fmt(cash)} is in the usual spot.`, 'good');
  }
}
function crewPickupMenu(c) {
  const acts = [];
  const rows = chestLocs()
    .concat(S.chests.car ? [['car', 'Car trunk']] : [])
    .map(([k, nm]) => {
      const ch = S.chests[k] || [];
      const n = ch.reduce((a, s) => a + (s && PRODUCT_IDS.includes(s.id) ? s.n : 0), 0);
      acts.push(() => crewPickup(c, k, nm));
      return `<div class="item"><div><b>${nm}</b><br><span class="k">${n} bags of product</span></div><button class="mini" data-a="${acts.length - 1}" ${n && S.dirty + S.clean >= PICKUP_FEE ? '' : 'disabled'}>Bring it (${fmt(PICKUP_FEE)})</button></div>`;
    })
    .join('');
  openModal(`${c.name}: pickup`, rows, [{ l: 'Back', f: crewJobs }], acts);
}
function crewPickup(c, k, nm) {
  const ch = S.chests[k];
  if (!ch || !pay(PICKUP_FEE)) return;
  let moved = 0;
  for (let i = 0; i < ch.length; i++) {
    const s = ch[i];
    if (!s || !PRODUCT_IDS.includes(s.id)) continue;
    const left = addItem(s.id, s.n);
    moved += s.n - left;
    s.n = left;
    if (!s.n) ch[i] = null;
  }
  c.job = S.day;
  S.min += 60;
  sms(c.name, moved ? `Brought ${moved} from the ${nm.toLowerCase()}.` : 'Your bag was too full, I left it.');
  crewJobs();
}
// ----- stash overview -----
// The same screen as the Backpack's Stashes (ui/stashes.js), with Back returning to Errands.
function stashView() {
  stashesMenu(erBack);
}
