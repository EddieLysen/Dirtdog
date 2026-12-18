'use strict';
// Cops see in a cone in front of them. Standing in it while you're holding builds their
// suspicion ("?" over their head); when it fills they roll to stop you, the same odds as before.
// Right up close they notice you from any side. Wanted stars come from heat, warrants and chases.
const COP_FOV = 0.68; // half-angle in radians (about 39 degrees)
const copRange = () => T * (4.5 + S.heat / 40);
function copFacing(n) {
  if (n.dir === 'up') return [0, -1];
  if (n.dir === 'down') return [0, 1];
  return [n.face || 1, 0];
}
function copSees(n, pd) {
  if (pd < T * 1.4) return true;
  if (pd > copRange()) return false;
  const [fx, fy] = copFacing(n);
  return ((S.px - n.x) * fx + (S.py - n.y) * fy) / pd > Math.cos(COP_FOV);
}
// Called for each cop each frame; returns true when suspicion is full and the cop should roll.
function copSuspicion(n, dt, pd, holding) {
  const sees = holding && copSees(n, pd);
  n.sees = sees;
  if (sees)
    n.sus = Math.min(
      1,
      (n.sus || 0) + dt * (pd < T * 2 ? 2.2 : 1.25) * (scannerOn() ? 0.7 : 1) * (1 - petFx('sus')),
    );
  else n.sus = Math.max(0, (n.sus || 0) - dt * 0.6);
  return n.sus >= 1;
}
const showCones = () =>
  S.scene === 'town' && (productTotal() > 0 || S.heat >= 25 || npcs.some((c) => c.chase));
function drawCopCones(ox, oy) {
  if (!showCones()) return;
  const r = copRange();
  for (const n of npcs) {
    if (n.type !== 'cop') continue;
    if (Math.hypot(n.x - S.px, n.y - S.py) > T * 18) continue;
    const [fx, fy] = copFacing(n),
      a = Math.atan2(fy, fx),
      x = n.x - ox,
      y = n.y - oy - 6;
    const col = n.chase ? '232,58,48' : n.sees ? '255,170,40' : '255,240,200';
    const g = vx.createRadialGradient(x, y, 4, x, y, r);
    g.addColorStop(0, `rgba(${col},${n.chase ? 0.32 : n.sees ? 0.3 : 0.16})`);
    g.addColorStop(1, `rgba(${col},0)`);
    vx.fillStyle = g;
    vx.beginPath();
    vx.moveTo(x, y);
    vx.arc(x, y, r, a - COP_FOV, a + COP_FOV);
    vx.closePath();
    vx.fill();
  }
}
function drawCopSuspicion(ox, oy) {
  for (const n of npcs) {
    if (n.type !== 'cop' || n.chase || !(n.sus > 0.05)) continue;
    const x = Math.round(n.x - ox),
      y = Math.round(n.y - oy - 42);
    vx.fillStyle = '#140c14';
    vx.fillRect(x - 6, y - 2, 12, 14);
    vx.fillStyle = '#3a2a2a';
    vx.fillRect(x - 5, y - 1, 10, 12);
    const h = Math.round(12 * n.sus);
    vx.fillStyle = n.sus > 0.7 ? '#e83a30' : '#ffaa28';
    vx.fillRect(x - 5, y + 11 - h, 10, h);
    vx.fillStyle = '#fff';
    vx.font = 'bold 10px monospace';
    vx.textAlign = 'center';
    pxText(vx, '?', x, y + 9, 8);
  }
}
// 0-5 wanted stars
function wantedStars() {
  let s = S.heat >= 95 ? 4 : S.heat >= 75 ? 3 : S.heat >= 50 ? 2 : S.heat >= 25 ? 1 : 0;
  if (S.warrant && S.day < S.warrant) s++;
  if (npcs.some((c) => c.chase)) s++;
  return Math.min(5, s);
}
function starsHtml() {
  const n = wantedStars(),
    chase = npcs.some((c) => c.chase);
  return `<span class="stars${chase ? ' hot' : ''}" title="Wanted level: heat, warrants and chases">${[
    0, 1, 2, 3, 4,
  ]
    .map((i) => `<i class="${i < n ? 'on' : ''}">★</i>`)
    .join('')}</span>`;
}
