'use strict';
// ---------- QUESTS ----------
// Is this kind of job something you're set up to do yet?
function jobFits(q) {
  if (q.type === 'bj' || q.type === 'jackpot') return S.day >= 3 && (S.chips || 0) + S.dirty + S.clean >= 300;
  if (q.type === 'stock') return Object.values(S.shares || {}).some((n) => n > 0) || S.clean >= 300;
  if (q.type === 'fish' || q.type === 'bringfish') return hasRod();
  if (q.type === 'water')
    return (
      Object.values(S.plants).some((a) => a.some((p) => p)) || SKEYS.some((k) => countItem('seed_' + k) > 0)
    );
  return true;
}
onMorning(() => genBoard(), 20);
function genBoard() {
  const ok = SKEYS.filter(strainOK);
  const rk = rankIdx();
  const pool0 = ['mo', 'dee', 'sal', 'rosa', 'coop', 'dre'].concat(
    S.unlock.harbor ? ['ines'] : [],
    S.unlock.canyon ? ['cole'] : [],
    S.visited.hill ? ['vic'] : [],
  );
  const mkDeliver = () => {
    const ck = pick(pool0),
      c = CONTACTS[ck],
      // only a strain you could actually have that many of today
      have = ok.filter((k) => canHaveToday(k) >= 1);
    if (!have.length) return null;
    const st = pick(have),
      // the very first delivery is a flat introductory premium; after that they pay a little over street price
      first = !S.flags.firstDelivery && st === 'kush' && canHaveToday('kush') >= BAL.firstDelivery.n,
      n = first ? BAL.firstDelivery.n : Math.min(2 + Math.floor(rnd() * 3) + rk, canHaveToday(st)),
      dl = 20 + Math.floor(rnd() * 4);
    const rw = first
      ? BAL.firstDelivery.pay
      : Math.round((n * STRAINS[st].base * priceMult() * BAL.deliveryMult * (cstPerk('mo') ? 1.15 : 1)) / 5) *
        5;
    return {
      type: 'deliver',
      who: ck,
      st,
      n,
      dl: dl * 60,
      first,
      title: `Delivery for ${c.name}`,
      short:
        `Bring ${n} ${STRAINS[st].name} to ${c.name} ${c.spot} by ${clockStr(dl * 60)}.` +
        (first ? ' First-job bonus: this one pays well over street price. Later deliveries pay less.' : ''),
      rw: { dirty: rw },
      xp: ['hustle', 15 + n * 5],
    };
  };
  // flat rewards grow with the story so board jobs stay worth taking
  const chm = (v) => jobPay(v);
  const pool = [
    mkDeliver,
    mkDeliver,
    () => {
      const cap = Math.floor(canSellToday() * 0.8);
      if (cap < 2) return null;
      const n = Math.min(5 + Math.floor(rnd() * 6) + rk * 2, cap);
      return {
        type: 'sell',
        n,
        title: 'Move product',
        short: `Sell ${n} bags to buyers today.`,
        rw: { dirty: chm(n * 14) },
        xp: ['hustle', 25],
      };
    },
    () => {
      if (!readyPlants()) return null;
      const n = Math.min(1 + Math.floor(rnd() * 2), readyPlants());
      return {
        type: 'harvest',
        n,
        title: 'Fresh crop',
        short: `Harvest ${n} plant${n > 1 ? 's' : ''} today.`,
        rw: { dirty: chm(40), fert: 2 },
        xp: ['grow', 30],
      };
    },
    () => ({
      type: 'water',
      n: 1,
      title: 'Morning routine',
      short: 'Water every planted pot before noon.',
      rw: { dirty: chm(30) },
      xp: ['grow', 20],
      dl: 12 * 60,
    }),
    () => {
      const n = pick([100, 150, 250]);
      return {
        type: 'bj',
        n,
        title: 'Card shark',
        short: `Come out ${n} chips ahead at blackjack today.`,
        rw: { clean: Math.round(n * 0.6) },
        xp: ['player', 30],
      };
    },
    () => ({
      type: 'jackpot',
      n: 1,
      title: 'Feeling lucky',
      short: 'Hit a big win (25x your bet or more) on slots or roulette today.',
      rw: { chips: 100 },
      xp: ['player', 20],
    }),
    // a lab order: only when you could cook at least one batch with what you are carrying
    () => {
      const can = labCanCook();
      if (can < 1) return null;
      const n = Math.min(can, 1 + Math.floor(rnd() * 2));
      return {
        type: 'cook',
        n,
        title: 'Back-room order',
        short: `Cook ${n} batch${n > 1 ? 'es' : ''} at a lab bench today. Somebody wants it fresh.`,
        rw: { dirty: chm(n * BAL.labJob.cash) },
        xp: ['chem', BAL.labJob.xp],
      };
    },
    () => ({
      type: 'lowheat',
      n: 1,
      title: 'Lay low',
      short: 'Keep heat under 25 until you sleep tonight.',
      rw: { dirty: chm(BAL.layLow.cash), rep: BAL.layLow.rep },
      xp: ['hustle', 20],
    }),
    () => ({
      type: 'stock',
      n: 30,
      title: 'Day trader',
      short: 'Lock in $30 of stock profit today (sell above what you paid).',
      rw: { clean: chm(80) },
      xp: ['player', 30],
    }),
    () => {
      const n = 2 + Math.floor(rnd() * 3);
      return {
        type: 'fish',
        n,
        title: 'Catch of the day',
        short: `Catch ${n} fish off the pier today.`,
        rw: { clean: chm(n * 25) },
        xp: ['fish', 25],
      };
    },
    () => {
      const f = pick(FISH.filter((f) => f.diff <= 3));
      return {
        type: 'bringfish',
        fid: f.id,
        n: 1,
        title: "Sterling's order",
        short: `Bring Sterling a ${f.name} by tonight.`,
        rw: { clean: f.p * 3 },
        xp: ['fish', 35],
      };
    },
  ];
  const out = [];
  const used = new Set();
  let guard = 0;
  // on day one, only jobs a newcomer on Fifth Street can do
  const DAY1 = ['deliver', 'water', 'lowheat'];
  while (out.length < 3 && guard++ < 80) {
    const q = pick(pool)();
    if (!q || !jobFits(q)) continue;
    if (S.day === 1 && !DAY1.includes(q.type)) continue;
    const key = q.type + (q.who || '');
    if (used.has(key)) continue;
    used.add(key);
    q.id = Math.floor(rnd() * 1e9);
    out.push(q);
  }
  // in the first week there is always one job you can do with empty pockets
  const FREE = ['water', 'lowheat'];
  if (S.day <= 7 && out.length && !out.some((q) => FREE.includes(q.type))) {
    for (let k = 0; k < 80; k++) {
      const q = pick(pool)();
      if (!q || !FREE.includes(q.type) || !jobFits(q)) continue;
      q.id = Math.floor(rnd() * 1e9);
      out[out.length - 1] = q;
      break;
    }
  }
  // one job a day is the featured job: it pays a crate on top, a better one as your name grows
  if (out.length) {
    const q = pick(out);
    q.feat = true;
    q.rw.crate = ['common', 'common', 'rare', 'rare', 'epic', 'epic'][rankIdx()];
  }
  S.board = out;
  S.boardDay = S.day;
}
function baseline(q) {
  const st = S.stats;
  q.base = {
    sold: st.sold,
    harv: st.harvested,
    bj: st.bjNet,
    jack: st.jackpots,
    gain: st.stockGain,
    fish: st.fished,
    cook: st.batches || 0,
  };
  q.failed = false;
}
// every pot with something growing in it, wherever it is (alley, properties, the lot, the clearing, the farm)
function allPots() {
  return Object.values(S.plants).flat();
}
function qProg(q) {
  const st = S.stats,
    b = q.base || {};
  switch (q.type) {
    case 'deliver':
    case 'bringfish':
      return [0, q.n];
    case 'sell':
      return [st.sold - b.sold, q.n];
    case 'harvest':
      return [st.harvested - b.harv, q.n];
    case 'water': {
      const ps = allPots().filter(Boolean);
      return [ps.length > 0 && ps.every((p) => p.w) ? 1 : 0, 1];
    }
    case 'bj':
      return [st.bjNet - b.bj, q.n];
    case 'jackpot':
      return [st.jackpots - b.jack, 1];
    case 'lowheat':
      return [0, 1];
    case 'stock':
      return [Math.floor(st.stockGain - b.gain), q.n];
    case 'fish':
      return [st.fished - b.fish, q.n];
    case 'cook':
      return [(st.batches || 0) - (b.cook || 0), q.n];
  }
  return [0, 1];
}
function rewardStr(r) {
  const p = [];
  if (r.dirty) p.push(fmt(r.dirty) + ' dirty');
  if (r.clean) p.push(fmt(r.clean) + ' clean');
  if (r.chips) p.push(r.chips + ' chips');
  if (r.fert) p.push(r.fert + ' fertilizer');
  if (r.rep) p.push('+' + r.rep + ' rep');
  if (r.crate) p.push(RAR[r.crate].n + ' crate');
  return p.join(', ');
}
function completeQuest(q) {
  const r = q.rw;
  jobLog(q, 'done');
  if (q.type === 'deliver') S.flags.firstDelivery = true;
  if (r.dirty) S.dirty += r.dirty;
  if (r.clean) S.clean += r.clean;
  led('jobs', (r.dirty || 0) + (r.clean || 0));
  earnRep('jobs', 2, 4);
  if (r.chips) S.chips += r.chips;
  if (r.fert) giveItem('fert', r.fert);
  if (r.rep) S.rep += r.rep;
  S.rep += 3;
  S.stats.quests++;
  if (r.crate) {
    S.stats.featured = (S.stats.featured || 0) + 1;
    // earned on the quiet first day: the crate is handed over when the first-day tips are done (lsnRelease)
    if (lsnQuiet()) S.flags.firstCrate = r.crate;
    else giveCrate(r.crate, 'Featured job done.');
  }
  gainXP(q.xp[0], q.xp[1]);
  S.active = S.active.filter((a) => a !== q);
  toast(`QUEST DONE: ${q.title}. ${rewardStr(r)}, +${q.xp[1]} ${SKILLS[q.xp[0]].name} XP`, 'good');
}
// Minutes since 6am, so a deadline is still "passed" after midnight or after a jump of the clock
const dayMin = (m) => (m - 360 + 1440) % 1440;
const pastDue = (dl) => dayMin(S.min) >= dayMin(dl);
onTick(() => checkQuests(), 10);
function checkQuests() {
  for (const q of [...S.active]) {
    if (q.type === 'lowheat') {
      if (S.heat >= 25 && !q.failed) {
        q.failed = true;
        S.active = S.active.filter((a) => a !== q);
        jobLog(q, 'failed', 'too much heat');
        toast('Quest failed: Lay low. Too much heat.', 'bad');
      }
      continue;
    }
    if (q.dl && pastDue(q.dl)) {
      S.active = S.active.filter((a) => a !== q);
      jobLog(q, 'failed', 'missed the deadline');
      toast(`Quest failed: ${q.title}. Missed the deadline.`, 'bad');
      continue;
    }
    if (q.type === 'deliver' || q.type === 'bringfish') continue;
    const [p, goal] = qProg(q);
    if (p >= goal) completeQuest(q);
  }
}
function boardMenu() {
  if (S.boardDay !== S.day) genBoard();
  const acts = [];
  const SC = {
    grow: '#3a9a3a',
    hustle: '#c8641e',
    player: '#8a5ab8',
    thief: '#4a6a8a',
    chem: '#c03a8a',
    fish: '#2a7ac0',
  };
  const PAP = ['#fff8dc', '#e2f2ff', '#ffe4ea', '#eaffdc', '#fff0c8', '#efe6ff'],
    PIN = ['#d8302a', '#2a7ae0', '#e0a020', '#3a9a3a'];
  const full = S.active.length >= 3;
  // a note whose deadline has passed comes down
  S.board = S.board.filter((q) => !(q.dl && pastDue(q.dl)));
  const notes = S.board
    .map((q, i) => {
      acts.push(() => {
        // take it now; the 260ms tear is only the animation, so fast clicks can't take a note twice or a 4th quest
        if (S.active.includes(q)) return;
        if (S.active.length >= 3) return toast('You can only juggle 3 quests at once.', 'bad');
        baseline(q);
        S.active.push(q);
        S.board = S.board.filter((x) => x !== q);
        toast('Quest accepted: ' + q.title, 'good');
        const el = document.querySelector(`.qnote[data-a="${i}"]`);
        if (el) el.classList.add('torn');
        setTimeout(() => {
          typeof sfx === 'function' && sfx('paper');
          if (modalOpen && $('mt').textContent === 'Quest board') boardMenu();
        }, 260);
      });
      const rot = (((i * 37) % 7) - 3) * 0.9;
      const sk = q.xp[0];
      return `<button class="qnote${q.feat ? ' feat' : ''}" data-a="${acts.length - 1}" ${full ? 'disabled' : ''} style="--rot:${rot}deg;--pap:${PAP[i % PAP.length]};--pin:${PIN[i % PIN.length]}">${q.feat ? '<u class="qfeat">★ Featured job</u>' : ''}<b>${q.title}</b><span>${q.short}</span><em style="background:${SC[sk] || '#7a5a3a'}">${SKILLS[sk].name} +${q.xp[1]}</em><i class="stamp">${rewardStr(q.rw)}</i></button>`;
    })
    .join('');
  // three states that never look alike: a word and a mark as well as a colour
  const mine =
    S.active
      .map(
        (q) =>
          `<div class="qmine act"><i class="qtag">● Active</i><b>${q.title}</b><span>${q.short}</span></div>`,
      )
      .join('') +
    (S.jobLog || [])
      .filter((j) => j.day >= S.day - 1)
      .map((j) =>
        j.st === 'done'
          ? `<div class="qmine done"><i class="qtag">✓ Done</i><b>${j.t}</b><span>Paid${j.day < S.day ? ' yesterday' : ''}.</span></div>`
          : `<div class="qmine fail"><i class="qtag">✕ Failed</i><b>${j.t}</b><span>${j.why}${j.day < S.day ? ', yesterday' : ''}.</span></div>`,
      )
      .join('');
  openModal(
    'Quest board',
    `<div class="cork">${notes || '<div class="qempty">Nothing pinned up. New notes go up every morning.</div>'}</div>
    <div class="qfoot"><span>${full ? 'Your pockets are full: finish a job first.' : 'Click a note to tear it off.'}</span><span>Taken ${S.active.length}/3</span></div>${mine ? `<div class="lbl" style="margin-top:10px">Your jobs</div><div class="qmines">${mine}</div>` : ''}`,
    [closeBtn],
    acts,
  );
}
const LOOKS = () => ({
  ...Object.fromEntries(Object.entries(CONTACTS).map(([k, c]) => [c.name, c.look])),
  Jenn: JENN,
  Nathan: NATHAN,
  'Judge Holloway': LK_JUDGE,
  Teal: TEAL,
  Candy: LK.candy,
  Rex: LK.rex,
  Kane: LK.kane,
});
function portraitOf(name) {
  const L = LOOKS()[name];
  if (!L) return '';
  try {
    return `<img class="por" alt="" src="${charSprite(L, 'down', 0).toDataURL()}">`;
  } catch (e) {
    return '';
  }
}
function dialog(name, lines, i, done) {
  const last = i >= lines.length - 1;
  talk({
    style: 'scene',
    look: LOOKS()[name],
    name,
    tag: lines.length > 1 ? `${i + 1} / ${lines.length}` : '',
    title: S.scene === 'town' ? curDist().name : (INTERIORS[S.scene] || {}).name || name,
    text: `<p>${lines[i]}</p>`,
    choices: [
      {
        l: last ? 'Got it' : 'Next',
        f: () => {
          if (last) {
            closeModal();
            done && done();
          } else dialog(name, lines, i + 1, done);
        },
      },
    ],
  });
}
// Who Earl was to Rosa. Asked about once, after the unknown number's text.
const EARL_LINES = [
  'Rosa takes off her gloves. "Who told you about Earl?"',
  '"Lived two doors down for eleven years. Lovely man."',
  '"Fixed my drip line every spring. Wouldn\'t take a cent."',
  '"Never paid Nicky. Said it was a public sidewalk."',
  '"His truck disappeared in March. Front door was open. I kept watering his plant."',
  '"That\'s all I know. And I hope that\'s all there is to it."',
];
// Ines's crate is gone from the backpack and every chest (an old build let you trash it): the story can't go
// on without it, so the pickup in the container yard comes back. Takes a raw save or S.
function crateLost(s) {
  if (!s.flags || !s.flags.crate || s.flags.crateDone) return false;
  const has = (a) => (a || []).some((x) => x && x.id === 'crate');
  return !has(s.inv) && !Object.values(s.chests || {}).some(has);
}
onMorning(() => crateCheck(), 240);
function crateCheck() {
  if (!crateLost(S)) return;
  S.flags.crate = false;
  setTimeout(
    () => toast("Ines left another crate in the container yard at the Harbor. Don't lose this one."),
    3000,
  );
}
// A board-job delivery to a contact: hand over the bags or come back later.
function deliverMenu(c, q) {
  const have = countItem('bag_' + q.st);
  openModal(
    c.name,
    `<p>"You got my ${STRAINS[q.st].name}? I need ${q.n}."</p><p class="k">You're carrying ${have}. Pays ${rewardStr(q.rw)}.</p>`,
    [
      {
        l: `Hand over ${q.n}`,
        dis: have < q.n,
        f: () => {
          removeItem('bag_' + q.st, q.n);
          S.stats.sold += q.n;
          S.heat = clamp(S.heat + 4, 0, 100);
          closeModal();
          completeQuest(q);
        },
      },
      { l: 'Not yet', f: closeModal },
    ],
  );
}
function contactMenu(n) {
  const c = CONTACTS[n.id];
  const stp = curStep();
  if (stp && stp.talk === n.id) {
    dialog(c.name, stp.lines, 0, () => storyAdvance());
    return;
  }
  // the story's crate goes to Sly before any side or contact story of his can take the conversation
  if (n.id === 'sly' && S.flags.crate && countItem('crate') > 0) {
    removeItem('crate', 1);
    S.flags.crate = false;
    S.flags.crateDone = true;
    dialog(c.name, ['"Ines said the crate got here. Good."', '"Here. For your time."'], 0, () => {
      S.cred += 2;
      S.dirty += 400;
      toast('+2 Cred, +$400 dirty.', 'good');
    });
    return;
  }
  // a board delivery you can hand over now comes before side and contact stories too
  const dq = S.active.find((a) => a.type === 'deliver' && a.who === n.id && countItem('bag_' + a.st) >= a.n);
  if (dq) return deliverMenu(c, dq);
  if (sideTalk(n.id)) return;
  if (cstTalk(n.id)) return;
  // The text after the first dinner says to ask Rosa about Earl. She tells you once.
  if (n.id === 'rosa' && S.flags.opDinner && !S.flags.earlTold) {
    S.flags.earlTold = S.day;
    dialog(c.name, EARL_LINES, 0, () => toast('Rosa told you about Earl.', 'good'));
    return;
  }
  if (n.id === 'pete') return peteMenu();
  if (n.id === 'sly') return slyMenu();
  if (n.id === 'ines') return inesMenu();
  const q = S.active.find((a) => a.type === 'deliver' && a.who === n.id);
  if (q) return deliverMenu(c, q);
  const lines = {
    mo: [
      '"Board by the fountain. New jobs every morning."',
      '"Boone\'s got more in the back once you earn it."',
      '"There\'s a city outside Fifth Street. Open your map."',
    ],
    dee: ['"Cops loop the main streets. The park\'s quieter."', '"Stash what you ain\'t selling. Trust me."'],
    sal: [
      '"The cage don\'t ask questions under a grand. Over that, they write things down."',
      '"Buy a business. A laundromat washes more than clothes."',
    ],
    rosa: [
      '"Logan\'s got a drip system. Saves me a trip to the chiropractor."',
      '"Apartment over the alley\'s still for sale. Nobody ever asks why."',
    ],
    coop: [
      '"Get yourself a motel room. You look like you slept in a shopping cart."',
      '"Sterling buys fish at the pier. It\'s honest money, anyway."',
    ],
    dre: [
      '"Lot\'s free to use. Just keep your heat down or the cops pull it up."',
      '"The Flats don\'t pay like Hillcrest, but nobody\'s watching."',
    ],
    cole: [
      '"Rain brings the salmon in. I like fishing for catfish at night."',
      '"People talk about Old Gus. Sturgeon, must be older than me."',
    ],
    vic: [
      '"Velvet Violet, please. Let\'s not have that conversation again."',
      '"Ask at the Boutique. They keep the better watches in the back."',
    ],
    guard: [
      S.unlock.hill
        ? drip() >= 6
          ? '"Evening. Go right ahead."'
          : `"Residents and guests only. And you\'re not dressed like either." (Drip ${drip()}/6)`
        : '"Private community. Invitation only. Move along."',
    ],
  };
  openModal(c.name, `<p style="font-size:18px">${pick(lines[n.id] || ['"..."'])}</p>`, [closeBtn]);
}
function slyMenu() {
  const acts = [];
  const again = () => slyMenu();
  // Tools and weapons: one each, like Logan's hardware
  const tool = (id, price, cred) => ({
    id,
    price,
    cred,
    noHave: true,
    owned: countOwned(id) > 0,
    f: () => buyOne(id, price, cred, again),
  });
  const trinkets = Object.keys(TRINKETS)
    .filter((k) => TRINKETS[k].cred)
    .map((k) => {
      const t = TRINKETS[k];
      return {
        id: k,
        name: t.name,
        desc: t.d,
        cred: t.cred,
        noHave: true,
        owned: countOwned(k) > 0 || hasT(k),
        f: () => {
          if (S.cred < t.cred) return;
          if (countOwned(k) > 0 || hasT(k)) return toast('You already have one.');
          if (addItem(k, 1) > 0) return toast('Backpack full.', 'bad');
          S.cred -= t.cred;
          toast('Got the ' + t.name + '!', 'good');
          slyMenu();
        },
      };
    });
  const cards = [
    { h: 'Trinkets for Cred' },
    ...trinkets,
    { h: 'Tools' },
    tool('lockpick', 0, 2),
    tool('w_knife', 250),
    tool('w_pistol', 1500, 8),
  ];
  let hard = '';
  if (unl('white')) {
    const ownsLabSpot = S.props.trap || S.props.wh;
    const cash = [
      {
        id: 'seed_coca',
        name: 'Snow Leaf seeds',
        d: 'Grows in 6 days. Process the leaves into White Line.',
        c: 120,
        u: 'coca',
      },
      {
        id: 'seed_poppy',
        name: 'Red Poppy seeds',
        d: 'Grows in 5 days. Process the pods into Black Tar (or Pink Lace, later).',
        c: 100,
        u: 'poppy',
      },
      { id: 'labkit', name: 'Lab kit', d: 'For Blue Glass and Pink Lace.', c: 200, u: 'blue' },
    ]
      .filter((x) => unl(x.u))
      .map((x) => ({
        ...x,
        c: x.id.startsWith('seed_')
          ? Math.round(x.c * seedMult())
          : x.id === 'labkit' && cstPerk('sly')
            ? Math.round(x.c * 0.75)
            : x.c,
      }));
    cards.push(
      { h: 'The heavy stuff (cash)' },
      ...cash.map((it) => ({
        id: it.id,
        name: it.name,
        desc: it.d,
        price: it.c,
        f: () => {
          if (addItem(it.id, 1) > 0) return toast('Backpack full.', 'bad');
          if (!pay(it.c)) {
            removeItem(it.id, 1);
            return toast('Not enough cash.', 'bad');
          }
          toast('Bought ' + it.name);
          slyMenu();
        },
      })),
      {
        name: 'Lab gear',
        desc: `Sets up the workbench in your Trap House or Dock Warehouse so you can process product.${ownsLabSpot ? '' : ' You need to own one of them first.'}`,
        icon: icon('labkit'),
        price: 2500,
        owned: !!S.lab,
        dis: !ownsLabSpot,
        f: () => {
          if (!pay(2500)) return toast('Not enough cash.', 'bad');
          S.lab = true;
          toast('Lab gear installed at your Trap House and Warehouse benches.', 'good');
          slyMenu();
        },
      },
    );
  }
  const grid = shopGrid(cards, acts);
  const fv = fenceValue();
  acts.push(() => {
    sellLoot(0.7, false, 'Sly');
    slyMenu();
  });
  let services = `<div class="shop-h">Services</div><div class="item"><div><b>Fence stolen goods</b><br><span class="k">Sly pays 70% of street value, dirty cash. ${fv ? '' : 'You have nothing to fence.'}</span></div><button class="mini" data-a="${acts.length - 1}" ${fv ? '' : 'disabled'}>${fmt(Math.round(fv * 0.7))}</button></div>`;
  if (unl('white')) {
    acts.push(() => {
      closeModal();
      labMenu(true);
    });
    services += `<div class="item"><div><b>Sly's back-room bench</b><br><span class="k">Process product here any time. Sly keeps 1 of every batch.</span></div><button class="mini" data-a="${acts.length - 1}">Use bench</button></div>`;
  }
  openModal(
    "Sly's · The Fence",
    `<p>"Cash is for squares. I deal in Cred."</p>${shopWallet()} <span class="shop-cash">Cred <b class="c">${S.cred}</b></span><p class="k">Earn Cred from achievements, story chapters, big jobs and crate items you already have.</p>${grid}${services}`,
    [{ l: 'Crate items for Cred', f: slyLootMenu }, closeBtn],
    acts,
  );
}
function inesMenu() {
  const r = RODS[2];
  const acts = [];
  const grid = shopGrid(
    [
      {
        name: r.name,
        desc: `Hooks fish up to ★${r.tier}. Much bigger catch bar.`,
        icon: icon('rod'),
        price: r.cost,
        owned: S.gear.rod >= 2,
        lock:
          lvl('fish') < r.req || !crossOK(r.cross)
            ? `Needs ${SKILLS.fish.name} Lv${r.req}${r.cross ? ', ' + crossTxt(r.cross) : ''}`
            : '',
        f: () => {
          pay(r.cost);
          S.gear.rod = 2;
          if (!countItem('rod')) addItem('rod', 1);
          toast('Carbon rod! Much bigger catch bar.', 'good');
          inesMenu();
        },
      },
      {
        id: 'bait',
        qty: 10,
        price: 15,
        f: () => {
          if (addItem('bait', 10) > 0) return toast('Backpack full.', 'bad');
          pay(15);
          inesMenu();
        },
      },
    ],
    acts,
  );
  openModal(
    'Captain Ines · Port Office',
    `<p>"The harbor pays for what the ocean gives up. Swordfish, sharks. And they say a ghost swims out past the docks."</p><p class="k">Ines buys fish for clean cash too, and sells the Carbon rod (Angler Lv5).</p>${shopWallet()}${grid}`,
    [
      {
        l: 'Sell all fish',
        f: () => {
          sellFish('Ines');
          inesMenu();
        },
      },
      closeBtn,
    ],
    acts,
  );
}
function sellFish(who) {
  sfx('cash');
  const idx = S.inv
    .slice(0, invSize())
    .map((s, i) => (s && (ITEMS[s.id].type === 'fish' || ITEMS[s.id].type === 'trash') ? i : -1))
    .filter((i) => i >= 0);
  const total = Math.round(
    idx.reduce((a, i) => a + ITEMS[S.inv[i].id].p * S.inv[i].n * fishMult(S.inv[i].id), 0) *
      (hasT('t_trophy') ? 1.25 : 1) *
      (lvl('fish') >= 8 ? 1.2 : 1) *
      (1 + petFx('fish')) *
      (hasT('t_hat') ? 1.15 : 1) *
      (festToday() && festToday().n === 'Harvest Fair' ? 1.25 : 1),
  );
  if (!total) return toast('No fish to sell.');
  for (const i of idx) S.inv[i] = null;
  S.clean += total;
  led('fish', total);
  // the fish market talks: a good haul builds your name too
  earnRep('fish', Math.max(1, Math.round(total / 80)), 6);
  gainXP('fish', Math.ceil(total / 40));
  toast(`${who} paid ${fmt(total)} clean.`, 'good');
}

// A short record of jobs finished or failed, so the board can show them (today and yesterday).
function jobLog(q, st, why) {
  S.jobLog = (S.jobLog || []).filter((j) => j.day >= S.day - 1).slice(-8);
  S.jobLog.push({ t: q.title, st, why: why ? why[0].toUpperCase() + why.slice(1) : '', day: S.day });
}
