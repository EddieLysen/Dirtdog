'use strict';
// ---------- LIGHTING: the time-of-day colour grade and cached light sprites ----------
// The town is multiplied by a sky colour that moves through the day: white at midday, warm in the
// late afternoon, dusky purple-blue in the evening, deep blue at night. The world (ground, buildings,
// treetops) gets the full grade; characters, markers and bubbles get only part of it, so they stay
// easy to read after dark. darkness() still drives how bright the lights are (drawLights).
const SKY = [
  [0, [70, 82, 150]],
  [4.5, [70, 82, 150]],
  [5.8, [140, 112, 160]],
  [6.8, [235, 205, 200]],
  [7.6, [255, 255, 255]],
  [15.2, [255, 255, 255]],
  [16.4, [255, 236, 204]],
  [17.4, [255, 206, 156]],
  [18.4, [196, 146, 172]],
  [19.4, [128, 110, 172]],
  [20.6, [80, 88, 156]],
  [24, [70, 82, 150]],
];
const SKY_KEEP = 0.42; // how much of the grade characters and bubbles get
const rgbStr = (c) => `rgb(${Math.round(c[0])},${Math.round(c[1])},${Math.round(c[2])})`;
let skyMemo = { m: -1, v: null };
// null in plain daylight (nothing to draw); otherwise { all, pre } multiply colours:
// `pre` goes over the world before characters are drawn, `all` over everything after.
function skyGrade(min = S.min) {
  const m = Math.floor(min);
  if (skyMemo.m === m) return skyMemo.v;
  const h = (((m / 60) % 24) + 24) % 24;
  let i = 0;
  while (i < SKY.length - 2 && SKY[i + 1][0] <= h) i++;
  const [h0, c0] = SKY[i],
    [h1, c1] = SKY[i + 1],
    f = clamp((h - h0) / (h1 - h0), 0, 1);
  const c = c0.map((v, k) => v + (c1[k] - v) * f);
  let v = null;
  if (c.some((x) => x < 253)) {
    const e = c.map((x) => 255 - (255 - x) * SKY_KEEP);
    const pre = c.map((x, k) => Math.min(255, (x * 255) / e[k])),
      dim = 1 - (pre[0] + pre[1] + pre[2]) / 765;
    // the leaves are tinted toward a dark shade of the sky instead of multiplied: close enough, and cheaper
    v = {
      all: rgbStr(e),
      pre: rgbStr(pre),
      leaf: rgbStr(pre.map((x) => x * 0.3)),
      leafA: Math.min(0.9, dim * 1.15),
    };
  }
  skyMemo = { m, v };
  return v;
}
function skyFill(col) {
  vx.save();
  vx.globalCompositeOperation = 'multiply';
  vx.fillStyle = col;
  vx.fillRect(0, 0, VW, VH);
  vx.restore();
}
// The treetop layer gets the world's grade too. It's drawn over the characters, so only the part
// of the view that has leaves in it is copied to a small canvas and tinted there ('source-atop'
// keeps the tint inside the leaves). canopyCells marks which 64px cells hold any canopy at all.
let canopySc = null,
  canopyScG = null,
  canopyCells = null;
const CC = 64;
function canopyIndex() {
  const cw = Math.ceil(WW / CC),
    ch = Math.ceil(WH / CC),
    cells = new Uint8Array(cw * ch);
  let d = null;
  try {
    d = cg.getImageData(0, 0, WW, WH).data;
  } catch (e) {}
  if (!d || d.length !== WW * WH * 4) cells.fill(1);
  else
    for (let y = 0; y < WH; y++)
      for (let x = 0; x < WW; x++)
        if (d[(y * WW + x) * 4 + 3]) cells[((y / CC) | 0) * cw + ((x / CC) | 0)] = 1;
  return (canopyCells = { cw, cells });
}
function drawCanopy(ox, oy, gr) {
  if (!canopyCells) canopyIndex();
  if (!gr) return vx.drawImage(canopy, ox, oy, VW, VH, 0, 0, VW, VH);
  const { cw, cells } = canopyCells;
  let x0 = 1e9,
    y0 = 1e9,
    x1 = -1,
    y1 = -1;
  for (let cy = Math.floor(oy / CC); cy * CC < oy + VH; cy++)
    for (let cx = Math.floor(ox / CC); cx * CC < ox + VW; cx++)
      if (cells[cy * cw + cx]) {
        x0 = Math.min(x0, cx);
        y0 = Math.min(y0, cy);
        x1 = Math.max(x1, cx);
        y1 = Math.max(y1, cy);
      }
  if (x1 < 0) return;
  const sx = Math.max(ox, x0 * CC),
    sy = Math.max(oy, y0 * CC),
    w = Math.min(ox + VW, (x1 + 1) * CC) - sx,
    h = Math.min(oy + VH, (y1 + 1) * CC) - sy;
  if (w <= 0 || h <= 0) return;
  if (!canopySc || canopySc.width < VW || canopySc.height < VH) [canopySc, canopyScG] = mk(VW, VH);
  const g = canopyScG;
  g.globalCompositeOperation = 'source-over';
  g.clearRect(0, 0, w, h);
  g.drawImage(canopy, sx, sy, w, h, 0, 0, w, h);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = gr.leaf;
  g.globalAlpha = gr.leafA;
  g.fillRect(0, 0, w, h);
  g.globalAlpha = 1;
  vx.drawImage(canopySc, 0, 0, w, h, sx - ox, sy - oy, w, h);
}
// Soft round light, drawn once per colour and size and then stamped with 'lighter'.
const glowArt = new Map();
function glowSprite(col, rx, ry, a0 = 0.45) {
  const key = col + rx + ',' + ry + ',' + a0;
  let c = glowArt.get(key);
  if (c) return c;
  const [cc, g] = mk(rx * 2, ry * 2);
  g.setTransform(1, 0, 0, ry / rx, 0, 0);
  const gr = g.createRadialGradient(rx, rx, 0, rx, rx, rx);
  const n = parseInt(col.slice(1), 16),
    rgb = `${n >> 16},${(n >> 8) & 255},${n & 255}`;
  gr.addColorStop(0, `rgba(${rgb},${a0})`);
  gr.addColorStop(0.45, `rgba(${rgb},${a0 * 0.45})`);
  gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr;
  g.fillRect(0, 0, rx * 2, rx * 2);
  glowArt.set(key, cc);
  return cc;
}
// Which windows are lit at this minute: each comes on at its own time between 5:15 and 8pm, and
// a little under half go dark again between 11pm and 2am.
function windowLit(w, m) {
  if (!w.lit) return false;
  if (w.shop) return true;
  const on = 1035 + Math.floor(hash(w.x, w.y, 21) * 165),
    off = hash(w.x, w.y, 22) < 0.45 ? 1380 + Math.floor(hash(w.y, w.x, 23) * 180) : 1440 + 390;
  if (m >= on) return off >= 1440 || m < off;
  return off > 1440 && m < off - 1440;
}
