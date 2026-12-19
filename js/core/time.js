'use strict';
// ---------- TIME ----------
function darkness() {
  const h = S.min / 60;
  if (h >= 7 && h < 17) return 0;
  if (h >= 17 && h < 20.5) return ((h - 17) / 3.5) * 0.8;
  if (h >= 5 && h < 7) return ((7 - h) / 2) * 0.8;
  return 0.8;
}
const isWeekday = () => (S.day - 1) % 7 < 5;
const marketOpen = () => isWeekday() && S.min >= 9.5 * 60 && S.min < 16 * 60;
function clockStr(m = S.min) {
  let h = Math.floor(m / 60) % 24,
    mm = Math.floor(m % 60);
  const ap = h < 12 ? 'am' : 'pm';
  const hh = h % 12 === 0 ? 12 : h % 12;
  return hh + ':' + String(mm).padStart(2, '0') + ap;
}

// Movement and other values that only matter while the page is open. They are not part of the save:
// `moving` and `wd` (distance walked, for the walk cycle) drive the player's animation, and `passed`
// is true from the 2am day end until the clock passes 6am, so one night ends one day.
const MV = {
  vx: 0,
  vy: 0,
  run: false,
  dust: 0,
  step: 0,
  puffs: [],
  tiredWarn: false,
  moving: false,
  wd: 0,
  passed: false,
};
// Seconds since the last frame (at most 0.05), set by frame() in js/main.js before anything is drawn.
// Drawing code that moves things uses it, so animations run at the same speed on 60 Hz and 120 Hz screens.
let frameDt = 1 / 60;
function drawPuffs(ox, oy, dt) {
  for (const p of MV.puffs) {
    p.t += dt;
  }
  MV.puffs = MV.puffs.filter((p) => p.t < 0.45 && p.sc === S.scene);
  for (const p of MV.puffs) {
    const a = 1 - p.t / 0.45,
      r = 2 + p.t * 9;
    vx.fillStyle = `rgba(225,210,185,${(a * 0.55).toFixed(2)})`;
    vx.beginPath();
    vx.arc(Math.round(p.x - ox), Math.round(p.y - oy - p.t * 6), r, 0, 7);
    vx.fill();
  }
}
