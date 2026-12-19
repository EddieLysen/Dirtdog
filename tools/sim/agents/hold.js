'use strict';
// The hold bar (holdGame in js/systems/lab.js): cooking at the lab bench and Rook's flying run. Holding
// raises the marker, letting go lets it fall, and the green zone drifts. Score = share of the time inside.
// The agent holds while it thinks the marker is below the middle of the zone. It reads the bar late
// (react), a little wrong (noise), and allows for its own delay by reading the marker's drift (lead).
// A mistake (err) is a short wrong-way hold.
const { agent } = require('./common');

const READ = `(()=>{const z=document.getElementById('hgz'),m=document.getElementById('hgm'),p=document.getElementById('hgp');
if(!lockModal||!z||!m)return null;return {a:parseFloat(z.style.left)/100||0,w:parseFloat(z.style.width)/100||0,x:parseFloat(m.style.left)/100||0,
pct:p?parseFloat(p.textContent)||0:0}})()`;

// Play one hold bar that is already on screen. Returns {game, score, sec}; score is 0..1 like the game's.
function playHold(sim, opts = {}) {
  const A = agent(sim, 'hold', opts),
    b = A.b,
    max = opts.maxSec || 30;
  let last = sim.ev(READ);
  if (!last) return { game: 'hold', score: 0, error: 'no hold bar on screen' };
  let slipUntil = -1,
    slipHold = false,
    nextThink = 0;
  while (A.t < max) {
    const o = sim.ev(READ);
    if (!o) break;
    last = o;
    const p = A.look(o);
    if (p && A.t >= nextThink) {
      nextThink = A.t + 0.03 + A.r() * 0.03; // a person re-decides a few dozen times a second, not every frame
      const i = A.seen.indexOf(p),
        q = i > 0 ? A.seen[i - 1] : p,
        dt = p.t - q.t || 1,
        late = A.t - p.t;
      const x = p.o.x + ((p.o.x - q.o.x) / dt) * late * b.lead + A.r.gauss() * b.noise;
      const c = p.o.a + p.o.w / 2 + (((p.o.a - q.o.a) / dt) * late + A.r.gauss() * b.noise * 0.5) * b.lead;
      let want = x < c;
      if (A.t < slipUntil) want = slipHold;
      else if (A.r.chance(b.err * 0.25)) {
        slipUntil = A.t + 0.12 + A.r() * 0.2;
        slipHold = !want;
        want = slipHold;
      }
      A.key(' ', want);
    }
    A.step('clock');
  }
  A.releaseAll();
  return { game: 'hold', score: +(last.pct / 100).toFixed(3), sec: +A.t.toFixed(2) };
}

module.exports = { playHold };
