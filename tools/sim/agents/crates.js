'use strict';
// Loot crates (crReel in js/systems/crates.js). No skill involved: the reel lands where it lands and the loot
// is granted before it spins. The agent opens crates and either watches each reel to the end or skips it with
// Space after its reaction time, so a run spends a person's worth of sim time on them.
const { agent } = require('./common');

// Open crates and play the reel. opts.type opens one crate of that rarity ('common', 'rare', ...); without it
// every openable crate is opened at once. opts.watch = true sits through the reels instead of skipping.
// Returns {game, opened, pulls: [{crate, rarity, id}], sec}.
function playCrates(sim, opts = {}) {
  const A = agent(sim, 'crates', opts),
    max = opts.maxSec || 120;
  const before = sim.ev('cratesOpenable()');
  if (!before) return { game: 'crates', opened: 0, pulls: [], sec: 0 };
  sim.ev(opts.type ? `openCrate(${JSON.stringify(opts.type)})` : 'openAllCrates()');
  const pulls = sim.ev('CRT?CRT.list.map(x=>({crate:x.c,rarity:x.res.r,id:x.res.id||null})):[]');
  let skipAt = null;
  while (A.t < max && sim.ev('!!CRT')) {
    if (!opts.watch && skipAt == null) {
      skipAt = A.t + A.b.react + Math.abs(A.r.gauss()) * A.b.jitter;
      A.at(skipAt, () => {
        A.tap(' ');
        skipAt = null;
      });
    }
    A.step('clock');
  }
  sim.ev('closeModal()'); // the summary card
  return { game: 'crates', opened: before - sim.ev('cratesOpenable()'), pulls, sec: +A.t.toFixed(2) };
}

module.exports = { playCrates };
