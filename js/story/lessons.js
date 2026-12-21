'use strict';
// ---------- showing you the ropes ----------
// People you have met explain one part of the screen, or one place, the first time it matters. The screen
// dims, the thing they mean stays lit, and one click (or E, Space, Enter) moves on. Kept from being a
// nuisance by a few rules: one at a time, never during a sale, a scene or another pop-up, a real gap
// between them, at most LSN_DAY a day, and "Skip the tips" ends them for good.
//
// A brand-new player's first day is taught here too (the entries marked `first`): move, meet the dog, pick
// the plant somebody left, sell it, plant your own, water, get home for dinner, sleep. Those come in order,
// one at a time. Each card asks for one thing in a sentence or two (tests hold each to 30 words) and names
// the key; once it is read, the bar at the top points at the thing until it is done. S.learn.f is the one
// you are on: unset or -1 when they are not running, FIRST.length once they are finished. While they run on
// days 1 and 2 the screen stays quiet (lsnQuiet).
//
// All the lines are in LESSONS so they are easy to rewrite. Each entry:
//   id    saved in S.learn.seen once shown
//   who   the speaker's name (a portrait is shown for anyone in LOOKS())
//   met   () => has the player met the speaker yet (the lesson waits until then)
//   ok    () => is this the moment
//   at    () => the screen rectangle to light up [x, y, w, h], or null for none
//   say   the line (kept to two or three short sentences)
//   sayT  the line on a touch screen, where the top strip and the Menu, Phone and Bag buttons replace the
//         panels and keys (the lit box moves to match: see LSN_TOUCH)
//   key   a key cap to show beside the line (touch screens show the menu button instead)
//   go    an errand to pin afterwards: { b: building kind or prop, label }
//   first a first-day step: t is its title, chk () => is it done (or ack: true when reading it is enough),
//         tg () => the world spot [x, y] the bar points at, lead: true to let the story lead while tg is null
const LSN_GAP = 40, // real seconds between two lessons
  LSN_DAY = 4, // at most this many a game day (door lines do not count)
  LSN_LAST_DAY = 5; // screen lessons stop after this day; anything still unseen is dropped
let LSN = null, // the lesson on screen
  lsnT = 0,
  lsnLast = -1e9;
const lsnRosa = () => !!S.flags.op1,
  lsnDee = () => !!S.flags.op2,
  lsnMo = () => S.story.ch >= 1;
// rectangles ------------------------------------------------------------------------------------------
const lsnBox = (els) => {
  els = els.filter(Boolean);
  if (!els.length) return null;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1e9,
    y1 = -1e9;
  for (const e of els) {
    const r = e.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    x0 = Math.min(x0, r.left);
    y0 = Math.min(y0, r.top);
    x1 = Math.max(x1, r.right);
    y1 = Math.max(y1, r.bottom);
  }
  return x1 > x0 ? [x0 - 6, y0 - 6, x1 - x0 + 12, y1 - y0 + 12] : null;
};
const lsnEl = (id) => () => lsnBox([$(id)]);
const lsnHudRows = () => lsnBox([...$('hud').querySelectorAll('.row')]);
const lsnHudBar = (word) => () => {
  const l = [...$('hud').querySelectorAll('.lbl')].find((e) => e.textContent.trim().startsWith(word));
  return l ? lsnBox([l, l.nextElementSibling]) : null;
};
const lsnDoor = (b) => {
  if (!b || !b.door || S.scene !== 'town') return null;
  const [x0, y0] = worldToScreen((b.door.x - 1) * T, (b.door.y - 3) * T),
    [x1, y1] = worldToScreen((b.door.x + 2) * T, (b.door.y + 1) * T);
  return [x0, y0, x1 - x0, y1 - y0];
};
const lsnBld = (k) => buildings.find((b) => b.kind === k || b.prop === k);
const lsnNear = (tx, ty, r) =>
  S.scene === 'town' && Math.hypot(S.px - (tx * T + 8), S.py - (ty * T + 8)) < r * T;
