'use strict';
// What every agent shares: the skill band, its own dice, a sim-time clock, delayed perception, scheduled
// presses and real keyboard input. Agents play through the same key handlers a person uses and never touch
// a minigame's numbers.
const { band, rng } = require('./skill');

// ms per step: one display frame. Fake timers fire requestAnimationFrame every 16 ms, so stepping by exactly
// that keeps every step to one game frame and the marker never looks a frame stale.
const FRAME = 16;

function agent(sim, game, opts = {}) {
  const A = {
    sim,
    game,
    b: band(opts.skill),
    r: rng(`${game}:${opts.seed == null ? 1 : opts.seed}`),
    t: 0, // sim seconds since the agent started
    seen: [], // [{t, o}] what was on screen each frame
    todo: [], // [{at, fn}] presses waiting for their moment
    held: {},
    log: opts.log ? [] : null,
  };
  const w = sim.w;
  A.key = (k, down) => {
    if (!!A.held[k] === down) return;
    A.held[k] = down;
    w.dispatchEvent(
      new w.KeyboardEvent(down ? 'keydown' : 'keyup', { key: k, bubbles: true, cancelable: true }),
    );
  };
  A.tap = (k) => {
    A.note('tap ' + k);
    A.key(k, true);
    A.key(k, false);
  };
  A.releaseAll = () => Object.keys(A.held).forEach((k) => A.key(k, false));
  A.at = (sec, fn) => A.todo.push({ at: sec, fn });
  A.note = (s) => A.log && A.log.push(`${A.t.toFixed(3)} ${s}`);
  // Remember what is on screen now, and return what the agent has had time to notice (react seconds ago).
  A.look = (o) => {
    A.seen.push({ t: A.t, o });
    if (A.seen.length > 240) A.seen.shift();
    const cut = A.t - A.b.react;
    let p = null;
    for (const s of A.seen) {
      if (s.t <= cut + 1e-9) p = s;
      else break;
    }
    return p;
  };
  // Run due presses, then let one frame of sim time pass. With the harness's realtime() that is one turn of
  // the game's own browser loop, which runs requestAnimationFrame minigames (lock bar, hold bar, fights,
  // crates) and update() (fishing) the way a browser would. Without it, `how` picks a bare clock tick for the
  // first kind or advance() for fishing.
  A.step = (how = 'clock') => {
    const due = A.todo.filter((x) => x.at <= A.t + 1e-9);
    if (due.length) {
      A.todo = A.todo.filter((x) => x.at > A.t + 1e-9);
      due.sort((a, b) => a.at - b.at).forEach((x) => x.fn());
    }
    if (sim.realtime)
      sim.realtime(FRAME); // the harness's browser loop: one real frame, update() included
    else if (how === 'update') sim.advance(FRAME / 1000);
    else sim.clock.tick(FRAME);
    A.t += FRAME / 1000;
  };
  return A;
}

module.exports = { agent, FRAME };
