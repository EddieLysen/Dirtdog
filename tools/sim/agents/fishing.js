'use strict';
// Fishing (js/leisure/fishing.js). Cast, wait for the bite, press E inside the one-second bite window, then
// keep the fish inside the green bar: holding lifts the bar, letting go drops it. Hard fish (4 stars and up)
// also strain the line when you hold while they run, and it snaps at full tension.
// The agent strikes after its reaction time, holds while it thinks the fish is above the bar's middle, reads
// the fish late (react), a little wrong (noise), allows for its delay by reading where the fish is heading
// (lead) and eases off once the line is redder than its band's tension limit. Fishing runs inside the game's
// update(), so the agent steps time with the harness's advance().
const { agent } = require('./common');

const READ = `(()=>{const F=fishing;if(!F)return null;return {md:modalOpen,ph:F.phase,fy:F.fy,fv:F.fv,bp:F.bp,barH:F.barH,H:F.H,ten:F.ten||0,
d:F.fish?F.fish.diff:0,prog:F.prog||0}})()`;
const STATS = `({fished:S.stats.fished||0,snaps:S.stats.snaps||0,perfect:S.stats.perfectFish||0})`;

// Play one cast. If no line is out and opts.cast is true (the default), it casts with interact(), so stand at
// the water with a rod in hand first. Returns {game, outcome, diff, perfect, sec}; outcome is 'caught',
// 'snapped', 'escaped' (got off the line), 'missed' (struck too late or never got a bite) or 'other'
// (trash, or a fish too big for the rod), or 'interrupted' when a menu opened mid-cast (the line is still out;
// close the menu and call playFishing again with cast: false).
function playFishing(sim, opts = {}) {
  const A = agent(sim, 'fishing', opts),
    b = A.b,
    max = opts.maxSec || 90;
  const s0 = sim.ev(STATS);
  if (!sim.ev('!!fishing') && opts.cast !== false) {
    // only cast when the thing in reach really is the water: E next to a passer-by would pick their pocket
    const it = sim.ev('(()=>{const i=getInteractable();return i?i.label:""})()');
    if (!/cast/i.test(it))
      return { game: 'fishing', outcome: 'none', error: `not at the water (E would: ${it || 'nothing'})` };
    sim.ev('interact()');
  }
  let o = sim.ev(READ);
  if (!o) return { game: 'fishing', outcome: 'none', error: 'no line in the water' };
  let interrupted = false,
    struck = false,
    hit = false,
    diff = 0,
    sawGame = false,
    slipUntil = -1,
    nextThink = 0;
  while (A.t < max) {
    o = sim.ev(READ);
    if (!o) break;
    // the game stops update() while a menu is up (a text, a level-up): hand back rather than fish blind
    if (o.md) {
      interrupted = true;
      break;
    }
    const p = A.look(o);
    if (o.ph === 'bite' && !struck) {
      // the "!" is visible now; the hand moves after the agent's reaction time
      struck = true;
      A.at(A.t + b.react + Math.abs(A.r.gauss()) * b.jitter, () => {
        hit = sim.ev("!!fishing&&fishing.phase==='bite'");
        A.tap('e');
      });
    }
    if (o.ph === 'game') {
      sawGame = true;
      diff = o.d;
      if (p && p.o.ph === 'game' && A.t >= nextThink) {
        nextThink = A.t + 0.03 + A.r() * 0.03;
        const late = A.t - p.t,
          y = p.o.fy + p.o.fv * late * b.lead + A.r.gauss() * b.noise * p.o.H,
          mid = p.o.bp + p.o.barH / 2;
        let want = y > mid;
        // the line turning red is easy to see, so tension is read without the delay
        if (o.d >= 4 && o.ten >= b.tension && o.fv < -30) want = false;
        if (A.t < slipUntil) want = !want;
        else if (A.r.chance(b.err * 0.25)) slipUntil = A.t + 0.12 + A.r() * 0.2;
        A.key(' ', want);
      }
    }
    A.step('update');
  }
  A.releaseAll();
  const s1 = sim.ev(STATS);
  const outcome = interrupted
    ? 'interrupted'
    : s1.fished > s0.fished
      ? 'caught'
      : s1.snaps > s0.snaps
        ? 'snapped'
        : sawGame
          ? 'escaped'
          : !hit
            ? 'missed'
            : 'other';
  return {
    game: 'fishing',
    outcome,
    diff,
    perfect: s1.perfect > s0.perfect,
    struck: hit,
    sec: +A.t.toFixed(2),
  };
}

module.exports = { playFishing };