const lsnAtDoor = (k) => {
  const b = lsnBld(k);
  return !!b && lsnNear(b.door.x, b.door.y + 1, 1.7);
};
// On a touch screen the panels are folded into one strip and three buttons.
const LSN_TOUCH = {
  money: 'tStrip',
  heat: 'tStrip',
  f_heat: 'tStrip',
  energy: 'tStrip',
  clock: 'tStrip',
  e_clean: 'tStrip',
  goal: 'navBar',
  phone: 'tPhone',
  pack: 'tBag',
  journal: 'tMenu',
  map: 'tMenu',
};
const lsnAt = (L) => {
  if (TOUCH && LSN_TOUCH[L.id]) return lsnBox([$(LSN_TOUCH[L.id])]);
  return L.at ? L.at() : null;
};
const lsnHasAt = (L) => !!L.at || (TOUCH && !!LSN_TOUCH[L.id]);
// first-day helpers -------------------------------------------------------------------------------------
const alleyPlants = () => S.plants.alley.map((p, i) => ({ p, i })).filter((o) => o.p);
const potPx = (i) => {
  const [x, y] = HOME.pots[i];
  return [x * T + 8, y * T + 6];
};
const lsnBuyer = () => {
  const b = npcs
    .filter((n) => n.type === 'buyer' && !n.done && !n.want.startsWith('hd_'))
    .sort((a, c) => Math.hypot(a.x - S.px, a.y - S.py) - Math.hypot(c.x - S.px, c.y - S.py))[0];
  return b ? [b.x, b.y - 14] : null;
};
let lsnMoved = 0, // how far you have walked, for the first step
  lsnPX = null,
  lsnPY = null;
