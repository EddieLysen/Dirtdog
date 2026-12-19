'use strict';
// ---------- FIGHTERS: neon comic-noir boxers for the fights (js/systems/punchout.js) ----------
// Drawn with canvas paths at full resolution (the fight canvas is 960x540): thick ink, a hard cel shadow
// with comic halftone dots, and magenta/cyan rim light from the arena's neon. Every fighter is built from an
// NPC "look" (skin, hair, clothes), so anybody in town can step up. A look's `fx` adds fight-only extras:
//   bare (no shirt), gloves (colour), band (headband colour), scar, tooth (gold), fem (a woman's build).
const FT_INK = '#120d18';
const FT_RIM = '#ff4fd8',
  FT_RIM2 = '#3fe0ff';
// Body shapes per fighting style, in fight pixels around the waist:
// sw shoulder half-width, ht torso height, ua/fa/wr upper arm, forearm and wrist radius, up/lo arm lengths,
// hs head scale, jaw width, fist/glove radius.
const FT_BUILD = {
  swinger: { sw: 118, ht: 250, ua: 33, fa: 24, wr: 19, up: 94, lo: 90, hs: 1.08, jaw: 1, fr: 44 },
  slasher: {
    sw: 100,
    ht: 262,
    ua: 27,
    fa: 20,
    wr: 16,
    up: 100,
    lo: 96,
    hs: 1.02,
    jaw: 0.86,
    fr: 40,
    knife: true,
  },
  bruiser: {
    sw: 160,
    ht: 238,
    ua: 46,
    fa: 33,
    wr: 27,
    up: 92,
    lo: 88,
    hs: 0.96,
    jaw: 1.22,
    fr: 54,
    neck: 1.5,
  },
  boxer: {
    sw: 132,
    ht: 250,
    ua: 38,
    fa: 27,
    wr: 22,
    up: 96,
    lo: 92,
    hs: 1.0,
    jaw: 1.05,
    fr: 50,
    bare: true,
    gloves: '#d23a3a',
  },
  dirty: {
    sw: 112,
    ht: 248,
    ua: 31,
    fa: 23,
    wr: 19,
    up: 94,
    lo: 90,
    hs: 1.08,
    jaw: 0.94,
    fr: 42,
    bandana: true,
  },
  nicky: {
    sw: 168,
    ht: 246,
    ua: 47,
    fa: 34,
    wr: 28,
    up: 92,
    lo: 88,
    hs: 1.2,
    jaw: 1.25,
    fr: 55,
    belly: true,
  },
};
// ----- colour -----
const ftHex = (c) => {
  c = String(c || '#888888').replace('#', '');
  if (c.length === 3) c = c[0] + c[0] + c[1] + c[1] + c[2] + c[2];
  return [0, 2, 4].map((i) => parseInt(c.substr(i, 2), 16) || 0);
};
const ftRgb = (a) =>
  '#' +
  a
    .map((v) =>
      Math.max(0, Math.min(255, Math.round(v)))
        .toString(16)
        .padStart(2, '0'),
    )
    .join('');
