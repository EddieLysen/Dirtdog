'use strict';
// ---------- CRIME: LOCKS, FIGHTS, THEFT ----------
const nightH = () => {
  const h = S.min / 60;
  return h >= 20 || h < 2;
};
let lockKH = null;
function lockGame(o, done) {
  let zone =
      (o.zone || 0.16) * (hasT('t_masterkey') ? 1.35 : 1) * (lvl('thief') >= 6 ? 1.15 : 1) +
      lvl('hustle') * 0.004,
    speed = o.speed || 0.9;
  let pos = 0,
    dir = 1,
    zc = 0.25 + rnd() * 0.5,
    hits = 0,
    miss = 0,
    over = false,
    lastT = performance.now(),
    flash = '';
  const pins = o.pins || 3,
    maxMiss = o.misses == null ? 1 : o.misses;
  const pinsHtml = () =>
    Array.from({ length: pins }, (_, i) => `<span class="pin ${i < hits ? 'on' : ''}"></span>`).join('');
  openModal(
    o.title,
    `<p>${o.text}</p>
    <div id="lk" class="lockbar"><div id="lkz" class="lkzone"></div><div id="lkm" class="lkmark"></div></div>
    <div class="lkinfo"><span id="lkp">${pinsHtml()}</span><span id="lkx" class="k">Mistakes left: ${maxMiss - miss}</span></div>
    <p class="k" style="text-align:center">${TOUCH ? 'Tap <b>Pick</b> or the bar' : '<kbd>E</kbd> or <kbd>Space</kbd>'} when the marker is in the gold zone</p>`,
    [
      { l: 'Pick', f: () => press() },
      { l: 'Back off', f: () => finish(false, true) },
    ],
  );
  lockModal = true;
  const setZone = () => {
    const z = $('lkz');
    if (z) {
      z.style.left = (zc - zone / 2) * 100 + '%';
      z.style.width = zone * 100 + '%';
    }
  };
  setZone();
  $('lk').onclick = () => press();
  if (TOUCH) {
    // Touch fires on finger-down, like a key press, so timing matches the keyboard.
    const fire = (e) => {
      e.preventDefault();
      press();
    };
    const pick = $('foot').querySelector('button');
    $('lk').onclick = pick.onclick = null;
    $('lk').onpointerdown = pick.onpointerdown = fire;
  }
  function press() {
    if (over) return;
    const ok = Math.abs(pos - zc) <= zone / 2 + 0.008;
    const lb = $('lk');
    if (ok) {
      hits++;
      if (!o.steady) speed *= 1.12;
      zc = o.near
        ? clamp(zc + (rnd() < 0.5 ? -1 : 1) * (0.15 + rnd() * 0.2), 0.12, 0.88)
        : 0.15 + rnd() * 0.7;
      setZone();
      if (lb) {
        lb.classList.remove('bad');
        lb.classList.add('good');
        setTimeout(() => lb && lb.classList.remove('good'), 180);
      }
    } else {
      miss++;
      if (lb) {
        lb.classList.add('bad');
        setTimeout(() => lb && lb.classList.remove('bad'), 220);
      }
    }
    const p = $('lkp');
    if (p) p.innerHTML = pinsHtml();
    const x = $('lkx');
    if (x) x.textContent = 'Mistakes left: ' + Math.max(0, maxMiss - miss);
    if (hits >= pins) setTimeout(() => finish(true), 160);
    else if (miss > maxMiss) setTimeout(() => finish(false), 200);
  }
  function finish(ok, ab) {
    if (over) return;
    over = true;
    removeEventListener('keydown', lockKH, true);
    lockKH = null;
    lockModal = false;
    closeModal();
    done(ok, !!ab);
  }
  lockKH = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) press();
    } else if (k === 'escape') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish(false, true);
    }
  };
  addEventListener('keydown', lockKH, true);
  (function tick(t) {
    if (over) return;
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    pos += dir * speed * dt;
    if (pos > 1) {
      pos = 1;
      dir = -1;
    }
    if (pos < 0) {
      pos = 0;
      dir = 1;
    }
    const m = $('lkm');
    if (!m) {
      over = true;
      removeEventListener('keydown', lockKH, true);
      return;
    }
    m.style.left = pos * 100 + '%';
    requestAnimationFrame(tick);
  })(lastT);
}
function fightOdds(diff) {
  const w = bestWeapon();
  return {
    w,
    c: clamp(
      trFx('fight') +
        (S.flags.liquid === S.day ? 0.05 : 0) +
        0.2 +
        w.p * 0.11 +
        lvl('hustle') * 0.02 -
        diff +
        (lvl('hustle') >= 9 ? 0.05 : 0) +
        (hasT('t_fang') ? 0.1 : 0) -
        (S.energy < 15 ? 0.1 : 0),
      0.05,
      0.95,
    ),
  };
}
function fight(en, cb) {
  const { w, c } = fightOdds(en.diff);
  const won = () => {
    S.stats.fightsWon = (S.stats.fightsWon || 0) + 1;
    gainXP('hustle', 12 + Math.round(en.diff * 40));
    addRep(2);
    if (w.n === 'Pistol') {
      S.heat = clamp(S.heat + 15, 0, 100);
      toast('The shot echoes down the block. Heat +15.', 'bad');
    }
    cb('win');
  };
  const lost = () => {
    const l = Math.min(2000, Math.floor(S.dirty * 0.2));
    S.dirty -= l;
    S.energy = Math.max(0, S.energy - 25);
    S.stats.fightsLost = (S.stats.fightsLost || 0) + 1;
    toast(`You lost the fight${l ? ` and ${fmt(l)} dirty` : ''}. Energy -25.`, 'bad');
    cb('lose');
  };
  const quick = quickFights();
  const btns = [
    {
      l: quick
        ? `Fight (${Math.round(c * 100)}%)`
        : `Fight (${c >= 0.7 ? "you're favored" : c >= 0.45 ? 'even fight' : c >= 0.25 ? 'tough' : 'very tough'})`,
      f: () => {
        closeModal();
        S.energy = Math.max(0, S.energy - 10);
        if (quick) {
          sfx('whiff');
          setTimeout(() => sfx('punch'), 120);
          if (rnd() < c) won();
          else lost();
          return;
        }
        brawl(en, c, w, (res) => {
          if (res === 'win') won();
          else if (res === 'ran') {
            toast('You got away.', 'good');
            cb('ran');
          } else lost();
        });
      },
    },
  ];
  if (en.rob)
    btns.push({
      l: `Hand over ${fmt(Math.min(1500, Math.floor(S.dirty * 0.3)))}`,
      f: () => {
        const l = Math.min(1500, Math.floor(S.dirty * 0.3));
        S.dirty -= l;
        closeModal();
        toast(`You handed over ${fmt(l)}.`, 'bad');
        cb('hand');
      },
    });
  if (en.run !== false) {
    const rc = clamp(0.35 + 0.15 * (S.gear.shoes || 0), 0, 0.8);
    btns.push({
      l: `Run (${Math.round(rc * 100)}%)`,
      f: () => {
        closeModal();
        if (rnd() < rc) {
          toast('You got away.', 'good');
          cb('ran');
        } else {
          const l = Math.min(800, Math.floor(S.dirty * 0.1));
          S.dirty -= l;
          S.energy = Math.max(0, S.energy - 15);
          toast(`They caught you.${l ? ` Lost ${fmt(l)}.` : ''}`, 'bad');
          cb('lose');
        }
      },
    });
  }
  if (en.leave)
    btns.push({
      l: 'Walk away',
      f: () => {
        closeModal();
        cb('leave');
      },
    });
  openModal(
    en.name,
    `<div class="dlg">${en.look ? `<img class="por" alt="" src="${charSprite(en.look, 'down', 0).toDataURL()}">` : ''}<div><p style="font-size:18px;margin:0">${en.line}</p>
    <p class="k" style="margin-top:10px">Fighting with: <b>${w.n}</b> (power ${w.p}). ${hasT('t_fang') ? 'Viper Fang +10%. ' : ''}${S.energy < 15 ? "You're exhausted (-10%). " : ''}Losing costs energy and some dirty cash.${quick ? '' : '<br><b>Controls:</b> A/D move, J or Space jab, K heavy hit, L or Shift block, S dodge' + (en.run !== false ? ', Esc run' : '') + '. Three quick jabs make a combo.'}</p></div></div>`,
    btns,
  );
  if (!en.run && !en.leave && !en.rob) lockModal = true;
}
// muggers
function maybeMugger() {
  if (famOut()) return;
  if (S.scene !== 'town' || modalOpen || S.dirty < 150 || fishing) return;
  const h = S.min / 60;
  if (!(h >= 21 || h < 2)) return;
  const d = curDist();
  let p = { flats: 0.18, harbor: 0.16, down: 0.08, hill: 0.03, canyon: 0.05 }[d.id] || 0.08;
  if (d.id === 'flats' && vipersActive()) p *= 2;
  if (hasT('t_pager')) p *= 0.7;
  if (rnd() < p) {
    const sp = randomSpot([0, 1, 2, 4, 5, 6, 8, 9, 13, 14], S.px, S.py, 6);
    if (!sp) return;
    const L = randLook(false);
    L.hat = 'hood';
    L.ts = 'hoodie';
    L.top = pick(['#2a2a32', '#3a3a44', '#4a3a3a']);
    L.id = 'mug' + Math.floor(rnd() * 3);
    npcs.push({
      type: 'mugger',
      x: sp[0],
      y: sp[1],
      tx: S.px,
      ty: S.py,
      spd: 40,
      ghost: true,
      life: 18,
      look: L,
      face: 1,
      dir: 'down',
    });
  }
}
function mugEvent(n) {
  fight(
    {
      name: 'Mugger',
      look: n.look,
      diff: 0.15,
      rob: true,
      line: '"Wallet. Phone. Now. Don\'t make this a thing."',
    },
    (r) => {
      if (r === 'win') {
        const g = 20 + Math.floor(rnd() * 80);
        S.dirty += g;
        toast(`He runs off and drops ${fmt(g)}.`, 'good');
      }
    },
  );
}
// civilians
const MARKS_ = 0;
const MARKS = {
  local: {
    name: 'local',
    col: '#b8b0a0',
    cash: [10, 35],
    loot: 0.15,
    pool: ['l_phone'],
    pins: 2,
    zone: 0.17,
    xp: 6,
    lv: 0,
  },
  tourist: {
    name: 'tourist',
    col: '#ffd24a',
    cash: [30, 90],
    loot: 0.3,
    pool: ['l_phone', 'l_phone', 'l_watch', 'l_coin'],
    pins: 2,
    zone: 0.16,
    xp: 10,
    lv: 2,
  },
  suit: {
    name: 'businessman',
    col: '#c08aff',
    cash: [70, 180],
    loot: 0.3,
    pool: ['l_watch', 'l_ring', 'l_phone', 'l_laptop'],
    pins: 3,
    zone: 0.14,
    xp: 16,
    lv: 4,
  },
};
const wary = () => {
  S.wary = S.wary && S.wary.day === S.day ? S.wary : { day: S.day };
  return S.wary;
};
const waryMult = () => {
  const w = wary()[curDist().id] || 0;
  return Math.max(0.45, 1 - w * (lvl('thief') >= 7 ? 0.04 : 0.08));
};
const thiefCash = (n) => Math.round(n * (lvl('thief') >= 10 ? 1.25 : 1) * [1, 1.15, 1, 0.85][seasonI()]);
function spawnCiv() {
  const p = randomSpot([1, 5, 6, 9, 13, 14], S.px, S.py, 14);
  if (!p) return;
  const d = curDist().id;
  const r = rnd(),
    mk =
      d === 'hill'
        ? r < 0.5
          ? 'suit'
          : 'tourist'
        : d === 'flats'
          ? r < 0.85
            ? 'local'
            : 'tourist'
          : r < 0.5
            ? 'local'
            : r < 0.78
              ? 'tourist'
              : 'suit';
  const L = randLook(false);
  L.id = 'civ' + Math.floor(rnd() * 1e6);
  if (mk === 'tourist') {
    L.top = pick(['#ff7a5a', '#5ad0c8', '#ffd24a', '#7ac05a']);
    L.ts = 'tee';
    L.hat = 'cap';
    L.hatc = pick(['#f3ead8', '#e8c040']);
  }
  if (mk === 'suit') {
    L.top = pick(['#2a2a3a', '#3a3a48', '#4a3a3a']);
    L.ts = 'jacket';
    L.inner = '#f3ead8';
    L.pants = L.top;
    L.shoes = '#1a1418';
    L.hat = null;
  }
  npcs.push({
    type: 'civ',
    mark: mk,
    x: p[0],
    y: p[1],
    tx: p[0],
    ty: p[1],
    spd: 17,
    look: L,
    face: 1,
    dir: 'down',
    life: 180 + rnd() * 140,
  });
}
const civOpen = (n) => !n.moving || (n.tx - n.x) * (S.px - n.x) + (n.ty - n.y) * (S.py - n.y) < 0;
function copNearPlayer(r = 9) {
  return npcs.find((c) => c.type === 'cop' && Math.hypot(c.x - S.px, c.y - S.py) < T * r);
}
function raiseAlarm(heat, msg) {
  S.heat = clamp(S.heat + heat, 0, 100);
  toast(msg, 'bad');
  const c = copNearPlayer(10);
  if (c) {
    sfx('siren');
    c.chase = 6 * (hasT('t_pager') ? 0.8 : 1);
    c.spd = [50, 46, 42][S.gear.shoes || 0];
  } else if (S.heat > 55) {
    const p = randomSpot([1, 2, 9, 14], S.px, S.py, 7);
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
        chase: 8,
        look: randLook(true),
      });
  }
}
const thiefHeat = (h) => Math.round(h * (lvl('thief') >= 8 ? 0.5 : 1));
function lootDrop(pool, cnt = 1) {
  const got = [];
  for (let i = 0; i < cnt; i++) {
    const id = pick(pool);
    giveItem(id, 1);
    got.push(ITEMS[id].name);
  }
  return got;
}
function pickpocket(n) {
  if (famBlock()) return;
  const M = MARKS[n.mark || 'local'],
    open = civOpen(n);
  if (lvl('thief') < M.lv)
    return toast(
      `${M.name[0].toUpperCase() + M.name.slice(1)}s are too careful for you yet. Needs Thief Lv ${M.lv}.`,
      'bad',
    );
  if (!useEnergy(4)) return;
  n.done = true;
  const wm = waryMult();
  const W = wary();
  W[curDist().id] = (W[curDist().id] || 0) + 1;
  lockGame(
    {
      title: `Pickpocket the ${M.name}`,
      text: `${open ? '<b style="color:var(--green)">They\'re distracted. Slightly bigger window.</b> ' : '<b style="color:var(--red)">They\'re walking toward you. Smaller window.</b> '}${wm < 1 ? `<b style="color:var(--red)">People around here are holding their pockets (−${Math.round((1 - wm) * 100)}% window). Try another district or come back tomorrow.</b> ` : ''}One clean motion per pin, no mistakes allowed. The marker keeps a steady pace.`,
      pins: M.pins,
      speed: 1.2,
      zone: M.zone * (open ? 1.15 : 0.85) * wm,
      misses: 0,
      steady: true,
      near: true,
    },
    (ok, ab) => {
      if (ab) {
        n.done = false;
        toast('You think better of it.');
        return;
      }
      S.stats.pickTries = (S.stats.pickTries || 0) + 1;
      if (ok) {
        const cash = thiefCash(M.cash[0] + Math.floor(rnd() * (M.cash[1] - M.cash[0])));
        S.dirty += cash;
        S.heat = clamp(S.heat + 2, 0, 100);
        S.stats.picks = (S.stats.picks || 0) + 1;
        gainXP('thief', M.xp);
        let msg = `Lifted ${fmt(cash)} from the ${M.name}`;
        if (rnd() < M.loot) {
          const id = pick(M.pool);
          giveItem(id, 1);
          msg += ` and a ${ITEMS[id].name}`;
        }
        toast(msg + '.', 'good');
      } else {
        n.tx = n.x + (rnd() - 0.5) * 200;
        n.ty = n.y + (rnd() - 0.5) * 200;
        n.spd = 55;
        raiseAlarm(
          thiefHeat(n.mark === 'suit' ? 16 : 10),
          `"Hey! THIEF!" Heat +${thiefHeat(n.mark === 'suit' ? 16 : 10)}.`,
        );
      }
    },
  );
}
// parked cars + houses
const CAR_SPOTS = PARKED_H.map(([x, y], i) => ({ id: 'c' + i, x: x * T + 14, y: y * T + 9 })).concat(
  PARKED_V.map(([x, y], i) => ({ id: 'v' + i, x: x * T + 9, y: y * T + 14 })),
);
const HOUSE_SPOTS = [
  { id: 'h0', x: 105.5, y: 5, name: 'the Whitfield place' },
  { id: 'h1', x: 105.5, y: 20, name: 'the Ashby place' },
  { id: 'h2', x: 105.5, y: 35, name: 'the Delacroix place' },
];
function carJob(c) {
  if (famBlock()) return;
  if (lvl('thief') < 3) return toast("You don't know how to open cars yet. Needs Thief Lv 3.", 'bad');
  if (!countItem('lockpick'))
    return openModal(
      'Parked car',
      '<p>Doors locked. Something on the back seat.</p><p class="k">You need a lockpick set. Sly sells them for 2 Cred.</p>',
      [closeBtn],
    );
  if (!useEnergy(5)) return;
  S.hit[c.id] = S.day;
  lockGame(
    {
      title: 'Car door',
      text: 'Old sedan, cheap lock. Feel for the pins.',
      pins: 2,
      speed: 0.95,
      zone: 0.15,
      misses: 1,
    },
    (ok, ab) => {
      if (ab) {
        S.hit[c.id] = 0;
        return;
      }
      if (ok) {
        S.stats.cars = (S.stats.cars || 0) + 1;
        gainXP('thief', 12);
        if (rnd() < 0.4) toast(`Found a ${lootDrop(LOOT_CAR)[0]} under the seat.`, 'good');
        else {
          const g = thiefCash(5 + Math.floor(rnd() * 35));
          S.dirty += g;
          toast(`Just loose cash in the cup holder. +${fmt(g)}.`);
        }
        S.heat = clamp(S.heat + 4, 0, 100);
      } else raiseAlarm(thiefHeat(18), `The car alarm screams. Heat +${thiefHeat(18)}.`);
    },
  );
}
function houseJob(hs) {
  if (famBlock()) return;
  if (lvl('thief') < 5) return toast('Hillcrest alarms are out of your league. Needs Thief Lv 5.', 'bad');
  if (!countItem('crowbar'))
    return openModal(
      'Back door',
      `<p>The back door of ${hs.name}. Dark windows. Nobody home.</p><p class="k">You need a crowbar. Logan's sells them.</p>`,
      [closeBtn],
    );
  if (!useEnergy(10)) return;
  S.hit[hs.id] = S.day;
  lockGame(
    {
      title: 'Back door',
      text: `You wedge the crowbar into the frame of ${hs.name}. The alarm panel blinks inside. Be precise.`,
      pins: 3,
      speed: 1.05,
      zone: 0.12,
      misses: 1,
    },
    (ok, ab) => {
      if (ab) {
        S.hit[hs.id] = 0;
        return;
      }
      if (ok) {
        S.stats.burgs = (S.stats.burgs || 0) + 1;
        gainXP('thief', 30);
        const g = thiefCash(80 + Math.floor(rnd() * 220));
        S.dirty += g;
        const got = lootDrop(LOOT_HOUSE, rnd() < 0.35 ? 2 : 1);
        S.heat = clamp(S.heat + 10, 0, 100);
        openModal(
          'In and out',
          `<p>You move through the dark house like you live there.</p><p>You took <b>${got.join('</b> and <b>')}</b>, plus ${fmt(g)} from a drawer.</p><p class="k">Fence the goods at Sly's. Heat +10.</p>`,
          [closeBtn],
        );
      } else {
        raiseAlarm(
          thiefHeat(30),
          `The house alarm goes off. Private security is on the way. Heat +${thiefHeat(30)}.`,
        );
      }
    },
  );
}
function fenceValue() {
  let v = 0;
  for (const k in LOOT) v += countItem(k) * LOOT[k][1];
  return v;
}
function sellLoot(mult, clean, who) {
  sfx('cash');
  const v = Math.round(fenceValue() * mult);
  if (!v) return toast('Nothing to fence.');
  for (const k in LOOT) removeItem(k, countItem(k));
  if (clean) S.clean += v;
  else S.dirty += v;
  S.stats.fenced = (S.stats.fenced || 0) + v;
  gainXP('hustle', Math.ceil(v / 80));
  toast(`${who} paid ${fmt(v)} ${clean ? 'clean' : 'dirty'}.`, 'good');
}
function buyOne(id, cost, cred, again) {
  if (countItem(id) > 0) return toast('You already have one.');
  if (cred && S.cred < cred) return toast('Not enough Cred.', 'bad');
  if (cost && S.dirty + S.clean < cost) return toast('Not enough cash.', 'bad');
  if (addItem(id, 1) > 0) return toast('Backpack full.', 'bad');
  if (cost) pay(cost);
  if (cred) S.cred -= cred;
  toast('Got the ' + ITEMS[id].name + '.', 'good');
  again();
}
function shopRow(id, price, acts, again, cred) {
  const own = countItem(id) > 0;
  acts.push(() => buyOne(id, price, cred, again));
  return `<div class="item"><img class="ic" src="${icon(id)}" alt=""><div><b>${ITEMS[id].name}</b><br><span class="k">${ITEMS[id].desc}</span></div>${own ? '<span class="up">OWNED</span>' : `<button class="mini" data-a="${acts.length - 1}">${[price ? fmt(price) : '', cred ? cred + ' Cred' : ''].filter(Boolean).join(' + ')}</button>`}</div>`;
}