// Jenn's dinner text arrives with the dinner step (or 25 seconds in, without the first-day tips).
function dinnerText() {
  if (!S || S.flags.dinTxt || S.day > 1) return;
  S.flags.dinTxt = true;
  toast(
    'Jenn texts: "Dinner\'s at 6. Anytime before 9 is fine. Nathan made you something." Home is at the south end of Fifth Street.',
    'lvl',
  );
}
// the lessons -------------------------------------------------------------------------------------------
const LESSONS = [
  // --- your first day, in order ---
  {
    id: 'f_move',
    first: true,
    t: 'Look around',
    say: 'Walk with <kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> or the arrow keys.',
    chk: () => lsnMoved > 40,
  },
  {
    id: 'f_dog',
    first: true,
    t: 'You have company',
    say: 'Walk up to the dog and press <kbd>E</kbd>.',
    chk: () => S.learn.dog || S.flags.strayDone || !strayHere(),
    tg: () => (strayHere() ? [STRAY.x, STRAY.y - 10] : null),
  },
  {
    id: 'f_pick',
    first: true,
    t: 'Somebody left you a plant',
    say: 'The bushy plant in the cracked pot is ready. Walk up to it and press <kbd>E</kbd> to pick it.',
    chk: () => stt('harvested') >= 1 || !S.plants.alley.some((p) => p && p.left),
    tg: () => {
      const i = S.plants.alley.findIndex((p) => p && p.left);
      return i < 0 ? null : potPx(i);
    },
  },
  {
    id: 'f_sell',
    first: true,
    t: 'Make your first sale',
    say: 'Follow the arrow to the person with a green <b>$</b> bubble and press <kbd>E</kbd> to sell.',
    chk: () => stt('sold') >= 1,
    tg: lsnBuyer,
  },
  {
    id: 'f_plant',
    first: true,
    t: 'Now grow your own',
    say: 'Press <kbd>2</kbd> to hold your seeds. Then walk up to each empty pot and press <kbd>E</kbd>.',
    chk: () => stt('planted') >= 2,
    tg: () => {
      const i = [0, 1].find((i) => !S.plants.alley[i]);
      return i == null ? null : potPx(i);
    },
  },
  {
    id: 'f_water',
    first: true,
    t: 'Water them',
    say: 'Press <kbd>1</kbd> to hold the watering can, then press <kbd>E</kbd> at each pot. Plants only grow on days they get water.',
    chk: () => alleyPlants().length > 0 && alleyPlants().every((o) => o.p.w),
    tg: () => {
      const o = alleyPlants().find((o) => !o.p.w);
      return o ? potPx(o.i) : null;
    },
  },
  {
    id: 'f_dinner',
    first: true,
    t: 'Be home for dinner',
    say: 'Dinner at home is from 5pm to 9pm, and an arrow will lead you there. Until then, work on the objective on the right.',
    chk: () => (S.home.dinners || 0) >= 1 || S.day >= 2,
    // the arrow home waits for dinner time; until then the story objective leads
    lead: true,
    tg: () => {
      const b = hr() >= 17 ? navBuilding('home') : null;
      return b ? [b.x, b.y] : null;
    },
  },
  {
    id: 'f_sleep',
    first: true,
    t: 'Get some rest',
    say: 'Go back to your dumpster in the alley and press <kbd>E</kbd> to sleep. Be in bed before 2am.',
    chk: () => S.day >= 2,
    tg: () => [HOME.shelter.x * T + 18, HOME.shelter.y * T + 20],
  },
  {
    id: 'f_heat',
    first: true,
    t: 'Watch your Heat',
    say: 'Every sale adds <b>Heat</b> (top left), and at high Heat the cops notice you. Sleeping cools it off.',
    sayT: 'Every sale adds <b>Heat</b> (up top), and at high Heat the cops notice you. Sleeping cools it off.',
    at: lsnHudBar('Heat'),
    ack: true,
  },
  {
    id: 'f_own',
    first: true,
    t: "You're on your own",
    say: 'Water your plants every morning. If you get stuck, press <kbd>Esc</kbd> and open <b>Help</b>.',
    sayT: 'Water your plants every morning. If you get stuck, tap <b>Menu</b> and open <b>Help</b>.',
    ack: true,
  },
  // --- the screen, day 1 ---
  {
    id: 'hotbar',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => true,
    at: lsnEl('hotbar'),
    sayT: "That row is what you're carrying. Tap a thing to hold it. Use works whatever is in your hand. Seeds in your hand, Use at a pot. That's all gardening is.",
    say: "That row is what you're carrying. The number keys pick something up. E uses whatever is in your hand. Seeds in your hand, E at a pot. That's all gardening is.",
  },
  {
    id: 'money',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => stt('sold') >= 1,
    at: lsnHudRows,
    say: "Two numbers. Dirty is what you make out here. Clean is the only kind the landlord and the bank will take. Most of what's coming is dirty, so start thinking about that now.",
  },
  {
    id: 'heat',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => S.learn.seen.money && S.heat >= 8,
    at: lsnHudBar('Heat'),
    sayT: 'See Heat, up top? Every sale adds a little. Get it past fifty and the cops start looking for you by name. Sleep on it and it comes down.',
    say: 'That bar is Heat. Every sale adds a little. Get it past half and the cops start looking for you by name. Sleep on it and it comes down.',
  },
  {
    id: 'goal',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => S.story.st >= 1 || S.story.ch >= 1,
    at: lsnEl('quests'),
    sayT: "Lost? That bar is what you're meant to be doing. It points you at it and says how far.",
    say: "Lost? The box on the right is what you're meant to be doing. The bar up top points you at it and says how far.",
  },
  {
    id: 'energy',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => S.energy <= 62,
    at: lsnHudBar('Energy'),
    sayT: "You look half dead. Energy is up top. Planting, running, hauling, it all costs. Food puts some back, sleep puts it all back. Boone's on the corner sells food.",
    say: "You look half dead. The green bar is Energy. Planting, running, hauling, it all costs. Food puts some back, sleep puts it all back. Boone's on the corner sells food.",
    go: { b: 'rico', label: "Boone's: food and seeds" },
  },
  {
    id: 'clock',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => hr() >= 14.5,
    at: lsnEl('clock'),
    sayT: 'The time is up there too. Shops close, and your family eats between five and nine. Be in bed before two or you drop wherever you are standing. Tap that strip any time for the full picture.',
    say: 'Watch the clock. Shops close, and your family eats between five and nine. Be in bed before two or you drop wherever you are standing.',
  },
  {
    id: 'phone',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => (S.texts || []).length >= 1,
    key: 'P',
    say: "Your phone's been going off. People text you jobs, warnings and what time dinner is. Later it runs your errands too.",
  },
  {
    id: 'journal',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => S.day >= 2 || ($('navRw') && $('navRw').style.display !== 'none'),
    at: () => ($('navRw') && $('navRw').style.display !== 'none' ? lsnBox([$('navRw')]) : null),
    key: 'J',
    say: "Keep a journal. Crates you've earned, your achievements, what your skills do. When something's waiting in there, the game tells you.",
  },
  {
    id: 'pack',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => S.day >= 2 && S.inv.slice(0, invSize()).filter(Boolean).length >= 6,
    key: 'I',
    say: 'Your pockets are filling up. Open your backpack to move things around. Once it is full, whatever you pick stays where it is.',
  },
  {
    id: 'map',
    who: 'Big Mo',
    met: lsnMo,
    ok: () => true,
    key: 'M',
    say: 'Learn the map. Every place I send you is on it, and so is every place that will take your money.',
  },
  // --- errands: somebody sends you to see a place (days 2 and 3) ---
  {
    id: 'e_pier',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => S.day >= 2 && hr() < 15 && !hasRod(),
    say: "Slow morning? Sterling's at the end of the pier. A rod is twenty-five dollars and he pays clean for what you catch. Go and look.",
    go: { c: 'pete', label: "Sterling's pier: fishing" },
  },
  {
    id: 'e_clean',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => S.day >= 2 && S.dirty >= 150,
    at: lsnHudRows,
    say: "You're stacking dirty. The Tidewater's cashier turns it clean for a cut. Jeret's Laundry does it cheaper, but you'd have to buy the place. Go see the casino first.",
    go: { b: 'casino', label: 'Tidewater Casino: clean your cash' },
  },
  {
    id: 'e_megan',
    who: 'Lil Dee',
    met: lsnDee,
    ok: () => S.day >= 3 && hr() >= 9 && hr() < 20,
    say: "No offense, but you dress like the alley. Megan's sells clothes. Some doors in this town only open if you look like you belong behind them.",
    go: { b: 'threads', label: "Megan's: clothes" },
  },
  {
    id: 'e_logan',
    who: 'Big Mo',
    met: lsnMo,
    ok: () => S.day >= 3 && S.learn.seen.map && hr() >= 8 && hr() < 21,
    say: "Logan's Pawn. Better watering can, better shoes, better everything. He sells them in order, so start at the bottom.",
    go: { b: 'pawn', label: "Logan's Pawn: tools" },
  },
  // --- at the door: the owner says what the place is for (once each) ---
  {
    id: 'd_rico',
    door: 'rico',
    who: 'Boone',
    say: "Seeds, fertilizer, groceries. I open at seven. I don't ask where the money came from.",
  },
  {
    id: 'd_threads',
    door: 'threads',
    who: 'Megan',
    say: 'Nine to nine. Everything you wear adds to how you look, and how you look decides who lets you in.',
  },
  {
    id: 'd_pawn',
    door: 'pawn',
    who: 'Logan',
    say: 'Tools, eight to ten. Each one is better than the last. You buy them in order, no skipping.',
  },
  {
    id: 'd_casino',
    door: 'casino',
    who: 'Cashier',
    say: "Opens at ten. Buy chips, play, cash out. Dirty money comes back clean, less the house's twelve percent.",
  },
  {
    id: 'd_net',
    door: 'net',
    who: 'Adel',
    say: 'Stocks. Seven to eleven. Buy low, sell high. That is the only advice I give for free.',
  },
  {
    id: 'd_laundry',
    door: 'laundry',
    who: 'Jeret',
    skip: () => !!S.props.laundry,
    say: "She's for sale. Drop dirty cash in the register at night and it's clean by morning, for a small cut. Cheaper than the casino.",
  },
  {
    id: 'd_apt',
    door: 'apt',
    who: 'Michael',
    skip: () => !!S.props.apt,
    say: 'One bedroom. A real bed, a kitchen, and a closet with room for eight pots that never get rained on. Clean money only.',
  },
  {
    id: 'd_board',
    who: 'Rosa',
    met: lsnRosa,
    ok: () => lsnNear(BOARD.x, BOARD.y + 1, 2.2),
    at: () => {
      const [x0, y0] = worldToScreen((BOARD.x - 1) * T, (BOARD.y - 2) * T),
        [x1, y1] = worldToScreen((BOARD.x + 2) * T, (BOARD.y + 1.5) * T);
      return [x0, y0, x1 - x0, y1 - y0];
    },
    place: true,
    say: 'The job board. New jobs go up every morning. Take one, finish it before you sleep, get paid. Unfinished ones are gone by morning.',
  },
];
const FIRST = LESSONS.filter((l) => l.first);
for (const L of LESSONS)
  if (L.door) {
    L.place = true;
    L.ok = () => lsnAtDoor(L.door);
    L.at = () => lsnDoor(lsnBld(L.door));
  }
