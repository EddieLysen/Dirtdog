'use strict';
// ---------- CHARACTER SPRITES ----------
const DARK = '#231a2a';
function drawChar(L, dir, fr) {
  const [c, g] = mk(16, 26);
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x, y, w, h);
  };
  const sk = L.skin,
    sks = shade(sk, -0.2),
    hr = L.hair,
    hrs = shade(hr, -0.3),
    hrl = shade(hr, 0.25);
  const tp = L.top,
    tps = shade(tp, -0.25),
    tpl = shade(tp, 0.18),
    pt = L.pants,
    pts = shade(pt, -0.3),
    sh = L.shoes,
    shs = shade(sh, -0.35);
  const side = dir === 'side',
    up = dir === 'up',
    Y = 1;
  if (side) {
    if (fr === 0) {
      R(6, 19 + Y, 4, 3, pt);
      R(9, 19 + Y, 1, 3, pts);
      R(6, 22 + Y, 5, 2, sh);
      R(6, 23 + Y, 5, 1, shs);
    } else {
      const nearFront = fr === 1,
        bc = nearFront ? pts : pt,
        fc = nearFront ? pt : pts,
        bs = nearFront ? shs : sh,
        fs = nearFront ? sh : shs;
      R(5, 19 + Y, 2, 2, bc);
      R(4, 21 + Y, 2, 1, bc);
      R(2, 22 + Y, 4, 2, bs);
      R(8, 19 + Y, 2, 2, fc);
      R(9, 21 + Y, 2, 1, fc);
      R(9, 22 + Y, 4, 2, fs);
      R(9, 22 + Y, 1, 1, shade(fs, 0.25));
    }
  } else {
    if (fr === 0) {
      R(5, 19 + Y, 3, 3, pt);
      R(8, 19 + Y, 3, 3, pt);
      R(7, 19 + Y, 1, 3, pts);
      R(10, 19 + Y, 1, 3, pts);
      R(4, 22 + Y, 4, 2, sh);
      R(8, 22 + Y, 4, 2, sh);
      R(4, 23 + Y, 4, 1, shs);
      R(8, 23 + Y, 4, 1, shs);
      R(4, 22 + Y, 1, 1, shade(sh, 0.25));
      R(8, 22 + Y, 1, 1, shade(sh, 0.25));
    } else {
      const lf = fr === 1; // left foot forward (lower), other foot back (higher, darker)
      const fx = lf ? 5 : 8,
        bx = lf ? 8 : 5;
      R(bx, 19 + Y, 3, 2, pts);
      R(bx - (lf ? 0 : 1), 21 + Y, 4, 2, shs);
      R(fx, 19 + Y, 3, 4, pt);
      R(fx + 2, 19 + Y, 1, 4, pts);
      R(fx - (lf ? 1 : 0), 23 + Y, 4, 2, sh);
      R(fx - (lf ? 1 : 0), 24 + Y, 4, 1, shs);
      R(fx - (lf ? 1 : 0), 23 + Y, 1, 1, shade(sh, 0.25));
    }
  }
  const sw = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  if (side) {
    R(5, 12 + Y, 6, 7, tp);
    R(5, 12 + Y, 1, 7, tps);
    R(10, 12 + Y, 1, 6, tpl);
    R(5, 18 + Y, 6, 1, tps);
    if (L.ts === 'uniform') {
      R(5, 18 + Y, 6, 1, '#1a1a22');
      R(9, 14 + Y, 1, 1, '#f5c66a');
    }
    if (L.ts === 'hoodie') R(9, 13 + Y, 1, 2, '#e8e0d0');
    R(7 + sw, 13 + Y, 2, 5, tps);
    R(7 + sw, 13 + Y, 1, 5, tp);
    R(7 + sw, 18 + Y, 2, 1, sk);
  } else {
    R(4, 12 + Y, 8, 7, tp);
    R(10, 12 + Y, 2, 7, tps);
    R(4, 18 + Y, 8, 1, tps);
    R(5, 12 + Y, 1, 4, tpl);
    if (!up) {
      if (L.ts === 'hoodie') {
        R(6, 16 + Y, 4, 2, tps);
        R(6, 13 + Y, 1, 2, '#e8e0d0');
        R(9, 13 + Y, 1, 2, '#e8e0d0');
      }
      if (L.ts === 'tee') R(7, 12 + Y, 2, 1, sk);
      if (L.ts === 'jacket') {
        R(7, 12 + Y, 2, 6, L.inner || '#ddd');
        R(6, 12 + Y, 1, 6, tps);
        R(9, 12 + Y, 1, 6, tps);
      }
      if (L.ts === 'uniform') {
        R(6, 12 + Y, 1, 1, tpl);
        R(9, 12 + Y, 1, 1, tpl);
        R(7, 12 + Y, 2, 1, sk);
        R(5, 14 + Y, 2, 2, '#f5c66a');
        R(5, 14 + Y, 1, 1, '#fff2b0');
        R(4, 18 + Y, 8, 1, '#1a1a22');
        R(7, 18 + Y, 2, 1, '#c9a54a');
        R(10, 13 + Y, 1, 3, '#222');
      }
      if (L.tie) {
        R(7, 13 + Y, 2, 1, '#a02a2a');
        R(7, 14 + Y, 2, 3, '#c03a3a');
      }
      if (L.acc === 'chain') {
        R(6, 13 + Y, 4, 1, '#f0d060');
        R(7, 14 + Y, 2, 1, '#f0d060');
      }
    } else if (L.ts === 'hoodie' || L.hat === 'hood') R(5, 12 + Y, 6, 2, tps);
    const la = sw;
    R(2, 13 + Y + la, 2, 5, tp);
    R(2, 13 + Y + la, 1, 5, tps);
    R(2, 18 + Y + la, 2, 1, sk);
    R(12, 13 + Y - la, 2, 5, tps);
    R(13, 13 + Y - la, 1, 5, shade(tp, -0.35));
    R(12, 18 + Y - la, 2, 1, sks);
  }
  const hy = Y;
  if (up) {
    R(4, 3 + hy, 8, 9, sk);
    R(3, 6 + hy, 10, 4, sk);
    if (L.hat === 'hood') {
      R(3, 2 + hy, 10, 10, tp);
      R(2, 4 + hy, 1, 7, tps);
      R(13, 4 + hy, 1, 7, tps);
      R(4, 3 + hy, 6, 2, tpl);
    } else {
      R(3, 2 + hy, 10, 9, hr);
      R(2, 4 + hy, 1, 5, hr);
      R(13, 4 + hy, 1, 5, hr);
      R(4, 3 + hy, 5, 2, hrl);
      R(3, 10 + hy, 10, 1, hrs);
      if (L.style === 'long') {
        R(2, 5 + hy, 12, 8, hr);
        R(2, 12 + hy, 12, 1, hrs);
      }
      if (L.style === 'afro') {
        R(1, 0 + hy, 14, 10, hr);
        R(3, 1 + hy, 6, 2, hrl);
      }
      if (L.style === 'bun') {
        R(6, 0 + hy, 4, 3, hr);
        R(7, 0 + hy, 2, 1, hrl);
      }
      if (L.style === 'buzz') {
        R(3, 2 + hy, 10, 8, hrs);
        R(4, 3 + hy, 4, 1, hr);
      }
      if (L.style === 'mohawk') {
        R(3, 2 + hy, 10, 8, shade(sk, -0.1));
        R(6, 0 + hy, 4, 10, hr);
        R(7, 0 + hy, 1, 8, hrl);
      }
      if (L.style === 'curly') {
        R(2, 1 + hy, 12, 9, hr);
        for (const [a, b] of [
          [3, 2],
          [6, 1],
          [9, 2],
          [4, 5],
          [8, 5],
          [11, 4],
          [5, 8],
          [10, 8],
        ])
          R(a + 0, b + hy, 1, 1, hrl);
      }
      if (L.style === 'dreads') {
        R(2, 4 + hy, 12, 10, hr);
        for (let i = 0; i < 6; i++) R(3 + i * 2, 6 + hy, 1, 8, hrs);
      }
      if (L.style === 'ponytail') {
        R(7, 10 + hy, 2, 5, hr);
        R(7, 10 + hy, 1, 4, hrl);
        R(6, 10 + hy, 4, 1, '#c03a3a');
      }
      if (L.style === 'slick') {
        R(4, 3 + hy, 8, 1, hrl);
        R(5, 5 + hy, 6, 1, hrl);
      }
      if (L.hat) hatUp(R, L, hy);
    }
  } else if (side) {
    R(5, 4 + hy, 7, 8, sk);
    R(4, 6 + hy, 1, 4, sk);
    R(12, 7 + hy, 1, 2, sk);
    R(5, 11 + hy, 7, 1, sks);
    R(11, 5 + hy, 1, 6, sks);
    R(10, 8 + hy, 1, 2, DARK);
    R(10, 10 + hy, 1, 1, shade(sk, -0.35));
    R(11, 9 + hy, 1, 1, '#e8907a');
    if (L.hat === 'hood') {
      R(3, 2 + hy, 8, 3, tp);
      R(3, 4 + hy, 4, 8, tp);
      R(3, 4 + hy, 1, 8, tps);
      R(7, 4 + hy, 1, 7, tps);
      R(4, 2 + hy, 4, 1, tpl);
    } else {
      R(4, 2 + hy, 8, 3, hr);
      R(3, 3 + hy, 5, 6, hr);
      R(10, 4 + hy, 2, 1, hr);
      R(5, 2 + hy, 4, 1, hrl);
      R(3, 8 + hy, 2, 1, hrs);
      R(7, 8 + hy, 1, 1, sks);
      if (L.style === 'long') {
        R(3, 5 + hy, 4, 9, hr);
        R(3, 13 + hy, 4, 1, hrs);
      }
      if (L.style === 'afro') {
        R(2, 0 + hy, 11, 8, hr);
        R(4, 1 + hy, 4, 1, hrl);
      }
      if (L.style === 'bun') R(3, 1 + hy, 3, 3, hr);
      if (L.style === 'buzz') {
        R(4, 2 + hy, 8, 3, hrs);
        R(3, 3 + hy, 4, 5, hrs);
      }
      if (L.style === 'mohawk') {
        R(3, 3 + hy, 5, 5, shade(sk, -0.1));
        R(5, 0 + hy, 5, 3, hr);
        R(6, 0 + hy, 2, 1, hrl);
      }
      if (L.style === 'curly') {
        R(3, 1 + hy, 9, 3, hr);
        R(2, 3 + hy, 4, 6, hr);
        R(5, 1 + hy, 1, 1, hrl);
        R(8, 1 + hy, 1, 1, hrl);
        R(3, 4 + hy, 1, 1, hrl);
        R(3, 7 + hy, 1, 1, hrl);
      }
      if (L.style === 'dreads') {
        R(2, 4 + hy, 5, 10, hr);
        R(3, 6 + hy, 1, 8, hrs);
        R(5, 6 + hy, 1, 8, hrs);
      }
      if (L.style === 'ponytail') {
        R(1, 5 + hy, 3, 2, hr);
        R(1, 7 + hy, 2, 5, hr);
        R(1, 7 + hy, 1, 4, hrl);
        R(3, 5 + hy, 1, 2, '#c03a3a');
      }
      if (L.style === 'slick') {
        R(5, 2 + hy, 6, 1, hrl);
        R(3, 4 + hy, 3, 1, hrl);
      }
      if (L.hat) hatSide(R, L, hy);
    }
    beardSide(R, L, hy);
    if (L.acc === 'shades') {
      R(8, 8 + hy, 4, 2, '#1a1418');
      R(10, 8 + hy, 1, 1, '#6a8ab8');
    }
  } else {
    R(4, 4 + hy, 8, 8, sk);
    R(3, 6 + hy, 1, 4, sk);
    R(12, 6 + hy, 1, 4, sk);
    R(11, 5 + hy, 1, 7, sks);
    R(4, 11 + hy, 8, 1, sks);
    R(5, 8 + hy, 1, 2, DARK);
    R(10, 8 + hy, 1, 2, DARK);
    R(5, 8 + hy, 1, 1, '#5a4a6a');
    R(10, 8 + hy, 1, 1, '#5a4a6a');
    R(4, 10 + hy, 1, 1, '#e8907a');
    R(11, 10 + hy, 1, 1, '#d8806a');
    R(7, 10 + hy, 2, 1, shade(sk, -0.35));
    if (L.hat === 'hood') {
      R(3, 2 + hy, 10, 3, tp);
      R(2, 4 + hy, 2, 9, tp);
      R(12, 4 + hy, 2, 9, tp);
      R(4, 5 + hy, 8, 1, tps);
      R(4, 2 + hy, 6, 1, tpl);
      R(2, 4 + hy, 1, 9, tps);
      R(13, 4 + hy, 1, 9, tps);
      R(4, 5 + hy, 3, 1, hr);
    } else {
      const st = L.style;
      if (st === 'buzz') {
        R(4, 3 + hy, 8, 2, hrs);
        R(3, 4 + hy, 1, 2, hrs);
        R(12, 4 + hy, 1, 2, hrs);
        R(5, 3 + hy, 3, 1, hr);
      } else if (st === 'mohawk') {
        R(6, 0 + hy, 4, 5, hr);
        R(7, 0 + hy, 1, 4, hrl);
        R(4, 4 + hy, 2, 1, shade(sk, -0.1));
        R(10, 4 + hy, 2, 1, shade(sk, -0.1));
      } else {
        R(4, 2 + hy, 8, 2, hr);
        R(3, 3 + hy, 10, 3, hr);
        R(3, 6 + hy, 1, 2, hr);
        R(12, 6 + hy, 1, 2, hr);
        R(4, 6 + hy, 3, 1, hr);
        R(9, 6 + hy, 2, 1, hr);
        R(5, 3 + hy, 3, 1, hrl);
        R(11, 4 + hy, 1, 3, hrs);
        if (st === 'long') {
          R(2, 5 + hy, 2, 9, hr);
          R(12, 5 + hy, 2, 9, hr);
          R(2, 13 + hy, 2, 1, hrs);
          R(13, 5 + hy, 1, 9, hrs);
        }
        if (st === 'afro') {
          R(1, 0 + hy, 14, 6, hr);
          R(1, 6 + hy, 3, 4, hr);
          R(12, 6 + hy, 3, 4, hr);
          R(3, 1 + hy, 5, 1, hrl);
          R(13, 2 + hy, 1, 7, hrs);
        }
        if (st === 'bun') {
          R(6, 0 + hy, 4, 2, hr);
          R(7, 0 + hy, 2, 1, hrl);
        }
        if (st === 'curly') {
          R(2, 1 + hy, 12, 5, hr);
          R(2, 6 + hy, 2, 3, hr);
          R(12, 6 + hy, 2, 3, hr);
          for (const [a, b] of [
            [3, 2],
            [6, 1],
            [9, 1],
            [12, 3],
            [5, 4],
            [10, 4],
          ])
            R(a, b + hy, 1, 1, hrl);
        }
        if (st === 'dreads') {
          R(2, 5 + hy, 2, 9, hr);
          R(12, 5 + hy, 2, 9, hr);
          R(2, 7 + hy, 1, 7, hrs);
          R(13, 7 + hy, 1, 7, hrs);
          R(5, 2 + hy, 1, 4, hrs);
          R(8, 2 + hy, 1, 4, hrs);
        }
        if (st === 'ponytail') {
          R(12, 4 + hy, 2, 3, hr);
        }
        if (st === 'slick') {
          R(4, 2 + hy, 8, 1, hrl);
          R(5, 3 + hy, 6, 1, hrl);
          R(4, 6 + hy, 3, 1, sk);
          R(9, 6 + hy, 2, 1, sk);
        }
      }
      if (L.hat) hatDown(R, L, hy);
    }
    beardFront(R, L, hy);
    if (L.acc === 'shades') {
      R(4, 8 + hy, 8, 2, '#1a1418');
      R(7, 8 + hy, 2, 1, '#3a3040');
      R(5, 8 + hy, 1, 1, '#6a8ab8');
      R(10, 8 + hy, 1, 1, '#6a8ab8');
    }
  }
  return outline(c);
}
function beardFront(R, L, hy) {
  const b = L.beard;
  if (!b) return;
  const h = L.hair,
    hs = shade(h, -0.3);
  if (b === 'stubble') {
    const c = mixCol(L.skin, h, 0.45);
    R(4, 10 + hy, 8, 2, c);
    R(5, 10 + hy, 1, 1, L.skin);
    R(10, 10 + hy, 1, 1, L.skin);
    R(7, 10 + hy, 2, 1, shade(L.skin, -0.35));
    return;
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full') {
    R(6, 10 + hy, 4, 1, h);
    R(6, 10 + hy, 1, 1, hs);
  }
  if (b === 'goatee') {
    R(7, 11 + hy, 2, 2, h);
    R(8, 12 + hy, 1, 1, hs);
  }
  if (b === 'full') {
    R(3, 8 + hy, 1, 3, h);
    R(12, 8 + hy, 1, 3, hs);
    R(4, 10 + hy, 2, 2, h);
    R(10, 10 + hy, 2, 2, hs);
    R(4, 11 + hy, 8, 1, h);
    R(5, 12 + hy, 6, 1, hs);
    R(7, 11 + hy, 2, 1, shade(L.skin, -0.35));
  }
}
function beardSide(R, L, hy) {
  const b = L.beard;
  if (!b) return;
  const h = L.hair,
    hs = shade(h, -0.3);
  if (b === 'stubble') {
    R(6, 10 + hy, 5, 2, mixCol(L.skin, h, 0.45));
    return;
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full') R(9, 10 + hy, 3, 1, h);
  if (b === 'goatee') R(10, 11 + hy, 2, 2, h);
  if (b === 'full') {
    R(5, 9 + hy, 2, 3, h);
    R(6, 11 + hy, 6, 1, h);
    R(7, 12 + hy, 4, 1, hs);
    R(11, 10 + hy, 1, 2, h);
  }
}
function mixCol(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const A = p(a),
    B = p(b);
  return (
    '#' +
    A.map((v, i) =>
      Math.round(v + (B[i] - v) * t)
        .toString(16)
        .padStart(2, '0'),
    ).join('')
  );
}
function hatDown(R, L, hy) {
  if (L.hat === 'cap') {
    const h = L.hatc;
    R(3, 2 + hy, 10, 3, h);
    R(4, 2 + hy, 4, 1, shade(h, 0.25));
    R(3, 5 + hy, 10, 1, shade(h, -0.35));
    R(7, 3 + hy, 2, 1, '#f3ead8');
  }
  if (L.hat === 'beanie') {
    const h = L.hatc;
    R(3, 1 + hy, 10, 4, h);
    R(3, 4 + hy, 10, 2, shade(h, -0.25));
    R(7, 0 + hy, 2, 1, shade(h, 0.3));
  }
  if (L.hat === 'cop') {
    R(3, 1 + hy, 10, 4, '#1d2a4a');
    R(4, 1 + hy, 6, 1, '#2f4070');
    R(3, 5 + hy, 10, 1, '#0e1426');
    R(7, 2 + hy, 2, 2, '#f5c66a');
  }
  if (L.hat === 'bucket') {
    const h = L.hatc;
    R(4, 1 + hy, 8, 4, h);
    R(5, 1 + hy, 4, 1, shade(h, 0.25));
    R(2, 4 + hy, 12, 2, shade(h, -0.2));
    R(2, 5 + hy, 12, 1, shade(h, -0.35));
  }
}
function hatUp(R, L, hy) {
  if (L.hat === 'cap') {
    R(3, 2 + hy, 10, 4, L.hatc);
    R(5, 9 + hy, 6, 1, shade(L.hatc, -0.3));
  }
  if (L.hat === 'beanie') R(3, 1 + hy, 10, 5, L.hatc);
  if (L.hat === 'cop') R(3, 1 + hy, 10, 5, '#1d2a4a');
  if (L.hat === 'bucket') {
    R(4, 1 + hy, 8, 4, L.hatc);
    R(2, 4 + hy, 12, 3, shade(L.hatc, -0.2));
  }
}
function hatSide(R, L, hy) {
  const h = L.hat === 'cop' ? '#1d2a4a' : L.hatc;
  R(4, 1 + hy, 8, 4, h);
  R(4, 1 + hy, 4, 1, shade(h, 0.25));
  if (L.hat === 'cap') R(11, 4 + hy, 3, 1, shade(h, -0.3));
  if (L.hat === 'bucket') {
    R(2, 4 + hy, 12, 2, shade(h, -0.2));
  }
  if (L.hat === 'cop') {
    R(11, 4 + hy, 3, 1, '#0e1426');
    R(9, 2 + hy, 1, 1, '#f5c66a');
  }
}
function outline(c) {
  const g = c.getContext('2d'),
    d = g.getImageData(0, 0, c.width, c.height).data,
    [o, og] = mk(c.width + 2, c.height + 2);
  og.fillStyle = '#140c14';
  const A = (x, y) => x >= 0 && y >= 0 && x < c.width && y < c.height && d[(y * c.width + x) * 4 + 3] > 0;
  for (let y = -1; y <= c.height; y++)
    for (let x = -1; x <= c.width; x++)
      if (!A(x, y) && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1)))
        og.fillRect(x + 1, y + 1, 1, 1);
  og.drawImage(c, 1, 1);
  return o;
}
const sprCache = new Map();
function charSprite(L, dir, fr) {
  const k = (L.id || JSON.stringify(L)) + dir + fr;
  let s = sprCache.get(k);
  if (!s) {
    s = drawChar(L, dir, fr);
    sprCache.set(k, s);
  }
  return s;
}
const PLAYER = {
  id: 'player',
  skin: '#e0a982',
  hair: '#3a2a22',
  style: 'short',
  hat: 'hood',
  top: '#c8504a',
  ts: 'hoodie',
  pants: '#3d4a6b',
  shoes: '#e8e0d0',
};
const SKINS = ['#f0c8a0', '#e0a982', '#c98a6a', '#a86a48', '#8a5a3a', '#5e3a24'];
const HAIRS = ['#1a1210', '#3a2a22', '#6a3a1a', '#b8782a', '#d8b060', '#8a8a8a', '#a83a2a'];
const TOPS = [
  '#4a8a5a',
  '#8a5ab8',
  '#d9b66a',
  '#3aa89a',
  '#b8b8b8',
  '#e07a3a',
  '#5a5a6a',
  '#c04a7a',
  '#6a8ac0',
];
const PANTS = ['#2a2a3a', '#3a4a6a', '#4a3a2a', '#5a5a5a', '#2a3a2a'];
function randLook(cop) {
  if (cop)
    return {
      id: 'cop' + Math.floor(rnd() * 3),
      skin: pick(SKINS),
      hair: '#1a1210',
      style: 'short',
      hat: 'cop',
      top: '#34558f',
      ts: 'uniform',
      pants: '#1d2a4a',
      shoes: '#111',
    };
  const L = {
    skin: pick(SKINS),
    hair: pick(HAIRS),
    style: pick(['short', 'long', 'buzz', 'afro', 'bun', 'mohawk', 'short']),
    top: pick(TOPS),
    ts: pick(['tee', 'hoodie', 'jacket', 'tee']),
    inner: pick(['#e8e0d0', '#2a2a2a', '#c03a3a']),
    pants: pick(PANTS),
    shoes: pick(['#2a2a2a', '#e8e0d0', '#c03a3a', '#3a5a9a']),
  };
  const r = rnd();
  if (r < 0.25) {
    L.hat = 'cap';
    L.hatc = pick(['#c03a3a', '#2a2a2a', '#3a6aa8', '#e8c860']);
  } else if (r < 0.4) {
    L.hat = 'beanie';
    L.hatc = pick(['#4a8a5a', '#e07a3a', '#2a2a3a']);
  } else if (r < 0.5 && L.ts === 'hoodie') L.hat = 'hood';
  if (rnd() < 0.2) L.acc = 'chain';
  L.id = 'b' + Math.floor(rnd() * 1e9);
  return L;
}
