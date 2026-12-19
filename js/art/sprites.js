'use strict';
// ---------- CHARACTER SPRITES ----------
// People are 18x34 canvases in Stardew-style proportions: a 16-wide body with long legs and torso so outfits
// read, a 1px ink outline, and a spare row on top for tall hair and hats. Inner coordinates below run x 0..15,
// y -1..30 (the painter shifts them by 1 and 2). The soles sit on canvas row 32: draw a sprite at
// y - CHAR_TOP and it stands on y + 5, where its shadow is.
const DARK = '#231a2a';
const CHAR_W = 18,
  CHAR_H = 34,
  CHAR_TOP = 27,
  // Nathan is 5-8 years old: he's drawn at this size everywhere (home, outings, cutscenes) so he stands
  // about chest-high to the grown-ups
  KID_SCALE = 0.66,
  CH_INK = '#1a1220',
  CH_SHINE = '#f3ead8';
function drawChar(L, dir, fr) {
  const [c, g] = mk(CHAR_W, CHAR_H);
  const R = (x, y, w, h, col) => {
    g.fillStyle = col;
    g.fillRect(x + 1, y + 2, w, h);
  };
  const P = (x, y, col) => R(x, y, 1, 1, col);
  const K = charCols(L);
  if (dir === 'side') charSide(R, P, L, K, fr);
  else charFront(R, P, L, K, fr, dir === 'up');
  return outlineIn(c, CH_INK);
}
function charCols(L) {
  const sk = L.skin || '#e0a982',
    hr = L.hair || '#3a2a22',
    tp = L.top || '#c8504a',
    pt = L.pants || '#3d4a6b',
    sh = L.shoes || '#e8e0d0';
  return {
    sk,
    sks: shade(sk, -0.18),
    skd: shade(sk, -0.35),
    skl: shade(sk, 0.1),
    hr,
    hrs: shade(hr, -0.3),
    hrl: shade(hr, 0.28),
    brow: shade(hr, -0.2),
    tp,
    tpl: shade(tp, 0.2),
    tpd: shade(tp, -0.25),
    tpdd: shade(tp, -0.4),
    pt,
    ptl: shade(pt, 0.18),
    ptd: shade(pt, -0.3),
    sh,
    shs: shade(sh, -0.35),
    shl: shade(sh, 0.35),
  };
}
// Front (down) and back (up) share the body; the back hides the face and the shirt front.
function charFront(R, P, L, K, fr, up) {
  const ts = L.ts,
    hood = L.hat === 'hood',
    TH = L.coat ? 13 : 10;
  // legs: frame 0 stands; walking frames lift one foot (shorter, darker leg) while the other stays planted
  const leg = (x, lifted, edge, knee) => {
    const h = lifted ? 6 : 8;
    R(x, 21, 3, h, lifted ? K.ptd : K.pt);
    if (!lifted) {
      R(edge, 21, 1, h, edge === x ? K.ptl : K.ptd);
      P(knee, 25, K.ptd);
    }
    R(x, 20 + h, 3, 1, lifted ? shade(K.ptd, -0.25) : K.ptd); // hem
    const sx = x === 4 ? 3 : 9,
      sy = 21 + h;
    R(sx, sy, 4, 2, lifted ? K.shs : K.sh);
    R(sx, sy + 1, 4, 1, lifted ? shade(K.shs, -0.3) : K.shs); // sole
    if (!lifted && !up) P(sx + 1, sy, K.shl);
  };
  R(7, 21, 2, 3, K.pt);
  leg(4, fr === 2, 4, 6);
  leg(9, fr === 1, 11, 9);
  // torso
  R(3, 12, 10, TH, K.tp);
  R(3, 12, 2, TH, K.tpl);
  R(11, 12, 2, TH, K.tpd);
  // arms swing a pixel opposite each other
  const sw = fr === 1 ? -1 : fr === 2 ? 1 : 0;
  const arm = (x, dy, col, dk, skc) => {
    if (ts === 'tee') {
      R(x, 13 + dy, 2, 8, skc);
      R(x, 13 + dy, 2, 3, col);
      R(x, 15 + dy, 2, 1, dk);
    } else {
      R(x, 13 + dy, 2, 8, col);
      R(x, 20 + dy, 2, 1, dk); // cuff
    }
    R(x, 21 + dy, 2, 1, skc);
  };
  arm(1, sw, K.tp, K.tpd, K.sk);
  arm(13, -sw, K.tpd, K.tpdd, K.sks);
  if (ts === 'uniform') {
    P(1, 14 + sw, '#f5c66a');
    P(14, 14 - sw, '#c9a54a');
  }
  if (up) {
    if (ts === 'hoodie') {
      if (!hood) {
        R(5, 12, 6, 3, K.tpd); // the hood hanging down the back
        R(6, 12, 4, 1, K.tpdd);
      }
      R(3, 21, 10, 1, K.tpd);
    } else if (ts === 'jacket') {
      R(8, 13, 1, TH - 2, K.tpd); // back seam
      if (L.coat) {
        R(3, 19, 10, 1, K.tpdd);
        R(3, 24, 10, 1, K.tpd);
      }
    } else if (ts === 'uniform') R(3, 21, 10, 1, '#1a1a22');
    else R(6, 12, 4, 1, shade(K.tp, -0.35));
  } else {
    if (ts === 'hoodie') {
      R(5, 17, 6, 4, K.tpd); // kangaroo pocket
      R(5, 17, 6, 1, shade(K.tpd, -0.15));
      R(3, 21, 10, 1, K.tpd); // ribbed hem
      for (const x of [6, 9]) R(x, 13, 1, 3, CH_SHINE); // drawstrings
      if (!hood) R(5, 12, 6, 1, K.tpd);
    } else if (ts === 'jacket') {
      const inner = L.inner || '#e8e0d0';
      R(7, 12, 2, TH, inner);
      R(7, 12, 1, TH, K.tpd); // zipper edge
      if (L.tie) {
        R(6, 12, 4, 1, inner); // shirt collar
        R(7, 13, 2, 1, '#a02a2a');
        R(7, 14, 2, 4, '#c03a3a');
        P(8, 17, '#a02a2a');
      }
      R(5, 13, 2, 3, K.tpl); // lapels
      R(9, 13, 2, 3, K.tpd);
      P(10, 18, '#c9a54a');
      if (L.coat) {
        R(3, 19, 10, 1, K.tpdd); // belt
        P(8, 19, '#c9a54a');
        R(3, 24, 10, 1, K.tpd);
      }
    } else if (ts === 'uniform') {
      R(6, 12, 1, 1, K.tpl);
      R(9, 12, 1, 1, K.tpl);
      R(7, 12, 2, 1, K.sk);
      R(4, 14, 3, 1, K.tpd); // pocket flaps
      R(9, 14, 3, 1, K.tpd);
      R(4, 15, 2, 2, '#f5c66a'); // badge
      P(4, 15, '#fff2b0');
      R(8, 13, 1, 8, K.tpd); // placket
      P(8, 16, '#c9d0e0');
      P(8, 19, '#c9d0e0');
      R(11, 15, 1, 3, '#222');
      R(3, 21, 10, 1, '#1a1a22'); // belt
      R(7, 21, 2, 1, '#c9a54a');
    } else if (ts === 'tee') {
      R(6, 12, 4, 1, shade(K.tp, -0.35)); // collar
      R(5, 15, 3, 2, shade(K.tp, 0.35)); // print
    }
    if (L.tie && ts !== 'jacket') {
      R(7, 13, 2, 1, '#a02a2a');
      R(7, 14, 2, 4, '#c03a3a');
    }
    if (L.acc === 'bow') {
      R(6, 12, 1, 2, '#b02a3a');
      R(9, 12, 1, 2, '#b02a3a');
      R(7, 12, 2, 1, '#7a1a26');
    }
    if (L.acc === 'chain') {
      for (let x = 5; x <= 10; x++) P(x, x < 8 ? 12 + (x - 5) : 12 + (10 - x), '#e8c040');
      P(7, 15, '#fff2b0');
      P(8, 15, '#e8c040');
    }
  }
  // neck and head
  R(6, 10, 4, 2, K.sks);
  R(4, 2, 8, 9, K.sk);
  if (up) {
    R(4, 9, 8, 2, K.sks);
    if (hood) return hoodBack(R, K);
    hairBack(R, P, L, K);
    if (L.hat) hatBack(R, P, L);
    return;
  }
  R(4, 9, 8, 1, K.sks);
  R(11, 3, 1, 7, K.sks);
  R(5, 6, 1, 2, DARK);
  R(10, 6, 1, 2, DARK);
  P(5, 6, CH_SHINE); // catchlights
  P(10, 6, CH_SHINE);
  R(5, 5, 2, 1, K.brow);
  R(9, 5, 2, 1, K.brow);
  R(7, 9, 2, 1, K.skd);
  P(4, 8, K.skl);
  if (hood) hoodFront(R, K);
  else {
    hairFront(R, P, L, K);
    if (L.hat) hatFront(R, P, L);
  }
  beardFront(R, L, K);
  if (L.acc === 'shades') {
    R(4, 5, 8, 2, '#140c14');
    P(5, 5, '#6a8ab8');
    P(10, 5, '#6a8ab8');
    R(7, 5, 2, 1, '#3a3040');
  }
}
function hoodFront(R, K) {
  R(4, 1, 8, 3, K.hr); // a bit of fringe under the hood
  R(3, 0, 10, 3, K.tp);
  R(2, 2, 2, 9, K.tp);
  R(12, 2, 2, 9, K.tpd);
  R(4, 0, 8, 1, K.tpl);
  R(4, 3, 8, 1, K.tpd);
  R(4, 3, 2, 1, K.hr);
  R(9, 3, 2, 1, K.hr);
}
function hoodBack(R, K) {
  R(3, 0, 10, 12, K.tp);
  R(2, 2, 1, 8, K.tpd);
  R(13, 2, 1, 8, K.tpd);
  R(4, 0, 6, 2, K.tpl);
  R(8, 2, 1, 8, K.tpd); // seam
  R(4, 11, 8, 1, K.tpd);
}
function hairFront(R, P, L, K) {
  const st = L.style,
    hr = K.hr,
    hrs = K.hrs,
    hrl = K.hrl;
  if (st === 'buzz') {
    R(4, 1, 8, 2, hrs);
    R(3, 2, 1, 2, hrs);
    R(12, 2, 1, 2, hrs);
    R(5, 1, 3, 1, hr);
    return;
  }
  if (st === 'mohawk') {
    R(4, 2, 8, 1, shade(L.skin, -0.1));
    R(6, -1, 4, 4, hr);
    R(7, -1, 1, 3, hrl);
    return;
  }
  if (st === 'afro') {
    R(1, -1, 14, 5, hr);
    R(1, 4, 3, 4, hr);
    R(12, 4, 3, 4, hr);
    R(3, 0, 5, 1, hrl);
    R(13, 1, 1, 6, hrs);
    return;
  }
  if (st === 'curly') {
    R(2, 0, 12, 4, hr);
    R(2, 4, 2, 3, hr);
    R(12, 4, 2, 3, hr);
    for (const [a, b] of [
      [3, 1],
      [6, 0],
      [9, 0],
      [12, 2],
      [5, 2],
      [10, 2],
      [2, 5],
      [13, 5],
    ])
      P(a, b, hrl);
    return;
  }
  // the base cut, then extras per style
  R(4, 1, 8, 3, hr);
  R(3, 2, 1, 5, hr);
  R(12, 2, 1, 5, hr);
  R(5, 1, 4, 1, hrl);
  P(6, 4, hr);
  R(11, 2, 1, 3, hrs);
  if (st === 'long') {
    R(2, 3, 2, 10, hr);
    R(12, 3, 2, 10, hr);
    R(2, 12, 2, 1, hrs);
    R(13, 3, 1, 10, hrs);
  }
  if (st === 'bun') {
    R(6, -1, 4, 2, hr);
    R(7, -1, 2, 1, hrl);
  }
  if (st === 'dreads') {
    R(2, 3, 2, 10, hr);
    R(12, 3, 2, 10, hr);
    R(2, 5, 1, 8, hrs);
    R(13, 5, 1, 8, hrs);
    R(5, 1, 1, 3, hrs);
    R(8, 1, 1, 3, hrs);
    P(3, 12, '#e8c040');
    P(12, 12, '#e8c040');
  }
  if (st === 'ponytail') {
    R(12, 3, 2, 4, hr);
    P(13, 3, '#c03a3a');
  }
  if (st === 'slick') {
    R(4, 1, 8, 1, hrl);
    R(5, 2, 6, 1, hrl);
    P(6, 4, L.skin);
  }
}
function hairBack(R, P, L, K) {
  const st = L.style,
    hr = K.hr,
    hrs = K.hrs,
    hrl = K.hrl;
  if (st === 'buzz') {
    R(3, 1, 10, 8, hrs);
    R(4, 2, 4, 1, hr);
    return;
  }
  if (st === 'mohawk') {
    R(3, 1, 10, 8, shade(L.skin, -0.1));
    R(6, -1, 4, 10, hr);
    R(7, -1, 1, 8, hrl);
    return;
  }
  R(3, 1, 10, 8, hr);
  R(2, 3, 1, 5, hr);
  R(13, 3, 1, 5, hr);
  R(4, 2, 5, 2, hrl);
  R(3, 8, 10, 1, hrs);
  if (st === 'long') {
    R(2, 4, 12, 9, hr);
    R(2, 12, 12, 1, hrs);
    R(4, 5, 1, 6, hrl);
  }
  if (st === 'afro') {
    R(1, -1, 14, 10, hr);
    R(3, 0, 6, 2, hrl);
    R(13, 1, 1, 7, hrs);
  }
  if (st === 'bun') {
    R(6, -1, 4, 3, hr);
    R(7, -1, 2, 1, hrl);
  }
  if (st === 'curly') {
    R(2, 0, 12, 9, hr);
    for (const [a, b] of [
      [3, 1],
      [6, 0],
      [9, 1],
      [4, 4],
      [8, 4],
      [11, 3],
      [5, 7],
      [10, 7],
    ])
      P(a, b, hrl);
  }
  if (st === 'dreads') {
    R(2, 3, 12, 10, hr);
    for (let i = 0; i < 6; i++) R(3 + i * 2, 5, 1, 8, hrs);
  }
  if (st === 'ponytail') {
    R(7, 8, 2, 6, hr);
    R(7, 8, 1, 5, hrl);
    R(6, 8, 4, 1, '#c03a3a');
  }
  if (st === 'slick') {
    R(4, 2, 8, 1, hrl);
    R(5, 4, 6, 1, hrl);
  }
}
const hatCol = (L) => (L.hat === 'cop' ? '#1d2a4a' : L.hatc || '#2a2a32');
// A cap with little crown points and jewels: the Kingpin cap (L.crown) or a hat: 'crown'.
const isCrown = (L) => L.hat === 'crown' || (L.hat === 'cap' && L.crown);
function crownBits(R, P, L, side) {
  const hc = hatCol(L),
    hl = shade(hc, 0.35);
  if (side) {
    P(5, -1, hl);
    P(8, -1, hl);
    P(8, 1, '#c8504a');
    P(6, 1, '#5ac8d8');
    return;
  }
  P(4, -1, hl);
  R(7, -1, 2, 1, hl);
  P(11, -1, hl);
  P(7, 1, '#c8504a');
  P(8, 1, '#c8504a');
  P(5, 1, '#5ac8d8');
  P(10, 1, '#5ac8d8');
}
function hatFront(R, P, L) {
  const h = hatCol(L);
  if (L.hat === 'cap' || L.hat === 'crown') {
    R(3, 0, 10, 3, h);
    R(3, 0, 10, 1, shade(h, 0.3));
    R(3, 3, 11, 1, shade(h, -0.35)); // brim
    if (isCrown(L)) crownBits(R, P, L, false);
    else P(7, 1, shade(h, 0.5));
  } else if (L.hat === 'beanie') {
    R(3, 0, 10, 4, h);
    R(3, 3, 10, 1, shade(h, -0.25)); // cuff
    for (const x of [4, 6, 8, 10]) P(x, 1, shade(h, -0.12));
    R(7, -1, 2, 1, shade(h, 0.3));
  } else if (L.hat === 'cop') {
    R(3, -1, 10, 4, h);
    R(4, -1, 6, 1, '#2f4070');
    R(3, 3, 10, 1, '#0e1426');
    R(7, 0, 2, 2, '#f5c66a');
  } else if (L.hat === 'bucket') {
    R(4, -1, 8, 3, h);
    R(5, -1, 4, 1, shade(h, 0.25));
    R(4, 1, 8, 1, shade(h, -0.12)); // band
    R(2, 2, 12, 2, shade(h, -0.2));
    R(2, 3, 12, 1, shade(h, -0.35));
  }
}
function hatBack(R, P, L) {
  const h = hatCol(L);
  if (L.hat === 'cap' || L.hat === 'crown') {
    R(3, 0, 10, 4, h);
    R(3, 0, 10, 1, shade(h, 0.3));
    R(6, 3, 4, 1, shade(h, -0.35)); // snapback strap
    if (isCrown(L)) {
      P(4, -1, shade(h, 0.35));
      R(7, -1, 2, 1, shade(h, 0.35));
      P(11, -1, shade(h, 0.35));
    }
  } else if (L.hat === 'beanie') {
    R(3, -1, 10, 5, h);
    R(3, 3, 10, 1, shade(h, -0.25));
  } else if (L.hat === 'cop') R(3, -1, 10, 5, h);
  else if (L.hat === 'bucket') {
    R(4, -1, 8, 3, h);
    R(2, 2, 12, 2, shade(h, -0.2));
  }
}
function beardFront(R, L, K) {
  const b = L.beard;
  if (!b) return;
  const h = K.hr,
    hs = K.hrs;
  if (b === 'stubble') {
    R(4, 8, 8, 3, mixCol(K.sk, h, 0.45));
    R(5, 8, 1, 1, K.sk);
    R(10, 8, 1, 1, K.sk);
    R(7, 9, 2, 1, K.skd);
    return;
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full') {
    R(6, 8, 4, 1, h);
    R(6, 8, 1, 1, hs);
  }
  if (b === 'goatee') {
    R(7, 10, 2, 2, h);
    R(8, 11, 1, 1, hs);
  }
  if (b === 'full') {
    R(3, 6, 1, 4, h);
    R(12, 6, 1, 4, hs);
    R(4, 8, 2, 2, h);
    R(10, 8, 2, 2, hs);
    R(4, 10, 8, 1, h);
    R(5, 11, 6, 1, hs);
    R(7, 9, 2, 1, K.skd);
  }
}
// Side view, facing right (drawn flipped for left).
function charSide(R, P, L, K, fr) {
  const ts = L.ts,
    hood = L.hat === 'hood',
    TH = L.coat ? 13 : 10;
  if (fr === 0) {
    R(6, 21, 4, 8, K.pt);
    R(9, 21, 1, 8, K.ptd);
    R(6, 21, 1, 8, K.ptl);
    R(6, 28, 4, 1, K.ptd);
    R(6, 29, 5, 2, K.sh);
    R(6, 30, 5, 1, K.shs);
    P(9, 29, K.shl);
  } else {
    // mid-stride: the far leg is a shade darker; frames 1 and 2 swap which leg is in front
    const nearFront = fr === 1,
      bc = nearFront ? K.ptd : K.pt,
      fc = nearFront ? K.pt : K.ptd,
      bs = nearFront ? K.shs : K.sh,
      fs = nearFront ? K.sh : K.shs;
    const back = () => {
      R(6, 21, 3, 3, bc);
      R(5, 24, 3, 2, bc);
      R(4, 26, 3, 3, bc);
      R(2, 29, 4, 2, bs);
      R(2, 30, 4, 1, shade(bs, -0.3));
    };
    const front = () => {
      R(7, 21, 3, 3, fc);
      R(8, 24, 3, 2, fc);
      R(9, 26, 3, 3, fc);
      R(9, 29, 5, 2, fs);
      R(9, 30, 5, 1, shade(fs, -0.3));
      P(12, 29, shade(fs, 0.35));
    };
    if (nearFront) {
      back();
      front();
    } else {
      front();
      back();
    }
  }
  // torso
  R(5, 12, 6, TH, K.tp);
  R(5, 12, 1, TH, K.tpd);
  R(10, 12, 1, TH - 1, K.tpl);
  if (ts === 'hoodie') {
    R(5, 21, 6, 1, K.tpd);
    R(8, 17, 3, 4, K.tpd); // pocket
    R(9, 13, 1, 3, CH_SHINE); // drawstring
    if (!hood) R(4, 12, 2, 3, K.tpd); // hood bunched at the back
  } else if (ts === 'jacket') {
    R(10, 12, 1, TH, L.inner || '#e8e0d0');
    P(9, 13, K.tpl);
    P(9, 14, K.tpl);
    if (L.tie) R(10, 13, 1, 4, '#c03a3a');
    if (L.coat) {
      R(5, 19, 6, 1, K.tpdd);
      R(5, 24, 6, 1, K.tpd);
    }
  } else if (ts === 'uniform') {
    R(5, 21, 6, 1, '#1a1a22');
    P(9, 15, '#f5c66a');
    R(5, 15, 1, 3, '#222');
  } else if (ts === 'tee') R(8, 12, 3, 1, shade(K.tp, -0.35));
  if (L.acc === 'chain') {
    R(9, 12, 2, 1, '#e8c040');
    P(10, 13, '#e8c040');
    P(10, 14, '#fff2b0');
  }
  if (L.acc === 'bow') R(10, 12, 1, 2, '#b02a3a');
  // the near arm swings forward and back
  const sw = fr === 1 ? -1 : fr === 2 ? 1 : 0,
    ax = 7 + sw;
  if (ts === 'tee') {
    R(ax, 13, 2, 8, K.sk);
    R(ax, 13, 2, 3, K.tp);
    R(ax, 15, 2, 1, K.tpd);
    R(ax + 1, 16, 1, 5, K.sks);
  } else {
    R(ax, 13, 2, 8, K.tpd);
    R(ax, 13, 1, 7, K.tp);
    R(ax, 20, 2, 1, K.tpdd);
  }
  R(ax, 21, 2, 1, K.sk);
  if (ts === 'uniform') P(ax, 14, '#f5c66a');
  // head
  R(7, 10, 3, 2, K.sks);
  R(5, 2, 7, 9, K.sk);
  R(4, 4, 1, 4, K.sk);
  R(12, 6, 1, 2, K.sk); // nose
  R(5, 10, 7, 1, K.sks);
  R(11, 3, 1, 2, K.sks);
  R(10, 6, 1, 2, DARK);
  P(10, 6, CH_SHINE);
  R(10, 5, 2, 1, K.brow);
  P(10, 9, K.skd);
  P(11, 8, '#e8907a');
  if (hood) {
    R(8, 3, 3, 1, K.hr);
    R(3, 0, 8, 3, K.tp);
    R(3, 2, 5, 9, K.tp);
    R(3, 2, 1, 9, K.tpd);
    R(7, 2, 1, 9, K.tpd); // hood edge
    R(4, 0, 4, 1, K.tpl);
    R(10, 2, 1, 1, K.tpd);
  } else {
    hairSide(R, P, L, K);
    if (L.hat) hatSide(R, P, L);
  }
  beardSide(R, L, K);
  if (L.acc === 'shades') {
    R(8, 5, 4, 2, '#140c14');
    P(10, 5, '#6a8ab8');
  }
}
function hairSide(R, P, L, K) {
  const st = L.style,
    hr = K.hr,
    hrs = K.hrs,
    hrl = K.hrl;
  if (st === 'buzz') {
    R(4, 1, 7, 2, hrs);
    R(3, 2, 4, 5, hrs);
    R(5, 1, 3, 1, hr);
    R(7, 6, 1, 2, K.sks);
    return;
  }
  if (st === 'mohawk') {
    R(3, 2, 4, 5, shade(L.skin, -0.1));
    R(5, -1, 5, 3, hr);
    R(6, -1, 2, 1, hrl);
    R(7, 6, 1, 2, K.sks);
    return;
  }
  R(4, 1, 8, 3, hr);
  R(3, 2, 4, 6, hr);
  R(10, 3, 2, 1, hr);
  R(5, 1, 4, 1, hrl);
  R(3, 7, 2, 1, hrs);
  R(7, 6, 1, 2, K.sks); // ear
  if (st === 'long') {
    R(3, 4, 4, 9, hr);
    R(3, 12, 4, 1, hrs);
    R(4, 5, 1, 6, hrl);
  }
  if (st === 'afro') {
    R(2, -1, 11, 7, hr);
    R(4, 0, 4, 1, hrl);
    R(2, 6, 4, 2, hr);
  }
  if (st === 'bun') {
    R(2, -1, 3, 3, hr);
    P(3, -1, hrl);
  }
  if (st === 'curly') {
    R(3, 0, 9, 3, hr);
    R(2, 2, 4, 6, hr);
    for (const [a, b] of [
      [5, 0],
      [8, 0],
      [3, 3],
      [3, 6],
      [10, 2],
    ])
      P(a, b, hrl);
  }
  if (st === 'dreads') {
    R(2, 3, 5, 10, hr);
    R(3, 5, 1, 8, hrs);
    R(5, 5, 1, 8, hrs);
    P(4, 12, '#e8c040');
  }
  if (st === 'ponytail') {
    R(1, 3, 3, 2, hr);
    R(1, 5, 2, 6, hr);
    R(1, 5, 1, 5, hrl);
    R(3, 3, 1, 2, '#c03a3a');
  }
  if (st === 'slick') {
    R(5, 1, 6, 1, hrl);
    R(3, 3, 3, 1, hrl);
  }
}
function hatSide(R, P, L) {
  const h = hatCol(L);
  if (L.hat === 'cap' || L.hat === 'crown') {
    R(4, 0, 8, 4, h);
    R(5, 0, 4, 1, shade(h, 0.3));
    R(11, 3, 3, 1, shade(h, -0.35)); // brim
    if (isCrown(L)) crownBits(R, P, L, true);
  } else if (L.hat === 'beanie') {
    R(4, -1, 8, 5, h);
    R(4, 3, 8, 1, shade(h, -0.25));
    R(6, -1, 2, 1, shade(h, 0.3));
  } else if (L.hat === 'cop') {
    R(4, -1, 8, 4, h);
    R(4, -1, 4, 1, '#2f4070');
    R(11, 3, 3, 1, '#0e1426');
    P(9, 0, '#f5c66a');
  } else if (L.hat === 'bucket') {
    R(4, -1, 8, 3, h);
    R(5, -1, 4, 1, shade(h, 0.25));
    R(2, 2, 12, 2, shade(h, -0.2));
  }
}
function beardSide(R, L, K) {
  const b = L.beard;
  if (!b) return;
  const h = K.hr,
    hs = K.hrs;
  if (b === 'stubble') {
    R(6, 8, 5, 3, mixCol(K.sk, h, 0.45));
    R(10, 9, 1, 1, K.skd);
    return;
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full') R(9, 8, 3, 1, h);
  if (b === 'goatee') R(10, 10, 2, 2, h);
  if (b === 'full') {
    R(5, 7, 2, 3, h);
    R(6, 10, 6, 1, h);
    R(7, 11, 4, 1, hs);
    R(11, 9, 1, 2, h);
  }
}
// 1px outline inside the canvas (the sprite leaves a free pixel on every side for it).
function outlineIn(c, col) {
  const w = c.width,
    h = c.height,
    d = c.getContext('2d').getImageData(0, 0, w, h).data,
    [o, og] = mk(w, h);
  const A = (x, y) => x >= 0 && y >= 0 && x < w && y < h && d[(y * w + x) * 4 + 3] > 0;
  og.fillStyle = col;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (!A(x, y) && (A(x - 1, y) || A(x + 1, y) || A(x, y - 1) || A(x, y + 1))) og.fillRect(x, y, 1, 1);
  og.drawImage(c, 0, 0);
  return o;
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