// Faces for the people behind the counters (they have no sprite in the world). Picked by Eddie, 18 Dec 2026.
const LSN_LOOKS = {
  Boone: {
    skin: '#e0a982',
    hair: '#5a3a1a',
    style: 'buzz',
    beard: 'mustache',
    hat: 'cap',
    hatc: '#c03a3a',
    top: '#f0e8d8',
    ts: 'tee',
    pants: '#3a4a6a',
    shoes: '#3a2a1a',
  },
  Megan: {
    skin: '#f0c8a0',
    hair: '#c0303a',
    style: 'long',
    top: '#f06fb0',
    ts: 'jacket',
    inner: '#fff',
    pants: '#2a2a3a',
    shoes: '#e8e0d0',
  },
  Logan: {
    skin: '#e0a982',
    hair: '#8a8a8a',
    style: 'slick',
    beard: 'stubble',
    top: '#5a4a3a',
    ts: 'jacket',
    inner: '#d0c0a0',
    pants: '#3a3a3a',
    shoes: '#2a1a10',
    acc: 'chain',
  },
  Adel: {
    skin: '#c08a5a',
    hair: '#1a1210',
    style: 'slick',
    top: '#2a3a6a',
    ts: 'jacket',
    inner: '#fff',
    pants: '#2a2a3a',
    shoes: '#1a1a1a',
  },
  Jeret: {
    skin: '#f0c8a0',
    hair: '#d8b060',
    style: 'short',
    top: '#7ac0e8',
    ts: 'tee',
    pants: '#e8e0d0',
    shoes: '#3a5a8a',
  },
  Michael: {
    skin: '#e8c8a8',
    hair: '#3a2a1a',
    style: 'slick',
    top: '#8a7a5a',
    ts: 'jacket',
    inner: '#fff',
    pants: '#3a3a3a',
    shoes: '#2a1a10',
  },
  Cashier: {
    skin: '#f0c8a0',
    hair: '#1a1210',
    style: 'bun',
    top: '#8a1a2a',
    ts: 'uniform',
    pants: '#1a1a1a',
    shoes: '#1a1a1a',
  },
};
const lsnPortrait = (who) => {
  const por = portraitOf(who);
  if (por) return por;
  const L = LSN_LOOKS[who];
  if (!L) return '';
  try {
    return `<img class="por" alt="" src="${charSprite({ ...L, id: 'lsn_' + who }, 'down', 0).toDataURL()}">`;
  } catch (e) {
    return '';
  }
};
// state ---------------------------------------------------------------------------------------------------
const lsnOn = () =>
  !!S &&
  !!S.learn &&
  !S.learn.done &&
  !(typeof navigator !== 'undefined' && navigator.webdriver && !window.__lessonsOn);
