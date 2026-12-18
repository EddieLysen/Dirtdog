'use strict';
// ---------- FIGHTERS: big, smooth cartoon boxers for the fights (js/systems/punchout.js) ----------
// Drawn with canvas paths, not pixels: thick outlines, flat colour with one shadow, expressive faces.
// Every fighter is built from an NPC "look" (skin, hair, clothes), so anybody in town can step up.
const FT_INK = '#14101c';
// Body shapes per fighting style: shoulder half-width, head radius, arm thickness, fist radius.
const FT_BUILD = {
  swinger: { sw: 30, hr: 15, aw: 9, fr: 9 },
  slasher: { sw: 25, hr: 14, aw: 7, fr: 8, knife: true },
  bruiser: { sw: 43, hr: 14, aw: 13, fr: 11, neck: 1.5 },
  boxer: { sw: 32, hr: 14, aw: 10, fr: 11, bare: true, gloves: '#d23a3a' },
  dirty: { sw: 28, hr: 15, aw: 8, fr: 9, bandana: true },
  nicky: { sw: 45, hr: 18, aw: 13, fr: 12, belly: true },
};
function ftPath(g, pts, close) {
  g.beginPath();
  pts.forEach((p, i) => {
    if (i === 0) g.moveTo(p[0], p[1]);
    else if (p.length === 4) g.quadraticCurveTo(p[0], p[1], p[2], p[3]);
    else g.lineTo(p[0], p[1]);
  });
  if (close) g.closePath();
}
function ftInk(g, fill, lw = 1.6) {
  g.fillStyle = fill;
  g.fill();
  g.lineWidth = lw;
  g.strokeStyle = FT_INK;
  g.lineJoin = g.lineCap = 'round';
  g.stroke();
}
// One arm: shoulder to fist with a bent elbow, sleeve on the upper half, then the fist or glove.
function ftArm(g, sx, sy, fx, fy, side, o) {
  const mx = (sx + fx) / 2,
    my = (sy + fy) / 2,
    dx = fx - sx,
    dy = fy - sy,
    d = Math.hypot(dx, dy) || 1,
    bend = Math.max(4, 22 - d * 0.25);
  const ex = mx + (-dy / d) * bend * -side + side * 3,
    ey = my + Math.abs(dx / d) * bend * 0.6 + 4;
  const seg = (a, b, c, d2, w, col) => {
    g.beginPath();
    g.moveTo(a, b);
    g.lineTo(c, d2);
    g.lineCap = 'round';
    g.strokeStyle = FT_INK;
    g.lineWidth = w + 3;
    g.stroke();
    g.strokeStyle = col;
    g.lineWidth = w;
    g.stroke();
  };
  seg(sx, sy, ex, ey, o.aw, o.sleeve);
  seg(ex, ey, fx, fy, o.aw * 0.86, o.skin);
  const r = o.fr * (o.big || 1);
  if (o.glow > 0) {
    const gr = g.createRadialGradient(fx, fy, r * 0.5, fx, fy, r * 2.6);
    gr.addColorStop(0, `rgba(255,70,50,${0.75 * o.glow})`);
    gr.addColorStop(1, 'rgba(255,70,50,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(fx, fy, r * 2.6, 0, 7);
    g.fill();
  }
  if (o.knife) {
    ftPath(
      g,
      [
        [fx - 2, fy - r * 0.6],
        [fx + 1.5, fy - r * 2.6],
        [fx + 4, fy - r * 0.6],
      ],
      true,
    );
    ftInk(g, '#dfe6f0', 1.2);
  }
  g.beginPath();
  g.arc(fx, fy, r, 0, 7);
  const base = o.glove || o.skin;
  ftInk(g, o.glow > 0 ? mixCol(base, '#ff4a3a', 0.55 * o.glow) : base, 1.8);
  // shadow under, shine on top, knuckle lines
  g.save();
  g.clip();
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.beginPath();
  g.arc(fx + r * 0.35, fy + r * 0.55, r, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.35)';
  g.beginPath();
  g.ellipse(fx - r * 0.3, fy - r * 0.45, r * 0.42, r * 0.22, -0.5, 0, 7);
  g.fill();
  g.restore();
  if (!o.glove) {
    g.strokeStyle = 'rgba(20,16,28,.55)';
    g.lineWidth = 1;
    for (const k of [-0.35, 0, 0.35]) {
      g.beginPath();
      g.moveTo(fx + k * r * 1.1, fy - r * 0.15);
      g.lineTo(fx + k * r * 1.1, fy + r * 0.45);
      g.stroke();
    }
  }
}
function ftFace(g, hx, hy, hr, L, face, t, hurt = 0, X = {}) {
  const ex = hr * 0.42,
    ey = hy - hr * 0.08;
  const eye = (x, kind) => {
    g.lineWidth = 1.5;
    g.strokeStyle = FT_INK;
    g.lineCap = 'round';
    if (kind === 'x') {
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(x - 3, ey - 3 * s);
        g.lineTo(x + 3, ey + 3 * s);
        g.stroke();
      }
      return;
    }
    if (kind === 'squint') {
      const s = x < hx ? 1 : -1;
      g.beginPath();
      g.moveTo(x - 3 * s, ey - 2.5);
      g.lineTo(x + 2.5 * s, ey);
      g.lineTo(x - 3 * s, ey + 2.5);
      g.stroke();
      return;
    }
    if (kind === 'spin') {
      g.lineWidth = 1.2;
      g.beginPath();
      for (let a = 0; a < 11; a += 0.4) {
        const r = a * 0.36,
          q = a + t * 9;
        g.lineTo(x + Math.cos(q) * r, ey + Math.sin(q) * r);
      }
      g.stroke();
      return;
    }
    g.beginPath();
    g.ellipse(x, ey, 3.6, kind === 'sleepy' ? 1.6 : 3.2, 0, 0, 7);
    ftInk(g, '#fff', 1.2);
    g.fillStyle = FT_INK;
    g.beginPath();
    g.arc(
      x + (kind === 'side' ? 1 : 0),
      ey + (kind === 'sleepy' ? 0.3 : 0.4),
      kind === 'sleepy' ? 1.2 : 1.7,
      0,
      7,
    );
    g.fill();
  };
  const brow = (x, tilt, lift) => {
    const s = x < hx ? 1 : -1;
    g.strokeStyle = shade(L.hair, -0.45);
    g.lineWidth = 2.4;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(x - 4.2 * s, ey - 6 - lift - tilt);
    g.lineTo(x + 4.2 * s, ey - 6 - lift + tilt);
    g.stroke();
  };
  const kinds = {
    idle: ['dot', 1.2, 0],
    angry: ['dot', 2.8, -0.6],
    grin: ['side', -1, 1.5],
    dizzy: ['spin', -1.5, 1],
    hurt: ['squint', 0, 0],
    ko: ['x', -1, 1],
    sleepy: ['sleepy', 0.4, -0.5],
    yawn: ['squint', -1, 1],
  }[face] || ['dot', 1, 0];
  eye(hx - ex, kinds[0]);
  eye(hx + ex, kinds[0]);
  if (kinds[0] !== 'squint' && kinds[0] !== 'x') {
    brow(hx - ex, kinds[1], kinds[2]);
    brow(hx + ex, kinds[1], kinds[2]);
  }
  // the fight shows on his face: a shiner first, then a swollen eye and a bandage
  if (hurt >= 1) {
    g.fillStyle = 'rgba(110,50,140,.5)';
    g.beginPath();
    g.ellipse(hx - ex, ey + 3.4, 4.6, 2.6, 0, 0, 7);
    g.fill();
  }
  if (hurt >= 2) {
    g.fillStyle = 'rgba(170,40,60,.5)';
    g.beginPath();
    g.ellipse(hx + ex, ey + 0.5, 5.4, 4.6, 0, 0, 7);
    g.fill();
    g.save();
    g.translate(hx - hr * 0.5, hy - hr * 0.62);
    g.rotate(-0.4);
    g.beginPath();
    g.roundRect(-5, -2, 10, 4, 1.5);
    ftInk(g, '#f0dcc0', 1);
    g.restore();
  }
  if (X.scar) {
    g.strokeStyle = shade(L.skin, -0.4);
    g.lineWidth = 1.3;
    g.beginPath();
    g.moveTo(hx + ex + 3, ey - 9);
    g.lineTo(hx + ex + 1, ey + 8);
    g.moveTo(hx + ex, ey - 2);
    g.lineTo(hx + ex + 4, ey - 3);
    g.moveTo(hx + ex - 0.5, ey + 4);
    g.lineTo(hx + ex + 3.5, ey + 3);
    g.stroke();
  }
  // nose
  g.strokeStyle = shade(L.skin, -0.35);
  g.lineWidth = 1.4;
  g.beginPath();
  g.moveTo(hx - 0.5, ey + 2);
  g.quadraticCurveTo(hx + 2.6, ey + 5.5, hx - 1, ey + 6.2);
  g.stroke();
  // mouth
  const my = hy + hr * 0.58;
  g.lineWidth = 1.5;
  g.strokeStyle = FT_INK;
  if (face === 'angry') {
    g.beginPath();
    g.roundRect(hx - 5.5, my - 2.2, 11, 4.6, 1.5);
    ftInk(g, '#fff', 1.3);
    g.beginPath();
    g.moveTo(hx - 5, my);
    g.lineTo(hx + 5, my);
    for (const k of [-2.5, 0, 2.5]) {
      g.moveTo(hx + k, my - 2);
      g.lineTo(hx + k, my + 2);
    }
    g.lineWidth = 0.8;
    g.stroke();
    if (X.tooth) {
      g.fillStyle = '#ffd56a';
      g.fillRect(hx - 2.4, my - 1.9, 2.3, 1.9);
    }
  } else if (face === 'grin') {
    ftPath(
      g,
      [
        [hx - 6.5, my - 2],
        [hx, my + 6.5, hx + 6.5, my - 2],
      ],
      true,
    );
    ftInk(g, '#fff', 1.3);
    if (X.tooth) {
      g.fillStyle = '#ffd56a';
      g.fillRect(hx - 2.6, my - 1.4, 2.2, 2.6);
    }
  } else if (face === 'hurt' || face === 'yawn' || face === 'dizzy' || face === 'ko') {
    const big = face === 'yawn' ? 1.6 : 1;
    g.beginPath();
    g.ellipse(hx, my + 0.5, 3.6 * big, (face === 'dizzy' ? 2.2 : 3.4) * big, 0, 0, 7);
    ftInk(g, '#5a1a22', 1.3);
    if (face === 'ko' || face === 'dizzy') {
      g.beginPath();
      g.ellipse(hx + 1.5, my + 3, 2.2, 3, 0.3, 0, 7);
      ftInk(g, '#ff7a8a', 1);
    }
  } else {
    g.beginPath();
    g.moveTo(hx - 4, my);
    g.quadraticCurveTo(hx, my + (face === 'sleepy' ? 1.5 : -1.2), hx + 4, my);
    g.stroke();
  }
}
function ftHair(g, hx, hy, hr, L, behind) {
  const c = L.hair,
    st = L.style || 'short';
  if (L.hat && !behind) {
    const hc = L.hatc || '#2a2a32';
    ftPath(
      g,
      [
        [hx - hr * 1.04, hy - hr * 0.3],
        [hx - hr * 1.05, hy - hr * 1.35, hx, hy - hr * 1.32],
        [hx + hr * 1.05, hy - hr * 1.35, hx + hr * 1.04, hy - hr * 0.3],
      ],
      true,
    );
    ftInk(g, hc);
    if (L.hat !== 'beanie') {
      g.beginPath();
      g.ellipse(hx, hy - hr * 0.3, hr * 1.25, hr * 0.2, 0, 0, 7);
      ftInk(g, shade(hc, -0.25));
    }
    return;
  }
  if (behind) {
    if (st === 'afro' || st === 'curly') {
      g.beginPath();
      g.arc(hx, hy - hr * 0.25, hr * (st === 'afro' ? 1.5 : 1.22), 0, 7);
      ftInk(g, c);
    }
    if (st === 'long' || st === 'dreads' || st === 'ponytail') {
      ftPath(
        g,
        [
          [hx - hr * 1.15, hy - hr * 0.4],
          [hx - hr * 1.5, hy + hr * 1.3, hx - hr * 0.9, hy + hr * 1.7],
          [hx + hr * 0.9, hy + hr * 1.7],
          [hx + hr * 1.5, hy + hr * 1.3, hx + hr * 1.15, hy - hr * 0.4],
        ],
        true,
      );
      ftInk(g, shade(c, -0.15));
    }
    if (st === 'bun') {
      g.beginPath();
      g.arc(hx, hy - hr * 1.35, hr * 0.42, 0, 7);
      ftInk(g, c);
    }
    return;
  }
  if (st === 'mohawk') {
    ftPath(
      g,
      [
        [hx - hr * 0.22, hy - hr * 0.8],
        [hx - hr * 0.3, hy - hr * 1.9, hx, hy - hr * 1.95],
        [hx + hr * 0.3, hy - hr * 1.9, hx + hr * 0.22, hy - hr * 0.8],
      ],
      true,
    );
    ftInk(g, c);
    return;
  }
  const low = st === 'buzz' ? 0.62 : 0.42;
  ftPath(
    g,
    [
      [hx - hr * 1.02, hy - hr * low],
      [hx - hr * 1.12, hy - hr * 1.42, hx, hy - hr * 1.34],
      [hx + hr * 1.12, hy - hr * 1.42, hx + hr * 1.02, hy - hr * low],
      [hx + hr * 0.5, hy - hr * (st === 'slick' ? 0.95 : 0.75), hx, hy - hr * (low + 0.28)],
      [hx - hr * 0.5, hy - hr * 0.75, hx - hr * 1.02, hy - hr * low],
    ],
    true,
  );
  ftInk(g, st === 'buzz' ? mixCol(L.skin, c, 0.65) : c);
}
function ftBeard(g, hx, hy, hr, L) {
  const b = L.beard;
  if (!b) return;
  const c = L.hair,
    my = hy + hr * 0.58;
  if (b === 'stubble' || b === 'full') {
    g.save();
    g.beginPath();
    g.ellipse(hx, hy, hr, hr * 1.14, 0, 0, 7);
    g.clip();
    g.fillStyle = b === 'full' ? c : 'rgba(40,30,30,.22)';
    g.beginPath();
    g.ellipse(hx, hy + hr * 0.95, hr * 1.1, hr * 0.72, 0, 0, 7);
    g.fill();
    g.restore();
    if (b === 'full') {
      g.fillStyle = L.skin;
      g.beginPath();
      g.ellipse(hx, my, 5, 3, 0, 0, 7);
      g.fill();
    }
  }
  if (b === 'mustache' || b === 'goatee' || b === 'full') {
    g.strokeStyle = shade(c, -0.1);
    g.lineWidth = 2.6;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(hx - 5, my - 3.4);
    g.quadraticCurveTo(hx, my - 5.4, hx + 5, my - 3.4);
    g.stroke();
  }
  if (b === 'goatee') {
    g.beginPath();
    g.ellipse(hx, my + 5, 3.2, 3.6, 0, 0, 7);
    ftInk(g, c, 1.2);
  }
}
// The opponent, waist-up and facing you.
// o: { x, y (waist), L, kind, lx, ly, rx, ry (fist offsets from the chest), lean, crouch, tilt, sc,
//      face, glowL, glowR, bigL, bigR, white (0..1 hit flash), t }
function drawFighter(g, o) {
  const L = o.L,
    X = L.fx || {},
    B = { ...(FT_BUILD[o.kind] || FT_BUILD.swinger) },
    sc = o.sc || 1;
  if (X.bare) B.bare = true;
  if (X.gloves) B.gloves = X.gloves;
  if (X.band) B.bandana = X.band;
  g.save();
  g.translate(o.x, o.y);
  g.scale(sc, sc);
  g.rotate(o.rot || 0);
  const breathe = Math.sin(o.t * 2.6) * 0.8;
  const sy = -54 + (o.crouch || 0) + breathe, // shoulders
    cx = o.lean || 0,
    top = L.top || '#4a5a7a',
    body = B.bare ? L.skin : top,
    sw = B.sw;
  const hr = B.hr,
    hx = cx * 1.35 + (o.tilt || 0) * 10,
    hy = sy - hr * 0.98 - (B.neck ? 0 : 2);
  ftHair(g, hx, hy, hr, L, true);
  if (L.ts === 'hoodie' && !B.bare) {
    g.beginPath();
    g.ellipse(cx, sy + 1, sw * 0.62, 9, 0, 0, 7);
    ftInk(g, shade(top, -0.2));
  }
  // hips and legs run off the bottom of the screen
  ftPath(
    g,
    [
      [-(B.belly ? sw * 1.02 : sw * 0.72), 2],
      [-(B.belly ? sw * 1.05 : sw * 0.8), 60],
      [-3, 60],
      [0, 22],
      [3, 60],
      [B.belly ? sw * 1.05 : sw * 0.8, 60],
      [B.belly ? sw * 1.02 : sw * 0.72, 2],
    ],
    true,
  );
  ftInk(g, L.pants || '#2a2a3a', 2);
  // torso
  const wst = B.belly ? sw * 1.08 : sw * 0.7;
  ftPath(
    g,
    [
      [-wst, 8],
      B.belly ? [-sw * 1.35, -22, cx - sw, sy + 9] : [-wst - 3, -24, cx - sw, sy + 9],
      [cx - sw, sy - 1, cx - sw * 0.55, sy - 3],
      [cx + sw * 0.55, sy - 3],
      [cx + sw, sy - 1, cx + sw, sy + 9],
      B.belly ? [sw * 1.35, -22, wst, 8] : [wst + 3, -24, wst, 8],
    ],
    true,
  );
  ftInk(g, body, 2);
  g.save();
  g.clip();
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.fillRect(cx + sw * 0.25, sy - 6, sw * 1.4, 80);
  g.fillStyle = 'rgba(255,255,255,.1)';
  g.fillRect(cx - sw * 1.4, sy - 6, sw * 0.75, 80);
  if (B.bare) {
    // trunks, chest lines
    g.fillStyle = top;
    g.fillRect(-80, -8, 160, 30);
    g.fillStyle = '#fff';
    g.fillRect(-80, -8, 160, 3.5);
    g.strokeStyle = shade(L.skin, -0.3);
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(cx - sw * 0.6, sy + 20);
    g.quadraticCurveTo(cx - sw * 0.3, sy + 27, cx - 1, sy + 20);
    g.quadraticCurveTo(cx + sw * 0.3, sy + 27, cx + sw * 0.6, sy + 20);
    g.moveTo(cx, sy + 26);
    g.lineTo(cx * 0.4, -10);
    g.stroke();
  } else if (L.ts === 'jacket') {
    g.fillStyle = L.inner || '#ddd';
    ftPath(
      g,
      [
        [cx - 7, sy - 4],
        [cx, sy + 30],
        [cx + 7, sy - 4],
      ],
      true,
    );
    g.fill();
    g.strokeStyle = FT_INK;
    g.lineWidth = 1.4;
    g.beginPath();
    g.moveTo(cx - 8, sy - 3);
    g.lineTo(cx * 0.5, 10);
    g.moveTo(cx + 8, sy - 3);
    g.lineTo(cx * 0.5, 10);
    g.stroke();
  } else {
    g.fillStyle = L.skin;
    g.beginPath();
    g.ellipse(cx, sy - 3, 7.5, 6, 0, 0, 7);
    g.fill();
    if (L.ts === 'hoodie') {
      g.strokeStyle = '#eee';
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(cx - 4, sy + 3);
      g.lineTo(cx - 5, sy + 17);
      g.moveTo(cx + 4, sy + 3);
      g.lineTo(cx + 5, sy + 17);
      g.stroke();
    }
  }
  if (B.belly) {
    g.strokeStyle = 'rgba(0,0,0,.25)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, -26, sw * 0.95, 0.5, Math.PI - 0.5);
    g.stroke();
  }
  g.restore();
  if (L.acc === 'chain' && !B.bare) {
    g.strokeStyle = '#ffd56a';
    g.lineWidth = 1.8;
    g.beginPath();
    g.arc(cx, sy + 1, 9, 0.25, Math.PI - 0.25);
    g.stroke();
  }
  // neck and head
  g.beginPath();
  g.roundRect(
    hx * 0.6 + cx * 0.4 - hr * 0.42 * (B.neck || 1),
    hy + hr * 0.6,
    hr * 0.84 * (B.neck || 1),
    hr * 0.8,
    3,
  );
  ftInk(g, shade(L.skin, -0.14), 1.6);
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(hx + s * hr * 0.98, hy + 1, hr * 0.2, hr * 0.3, 0, 0, 7);
    ftInk(g, shade(L.skin, -0.08), 1.4);
  }
  ftPath(
    g,
    [
      [hx - hr, hy - hr * 0.2],
      [hx - hr * 1.02, hy - hr * 1.2, hx, hy - hr * 1.16],
      [hx + hr * 1.02, hy - hr * 1.2, hx + hr, hy - hr * 0.2],
      [hx + hr * 0.98, hy + hr * 0.75, hx + hr * 0.45, hy + hr * 1.08],
      [hx, hy + hr * 1.22, hx - hr * 0.45, hy + hr * 1.08],
      [hx - hr * 0.98, hy + hr * 0.75, hx - hr, hy - hr * 0.2],
    ],
    true,
  );
  ftInk(g, L.skin, 2);
  g.save();
  g.clip();
  g.fillStyle = 'rgba(0,0,0,.14)';
  g.fillRect(hx + hr * 0.45, hy - hr * 1.3, hr, hr * 2.7);
  g.restore();
  ftBeard(g, hx, hy, hr, L);
  ftFace(g, hx, hy, hr, L, o.face, o.t, o.hurt || 0, X);
  ftHair(g, hx, hy, hr, L, false);
  if (B.bandana) {
    g.beginPath();
    g.roundRect(hx - hr * 1.03, hy - hr * 0.72, hr * 2.06, hr * 0.34, 2);
    ftInk(g, B.bandana === true ? '#c03a3a' : B.bandana, 1.4);
  }
  // arms last, in front
  const chY = sy + 22;
  const arm = (side, fx, fy, glow, big) =>
    ftArm(g, cx + side * sw * 0.9, sy + 6, cx + fx, chY + fy, side, {
      aw: B.aw,
      fr: B.fr,
      sleeve: B.bare ? L.skin : L.ts === 'tee' ? L.skin : top,
      skin: L.skin,
      glove: B.gloves,
      glow,
      big,
      knife: B.knife && side === 1,
    });
  const order = (o.bigL || 1) > (o.bigR || 1) ? [1, -1] : [-1, 1];
  for (const s of order)
    if (s === -1) arm(-1, o.lx, o.ly, o.glowL || 0, o.bigL || 1);
    else arm(1, o.rx, o.ry, o.glowR || 0, o.bigR || 1);
  if (o.white > 0) {
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = `rgba(255,255,255,${Math.min(0.75, o.white)})`;
    g.fillRect(-140, -150, 280, 180);
    g.globalCompositeOperation = 'source-over';
  }
  g.restore();
}
// You, from behind, at the bottom of the screen.
// o: { x, y (bottom), L, duck, lean, lx, ly, rx, ry (glove positions on screen), gl (glove colour), sl, sr (glove scale), stun }
function drawFighterBack(g, o) {
  const L = o.L,
    top = L.top || '#c8504a',
    sy = o.y - 50 + (o.duck || 0),
    x = o.x;
  g.save();
  g.globalAlpha = 0.9;
  g.translate(x, 0);
  g.rotate((o.lean || 0) * 0.14);
  g.translate(-x, 0);
  // back
  ftPath(
    g,
    [
      [x - 27, o.y + 6],
      [x - 31, sy + 22, x - 30, sy + 8],
      [x - 30, sy - 2, x - 15, sy - 4],
      [x + 15, sy - 4],
      [x + 30, sy - 2, x + 30, sy + 8],
      [x + 31, sy + 22, x + 27, o.y + 6],
    ],
    true,
  );
  ftInk(g, top, 2);
  g.save();
  g.clip();
  g.fillStyle = 'rgba(0,0,0,.2)';
  g.fillRect(x + 8, sy - 6, 30, 80);
  g.strokeStyle = 'rgba(0,0,0,.25)';
  g.lineWidth = 1.5;
  g.beginPath();
  g.moveTo(x, sy + 4);
  g.lineTo(x, o.y);
  g.stroke();
  g.restore();
  // neck, head
  g.beginPath();
  g.roundRect(x - 5.5, sy - 12, 11, 11, 3);
  ftInk(g, shade(L.skin, -0.15), 1.6);
  const hy = sy - 21,
    hr = 12.5;
  for (const s of [-1, 1]) {
    g.beginPath();
    g.ellipse(x + s * hr * 0.98, hy + 2, 2.6, 3.8, 0, 0, 7);
    ftInk(g, L.skin, 1.4);
  }
  g.beginPath();
  g.ellipse(x, hy, hr, hr * 1.1, 0, 0, 7);
  ftInk(g, L.skin, 2);
  const st = L.style || 'short';
  if (L.hat) {
    ftPath(
      g,
      [
        [x - hr * 1.04, hy + 1],
        [x - hr * 1.08, hy - hr * 1.3, x, hy - hr * 1.25],
        [x + hr * 1.08, hy - hr * 1.3, x + hr * 1.04, hy + 1],
      ],
      true,
    );
    ftInk(g, L.hatc || '#2a2a32');
  } else {
    const low = st === 'buzz' ? 0.35 : st === 'long' || st === 'dreads' || st === 'ponytail' ? 1.5 : 0.75;
    ftPath(
      g,
      [
        [x - hr * 1.03, hy - 1],
        [x - hr * 1.1, hy - hr * 1.32, x, hy - hr * 1.26],
        [x + hr * 1.1, hy - hr * 1.32, x + hr * 1.03, hy - 1],
        [x + hr * 0.9, hy + hr * low, x, hy + hr * low],
        [x - hr * 0.9, hy + hr * low, x - hr * 1.03, hy - 1],
      ],
      true,
    );
    ftInk(g, st === 'buzz' ? mixCol(L.skin, L.hair, 0.6) : L.hair);
    if (st === 'afro') {
      g.beginPath();
      g.arc(x, hy - 3, hr * 1.4, 0, 7);
      ftInk(g, L.hair);
    }
  }
  g.restore();
  // arms and gloves (not rotated with the lean, so punches travel straight)
  const arm = (side, fx, fy, s) =>
    ftArm(g, x + side * 26 + (o.lean || 0) * 4, sy + 8, fx, fy, -side, {
      aw: 9 * Math.max(0.75, s),
      fr: 10.5 * s,
      sleeve: L.ts === 'tee' ? L.skin : top,
      skin: L.skin,
      glove: o.gl,
      glow: 0,
    });
  arm(-1, o.lx, o.ly, o.sl || 1);
  arm(1, o.rx, o.ry, o.sr || 1);
}
// A five-point star.
function ftStar(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5,
      q = i % 2 ? r * 0.45 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.closePath();
  ftInk(g, fill, 1.2);
}
