'use strict';
// ---------- PLANTS ----------
const plantCache = new Map();
function plantSprite0(st, stage) {
  const k = '0' + st + stage;
  if (plantCache.has(k)) return plantCache.get(k);
  const S_ = STRAINS[st],
    [c, g] = mk(22, 26);
  const P = (x, y, col) => {
    if (x >= 0 && y >= 0 && x < 22 && y < 26) {
      g.fillStyle = col;
      g.fillRect(x, y, 1, 1);
    }
  };
  const lf = S_.leaf,
    lfl = shade(lf, 0.28),
    lfd = shade(lf, -0.3),
    stem = '#3f6a2a';
  const base = 25,
    cx = 11,
    H = [3, 7, 12, 17, 20][stage];
  if (st === 'poppy') {
    const stems = stage === 0 ? 1 : stage < 3 ? 3 : 5;
    for (let k = 0; k < stems; k++) {
      const ox = cx + (k - (stems - 1) / 2) * 3,
        h = Math.max(3, H - (k % 2) * 3);
      for (let y = base; y > base - h; y--)
        P(Math.round(ox + (base - y) * ((k - (stems - 1) / 2) * 0.08)), y, '#5a8a4a');
      const tx = Math.round(ox + h * ((k - (stems - 1) / 2) * 0.08)),
        ty = base - h;
      P(tx - 1, base - 2, lfl);
      P(tx + 1, base - 3, lf);
      if (stage >= 3) {
        if (stage === 4 && k % 2 === 0) {
          P(tx, ty, '#8ab06a');
          P(tx - 1, ty + 1, '#8ab06a');
          P(tx + 1, ty + 1, '#8ab06a');
          P(tx, ty + 1, '#6a904a');
          P(tx, ty - 1, '#4a6a3a');
        } else {
          for (const [a, b] of [
            [0, 0],
            [-1, 0],
            [1, 0],
            [0, -1],
            [-1, -1],
            [1, -1],
            [-2, 0],
            [2, 0],
          ])
            P(tx + a, ty + b, S_.bud);
          P(tx, ty, '#1a1418');
        }
      }
    }
    plantCache.set(k, c);
    return c;
  }
  if (st === 'coca') {
    const rows = stage + 1;
    for (let y = base; y > base - H; y--) P(cx, y, '#6a4a2a');
    for (let r = 0; r < rows * 2; r++) {
      const y = base - 2 - r * 2,
        w = Math.min(8, 2 + r);
      for (let i = -w; i <= w; i++) if ((i + r) % 2 === 0) P(cx + i, y, (i + r) % 4 === 0 ? lfl : lf);
    }
    if (stage === 4)
      for (let k = 0; k < 8; k++)
        P(cx - 6 + Math.floor(hash(k, 1, 2) * 13), base - 4 - Math.floor(hash(k, 2, 3) * 14), '#e03a3a');
    plantCache.set(k, c);
    return c;
  }
  for (let y = base; y > base - H; y--) P(cx, y, stem);
  function fan(x, y, ang, sz, dark) {
    const n = sz <= 2 ? 3 : 5;
    for (let k = 0; k < n; k++) {
      const a = ang + (k - (n - 1) / 2) * (n === 3 ? 0.6 : 0.42);
      const len = Math.max(1, Math.round(sz * (1 - Math.abs(k - (n - 1) / 2) * 0.22)));
      for (let i = 1; i <= len; i++) {
        const px = x + Math.round(Math.cos(a) * i),
          py = y + Math.round(Math.sin(a) * i);
        P(px, py, i === len ? lfd : k % 2 ? lf : dark ? lf : lfl);
      }
    }
  }
  if (stage === 0) {
    P(cx - 1, base - 2, lfl);
    P(cx - 2, base - 3, lf);
    P(cx + 1, base - 2, lfl);
    P(cx + 2, base - 3, lf);
    P(cx, base - 3, lfl);
  } else {
    const nodes = Math.max(1, Math.floor(H / 3));
    for (let i = 0; i < nodes; i++) {
      const y = base - 2 - i * 3,
        sz = Math.max(2, Math.round((stage + 1) * (1 - i / (nodes + 2)) * 0.9) + 1),
        left = i % 2 === 0;
      fan(cx, y, left ? -Math.PI * 0.85 : -Math.PI * 0.15, sz, i < 1);
      if (stage >= 2) fan(cx, y - 1, left ? -Math.PI * 0.2 : -Math.PI * 0.8, sz - 1, true);
    }
    fan(cx, base - H + 1, -Math.PI / 2, Math.max(2, stage), false);
  }
  if (stage === 4) {
    const b = S_.bud,
      bd = shade(b, -0.3),
      bl = shade(b, 0.35);
    const cola = (x, y, w, h) => {
      for (let j = 0; j < h; j++)
        for (let i = 0; i < w; i++) {
          if ((i === 0 || i === w - 1) && (j === 0 || j === h - 1)) continue;
          P(x + i, y + j, (i + j) % 3 === 0 ? bd : b);
        }
      P(x + 1, y + 1, bl);
      P(x + w - 2, y + 2, '#e8903a');
      P(x + 1, y + h - 2, '#e8903a');
      P(x + 2, y + 3, '#fffbe8');
    };
    cola(cx - 2, base - H - 2, 5, 7);
    const nodes = Math.floor(H / 3);
    for (let i = 1; i < nodes; i++) {
      const y = base - 2 - i * 3;
      cola(i % 2 ? cx + 2 : cx - 4, y - 2, 3, 4);
    }
  }
  plantCache.set(k, c);
  return c;
}

