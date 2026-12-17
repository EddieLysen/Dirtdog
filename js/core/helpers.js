'use strict';
// Dev tools (js/dev/dev.js) mute toasts until this time while they change state.
let devQuietUntil = 0;
// ---------- helpers ----------
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const rnd = () => Math.random();
const pick = (a) => a[Math.floor(rnd() * a.length)];
const pick2 = (a, f) => a[Math.floor(f) % a.length];
const randn = () => {
  let u = 0,
    v = 0;
  while (!u) u = rnd();
  while (!v) v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// One shared formatter: same output as toLocaleString(), but much cheaper (the HUD calls this every frame).
const NUMFMT = new Intl.NumberFormat();
const fmt = (n) => '$' + NUMFMT.format(Math.floor(n));
// Sets an element's text only when it changed, so per-frame UI code doesn't touch the DOM for nothing.
function setText(el, t) {
  t = String(t);
  if (el.textContent !== t) el.textContent = t;
}
function shade(hex, a) {
  let n = parseInt(hex.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  if (a < 0) {
    r *= 1 + a;
    g *= 1 + a;
    b *= 1 + a;
  } else {
    r += (255 - r) * a;
    g += (255 - g) * a;
    b += (255 - b) * a;
  }
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
};
const $ = (id) => document.getElementById(id);
