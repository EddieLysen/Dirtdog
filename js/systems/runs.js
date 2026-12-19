'use strict';
// ---------- THE TUNNELS: SMUGGLER RUNS AND HEISTS ----------
// A run is a string of rooms in the 'run' scene. Guards walk patrol lines with flashlights; stand in a beam and
// their suspicion fills. Smuggler runs carry your bags across town for a premium; heists crack safes while an
// alarm climbs. RUN is the live run (never saved); S.runs keeps unlocks and cooldowns.
const RUN_W = 26,
  RUN_H = 15,
  RUN_FOV = 0.62,
  RUN_RANGE = 5.2;
const ROUTES = [
  {
    id: 'rail_harbor',
    name: 'Rail Yards → Harbor',
    from: 'rail',
    to: 'harbor',
    mult: 1.5,
    sec: 3,
    g: 2,
    need: 0,
  },
  {
    id: 'harbor_hill',
    name: 'Harbor → Hillcrest',
    from: 'harbor',
    to: 'hill',
    mult: 1.8,
    sec: 4,
    g: 3,
    need: 3,
  },
  {
    id: 'flats_board',
    name: 'The Flats → Boardwalk',
    from: 'flats',
    to: 'board',
    mult: 2.1,
    sec: 4,
    g: 4,
    need: 6,
  },
];
const HEISTS = [
  {
    id: 'cage',
    name: 'Tidewater Casino cage',
    rooms: 4,
    floor: 'carpet',
    wall: '#3a1830',
    cash: [900, 1600],
    need: { thief: 4 },
    d: 'The count room under the casino floor. Two safes a room and a pit boss who never sleeps.',
  },
  {
    id: 'yacht',
    name: 'The Halcyon (yacht)',
    rooms: 5,
    floor: 'wood',
    wall: '#e8e0d0',
    cash: [1400, 2400],
    need: { thief: 5 },
    unl: () => !!S.unlock.bay,
    d: 'A shipping heir keeps his "emergency fund" in four cabins and a wine cellar.',
  },
  {
    id: 'vault',
    name: "Nicky Snorlax's vault",
    rooms: 6,
    floor: 'marble',
    wall: '#2a2a32',
    cash: [2200, 3800],
    need: { thief: 6, hustle: 6 },
    unl: () => (S.story.ch || 0) >= 9,
    d: "Under his club on the Boardwalk. If you're going to rob anyone in this town, rob him.",
  },
];
const CREW_PERK = {
  lookout: ['Lookout', 'Alarm climbs 25% slower'],
  runner: ['Runner', 'Carries 15% more cash out'],
  cook: ['Chemist', 'Safes have one less pin'],
  grower: ['Muscle', 'Fights inside are easier'],
};
let RUN = null;
const runSpot = () => {
  if (!runSpot.p) runSpot.p = findWalk(178, 18);
  return runSpot.p;
};
const runOK = () => !!S.unlock.rail;
const runSpeed = () => (RUN && RUN.kind === 'smug' ? (RUN.load > 20 ? 0.82 : RUN.load > 10 ? 0.92 : 1) : 1);
const bagsHeld = () => PRODUCT_IDS.reduce((a, id) => a + countItem(id), 0);
// ----- the manhole in the Rail Yards -----
function runMenu() {
  const R = S.runs,
    acts = [],
    held = bagsHeld();
  const smug = ROUTES.map((r) => {
    const open =
      R.smug >= r.need && (r.to !== 'hill' || S.unlock.hill) && (r.to !== 'board' || S.unlock.canyon);
    const done = R.last[r.id] === S.day;
    const ok = open && !done && lvl('hustle') >= 4 && held >= 5;
    acts.push(() => runLoadMenu(r));
    return `<div class="item"><div><b>${open ? r.name : '??? · locked'}</b><br><span class="k">${open ? `${r.sec} sections · pays ${r.mult}× street price${done ? ' · done today' : ''}` : `Finish ${r.need} smuggler runs to find this route.`}</span></div><button class="mini" data-a="${acts.length - 1}" ${ok ? '' : 'disabled'}>Haul</button></div>`;
  }).join('');
  const heist = HEISTS.map((h) => {
    const open = (!h.unl || h.unl()) && crossOK(h.need);
    const cd = (R.last[h.id] || -99) + 7 - S.day;
    const ok = open && cd <= 0 && (S.crew || []).length > 0;
    acts.push(() => heistPlan(h));
    return `<div class="item"><div><b>${h.name}</b><br><span class="k">${h.d} ${h.rooms} rooms.${
      open
        ? ''
        : ` Needs ${Object.entries(h.need)
            .map(([k, v]) => `${SKILLS[k].name} ${v}`)
            .join(' and ')}.`
    }${cd > 0 ? ` Hot for ${cd} more day${cd > 1 ? 's' : ''}.` : ''}</span></div><button class="mini" data-a="${acts.length - 1}" ${ok ? '' : 'disabled'}>Plan</button></div>`;
  }).join('');
  openModal(
    'The tunnels',
    `<p>Under the Rail Yards the old storm drains and service tunnels run under half of Port Paloma. Guards and Nicky's people patrol them with flashlights. Stay out of the light.</p>
     <div class="lbl">Smuggler runs</div><p class="k">Carry your bags across town underground. Needs Hustler 4 and at least 5 bags on you. ${R.smug} delivered so far.</p>${smug}
     <div class="lbl">Heists</div><p class="k">Take one or two crew members in, crack safes room by room and get out before the alarm. Needs crew. ${R.heists} pulled so far.</p>${heist}`,
    [closeBtn],
    acts,
  );
}
function runLoadMenu(r) {
  const held = bagsHeld();
  const opts = [10, 20, 40].filter((n) => n <= held);
  if (!opts.length || opts[opts.length - 1] < held) opts.push(Math.min(held, 60));
  openModal(
    r.name,
    `<p>How much are you carrying? Every bag on you rides along. Bigger loads pay more, but you move slower and the guards hear you coming.</p><p class="k">You have ${held} bags. Delivered bags pay ${r.mult}× street price. If you're caught you can fight, pay off the guard, or drop the load and run.</p>`,
    [
      ...[...new Set(opts)].map((n) => ({
        l: `${n} bags${n > 20 ? ' (loud)' : n > 10 ? ' (slower)' : ''}`,
        f: () => runStart('smug', { route: r, load: n }),
      })),
      { l: 'Back', f: runMenu },
    ],
  );
}
function heistPlan(h) {
  const crew = S.crew || [];
  const pick = new Set();
  const draw = () => {
    const acts = [];
    const rows = crew
      .map((c, i) => {
        acts.push(() => {
          if (pick.has(i)) pick.delete(i);
          else if (pick.size < 2) pick.add(i);
          draw();
        });
        const p = CREW_PERK[c.role];
        return `<div class="item"><div><b>${c.name}</b> · ${p ? p[0] : c.role}<br><span class="k">${p ? p[1] : ''} · takes a 15% cut</span></div><button class="mini ${pick.has(i) ? 'on' : ''}" data-a="${acts.length - 1}">${pick.has(i) ? 'Coming' : 'Bring'}</button></div>`;
      })
      .join('');
    openModal(
      h.name,
      `<p>${h.d}</p><p class="k">${h.rooms} rooms. Each has safes (lockpick), loose cash, and a locked door to the next room. The alarm climbs the whole time you're inside, faster when a guard sees you or a lock goes wrong. You can walk out of any room with what you have. At full alarm the cops come.</p><div class="lbl">Bring up to two</div>${rows}`,
      [
        {
          l: pick.size ? 'Go in' : 'Pick at least one',
          dis: !pick.size,
          f: () => runStart('heist', { h, crew: [...pick].map((i) => crew[i]) }),
        },
        { l: 'Back', f: runMenu },
      ],
      acts,
    );
  };
  draw();
}
// ----- building rooms -----
function runStart(kind, cfg) {
  closeModal();
  RUN = {
    kind,
    ...cfg,
    sec: 0,
    nSec: kind === 'smug' ? cfg.route.sec : cfg.h.rooms,
    alarm: 0,
    take: 0,
    guards: [],
    loot: [],
    back: [S.scene, S.px, S.py],
    t: 0,
  };
  if (kind === 'smug') {
    RUN.bags = {};
    let left = cfg.load;
    for (const id of PRODUCT_IDS) {
      const n = Math.min(left, countItem(id));
      if (n) {
        RUN.bags[id] = n;
        left -= n;
      }
    }
  }
  RUN.role = (r) => RUN.crew && RUN.crew.some((c) => c.role === r);
  sfx('door');
  runEnter(0);
}
function runEnter(i) {
  RUN.sec = i;
  const heist = RUN.kind === 'heist';
  const W = heist ? 22 : RUN_W,
    H = heist ? 13 : RUN_H;
  const seed = S.day * 31 + i * 7 + (heist ? 3 : 0);
  const rr = (k) => hash(seed, k, 5);
  const furn = heist
    ? [
        ['cabinet', 2 + Math.floor(rr(1) * 4), 1.6],
        ['shelf', 12 + Math.floor(rr(2) * 5), 1.6],
        ['table', 6 + Math.floor(rr(3) * 6), 6 + Math.floor(rr(4) * 3)],
        ['plant', 1, 10.4],
      ]
    : [
        ['crates', 3 + Math.floor(rr(1) * 4), 2.2, 2],
        ['pallet', 14 + Math.floor(rr(2) * 5), 2.4],
        ['crates', 6 + Math.floor(rr(3) * 10), 10.6, 1],
        ['crates', 16 + Math.floor(rr(4) * 6), 11.4, 2],
      ];
  INTERIORS.run = {
    name: heist
      ? `${RUN.h.name} · room ${i + 1} of ${RUN.nSec}`
      : `${RUN.route.name} · section ${i + 1} of ${RUN.nSec}`,
    w: W,
    h: H,
    floor: heist ? RUN.h.floor : 'concrete',
    wall: heist ? RUN.h.wall : '#2e3338',
    exit: -9,
    town: { x: 0, y: 0 },
    windows: [],
    pots: [],
    people: [],
    furn,
    spots: [],
    npcs: [],
  };
  buildInterior('run');
  runDecorate(heist);
  S.scene = 'run';
  S.px = 1.4 * T;
  S.py = (heist ? 8 : 9.5) * T;
  S.dir = 'side';
  S.face = 1;
  npcs = [];
  // guards: patrol lines spread across the room
  const n = heist ? 2 + Math.min(2, i >> 1) : RUN.route.g + (i >= 2 ? 1 : 0);
  RUN.guards = [];
  for (let k = 0; k < n; k++) {
    const gx = (5 + ((k + 0.5) * (W - 8)) / n) * T,
      vert = rr(10 + k) < 0.5;
    const a = vert ? [gx, 4 * T] : [gx - 2.5 * T, (4 + rr(20 + k) * (H - 7)) * T],
      b = vert ? [gx, (H - 3) * T] : [gx + 2.5 * T, a[1]];
    RUN.guards.push({
      x: a[0],
      y: a[1],
      path: [a, b],
      to: 1,
      ang: 0,
      wait: rr(30 + k) * 2,
      sus: 0,
      spd: 20 + i * 2 + (heist ? 3 : 0),
      look: randLook(true),
      down: false,
    });
  }
  // loot
  RUN.loot = [];
  if (heist) {
    const safes = i === RUN.nSec - 1 ? 2 : 1 + (rr(40) < 0.5 ? 1 : 0);
    for (let k = 0; k < safes; k++)
      RUN.loot.push({
        kind: 'safe',
        x: (4 + k * 9 + rr(41 + k) * 4) * T,
        y: 2.6 * T,
        pins: 3 + Math.min(2, i >> 1),
      });
    for (let k = 0; k < 2; k++)
      RUN.loot.push({ kind: 'cash', x: (3 + rr(50 + k) * (W - 6)) * T, y: (6 + rr(60 + k) * 4) * T });
    RUN.loot.push({ kind: 'door', x: (W - 1.2) * T, y: 7.4 * T, open: i === RUN.nSec - 1 });
  } else {
    if (rr(70) < 0.6) RUN.loot.push({ kind: 'stash', x: (4 + rr(71) * (W - 8)) * T, y: 12.6 * T });
  }
  toast(INTERIORS.run.name);
}
// Paint the tunnel / back-room look over the built canvas.
function runDecorate(heist) {
  const d = INTERIORS.run,
    c = interiorCanvas.run,
    g = c.getContext('2d'),
    W = d.w * T,
    H = d.h * T;
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  if (heist) {
    g.fillStyle = 'rgba(10,8,20,.35)';
    g.fillRect(0, 32, W, H);
    return;
  }
  g.fillStyle = 'rgba(14,16,24,.62)';
  g.fillRect(0, 32, W, H);
  for (let i = 0; i < 260; i++)
    R((i * 97) % W, 40 + ((i * 53) % (H - 48)), 2 + (i % 3), 1, i % 2 ? '#3a4048' : '#2a3036');
  for (let x = 0; x < W; x += 8)
    for (let y = 4; y < 30; y += 4) R(x + ((y / 4) % 2) * 4, y, 7, 3, (x + y) % 3 ? '#3e3a36' : '#46413b');
  R(0, 28, W, 4, '#1c1e22');
  R(0, 8, W, 5, '#5a6a70');
  R(0, 8, W, 1, '#8aa0a8');
  for (let x = 20; x < W; x += 64) R(x, 6, 4, 9, '#3a464c');
  R(0, 18, W, 3, '#7a5a3a');
  const cy = 7 * T;
  R(0, cy, W, 28, '#1c2a30');
  R(0, cy, W, 3, '#111a1e');
  R(0, cy + 25, W, 3, '#3a4a50');
  for (let x = 0; x < W; x += 3) R(x, cy + 6 + ((x * 7) % 15), 2, 1, '#3a6a78');
  for (const gx of [5, 17]) {
    R(gx * T, cy - 2, 18, 32, '#22282c');
    for (let k = 0; k < 6; k++) R(gx * T + 2, cy + k * 5, 14, 2, '#5a646a');
  }
  // the water slows you down: make it solid except at the grates
  d.solids.push({ x: 0, y: cy + 4, w: 5 * T, h: 20 }, { x: 5 * T + 18, y: cy + 4, w: 12 * T - 18, h: 20 });
  d.solids.push({ x: 17 * T + 18, y: cy + 4, w: W - 17 * T - 18, h: 20 });
  g.fillStyle = '#ff3fa4';
  g.font = 'bold 9px monospace';
  g.fillText('DIRTDOGS', 120 + ((RUN.sec * 60) % 200), 26);
  // tunnel mouths left and right
  R(0, 8 * T + 6, 6, 3 * T, '#08090c');
  R(W - 6, 8 * T + 6, 6, 3 * T, '#08090c');
}
// ----- every frame -----
function runTick(dt) {
  if (!RUN) return;
  if (S.scene !== 'run') return runAbort('left');
  if (modalOpen) return;
  RUN.t += dt;
  const d = INTERIORS.run,
    heist = RUN.kind === 'heist';
  if (heist) {
    RUN.alarm += dt * 0.9 * (RUN.role('lookout') ? 0.75 : 1);
    if (RUN.alarm >= 100) return runSirens();
  }
  const noisy = MV.run && MV.moving;
  const loud = noisy
    ? (RUN.load > 20 ? 6 : 4) * T
    : RUN.kind === 'smug' && RUN.load > 20 && MV.moving
      ? 1.6 * T
      : 0;
  for (const gd of RUN.guards) {
    if (gd.down) continue;
    const [tx, ty] = gd.path[gd.to];
    const dx = tx - gd.x,
      dy = ty - gd.y,
      dist = Math.hypot(dx, dy);
    if (gd.wait > 0) {
      gd.wait -= dt;
      gd.ang += Math.sin(RUN.t * 1.4 + gd.x) * dt * 0.9;
    } else if (dist < 2) {
      gd.to = 1 - gd.to;
      gd.wait = 1.4;
    } else {
      gd.x += (dx / dist) * gd.spd * dt;
      gd.y += (dy / dist) * gd.spd * dt;
      const want = Math.atan2(dy, dx);
      gd.ang += angDiff(want, gd.ang) * Math.min(1, dt * 6);
    }
    const pd = Math.hypot(S.px - gd.x, S.py - gd.y);
    if (loud && pd < loud) {
      gd.ang = Math.atan2(S.py - gd.y, S.px - gd.x);
      gd.sus = Math.min(1, gd.sus + dt * 0.8);
    }
    if (runSees(gd, pd)) {
      gd.sus += dt * (pd < 2 * T ? 2.2 : 1.1) * (RUN.load > 20 ? 1.25 : 1);
      if (gd.sus >= 1) return runCaught(gd);
    } else gd.sus = Math.max(0, gd.sus - dt * 0.35);
  }
  // reached the far end
  if (S.px > (d.w - 1.2) * T) {
    if (heist) {
      const door = RUN.loot.find((l) => l.kind === 'door');
      if (!door.open) {
        S.px = (d.w - 1.25) * T;
        return;
      }
    }
    if (RUN.sec + 1 < RUN.nSec) {
      sfx('door');
      runEnter(RUN.sec + 1);
    } else runFinish();
  }
}
const angDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b));
function runSees(gd, pd) {
  if (pd > RUN_RANGE * T) return false;
  if (pd < 1.1 * T) return true;
  const a = Math.atan2(S.py - gd.y, S.px - gd.x);
  if (Math.abs(angDiff(a, gd.ang)) > RUN_FOV) return false;
  // crates and furniture block the beam
  const sol = INTERIORS.run.solids;
  for (let k = 1; k < 10; k++) {
    const x = gd.x + ((S.px - gd.x) * k) / 10,
      y = gd.y - 6 + ((S.py - gd.y) * k) / 10;
    for (const s of sol)
      if (s.h < 40 && x > s.x && x < s.x + s.w && y > s.y && y < s.y + s.h && s.y > 40) return false;
  }
  return true;
}
// ----- drawing -----
function runCones(ox, oy) {
  if (!RUN || S.scene !== 'run') return;
  const g = vx;
  for (const gd of RUN.guards) {
    if (gd.down) continue;
    const x = gd.x - ox,
      y = gd.y - oy - 6,
      r = RUN_RANGE * T;
    const hot = gd.sus > 0.05;
    const gr = g.createRadialGradient(x, y, 3, x, y, r);
    gr.addColorStop(0, hot ? 'rgba(255,120,100,.5)' : 'rgba(255,240,180,.42)');
    gr.addColorStop(1, 'rgba(255,240,180,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.moveTo(x, y);
    g.arc(x, y, r, gd.ang - RUN_FOV, gd.ang + RUN_FOV);
    g.closePath();
    g.fill();
  }
  // a little darkness around the edges, lighter near you
  if (RUN.kind === 'smug') {
    const px = S.px - ox,
      py = S.py - oy;
    const dk = g.createRadialGradient(px, py, 30, px, py, 220);
    dk.addColorStop(0, 'rgba(4,3,10,0)');
    dk.addColorStop(1, 'rgba(4,3,10,.55)');
    g.fillStyle = dk;
    g.fillRect(0, 0, VW, VH);
  }
}
function runDraw(ents, ox, oy) {
  if (!RUN || S.scene !== 'run') return;
  for (const gd of RUN.guards)
    ents.push({
      y: gd.y,
      f: () => {
        const dir = Math.abs(Math.cos(gd.ang)) > 0.6 ? 'side' : Math.sin(gd.ang) < 0 ? 'up' : 'down';
        if (gd.down) {
          vx.save();
          vx.globalAlpha = 0.6;
          drawEnt(gd.look, gd.x - ox, gd.y - oy, 'down', 1, false, 0);
          vx.restore();
          return;
        }
        drawEnt(gd.look, gd.x - ox, gd.y - oy, dir, Math.cos(gd.ang) < 0 ? -1 : 1, gd.wait <= 0, RUN.t * 40);
        if (gd.sus > 0.05) {
          const x = gd.x - ox,
            y = gd.y - oy - 36;
          vx.fillStyle = '#1a1020';
          vx.fillRect(x - 6, y - 9, 12, 12);
          vx.fillStyle = gd.sus > 0.6 ? '#ff5a4a' : '#ffcf6a';
          vx.fillRect(x - 5, y - 8 + 10 * (1 - gd.sus), 10, 10 * gd.sus);
          vx.fillStyle = '#fff';
          vx.font = 'bold 9px monospace';
          vx.textAlign = 'center';
          pxText(vx, gd.sus > 0.6 ? '!' : '?', x, y + 1, 8);
          vx.textAlign = 'left';
        }
      },
    });
  for (const l of RUN.loot) {
    if (l.got) continue;
    const x = l.x - ox,
      y = l.y - oy;
    ents.push({
      y: l.y,
      f: () => {
        const R = (a, b, w, h, c) => {
          vx.fillStyle = c;
          vx.fillRect(x + a, y + b, w, h);
        };
        if (l.kind === 'safe') {
          R(-10, -18, 20, 20, '#2a2e34');
          R(-9, -17, 18, 18, '#5a6068');
          R(-3, -11, 6, 6, '#ffd56a');
          R(-9, -17, 18, 2, '#8a9098');
        } else if (l.kind === 'cash') {
          R(-6, -3, 12, 5, '#2f7a2a');
          R(-5, -5, 10, 3, '#5ab84a');
          R(-2, -4, 4, 1, '#c8f0b0');
        } else if (l.kind === 'stash') {
          R(-7, -7, 14, 9, '#5a3a20');
          R(-7, -7, 14, 2, '#8a5a30');
          R(-1, -4, 2, 3, '#ffd56a');
        } else if (l.kind === 'door') {
          R(-6, -26, 14, 30, '#3a3e44');
          R(-4, -24, 10, 26, l.open ? '#08090c' : '#6a7078');
          if (!l.open) R(2, -12, 2, 4, '#ffd56a');
        }
      },
    });
  }
}
// ----- things to press E on -----
function runInteract(consider) {
  if (!RUN || S.scene !== 'run') return;
  for (const l of RUN.loot) {
    if (l.got || (l.kind === 'door' && l.open)) continue;
    const lab =
      l.kind === 'safe'
        ? `Crack the safe (${Math.max(2, l.pins - (RUN.role('cook') ? 1 : 0))} pins)`
        : l.kind === 'cash'
          ? 'Grab the cash'
          : l.kind === 'stash'
            ? 'Search the old stash'
            : 'Pick the door lock';
    consider(l.x, l.y - 4, lab, () => runLoot(l), 18);
  }
  if (S.px < 2.4 * T)
    consider(
      1 * T,
      S.py,
      RUN.kind === 'heist' ? `Walk out with ${fmt(runCut())}` : 'Climb out (abort the run)',
      () => (RUN.kind === 'heist' ? runFinish() : runAbortMenu()),
      18,
    );
}
function runLoot(l) {
  if (l.kind === 'cash') {
    const c = Math.round((120 + rnd() * 260) * (1 + RUN.sec * 0.2));
    l.got = true;
    RUN.take += c;
    sfx('cash');
    return toast(`+${fmt(c)} in the bag.`, 'good');
  }
  if (l.kind === 'stash') {
    l.got = true;
    const c = 80 + Math.floor(rnd() * 220);
    S.dirty += c;
    sfx('cash');
    return toast(`Somebody's old stash: ${fmt(c)}.`, 'good');
  }
  const safe = l.kind === 'safe';
  lockGame(
    {
      title: safe ? 'Safe' : 'Locked door',
      text: safe ? 'Feel for each pin. A slip sets off a sensor.' : 'Quick and quiet.',
      pins: safe ? Math.max(2, l.pins - (RUN.role('cook') ? 1 : 0)) : 3,
      misses: 1,
      speed: 1 + RUN.sec * 0.08,
    },
    (ok, backed) => {
      closeModal();
      if (backed) return;
      if (!ok) {
        RUN.alarm += 12;
        sfx('bad');
        return toast('Something beeped. Alarm +12.', 'bad');
      }
      if (safe) {
        const [a, b] = RUN.h.cash;
        const c = Math.round((a + rnd() * (b - a)) * (1 + RUN.sec * 0.15));
        l.got = true;
        RUN.take += c;
        gainXP('thief', 15 + RUN.sec * 5);
        sfx('cash');
        toast(`The safe swings open. +${fmt(c)}.`, 'lvl');
      } else {
        l.open = true;
        gainXP('thief', 6);
        toast('The door clicks open.', 'good');
      }
    },
  );
}
// ----- getting caught -----
function runCaught(gd) {
  gd.sus = 0;
  const heist = RUN.kind === 'heist';
  if (heist) {
    RUN.alarm = Math.min(99, RUN.alarm + 25);
  }
  const en = {
    name: heist ? 'Security' : "Nicky's guy",
    look: gd.look,
    diff: 0.3 + RUN.sec * 0.06 - (RUN.role && RUN.role('grower') ? 0.1 : 0),
    run: false,
  };
  const bribe = Math.round((heist ? 0.2 * RUN.take : 0.25 * runPay()) + 100);
  talk({
    style: 'scene',
    look: gd.look,
    name: en.name,
    tag: heist ? 'ALARM +25' : 'CAUGHT IN THE LIGHT',
    title: 'Hey! You!',
    text: `<p>${heist ? '"Don\'t move. Hands where I can see them."' : '"Well, well. What\'s in the bag?"'}</p>`,
    choices: [
      {
        l: 'Fight him',
        fx: [
          ["Win: he's out cold", 'up'],
          [heist ? 'Lose: you run with nothing' : 'Lose: the load is gone', 'dn'],
        ],
        f: () => {
          closeModal();
          fight(en, (r) => {
            if (r === 'win') {
              gd.down = true;
              toast('He goes down and stays down.', 'good');
            } else
              runFail(heist ? 'You got thrown out. The take stays behind.' : 'They took the whole load.');
          });
        },
      },
      {
        l: `Pay him off (${fmt(bribe)})`,
        fx: [
          ['He looks the other way', 'up'],
          [`−${fmt(bribe)}`, 'dn'],
        ],
        dis: S.dirty + S.clean < bribe,
        f: () => {
          closeModal();
          pay(bribe);
          gd.down = true;
          toast('He pockets it and turns around.', 'good');
        },
      },
      {
        l: heist ? 'Run for it' : 'Drop the bags and run',
        fx: heist
          ? [
              [`Keep half: ${fmt(Math.round(runCut() / 2))}`, 'wa'],
              ['Heat +15', 'dn'],
            ]
          : [
              ['Lose the load', 'dn'],
              ['Heat +10', 'dn'],
            ],
        f: () => {
          closeModal();
          if (heist) {
            RUN.take = Math.round(RUN.take / 2);
            S.heat = clamp(S.heat + 15, 0, 100);
            runFinish(true);
          } else runFail('You dropped the bags in the water and ran.');
        },
      },
    ],
  });
}
function runSirens() {
  RUN.alarm = 100;
  talk({
    style: 'scene',
    tag: 'ALARM',
    title: 'Sirens',
    text: '<p>Every light in the building goes red. You hear tires on the street above.</p>',
    choices: [
      {
        l: 'Grab what you can and run',
        fx: [
          [`Keep half: ${fmt(Math.round(runCut() / 2))}`, 'wa'],
          ['Heat +25', 'dn'],
        ],
        f: () => {
          closeModal();
          RUN.take = Math.round(RUN.take / 2);
          S.heat = clamp(S.heat + 25, 0, 100);
          runFinish(true);
        },
      },
      {
        l: 'Fight your way out',
        fx: [
          ['Win: keep it all', 'up'],
          ['Lose: arrested', 'dn'],
        ],
        f: () => {
          closeModal();
          fight({ name: 'SWAT', look: randLook(true), diff: 0.65, run: false }, (r) => {
            if (r === 'win') {
              S.heat = clamp(S.heat + 30, 0, 100);
              runFinish(true);
            } else {
              runExit();
              RUN = null;
              bust();
            }
          });
        },
      },
    ],
  });
}
// ----- endings -----
const runPay = () =>
  RUN && RUN.kind === 'smug'
    ? Object.entries(RUN.bags).reduce((a, [id, n]) => a + Math.round(bagValue(id) * RUN.route.mult) * n, 0)
    : 0;
const runCut = () =>
  RUN && RUN.kind === 'heist'
    ? Math.round(RUN.take * (RUN.role('runner') ? 1.15 : 1) * (1 - 0.15 * RUN.crew.length))
    : 0;
function runExit() {
  const [sc, x, y] = RUN.back;
  S.scene = sc === 'run' ? 'town' : sc;
  S.px = x;
  S.py = y;
  npcs = [];
}
function runFinish(fled) {
  const R = S.runs;
  if (RUN.kind === 'smug') {
    const pay = runPay(),
      n = RUN.load;
    for (const [id, k] of Object.entries(RUN.bags)) removeItem(id, k);
    S.dirty += pay;
    R.smug++;
    if (rnd() < 0.5) giveCrate('common', 'Found in the tunnels.');
    R.last[RUN.route.id] = S.day;
    S.stats.sold += n;
    gainXP('hustle', n * 3);
    addRep(n);
    const next = ROUTES.find((r) => r.need === R.smug);
    runExit();
    const route = RUN.route;
    RUN = null;
    talk({
      style: 'scene',
      tag: 'DELIVERED',
      title: route.name,
      text: `<p>You come up through a grate behind a warehouse. Somebody counts the bags twice and hands you an envelope.</p><p class="k">+${fmt(pay)} dirty for ${n} bags.${next ? ` New route found: ${next.name}.` : ''}</p>`,
      choices: [{ l: 'Nice', f: closeModal }],
    });
  } else {
    const cut = runCut(),
      h = RUN.h;
    S.dirty += cut;
    R.heists++;
    giveCrate('common', 'Lifted on the way out.');
    R.last[h.id] = S.day;
    R.best = Math.max(R.best || 0, cut);
    S.heat = clamp(S.heat + 10, 0, 100);
    for (const c of RUN.crew) c.loyal = Math.min(100, c.loyal + 8);
    addRep(10);
    runExit();
    RUN = null;
    talk({
      style: 'scene',
      tag: fled ? 'GOT OUT' : 'CLEAN EXIT',
      title: h.name,
      text: `<p>${fled ? 'You make it out with sirens behind you.' : 'Nobody saw a thing.'} Your crew splits the take in the back of the van.</p><p class="k">Your cut: +${fmt(cut)} dirty. Heat +10. The ${h.name} is hot for 7 days.</p>`,
      choices: [{ l: 'Count it again', f: closeModal }],
    });
  }
  S.stats.runs = stt('runs') + 1;
}
function runFail(msg) {
  const R = S.runs;
  if (RUN.kind === 'smug') {
    for (const [id, k] of Object.entries(RUN.bags)) removeItem(id, k);
    S.heat = clamp(S.heat + 10, 0, 100);
    R.last[RUN.route.id] = S.day;
  } else R.last[RUN.h.id] = S.day;
  runExit();
  RUN = null;
  toast(msg, 'bad');
}
function runAbortMenu() {
  openModal(
    'Climb out?',
    '<p>Go back up the ladder. You keep your bags, but the run is over for today.</p>',
    [
      {
        l: 'Climb out',
        f: () => {
          closeModal();
          S.runs.last[RUN.route.id] = S.day;
          runExit();
          RUN = null;
        },
      },
      { l: 'Keep going', f: closeModal },
    ],
  );
}
function runAbort() {
  RUN = null;
}
// Old saves or a reload mid-run: come back up at the manhole.
function runSaneScene() {
  if (S.scene === 'run' && !RUN) {
    const [x, y] = runSpot();
    S.scene = 'town';
    S.px = x;
    S.py = y;
  }
}
// ----- the manhole in town -----
function runTownDraw(ox, oy) {
  if (!runOK()) return;
  const [x, y] = runSpot();
  const X = x - ox,
    Y = y - oy;
  if (X < -20 || Y < -20 || X > VW + 20 || Y > VH + 20) return;
  vx.fillStyle = '#1a1c20';
  vx.beginPath();
  vx.ellipse(X, Y, 9, 6, 0, 0, 7);
  vx.fill();
  vx.fillStyle = '#4a4e54';
  vx.beginPath();
  vx.ellipse(X, Y - 1, 8, 5, 0, 0, 7);
  vx.fill();
  vx.fillStyle = '#2a2e34';
  for (let k = -4; k <= 4; k += 2) vx.fillRect(X - 6, Y - 1 + k * 0.6, 12, 1);
}
function runTownInteract(consider) {
  if (!runOK()) return;
  const [x, y] = runSpot();
  consider(x, y, 'Climb down into the tunnels', runMenu, 16);
}
