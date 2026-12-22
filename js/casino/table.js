'use strict';
// ===================== TABLE GAMES (full-screen) =====================
// Real randomness: crypto RNG for shuffles and spins. Nothing reacts to your bets or streaks.
const crand = (n) => {
  const a = new Uint32Array(1);
  const lim = Math.floor(4294967296 / n) * n;
  let v;
  do {
    crypto.getRandomValues(a);
    v = a[0];
  } while (v >= lim);
  return v % n;
};
function cshuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crand(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const TW = 960,
  TH = 510;
let TB = null; // {kind, draw, key, click, bar}
// Tables whose phone controls fold into a rail (css/touch.css), and whether the full panel is slid open
const TBL_RAIL = { cr: 1, rl: 1 };
let tblRailOpen = false;
// The name of the bet under the pointer. A finger covers the spot it's on, so while a
// finger aims (TB.aim) the label is drawn big and well above it.
function tblHoverLabel(x, s) {
  const [mx, my] = TB.mouse;
  if (!TB.aim) return tText(x, s, mx + 14, my - 14, 13, '#ffd77a', 'left', 'Nunito', 900, ['#0b060e', 4]);
  x.font = '900 34px Nunito';
  const half = x.measureText(s).width / 2 + 12;
  const X = Math.max(half, Math.min(TW - half, mx)),
    Y = my > 130 ? my - 90 : my + 110;
  tText(x, s, X, Y, 34, '#ffd77a', 'center', 'Nunito', 900, ['#0b060e', 8]);
}
// Touch has no Space key: "Space deals" becomes "Tap Deal", "Space to spin" "Tap Spin"
function tblTouchWords(s) {
  return s.replace(
    /\bSpace (?:to )?([a-z]+)/g,
    (m, v) => `Tap <b>${v[0].toUpperCase()}${v.slice(1).replace(/(?<=[ld])s$/, '')}</b>`,
  );
}
const tsleep = (ms) => new Promise((r) => setTimeout(r, ms));
function tblOpen(kind) {
  TB = { kind, anims: [], t0: performance.now() };
  tblRailOpen = false;
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  const el = $('tbl');
  el.dataset.k = kind; // picks the felt that matches this table's card on the floor (css/tables.css)
  el.style.display = 'flex';
  addEventListener('keydown', tblKey, true);
  if (kind === 'bj') bjInit();
  else if (kind === 'cr') crInit();
  else if (kind === 'sl') slInit();
  else if (kind === 'dl') dlInit();
  else rlInit();
  tblBar();
  tblClock();
  requestAnimationFrame(tblFrame);
}
// Leaving a table goes back to the casino floor; menu false leaves the casino menu closed too (last call).
function tblClose(menu = true) {
  removeEventListener('keydown', tblKey, true);
  $('tbl').style.display = 'none';
  TB = null;
  modalOpen = false;
  if (menu) casinoMenu();
}
// The time of night in the table's corner: casino play moves the clock (casinoClock in js/casino/casino.js)
function tblClock() {
  const el = $('tblclk');
  if (el) el.textContent = clockStr();
}
function tblKey(e) {
  if (!TB) return;
  const k = e.key.toLowerCase();
  if (k.startsWith('f') && k.length > 1) return;
  e.preventDefault();
  e.stopImmediatePropagation();
  if (e.repeat) return;
  if (TB.kind === 'bj') bjKey(k);
  else if (TB.kind === 'cr') crKey(k);
  else if (TB.kind === 'sl') slKey(k);
  else if (TB.kind === 'dl') dlKey(k);
  else rlKey(k);
}
function tblFrame(now) {
  if (!TB) return;
  const c = $('tblc'),
    x = c.getContext('2d');
  x.imageSmoothingEnabled = false;
  TB.now = now;
  if (TB.kind === 'bj') bjDrawScene(x, now);
  else if (TB.kind === 'cr') crDrawScene(x, now);
  else if (TB.kind === 'sl') slDrawScene(x, now);
  else if (TB.kind === 'dl') dlDrawScene(x, now);
  else rlDrawScene(x, now);
  requestAnimationFrame(tblFrame);
}
function tblBar() {
  if (!TB) return;
  const b =
    TB.kind === 'bj'
      ? bjBarHTML()
      : TB.kind === 'cr'
        ? crBarHTML()
        : TB.kind === 'sl'
          ? slBarHTML()
          : TB.kind === 'dl'
            ? dlBarHTML()
            : rlBarHTML();
  // Touch hides the key hints, so drop them before tw() turns them into words
  $('tblbar').innerHTML =
    tw(TOUCH ? tblTouchWords(b.html.replace(/<kbd>[^<]*<\/kbd>/g, '')) : b.html) +
    (TOUCH && TBL_RAIL[TB.kind]
      ? `<button type="button" class="tmore">${tblRailOpen ? 'Less ▸' : 'More'}</button>`
      : '');
  // On a phone, craps and roulette keep their controls in a thin rail so the felt gets the width:
  // chips, Roll or Spin and leave. "More" slides the whole panel (the other bets, the messages) over the felt.
  const more = $('tblbar').querySelector('.tmore');
  if (more)
    more.onclick = () => {
      tblRailOpen = !tblRailOpen;
      tblBar();
    };
  $('tbl').classList.toggle('rail-open', !!more && tblRailOpen);
  // Bet sizes ($5, $25...) are drawn as poker chips, in the same colors as the chips on the felt
  $('tblbar')
    .querySelectorAll('button.tb')
    .forEach((el) => {
      const m = /^\$([\d,]+)$/.exec(el.firstChild?.nodeType === 3 ? el.firstChild.textContent : '');
      const col = m && CHIP_COL[+m[1].replace(/,/g, '')];
      if (!col) return;
      el.classList.add('tchip');
      if (col === '#f3ead8') el.classList.add('light');
      el.style.setProperty('--chip', col);
      if (col === '#f3ead8') el.style.setProperty('--chipt', '#2a1606');
    });
  $('tblbar')
    .querySelectorAll('[data-t]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const f = b.acts[+el.dataset.t];
          if (f && !el.disabled) f();
        }),
    );
}
// drawing helpers (full-res canvas, chunky pixel look)
const TP = 3;
// Chip colors by value, shared by the stacks on the felt and the chip buttons in the bar
const CHIP_COL = { 500: '#7a3ab0', 100: '#1a1418', 25: '#3a8a3a', 5: '#c03a3a', 1: '#f3ead8' };
const CHIP_DEN = Object.entries(CHIP_COL)
  .map(([v, c]) => [+v, c])
  .sort((a, b) => b[0] - a[0]);
