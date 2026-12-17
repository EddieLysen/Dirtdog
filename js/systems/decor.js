'use strict';
// ---------- HOME DECOR ----------
const FURN = {
  f_rug: { name: 'Woven rug', c: 60, cf: 1, w: 2, h: 1, flat: true, d: 'A warm rug. You can walk on it.' },
  f_plant: {
    name: 'Potted fern',
    c: 40,
    cf: 1,
    w: 1,
    h: 1,
    d: 'A little green makes a place feel lived in.',
  },
  f_lamp: { name: 'Floor lamp', c: 80, cf: 1, w: 1, h: 1, d: 'Warm light in the corner.' },
  f_shelf: {
    name: 'Bookshelf',
    c: 220,
    cf: 2,
    w: 1,
    h: 1,
    d: 'Full of paperbacks Jenn keeps meaning to read.',
  },
  f_table: { name: 'Dining table', c: 350, cf: 3, w: 2, h: 1, d: 'Room for the whole family.' },
  f_sofa: { name: 'Sofa', c: 300, cf: 3, w: 2, h: 1, d: 'Deep cushions. Dangerous after dinner.' },
  f_tv: { name: 'TV stand', c: 450, cf: 3, w: 2, h: 1, d: 'Big screen, bad reception.' },
  f_bunk: {
    name: "Kid's bunk bed",
    c: 500,
    cf: 3,
    w: 1,
    h: 2,
    d: 'Nathan wants the top bunk. Nathan will always want the top bunk.',
  },
  f_tank: { name: 'Aquarium', c: 600, cf: 3, w: 2, h: 1, d: "Shows off the species you've caught." },
  f_trophy: { name: 'Trophy case', c: 800, cf: 3, w: 1, h: 1, d: 'Shows your trophy fish and legends.' },
  f_arcade: {
    name: 'Arcade cabinet',
    c: 900,
    cf: 4,
    w: 1,
    h: 1,
    d: "Nathan's high score is 3,000 points higher than yours.",
  },
  f_jukebox: { name: 'Jukebox', c: 1200, cf: 4, w: 1, h: 1, d: 'Plays old soul records.' },
  f_neon: { name: 'Neon sign', c: 1500, cf: 5, w: 2, h: 1, d: 'Your own glowing sign. Very Tidewater.' },
};
for (const k in FURN)
  ITEMS[k] = {
    name: FURN[k].name,
    type: 'furn',
    desc: `${FURN[k].d} Comfort +${FURN[k].cf}. Hold it inside a place you own and press E to place it.`,
    p: 0,
  };
const decorOK = (sc) =>
  sc === 'home' || sc === 'mansion' || (sc === 'motel' && S.room) || (PROPS[sc] && S.props[sc]);