// first day -----------------------------------------------------------------------------------------------
const lsnFirstOn = () => lsnOn() && S.learn.f >= 0 && S.learn.f < FIRST.length;
// still on a first-day step before number i (the dinner text and new-item cards wait for theirs)
const lsnFirstBefore = (i) => lsnFirstOn() && S.learn.f < i;
// While the first-day steps run (days 1 and 2 only) the screen stays quiet: the story objective, the bar
// and the HUD. The featured job's crate, the goal bar, new-item cards and the key hints wait for lsnRelease().
const lsnQuiet = () => lsnFirstOn() && S.day <= 2;
function lessonFirstStart() {
  S.learn.done = false;
  S.learn.f = 0;
  for (const L of FIRST) delete S.learn.seen[L.id];
  lsnMoved = 0;
  lsnLast = -1e9;
  save();
}
// The step the bar at the top points at, once its card has been read (js/ui/nav.js).
function lsnFirstNav() {
  if (!lsnFirstOn()) return null;
  const L = FIRST[S.learn.f];
  if (L.ack || !S.learn.seen[L.id]) return null;
  const t = L.tg ? L.tg() : null;
  if (!t && L.lead) return null;
  return t
    ? { x: t[0], y: t[1], label: L.t, kind: 'First day', first: true }
    : { label: L.t, kind: 'First day', first: true };
}
// Twice a second: move on from finished steps, and show the next one's card.
function lsnFirstTick() {
  const L0 = S.learn;
  if (lsnPX != null) lsnMoved += Math.hypot(S.px - lsnPX, S.py - lsnPY);
  lsnPX = S.px;
  lsnPY = S.py;
  let L = FIRST[L0.f];
  while (L && (L.ack ? L0.seen[L.id] && !LSN : L.chk())) {
    L0.seen[L.id] = L0.seen[L.id] || S.day;
    L0.f++;
    NAV.t = 0;
    // the next card is the message: a chime, not one more toast on the pile
    sfx('coin');
    L = FIRST[L0.f];
    if (L0.f === 6) dinnerText();
  }
  if (!L) {
    S.dirty += 30;
    toast("First day done! Here's $30 to get you going.", 'lvl');
    save();
    return;
  }
  if (!L0.seen[L.id] && !lsnBusy() && S.scene === 'town') lessonShow(L);
}
// Hand over what was held back, once the first-day steps are finished, skipped or left open past day 2.
// They come back one at a time, not all at once: the screen first, the crate a few seconds later, then
// any new-item cards.
let lsnEndAt = 0;
function lsnRelease() {
  const now = performance.now();
  if (!lsnEndAt) lsnEndAt = now;
  if (now - lsnEndAt < 6000) return;
  if (S.flags.firstCrate) {
    const r = S.flags.firstCrate;
    delete S.flags.firstCrate;
    giveCrate(r, 'Featured job done.');
  }
  if (now - lsnEndAt < 12000) return;
  if (newQ.length && !newShowing) nextNewCard();
}
// Every HUD redraw: keep the quiet screen in step.
function lessonHud() {
  const quiet = lsnQuiet();
  if (document.body.classList.contains('lsnq') !== quiet) document.body.classList.toggle('lsnq', quiet);
  if (quiet) lsnEndAt = 0;
  else lsnRelease();
}
// A new game asks once whether you want them.
function lessonOffer() {
  openModal(
    'Welcome to Fifth Street',
    `<p style="font-size:18px">First time playing? The tips walk you through your first day, one step at a time.</p><p class="k">A card says what to do and the bar at the top shows where. You can skip the tips any time.</p>`,
    [
      {
        l: 'Show me the ropes',
        f: () => {
          closeModal();
          lessonFirstStart();
        },
      },
      {
        l: "I know what I'm doing",
        f: () => {
          closeModal();
          toast('Your pots are in the alley. Press 2 to hold your seeds, walk up to a pot and press E.');
        },
      },
    ],
  );
}
// Old saves: the tutorial was its own system with its own progress (S.tut). Anyone part-way through the
// current one carries on at the same step, with the earlier steps marked seen; everyone else is past it.
function migrateMenus(saved) {
  if (!saved) return;
  const t = saved.tut;
  if (t && t.on && t.v === 2) {
    const L = saved.learn || (saved.learn = {});
    L.seen = L.seen || {};
    L.f = clamp(Math.floor(t.i) || 0, 0, FIRST.length);
    for (let i = 0; i < L.f; i++) L.seen[FIRST[i].id] = L.seen[FIRST[i].id] || saved.day || 1;
    if (t.dog) L.dog = true;
  }
  delete saved.tut;
  if (saved.flags && saved.flags.tutCrate) {
    saved.flags.firstCrate = saved.flags.tutCrate;
    delete saved.flags.tutCrate;
  }
}
const lsnBusy = () =>
  modalOpen ||
  !!CS ||
  !!LSN ||
  fishing ||
  UI.all ||
  (typeof RUN !== 'undefined' && RUN) ||
  (typeof PO !== 'undefined' && PO) ||
  (typeof phoneOn !== 'undefined' && phoneOn) ||
  // a level-up or medal blocks only while it bursts; once it docks at the top the tips carry on beside it
  (typeof CEL !== 'undefined' && CEL && !CEL.done && !CEL.dock) ||
  // the morning Payday comes first: a tip card waits until it has been read
  (typeof paydayWait !== 'undefined' && paydayWait) ||
  $('title').style.display !== 'none';