const ftMix = (a, b, t) => {
  const A = ftHex(a),
    B = ftHex(b);
  return ftRgb(A.map((v, i) => v + (B[i] - v) * t));
};
// The arena light pushes every colour a little toward night blue; shadows drop most of the way.
const ftBase = (c) => ftMix(c, '#2a2050', 0.24);
const ftShade = (c) => ftMix(c, '#0a0418', 0.58);
let FT_DOTS = null;
function ftDots(g) {
  if (FT_DOTS) return FT_DOTS;
  const c = document.createElement('canvas');
  c.width = c.height = 6;
  const x = c.getContext('2d');
  x.fillStyle = 'rgba(10,4,20,0.45)';
  x.beginPath();
  x.arc(1.5, 1.5, 1.25, 0, 7);
  x.arc(4.5, 4.5, 1.25, 0, 7);
  x.fill();
  FT_DOTS = g.createPattern(c, 'repeat');
  return FT_DOTS;
}
// ----- the painter: one closed shape in the house style -----
// shape() builds the path. o.sx/o.sy push the lit area toward the light (up-left) so the shadow sits
// down-right; o.rx is the rim width; o.lw the ink width; o.flat skips the shadow; o.norim skips rims.
let FT_WHITE = 0;
function ftPaint(g, col, shape, o = {}) {
  const lw = o.lw || 6,
    sx = o.sx ?? 10,
    sy = o.sy ?? 7,
    rx = o.rx ?? 3;
  const base = ftBase(col);
  g.save();
  shape();
  g.fillStyle = base;
  g.fill();
  if (!o.flat) {
    g.save();
    shape();
    g.clip();
    g.fillStyle = ftShade(base);
    g.fillRect(-4000, -4000, 8000, 8000);
    g.fillStyle = ftDots(g);
    g.fillRect(-4000, -4000, 8000, 8000);
    g.translate(-sx, -sy);
    shape();
    g.fillStyle = base;
    g.fill();
    g.restore();
  }
  if (!o.norim) {
    g.save();
    shape();
    g.clip();
    g.translate(rx, 0);
    shape();
    g.lineWidth = rx * 2;
    g.strokeStyle = FT_RIM;
    g.globalAlpha = 0.9;
    g.stroke();
    g.translate(-rx * 2, 0);
    shape();
    g.strokeStyle = FT_RIM2;
    g.globalAlpha = 0.8;
    g.stroke();
    g.restore();
  }
  if (FT_WHITE > 0) {
    shape();
    g.fillStyle = `rgba(255,255,255,${Math.min(0.3, FT_WHITE)})`;
    g.fill();
  }
  shape();
  g.lineWidth = lw;
  g.strokeStyle = FT_INK;
  g.lineJoin = g.lineCap = 'round';
  g.stroke();
  g.restore();
}
function ftLine(g, pts, lw, col, alpha = 1) {
  g.save();
  g.globalAlpha = alpha;
  g.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) g.moveTo(p[0], p[1]);
    else if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else g.lineTo(p[0], p[1]);
  });
  g.lineWidth = lw;
  g.strokeStyle = col;
  g.lineCap = g.lineJoin = 'round';
  g.stroke();
  g.restore();
}
// A limb from a (radius ra) to b (radius rb), swelling toward one side like a muscle.
function ftLimb(g, ax, ay, ra, bx, by, rb, bulge, side) {
  const dx = bx - ax,
    dy = by - ay,
    d = Math.hypot(dx, dy) || 1,
    nx = -dy / d,
    ny = dx / d,
    ang = Math.atan2(dy, dx);
  const m = (t, s, r) => [ax + dx * t + nx * r * s, ay + dy * t + ny * r * s];
  const r1 = (ra + rb) / 2 + bulge,
    r2 = (ra + rb) / 2 + bulge * 0.35;
  const p1 = m(0.45, 1, side > 0 ? r1 : r2),
    p2 = m(0.45, -1, side > 0 ? r2 : r1);
  const a1 = m(0, -1, ra),
    b1 = m(1, -1, rb),
    a2 = m(0, 1, ra);
  g.beginPath();
  g.moveTo(a1[0], a1[1]);
  g.bezierCurveTo(p2[0] - dx * 0.25, p2[1] - dy * 0.25, p2[0] + dx * 0.25, p2[1] + dy * 0.25, b1[0], b1[1]);
  g.arc(bx, by, rb, ang - Math.PI / 2, ang + Math.PI / 2, false);
  g.bezierCurveTo(p1[0] + dx * 0.25, p1[1] + dy * 0.25, p1[0] - dx * 0.25, p1[1] - dy * 0.25, a2[0], a2[1]);
  g.arc(ax, ay, ra, ang + Math.PI / 2, ang + Math.PI * 1.5, false);
  g.closePath();
}
// Elbow for a two-bone arm. bend +1/-1 picks which way the elbow points.
function ftElbow(sx, sy, fx, fy, up, lo, bend) {
  const dx = fx - sx,
    dy = fy - sy,
    d = Math.hypot(dx, dy) || 1,
    dd = Math.min(d, up + lo - 1),
    a = Math.acos(Math.max(-1, Math.min(1, (up * up + dd * dd - lo * lo) / (2 * up * dd)))),
    ea = Math.atan2(dy, dx) + a * bend;
  return [sx + Math.cos(ea) * up, sy + Math.sin(ea) * up, sx + (dx * dd) / d, sy + (dy * dd) / d];
}
// ----- gloves, fists, knife -----
function ftGlove(g, x, y, r, ang, col, glow = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  if (glow > 0) {
    const gr = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.4);
    gr.addColorStop(0, `rgba(255,60,90,${0.8 * glow})`);
    gr.addColorStop(1, 'rgba(255,60,90,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, r * 2.4, 0, 7);
    g.fill();
  }
  const c = glow > 0 ? ftMix(col, '#ff3a5a', 0.5 * glow) : col,
    lw = Math.max(3, r * 0.11);
  ftPaint(
    g,
    c,
    () => {
      g.beginPath();
      g.moveTo(-r * 0.9, r * 0.55);
      g.bezierCurveTo(-r * 1.25, -r * 0.2, -r * 0.8, -r * 1.15, 0, -r * 1.12);
      g.bezierCurveTo(r * 0.95, -r * 1.12, r * 1.2, -r * 0.3, r * 1.02, r * 0.35);
      g.bezierCurveTo(r * 0.9, r * 0.9, r * 0.4, r * 1.05, 0, r * 1.02);
      g.bezierCurveTo(-r * 0.45, r * 1.02, -r * 0.75, r * 0.85, -r * 0.9, r * 0.55);
      g.closePath();
    },
    { sx: r * 0.25, sy: r * 0.3, rx: r * 0.06, lw },
  );
  ftPaint(
    g,
    c,
    () => {
      g.beginPath();
      g.ellipse(-r * 0.78, r * 0.05, r * 0.36, r * 0.62, 0.35, 0, 7);
    },
    { sx: r * 0.12, sy: r * 0.15, rx: r * 0.05, lw },
  );
  ftPaint(
    g,
    '#f4efe6',
    () => {
      g.beginPath();
      g.roundRect(-r * 0.7, r * 0.82, r * 1.4, r * 0.62, r * 0.18);
    },
    { sx: r * 0.12, sy: r * 0.15, rx: r * 0.05, lw },
  );
  ftLine(
    g,
    [
      [-r * 0.5, r * 1.13],
      [r * 0.5, r * 1.13],
    ],
    lw * 0.6,
    c,
  );
  g.fillStyle = 'rgba(255,255,255,0.85)';
  g.beginPath();
  g.ellipse(-r * 0.35, -r * 0.7, r * 0.3, r * 0.09, -0.5, 0, 7);
  g.fill();
  g.restore();
}
function ftFist(g, x, y, r, ang, skin, knife, glow = 0) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  if (glow > 0) {
    const gr = g.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.4);
    gr.addColorStop(0, `rgba(255,60,90,${0.8 * glow})`);
    gr.addColorStop(1, 'rgba(255,60,90,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(0, 0, r * 2.4, 0, 7);
    g.fill();
  }
  if (knife) {
    ftPaint(
      g,
      '#dfe6f0',
      () => {
        g.beginPath();
        g.moveTo(-r * 0.2, -r * 0.6);
        g.quadraticCurveTo(-r * 0.25, -r * 2.2, r * 0.2, -r * 2.9);
        g.quadraticCurveTo(r * 0.5, -r * 1.8, r * 0.35, -r * 0.6);
        g.closePath();
      },
      { sx: r * 0.1, sy: 0, rx: r * 0.06, lw: 4 },
    );
  }
  const c = glow > 0 ? ftMix(skin, '#ff3a5a', 0.45 * glow) : skin;
  ftPaint(
    g,
    c,
    () => {
      g.beginPath();
      g.roundRect(-r * 0.85, -r * 0.8, r * 1.7, r * 1.55, r * 0.55);
    },
    { sx: r * 0.2, sy: r * 0.25, rx: r * 0.06, lw: 5 },
  );
  for (const k of [-0.42, 0, 0.42])
    ftLine(
      g,
      [
        [k * r, -r * 0.72],
        [k * r, -r * 0.25],
      ],
      3,
      FT_INK,
      0.7,
    );
  ftPaint(
    g,
    c,
    () => {
      g.beginPath();
      g.ellipse(-r * 0.82, -r * 0.05, r * 0.3, r * 0.48, 0.3, 0, 7);
    },
    { sx: r * 0.1, sy: r * 0.12, rx: r * 0.05, lw: 4 },
  );
  g.restore();
}
// ----- hair, hats, beards -----
function ftHairBack(g, L, X) {
  const st = L.style || 'short',
    hc = L.hair || '#2a1a14';
  if (L.hat === 'hood') {
    ftPaint(
      g,
      L.top || '#3a3a4a',
      () => {
        g.beginPath();
        g.ellipse(0, -2, 82, 92, 0, 0, 7);
      },
      { sx: 8, sy: 8 },
    );
    return;
  }
  if (st === 'afro' || st === 'curly') {
    const R = st === 'afro' ? 98 : 80;
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        for (let i = 0; i <= 20; i++) {
          const a = (i / 20) * Math.PI * 2,
            r = R + (i % 2 ? 7 : -3);
          g.lineTo(Math.cos(a) * r, -18 + Math.sin(a) * r * 0.92);
        }
        g.closePath();
      },
      { sx: 8, sy: 10 },
    );
  }
  if (st === 'long' || st === 'dreads' || (X.fem && st !== 'bun' && st !== 'buzz')) {
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-64, -30);
        g.quadraticCurveTo(-80, 60, -58, 120);
        g.lineTo(58, 120);
        g.quadraticCurveTo(80, 60, 64, -30);
        g.closePath();
      },
      { sx: 8, sy: 6 },
    );
    if (st === 'dreads')
      for (let i = -3; i <= 3; i++)
        ftLine(
          g,
          [
            [i * 17, 10],
            [i * 18, 112],
          ],
          4,
          FT_INK,
          0.6,
        );
  }
  if (st === 'ponytail')
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.ellipse(56, 30, 18, 52, -0.4, 0, 7);
      },
      { sx: 6, sy: 6 },
    );
  if (st === 'bun')
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.arc(0, -98, 30, 0, 7);
      },
      { sx: 6, sy: 8 },
    );
}
function ftHairFront(g, L, X) {
  const st = L.style || 'short',
    hc = L.hair || '#2a1a14';
  if (L.hat === 'hood') return;
  if (st === 'bald') return;
  if (st === 'buzz') {
    g.save();
    ftHeadPath(g, 1);
    g.clip();
    g.fillStyle = ftMix(ftBase(L.skin || '#c98c62'), hc, 0.55);
    g.beginPath();
    g.moveTo(-70, -10);
    g.bezierCurveTo(-70, -100, 70, -100, 70, -10);
    g.quadraticCurveTo(40, -48, 0, -50);
    g.quadraticCurveTo(-40, -48, -70, -10);
    g.fill();
    g.restore();
    return;
  }
  if (st === 'mohawk') {
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-16, -66);
        for (let i = 0; i < 6; i++) {
          const x = -16 + i * 6.4;
          g.lineTo(x - 6, -112 - (i % 2) * 10 - Math.sin(i) * 6);
          g.lineTo(x + 3, -70);
        }
        g.lineTo(18, -66);
        g.closePath();
      },
      { sx: 4, sy: 6 },
    );
    g.save();
    ftHeadPath(g, 1);
    g.clip();
    g.fillStyle = 'rgba(30,20,30,0.25)';
    g.fillRect(-70, -80, 140, 60);
    g.restore();
    return;
  }
  if (st === 'afro' || st === 'curly') {
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-64, -6);
        for (let i = 0; i <= 10; i++) {
          const a = Math.PI + (i / 10) * Math.PI;
          g.lineTo(Math.cos(a) * 66, -26 + Math.sin(a) * 58 + (i % 2 ? 10 : 0));
        }
        g.lineTo(64, -6);
        g.quadraticCurveTo(30, -40, 0, -36);
        g.quadraticCurveTo(-30, -40, -64, -6);
        g.closePath();
      },
      { sx: 6, sy: 8 },
    );
    return;
  }
  const slick = st === 'slick' || st === 'ponytail' || st === 'bun';
  ftPaint(
    g,
    hc,
    () => {
      g.beginPath();
      g.moveTo(-62, -2);
      g.bezierCurveTo(-70, -60, -30, -96, 10, -92);
      g.bezierCurveTo(52, -90, 74, -56, 62, -6);
      if (slick) {
        g.quadraticCurveTo(54, -40, 30, -50);
        g.quadraticCurveTo(0, -56, -30, -50);
        g.quadraticCurveTo(-54, -40, -62, -2);
      } else {
        g.quadraticCurveTo(56, -34, 40, -46);
        g.quadraticCurveTo(10, -30, -24, -48);
        g.quadraticCurveTo(-46, -38, -50, -4);
      }
      g.closePath();
    },
    { sx: 6, sy: 10 },
  );
  ftLine(
    g,
    [
      [-20, -74],
      [10, -62, 40, -72],
    ],
    3,
    ftShade(hc),
    0.8,
  );
  if (X.fem || st === 'long' || st === 'dreads')
    for (const s of [-1, 1])
      ftPaint(
        g,
        hc,
        () => {
          g.beginPath();
          g.moveTo(s * 60, -10);
          g.quadraticCurveTo(s * 72, 40, s * 60, 80);
          g.lineTo(s * 50, 78);
          g.quadraticCurveTo(s * 58, 30, s * 50, -6);
          g.closePath();
        },
        { sx: 4, sy: 4 },
      );
}
function ftHat(g, L) {
  const hc = L.hatc || '#2a2a32';
  if (L.hat === 'cap' || L.hat === 'cop') {
    const c = L.hat === 'cop' ? '#1d2a4a' : hc;
    ftPaint(
      g,
      c,
      () => {
        g.beginPath();
        g.moveTo(-64, -40);
        g.bezierCurveTo(-66, -104, 66, -104, 64, -40);
        g.closePath();
      },
      { sx: 6, sy: 8 },
    );
    ftPaint(
      g,
      ftShade(c),
      () => {
        g.beginPath();
        g.moveTo(-70, -40);
        g.quadraticCurveTo(0, -22, 70, -40);
        g.quadraticCurveTo(0, -56, -70, -40);
        g.closePath();
      },
      { flat: true },
    );
    if (L.hat === 'cop') {
      g.fillStyle = '#e8c860';
      g.beginPath();
      g.arc(0, -66, 8, 0, 7);
      g.fill();
    }
  } else if (L.hat === 'beanie') {
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-64, -34);
        g.bezierCurveTo(-68, -112, 68, -112, 64, -34);
        g.closePath();
      },
      { sx: 6, sy: 8 },
    );
    ftPaint(
      g,
      ftMix(hc, '#000', 0.15),
      () => {
        g.beginPath();
        g.roundRect(-66, -46, 132, 22, 8);
      },
      { sx: 4, sy: 4 },
    );
  } else if (L.hat === 'hood') {
    ftPaint(
      g,
      L.top || '#3a3a4a',
      () => {
        g.beginPath();
        g.moveTo(-76, 40);
        g.bezierCurveTo(-90, -110, 90, -110, 76, 40);
        g.quadraticCurveTo(60, -50, 0, -66);
        g.quadraticCurveTo(-60, -50, -76, 40);
        g.closePath();
      },
      { sx: 8, sy: 8 },
    );
  }
}
function ftBeard(g, L) {
  const b = L.beard,
    hc = L.hair || '#2a1a14';
  if (!b) return;
  if (b === 'stubble' || b === 'full') {
    g.save();
    ftHeadPath(g, 1);
    g.clip();
    g.fillStyle = b === 'full' ? ftBase(hc) : 'rgba(40,24,30,0.22)';
    g.beginPath();
    g.moveTo(-62, 10);
    g.quadraticCurveTo(-50, 96, 0, 96);
    g.quadraticCurveTo(50, 96, 62, 10);
    g.quadraticCurveTo(40, 40, 22, 34);
    g.lineTo(-22, 34);
    g.quadraticCurveTo(-40, 40, -62, 10);
    g.fill();
    g.restore();
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full')
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-28, 40);
        g.quadraticCurveTo(0, 26, 28, 40);
        g.quadraticCurveTo(14, 46, 0, 40);
        g.quadraticCurveTo(-14, 46, -28, 40);
        g.closePath();
      },
      { flat: true, lw: 4 },
    );
  if (b === 'goatee')
    ftPaint(
      g,
      hc,
      () => {
        g.beginPath();
        g.moveTo(-14, 62);
        g.quadraticCurveTo(0, 96, 14, 62);
        g.closePath();
      },
      { flat: true, lw: 4 },
    );
}
// The head outline: cranium, cheekbones, jaw and chin. jaw > 1 is wider and squarer.
function ftHeadPath(g, jaw = 1, fem) {
  const j = jaw,
    c = fem ? 0.85 : 1;
  g.beginPath();
  g.moveTo(0, -74);
  g.bezierCurveTo(40, -74, 62, -46, 60, -8);
  g.bezierCurveTo(60 * j, 22, 56 * j * c, 42, 40 * j * c, 58);
  g.quadraticCurveTo(22 * j * c, 74, 0, 76 * (fem ? 0.96 : 1));
  g.quadraticCurveTo(-22 * j * c, 74, -40 * j * c, 58);
  g.bezierCurveTo(-56 * j * c, 42, -60 * j, 22, -60, -8);
  g.bezierCurveTo(-62, -46, -40, -74, 0, -74);
  g.closePath();
}
// ----- the face -----
function ftFace(g, L, X, face, t, hurt, jaw) {
  const sk = L.skin || '#c98c62',
    hc = L.hair || '#2a1a14';
  const brow =
    face === 'angry' || face === 'snarl' ? 0.36 : face === 'hurt' ? -0.3 : face === 'dizzy' ? -0.15 : 0.12;
  const browY = face === 'hurt' ? -20 : face === 'dizzy' ? -22 : -14;
  for (const s of [-1, 1]) {
    g.save();
    g.translate(s * 24, browY);
    g.rotate(brow * s);
    g.fillStyle = ftShade(hc);
    g.beginPath();
    g.roundRect(-17, X.fem ? -3 : -5, 34, X.fem ? 6 : 10, 5);
    g.fill();
    g.restore();
  }
  for (const s of [-1, 1]) {
    const ex = s * 24,
      ey = -1;
    g.strokeStyle = FT_INK;
    g.lineCap = 'round';
    if (face === 'ko') {
      g.lineWidth = 4;
      for (const k of [-1, 1]) {
        g.beginPath();
        g.moveTo(ex - 8, ey - 8 * k);
        g.lineTo(ex + 8, ey + 8 * k);
        g.stroke();
      }
      continue;
    }
    if (face === 'dizzy') {
      g.lineWidth = 3.2;
      g.beginPath();
      for (let a = 0; a < 12; a += 0.35) {
        const r = a * 0.95;
        g.lineTo(ex + Math.cos(a + s + t * 8) * r, ey + Math.sin(a + s + t * 8) * r);
      }
      g.stroke();
      continue;
    }
    if (face === 'hurt' || face === 'yawn') {
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(ex - 10 * s, ey - 6);
      g.lineTo(ex + 6 * s, ey);
      g.lineTo(ex - 10 * s, ey + 6);
      if (face === 'yawn') {
        g.moveTo(ex - 11, ey + 1);
        g.quadraticCurveTo(ex, ey + 6, ex + 11, ey + 1);
      }
      g.stroke();
      continue;
    }
    const lid = face === 'sleepy' ? 0.45 : face === 'snarl' ? 0.75 : 1;
    g.fillStyle = '#fff';
    g.beginPath();
    g.ellipse(ex, ey, 12, 9 * lid, 0, 0, 7);
    g.fill();
    g.lineWidth = 2.6;
    g.stroke();
    g.fillStyle = FT_INK;
    g.beginPath();
    g.arc(ex - s * 2, ey + 1, 5.2 * Math.min(1, lid + 0.2), 0, 7);
    g.fill();
    g.fillStyle = '#fff';
    g.beginPath();
    g.arc(ex - s * 2 - 1.6, ey - 1, 1.6, 0, 7);
    g.fill();
    g.fillStyle = ftShade(ftBase(sk));
    g.beginPath();
    g.ellipse(ex, ey - 8 * lid, 13, 4, 0, 0, Math.PI, true);
    g.fill();
    if (X.fem)
      ftLine(
        g,
        [
          [ex + s * 10, ey - 6],
          [ex + s * 16, ey - 10],
        ],
        2.5,
        FT_INK,
      );
  }
  // nose: a bigger, flatter one on the brawlers
  const nw = jaw > 1.1 ? 1.25 : 1;
  ftPaint(
    g,
    ftMix(sk, '#000', 0.06),
    () => {
      g.beginPath();
      g.moveTo(-4, 0);
      g.quadraticCurveTo(-10 * nw, 24, -14 * nw, 28);
      g.quadraticCurveTo(0, 38, 14 * nw, 28);
      g.quadraticCurveTo(6, 20, 6, 2);
      g.closePath();
    },
    { sx: 6, sy: 4, lw: 3.5, norim: true },
  );
  if (hurt > 0) {
    // a shiner and a cut that grow as he takes damage
    g.fillStyle = `rgba(110,40,120,${0.25 * hurt})`;
    g.beginPath();
    g.ellipse(26, 2, 18, 14, 0, 0, 7);
    g.fill();
    if (hurt > 1)
      ftLine(
        g,
        [
          [-36, -24],
          [-28, -10],
        ],
        3,
        '#d0304a',
        0.9,
      );
  }
  if (X.scar) {
    ftLine(
      g,
      [
        [-40, -30],
        [-26, 12],
      ],
      3,
      '#c86a5a',
      0.9,
    );
    ftLine(
      g,
      [
        [-38, -18],
        [-30, -20],
      ],
      2.2,
      '#c86a5a',
      0.9,
    );
    ftLine(
      g,
      [
        [-35, -4],
        [-27, -6],
      ],
      2.2,
      '#c86a5a',
      0.9,
    );
  }
  const lip = X.fem ? '#9a2a4a' : '#5a1a26';
  if (face === 'dizzy' || face === 'ko' || face === 'hurt') {
    ftPaint(
      g,
      '#5a1a26',
      () => {
        g.beginPath();
        g.ellipse(4, 50, face === 'hurt' ? 18 : 12, face === 'hurt' ? 10 : 15, 0.15, 0, 7);
      },
      { flat: true, lw: 3.5, norim: true },
    );
    if (face !== 'hurt') {
      g.fillStyle = '#ff7a9a';
      g.beginPath();
      g.ellipse(8, 58, 7, 6, 0, 0, 7);
      g.fill();
    } else {
      g.fillStyle = '#fff';
      g.fillRect(-10, 44, 26, 4);
    }
  } else if (face === 'yawn') {
    ftPaint(
      g,
      '#5a1a26',
      () => {
        g.beginPath();
        g.ellipse(0, 52, 22, 20, 0, 0, 7);
      },
      { flat: true, lw: 3.5, norim: true },
    );
  } else if (face === 'grin') {
    ftPaint(
      g,
      '#fff',
      () => {
        g.beginPath();
        g.moveTo(-28, 42);
        g.quadraticCurveTo(0, 70, 28, 42);
        g.closePath();
      },
      { flat: true, lw: 3.5, norim: true },
    );
    ftLine(
      g,
      [
        [-24, 46],
        [0, 52, 24, 46],
      ],
      2,
      FT_INK,
      0.6,
    );
    if (X.tooth) {
      g.fillStyle = '#ffd24a';
      g.fillRect(6, 44, 7, 7);
    }
  } else {
    const open = face === 'snarl' || face === 'angry';
    ftPaint(
      g,
      lip,
      () => {
        g.beginPath();
        g.moveTo(-26, 46);
        g.quadraticCurveTo(0, open ? 64 : 52, 26, 44);
        g.quadraticCurveTo(0, open ? 40 : 46, -26, 46);
        g.closePath();
      },
      { flat: true, lw: 3.5, norim: true },
    );
    if (open) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(-22, 46);
      g.quadraticCurveTo(0, 54, 22, 45);
      g.quadraticCurveTo(0, 47, -22, 46);
      g.fill();
      if (X.tooth) {
        g.fillStyle = '#ffd24a';
        g.fillRect(6, 45, 6, 4);
      }
    }
  }
  if (face === 'sleepy' || face === 'yawn') {
    g.fillStyle = 'rgba(190,230,255,0.85)';
    g.beginPath();
    g.arc(46, 30, 6, 0, 7);
    g.fill();
  }
}
function ftHead(g, x, y, s, tilt, L, X, B, face, t, hurt) {
  const sk = L.skin || '#c98c62';
  g.save();
  g.translate(x, y);
  g.rotate(tilt);
  g.scale(s, s);
  ftHairBack(g, L, X);
  for (const k of [-1, 1])
    ftPaint(
      g,
      sk,
      () => {
        g.beginPath();
        g.ellipse(k * 58, 8, 14, 20, k * 0.2, 0, 7);
      },
      { sx: 5, sy: 4 },
    );
  ftPaint(g, sk, () => ftHeadPath(g, B.jaw, X.fem), { sx: 16, sy: 8 });
  ftBeard(g, L);
  ftHairFront(g, L, X);
  if (X.band || B.bandana) {
    const bc = X.band || '#c03a3a';
    ftPaint(
      g,
      bc,
      () => {
        g.beginPath();
        g.moveTo(-63, -40);
        g.quadraticCurveTo(0, -60, 63, -40);
        g.lineTo(62, -24);
        g.quadraticCurveTo(0, -44, -62, -24);
        g.closePath();
      },
      { sx: 3, sy: 4, lw: 4 },
    );
    if (B.bandana)
      ftPaint(
        g,
        bc,
        () => {
          g.beginPath();
          g.moveTo(60, -34);
          g.lineTo(86, -20);
          g.lineTo(78, -6);
          g.closePath();
        },
        { lw: 4 },
      );
  }
  ftHat(g, L);
  ftFace(g, L, X, face, t, hurt, B.jaw);
  g.restore();
}
// ----- the opponent, facing you -----
// o: x, y (waist on screen), sc, L (look), kind (build), lean, crouch, tilt, rot, drop (all in fight px),
// lx, ly, rx, ry: fists relative to the waist; face; hurt 0-2; glowL/glowR; bigL/bigR; white; t.
function drawFighter(g, o) {
  const L = o.L || {},
    X = L.fx || {},
    B = { ...(FT_BUILD[o.kind] || FT_BUILD.swinger) },
    sc = o.sc || 1;
  if (X.bare) B.bare = true;
  if (X.gloves) B.gloves = X.gloves;
  if (X.fem) ((B.sw *= 0.86), (B.ua *= 0.86), (B.fa *= 0.88));
  const uniform = L.ts === 'uniform';
  const bare = !!B.bare && !uniform,
    sk = L.skin || '#c98c62',
    top = L.top || '#4a5a7a',
    body = bare ? sk : top;
  const sleeve = bare ? sk : L.ts === 'tee' || !L.ts ? sk : top;
  FT_WHITE = o.white || 0;
  g.save();
  g.translate(o.x, o.y + (o.drop || 0));
  g.scale(sc, sc);
  g.rotate(o.rot || 0);
  const breathe = Math.sin((o.t || 0) * 2.6) * 3,
    cr = o.crouch || 0,
    lean = o.lean || 0,
    sw = B.sw,
    sh = -B.ht + cr + breathe,
    tx = lean * 0.6;
  const hipW = B.belly ? sw * 0.72 : sw * 0.6;
  // trunks or pants run off the bottom
  const pants = bare ? top : L.pants || '#2a2a3a';
  ftPaint(
    g,
    pants,
    () => {
      g.beginPath();
      g.moveTo(-hipW - 6, -40);
      g.lineTo(-hipW - 22, 170);
      g.lineTo(hipW + 22, 170);
      g.lineTo(hipW + 6, -40);
      g.closePath();
    },
    { sx: 22, sy: 0 },
  );
  ftLine(
    g,
    [
      [-6, -20],
      [-12, 160],
    ],
    4,
    ftShade(pants),
    0.8,
  );
  if (bare)
    ftPaint(
      g,
      '#f2f2f2',
      () => {
        g.beginPath();
        g.roundRect(-hipW - 10, -58, hipW * 2 + 20, 26, 6);
      },
      { sx: 12, sy: 4 },
    );
  // torso
  const belly = B.belly ? 1 : 0;
  const torso = () => {
    g.beginPath();
    g.moveTo(-hipW + 4, -40);
    g.bezierCurveTo(-hipW - 10 - belly * 70, -120, tx - sw + 10, sh + 70, tx - sw + 6, sh + 30);
    g.bezierCurveTo(tx - sw + 4, sh + 4, tx - sw + 30, sh - 14, tx - 60, sh - 22);
    g.quadraticCurveTo(tx - 34, sh - 30, tx - 26, sh - 52);
    g.lineTo(tx + 26, sh - 52);
    g.quadraticCurveTo(tx + 34, sh - 30, tx + 60, sh - 22);
    g.bezierCurveTo(tx + sw - 30, sh - 14, tx + sw - 4, sh + 4, tx + sw - 6, sh + 30);
    g.bezierCurveTo(tx + sw - 10, sh + 70, hipW + 10 + belly * 70, -120, hipW - 4, -40);
    g.closePath();
  };
  if (L.hat === 'hood' || L.ts === 'hoodie')
    ftPaint(
      g,
      ftShade(top),
      () => {
        g.beginPath();
        g.ellipse(tx, sh - 30, 70, 30, 0, 0, 7);
      },
      { flat: true },
    );
  ftPaint(g, body, torso, { sx: 34, sy: 10, rx: 4 });
  // details on the chest
  g.save();
  torso();
  g.clip();
  const ac = ftShade(ftBase(body));
  if (bare) {
    const fm = X.fem;
    ftLine(
      g,
      [
        [tx - 78, sh + 14],
        [tx - 60, sh + (fm ? 76 : 64), tx - 8, sh + 58],
      ],
      3.4,
      ac,
      0.75,
    );
    ftLine(
      g,
      [
        [tx + 78, sh + 14],
        [tx + 60, sh + (fm ? 76 : 64), tx + 8, sh + 58],
      ],
      3.4,
      ac,
      0.75,
    );
    if (!belly && !fm) {
      ftLine(
        g,
        [
          [tx - 4, sh + 10],
          [tx - 2, sh + 56],
        ],
        3,
        ac,
        0.5,
      );
      for (const y of [sh + 92, sh + 128, sh + 160]) {
        ftLine(
          g,
          [
            [tx - 30, y],
            [tx - 14, y + 5, tx - 2, y],
          ],
          2.8,
          ac,
          0.55,
        );
        ftLine(
          g,
          [
            [tx + 30, y],
            [tx + 14, y + 5, tx + 2, y],
          ],
          2.8,
          ac,
          0.55,
        );
      }
      ftLine(
        g,
        [
          [tx - 2, sh + 70],
          [-4, -62],
        ],
        2.8,
        ac,
        0.45,
      );
    }
    if (belly)
      ftLine(
        g,
        [
          [-sw * 0.9, -70],
          [0, -10, sw * 0.9, -70],
        ],
        4,
        ac,
        0.6,
      );
    ftLine(
      g,
      [
        [tx - 58, sh - 14],
        [tx - 30, sh - 4, tx - 12, sh - 10],
      ],
      2.8,
      ac,
      0.6,
    );
    ftLine(
      g,
      [
        [tx + 58, sh - 14],
        [tx + 30, sh - 4, tx + 12, sh - 10],
      ],
      2.8,
      ac,
      0.6,
    );
  } else {
    // neckline, then the outfit's own marks
    ftPaint(
      g,
      sk,
      () => {
        g.beginPath();
        g.ellipse(tx, sh - 30, 34, 26, 0, 0, Math.PI);
      },
      { flat: true, norim: true, lw: 4 },
    );
    if (L.ts === 'jacket') {
      ftPaint(
        g,
        L.inner || '#ddd',
        () => {
          g.beginPath();
          g.moveTo(tx - 30, sh - 30);
          g.lineTo(tx, -40);
          g.lineTo(tx + 30, sh - 30);
          g.closePath();
        },
        { norim: true, lw: 4 },
      );
      ftLine(
        g,
        [
          [tx - 32, sh - 28],
          [tx - 6, sh + 120],
        ],
        4,
        FT_INK,
      );
      ftLine(
        g,
        [
          [tx + 32, sh - 28],
          [tx + 6, sh + 120],
        ],
        4,
        FT_INK,
      );
    } else if (L.ts === 'hoodie' || L.hat === 'hood') {
      ftLine(
        g,
        [
          [tx - 14, sh - 4],
          [tx - 18, sh + 70],
        ],
        4,
        '#eee',
      );
      ftLine(
        g,
        [
          [tx + 14, sh - 4],
          [tx + 18, sh + 70],
        ],
        4,
        '#eee',
      );
      ftLine(
        g,
        [
          [tx - 70, sh + 150],
          [tx + 70, sh + 150],
        ],
        4,
        ac,
        0.8,
      );
    } else if (uniform) {
      ftLine(
        g,
        [
          [tx, sh - 4],
          [tx, -40],
        ],
        4,
        ac,
      );
      ftPaint(
        g,
        '#e8c860',
        () => {
          g.beginPath();
          g.moveTo(tx + 46, sh + 30);
          g.lineTo(tx + 60, sh + 24);
          g.lineTo(tx + 74, sh + 30);
          g.lineTo(tx + 70, sh + 50);
          g.lineTo(tx + 60, sh + 56);
          g.lineTo(tx + 50, sh + 50);
          g.closePath();
        },
        { lw: 3 },
      );
    }
    // fabric folds
    ftLine(
      g,
      [
        [tx - sw * 0.5, sh + 80],
        [tx - sw * 0.2, sh + 110],
      ],
      3,
      ac,
      0.6,
    );
    ftLine(
      g,
      [
        [tx + sw * 0.45, sh + 120],
        [tx + sw * 0.15, sh + 150],
      ],
      3,
      ac,
      0.6,
    );
  }
  if (L.acc === 'chain')
    ftLine(
      g,
      [
        [tx - 34, sh - 20],
        [tx, sh + 30, tx + 34, sh - 20],
      ],
      4,
      '#e8c860',
    );
  g.restore();
  // neck, head
  const nw = B.neck ? 40 : 30;
  ftPaint(
    g,
    sk,
    () => {
      g.beginPath();
      g.moveTo(tx - nw, sh - 20);
      g.lineTo(tx - nw * 0.85, sh - 72);
      g.lineTo(tx + nw * 0.85, sh - 72);
      g.lineTo(tx + nw, sh - 20);
      g.closePath();
    },
    { sx: 16, sy: 6 },
  );
  const hs = 1.22 * B.hs,
    hx = tx + lean * 0.5 + (o.tilt || 0) * 30,
    hy = sh - 70 - 66 * hs;
  ftHead(g, hx, hy, hs, (o.tilt || 0) * 0.5, L, X, B, o.face || 'idle', o.t || 0, o.hurt || 0);
  // arms last, so the gloves sit in front of the body
  const arm = (side, fx0, fy0, big, glow) => {
    const sx = tx + side * (sw - 22),
      sy = sh + 10;
    const [ex, ey, fx, fy] = ftElbow(sx, sy, fx0, fy0 + 0, B.up, B.lo, side > 0 ? 1 : -1);
    ftPaint(g, sleeve, () => ftLimb(g, sx, sy, B.ua, ex, ey, B.fa + 2, B.ua * 0.36, side), { sx: 12, sy: 8 });
    if (!bare && L.ts !== 'tee' && L.ts) {
      // long sleeves cover the forearm too
      ftPaint(g, top, () => ftLimb(g, ex, ey, B.fa + 2, fx, fy, B.wr, B.fa * 0.3, -side), { sx: 10, sy: 8 });
    } else
      ftPaint(g, sk, () => ftLimb(g, ex, ey, B.fa + 2, fx, fy, B.wr, B.fa * 0.3, -side), { sx: 10, sy: 8 });
    if (!bare && (L.ts === 'tee' || !L.ts)) {
      // a short sleeve over the top of the upper arm
      const mx = sx + (ex - sx) * 0.55,
        my = sy + (ey - sy) * 0.55;
      ftPaint(g, top, () => ftLimb(g, sx, sy, B.ua + 6, mx, my, B.ua * 0.9, B.ua * 0.3, side), {
        sx: 12,
        sy: 8,
      });
    }
    ftPaint(
      g,
      bare ? sk : top,
      () => {
        g.beginPath();
        g.ellipse(sx + side * 4, sy - 4, B.ua * 1.18, B.ua * 0.98, side * 0.4, 0, 7);
      },
      { sx: 14, sy: 10 },
    );
    const ang = Math.atan2(ey - fy, ex - fx) - Math.PI / 2,
      r = B.fr * (big || 1);
    if (B.gloves || bare) ftGlove(g, fx, fy, r, ang, B.gloves || '#d23a3a', glow);
    else ftFist(g, fx, fy, r * 0.72, ang, sk, B.knife && side > 0, glow);
  };
  arm(-1, o.lx, o.ly, o.bigL, o.glowL || 0);
  arm(1, o.rx, o.ry, o.bigR, o.glowR || 0);
  g.restore();
  FT_WHITE = 0;
  return { headX: o.x + hx * sc, headY: o.y + (o.drop || 0) + hy * sc, headR: 74 * hs * sc };
}
// ----- you, from behind: a dark silhouette lit by the neon -----
// o: x, y (shoulder line on screen), L, lean (-1..1), duck (px), lx/ly/rx/ry (fists, screen), sl/sr (glove
// scale), gl (glove colour), fem, alpha.
function drawFighterBack(g, o) {
  const L = o.L || {},
    x = o.x,
    sh = o.y + (o.duck || 0),
    sw = o.fem ? 128 : 148;
  const dark = ftMix(L.top || '#2c2c36', '#140e1e', 0.7),
    skin = ftMix(L.skin || '#c98c62', '#140e1e', 0.62),
    hair = ftMix(L.hair || '#2a1a14', '#140e1e', 0.35);
  g.save();
  g.globalAlpha = o.alpha ?? 1;
  g.translate(x, sh);
  g.rotate((o.lean || 0) * 0.12);
  g.translate(-x, -sh);
  // arms: the gloves and forearms are farther from the camera than your back and head, so they go first;
  // the upper arms come over the shoulders after the back is drawn
  const elbow = (side, fx, fy) => {
    const sx = x + side * (sw - 30),
      sy = sh + 18,
      reach = Math.hypot(fx - sx, fy - sy);
    const ex = reach > 260 ? sx + (fx - sx) * 0.42 : sx + side * 46,
      ey = reach > 260 ? sy + (fy - sy) * 0.42 : Math.min(sy - 20, fy + 70);
    return [sx, sy, ex, ey];
  };
  const far = (side, fx, fy) => {
    const [sx, sy] = elbow(side, fx, fy);
    return Math.hypot(fx - sx, fy - sy) > 260;
  };
  const fore = (side, fx, fy, s) => {
    const [sx, sy, ex, ey] = elbow(side, fx, fy);
    if (far(side, fx, fy)) {
      // a punch going into the screen: the arm is lost behind you, just speed lines and the glove
      for (const k of [-1, 0, 1])
        ftLine(
          g,
          [
            [sx + k * 26, sy - 40],
            [fx + k * 22, fy + 50 * s],
          ],
          k ? 6 : 10,
          k ? FT_RIM2 : '#ffffff',
          k ? 0.45 : 0.6,
        );
      ftGlove(g, fx, fy, 62 * s, side * 0.15 + (fx - x) * 0.0012, o.gl || '#d23a3a');
      return;
    }
    ftGlove(g, fx, fy, 62 * s, side * 0.15 + (fx - x) * 0.0012, o.gl || '#d23a3a');
    ftPaint(g, skin, () => ftLimb(g, ex, ey, 30, fx, fy + 44 * s, 24 * s, 6, -side), { sx: -10, sy: 8 });
  };
  const upper = (side, fx, fy) => {
    const [sx, sy, ex, ey] = elbow(side, fx, fy);
    if (far(side, fx, fy)) {
      const ux = sx + (fx - sx) * 0.2,
        uy = sy + (fy - sy) * 0.2;
      return ftPaint(g, dark, () => ftLimb(g, sx, sy, 50, ux, uy, 44, 8, side), { sx: -12, sy: 8 });
    }
    ftPaint(g, dark, () => ftLimb(g, sx, sy, 44, ex, ey, 31, 10, side), { sx: -12, sy: 8 });
  };
  fore(-1, o.lx, o.ly, o.sl || 1);
  fore(1, o.rx, o.ry, o.sr || 1);
  // back and shoulders
  ftPaint(
    g,
    dark,
    () => {
      g.beginPath();
      g.moveTo(x - sw + 20, sh + 400);
      g.bezierCurveTo(x - sw - 6, sh + 120, x - sw - 14, sh + 40, x - sw + 18, sh + 4);
      g.quadraticCurveTo(x - 90, sh - 28, x - 46, sh - 30);
      g.lineTo(x + 46, sh - 30);
      g.quadraticCurveTo(x + 90, sh - 28, x + sw - 18, sh + 4);
      g.bezierCurveTo(x + sw + 14, sh + 40, x + sw + 6, sh + 120, x + sw - 20, sh + 400);
      g.closePath();
    },
    { sx: -30, sy: 10, rx: 4 },
  );
  ftLine(
    g,
    [
      [x - 100, sh + 40],
      [x - 76, sh + 80, x - 50, sh + 70],
    ],
    4,
    '#000',
    0.5,
  );
  ftLine(
    g,
    [
      [x + 100, sh + 40],
      [x + 76, sh + 80, x + 50, sh + 70],
    ],
    4,
    '#000',
    0.5,
  );
  ftLine(
    g,
    [
      [x, sh + 10],
      [x, sh + 200],
    ],
    4,
    '#000',
    0.4,
  );
  upper(-1, o.lx, o.ly);
  upper(1, o.rx, o.ry);
  // neck and the back of the head
  ftPaint(
    g,
    skin,
    () => {
      g.beginPath();
      g.moveTo(x - 34, sh - 10);
      g.lineTo(x - 30, sh - 70);
      g.lineTo(x + 30, sh - 70);
      g.lineTo(x + 34, sh - 10);
      g.closePath();
    },
    { sx: -10, sy: 6 },
  );
  const st = L.style || 'short',
    long = o.fem || st === 'long' || st === 'dreads' || st === 'ponytail';
  if (long)
    ftPaint(
      g,
      hair,
      () => {
        g.beginPath();
        g.moveTo(x - 54, sh - 120);
        g.quadraticCurveTo(x - 66, sh - 20, x - 40, sh + 20);
        g.lineTo(x + 40, sh + 20);
        g.quadraticCurveTo(x + 66, sh - 20, x + 54, sh - 120);
        g.closePath();
      },
      { sx: -8, sy: 6 },
    );
  for (const s of [-1, 1])
    ftPaint(
      g,
      skin,
      () => {
        g.beginPath();
        g.ellipse(x + s * 56, sh - 100, 10, 17, s * 0.2, 0, 7);
      },
      { sx: -3, sy: 3 },
    );
  const R = st === 'afro' ? 76 : 56;
  ftPaint(
    g,
    st === 'bald' ? skin : hair,
    () => {
      g.beginPath();
      g.ellipse(x, sh - 108 - (R - 56) * 0.5, R, R * 1.12, 0, 0, 7);
    },
    { sx: -14, sy: 10 },
  );
  if (st === 'bun')
    ftPaint(
      g,
      hair,
      () => {
        g.beginPath();
        g.arc(x, sh - 176, 24, 0, 7);
      },
      { sx: -6, sy: 6 },
    );
  if (L.hat === 'cap' || L.hat === 'beanie') {
    ftPaint(
      g,
      ftMix(L.hatc || '#2a2a32', '#140e1e', 0.4),
      () => {
        g.beginPath();
        g.moveTo(x - 60, sh - 112);
        g.bezierCurveTo(x - 62, sh - 186, x + 62, sh - 186, x + 60, sh - 112);
        g.closePath();
      },
      { sx: -6, sy: 8 },
    );
  }
  g.restore();
}
function ftStar(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 - Math.PI / 2,
      rr = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = Math.max(1, r * 0.22);
  g.strokeStyle = FT_INK;
  g.lineJoin = 'round';
  g.stroke();
}