// 1px outline around every opaque pixel, keeping the canvas size (art is drawn with a pixel of margin).
function artOutline(src, col = '#140c14') {
  const w = src.width,
    h = src.height,
    [c, g] = mk(w, h),
    d = src.getContext('2d').getImageData(0, 0, w, h).data;
  const a = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 40;
  g.fillStyle = col;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!a(x, y) && (a(x - 1, y) || a(x + 1, y) || a(x, y - 1) || a(x, y + 1))) g.fillRect(x, y, 1, 1);
  g.drawImage(src, 0, 0);
  return c;
}
// Plants are 24x30 with the stem base at (12, 29). Leafy strains get full five-finger fan leaves with light
// and dark sides and chunky buds with orange hairs at harvest; poppy and coca keep their own shapes.
function plantSprite(st, stage) {
  const k = st + stage;
  if (plantCache.has(k)) return plantCache.get(k);
  const S_ = STRAINS[st],
    [c, g] = mk(24, 30);
  const P = (x, y, col) => {
    if (x >= 0 && y >= 0 && x < 24 && y < 30) {
      g.fillStyle = col;
      g.fillRect(x | 0, y | 0, 1, 1);
    }
  };
  if (st === 'poppy' || st === 'coca') {
    g.drawImage(plantSprite0(st, stage), 1, 4);
  } else {
    const lf = S_.leaf,
      lt = shade(lf, 0.3),
      dk = shade(lf, -0.32),
      stem = '#3f6a2a',
      cx = 12,
      base = 29,
      H = [4, 9, 15, 21, 25][stage];
    const line = (x0, y0, x1, y1, col) => {
      const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
      for (let i = 0; i <= n; i++)
        P(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), col);
    };
    line(cx, base, cx, base - H + 1, stem);
    if (stage >= 2) line(cx + 1, base, cx + 1, base - H + 6, shade(stem, -0.2));
    const leaf = (x, y, ang, len, side) => {
      const fingers = len < 3 ? 3 : 5;
      for (let f = 0; f < fingers; f++) {
        const a = ang + (f - (fingers - 1) / 2) * 0.5,
          L = Math.max(2, Math.round(len * (1 - Math.abs(f - (fingers - 1) / 2) * 0.25)));
        for (let i = 1; i <= L; i++) {
          const px = Math.round(x + Math.cos(a) * i),
            py = Math.round(y + Math.sin(a) * i);
          P(px, py, i === L ? lt : (side < 0) ^ (f < fingers / 2) ? dk : lf);
          if (i > 1) P(px, py + 1, i % 2 ? dk : lf);
        }
      }
    };
    if (stage === 0) {
      P(cx - 1, base - 3, lf);
      P(cx - 2, base - 4, lt);
      P(cx + 1, base - 3, lf);
      P(cx + 2, base - 4, lt);
      P(cx, base - 4, lt);
    } else {
      const nodes = stage + 1;
      for (let n = 0; n < nodes; n++) {
        const y = base - 3 - Math.round((n * (H - 4)) / nodes),
          sz = Math.max(2, Math.round((stage + 2) * (1 - n / (nodes + 1.5)) * 0.95));
        leaf(cx - 1, y, Math.PI * 1.08, sz, -1);
        leaf(cx + 1, y - 1, -0.06, sz, 1);
      }
      leaf(cx, base - H + 1, -Math.PI / 2, Math.max(2, stage + 1), 0);
    }
    if (stage >= 3) {
      const tops =
        stage === 4
          ? [
              [0, -H + 1],
              [-5, -H + 9],
              [5, -H + 9],
              [-3, -H + 15],
              [4, -H + 16],
            ]
          : [[0, -H + 1]];
      const b = S_.bud,
        bl = shade(b, 0.25),
        bd = shade(b, -0.25),
        r = stage === 4 ? 2 : 1;
      for (const [dx, dy] of tops) {
        const bx = cx + dx,
          by = base + dy;
        for (let y = -r - 1; y <= r + 1; y++)
          for (let x = -r; x <= r; x++)
            if (x * x * 1.6 + y * y <= (r + 1) * (r + 1)) P(bx + x, by + y, y < 0 ? bl : x > 0 ? bd : b);
        if (stage === 4) {
          P(bx - 1, by - 1, '#e8903a');
          P(bx + 1, by + 1, '#e8903a');
          P(bx, by - 2, '#fffbe8');
        }
      }
    }
  }
  const out = artOutline(c, shade(st === 'poppy' || st === 'coca' ? '#3f6a2a' : S_.leaf, -0.62));
  plantCache.set(k, out);
  return out;
}