const decorOf = (sc) => (S.decor && S.decor[sc]) || [];
const comfortOf = (sc) => decorOf(sc).reduce((a, o) => a + (FURN[o.id] ? FURN[o.id].cf : 0), 0);
function decorTarget(id) {
  const d = INTERIORS[S.scene],
    F = FURN[id];
  const tx = Math.floor(S.px / T),
    ty = Math.floor((S.py - 2) / T);
  const off = { up: [0, -1], down: [0, 1], side: [S.face < 0 ? -1 : 1, 0] }[S.dir || 'down'];
  let x = tx + off[0],
    y = ty + off[1];
  if (off[0] < 0) x -= F.w - 1;
  if (off[1] < 0) y -= F.h - 1;
  const bad = () => {
    if (x < 1 || y < 2 || x + F.w > d.w - 1 || y + F.h > d.h - 1) return true;
    for (let i = 0; i < F.w; i++)
      for (let j = 0; j < F.h; j++) {
        const X = (x + i) * T,
          Y = (y + j) * T;
        if (Math.abs(x + i - d.exit) <= 1 && y + j >= d.h - 3) return true;
        for (const s of d.solids)
          if (X + T > s.x && X < s.x + s.w && Y + T > s.y && Y < s.y + s.h) return true;
        for (const o of decorOf(S.scene)) {
          const G = FURN[o.id];
          if (x + i >= o.x && x + i < o.x + G.w && y + j >= o.y && y + j < o.y + G.h) return true;
        }
        if (Math.floor(S.px / T) === x + i && Math.floor(S.py / T) === y + j) return true;
      }
    for (const [loc, pos] of potSets())
      for (const [px2, py2] of pos)
        if (px2 >= x - 0.5 && px2 < x + F.w && py2 >= y - 0.5 && py2 < y + F.h) return true;
    for (const [pid, a, b] of peopleIn(S.scene))
      if (a >= x - 0.5 && a < x + F.w + 0.5 && b >= y - 0.5 && b < y + F.h + 0.5) return true;
    return false;
  };
  return { x, y, ok: !bad() };
}
function placeDecor(id) {
  const t = decorTarget(id);
  if (!t.ok) return toast('No room there. Face an open spot of floor.', 'bad');
  S.decor = S.decor || {};
  (S.decor[S.scene] = S.decor[S.scene] || []).push({ id, x: t.x, y: t.y });
  removeItem(id, 1);
  S.stats.decorPlaced = (S.stats.decorPlaced || 0) + 1;
  toast(`Placed the ${FURN[id].name}. Comfort here: ${comfortOf(S.scene)}.`, 'good');
}
function pickupDecor(o) {
  if (addItem(o.id, 1) > 0) return toast('Backpack full.', 'bad');
  S.decor[S.scene] = decorOf(S.scene).filter((z) => z !== o);
  toast(`Picked up the ${FURN[o.id].name}.`);
}
function decorSolid(x0, x1, y0, y1) {
  for (const o of decorOf(S.scene)) {
    const F = FURN[o.id];
    if (!F || F.flat) continue;
    const X = o.x * T,
      Y = o.y * T + 4,
      W = F.w * T,
      H = F.h * T - 4;
    if (x1 > X && x0 < X + W && y1 > Y && y0 < Y + H) return true;
  }
  return false;
}
function decorInteract(consider) {
  if (S.scene === 'town' || !decorOK(S.scene)) return;
  const hd = heldDef(),
    hid = held() ? held().id : null;
  if (hd && hd.type === 'furn') {
    const t = decorTarget(hid);
    consider(
      S.px,
      S.py,
      t.ok ? `Place ${FURN[hid].name}` : `Place ${FURN[hid].name} (face an open spot)`,
      () => placeDecor(hid),
      99,
    );
    return;
  }
  for (const o of decorOf(S.scene)) {
    const F = FURN[o.id];
    consider(o.x * T + F.w * 8, o.y * T + F.h * 8 + 4, `Pick up the ${F.name}`, () => pickupDecor(o), 18);
  }
}
function drawDecor(g, id, X, Y, t = 0) {
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(X + x, Y + y, w, h);
  };
  const O = '#1a1014';
  switch (id) {
    case 'f_rug':
      R(1, 4, 30, 10, O);
      R(2, 5, 28, 8, '#a8403a');
      R(4, 7, 24, 4, '#e8c070');
      R(6, 8, 20, 2, '#5a8ac0');
      break;
    case 'f_plant':
      R(4, 9, 8, 6, O);
      R(5, 10, 6, 5, '#b0603a');
      R(3, 1, 10, 9, O);
      R(4, 2, 8, 7, '#3a8a3a');
      R(5, 3, 3, 3, '#5ab05a');
      R(9, 5, 2, 2, '#5ab05a');
      break;
    case 'f_stove':
      R(1, 1, 14, 14, O);
      R(2, 2, 12, 12, '#d8dce0');
      R(2, 2, 12, 3, '#a8acb0');
      R(3, 3, 3, 1, '#2a2228');
      R(9, 3, 3, 1, '#2a2228');
      R(4, 7, 8, 6, '#2a2228');
      R(5, 8, 6, 4, '#5a5a62');
      R(6, 10, 4, 1, '#ff9a4a');
      break;
    case 'f_lamp':
      R(4, 0, 8, 6, O);
      R(5, 1, 6, 4, '#ffd27a');
      R(7, 6, 2, 8, O);
      R(4, 13, 8, 2, O);
      break;
    case 'f_shelf':
      R(1, -6, 14, 21, O);
      R(2, -5, 12, 19, '#7a4a24');
      for (let i = 0; i < 3; i++) {
        R(3, -4 + i * 6, 10, 4, ['#c03a3a', '#3a8ac0', '#e8c040'][i]);
        R(3 + i * 3, -4 + i * 6, 2, 4, '#f3ead8');
      }
      break;
    case 'f_table':
      R(1, 2, 30, 10, O);
      R(2, 3, 28, 7, '#8a5a2a');
      R(3, 10, 3, 5, O);
      R(26, 10, 3, 5, O);
      R(8, 4, 5, 3, '#f3ead8');
      R(19, 4, 5, 3, '#f3ead8');
      break;
    case 'f_sofa':
      R(0, 1, 32, 14, O);
      R(1, 2, 30, 6, '#3a6ac0');
      R(1, 8, 30, 6, '#4a7ad0');
      R(1, 8, 4, 6, '#2a5aa8');
      R(27, 8, 4, 6, '#2a5aa8');
      R(14, 8, 1, 6, '#2a5aa8');
      break;
    case 'f_tv':
      R(2, -4, 28, 13, O);
      R(3, -3, 26, 11, Math.floor(t * 4) % 2 ? '#5ab0e0' : '#4a98d0');
      R(5, -1, 8, 3, '#ffffff55');
      R(1, 9, 30, 6, O);
      R(2, 10, 28, 4, '#5a3a2a');
      break;
    case 'f_bunk':
      R(1, -4, 14, 34, O);
      R(2, -3, 12, 32, '#8a5a2a');
      R(3, -1, 10, 9, '#5ab05a');
      R(3, 15, 10, 9, '#e8c040');
      R(3, -1, 4, 3, '#f3ead8');
      R(3, 15, 4, 3, '#f3ead8');
      break;
    case 'f_tank':
      R(1, -3, 30, 16, O);
      R(2, -2, 28, 12, '#2a7ab0');
      R(2, 8, 28, 2, '#e8d4a0');
      R(2, -2, 28, 1, '#8ad8f0');
      {
        const sp = Object.keys(S.stats.species || {}).slice(0, 5);
        sp.forEach((s, i) => {
          const f = FISH.find((z) => z.id === s);
          if (!f) return;
          const fx = 4 + ((i * 9 + Math.floor(t * 8) + i * 13) % 22),
            fy = 0 + i * 2;
          R(fx, fy, 5, 3, f.c[0]);
          R(fx + 5, fy + 1, 1, 1, f.c[2]);
        });
      }
      R(2, 10, 28, 3, '#3a3a44');
      break;
    case 'f_trophy':
      R(1, -6, 14, 21, O);
      R(2, -5, 12, 19, '#6a3a1a');
      R(3, -4, 10, 8, '#a8d8f0');
      {
        const leg = ['kingfish', 'marlin', 'sturgeon'].filter((k) => S.stats.species && S.stats.species[k]);
        leg.forEach((k, i) => {
          const f = FISH.find((z) => z.id === k);
          R(4, -3 + i * 2, 8, 2, f.c[0]);
        });
        if (!leg.length) R(6, -2, 4, 4, '#e8c040');
      }
      R(3, 6, 10, 7, '#8a5a2a');
      R(6, 8, 4, 2, '#e8c040');
      break;
    case 'f_arcade':
      R(1, -8, 14, 23, O);
      R(2, -7, 12, 21, '#5a2a8a');
      R(3, -5, 10, 7, Math.floor(t * 3) % 2 ? '#5ff2ff' : '#ff6fd8');
      R(4, 4, 2, 2, '#e03a3a');
      R(9, 4, 3, 2, '#e8c040');
      R(2, -7, 12, 2, '#ff6fd8');
      break;
    case 'f_jukebox':
      R(1, -7, 14, 22, O);
      R(2, -6, 12, 20, '#c03a3a');
      R(3, -5, 10, 6, '#ffd27a');
      R(4, 2, 8, 8, '#3a1a1a');
      for (let i = 0; i < 3; i++)
        R(5, 3 + i * 2, 6, 1, ['#5ff2ff', '#ff6fd8', '#7ae86a'][(i + Math.floor(t * 3)) % 3]);
      break;
    case 'f_neon':
      R(0, -2, 32, 12, O);
      R(1, -1, 30, 10, '#1a0a1a');
      {
        const on = Math.floor(t * 2) % 5 !== 0;
        const c = on ? '#ff4fd8' : '#6a2a5a';
        R(3, 1, 2, 6, c);
        R(3, 1, 5, 2, c);
        R(3, 5, 5, 2, c);
        R(7, 4, 1, 3, c);
        R(11, 1, 5, 2, c);
        R(15, 3, 1, 2, c);
        R(11, 5, 5, 2, c);
        R(11, 3, 1, 3, c);
        R(19, 1, 2, 6, on ? '#5ff2ff' : '#2a5a6a');
        R(19, 1, 5, 2, on ? '#5ff2ff' : '#2a5a6a');
        R(19, 5, 5, 2, on ? '#5ff2ff' : '#2a5a6a');
        R(23, 4, 1, 3, on ? '#5ff2ff' : '#2a5a6a');
      }
      break;
  }
}
function decorEnts(ents, ox, oy) {
  for (const o of decorOf(S.scene)) {
    const F = FURN[o.id];
    if (!F) continue;
    const X = o.x * T - ox,
      Y = o.y * T - oy;
    ents.push({ y: F.flat ? -1e9 : o.y * T + F.h * T - 2, f: () => drawDecor(vx, o.id, X, Y, anim) });
  }
}
function furnMenu() {
  const acts = [];
  const rows = Object.keys(FURN)
    .map((k) => {
      const F = FURN[k];
      acts.push(() => {
        if (S.dirty + S.clean < F.c) return toast('Not enough cash.', 'bad');
        if (addItem(k, 1) > 0) return toast('Backpack full.', 'bad');
        pay(F.c);
        toast(`Bought the ${F.name}. Hold it at home and press E to place it.`, 'good');
        furnMenu();
      });
      return `<div class="item"><img class="ic" src="${icon(k)}" alt=""><div><b>${F.name}</b> ${haveTag(k)} <span class="k">· comfort +${F.cf}${F.w > 1 || F.h > 1 ? ` · ${F.w}×${F.h}` : ''}</span><br><span class="k">${F.d}</span></div><button class="mini" data-a="${acts.length - 1}">${fmt(F.c)}</button></div>`;
    })
    .join('');
  openModal(
    "Logan's furniture floor",
    `<p>"Secondhand, but solid. Delivered to your backpack, somehow."</p><p class="k">Place furniture in your family's house, the motel room or any property you own: hold it and press E facing open floor. Press E on placed furniture to pick it up. Comfort at home raises your family bond every day. Sleeping somewhere with 10+ comfort gives you +10% XP the next day.</p>${rows}`,
    [{ l: 'Back', f: pawnMenu }, closeBtn],
    acts,
  );
}
