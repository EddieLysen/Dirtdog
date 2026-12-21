'use strict';
onTick(() => expSync(), 50);
// ---------- expansion: new districts, ferry, Teal's Tavern, new shops ----------
function expSync() {
  if (S.story.ch >= 5) S.unlock.rail = true;
  if (S.story.ch >= 6) {
    S.unlock.mesa = true;
    S.unlock.bay = true;
  }
}
const nowAbs = () => S.day * 1440 + S.min;
function frenzyMult() {
  const k = S && S.flags && S.flags.ending === 'kingpin' ? 1.15 : 1;
  const f = S && S.frenzy;
  if (!f || nowAbs() > f.until) return k;
  return k * (S.scene === 'town' && curDist().id === f.d ? 1.5 : 1);
}
function ferryMenu(f) {
  const dest = FERRY[f.to],
    toBay = dest.at === 'bay';
  if (toBay && !S.unlock.bay)
    return openModal(
      'Ferry to Bayside Island',
      `<p>A white ferry with brass rails idles at the end of the pier. The ticket booth has a sign: <b>RESIDENTS AND GUESTS ONLY</b>.</p><p class="k">The ferry runs for you once you reach Chapter 7.</p>`,
      [closeBtn],
    );
  const h = hr();
  if (h >= 1 && h < 6) return toast('The ferry runs 6am to 1am.');
  openModal(
    toBay ? 'Ferry to Bayside Island' : 'Ferry to the Harbor',
    `<p>${toBay ? 'Twenty minutes across the bay. Spray, gulls, and a skyline that gets smaller.' : 'Back to the cranes and the smell of diesel.'}</p><p class="k">$15 fare, 20 minutes.</p>`,
    [
      {
        l: 'Ride the ferry ($15)',
        dis: S.dirty + S.clean < 15,
        f: () => {
          pay(15);
          S.min += 20;
          S.px = dest.x * T + 8;
          S.py = (dest.at === 'bay' ? dest.y + 2 : dest.y - 1) * T + 8;
          S.dir = toBay ? 'down' : 'up';
          npcs = npcs.filter((n) => n.type === 'contact');
          closeModal();
          sfx('splash');
          toast(toBay ? 'Welcome to Bayside Island.' : 'Back at the Harbor.', 'good');
        },
      },
      closeBtn,
    ],
  );
}
function buildExpansion() {
  const R = (x, y, w, h, col) => {
      bg.fillStyle = col;
      bg.fillRect(x, y, w, h);
    },
    RC = (x, y, w, h, col) => {
      cg.fillStyle = col;
      cg.fillRect(x, y, w, h);
    };
  const near = (tx, ty) => {
    for (const b of buildings)
      if (tx >= b.x - 1 && tx <= b.x + b.w && ty >= b.y - 1 && ty <= b.y + b.h + 1) return true;
    return false;
  };
  // highway center line
  for (let x = 150; x < 240; x += 2) R(x * T + 2, 43 * T - 1, 10, 2, '#e8c060');
  // rail yard clutter
  for (let y = 1; y < 40; y++)
    for (let x = 161; x < 199; x++) {
      const t = at(x, y),
        h = hash(x, y, 61);
      if ((t === 8 || t === 9) && !near(x, y) && h < 0.025) {
        const X = x * T,
          Y = y * T;
        R(X + 3, Y + 2, 10, 13, '#2a1a14');
        R(X + 4, Y + 3, 8, 11, h < 0.012 ? '#7a3a2a' : '#3a5a6a');
        R(X + 4, Y + 6, 8, 1, '#1a100c');
        R(X + 4, Y + 10, 8, 1, '#1a100c');
        addSolid(X + 3, Y + 5, 10, 10);
      }
    }
  // mesa: cacti and rocks, runway paint
  for (let y = 1; y < 63; y++)
    for (let x = 201; x < 239; x++) {
      const t = at(x, y),
        h = hash(x, y, 63);
      if (t !== 16 && t !== 8) continue;
      if (near(x, y) || (y >= 40 && y <= 45) || (x >= 210 && x <= 231 && y >= 46 && y <= 57)) continue;
      const X = x * T,
        Y = y * T;
      if (h < 0.022) {
        R(X + 6, Y - 6, 4, 20, '#3a7a3a');
        R(X + 7, Y - 6, 1, 20, '#5aa04a');
        R(X + 2, Y + 1, 4, 3, '#3a7a3a');
        R(X + 2, Y - 3, 3, 5, '#3a7a3a');
        R(X + 10, Y + 3, 4, 3, '#3a7a3a');
        R(X + 11, Y - 1, 3, 5, '#3a7a3a');
        R(X + 5, Y + 14, 6, 2, 'rgba(0,0,0,.25)');
        addSolid(X + 5, Y + 8, 6, 7);
      } else if (h < 0.035) {
        R(X + 3, Y + 8, 10, 6, '#8a7a6a');
        R(X + 4, Y + 8, 8, 2, '#a89a88');
        addSolid(X + 3, Y + 9, 10, 5);
      }
    }
  for (let x = 206; x < 234; x += 3) R(x * T, 9 * T + 6, 24, 3, '#f2ece0');
  for (const x of [205, 234]) for (let k = 0; k < 5; k++) R(x * T + 2, 7 * T + 4 + k * 14, 12, 6, '#f2ece0');
  {
    const X = 219 * T,
      Y = 14 * T;
    R(X + 10, Y + 20, 28, 90, '#b8a888');
    R(X + 12, Y + 20, 4, 90, '#d8c8a8');
    R(X + 32, Y + 20, 6, 90, '#8a7a62');
    R(X, Y, 48, 24, '#3a3a42');
    R(X + 2, Y + 3, 44, 14, '#8ac0e8');
    R(X + 2, Y + 3, 44, 5, '#b8e0f8');
    for (let k = 12; k < 44; k += 11) R(X + k, Y + 3, 2, 14, '#3a3a42');
    R(X - 2, Y - 4, 52, 5, '#5a5a62');
    R(X + 22, Y - 14, 3, 10, '#3a3a42');
    R(X + 20, Y - 16, 7, 3, '#e83a3a');
    addSolid(X + 10, Y + 60, 28, 50);
  }
  {
    const X = 193 * T,
      Y = 21 * T;
    for (const lx of [4, 26]) R(X + lx, Y + 14, 4, 46, '#5a4030');
    R(X + 6, Y + 38, 22, 3, '#5a4030');
    R(X, Y - 6, 36, 26, '#7a5a40');
    R(X, Y - 6, 36, 3, '#9a7a5a');
    for (let k = 4; k < 36; k += 6) R(X + k, Y - 3, 1, 23, '#5a4030');
    R(X + 2, Y - 12, 32, 6, '#6a4a30');
    addSolid(X + 2, Y + 44, 32, 16);
  }
  R(222 * T, 4 * T, 4, 3 * T, '#3a3a42');
  R(222 * T + 4, 4 * T, 18, 8, '#e8803a');
  R(222 * T + 4, 4 * T + 8, 14, 6, '#f2ece0');
  // Ferris wheel
  {
    const cx = 165 * T,
      cy = 49 * T,
      rr = 56;
    bg.strokeStyle = '#5a4a6a';
    bg.lineWidth = 3;
    bg.beginPath();
    bg.moveTo(cx - 30, cy + 70);
    bg.lineTo(cx, cy);
    bg.lineTo(cx + 30, cy + 70);
    bg.stroke();
    bg.strokeStyle = '#e8e0f0';
    bg.lineWidth = 2;
    bg.beginPath();
    bg.arc(cx, cy, rr, 0, 7);
    bg.stroke();
    bg.lineWidth = 1;
    for (let k = 0; k < 12; k++) {
      const a = (k * Math.PI) / 6;
      bg.beginPath();
      bg.moveTo(cx, cy);
      bg.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      bg.stroke();
      const gx = cx + Math.cos(a) * rr,
        gy = cy + Math.sin(a) * rr;
      R(gx - 4, gy, 8, 7, pick2(['#ff6fd8', '#5ff2ff', '#ffd27a', '#8fe07a'], k));
      R(gx - 4, gy, 8, 2, '#2a1a2a');
    }
    R(cx - 3, cy - 3, 6, 6, '#ffd27a');
    addSolid(cx - 36, cy + 46, 72, 26);
  }
  // beach: umbrellas and towels
  for (let y = 58; y < 63; y++)
    for (let x = 161; x < 199; x++) {
      if (at(x, y) !== 16 || (x >= 184 && x <= 188)) continue;
      const h = hash(x, y, 65),
        X = x * T,
        Y = y * T;
      if (h < 0.05) {
        const c = pick2(['#e83a3a', '#3a8ac0', '#f5c66a', '#ff6fd8'], h * 99);
        R(X + 7, Y - 4, 2, 16, '#e8e0d0');
        RC(X - 2, Y - 8, 20, 6, c);
        RC(X, Y - 10, 16, 2, c);
        RC(X + 2, Y - 8, 4, 6, '#f2ece0');
        RC(X + 10, Y - 8, 4, 6, '#f2ece0');
        addSolid(X + 6, Y + 8, 4, 4);
      } else if (h < 0.08)
        R(X + 2, Y + 4, 12, 7, pick2(['#5ad0c8', '#e8803a', '#f2ece0', '#b48ae8'], h * 77));
    }
  // palms on the island and along the beach edge
  const palm = (X, Y) => {
    for (let k = 0; k < 18; k++)
      R(X + 7 + Math.round(Math.sin(k / 6) * 2), Y - k, 3, 2, k % 3 ? '#8a6a42' : '#6a4a2a');
    const tx = X + 8,
      ty = Y - 19;
    for (const [dx, dy] of [
      [-10, 4],
      [10, 4],
      [-8, -2],
      [8, -2],
      [0, -6],
      [-12, 8],
      [12, 8],
    ]) {
      cg.strokeStyle = '#3a8a3a';
      cg.lineWidth = 4;
      cg.beginPath();
      cg.moveTo(tx, ty);
      cg.quadraticCurveTo(tx + dx * 0.6, ty + dy - 6, tx + dx, ty + dy);
      cg.stroke();
      cg.strokeStyle = '#5aaa4a';
      cg.lineWidth = 1.5;
      cg.stroke();
    }
    RC(tx - 2, ty - 1, 5, 4, '#6a4a2a');
    addSolid(X + 6, Y - 2, 5, 4);
  };
  for (let y = 71; y < 92; y++)
    for (let x = 85; x < 135; x++) {
      const t = at(x, y),
        h = hash(x, y, 67);
      if ((t === 16 || t === 13) && !near(x, y) && (y < 80 || y > 83) && h < 0.03) palm(x * T, y * T + 12);
    }
  for (const x of [161, 170, 178, 191, 198]) palm(x * T, 56 * T + 12);
  {
    const X = FARM_SIGN.x * T,
      Y = FARM_SIGN.y * T;
    R(X + 6, Y - 6, 3, 20, '#5a4030');
    R(X, Y - 14, 16, 10, '#e8d8b0');
    R(X + 2, Y - 12, 12, 1, '#8a3a2a');
    R(X + 2, Y - 9, 9, 1, '#8a3a2a');
  }
  // ferry signs
  for (const f of FERRY) {
    const X = f.x * T,
      Y = f.y * T;
    R(X + 10, Y - 14, 2, 26, '#3a3a42');
    R(X + 4, Y - 22, 16, 10, '#1a1418');
    R(X + 5, Y - 21, 14, 8, '#2a8a8a');
    R(X + 8, Y - 19, 8, 1, '#f2ece0');
    R(X + 8, Y - 17, 6, 1, '#f2ece0');
    R(X + 8, Y - 15, 8, 1, '#f2ece0');
  }
}
// ---- Teal's Tavern ----
const TEAL_LINES = [
  "\"First one's free if you've got a story I haven't heard. Good luck.\"",
  '"Pool table leans left. It\'s not broken. It\'s local knowledge."',
  '"I hear everything in here. About ten percent of it is useful."',
  '"You look terrible. Usual?"',
  '"Nicky Snorlax comes in sometimes. Good tipper. Terrible conversationalist. Drinks like he\'s in a waiting room."',
];
function tealMenu() {
  if (storyTalk('teal')) return;
  const tv =
    S.tav && S.tav.day === S.day ? S.tav : (S.tav = { day: S.day, drinks: 0, rumor: false, pool: 0 });
  const acts = [];
  const drink = (nm, c0, en, fn) => {
    const c = hasT('t_opener') ? 0 : c0;
    return {
      l: `${nm} (${c ? fmt(c) : 'free'})`,
      dis: tv.drinks >= 3 || S.dirty + S.clean < c,
      f: () => {
        if (c && !pay(c)) return;
        tv.drinks++;
        S.energy = Math.min(100, S.energy + en);
        if (fn) fn();
        sfx('coin');
        toast(
          `${nm}. +${en} energy.${tv.drinks >= 3 ? 'Teal takes the glass. "Alright, professionally speaking, you\'ve become furniture."' : ''}`,
          'good',
        );
        tealMenu();
      },
    };
  };
  openModal(
    'Teal',
    `<div class="dlg">${portraitOf('Teal')}<div><p style="font-size:18px;margin:0">${pick(TEAL_LINES)}</p><p class="k" style="margin-top:8px">Teal owns the place. Drinks give energy (3 a day). Ask about rumors once a day: he knows which buyers are paying extra. ${S.frenzy && nowAbs() <= S.frenzy.until ? `<br><b style="color:var(--green)">Current tip: buyers in ${DIST[S.frenzy.d].name} pay 50% more for a few more hours.</b>` : ''}</p></div></div>`,
    [
      ...(genWants('teal')
        ? [
            {
              l: `★ ${SIDE.teal.t}: ${genStep('teal').t}`,
              f: () => {
                closeModal();
                genTalk('teal');
              },
            },
          ]
        : []),
      drink('Coffee', 4, 8),
      drink('House ale', 7, 14),
      drink("Teal's Special", 18, 22, () => {
        S.flags.liquid = S.day;
        toast('Liquid courage: +5% fight odds today.', 'good');
      }),
      {
        l: tv.rumor ? 'No more rumors today' : 'Any rumors?',
        dis: tv.rumor,
        f: () => {
          tv.rumor = true;
          const ok = DISTRICTS.filter((d) => d.id !== 'bay' && distOpen(d) && S.visited[d.id]);
          const d = pick(ok);
          S.frenzy = { d: d.id, until: nowAbs() + BAL.rumorMin };
          const hrs = Math.max(1, Math.round(BAL.rumorMin / 60)),
            hw = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'][hrs - 1] || hrs;
          dialog(
            'Teal',
            [
              pick([
                '"Lean in."',
                '"You heard this from somebody better-looking."',
                '"Source: guy at the end of the bar. Make of that what you will."',
              ]),
              `"Buyers over in ${d.name} are hungry tonight. They\'re paying half again over the usual. Won\'t last. ${hw} hour${hrs > 1 ? 's' : ''}, tops."`,
            ],
            0,
            () => toast(`Tip: +50% sale prices in ${d.name} for ${hrs} hour${hrs > 1 ? 's' : ''}.`, 'lvl'),
          );
        },
      },
      ...tavNightBtn(),
      ...(S.flags.tealOwner ? [{ l: 'The register (co-owner)', f: tavRegister }] : []),
      {
        l: 'Need a crew?',
        f: () => {
          closeModal();
          crewMenu();
        },
      },
      { l: 'Leave', f: closeModal },
    ],
    acts,
  );
}
function poolGame() {
  const tv =
    S.tav && S.tav.day === S.day ? S.tav : (S.tav = { day: S.day, drinks: 0, rumor: false, pool: 0 });
  if (tv.pool >= 5) return toast('The hustlers are done losing to you for today.');
  const go = (bet) => {
    if (S.dirty + S.clean < bet) return toast('Not enough cash.', 'bad');
    closeModal();
    tv.pool++;
    lockGame(
      {
        title: `Pool · $${bet} a rack`,
        text: `A local hustler named Vince racks them up. Sink three clean shots before he gets a turn. (${5 - tv.pool} racks left today)`,
        pins: 3,
        speed: 1.0,
        zone: 0.14 + lvl('player') * 0.004,
        misses: 1,
      },
      (ok, ab) => {
        if (ab) {
          tv.pool--;
          return;
        }
        if (ok) {
          S.dirty += bet;
          gainXP('player', 8 + bet / 10);
          S.stats.poolWins = (S.stats.poolWins || 0) + 1;
          sfx('win');
          toast(`Eight ball, corner pocket. Vince pays ${fmt(bet)}.`, 'good');
        } else {
          pay(bet);
          toast(`Vince runs the table. You owe him ${fmt(bet)}.`, 'bad');
        }
      },
    );
  };
  openModal(
    'Pool table',
    `<p>"Fifty a rack, or are you scared?" Vince chalks his cue and grins.</p><p class="k">A timing game: three shots, one miss allowed. Player skill makes the pocket bigger.</p>`,
    [
      { l: '$20 rack', f: () => go(20) },
      { l: '$50 rack', f: () => go(50) },
      { l: '$100 rack', f: () => go(100) },
      closeBtn,
    ],
  );
}
function dartGame() {
  const tv =
    S.tav && S.tav.day === S.day ? S.tav : (S.tav = { day: S.day, drinks: 0, rumor: false, pool: 0 });
  tv.darts = tv.darts || 0;
  if (tv.darts >= 8) return toast('Your arm is done for the day.');
  tv.darts++;
  let score = 0,
    thrown = 0;
  const throwOne = () => {
    lockGame(
      {
        title: `Darts · throw ${thrown + 1} of 3`,
        text: `Score so far: ${score}. Bullseye is 50.`,
        pins: 1,
        speed: 1.1,
        zone: 0.08,
        misses: 0,
      },
      (ok, ab) => {
        if (ab) return;
        thrown++;
        const pts = ok ? (rnd() < 0.35 ? 50 : 25) : Math.floor(rnd() * 20) + 1;
        score += pts;
        if (thrown < 3) return throwOne();
        const best = S.stats.dartsBest || 0;
        const tix = Math.floor(score / 15);
        S.tickets = (S.tickets || 0) + tix;
        if (score > best) {
          S.stats.dartsBest = score;
          toast(`New darts best: ${score}! +${tix} prize tickets.`, 'lvl');
        } else toast(`Darts: ${score} points. +${tix} prize tickets.`, 'good');
        if (typeof lbSubmit === 'function') lbSubmit('darts', score);
      },
    );
  };
  throwOne();
}
function jukebox() {
  const acts = [];
  openModal(
    'Jukebox',
    `<p>Neon tubes and a stack of scratched 45s. Fifty cents a song.</p><p class="k">Pick the music while you're in Teal's.</p>`,
    Object.keys(SONGS)
      .map((k) => ({
        l: SONGS[k].n,
        on: AU.juke === k,
        f: () => {
          AU.juke = k;
          auInit();
          closeModal();
          toast(`Now playing: ${SONGS[k].n}`);
        },
      }))
      .concat([closeBtn]),
    acts,
  );
}
// ---- diner / chop shop / pit / hangar / yacht / resort / arcade ----
function dinerMenu(b) {
  const h = hr();
  if (h >= 23 || h < 6)
    return toast(`${b.name === 'ROUTE 9 DINER' ? 'Route 9' : 'Bait & Burgers'} is closed. 6am to 11pm.`);
  const it = (nm, c, en) => ({
    l: `${nm} ${fmt(c)} (+${en} energy)`,
    dis: S.dirty + S.clean < c || S.energy >= 100,
    f: () => {
      if (!pay(c)) return;
      S.energy = Math.min(100, S.energy + en);
      sfx('coin');
      toast(`${nm}. +${en} energy.`, 'good');
      dinerMenu(b);
    },
  });
  const route9 = b.name === 'ROUTE 9 DINER';
  openModal(
    route9 ? 'Route 9 Diner' : 'Bait & Burgers',
    `<p>${route9 ? 'Chrome stools, a jukebox with one working song, and a waitress who calls everybody "hon."' : 'A shack on the boardwalk. They sell bait on the left and burgers on the right and swear they use separate fridges.'}</p><p class="k">Energy: ${Math.round(S.energy)}/100</p>`,
    [
      it('Coffee', 4, 10),
      it(route9 ? 'Slice of pie' : 'Fish tacos', 9, 25),
      it(route9 ? 'Trucker breakfast' : 'Double burger', 15, 45),
      ...(route9
        ? []
        : [
            {
              l: 'Worms ×10 $15',
              have: 'bait',
              dis: S.dirty + S.clean < 15,
              f: () => {
                if (addItem('bait', 10) > 0) return toast('Backpack full.', 'bad');
                pay(15);
                dinerMenu(b);
              },
            },
          ]),
      closeBtn,
    ],
  );
}
function chopMenu() {
  if (storyTalk('dutch')) return;
  const v = Math.round(fenceValue() * 1.15);
  openModal(
    'Chop Shop',
    `<p>Sparks, a radio playing oldies, and a guy named Dutch who never looks up from the car he's stripping.</p><p>"Phones, watches, whatever. I pay better than Sly, and I don't ask for Cred."</p><p class="k">Pays 15% more than the usual fence for stolen goods. Your stolen goods are worth about ${fmt(v)} here.</p>`,
    [
      {
        l: `Sell all stolen goods (${fmt(v)} dirty)`,
        dis: !v,
        f: () => {
          sellLoot(1.15, false, 'Dutch');
          closeModal();
        },
      },
      closeBtn,
    ],
  );
}
function pitMenu() {
  const h = hr();
  if (storyTalk('moose')) return;
  if (h >= 21 || h < 3) return pitLadder();
  openModal(
    'The Pit',
    h >= 21 || h < 3
      ? `<p>Bass you can feel in your teeth. A ring of shipping pallets and a crowd waving cash.</p><p>A guy with a clipboard looks you up and down. "Fighters sign up with Moose. Moose ain't here tonight. Come back."</p><p class="k">Underground fights and a ranked ladder are coming with the new fighting system.</p>`
      : `<p>Chained shut. Somebody spray-painted a skull and the words <b>9PM</b> on the door.</p>`,
    [closeBtn],
  );
}
function hangarMenu() {
  if (storyTalk('rook')) return;
  if (S.flags.rookMet) return rookMenu();
  openModal(
    'Hangar 3',
    `<p>A twin-prop plane with no tail number sits under a tarp. A pilot named Rook is asleep in a lawn chair with a hat over her face.</p><p>"If you're here about work, I don't know you yet. Get your name around and I'll find you."</p><p class="k">Smuggling runs start here in a later chapter.</p>`,
    [closeBtn],
  );
}
function yachtMenu() {
  if (drip() >= 10 && !S.flags.yachtIn) {
    S.flags.yachtIn = true;
    toast("The host finally smiles. You're seated at the Yacht Club.", 'lvl');
  }
  const h = hr(),
    wk = Math.floor((S.day - 1) / 7),
    done = S.flags.cruiseWk === wk;
  openModal(
    'Yacht Club',
    `<p>White linen, brass, and people who say "summer" like it's a verb. The host looks at your shoes before your face.</p><p class="k">${drip() < 8 ? '<b style="color:var(--red)">The host won\'t seat you. You need 8+ drip.</b>' : 'Book a sunset cruise for you and your partner: big family bond boost, once a week, 5pm to 9pm.'}</p>`,
    [
      {
        l: done ? 'Cruise booked this week already' : `Sunset cruise (${fmt(BAL.cruiseCost)} clean)`,
        dis: done || drip() < 8 || S.clean < BAL.cruiseCost || h < 17 || h >= 21,
        f: () => {
          S.clean -= BAL.cruiseCost;
          S.flags.cruiseWk = wk;
          S.stats.cruises = (S.stats.cruises || 0) + 1;
          S.min += 150;
          loveUp(12);
          closeModal();
          openModal(
            'Sunset cruise',
            `<p style="font-size:18px">The sun goes down orange over the water. Jenn kicks her\u2063 shoes off and leans on the rail. For two hours, nobody calls you.</p><p class="k">Family bond +12.</p>`,
            [{ l: 'Back to shore', f: closeModal }],
          );
        },
      },
      closeBtn,
    ],
  );
}
function resortMenu() {
  if (storyTalk('snorlax')) return;
  const done = S.flags.spaDay === S.day;
  openModal(
    'Paloma Resort',
    `<p>A lobby with a waterfall in it. Somebody hands you a cold towel you didn't ask for.</p><p class="k">Spa day: heat −20 and full energy, takes 3 hours, once a day. A good way to spend clean money.</p>`,
    [
      {
        l: done ? 'Already had your spa day' : `Spa day (${fmt(BAL.spaCost)} clean)`,
        dis: done || S.clean < BAL.spaCost,
        f: () => {
          S.clean -= BAL.spaCost;
          S.flags.spaDay = S.day;
          S.stats.spaDays = (S.stats.spaDays || 0) + 1;
          S.min += 180;
          S.heat = clamp(S.heat - 20, 0, 100);
          S.energy = 100;
          closeModal();
          toast('Massage, steam room, cucumber water. Heat −20, energy full.', 'good');
        },
      },
      closeBtn,
    ],
  );
}
function arcadeCab(k) {
  arcadePlay(k);
}
function prizeMenu() {
  const t = S.tickets || 0;
  openModal(
    'Prize counter',
    `<p>A wall of plush animals, rubber spiders and one very sad lava lamp.</p><p class="k">You have <b>${t}</b> prize tickets. Earn them at the arcade cabinets and at darts in Teal's.</p>`,
    [
      {
        l: 'Mystery crate (150): a Rare crate',
        dis: t < 150,
        f: () => {
          S.tickets -= 150;
          giveCrate('rare', 'From the prize counter.');
          prizeMenu();
        },
      },
      {
        l: 'Candy rope (10): +15 energy',
        dis: t < 10,
        f: () => {
          S.tickets -= 10;
          S.energy = Math.min(100, S.energy + 15);
          toast('Sugar rush. +15 energy.', 'good');
          prizeMenu();
        },
      },
      {
        l: 'Squeaky toy (30): +8 bond for every pet',
        dis: t < 30 || !(S.pets || []).length,
        f: () => {
          S.tickets -= 30;
          for (const p of S.pets) p.bond = Math.min(100, p.bond + 8);
          toast('Your pets lose their minds over it.', 'good');
          prizeMenu();
        },
      },
      closeBtn,
    ],
  );
}