onTick(() => lessonTick(), 130);
// Twice a second (a tick hook): is there something worth saying right now?
function lessonTick() {
  if (!lsnOn()) return;
  const L0 = S.learn;
  if (lsnFirstOn()) lsnFirstTick();
  // an errand survives a reload: put its arrow back
  if (L0.go && !NAV.pin) lsnPin(L0.go);
  if (L0.go && L0.goDay !== S.day) {
    // yesterday's errand: let it go rather than nag
    L0.go = null;
    if (NAV.pin && NAV.pin.errand) NAV.pin = null;
  }
  if (++lsnT % 2 || lsnBusy() || S.scene !== 'town') return;
  const now = performance.now() / 1000;
  if (L0.day !== S.day) {
    L0.day = S.day;
    L0.n = 0;
  }
  // where you are standing comes first: a door line beats a screen lesson
  for (const L of [...LESSONS.filter((l) => l.place), ...LESSONS.filter((l) => !l.place)]) {
    if (L0.seen[L.id] || L.first) continue;
    if (L.skip && L.skip()) {
      L0.seen[L.id] = 1;
      continue;
    }
    if (!L.place) {
      if (S.day > LSN_LAST_DAY) {
        L0.seen[L.id] = 1;
        continue;
      }
      if (now - lsnLast < LSN_GAP || L0.n >= LSN_DAY) continue;
      if (L.go && L0.go) continue; // one errand at a time
    } else if (now - lsnLast < 6) continue;
    if ((L.met && !L.met()) || !L.ok()) continue;
    const at = lsnAt(L);
    if (lsnHasAt(L) && !at && !L.key) continue; // the thing it points at is not on screen yet
    return lessonShow(L);
  }
}
function lsnPin(go) {
  let p = null;
  if (go.c && CONTACTS[go.c]) p = { x: CONTACTS[go.c].x * T + 8, y: CONTACTS[go.c].y * T + 8 };
  else {
    const b = lsnBld(go.b);
    if (b) p = { x: b.door.x * T + 8, y: (b.door.y + 1) * T + 4 };
  }
  if (p) NAV.pin = { ...p, place: '', label: go.label, kind: 'Errand', errand: true };
  NAV.t = 0;
}
// showing one -----------------------------------------------------------------------------------------------
function lessonShow(L) {
  LSN = { L, t0: performance.now() };
  S.learn.seen[L.id] = S.day;
  if (!L.place && !L.first) S.learn.n = (S.learn.n || 0) + 1;
  let el = $('lsn');
  if (!el) {
    document.body.insertAdjacentHTML(
      'beforeend',
      '<div id="lsn"><div id="lsnHole"></div><svg id="lsnArrow"><line id="lsnLine"/><polygon id="lsnTip"/></svg><div id="lsnCard" class="pnl"><div id="lsnPor"></div><div id="lsnTxt"><small id="lsnWho"></small><p id="lsnSay"></p><div id="lsnFoot"><button id="lsnSkip" type="button">Skip the tips</button><button id="lsnOk" type="button">Got it ✓</button></div></div></div></div>',
    );
    el = $('lsn');
    $('lsnOk').onclick = () => lessonDone();
    $('lsnSkip').onclick = () => lessonDone(true);
  }
  // a first-day step has no speaker: its number and title instead
  const por = L.first ? '' : lsnPortrait(L.who);
  $('lsnPor').style.display = L.first ? 'none' : '';
  $('lsnPor').innerHTML = por || (L.first ? '' : `<b class="lsn-ini">${L.who[0]}</b>`);
  $('lsnWho').textContent = L.first ? `First day · ${FIRST.indexOf(L) + 1} of ${FIRST.length}` : L.who;
  const key = L.key && !TOUCH ? `<span class="lsn-key">${L.key}</span>` : '';
  const how = !L.key
    ? ''
    : !TOUCH
      ? `Press ${L.key}.`
      : { P: 'Tap Phone.', I: 'Tap Bag.', J: 'It is under Menu.', M: 'It is under Menu.' }[L.key] || '';
  $('lsnSay').innerHTML =
    (L.first ? `<b class="lsn-t">${L.t}</b>` : '') +
    key +
    (L.first ? tw(gx((TOUCH && L.sayT) || L.say)) : gx((TOUCH && L.sayT) || L.say)) +
    (how ? ` <i class="lsn-how">${how}</i>` : '');
  $('lsnSkip').style.display = L.first || Object.keys(S.learn.seen).length >= 3 ? '' : 'none';
  el.style.display = 'block';
  sfx('click');
  lessonPlace();
}
// Every frame while one is up: the HUD redraws itself, the camera may still be settling.
function lessonPlace() {
  if (!LSN) return;
  const L = LSN.L,
    at = lsnAt(L),
    hole = $('lsnHole'),
    card = $('lsnCard'),
    W = innerWidth,
    H = innerHeight;
  const cw = Math.min(440, W - 24, Math.max(300, W * 0.56)),
    ch = card.offsetHeight || 150;
  card.style.width = cw + 'px';
  let cx, cy;
  if (at) {
    const [x, y, w, h] = at;
    hole.style.cssText = `display:block;left:${x}px;top:${y}px;width:${w}px;height:${h}px`;
    const mx = x + w / 2,
      my = y + h / 2;
    // beside the thing when there is room, otherwise above or below it
    if (W - (x + w) > cw + 60) cx = x + w + 44;
    else if (x > cw + 60) cx = x - cw - 44;
    else cx = clamp(mx - cw / 2, 12, W - cw - 12);
    if (cx > x + w || cx + cw < x) cy = clamp(my - ch / 2, 12, H - ch - 12);
    else cy = my > H / 2 ? y - ch - 44 : y + h + 44;
    cy = clamp(cy, 12, H - ch - 12);
    // arrow from the card's nearest edge to the lit box's nearest edge
    const ax = clamp(mx, cx, cx + cw),
      ay = clamp(my, cy, cy + ch),
      bx = clamp(ax, x, x + w),
      by = clamp(ay, y, y + h),
      d = Math.hypot(bx - ax, by - ay) || 1,
      ux = (bx - ax) / d,
      uy = (by - ay) / d;
    const ln = $('lsnLine'),
      tip = $('lsnTip');
    $('lsnArrow').style.display = d > 14 ? 'block' : 'none';
    ln.setAttribute('x1', ax);
    ln.setAttribute('y1', ay);
    ln.setAttribute('x2', bx - ux * 10);
    ln.setAttribute('y2', by - uy * 10);
    tip.setAttribute(
      'points',
      `${bx},${by} ${bx - ux * 16 - uy * 9},${by - uy * 16 + ux * 9} ${bx - ux * 16 + uy * 9},${by - uy * 16 - ux * 9}`,
    );
  } else {
    hole.style.cssText = 'display:block;left:50%;top:-40px;width:2px;height:2px';
    $('lsnArrow').style.display = 'none';
    cx = (W - cw) / 2;
    cy = H * 0.3;
  }
  card.style.left = cx + 'px';
  card.style.top = cy + 'px';
  requestAnimationFrame(lessonPlace);
}
function lessonDone(skipAll) {
  if (!LSN) return;
  if (performance.now() - LSN.t0 < 350 && !skipAll) return; // not on the same key press that was already held
  const L = LSN.L;
  LSN = null;
  lsnLast = performance.now() / 1000;
  $('lsn').style.display = 'none';
  if (skipAll) {
    S.learn.done = true;
    S.learn.go = null;
    if (NAV.pin && NAV.pin.errand) NAV.pin = null;
    toast('Tips are off. The Guide app on your phone has all of it.', 'good');
    return;
  }
  if (L.go) {
    S.learn.go = L.go;
    S.learn.goDay = S.day;
    lsnPin(L.go);
  }
}
// You reached the place an errand pointed at (called from the route marker).
function lessonArrive() {
  S.learn.go = null;
}
// One key or click moves on; nothing else gets through while a lesson is up.
addEventListener(
  'keydown',
  (e) => {
    if (!LSN) return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat) return;
    if (e.key === 'Enter' || e.key === ' ' || e.key === 'e' || e.key === 'E' || e.key === 'Escape')
      lessonDone();
  },
  true,
);
