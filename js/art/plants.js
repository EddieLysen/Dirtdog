'use strict';
// ---------- PLANTS ----------
const plantCache = new Map();
function plantSprite(st, stage) {
  const k = st + stage;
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
