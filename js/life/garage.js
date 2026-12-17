'use strict';
// =================== CARS: garage and exotics ===================
const CARS = [
  {
    id: 'beater',
    name: "'92 Hatchback",
    cost: 2500,
    spd: 1.6,
    col: '#a8603a',
    shape: 'hatch',
    drip: 0,
    req: { hustle: 2 },
    cls: 'Street',
    d: 'Rusty, loud and yours. Beats walking.',
  },
  {
    id: 'sedan',
    name: 'Town Sedan',
    cost: 9000,
    spd: 1.95,
    col: '#3a5a8a',
    shape: 'sedan',
    drip: 1,
    req: { hustle: 4, player: 2 },
    cls: 'Street',
    d: "Nobody looks twice at it. That's the point.",
  },
  {
    id: 'gt',
    name: 'Coastline GT',
    cost: 32000,
    spd: 2.5,
    col: '#c8302a',
    shape: 'sport',
    drip: 2,
    req: { hustle: 6, player: 4, thief: 3 },
    cls: 'Sport',
    d: 'Your first real race car. Opens Midnight Runs in Hillcrest.',
  },
  {
    id: 'muscle',
    name: "'69 Thunderhawk",
    cost: 68000,
    spd: 2.6,
    col: '#e8a020',
    stripe: '#1a1418',
    shape: 'muscle',
    drip: 3,
    req: { hustle: 7, player: 5, thief: 4 },
    races: 3,
    cls: 'Exotic',
    d: "Big block, twin stripes. The seller only deals with people who've won street races.",
  },
  {
    id: 'bulwark',
    name: 'Bulwark Armored SUV',
    cost: 120000,
    spd: 2.2,
    col: '#2a302a',
    shape: 'suv',
    drip: 3,
    armor: true,
    req: { hustle: 8, thief: 6, grow: 5 },
    cls: 'Exotic',
    d: "Bulletproof glass and run-flat tires. Cops can't stop or bust you while you drive it.",
  },
  {
    id: 'tempesta',
    name: 'Vesuvio Tempesta',
    cost: 240000,
    spd: 2.95,
    col: '#f0d020',
    shape: 'super',
    drip: 6,
    req: { hustle: 8, player: 7, grow: 6 },
    races: 8,
    cls: 'Exotic',
    d: 'Italian, yellow and furious. Biggest shift window in the game short of the Kaiser.',
  },
  {
    id: 'silvermoon',
    name: "'57 Silvermoon Gullwing",
    cost: 380000,
    spd: 2.4,
    col: '#c8ccd4',
    shape: 'classic',
    drip: 10,
    req: { player: 9, fish: 6, thief: 6 },
    need: () => S.unlock.hill,
    needTxt: 'Hillcrest unlocked',
    cls: 'Collector',
    d: 'Doors open like wings. +10 drip just for owning it.',
  },
  {
    id: 'kaiser',
    name: 'Kaiser Nachtfalke',
    cost: 750000,
    spd: 3.3,
    col: '#16161c',
    glow: '#5ff2ff',
    shape: 'hyper',
    drip: 8,
    req: { grow: 8, hustle: 8, player: 8, thief: 8, chem: 8, fish: 8 },
    races: 15,
    need: () => sideDoneK('duke'),
    needTxt: "Snorlax's story finished",
    cls: 'Hypercar',
    d: "One of three in the world. The last car you'll ever want.",
  },
];
const carDef = (id) => CARS.find((c) => c.id === id);
const myCar = () => S.car && carDef(S.car.id);
function carDrip() {
  const c = S.car && CARS.find((x) => x.id === S.car.id);
  return (
    (c ? c.drip : 0) + ((S.garage || []).includes('silvermoon') && !(c && c.id === 'silvermoon') ? 4 : 0)
  );
}
function carReqOK(c) {
  return crossOK(c.req) && (!c.races || (S.stats.racesWon || 0) >= c.races) && (!c.need || c.need());
}
function carReqTxt(c) {
  return [
    crossTxt(c.req),
    c.races ? `${c.races} races won (${S.stats.racesWon || 0})` : '',
    c.need ? c.needTxt : '',
  ]
    .filter(Boolean)
    .join(' · ');
}
function drawAuto(g, X, Y, c, dir, face) {
  X = Math.round(X);
  Y = Math.round(Y);
  const sh = c.shape,
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    },
    O = '#140c14';
  const dk = shade(c.col, -0.3),
    lt = shade(c.col, 0.3),
    gl = c.shape === 'hyper' ? '#3a4a5a' : '#a8d8f0';
  if (dir === 'side') {
    const L =
        { hatch: 24, sedan: 28, sport: 28, muscle: 30, suv: 28, super: 32, classic: 30, hyper: 32 }[sh] || 28,
      bh = { suv: 9, super: 5, hyper: 5, sport: 6 }[sh] || 7;
    g.save();
    g.translate(X, Y);
    if (face < 0) g.scale(-1, 1);
    const x0 = -L / 2,
      yb = 4;
    if (c.glow) {
      g.fillStyle = c.glow + '66';
      g.fillRect(x0 - 2, yb + 1, L + 4, 3);
    }
    g.fillStyle = 'rgba(10,5,15,.35)';
    g.fillRect(x0 + 1, yb + 2, L, 2);
    const cab = {
      hatch: [x0 + 3, L - 9, 6],
      sedan: [x0 + 7, L - 15, 5],
      sport: [x0 + 9, L - 18, 4],
      muscle: [x0 + 9, L - 17, 5],
      suv: [x0 + 3, L - 8, 7],
      super: [x0 + 11, L - 19, 4],
      classic: [x0 + 9, L - 17, 5],
      hyper: [x0 + 11, L - 20, 4],
    }[sh] || [x0 + 7, L - 15, 5];
    R(cab[0] - 1, yb - bh - cab[2] - 1, cab[1] + 2, cab[2] + 2, O);
    R(x0 - 1, yb - bh - 1, L + 2, bh + 2, O);
    R(x0, yb - bh, L, bh, c.col);
    R(cab[0], yb - bh - cab[2], cab[1], cab[2], c.col);
    R(cab[0] + 1, yb - bh - cab[2] + 1, cab[1] - 2, cab[2] - 1, gl);
    R(cab[0] + Math.floor(cab[1] / 2), yb - bh - cab[2] + 1, 1, cab[2] - 1, c.col);
    R(x0, yb - bh, L, 1, lt);
    R(x0, yb - 2, L, 2, dk);
    if (c.stripe) {
      R(x0, yb - bh + 2, L, 2, c.stripe);
    }
    if (sh === 'classic') {
      R(x0, yb - bh + 3, L, 1, '#f0f0f0');
    }
    if (sh === 'super' || sh === 'hyper') {
      R(x0 - 1, yb - bh - 3, 3, 3, O);
      R(x0 - 1, yb - bh - 3, 4, 1, c.glow || dk);
    }
    if (sh === 'suv') {
      R(cab[0] + 1, yb - bh - cab[2] - 2, cab[1] - 2, 1, '#5a5a5a');
    }
    R(x0 + L - 2, yb - bh + 1, 2, 2, '#ffe8a0');
    R(x0, yb - bh + 1, 1, 2, '#e8302a');
    for (const wx of [x0 + 4, x0 + L - 8]) {
      R(wx - 1, yb - 2, 6, 5, O);
      R(wx, yb - 1, 4, 3, '#3a3a42');
      R(wx + 1, yb, 2, 1, sh === 'classic' ? '#f0f0f0' : '#8a8a96');
    }
    g.restore();
    return;
  }
  const w = sh === 'suv' ? 16 : sh === 'super' || sh === 'hyper' ? 16 : 14,
    h = { hatch: 20, suv: 24, super: 26, hyper: 26 }[sh] || 24;
  if (c.glow) {
    g.fillStyle = c.glow + '55';
    g.fillRect(X - w / 2 - 2, Y - h / 2 - 1, w + 4, h + 2);
  }
  R(X - w / 2 + 1, Y - h / 2 + 3, w, h, 'rgba(10,5,15,.35)');
  R(X - w / 2 - 1, Y - h / 2 - 1, w + 2, h + 2, O);
  R(X - w / 2, Y - h / 2, w, h, c.col);
  const up = dir === 'up';
  R(X - w / 2 + 2, Y + (up ? -h / 2 + 3 : h / 2 - 9), w - 4, 5, gl);
  R(X - w / 2 + 2, Y - 3, w - 4, 6, dk);
  if (c.stripe) R(X - 2, Y - h / 2, 4, h, c.stripe);
  if (sh === 'super' || sh === 'hyper') R(X - w / 2, Y + (up ? h / 2 - 2 : -h / 2), w, 2, c.glow || O);
  R(X - w / 2, Y - h / 2, w, 1, lt);
  for (const yy of [Y - h / 2 + 3, Y + h / 2 - 8]) {
    R(X - w / 2 - 2, yy, 2, 5, O);
    R(X + w / 2, yy, 2, 5, O);
  }
  R(X - w / 2 + 1, Y + (up ? -h / 2 : h / 2 - 1), 2, 1, up ? '#ffe8a0' : '#e8302a');
  R(X + w / 2 - 3, Y + (up ? -h / 2 : h / 2 - 1), 2, 1, up ? '#ffe8a0' : '#e8302a');
}
function drawCarAt(X, Y, col, dir, face) {
  const c = myCar() || CARS[0];
  drawAuto(vx, X, Y, c, dir, face);
}
const carPics = {};
function carPic(c) {
  if (carPics[c.id]) return carPics[c.id];
  const [cv2, g] = mk(40, 22);
  drawAuto(g, 20, 15, c, 'side', 1);
  carPics[c.id] = cv2.toDataURL();
  return carPics[c.id];
}
function carMenu() {
  S.garage = S.garage || [];
  const acts = [];
  const mc = myCar();
  const own =
    S.garage
      .map((id) => {
        const c = carDef(id),
          act = mc && mc.id === id;
        acts.push(() => {
          if (S.driving) return toast('Park first (V).', 'bad');
          S.car = { id, px: null, py: null };
          toast(`The ${c.name} is waiting at home. Press V outside to drive.`, 'good');
          carMenu();
        });
        return `<div class="car-row"><img src="${carPic(c)}" alt=""><div><b>${c.name}</b><small>${c.cls} · speed ×${c.spd}${c.drip ? ` · +${c.drip} drip` : ''}${c.armor ? ' · armored' : ''}</small></div><button class="mini" data-a="${acts.length - 1}" ${act ? 'disabled' : ''}>${act ? 'Driving' : 'Take it'}</button></div>`;
      })
      .join('') || '<p class="k">No cars yet.</p>';
  const lot = CARS.filter((c) => !S.garage.includes(c.id))
    .map((c) => {
      const ok = carReqOK(c),
        afford = S.clean >= c.cost,
        ex = c.cls !== 'Street' && c.cls !== 'Sport';
      acts.push(() => {
        if (!carReqOK(c) || S.clean < c.cost) return;
        S.clean -= c.cost;
        const first = !S.garage.length;
        S.garage.push(c.id);
        S.car = { id: c.id, px: null, py: null };
        S.driving = false;
        if (!S.chests.car) S.chests.car = emptyInv(36);
        if (first) {
          closeModal();
          csPlay('car', () => toast(`The ${c.name} is yours. Press V outside to drive.`, 'lvl'));
        } else if (ex) {
          closeModal();
          csPlay('exotic', () => toast(`The ${c.name} is yours.`, 'lvl'));
        } else {
          toast(`The ${c.name} is yours. Press V outside to drive.`, 'lvl');
          carMenu();
        }
      });
      return `<div class="car-row${ok ? '' : ' locked'}"><img src="${carPic(c)}" alt="" style="${ok ? '' : 'filter:brightness(.15)'}"><div><b>${ok || !ex ? c.name : '??? · ' + c.cls}</b><small>${fmt(c.cost)} clean · ×${c.spd}${c.drip ? ` · +${c.drip} drip` : ''}${c.armor ? ' · armored' : ''}</small><small class="${ok ? '' : 'bad'}">${ok ? c.d : 'Needs ' + carReqTxt(c)}</small></div><button class="mini" data-a="${acts.length - 1}" ${ok && afford ? '' : 'disabled'}>Buy</button></div>`;
    })
    .join('');
  if (mc)
    acts.push(() => {
      if (!carNear() && !S.driving) return toast('Walk to your car first.', 'bad');
      closeModal();
      chestMenu('car', 'Trunk');
    });
  openModal(
    'Garage',
    `<p class="k">Clean money only. <kbd>V</kbd> to get in or out on the street. Race wins unlock the exotic dealer. Your active car adds its drip to your style.</p><h4 class="ph-h">Your garage</h4>${own}<h4 class="ph-h">Coastline Motors and exotics by appointment</h4>${lot}`,
    [...(mc ? [{ l: 'Open trunk', f: acts[acts.length - 1] }] : []), { l: 'Back', f: phoneMenu }],
    acts,
  );
}
// races
const RACERS = {
  dez: {
    name: 'Dez',
    look: { ...LK.kane, id: 'dez', hatc: '#5ff2ff', top: '#2a2a3a' },
    line: '"Flats loop. Red light to red light. You in?"',
    bets: [200, 1000, 5000],
    pins: 4,
    speed: 1.15,
    minSpd: 0,
    where: 'Flats loop',
  },
  val: {
    name: 'Valentina',
    look: {
      id: 'val',
      skin: '#f0c8a0',
      hair: '#1a1210',
      style: 'long',
      top: '#e8302a',
      ts: 'jacket',
      inner: '#1a1418',
      pants: '#1a1418',
      shoes: '#e8302a',
      acc: 'shades',
    },
    line: '"Hillcrest Drive, gate to gate, no brakes on the hairpin. Bring something fast or don\'t bring anything."',
    bets: [10000, 25000, 50000],
    pins: 5,
    speed: 1.35,
    minSpd: 2.5,
    where: 'Midnight Run',
  },
};
function raceMenu(who) {
  who = RACERS[who] ? who : 'dez';
  const R = RACERS[who],
    mc = myCar();
  if (!mc) return dialog(R.name, ['"No wheels, no race."'], 0, () => {});
  if (mc.spd < R.minSpd)
    return dialog(
      R.name,
      [`"In THAT? Come back in something that does better than ×${R.minSpd} (sport car or faster)."`],
      0,
      () => {},
    );
  openModal(
    R.where,
    `<div class="dlg"><img class="por" alt="" src="${charSprite(R.look, 'down', 0).toDataURL()}"><div><p style="font-size:18px;margin:0">${R.line}</p><p class="k" style="margin-top:8px">Your ${mc.name} (×${mc.spd}). ${R.pins} shifts, timed in the gold zone. Faster cars get a wider zone. Winner takes the pot in dirty cash. Wins so far: ${S.stats.racesWon || 0}.</p></div></div>`,
    [
      ...R.bets.map((b, i) => ({
        l: `Race for ${fmt(b)}`,
        dis: S.dirty < b,
        f: () => {
          closeModal();
          S.dirty -= b;
          S.stats.races = (S.stats.races || 0) + 1;
          lockGame(
            {
              title: `${R.where} · ${fmt(b)} pot`,
              text: 'Engine screaming. Hit each shift in the gold zone.',
              pins: R.pins,
              speed: R.speed + i * 0.1,
              zone: (who === 'val' ? 0.03 : 0.08) + mc.spd * (who === 'val' ? 0.042 : 0.035),
              misses: i === 2 ? 0 : 1,
              steady: false,
            },
            (ok) => {
              if (ok) {
                S.dirty += b * 2;
                S.stats.racesWon = (S.stats.racesWon || 0) + 1;
                addRep(3);
                gainXP('hustle', 10 + Math.min(80, b / 100));
                toast(`You cross the line first. +${fmt(b)}!`, 'lvl');
              } else {
                toast(`${R.name} takes it by a bumper. −${fmt(b)}.`, 'bad');
              }
            },
          );
        },
      })),
      closeBtn,
    ],
  );
}
