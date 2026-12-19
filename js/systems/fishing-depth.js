'use strict';
// ---------- FISHING DEPTH ----------
ITEMS.bait.name = 'Worms';
ITEMS.bait.desc = 'Basic bait. Small fish and river fish love it. One per cast.';
ITEMS.bait_shrimp = {
  name: 'Shrimp bait',
  type: 'bait',
  desc: 'Mid-size fish bite more. One per cast.',
  p: 0,
};
ITEMS.bait_squid = {
  name: 'Squid bait',
  type: 'bait',
  desc: 'Big, hard-fighting fish and legends bite more. One per cast.',
  p: 0,
};
ITEMS.crabpot = {
  name: 'Crab pot',
  type: 'tool',
  desc: 'Drop it in water near the shore. Check it each morning for crabs, lobsters or crayfish.',
  p: 0,
};
ITEMS.crab = {
  name: 'Dungeness crab',
  type: 'fish',
  desc: "Sells for $45 clean at Sterling's. Hold and press E to eat (+15 energy).",
  p: 45,
  energy: 15,
};
ITEMS.lobster = {
  name: 'Spiny lobster',
  type: 'fish',
  desc: "Sells for $120 clean at Sterling's. Hold and press E to eat (+25 energy).",
  p: 120,
  energy: 25,
};
ITEMS.crayfish = {
  name: 'Crayfish',
  type: 'fish',
  desc: "Sells for $22 clean at Sterling's. Hold and press E to eat (+8 energy).",
  p: 22,
  energy: 8,
};
const BAITS = [
  ['bait', 'Worms'],
  ['bait_shrimp', 'Shrimp'],
  ['bait_squid', 'Squid'],
];
function baitPick() {
  const pref = S.baitSel || 'bait';
  if (countItem(pref)) return pref;
  for (const [b] of BAITS) if (countItem(b)) return b;
  return null;
}
function baitMult(b, f) {
  if (!b) return 1;
  const big = f.diff >= 3,
    leg = LEGENDS.includes(f.id);
  if (b === 'bait') return f.diff <= 2 ? 1.6 : f.pool.includes('river') ? 1.3 : 0.8;
  if (b === 'bait_shrimp') return f.diff === 2 || f.diff === 3 ? 1.7 : 1;
  if (b === 'bait_squid') return leg ? 1.6 : big ? 2.1 : 0.7;
  return 1;
}
function fishBeh(f) {
  if (f.beh) return f.beh;
  const id = f.id;
  if (/oarfish|coelacanth|seabass|batray/.test(id)) return 'sinker';
  if (/gar|pike|sail|bluefin|mahi|dorado|steelhead|opah/.test(id)) return 'darter';
  if (/puffer|koi/.test(id)) return 'floater';
  if (/lionfish|yellowtail|smallmouth/.test(id)) return 'mixed';
  if (/eel|squid|octo|catfish|sturgeon|halibut|ray/.test(id)) return 'sinker';
  if (/tuna|marlin|sword|shark|king|salmon|trout|barracuda/.test(id) || f.diff >= 4) return 'darter';
  if (/sardine|anchovy|herring|mackerel|perch/.test(id)) return 'smooth';
  return f.diff >= 3 ? 'mixed' : 'floater';
}
const BEH_TXT = {
  sinker: 'pulls for the bottom',
  darter: 'darts in sudden bursts',
  smooth: 'swims steady',
  floater: 'stays high, then dives',
  mixed: 'changes it up',
};
// hot spots
let SHORE = null;
function shoreWater() {
  if (SHORE) return SHORE;
  SHORE = [];
  for (let y = 1; y < MH - 1; y++)
    for (let x = 1; x < MW - 1; x++) {
      const t = at(x, y);
      if (t !== 7 && t !== 11) continue;
      if (x < 3 || x > MW - 4 || y < 2 || y > MH - 4) continue;
      let shore = false;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const u = at(x + dx, y + dy);
        if ([1, 5, 6, 9, 13, 14, 0, 4].includes(u)) {
          shore = true;
          break;
        }
      }
      if (shore) SHORE.push({ x, y, pool: t === 11 ? 'river' : x >= 60 ? 'harbor' : 'ocean' });
    }
  return SHORE;
}
function genSpots() {
  const sw = shoreWater();
  const pick1 = (pool) => {
    const c = sw.filter((o) => o.pool === pool);
    return c.length ? c[Math.floor(rnd('fishing') * c.length)] : null;
  };
  S.fspots = {
    day: S.day,
    list: [pick1('ocean'), pick1('ocean'), pick1('harbor'), pick1('river')]
      .filter(Boolean)
      .map((o) => ({ x: o.x, y: o.y, pool: o.pool, left: 3 })),
  };
}
function spotsToday() {
  if (!S.fspots || S.fspots.day !== S.day) genSpots();
  return S.fspots.list;
}
function spotAt(x, y) {
  return spotsToday().find((sp) => sp.left > 0 && Math.hypot(sp.x * T + 8 - x, sp.y * T + 8 - y) < T * 2.6);
}
function drawSpots(ox, oy) {
  for (const sp of spotsToday()) {
    if (sp.left <= 0) continue;
    const X = sp.x * T + 8 - ox,
      Y = sp.y * T + 8 - oy;
    if (X < -20 || Y < -20 || X > VW + 20 || Y > VH + 20) continue;
    for (let k = 0; k < 3; k++) {
      const ph = (anim * 1.2 + k / 3) % 1;
      vx.strokeStyle = `rgba(220,240,255,${0.7 * (1 - ph)})`;
      vx.lineWidth = 1;
      vx.beginPath();
      vx.ellipse(X, Y, 3 + ph * 12, 1.5 + ph * 5, 0, 0, 7);
      vx.stroke();
    }
    vx.fillStyle = '#e8f6ff';
    for (let k = 0; k < 3; k++) {
      const bx = X - 4 + ((k * 5 + Math.floor(anim * 6)) % 9),
        by = Y - 2 - ((Math.floor(anim * 8) + k * 3) % 4);
      vx.fillRect(bx, by, 1, 1);
    }
  }
}
// crab pots
const potsHere = () => S.cpots || (S.cpots = []);
function placeCrabPot(w) {
  if (lvl('fish') < 2) return toast('Crab pots need Angler Lv 2.', 'bad');
  if (potsHere().length >= 6) return toast('You can only manage 6 crab pots.', 'bad');
  if (potsHere().some((p) => Math.hypot(p.x - w.x, p.y - w.y) < T * 2))
    return toast("There's already a pot right here.", 'bad');
  const b = baitPick();
  removeItem('crabpot', 1);
  potsHere().push({ x: w.x, y: w.y, pool: w.pool, bait: !!b, day: S.day, catch: null });
  if (b) removeItem(b, 1);
  toast(
    b
      ? 'Pot dropped and baited. Check it tomorrow morning.'
      : 'Pot dropped, but you have no bait. Unbaited pots catch nothing.',
    b ? 'good' : 'bad',
  );
}
onMorning(() => potsOvernight(), 140);
function potsOvernight() {
  for (const p of potsHere()) {
    if (!p.bait || p.catch) continue;
    const r = rnd('fishing');
    if (p.pool === 'river')
      p.catch =
        r < 0.7 ? ['crayfish', 1 + (rnd('fishing') < 0.4 ? 1 : 0)] : r < 0.85 ? ['trash_boot', 1] : null;
    else {
      const lob = p.pool === 'harbor' ? 0.3 : 0.14;
      p.catch =
        r < lob
          ? ['lobster', 1]
          : r < lob + 0.55
            ? ['crab', 1 + (rnd('fishing') < 0.3 ? 1 : 0)]
            : r < 0.9
              ? ['trash_can', 1]
              : null;
    }
    p.bait = false;
  }
}
function checkCrabPot(p) {
  if (p.catch) {
    const [id, n] = p.catch;
    giveItem(id, n);
    p.catch = null;
    S.stats.potCatch = (S.stats.potCatch || 0) + n;
    gainXP('fish', 6 * n);
    toast(`Hauled up ${n > 1 ? n + ' ' : ''}${ITEMS[id].name}${n > 1 ? 's' : ''}.`, 'good');
  } else toast(p.bait ? 'Nothing yet. Check back tomorrow morning.' : "Empty, and the bait's gone.");
  if (!p.bait) {
    const b = baitPick();
    if (b) {
      removeItem(b, 1);
      p.bait = true;
      toast('Re-baited the pot.');
    }
  }
}
function drawCrabPots(ox, oy) {
  for (const p of potsHere()) {
    const X = Math.round(p.x - ox),
      Y = Math.round(p.y - oy + Math.sin(anim * 2 + p.x) * 1);
    vx.fillStyle = '#140c14';
    vx.fillRect(X - 3, Y - 5, 6, 8);
    vx.fillStyle = '#e03a3a';
    vx.fillRect(X - 2, Y - 4, 4, 3);
    vx.fillStyle = '#f3ead8';
    vx.fillRect(X - 2, Y - 1, 4, 3);
    if (p.catch) {
      vx.fillStyle = '#ffd24a';
      vx.fillRect(X - 1, Y - 8, 2, 2);
    }
  }
}
// fish market
function fishMarket() {
  if (S.fmkt && S.fmkt.day === S.day) return S.fmkt;
  const ids = FISH.filter((f) => !LEGENDS.includes(f.id)).map((f) => f.id);
  const sh = ids.sort(() => rnd('fishing') - 0.5);
  S.fmkt = { day: S.day, hot: [sh[0], sh[1]], glut: [sh[2]] };
  return S.fmkt;
}
function fishMult(id) {
  const m = fishMarket(),
    k = id.replace('fish_', '');
  return (m.hot.includes(k) ? 1.5 : m.glut.includes(k) ? 0.6 : 1) * fishChMult();
}
