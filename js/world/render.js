'use strict';
// ---------- RENDER ----------
function drawEnt(L, x, y, dir, face, moving, wd = 0, sc = 1) {
  const ph = moving ? Math.floor(wd / 5) % 4 : 0,
    fr = moving ? [1, 0, 2, 0][ph] : 0,
    bob = moving && ph % 2 === 1 ? -1 : 0;
  const spr = charSprite(L, dir, fr);
  vx.fillStyle = 'rgba(10,5,15,.3)';
  vx.beginPath();
  vx.ellipse(Math.round(x), Math.round(y + 5), 6, 2, 0, 0, 7);
  vx.fill();
  vx.save();
  // scaled sprites keep their soles on the shadow (canvas row 32 = y + 5)
  vx.translate(Math.round(x), Math.round(y + 5 - (CHAR_TOP + 5) * sc + bob));
  if (sc !== 1) vx.scale(sc, sc);
  if (dir === 'side' && face < 0) vx.scale(-1, 1);
  vx.drawImage(spr, -9, 0);
  vx.restore();
}
function drawHeldItem(x, y) {
  const s = held();
  if (!s || S.dir === 'up') return;
  const d = ITEMS[s.id];
  if (d.type === 'tool' && !fishing && s.id === 'rod') return;
  if (!heldImg[s.id]) {
    const im = new Image();
    im.src = icon(s.id);
    heldImg[s.id] = im;
  }
  const im = heldImg[s.id];
  if (!im.complete) return;
  const hx = Math.round(x + (S.dir === 'side' ? S.face * 5 : 5)) - 4,
    hy = Math.round(y - 12);
  vx.drawImage(im, hx, hy, 8, 8);
}
const heldImg = {};
function drawRod(x, y) {
  if (!held() || held().id !== 'rod') return;
  const dx = S.dir === 'side' ? S.face : 0.4;
  vx.strokeStyle = '#5a3a2a';
  vx.lineWidth = 1;
  vx.beginPath();
  vx.moveTo(x + dx * 3, y - 6);
  vx.lineTo(x + dx * 12, y - 22);
  vx.stroke();
  vx.strokeStyle = '#c09060';
  vx.beginPath();
  vx.moveTo(x + dx * 8, y - 15);
  vx.lineTo(x + dx * 12, y - 22);
  vx.stroke();
}
// Pickpocket cue: a black burglar mask in a bubble whose rim is the mark's tier color (20x18, tail tip at 10,16).
const maskCache = new Map();
function maskBubble(col) {
  if (maskCache.has(col)) return maskCache.get(col);
  const [c, g] = mk(20, 18),
    R = (x, y, w, h, k) => {
      g.fillStyle = k;
      g.fillRect(x, y, w, h);
    };
  R(1, 1, 18, 13, '#140c14');
  R(2, 2, 16, 11, col);
  R(3, 3, 14, 9, '#f3ead8');
  R(8, 14, 4, 2, '#140c14');
  R(9, 13, 2, 2, col);
  R(4, 6, 12, 3, '#1a1420');
  R(5, 5, 4, 5, '#1a1420');
  R(11, 5, 4, 5, '#1a1420');
  R(4, 5, 1, 1, '#1a1420');
  R(15, 5, 1, 1, '#1a1420');
  R(6, 7, 2, 1, '#f3ead8');
  R(12, 7, 2, 1, '#f3ead8');
  R(5, 5, 3, 1, '#3a3044');
  maskCache.set(col, c);
  return c;
}
function bubble(x, y, glyph, col) {
  x = Math.round(x);
  y = Math.round(y);
  vx.fillStyle = '#140c14';
  vx.fillRect(x - 4, y - 1, 9, 9);
  vx.fillRect(x - 1, y + 8, 3, 2);
  vx.fillStyle = '#f3ead8';
  vx.fillRect(x - 3, y, 7, 7);
  vx.fillRect(x, y + 7, 1, 2);
  vx.fillStyle = col;
  if (glyph === '$') {
    vx.fillRect(x - 1, y + 1, 3, 1);
    vx.fillRect(x - 1, y + 2, 1, 1);
    vx.fillRect(x - 1, y + 3, 3, 1);
    vx.fillRect(x + 1, y + 4, 1, 1);
    vx.fillRect(x - 1, y + 5, 3, 1);
    vx.fillRect(x, y, 1, 7);
  } else {
    vx.fillRect(x, y + 1, 1, 3);
    vx.fillRect(x, y + 5, 1, 1);
  }
}
function drawPotAt(x, y, p, indoor) {
  drawPotAt0(x, y, p, indoor);
  if (p && p.pest) {
    for (let k = 0; k < 5; k++) {
      const bx = x + 3 + ((k * 7 + Math.floor(anim * 2 + k)) % 10),
        by = y + 2 + ((k * 5 + Math.floor(anim * 3)) % 9);
      vx.fillStyle = '#1a1418';
      vx.fillRect(bx, by, 2, 2);
      vx.fillStyle = '#c03a3a';
      vx.fillRect(bx, by, 1, 1);
    }
  }
}
// Pot sprites (24x40, the pot's 16px tile at (4, 20)): chunky terracotta with a rim and visible soil;
// the pot upgrade turns it slate gray with a steel band and a drip line. Cached by watered/upgraded.
const potCache = new Map();
function potSprite(watered, upgraded) {
  const key = (watered ? 'w' : 'd') + (upgraded ? 'u' : 'c');
  if (potCache.has(key)) return potCache.get(key);
  const [c, g] = mk(24, 40),
    P = (x, y, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    },
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const base = upgraded ? '#5a6470' : '#c0663f',
    lt = shade(base, 0.25),
    hl = shade(base, 0.45),
    dk = shade(base, -0.28),
    dd = shade(base, -0.45);
  for (let y = 30; y <= 37; y++) {
    const inset = Math.floor((y - 30) / 3);
    for (let x = 6 + inset; x <= 17 - inset; x++) {
      const t = (x - 6 - inset) / (11 - inset * 2);
      P(x, y, t < 0.2 ? lt : t > 0.78 ? dk : base);
    }
  }
  R(8, 37, 8, 1, dd);
  R(5, 27, 14, 3, base);
  R(5, 27, 14, 1, hl);
  R(5, 29, 14, 1, dk);
  R(5, 27, 1, 3, lt);
  R(18, 27, 1, 3, dk);
  R(6, 28, 12, 1, watered ? '#2a1a12' : '#4a3020');
  if (watered) {
    P(8, 28, '#6a8ab8');
    P(14, 28, '#4a6a98');
  }
  if (upgraded) {
    R(6, 33, 12, 1, '#8a96a2');
    R(16, 22, 1, 6, '#2a2a30');
    P(15, 22, '#2a2a30');
  } else {
    P(9, 33, dk);
    P(10, 34, dk);
  }
  const o = artOutline(c),
    [f, fg] = mk(24, 40);
  fg.fillStyle = 'rgba(10,5,15,.32)';
  for (let y = -1; y <= 1; y++) {
    const w = y ? 6 : 8;
    fg.fillRect(12 - w, 38 + y, w * 2, 1);
  }
  fg.drawImage(o, 0, 0);
  potCache.set(key, f);
  return f;
}
// "Needs water": an outlined drop that bobs above a dry plant.
const DROP = (() => {
  const [c, g] = mk(8, 9),
    rows = [
      '...k....',
      '..kBk...',
      '..kBk...',
      '.kBBBk..',
      'kBLBBBk.',
      'kBLBBDk.',
      'kBBBBDk.',
      '.kDDDk..',
      '..kkk...',
    ],
    col = { k: '#140c14', B: '#4aa0ff', L: '#b8e4ff', D: '#2a6ab8' };
  rows.forEach((r, y) =>
    [...r].forEach((ch, x) => {
      if (ch === '.') return;
      g.fillStyle = col[ch];
      g.fillRect(x, y, 1, 1);
    }),
  );
  return c;
})();
const PLANT_H = [4, 9, 15, 21, 25];
function drawPotAt0(x, y, p, indoor) {
  const bed = indoor === 'bed',
    pot = bed ? null : potSprite(p && p.w, S.gear.pots);
  if (bed) {
    vx.fillStyle = 'rgba(10,5,15,.3)';
    vx.fillRect(x + 2, y + 15, 13, 2);
    vx.fillStyle = '#140c14';
    vx.fillRect(x + 1, y + 8, 14, 8);
    vx.fillStyle = '#7a5a3a';
    vx.fillRect(x + 2, y + 9, 12, 6);
    vx.fillStyle = '#4a3020';
    vx.fillRect(x + 3, y + 10, 10, 4);
    vx.fillStyle = '#9a7a4a';
    vx.fillRect(x + 2, y + 9, 12, 1);
    vx.fillStyle = p && p.w ? '#2a1c14' : '#5a4030';
    vx.fillRect(x + 4, y + 8, 8, 1);
  } else vx.drawImage(pot, x - 4, y - 20);
  if (p) {
    const need = growDays(p.strain);
    const stage = p.days >= need ? 4 : Math.min(3, Math.floor((p.days / need) * 4));
    vx.drawImage(plantSprite(p.strain, stage), x - 4, y - 20);
    // the pot's front rim goes back over the stem so the plant sits in the soil
    if (pot) vx.drawImage(pot, 0, 29, 24, 11, x - 4, y + 9, 24, 11);
    if (stage === 4) {
      const sy = y - 16 + Math.round(Math.sin(anim * 4) * 1);
      vx.fillStyle = '#fff2b0';
      vx.fillRect(x + 13, sy, 1, 3);
      vx.fillRect(x + 12, sy + 1, 3, 1);
    } else if (!p.w)
      vx.drawImage(DROP, x + 4, y - 3 - PLANT_H[stage] - 9 + Math.round(Math.sin(anim * 3) * 1.5));
  }
}
// The stash chest: an iron-banded wooden footlocker with a brass lock (18x18).
let chestSpr = null;
function chestSprite() {
  if (chestSpr) return chestSpr;
  const [c, g] = mk(18, 18),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const iron = '#4a4650';
  R(1, 4, 16, 5, '#a8724a');
  R(1, 4, 16, 1, '#c08a5e');
  R(1, 9, 16, 7, '#7a4e2e');
  R(1, 12, 16, 1, '#52321c');
  R(1, 9, 16, 1, '#52321c');
  for (const x of [1, 15]) {
    R(x, 4, 2, 12, iron);
    R(x, 4, 1, 1, '#7a7682');
  }
  R(1, 15, 16, 1, iron);
  R(7, 8, 4, 4, '#c9a54a');
  R(7, 8, 4, 1, '#f0d070');
  R(8, 10, 2, 1, '#4a3a1a');
  chestSpr = artOutline(c);
  return chestSpr;
}
function drawHome(ox, oy) {
  const x = HOME.shelter.x * T - ox,
    y = HOME.shelter.y * T - oy,
    R = (a, b, w, h, c) => {
      vx.fillStyle = c;
      vx.fillRect(x + a, y + b, w, h);
    };
  R(1, 28, 36, 3, 'rgba(10,5,15,.35)');
  if (S.gear.tent) {
    R(2, 8, 32, 22, '#140c14');
    R(3, 9, 30, 20, '#3a8a7a');
    R(3, 9, 15, 20, '#4aa090');
    R(17, 9, 2, 20, '#2a6a5a');
    R(12, 16, 12, 13, '#1a2a2a');
    R(14, 18, 8, 11, '#3a4a5a');
    R(3, 9, 30, 1, '#6ac0b0');
  } else {
    // home is a dumpster: lid propped open against the wall, a blue tarp hung over the front as a door
    const O = '#140c14';
    R(1, 1, 34, 7, O); // the open lid
    R(2, 2, 32, 5, '#2f6a4a');
    R(2, 2, 32, 1, '#4a9a6a');
    R(28, 7, 1, 6, '#8f6640'); // the prop
    R(1, 11, 34, 18, O); // body
    R(2, 12, 32, 16, '#3a8a5a');
    R(2, 12, 32, 1, '#5ab07a');
    R(2, 25, 32, 3, '#27603f');
    for (const k of [7, 28]) R(k, 14, 1, 11, '#27603f');
    R(0, 15, 2, 3, O); // side handles
    R(34, 15, 2, 3, O);
    R(4, 29, 3, 2, O); // wheels
    R(29, 29, 3, 2, O);
    R(3, 8, 30, 4, '#1a1420'); // inside, under the lid
    R(6, 9, 10, 3, '#4a3a6a'); // bedroll
    R(7, 9, 8, 1, '#6a5a8a');
    R(11, 13, 12, 15, O); // tarp door
    R(12, 14, 10, 14, '#3a6aa8');
    R(12, 14, 10, 1, '#5a8ac8');
    R(16, 14, 1, 14, '#2a4a78');
    R(12, 21, 3, 7, '#1a1420');
    R(4, 17, 4, 1, '#e8e0d0'); // stickers
    R(26, 19, 5, 1, '#e8e0d0');
  }
  const sx = HOME.chest.x * T - ox,
    sy = HOME.chest.y * T - oy,
    Q = (a, b, w, h, c) => {
      vx.fillStyle = c;
      vx.fillRect(sx + a, sy + b, w, h);
    };
  Q(1, 15, 16, 2, 'rgba(10,5,15,.35)');
  vx.drawImage(chestSprite(), sx - 1, sy - 2);
  for (let i = 0; i < S.potsOwned; i++) {
    const [tx, ty] = HOME.pots[i];
    drawPotAt(tx * T - ox, ty * T - oy, S.plants.alley[i]);
  }
  if (S.visited.flats)
    LOT_POTS.forEach(([tx, ty], i) => drawPotAt(tx * T - ox, ty * T - oy, S.plants.lot[i], 'bed'));
  if (S.unlock.canyon)
    CLEAR_POTS.forEach(([tx, ty], i) => drawPotAt(tx * T - ox, ty * T - oy, S.plants.clear[i], 'bed'));
  if (S.flags.farm)
    FARM_POTS.forEach(([tx, ty], i) => drawPotAt(tx * T - ox, ty * T - oy, S.plants.farm[i], 'bed'));
  for (const g of GATES) {
    const X = g.x * T - ox,
      Y = g.y * T - oy,
      W = g.w * T,
      H = g.h * T;
    if (X < -60 || Y < -60 || X > VW + 60 || Y > VH + 60) continue;
    const open = gateOpen(g.id);
    if (g.w > 1) {
      vx.fillStyle = '#2a2a32';
      vx.fillRect(X - 3, Y - 10, 4, 24);
      vx.fillRect(X + W - 1, Y - 10, 4, 24);
      if (!open) {
        vx.fillStyle = '#1a1418';
        vx.fillRect(X, Y - 6, W, 14);
        vx.fillStyle = '#e8c040';
        for (let k = 0; k < W; k += 8) vx.fillRect(X + k, Y - 5, 4, 12);
        vx.fillStyle = '#c03a3a';
        vx.fillRect(X, Y, W, 2);
      }
    } else {
      vx.fillStyle = '#2a2a32';
      vx.fillRect(X + 4, Y - 8, 8, 4);
      vx.fillRect(X + 4, Y + H - 2, 8, 6);
      if (!open) {
        vx.fillStyle = '#1a1418';
        vx.fillRect(X + 5, Y - 4, 6, H + 2);
        vx.fillStyle = g.id === 'hill' ? '#c9a54a' : g.id === 'canyon' ? '#6a4a2a' : '#e8c040';
        for (let k = -3; k < H; k += 6) vx.fillRect(X + 6, Y + k, 4, 3);
        if (g.id === 'canyon') {
          vx.fillStyle = '#4a3020';
          vx.fillRect(X - 6, Y + 2, 28, 7);
          vx.fillStyle = '#6a4a30';
          vx.fillRect(X - 6, Y + 2, 28, 2);
        }
      }
    }
  }
  if (S.flags.crateReady && !S.flags.crate && !S.flags.crateDone) {
    const X = 101 * T - ox,
      Y = 42 * T - oy;
    vx.fillStyle = '#140c14';
    vx.fillRect(X + 1, Y + 3, 14, 12);
    vx.fillStyle = '#a87a48';
    vx.fillRect(X + 2, Y + 4, 12, 10);
    vx.fillStyle = '#7a5a30';
    vx.fillRect(X + 2, Y + 8, 12, 1);
    vx.fillRect(X + 7, Y + 4, 1, 10);
    bubble(X + 8, Y - 12 + Math.round(Math.sin(anim * 3)), '!', '#e0a020');
  }
  for (const s of saleSigns)
    if (!S.props[s.prop]) {
      const X = s.x - ox,
        Y = s.y - oy;
      vx.fillStyle = '#3a2418';
      vx.fillRect(X + 5, Y + 4, 2, 12);
      vx.fillStyle = '#140c14';
      vx.fillRect(X - 1, Y - 3, 14, 9);
      vx.fillStyle = '#e8e0d0';
      vx.fillRect(X, Y - 2, 12, 7);
      vx.fillStyle = '#c03a3a';
      vx.fillRect(X + 1, Y - 1, 10, 2);
      vx.fillRect(X + 2, Y + 2, 8, 1);
    }
}
// A neon sign's lettering never changes, so it's drawn once into two small canvases
// instead of as hundreds of fillRects every night frame: `txt` is the lit letters
// (the rects never overlap) and `glow` the halo, each rect one pixel wider on both
// sides and added with 'lighter'. Halo rects overlap up to 3 deep, so the glow is
// built at 1/3 alpha (no clipping) and drawn at 3x the alpha.
const signArt = new Map();
function signSprites(s) {
  if (signArt.has(s)) return signArt.get(s);
  let sp = null;
  if (s.txt.length) {
    let x0 = Infinity,
      y0 = Infinity,
      x1 = -Infinity,
      y1 = -Infinity;
    for (const [a, b, c, d] of s.txt) {
      x0 = Math.min(x0, a - 1);
      y0 = Math.min(y0, b);
      x1 = Math.max(x1, a + c + 1);
      y1 = Math.max(y1, b + d);
    }
    const [tc, tg] = mk(x1 - x0, y1 - y0),
      [gc, gg] = mk(x1 - x0, y1 - y0);
    const n1 = s.n1 || 0,
      small = shade(s.col, 0.6);
    s.txt.forEach(([a, b, c, d], i) => {
      tg.fillStyle = s.big ? (i < n1 ? '#ffd77a' : '#ffd6f0') : small;
      tg.fillRect(a - x0, b - y0, c, d);
    });
    gg.globalCompositeOperation = 'lighter';
    gg.globalAlpha = 1 / 3;
    gg.fillStyle = s.col;
    for (const [a, b, c, d] of s.txt) gg.fillRect(a - x0 - 1, b - y0, c + 2, d);
    sp = { txt: tc, glow: gc, x: x0, y: y0 };
  }
  signArt.set(s, sp);
  return sp;
}
function drawLights(ox, oy, dark) {
  if (dark <= 0.02) return;
  vx.save();
  vx.globalCompositeOperation = 'lighter';
  const A = Math.min(1, dark * 1.25);
  vx.globalAlpha = A * 0.72;
  const m = Math.floor(S.min);
  for (const w of windows) {
    const x = w.x - ox,
      y = w.y - oy;
    if (x < -30 || y < -30 || x > VW + 10 || y > VH + 10 || !windowLit(w, m)) continue;
    vx.fillStyle = w.col;
    vx.fillRect(x, y, w.w, w.h);
    vx.globalAlpha = A * 0.16;
    if (w.shop) vx.fillRect(x - 2, y + w.h, w.w + 4, 5);
    else vx.fillRect(x - 1, y - 1, w.w + 2, w.h + 3);
    vx.globalAlpha = A * 0.72;
  }
  // warm pools on the pavement in front of lit shops
  vx.globalAlpha = A * 0.8;
  for (const p of lightPools) {
    const x = p.x - ox,
      y = p.y - oy;
    if (x < -50 || y < -30 || x > VW + 50 || y > VH + 30) continue;
    const sp = glowSprite('#ffc878', p.big ? 46 : 30, p.big ? 18 : 12, 0.4);
    vx.drawImage(sp, Math.round(x - sp.width / 2), Math.round(y - sp.height / 2));
  }
  const vis = signs.filter((s) => {
    const x = s.x - ox,
      y = s.y - oy;
    return !(x < -140 || y < -140 || x > VW + 140 || y > VH + 140);
  });
  const flick = (s) =>
    s.big ? 0.88 + 0.12 * Math.sin(anim * 5) : hash(Math.floor(anim * 3), s.x, 1) < 0.025 ? 0.45 : 1;
  for (const s of vis) {
    const x = s.x - ox,
      y = s.y - oy,
      fl = flick(s);
    vx.globalAlpha = A * fl * 0.6;
    const r = Math.round(s.big ? 78 : Math.max(24, s.w * 0.75)),
      sp = glowSprite(s.col, r, r, 0.33);
    vx.drawImage(sp, Math.round(x + s.w / 2 - r), Math.round(y + s.h / 2 - r));
  }
  vx.globalCompositeOperation = 'source-over';
  for (const s of vis) {
    const x = s.x - ox,
      y = s.y - oy,
      fl = flick(s);
    vx.globalAlpha = A;
    vx.fillStyle = '#0b060e';
    vx.fillRect(x - 1, y - 1, s.w + 2, s.h + 2);
    vx.fillStyle = s.big ? '#24081c' : '#1a0f20';
    vx.fillRect(x, y, s.w, s.h);
    vx.globalAlpha = A * fl;
    vx.fillStyle = s.col;
    vx.fillRect(x + 1, y, s.w - 2, 1);
    vx.fillRect(x + 1, y + s.h - 1, s.w - 2, 1);
    vx.fillRect(x, y + 1, 1, s.h - 2);
    vx.fillRect(x + s.w - 1, y + 1, 1, s.h - 2);
    if (s.big) {
      vx.globalAlpha = A;
      for (let k = 2; k < s.w - 2; k += 5) {
        vx.fillStyle = Math.floor(anim * 5 + k / 5) % 2 ? '#ffe9a6' : '#6a3a2a';
        vx.fillRect(x + k, y + 1, 2, 2);
        vx.fillRect(x + k, y + s.h - 3, 2, 2);
      }
      vx.globalAlpha = A * fl;
    }
    const sp = signSprites(s);
    if (sp) vx.drawImage(sp.txt, sp.x - ox, sp.y - oy);
  }
  vx.globalCompositeOperation = 'lighter';
  for (const s of vis) {
    const sp = signSprites(s);
    if (!sp) continue;
    // the glow sprite holds a third of the colour (see signSprites), so 3x the alpha
    vx.globalAlpha = Math.min(1, 3 * A * flick(s) * (s.big ? 0.22 : 0.18));
    vx.drawImage(sp.glow, sp.x - ox, sp.y - oy);
  }
  vx.globalAlpha = A;
  for (const [lx, ly] of lamps) {
    const x = lx * T + 9 - ox,
      y = ly * T - 12 - oy;
    if (x < -60 || y < -60 || x > VW + 60 || y > VH + 80) continue;
    // a soft cone of light under the head and a warm pool on the ground
    const cone = glowSprite('#ffd990', 20, 26, 0.3),
      pool = glowSprite('#ffd990', 36, 16, 0.5);
    vx.drawImage(cone, x - 17, y - 2);
    vx.drawImage(pool, x - 33, y + 8);
    vx.fillStyle = '#fff2c0';
    vx.fillRect(x + 2, y + 1, 3, 2);
    if (ly >= 40) {
      vx.globalAlpha = A * 0.3;
      vx.fillStyle = '#ffd990';
      for (let k = 0; k < 5; k++)
        vx.fillRect(x - 2 + Math.round(Math.sin(anim * 2 + k) * 2), y + 34 + k * 5, 7 - k, 1);
      vx.globalAlpha = A;
    }
  }
  for (const [px, py, w, h] of puddles) {
    const x = px - ox,
      y = py - oy;
    if (x < -20 || y < -20 || x > VW || y > VH) continue;
    vx.fillStyle = hash(px, py, 3) < 0.5 ? '#ff4fd8' : '#5ff2ff';
    vx.globalAlpha = A * 0.35;
    vx.fillRect(x + 2, y + 1, w - 4, h - 2);
  }
  vx.globalAlpha = A;
  const px = S.px - ox,
    py = S.py - oy;
  vx.drawImage(glowSprite('#ffb070', 28, 28, 0.16), Math.round(px - 28), Math.round(py - 34));
  vx.restore();
}
function drawLampPosts(ox, oy, dark) {
  for (const [lx, ly] of lamps) {
    const x = lx * T + 9 - ox,
      y = ly * T - oy;
    if (x < -20 || x > VW + 20 || y < -40 || y > VH + 20) continue;
    vx.fillStyle = 'rgba(10,5,15,.3)';
    vx.fillRect(x - 2, y + 10, 7, 2);
    vx.fillStyle = '#140c14';
    vx.fillRect(x - 1, y - 13, 4, 24);
    vx.fillStyle = '#3a3440';
    vx.fillRect(x, y - 12, 2, 22);
    vx.fillStyle = '#5a5460';
    vx.fillRect(x, y - 12, 1, 22);
    vx.fillStyle = '#140c14';
    vx.fillRect(x - 1, y - 15, 8, 4);
    vx.fillStyle = '#3a3440';
    vx.fillRect(x, y - 14, 6, 2);
    vx.fillStyle = dark > 0.1 ? '#fff2c0' : '#c8c0a8';
    vx.fillRect(x + 2, y - 12, 3, 2);
  }
}
function drawWaterFX(ox, oy) {
  const y0 = 42 * T - oy;
  if (y0 > VH) return;
  for (let k = 0; k < 90; k++) {
    const sx = (hash(k, 1, 1) * WW + anim * 8 * ((k % 3) + 1)) % WW,
      sy = 42 * T + hash(k, 2, 2) * 22 * T;
    const x = Math.round(sx - ox),
      y = Math.round(sy - oy + Math.sin(anim * 2 + k) * 2);
    if (x < 0 || y < 0 || x > VW || y > VH) continue;
    if (at(Math.floor(sx / T), Math.floor(sy / T)) !== 7) continue;
    const a = (Math.sin(anim * 3 + k * 1.7) + 1) / 2;
    vx.fillStyle = `rgba(200,230,255,${a * 0.7})`;
    vx.fillRect(x, y, 3, 1);
  }
}
let rainDrops = Array.from({ length: 220 }, () => [rnd(), rnd(), 0.6 + rnd() * 0.6]);
// The camera's top-left corner in world pixels, with fractions. The world is
// drawn into the low-res view from the whole-pixel corner, then the view is
// shifted by the fraction on screen, so walking scrolls one screen pixel at a
// time instead of jumping a whole world pixel (2-3 screen pixels) at uneven
// intervals, which looked like the screen shaking on phones.
function camView() {
  const sw = cv.width / SCALE,
    sh = cv.height / SCALE;
  if (S.scene === 'town')
    return {
      x: clamp(S.px - sw / 2, 0, Math.max(0, WW - sw)),
      y: clamp(S.py - sh / 2, 0, Math.max(0, WH - sh)),
    };
  const d = INTERIORS[S.scene],
    W = d.w * T,
    H = d.h * T;
  return {
    x: W < sw ? Math.round((W - sw) / 2) : clamp(S.px - sw / 2, 0, W - sw),
    y: H < sh ? Math.round((H - sh) / 2) : clamp(S.py - sh / 2, 0, H - sh),
  };
}
function renderTown(dark) {
  const cam = camView(),
    ox = Math.floor(cam.x),
    oy = Math.floor(cam.y);
  vx.drawImage(base, ox, oy, VW, VH, 0, 0, VW, VH);
  drawWaterFX(ox, oy);
  drawHome(ox, oy);
  runTownDraw(ox, oy);
  drawLampPosts(ox, oy, dark);
  const sky = skyGrade();
  if (sky) skyFill(sky.pre);
  const ents = npcs.map((n) => ({
    y: n.y,
    f: () =>
      drawEnt(
        n.look,
        n.x - ox,
        n.y - oy + (n.type === 'kid' ? Math.round(n.bob || 0) : 0),
        n.dir || 'down',
        n.face,
        n.moving,
        n.wd || 0,
        n.type === 'kid' ? 0.72 : 1,
      ),
  }));
  if (S.driving && myCar())
    ents.push({
      y: S.py,
      f: () => drawCarAt(S.px - ox, S.py - oy - 4, myCar().col, S.dir || 'down', S.face || 1),
    });
  else
    ents.push({
      y: S.py,
      f: () => {
        drawEnt(playerLook(), S.px - ox, S.py - oy, S.dir || 'down', S.face || 1, S.moving, S.wd || 0);
        drawRod(S.px - ox, S.py - oy);
        drawHeldItem(S.px - ox, S.py - oy);
      },
    });
  if (S.car && S.car.px != null && myCar())
    ents.push({
      y: S.car.py,
      f: () => drawCarAt(S.car.px - ox, S.car.py - oy - 4, myCar().col, S.car.dir || 'side', 1),
    });
  dukeSpotsDraw(ox, oy);
  drawSpots(ox, oy);
  drawCrabPots(ox, oy);
  if (!S.driving) famDraw(ents, ox, oy);
  petDrawTown(ents, ox, oy);
  serviceDraw(ents, ox, oy);
  drawPuffs(ox, oy, 1 / 60);
  drawCopCones(ox, oy);
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
  fountainFx(vx, ox, oy, VW, VH);
  drawCanopy(ox, oy, sky);
  drawFestival(ox, oy);
  drawSeasonFX();
  drawCopSuspicion(ox, oy);
  for (const n of npcs) {
    const x = n.x - ox,
      y = n.y - oy - 40 + Math.round(Math.sin(anim * 3 + n.x) * 1);
    if (n.type === 'buyer' && !n.done)
      bubble(
        x,
        y,
        '$',
        n.undercover && lvl('hustle') >= 8 ? '#d0302a' : n.want.startsWith('hd_') ? '#a83a8a' : '#3a9a3a',
      );
    if (n.type === 'contact' && n.id === 'jess' && S.family.owed > 0) bubble(x, y, '$', '#c03a3a');
    else if (n.type === 'civ' && !n.done && Math.hypot(n.x - S.px, n.y - S.py) < 56) {
      const M = MARKS[n.mark || 'local'];
      vx.drawImage(maskBubble(M.col), Math.round(x) - 10, Math.round(y) - 7);
      if (!n.moving) {
        vx.fillStyle = '#5ff2ff';
        vx.fillRect(Math.round(x) + 4, Math.round(y) + 24, 2, 3);
      }
    } else if (n.type === 'side') bubble(x, y, '!', n.red ? '#c03a3a' : '#e0a020');
    else if (n.type === 'contact' && (sideWants(n.id) || cstWants(n.id))) bubble(x, y, '!', '#5ac8d8');
    else if (
      n.type === 'contact' &&
      S.active.some(
        (q) => (q.type === 'deliver' && q.who === n.id) || (q.type === 'bringfish' && n.id === 'pete'),
      )
    )
      bubble(x, y, '!', '#e0a020');
    if (n.chase) {
      vx.fillStyle = Math.floor(anim * 8) % 2 ? '#ff3d3d' : '#3d6dff';
      vx.fillRect(Math.round(x) - 1, Math.round(y) + 2, 3, 4);
    }
  }
  {
    const x = BOARD.x * T + 11 - ox,
      y = BOARD.y * T - 20 - oy + Math.round(Math.sin(anim * 3) * 1);
    if (S.boardDay === S.day && S.board.length && S.active.length < 3) bubble(x, y, '!', '#e0a020');
  }
  if (fishing) drawFishing(ox, oy);
  if (sky) skyFill(sky.all);
  drawLights(ox, oy, dark);
  if (fishing && fishing.phase === 'game') drawFishing(ox, oy);
  if (S.rain && dark > 0.2) {
    vx.fillStyle = 'rgba(130,160,220,0.55)';
    for (const d of rainDrops) {
      d[1] += 0.012 * d[2];
      d[0] -= 0.002;
      if (d[1] > 1) {
        d[1] = 0;
        d[0] = rnd();
      }
      if (d[0] < 0) d[0] = 1;
      vx.fillRect(Math.floor(d[0] * VW), Math.floor(d[1] * VH), 1, 4);
    }
    vx.fillStyle = 'rgba(30,40,80,0.12)';
    vx.fillRect(0, 0, VW, VH);
  }
  return [ox, oy, cam.x - ox, cam.y - oy];
}
function renderInterior(dark) {
  const d = INTERIORS[S.scene],
    W = d.w * T,
    H = d.h * T;
  const cam = camView(),
    ox = Math.floor(cam.x),
    oy = Math.floor(cam.y);
  vx.fillStyle = '#0b0910';
  vx.fillRect(0, 0, VW, VH);
  vx.fillStyle = '#1a1014';
  vx.fillRect(-ox - 4, -oy - 4, W + 8, H + 8);
  vx.drawImage(interiorCanvas[S.scene], -ox, -oy);
  drawingFrame(vx, ox, oy);
  runCones(ox, oy);
  for (const w of d.win) {
    vx.fillStyle = `rgba(12,8,40,${dark * 0.9})`;
    vx.fillRect(w.x - ox, w.y - oy, w.w, w.h);
    if (S.rain && dark > 0.2) {
      vx.fillStyle = 'rgba(150,180,230,.5)';
      for (let k = 0; k < 4; k++)
        vx.fillRect(
          w.x - ox + ((k * 5 + Math.floor(anim * 20)) % w.w),
          w.y - oy + ((k * 7 + Math.floor(anim * 40)) % w.h),
          1,
          3,
        );
    }
  }
  if (d.lab && S.lab) {
    const x = d.lab.x * T - ox,
      y = d.lab.y * T - oy;
    vx.fillStyle = '#1a1418';
    vx.fillRect(x + 4, y - 6, 6, 9);
    vx.fillStyle = '#a8d8f0';
    vx.fillRect(x + 5, y - 5, 4, 7);
    vx.fillStyle = '#6ac8f0';
    vx.fillRect(x + 5, y - 1, 4, 3);
    vx.fillStyle = '#1a1418';
    vx.fillRect(x + 14, y - 3, 8, 6);
    vx.fillStyle = '#e8e0d0';
    vx.fillRect(x + 15, y - 2, 6, 4);
    vx.fillStyle = '#f0a0c8';
    vx.fillRect(x + 16, y, 4, 1);
    vx.fillStyle = '#3a3a42';
    vx.fillRect(x + 25, y - 4, 8, 7);
    vx.fillStyle = '#e05a2a';
    vx.fillRect(x + 27, y - 2, 4, 2);
  }
  const ps = potSets();
  const ents = [];
  decorEnts(ents, ox, oy);
  for (const [loc, pos, arr] of ps)
    pos.forEach(([tx, ty], i) =>
      ents.push({ y: ty * T + 14, f: () => drawPotAt(tx * T - ox, ty * T - oy, arr[i], true) }),
    );
  for (const [pid, px_, py_] of peopleIn(S.scene)) {
    const L = pid === 'jenn' ? JENN : NATHAN,
      X = px_ * T + 8,
      Y = py_ * T + 8;
    ents.push({
      y: Y,
      f: () =>
        drawEnt(
          L,
          X - ox,
          Y - oy + (pid === 'nathan' ? Math.round(Math.sin(anim * 3)) : 0),
          'down',
          S.px < X ? -1 : 1,
          false,
          0,
          pid === 'nathan' ? KID_SCALE : 1,
        ),
    });
  }
  petDrawInterior(ents, ox, oy);
  runDraw(ents, ox, oy);
  drawPuffs(ox, oy, 1 / 60);
  ents.push({
    y: S.py,
    f: () => {
      drawEnt(playerLook(), S.px - ox, S.py - oy, S.dir || 'down', S.face || 1, S.moving, S.wd || 0);
      drawHeldItem(S.px - ox, S.py - oy);
    },
  });
  ents.sort((a, b) => a.y - b.y).forEach((e) => e.f());
  if (dark > 0) {
    vx.fillStyle = `rgba(12,8,32,${dark * 0.35})`;
    vx.fillRect(0, 0, VW, VH);
  }
  if (d.lamp) {
    vx.save();
    vx.globalCompositeOperation = 'lighter';
    const g = vx.createRadialGradient(
      d.lamp.x - ox,
      d.lamp.y - oy + 40,
      4,
      d.lamp.x - ox,
      d.lamp.y - oy + 40,
      d.lamp.w * 0.8,
    );
    g.addColorStop(0, '#c080ff30');
    g.addColorStop(1, '#c080ff00');
    vx.fillStyle = g;
    vx.fillRect(d.lamp.x - ox - d.lamp.w, d.lamp.y - oy - 20, d.lamp.w * 2, d.lamp.w * 2);
    vx.restore();
  }
  return [ox, oy, cam.x - ox, cam.y - oy];
}
function render() {
  const dark = darkness();
  vx.fillStyle = '#0b0910';
  vx.fillRect(0, 0, VW, VH);
  const [vox, voy, fx, fy] = S.scene === 'town' ? renderTown(dark) : renderInterior(dark);
  ctx.drawImage(view, Math.round(-fx * SCALE), Math.round(-fy * SCALE), VW * SCALE, VH * SCALE);
  // Labels and arrows drawn on top use the exact camera
  const ox = vox + Math.round(fx * SCALE) / SCALE,
    oy = voy + Math.round(fy * SCALE) / SCALE;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  if (S.scene === 'town') {
    ctx.font = `800 ${5 * SCALE + 2}px Nunito, sans-serif`;
    ctx.lineJoin = 'round';
    for (const n of npcs)
      if (n.type === 'contact' && Math.hypot(n.x - S.px, n.y - S.py) < 60) {
        const cx = (n.x - ox) * SCALE,
          cy = (n.y - oy + 13) * SCALE;
        ctx.lineWidth = SCALE + 2;
        ctx.strokeStyle = '#2a160c';
        ctx.strokeText(CONTACTS[n.id].name, cx, cy);
        ctx.fillStyle = '#ffe08a';
        ctx.fillText(CONTACTS[n.id].name, cx, cy);
      }
    if (S.gear.phone) {
      const buyers = npcs
        .filter((n) => n.type === 'buyer' && !n.done)
        .map((n) => ({ n, d: Math.hypot(n.x - S.px, n.y - S.py) }))
        .sort((a, b) => a.d - b.d)
        .slice(0, 3);
      for (const { n } of buyers) {
        const sx = (n.x - ox) * SCALE,
          sy = (n.y - oy) * SCALE;
        if (sx > 0 && sy > 0 && sx < cv.width && sy < cv.height) continue;
        const cx = cv.width / 2,
          cy = cv.height / 2,
          a = Math.atan2(sy - cy, sx - cx);
        const r = Math.min(cv.width, cv.height) / 2 - 60;
        const ax = cx + Math.cos(a) * r,
          ay = cy + Math.sin(a) * r;
        ctx.save();
        ctx.translate(ax, ay);
        ctx.rotate(a);
        ctx.fillStyle = '#8fe07a';
        ctx.strokeStyle = '#140c14';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, -9);
        ctx.lineTo(-8, 9);
        ctx.closePath();
        ctx.stroke();
        ctx.fill();
        ctx.restore();
      }
    }
  }
  if (S.scene === 'town') tutArrow(ox, oy);
  // (on a phone this hint is in the bottom banner instead, clear of the meter)
  if (fishing && fishing.phase === 'game' && !TOUCH) {
    ctx.font = `900 ${5 * SCALE + 3}px Nunito, sans-serif`;
    ctx.lineJoin = 'round';
    ctx.lineWidth = SCALE + 2;
    ctx.strokeStyle = '#2a160c';
    const htx =
      fishing.fish.diff >= 4
        ? 'Hold to raise the bar · let go when the line turns red'
        : 'Hold E, Space or the mouse to raise the bar';
    ctx.strokeText(htx, cv.width / 2, cv.height - 150);
    ctx.fillStyle = '#fff3d8';
    ctx.fillText(htx, cv.width / 2, cv.height - 150);
  }
}

