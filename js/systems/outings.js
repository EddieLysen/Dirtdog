'use strict';
// ---------- FAMILY OUTINGS ----------
const FOL = { jenn: null, nathan: null };
let TRAIL = [];
const famOut = () => S.fam && (S.fam.jenn || S.fam.nathan);
const famWho = () => [S.fam.jenn && 'Jenn', S.fam.nathan && 'Nathan'].filter(Boolean).join(' and ');
const nathanLook = () => (S.fam && S.fam.shoes ? { ...NATHAN, id: 'nathan2', shoes: S.fam.shoes } : NATHAN);
const famNear = (tx, ty, r = 2.6) => Math.hypot(S.px - (tx * T + 8), S.py - (ty * T + 8)) < r * T;
const FAM_M = [
  {
    id: 'pier',
    who: ['jenn'],
    t: 'Sunset on the pier',
    d: "Walk Jenn out to the end of Sterling's pier between 6pm and 9pm.",
    ok: () => hr() >= 18 && hr() < 21,
    at: [29, 46.5],
    lines: [
      'The sun drops into the water like a coin into a slot.',
      'Jenn leans on the railing. "Remember when we used to do this every Friday?"',
      '"Friday, then. You\'re carrying the chairs."',
    ],
    rw: () => {
      loveUp(8);
      S.energy = Math.min(100, S.energy + 10);
      return 'Family bond up. +10 energy.';
    },
  },
  {
    id: 'catch',
    who: ['nathan'],
    t: 'Catch at the park',
    d: 'Take Nathan to the park fountain and play catch (8am to 8pm).',
    ok: () => hr() >= 8 && hr() < 20,
    at: [BOARD.x, BOARD.y + 1],
    game: 'catch',
  },
  {
    id: 'shoes',
    who: ['nathan'],
    t: 'New sneakers',
    d: "Nathan's shoes have holes. Walk him into Megan's and buy him a pair ($60).",
    kind: 'threads',
  },
  {
    id: 'groc',
    who: ['jenn'],
    t: 'Grocery run',
    d: "Walk Jenn to Boone's and pick up groceries ($40). Tonight's dinner will be a feast.",
    kind: 'rico',
  },
  {
    id: 'lesson',
    who: ['nathan'],
    t: 'Fishing lesson',
    d: 'Bring Nathan along and catch 2 fish while he watches.',
    fish: 2,
  },
  {
    id: 'stroll',
    who: ['jenn', 'nathan'],
    t: 'Boardwalk stroll',
    d: 'Take Jenn and Nathan down the boardwalk to the end of the pier (10am to 7pm).',
    ok: () => hr() >= 10 && hr() < 19,
    at: [29, 46.5],
    lines: [
      'Nathan runs ahead to every gull on the railing. Every single one.',
      'Jenn takes your hand. Nobody says anything as far as the bait shack.',
    ],
    rw: () => {
      loveUp(7);
      S.heat = clamp(S.heat - 5, 0, 100);
      return 'Family bond up. Heat -5.';
    },
  },
  {
    id: 'canyon',
    who: ['jenn', 'nathan'],
    t: 'Day trip to Pinewood',
    d: 'Take the whole family to the Ranger Station in Pinewood Canyon (before 6pm).',
    req: () => S.unlock.canyon,
    ok: () => hr() < 18,
    at: [135, 23],
    lines: [
      'Nathan sees his first deer and goes completely silent for the first time in his life.',
      'Ranger Cole lets him wear the ranger hat. He refuses to give it back for an hour.',
      'Jenn on the ride home: "We should live somewhere with trees someday."',
    ],
    rw: () => {
      loveUp(12);
      S.heat = clamp(S.heat - 10, 0, 100);
      return 'Family bond up a lot. Heat -10.';
    },
  },
];
function famToday() {
  const opts = FAM_M.filter((m) => !m.req || m.req());
  // one step a day through the list (the old day*7 always landed on the same plan once there were 7)
  let i = (S.day + 3) % opts.length;
  if (S.fam.lastM === opts[i].id) i = (i + 1) % opts.length;
  return opts[i];
}
function famGoOut(who) {
  if (hr() >= 20) return toast("It's too late to go out. Nathan has school.");
  for (const w of who) S.fam[w] = true;
  TRAIL = [];
  FOL.jenn = FOL.nathan = null;
  closeModal();
  if (S.scene !== 'town') leaveInside();
  toast(
    `${famWho()} ${who.length > 1 ? 'are' : 'is'} coming with you. No business while they\'re around.`,
    'good',
  );
}
function famSendHome(msg) {
  if (!famOut()) return;
  const m = S.fam.mission;
  if (m && m.day === S.day && !m.done) {
    toast(`${FAM_M.find((x) => x.id === m.id).t}: didn't happen today.`, 'bad');
    S.fam.mission = null;
  }
  S.fam.jenn = S.fam.nathan = false;
  FOL.jenn = FOL.nathan = null;
  if (msg) toast(msg);
}
function famMissionCur() {
  const m = S.fam && S.fam.mission;
  if (!m || m.done || m.day !== S.day) return null;
  return { m, def: FAM_M.find((x) => x.id === m.id) };
}
function famHas(def) {
  return def.who.every((w) => S.fam[w]);
}
function famComplete(def, extra) {
  const m = S.fam.mission;
  m.done = true;
  S.fam.lastM = def.id;
  S.fam.done = (S.fam.done || 0) + 1;
  S.stats.famOutings = (S.stats.famOutings || 0) + 1;
  const r = def.rw ? def.rw() : '';
  if (def.lines)
    dialog(def.who.length > 1 ? 'Family' : def.who[0] === 'jenn' ? 'Jenn' : 'Nathan', def.lines, 0, () =>
      toast(`${def.t} done. ${r}${extra || ''}`, 'lvl'),
    );
  else toast(`${def.t} done. ${r}${extra || ''}`, 'lvl');
}
function famTick(dt) {
  if (!S.fam) return;
  if (famOut() && hr() >= 21)
    famSendHome(
      `It's 9pm. ${famWho()} head${S.fam.jenn && S.fam.nathan ? '' : 's'} home. ${S.fam.nathan ? 'School night.' : ''}`,
    );
  if (!famOut() || S.scene !== 'town') return;
  const L = TRAIL[TRAIL.length - 1];
  if (!L || Math.hypot(S.px - L.x, S.py - L.y) > 3) TRAIL.push({ x: S.px, y: S.py });
  if (TRAIL.length > 90) TRAIL.shift();
  const slots = [];
  if (S.fam.jenn) slots.push('jenn');
  if (S.fam.nathan) slots.push('nathan');
  slots.forEach((w, i) => {
    let f = FOL[w];
    if (!f) f = FOL[w] = { x: S.px - 10 - i * 8, y: S.py + 6, dir: 'down', face: 1, moving: false, wd: 0 };
    const tp = TRAIL[Math.max(0, TRAIL.length - 1 - (7 + i * 7))] || { x: S.px, y: S.py };
    const dx = tp.x - f.x,
      dy = tp.y - f.y,
      d = Math.hypot(dx, dy);
    if (d > 2) {
      const sp = Math.min(d, (d > 40 ? 120 : 62) * dt);
      f.x += (dx / d) * sp;
      f.y += (dy / d) * sp;
      f.moving = true;
      f.wd += sp;
      f.face = dx >= 0 ? 1 : -1;
      f.dir = dirOf(dx, dy);
    } else f.moving = false;
  });
  S.fam.out = (S.fam.out || 0) + dt;
  if (S.fam.out > 60) {
    S.fam.out = 0;
    if ((S.fam.dayLove || 0) < 6 || S.fam.dayLoveDay !== S.day) {
      if (S.fam.dayLoveDay !== S.day) {
        S.fam.dayLoveDay = S.day;
        S.fam.dayLove = 0;
      }
      S.fam.dayLove++;
      loveUp(1);
    }
  }
  const c = famMissionCur();
  if (c && c.def.at && famHas(c.def) && famNear(c.def.at[0], c.def.at[1]) && !modalOpen) {
    if (c.def.ok && !c.def.ok()) {
      if (!c.m.warned) {
        c.m.warned = true;
        toast(`${c.def.t}: not the right time. ${c.def.d}`);
      }
      return;
    }
    if (c.def.game === 'catch') {
      c.m.done = true;
      lockGame(
        {
          title: 'Catch with Nathan',
          text: 'Nathan throws. Get your glove there in time. Five throws.',
          pins: 5,
          speed: 0.9,
          zone: 0.2,
          misses: 3,
          steady: true,
        },
        (ok) => {
          loveUp(ok ? 6 : 4);
          S.home.play = S.day;
          S.fam.mission.done = false;
          famComplete(
            c.def,
            ok ? ' Nathan: "You caught ALL of them!"' : ' Nathan: "You\'re rusty, Dad\u2061."',
          );
        },
      );
      return;
    }
    famComplete(c.def);
  }
}
function famEnterHook(kind) {
  const c = famMissionCur();
  if (!c || !famHas(c.def) || c.def.kind !== kind) return false;
  const cost = kind === 'threads' ? 60 : 40;
  if (S.dirty + S.clean < cost) {
    toast(`You need ${fmt(cost)}.`, 'bad');
    return true;
  }
  pay(cost);
  if (kind === 'threads') {
    S.fam.shoes = pick(['#5ad05a', '#ffd24a', '#5ff2ff', '#ff6fd8']);
    sprCache.clear && sprCache.clear();
    famComplete({
      ...c.def,
      lines: [
        'Megan helps Nathan try on eleven pairs.',
        'He picks the loudest ones in the store and runs laps around the racks.',
        '"These make me at least TWO times faster."',
      ],
      rw: () => {
        loveUp(6);
        return 'Family bond up. Nathan has new sneakers.';
      },
    });
  } else {
    S.home.feast = S.day;
    famComplete({
      ...c.def,
      lines: [
        'Jenn reads the list out loud. You keep putting snacks in the basket. She\u2063 keeps taking them out.',
        '"Okay. One bag. Don\'t tell your mom\u2063 I said that."',
      ],
      rw: () => {
        loveUp(4);
        return 'Family bond up. Dinner tonight counts double.';
      },
    });
  }
  return true;
}
function famFishHook() {
  const c = famMissionCur();
  if (!c || !c.def.fish || !famHas(c.def)) return;
  c.m.prog = (c.m.prog || 0) + 1;
  if (c.m.prog >= c.def.fish)
    famComplete({
      ...c.def,
      lines: [
        "Nathan holds the second fish like it's made of glass.",
        '"Can we put it in the bathtub?" No. "Can we name it?" ...Okay.',
      ],
      rw: () => {
        loveUp(6);
        gainXP('fish', 40);
        return 'Family bond up. +40 Angler XP.';
      },
    });
  else toast(`Fishing lesson: ${c.m.prog}/${c.def.fish}`);
}
function famBlock(what) {
  if (!famOut()) return false;
  toast(`Not with ${famWho()} here. ${what || 'Take them home first.'}`, 'bad');
  return true;
}
function famMenuButtons(who, btns) {
  const t = hr();
  const H = S.home;
  if (famOut())
    btns.unshift({
      l: 'Head back inside',
      f: () => {
        famSendHome(`${famWho()} head${S.fam.jenn && S.fam.nathan ? '' : 's'} inside.`);
        familyMenu(who);
      },
    });
  else {
    btns.unshift(
      {
        l: who === 'jenn' ? 'Come out with me' : 'Want to come with me?',
        dis: t < 8 || t >= 20,
        f: () => famGoOut([who]),
      },
      { l: 'Whole family outing', dis: t < 8 || t >= 20, f: () => famGoOut(['jenn', 'nathan']) },
    );
  }
  if (who === 'jenn') {
    const m = famMissionCur(),
      today = famToday();
    if (!S.fam.mission || S.fam.mission.day !== S.day)
      btns.unshift({
        l: `Today's plan: ${today.t}`,
        f: () => {
          openModal(
            "Today's family plan",
            `<p style="font-size:18px"><b>${today.t}</b></p><p>${today.d}</p><p class="k">Bringing: ${today.who.map((w) => (w === 'jenn' ? 'Jenn' : 'Nathan')).join(' and ')}. No business while they're with you. They head home at 9pm.</p>`,
            [
              {
                l: "Let's go",
                f: () => {
                  S.fam.mission = { id: today.id, day: S.day };
                  famGoOut(today.who);
                },
              },
              { l: 'Maybe later', f: () => familyMenu('jenn') },
            ],
          );
        },
      });
  }
}
function famDraw(ents, ox, oy) {
  if (!famOut() || S.scene !== 'town') return;
  for (const w of ['jenn', 'nathan']) {
    const f = FOL[w];
    if (!S.fam[w] || !f) continue;
    const L = w === 'jenn' ? JENN : nathanLook();
    ents.push({
      y: f.y,
      f: () => drawEnt(L, f.x - ox, f.y - oy, f.dir, f.face, f.moving, f.wd, w === 'nathan' ? KID_SCALE : 1),
    });
  }
}
