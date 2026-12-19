'use strict';
// The lock bar (lockGame in js/systems/crime.js): pickpockets, car doors, houses, safes and catch with Nathan.
// A marker sweeps back and forth; press E when it is inside the gold zone. The agent watches the marker,
// works out its speed, plans the press for when the marker should cross the middle of the zone and presses
// a little early or late by its jitter. Now and then it just presses at the wrong time (err).
const { agent } = require('./common');

const READ = `(()=>{const z=document.getElementById('lkz'),m=document.getElementById('lkm'),p=document.getElementById('lkp');
if(!lockModal||!z||!m)return null;return {a:parseFloat(z.style.left)/100,w:parseFloat(z.style.width)/100,x:parseFloat(m.style.left)/100,
pins:p?p.children.length:0,hits:p?p.querySelectorAll('.pin.on').length:0}})()`;

// When will a marker at x moving at v (per second, signed) next cross c? Bounces off 0 and 1 like the game.
function crossings(x, v, c, horizon) {
  const out = [],
    dt = 0.002;
  let t = 0,
    px = x;
  while (t < horizon && out.length < 4) {
    let nx = px + v * dt;
    if (nx > 1) ((nx = 2 - nx), (v = -v));
    if (nx < 0) ((nx = -nx), (v = -v));
    if ((px - c) * (nx - c) <= 0 && px !== nx) out.push(t + dt);
    px = nx;
    t += dt;
  }
  return out;
}

// Play one lock bar that is already on screen. Returns {game, ok, hits, pins, presses, sec}.
function playLock(sim, opts = {}) {
  const A = agent(sim, 'lock', opts),
    b = A.b,
    max = opts.maxSec || 60;
  const first = sim.ev(READ);
  if (!first) return { game: 'lock', ok: false, error: 'no lock bar on screen' };
  let last = first,
    plan = null, // sim time of the planned press
    zoneKey = '',
    presses = 0;
  while (A.t < max) {
    const o = sim.ev(READ);
    if (!o) break;
    last = o;
    const k = o.a.toFixed(4) + ':' + o.hits;
    if (k !== zoneKey) ((zoneKey = k), (plan = null), (A.todo = [])); // the zone moved: plan afresh
    const p = A.look(o);
    // speed over the last few frames the agent has noticed, as long as the marker kept going one way
    const i = p ? A.seen.indexOf(p) : -1;
    if (plan == null && i > 0 && p.o.a.toFixed(4) + ':' + p.o.hits === zoneKey) {
      let j = i;
      const dir = Math.sign(p.o.x - A.seen[i - 1].o.x);
      const mid = (x) => x > 0.002 && x < 0.998; // a frame on a wall has lost part of its step
      while (
        j > 0 &&
        i - j < 12 &&
        mid(A.seen[j - 1].o.x) &&
        Math.sign(A.seen[j].o.x - A.seen[j - 1].o.x) === dir
      )
        j--;
      const q = A.seen[j],
        v = (p.o.x - q.o.x) / (p.t - q.t);
      if (dir && i - j >= 3 && mid(p.o.x) && Math.abs(v) > 0.05) {
        const c = p.o.a + p.o.w / 2,
          late = A.t - p.t; // what the agent saw is this old
        const ts = crossings(p.o.x, v, c, 4)
          .map((x) => x - late)
          .filter((x) => x > 0.03);
        // like a person, commit to a press only on the marker's final approach
        if (ts.length && ts[0] <= 0.45) {
          let at = A.t + ts[0] + A.r.gauss() * b.jitter;
          if (A.r.chance(b.err)) at += (A.r.chance(0.5) ? -1 : 1) * (0.08 + A.r() * 0.2); // fumbled it
          plan = Math.max(A.t, at);
          A.at(plan, () => {
            presses++;
            if (A.log) {
              const n = sim.ev(READ);
              A.note(`press at x=${n.x.toFixed(3)} zone ${n.a.toFixed(3)}..${(n.a + n.w).toFixed(3)}`);
            }
            A.tap('e');
          });
          A.note(
            `plan press in ${(plan - A.t).toFixed(3)}s (saw x=${p.o.x.toFixed(3)} at ${p.t.toFixed(3)}, v=${v.toFixed(3)}, c=${c.toFixed(3)}, frames=${i - j})`,
          );
        }
      }
    }
    A.step('clock');
  }
  for (let n = 0; n < 30 && sim.ev(READ); n++) A.step('clock');
  // a hit redraws the pins at once and the bar closes 160 ms later, so the last frame read has every pin
  const ok = last.hits >= last.pins;
  return { game: 'lock', ok, hits: last.hits, pins: last.pins, presses, sec: +A.t.toFixed(2), log: A.log };
}

module.exports = { playLock, crossings };