// Moving water on the park fountain: falling streams, a jet on top and ripples in the basin.
function fountainFx(g, ox, oy, w, h) {
  const x = FOUNT.x - ox,
    y = FOUNT.y - oy;
  if (x < -30 || y < -30 || x > w + 30 || y > h + 30) return;
  const t = performance.now() / 1000;
  const P = (px, py, pw, ph, col) => {
    g.fillStyle = col;
    g.fillRect(Math.round(x + px), Math.round(y + py), pw, ph);
  };
  // jet
  const jh = 4 + Math.round(Math.sin(t * 5) * 1);
  P(-1, -20 - jh, 2, jh, '#bfe2ff');
  P(-1, -21 - jh, 1, 1, '#ffffff');
  // streams off the bowl, each a dashed line sliding down
  for (const sx of [-8, -5, 4, 7]) {
    for (let k = 0; k < 4; k++) {
      const fy = (((t * 14 + k * 4 + sx * 3) % 14) + 14) % 14;
      P(sx, -11 + fy, 1, 2, k % 2 ? '#a8d4f4' : '#d8eeff');
    }
    // splash where it lands
    if (Math.floor(t * 6 + sx) % 2) P(sx - 1, 4, 3, 1, '#e8f6ff');
    else P(sx, 5, 1, 1, '#e8f6ff');
  }
  // ripples
  for (let i = 0; i < 5; i++) {
    const a = t * 0.9 + i * 1.3,
      r = 0.45 + 0.4 * ((t * 0.5 + i * 0.37) % 1);
    P(Math.cos(a) * 15 * r, 2 + Math.sin(a) * 7 * r, 2, 1, 'rgba(200,232,255,.7)');
  }
}
