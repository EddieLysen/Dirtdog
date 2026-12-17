'use strict';
// ---------- INTERIOR PRERENDER ----------
const interiorCanvas = {};
function buildInterior(id) {
  const d = INTERIORS[id],
    W = d.w * T,
    H = d.h * T,
    [c, g] = mk(W, H);
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  d.solids = [];
  const sol = (x, y, w, h) => d.solids.push({ x, y, w, h });
  for (let y = 32; y < H; y++)
    for (let x = 0; x < W; x++) {
      let col;
      const n = hash(x, y, 9);
      if (d.floor === 'wood') {
        const row = Math.floor((y - 32) / 6),
          seam = (y - 32) % 6 === 0,
          end = (x + row * 23) % 40 === 0;
        col =
          seam || end
            ? '#6a4228'
            : hash(row, Math.floor((x + row * 23) / 40), 3) < 0.5
              ? n < 0.3
                ? '#a8703f'
                : '#9a6638'
              : n < 0.3
                ? '#b07a48'
                : '#a37040';
      } else if (d.floor === 'tile') {
        const ck = ((x >> 3) + (y >> 3)) % 2;
        col =
          x % 8 === 0 || y % 8 === 0
            ? '#9aa0a8'
            : ck
              ? n < 0.2
                ? '#e8ecf0'
                : '#dde2e8'
              : n < 0.2
                ? '#4a7a9a'
                : '#457290';
      } else if (d.floor === 'marble') {
        const ck = ((x >> 4) + ((y - 32) >> 4)) % 2;
        col =
          x % 16 === 0 || (y - 32) % 16 === 0
            ? '#c8c0b0'
            : ck
              ? n < 0.05
                ? '#d8d0c4'
                : '#f4f0e8'
              : n < 0.05
                ? '#c8c0b0'
                : '#e4dcd0';
        if (hash(x >> 2, y >> 2, 8) < 0.04) col = '#b8b0a4';
      } else if (d.floor === 'carpet') {
        col = (x + y) % 6 === 0 || (x - y) % 6 === 0 ? '#2a6a6a' : n < 0.3 ? '#3a8080' : '#357878';
      } else {
        col = n < 0.04 ? '#6a6e74' : n < 0.5 ? '#8a8e94' : '#84888e';
        if (x % 64 === 0 || y % 64 === 32) col = '#6a6e74';
      }
      R(x, y, 1, 1, col);
    }
  // wall
  const wl = d.wall;
  R(0, 0, W, 32, wl);
  for (let x = 0; x < W; x += 6) R(x, 4, 1, 24, shade(wl, -0.08));
  R(0, 0, W, 4, shade(wl, -0.45));
  R(0, 4, W, 1, shade(wl, 0.2));
  R(0, 26, W, 4, shade(wl, -0.35));
  R(0, 26, W, 1, shade(wl, -0.1));
  R(0, 30, W, 2, 'rgba(0,0,0,.25)');
  sol(0, 0, W, 30);
  d.win = [];
  for (const wx of d.windows) {
    const x = wx * T;
    R(x - 1, 6, 20, 16, '#3a2a22');
    R(x, 7, 18, 14, '#8ac0e8');
    R(x, 7, 18, 5, '#b8e0f8');
    R(x + 8, 7, 2, 14, '#3a2a22');
    R(x, 13, 18, 1, '#3a2a22');
    R(x - 2, 21, 22, 2, '#c9a070');
    d.win.push({ x, y: 7, w: 18, h: 14 });
  }
  // grow area
  if (d.grow) {
    const gx = d.grow.x * T,
      gy = d.grow.y * T,
      gw = d.grow.w * T,
      gh = d.grow.h * T;
    R(gx, gy, gw, gh, '#c8ccd4');
    for (let y = 0; y < gh; y += 4)
      for (let x = 0; x < gw; x += 4) if (hash(x, y, 4) < 0.3) R(gx + x, gy + y, 2, 1, '#e8ecf0');
    R(gx, gy, gw, 1, '#8a8e96');
    R(gx, gy, 1, gh, '#8a8e96');
    R(gx + gw - 1, gy, 1, gh, '#8a8e96');
    R(gx + 4, 6, gw - 8, 4, '#2a2a32');
    R(gx + 5, 7, gw - 10, 2, '#e8b0ff');
    d.lamp = { x: gx + gw / 2, y: 8, w: gw };
  }
  const F = {
    bed: (x, y) => {
      R(x, y, 32, 46, '#3a2418');
      R(x + 1, y + 1, 30, 44, '#7a5038');
      R(x + 2, y + 3, 28, 40, '#e8e0d0');
      R(x + 4, y + 4, 24, 8, '#fff8f0');
      R(x + 5, y + 5, 10, 6, '#f0e8e0');
      R(x + 17, y + 5, 10, 6, '#f0e8e0');
      R(x + 2, y + 15, 28, 28, '#c8504a');
      R(x + 2, y + 15, 28, 2, '#e07060');
      for (let k = 19; k < 42; k += 6) R(x + 2, y + k, 28, 1, '#a03a38');
      sol(x, y, 32, 46);
    },
    chest: (x, y) => {
      R(x, y + 2, 16, 14, '#2a1a10');
      R(x + 1, y + 3, 14, 12, '#9a6a42');
      R(x + 1, y + 3, 14, 3, '#c08a58');
      R(x + 1, y + 8, 14, 1, '#6a4a2a');
      R(x + 7, y + 3, 2, 12, '#6a4a2a');
      R(x + 7, y + 7, 2, 3, '#e8c860');
      sol(x, y + 4, 16, 12);
    },
    tv: (x, y) => {
      R(x, y + 2, 22, 14, '#2a1a10');
      R(x + 1, y + 3, 20, 12, '#6a4a32');
      R(x + 3, y - 8, 16, 11, '#1a1418');
      R(x + 4, y - 7, 14, 9, '#3a5a7a');
      R(x + 5, y - 6, 4, 2, '#8ab0d0');
      sol(x, y + 4, 22, 12);
    },
    counter: (x, y, w) => {
      R(x, y, w * T, 18, '#3a2a22');
      R(x + 1, y + 1, w * T - 2, 6, '#d8d0c0');
      R(x + 1, y + 7, w * T - 2, 10, '#8a6a4a');
      for (let k = 8; k < w * T; k += 16) R(x + k, y + 9, 6, 6, '#7a5a3a');
      R(x + 6, y + 2, 8, 4, '#4a4a52');
      R(x + 7, y + 3, 2, 2, '#c03a3a');
      sol(x, y, w * T, 18);
    },
    fridge: (x, y) => {
      R(x, y - 6, 16, 24, '#3a3a42');
      R(x + 1, y - 5, 14, 22, '#e8ecf0');
      R(x + 1, y + 3, 14, 1, '#a8acb0');
      R(x + 12, y - 3, 1, 4, '#8a8e94');
      R(x + 12, y + 6, 1, 6, '#8a8e94');
      sol(x, y, 16, 18);
    },
    couch: (x, y) => {
      R(x, y, 48, 20, '#2a1a20');
      R(x + 1, y + 1, 46, 8, '#6a4a8a');
      R(x + 1, y + 9, 46, 10, '#7a5a9a');
      R(x + 1, y + 9, 6, 10, '#5a3a7a');
      R(x + 41, y + 9, 6, 10, '#5a3a7a');
      R(x + 16, y + 10, 1, 8, '#5a3a7a');
      R(x + 31, y + 10, 1, 8, '#5a3a7a');
      sol(x, y, 48, 20);
    },
    rug: (x, y, w, h) => {
      R(x, y, w * T, h * T, '#a83a3a');
      R(x + 2, y + 2, w * T - 4, h * T - 4, '#c85a4a');
      R(x + 5, y + 5, w * T - 10, h * T - 10, '#a83a3a');
      R(x + 8, y + 8, w * T - 16, h * T - 16, '#e8c060');
    },
    plant: (x, y) => {
      R(x + 3, y + 8, 10, 8, '#2a1a10');
      R(x + 4, y + 9, 8, 6, '#b5603e');
      g.fillStyle = '#3f7a35';
      g.beginPath();
      g.arc(x + 8, y + 4, 7, 0, 7);
      g.fill();
      g.fillStyle = '#5a9a44';
      g.beginPath();
      g.arc(x + 6, y + 2, 3, 0, 7);
      g.fill();
      sol(x + 3, y + 8, 10, 8);
    },
    table: (x, y) => {
      R(x, y + 2, 28, 14, '#3a2418');
      R(x + 1, y + 3, 26, 8, '#b07a48');
      R(x + 1, y + 3, 26, 1, '#c89060');
      R(x + 2, y + 11, 2, 5, '#5a3a2a');
      R(x + 24, y + 11, 2, 5, '#5a3a2a');
      R(x + 10, y + 4, 6, 4, '#e8e0d0');
      sol(x, y + 4, 28, 12);
    },
    washers: (x, y, n) => {
      for (let k = 0; k < n; k++) {
        const wx = x + k * T;
        R(wx, y - 4, 15, 20, '#5a6068');
        R(wx + 1, y - 3, 13, 18, '#f0f4f8');
        R(wx + 1, y - 3, 13, 4, '#c8ccd4');
        R(wx + 2, y - 2, 3, 2, '#3a8ac0');
        R(wx + 10, y - 2, 2, 2, '#c03a3a');
        g.fillStyle = '#3a4048';
        g.beginPath();
        g.arc(wx + 7.5, y + 8, 5, 0, 7);
        g.fill();
        g.fillStyle = k % 2 ? '#8ac0e8' : '#b0d8f0';
        g.beginPath();
        g.arc(wx + 7.5, y + 8, 4, 0, 7);
        g.fill();
      }
      sol(x, y, n * T, 16);
    },
    foldtable: (x, y, w) => {
      R(x, y, w * T, 12, '#3a3a42');
      R(x + 1, y + 1, w * T - 2, 7, '#c8ccd4');
      R(x + 6, y + 2, 10, 4, '#e86aa8');
      R(x + 20, y + 2, 10, 4, '#5aa848');
      R(x + 36, y + 2, 8, 4, '#f5c66a');
      sol(x, y, w * T, 12);
    },
    chairs: (x, y, n) => {
      for (let k = 0; k < n; k++) {
        const cx = x + k * 14;
        R(cx, y, 10, 10, '#2a2a32');
        R(cx + 1, y + 1, 8, 5, '#f5a840');
      }
      sol(x, y, n * 14, 10);
    },
    crates: (x, y, n) => {
      for (let k = 0; k < n; k++) {
        const cx = x + (k % 2) * 16,
          cy = y + Math.floor(k / 2) * 14;
        R(cx, cy, 16, 16, '#3a2418');
        R(cx + 1, cy + 1, 14, 14, '#a87a48');
        R(cx + 1, cy + 1, 14, 2, '#c89a60');
        R(cx + 1, cy + 7, 14, 1, '#7a5a30');
        R(cx + 7, cy + 1, 1, 14, '#7a5a30');
      }
      sol(x, y, 32, Math.ceil(n / 2) * 14 + 2);
    },
    shelf: (x, y) => {
      R(x, y - 6, 32, 22, '#3a2a22');
      for (let k = 0; k < 3; k++) {
        R(x + 1, y - 5 + k * 7, 30, 1, '#8a6a4a');
        for (let j = 0; j < 5; j++)
          R(
            x + 3 + j * 6,
            y - 4 + k * 7,
            4,
            5,
            pick2(['#c03a3a', '#3a8ac0', '#e8c860', '#5aa848', '#e8e0d0'], j + k),
          );
      }
      sol(x, y, 32, 16);
    },
    pallet: (x, y) => {
      R(x, y, 32, 20, '#7a5a3a');
      for (let k = 0; k < 32; k += 6) R(x + k, y, 4, 20, '#a87a48');
      R(x + 4, y - 6, 24, 18, '#3a2418');
      R(x + 5, y - 5, 22, 16, '#c8a878');
      R(x + 5, y + 2, 22, 1, '#a88858');
      R(x + 15, y - 5, 1, 16, '#a88858');
      sol(x, y - 2, 32, 22);
    },
    fireplace: (x, y) => {
      R(x - 2, y - 10, 36, 28, '#5a5650');
      R(x, y - 8, 32, 24, '#8a8680');
      for (let k = 0; k < 24; k += 4) R(x, y - 8 + k, 32, 1, '#6a6660');
      R(x + 8, y + 2, 16, 14, '#1a1010');
      R(x + 10, y + 10, 12, 4, '#e86a2a');
      R(x + 12, y + 7, 8, 4, '#f5c66a');
      R(x - 4, y - 12, 40, 3, '#6a4a32');
      sol(x - 2, y - 10, 36, 28);
      d.fire = { x: x + 16, y: y + 10 };
    },
    toys: (x, y) => {
      g.fillStyle = '#e83a3a';
      g.beginPath();
      g.arc(x + 4, y + 4, 4, 0, 7);
      g.fill();
      g.fillStyle = '#fff';
      g.fillRect(x + 3, y + 1, 2, 6);
      R(x + 12, y + 2, 5, 5, '#3a6ac0');
      R(x + 17, y + 4, 5, 4, '#e8c040');
      R(x + 14, y - 2, 4, 4, '#5aa848');
      R(x + 24, y + 3, 10, 3, '#8a5a3a');
      R(x + 33, y + 2, 2, 5, '#c0c8d0');
    },
    photo: (x, y) => {
      R(x, y, 22, 16, '#6a4a2a');
      R(x + 2, y + 2, 18, 12, '#c8e0f0');
      R(x + 2, y + 9, 18, 5, '#8ac060');
      R(x + 5, y + 5, 3, 6, '#6a3a22');
      R(x + 10, y + 7, 3, 4, '#c8a060');
      R(x + 15, y + 5, 3, 6, '#3a2a22');
    },
    piano: (x, y) => {
      R(x, y, 40, 30, '#0e0a0c');
      R(x + 2, y + 2, 36, 20, '#2a2228');
      R(x + 2, y + 22, 36, 6, '#f8f4ec');
      for (let k = 4; k < 38; k += 4) R(x + k, y + 22, 1, 6, '#1a1418');
      for (let k = 5; k < 36; k += 8) {
        R(x + k, y + 22, 2, 3, '#0e0a0c');
        R(x + k + 4, y + 22, 2, 3, '#0e0a0c');
      }
      R(x + 14, y + 32, 12, 5, '#3a2a20');
      sol(x, y, 40, 30);
    },
    bench: (x, y, w) => {
      R(x, y, w * T, 30, '#3a2014');
      R(x + 1, y + 1, w * T - 2, 6, '#8a5a32');
      R(x + 1, y + 1, w * T - 2, 1, '#b07a48');
      R(x + 1, y + 7, w * T - 2, 22, '#6a3a20');
      for (let k = 8; k < w * T - 8; k += 16) R(x + k, y + 11, 10, 14, '#5a3018');
      R(x + (w * T) / 2 - 6, y + 12, 12, 10, '#e8c040');
      R(x + (w * T) / 2 - 4, y + 14, 8, 6, '#8a5a32');
      R(x + 10, y - 3, 8, 4, '#2a1a10');
      R(x + 12, y - 5, 4, 2, '#e8c040');
      sol(x, y, w * T, 30);
    },
    seal: (x, y) => {
      g.fillStyle = '#c8a040';
      g.beginPath();
      g.arc(x + 12, y + 12, 11, 0, 7);
      g.fill();
      g.fillStyle = '#2a3a6a';
      g.beginPath();
      g.arc(x + 12, y + 12, 8, 0, 7);
      g.fill();
      R(x + 11, y + 6, 2, 11, '#e8c040');
      R(x + 6, y + 8, 12, 1, '#e8c040');
      R(x + 5, y + 9, 3, 3, '#e8c040');
      R(x + 16, y + 9, 3, 3, '#e8c040');
    },
    flag: (x, y) => {
      R(x + 3, y, 2, 30, '#c8a040');
      R(x + 5, y + 1, 12, 9, '#f2ece0');
      R(x + 5, y + 1, 5, 5, '#2a3a8a');
      for (let k = 2; k < 9; k += 2) R(x + 10, y + 1 + k, 7, 1, '#c03a3a');
      R(x, y + 30, 8, 3, '#5a4030');
      sol(x, y + 26, 8, 8);
    },
    stand: (x, y) => {
      R(x, y, 28, 22, '#3a2014');
      R(x + 1, y + 1, 26, 5, '#8a5a32');
      R(x + 1, y + 6, 26, 15, '#6a3a20');
      R(x + 22, y - 6, 2, 7, '#2a2a2a');
      R(x + 20, y - 8, 6, 3, '#3a3a3a');
      sol(x, y, 28, 22);
    },
    pews: (x, y, w) => {
      for (let r = 0; r < 2; r++) {
        const yy = y + r * 22;
        R(x, yy, w * T, 14, '#4a2818');
        R(x + 1, yy + 1, w * T - 2, 4, '#7a4a2a');
        R(x + 1, yy + 9, w * T - 2, 4, '#6a3a20');
        sol(x, yy + 4, w * T, 10);
      }
    },
    clerk: (x, y) => {
      R(x, y, 22, 26, '#3a2a20');
      R(x + 1, y + 1, 20, 10, '#9ad0e8');
      R(x + 1, y + 1, 20, 2, '#c8e8f8');
      R(x + 1, y + 11, 20, 14, '#6a4a32');
      R(x + 4, y + 14, 14, 2, '#f2ece0');
      sol(x, y, 22, 26);
    },
    bar: (x, y, w) => {
      R(x, y, w * T, 20, '#2a1a10');
      R(x + 1, y + 1, w * T - 2, 5, '#c89060');
      R(x + 1, y + 1, w * T - 2, 1, '#e8b080');
      R(x + 1, y + 6, w * T - 2, 13, '#6a3a22');
      for (let k = 6; k < w * T; k += 18) R(x + k, y + 9, 10, 8, '#5a3020');
      for (let k = 10; k < w * T; k += 22) {
        R(x + k, y - 5, 3, 6, '#3a8a4a');
        R(x + k + 1, y - 7, 1, 2, '#3a8a4a');
      }
      R(x + 40, y - 3, 5, 4, '#f5c66a');
      R(x + 41, y - 4, 3, 1, '#fff');
      sol(x, y, w * T, 20);
    },
    bottles: (x, y, w) => {
      R(x, y, w * T, 18, '#3a2418');
      for (let r = 0; r < 2; r++) {
        R(x, y + r * 9 + 7, w * T, 2, '#8a6a4a');
        for (let k = 3; k < w * T - 4; k += 5)
          R(
            x + k,
            y + r * 9 + 1,
            3,
            6,
            pick2(['#3a8a4a', '#8a3a2a', '#c8a040', '#5a7ab8', '#e8e0d0'], k + r * 3),
          );
      }
    },
    dart: (x, y) => {
      g.fillStyle = '#1a1418';
      g.beginPath();
      g.arc(x + 8, y + 8, 8, 0, 7);
      g.fill();
      for (const [r, c] of [
        [7, '#e8e0d0'],
        [5.5, '#2a2a2a'],
        [4, '#c03a3a'],
        [2.5, '#3a9a3a'],
        [1, '#c03a3a'],
      ]) {
        g.fillStyle = c;
        g.beginPath();
        g.arc(x + 8, y + 8, r, 0, 7);
        g.fill();
      }
    },
    jukebox: (x, y) => {
      R(x, y - 6, 16, 24, '#2a1a10');
      R(x + 1, y - 5, 14, 22, '#c8641e');
      g.fillStyle = '#ffd27a';
      g.beginPath();
      g.arc(x + 8, y - 1, 6, Math.PI, 0);
      g.fill();
      R(x + 2, y - 1, 12, 10, '#ffd27a');
      R(x + 3, y, 10, 8, '#ff6fd8');
      for (let k = 4; k < 13; k += 3) R(x + k, y + 1, 1, 6, '#5ff2ff');
      R(x + 3, y + 11, 10, 4, '#3a2a22');
      sol(x, y, 16, 18);
    },
    pool: (x, y) => {
      R(x, y, 48, 28, '#3a2010');
      R(x + 3, y + 3, 42, 22, '#2a7a4a');
      R(x + 3, y + 3, 42, 1, '#3a9a5a');
      for (const [a, b] of [
        [3, 3],
        [23, 2],
        [43, 3],
        [3, 23],
        [23, 24],
        [43, 23],
      ]) {
        R(x + a - 1, y + b - 1, 3, 3, '#0e0a0c');
      }
      R(x + 14, y + 12, 3, 3, '#f8f4ec');
      for (const [a, b, c] of [
        [30, 10, '#e8c040'],
        [33, 12, '#c03a3a'],
        [33, 8, '#3a6ac0'],
        [36, 10, '#2a2a2a'],
        [36, 14, '#8a3ab8'],
        [36, 6, '#e8803a'],
      ])
        R(x + a, y + b, 3, 3, c);
      R(x + 4, y + 28, 4, 4, '#3a2010');
      R(x + 40, y + 28, 4, 4, '#3a2010');
      sol(x, y, 48, 30);
    },
    booth: (x, y) => {
      R(x, y, 40, 26, '#2a1a10');
      R(x + 1, y + 1, 38, 7, '#8a2a3a');
      R(x + 1, y + 18, 38, 7, '#8a2a3a');
      R(x + 6, y + 9, 28, 8, '#b07a48');
      R(x + 12, y + 10, 5, 4, '#f5c66a');
      sol(x, y, 40, 26);
    },
    cabinet: (x, y, n) => {
      for (let k = 0; k < n; k++) {
        const cx = x + k * T * 2,
          col = pick2(['#c03a8a', '#3a6ac0', '#e8803a', '#3a9a5a'], k + x);
        R(cx, y - 10, 26, 30, '#0e0a0c');
        R(cx + 1, y - 9, 24, 28, col);
        R(cx + 3, y - 6, 20, 12, '#0e0a0c');
        R(cx + 4, y - 5, 18, 10, k % 2 ? '#1a2a5a' : '#2a0a2a');
        for (let j = 0; j < 4; j++)
          R(
            cx + 6 + j * 4,
            y - 3 + ((j * 7) % 5),
            2,
            2,
            pick2(['#ffd27a', '#5ff2ff', '#ff6fd8', '#8fe07a'], j + k),
          );
        R(cx + 3, y + 8, 20, 6, shade(col, -0.3));
        R(cx + 7, y + 9, 3, 3, '#e83a3a');
        R(cx + 14, y + 9, 2, 2, '#ffd27a');
        R(cx + 18, y + 9, 2, 2, '#5ff2ff');
        sol(cx, y - 2, 26, 22);
      }
    },
    prizes: (x, y, w) => {
      R(x, y, w * T, 18, '#2a1a3a');
      R(x + 1, y + 1, w * T - 2, 6, '#e8e0d0');
      R(x + 1, y + 7, w * T - 2, 10, '#6a3a8a');
      for (let k = 4; k < w * T - 6; k += 9) {
        R(x + k, y - 6, 6, 7, pick2(['#ff6fd8', '#5ff2ff', '#ffd27a', '#8fe07a', '#e8803a'], k));
        R(x + k + 2, y - 8, 2, 2, '#fff');
      }
      sol(x, y, w * T, 18);
    },
    register: (x, y) => {
      R(x, y, 32, 18, '#2a2a32');
      R(x + 1, y + 1, 30, 6, '#c8ccd4');
      R(x + 1, y + 7, 30, 10, '#3a7ab8');
      R(x + 18, y - 6, 12, 8, '#2a2a32');
      R(x + 19, y - 5, 10, 6, '#5a5a62');
      R(x + 20, y - 4, 4, 2, '#8fe07a');
      sol(x, y, 32, 18);
    },
  };
  if (d.bed) F.bed(d.bed.x * T, d.bed.y * T);
  if (d.chest) F.chest(d.chest.x * T, d.chest.y * T);
  if (d.tv) F.tv(d.tv.x * T, d.tv.y * T);
  if (d.register) F.register(d.register.x * T, d.register.y * T);
  if (d.lab) {
    const x = d.lab.x * T,
      y = d.lab.y * T;
    R(x, y, 36, 18, '#2a1a10');
    R(x + 1, y + 1, 34, 7, '#8a8e94');
    R(x + 1, y + 8, 34, 9, '#5a3a24');
    R(x + 3, y + 10, 2, 7, '#3a2418');
    R(x + 31, y + 10, 2, 7, '#3a2418');
    R(x + 1, y + 1, 34, 1, '#b8bcc2');
    sol(x, y, 36, 18);
  }
  for (const f of d.furn) {
    const [t, x, y, a, b] = f;
    F[t](x * T, y * T, a, b);
  }
  // exit mat
  R(d.exit * T, H - 6, 16, 6, '#7a4a3a');
  R(d.exit * T + 1, H - 5, 14, 4, '#a86a48');
  interiorCanvas[id] = c;
}
