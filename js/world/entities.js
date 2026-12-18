'use strict';
// ---------- ENTITIES ----------
let npcs = [];
const tileWalk = (px, py) => !SOLID_T.has(at(Math.floor(px / T), Math.floor(py / T)));
const distOpen = (d) =>
  d.id === 'down' ||
  d.id === 'flats' ||
  (d.id === 'hill' ? S.unlock.hill : d.id === 'board' ? !!S.unlock.canyon : !!S.unlock[d.id]);
function boxFree(px, py) {
  const x0 = px - 4,
    x1 = px + 4,
    y0 = py - 2,
    y1 = py + 4;
  if (S.scene !== 'town') {
    const d = INTERIORS[S.scene];
    if (x0 < 1 || x1 > d.w * T - 1) return false;
    if (y1 > d.h * T - 1) {
      const ex = d.exit * T;
      if (!(x0 >= ex - 2 && x1 <= ex + 18)) return false;
    }
    for (const s of d.solids) if (x1 > s.x && x0 < s.x + s.w && y1 > s.y && y0 < s.y + s.h) return false;
    if (decorSolid(x0, x1, y0, y1)) return false;
    return true;
  }
  if (!tileWalk(x0, y0) || !tileWalk(x1, y0) || !tileWalk(x0, y1) || !tileWalk(x1, y1)) return false;
  for (const s of solids) if (x1 > s.x && x0 < s.x + s.w && y1 > s.y && y0 < s.y + s.h) return false;
  for (const g of GATES)
    if (!gateOpen(g.id) && x1 > g.x * T && x0 < (g.x + g.w) * T && y1 > g.y * T && y0 < (g.y + g.h) * T)
      return false;
  return true;
}
function randomSpot(kinds, cx, cy, rad) {
  for (let i = 0; i < 60; i++) {
    const tx = cx != null ? Math.floor(cx / T) + Math.floor((rnd() * 2 - 1) * rad) : Math.floor(rnd() * MW);
    const ty = cy != null ? Math.floor(cy / T) + Math.floor((rnd() * 2 - 1) * rad) : Math.floor(rnd() * MH);
    const px = tx * T + 8,
      py = ty * T + 8;
    if (kinds.includes(at(tx, ty)) && distOpen(districtAt(px, py)) && townFree(px, py)) return [px, py];
  }
  return null;
}
function townFree(px, py) {
  const sc = S.scene;
  S.scene = 'town';
  const r = boxFree(px, py);
  S.scene = sc;
  return r;
}
const curDist = () => (S.scene === 'town' ? districtAt(S.px, S.py) : DIST.down);
function spawnCop() {
  const p = randomSpot([1, 2, 9, 14], S.px, S.py, 22);
  if (p && rnd('cops') < districtAt(p[0], p[1]).cop + 0.1)
    npcs.push({
      type: 'cop',
      x: p[0],
      y: p[1],
      tx: p[0],
      ty: p[1],
      spd: 28,
      cool: 0,
      face: 1,
      dir: 'down',
      look: randLook(true),
    });
}
function spawnBuyer() {
  const p = randomSpot([0, 1, 5, 6, 8, 9, 13, 14], S.px, S.py, 16);
  if (!p) return;
  const d = districtAt(p[0], p[1]);
  const ok = SKEYS.filter(strainOK);
  let want = rnd('buyers') < 0.2 ? 'any' : pick(ok.concat(['kush']), 'buyers');
  if (d.id === 'hill' && strainOK('violet') && rnd('buyers') < 0.6) want = 'violet';
  {
    const ho = hardOpen();
    if (
      ho.length &&
      rnd('buyers') < ({ flats: 0.4, harbor: 0.4, down: 0.2, hill: 0.25, canyon: 0.1 }[d.id] || 0)
    ) {
      const hk =
        d.id === 'hill' && ho.includes('white') && rnd('buyers') < 0.6 ? 'white' : pick(ho, 'buyers');
      want = 'hd_' + hk;
    }
  }
  const price = Math.round(
    (want.startsWith('hd_') ? HARD[want.slice(3)].base : STRAINS[want === 'any' ? 'kush' : want].base) *
      (0.8 + rnd('buyers') * 0.5) *
      priceMult() *
      d.buy *
      (d.id === 'flats' && S.flags.vipersGone ? 1.1 : 1) *
      (d.id === 'hill' && cstPerk('vic') ? 1.08 : 1) *
      demand(d.id, want === 'any' ? 'kush' : want),
  );
  npcs.push({
    type: 'buyer',
    x: p[0],
    y: p[1],
    tx: p[0],
    ty: p[1],
    spd: 14,
    want,
    price,
    dist: d.id,
    undercover: S.rep >= 30 && rnd('cops') < (d.id === 'hill' ? 0.08 : 0.05),
    look: randLook(false),
    face: 1,
    dir: 'down',
    life: 240 + rnd('buyers') * 200,
  });
  regAssign(npcs[npcs.length - 1]);
}
const MIA = {
  id: 'mia',
  skin: '#d8a07a',
  hair: '#3a1a12',
  style: 'bun',
  top: '#f0a0c8',
  ts: 'tee',
  pants: '#e8c040',
  shoes: '#e86a8a',
};
function spawnContacts() {
  for (const k in CONTACTS) {
    const c = CONTACTS[k];
    c.look.id = 'c_' + k;
    npcs.push({
      type: 'contact',
      id: k,
      x: c.x * T + 8,
      y: c.y * T + 8,
      tx: c.x * T + 8,
      ty: c.y * T + 8,
      spd: 0,
      look: c.look,
      face: -1,
      dir: 'down',
    });
  }
  npcs.push({
    type: 'kid',
    x: 56.5 * T + 8,
    y: 10 * T + 8,
    tx: 56.5 * T + 8,
    ty: 10 * T + 8,
    spd: 0,
    look: MIA,
    face: -1,
    dir: 'down',
  });
}