function tpx(x, X, Y, W, H, c) {
  x.fillStyle = c;
  x.fillRect(Math.round(X), Math.round(Y), Math.round(W), Math.round(H));
}
function tText(x, s, X, Y, size, col, align = 'center', font = 'Nunito', w = 900, stroke) {
  x.font = `${w} ${size}px ${font}`;
  x.textAlign = align;
  x.textBaseline = 'middle';
  if (stroke) {
    x.lineWidth = stroke[1];
    x.strokeStyle = stroke[0];
    x.lineJoin = 'round';
    x.strokeText(s, X, Y);
  }
  x.fillStyle = col;
  x.fillText(s, X, Y);
}
function drawCard(x, c, X, Y, w, h, faceUp = true, flip = 1) {
  const cx = X + w / 2,
    ww = w * Math.abs(flip);
  X = cx - ww / 2;
  tpx(x, X - TP, Y - TP, ww + 2 * TP, h + 2 * TP, '#140c14');
  if (!faceUp || flip < 0) {
    tpx(x, X, Y, ww, h, '#8a1f2a');
    tpx(x, X + TP, Y + TP, ww - 2 * TP, h - 2 * TP, '#b0303a');
    x.fillStyle = '#e8c070';
    for (let i = X + 2 * TP; i < X + ww - 2 * TP; i += 3 * TP)
      for (let j = Y + 2 * TP; j < Y + h - 2 * TP; j += 3 * TP) x.fillRect(i, j, TP, TP);
    return;
  }
  tpx(x, X, Y, ww, h, '#fbf6ea');
  tpx(x, X, Y + h - 2 * TP, ww, 2 * TP, '#e0d6c0');
  if (ww < w * 0.5) return;
  const r = c.slice(0, -1),
    s = c.slice(-1),
    col = /[♥♦]/.test(s) ? '#c8302a' : '#1a1418';
  tText(x, r, X + w * 0.08, Y + h * 0.13, Math.round(w * 0.3), col, 'left');
  tText(x, s, X + w * 0.1, Y + h * 0.32, Math.round(w * 0.24), col, 'left', 'Nunito', 700);
  tText(x, s, X + w * 0.56, Y + h * 0.64, Math.round(w * 0.5), col, 'center', 'Nunito', 700);
}
function drawChipStack(x, X, Y, amt, scale = 1) {
  let k = 0;
  let left = amt;
  const stacks = [];
  for (const [v, c] of CHIP_DEN) {
    while (left >= v && stacks.length < 14) {
      stacks.push(c);
      left -= v;
    }
  }
  const rx = 13 * scale,
    ry = 6 * scale;
  stacks.forEach((c, i) => {
    const yy = Y - i * 4 * scale;
    x.fillStyle = '#140c14';
    x.beginPath();
    x.ellipse(X, yy + 2 * scale, rx + 2, ry + 2, 0, 0, 7);
    x.fill();
    x.fillStyle = c;
    x.beginPath();
    x.ellipse(X, yy, rx, ry, 0, 0, 7);
    x.fill();
    x.strokeStyle = c === '#f3ead8' ? '#7a5a3a' : '#f3ead8';
    x.setLineDash([3 * scale, 3 * scale]);
    x.lineWidth = 2;
    x.beginPath();
    x.ellipse(X, yy, rx - 1, ry - 1, 0, 0, 7);
    x.stroke();
    x.setLineDash([]);
  });
  return stacks.length;
}
const BOKEH = Array.from({ length: 34 }, (_, i) => ({
  x: (i * 97) % TW,
  y: (i * 53) % 170,
  r: 4 + (i % 4) * 3,
  c: ['#ffd27a', '#ff6fd8', '#5ff2ff', '#ffb070'][i % 4],
  p: i,
}));

// what the casino tests look at
window.__t = {
  get SL() {
    return SL;
  },
  get DL() {
    return DL;
  },
  get CR() {
    return CR;
  },
  get BJS() {
    return BJS;
  },
  get RL() {
    return RL;
  },
  get TB() {
    return TB;
  },
  rlBetAt: (X, Y) => rlBetAt(X, Y),
  crPullAll: () => crPullAll(),
};
