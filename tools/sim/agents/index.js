'use strict';
// Minigame agents for the headless sim (M2). Each one plays a minigame that is already on screen (or, for
// fishing and crates, starts it) through the game's own input handlers, in fake-timer time, at a chosen skill
// band. They never change a minigame's difficulty. See README.md.
const { BANDS, band, rng } = require('./skill');
const { playLock } = require('./lock');
const { playHold } = require('./hold');
const { playFishing } = require('./fishing');
const { playFight } = require('./fight');
const { playCrates } = require('./crates');
const { minigames } = require('./minigames');

// Which minigame is on screen right now, or null. Lets a planner hand control to the right agent.
const ACTIVE = `(()=>{if(typeof PO!=='undefined'&&PO)return 'fight';if(lockModal&&document.getElementById('lkz'))return 'lock';
if(lockModal&&document.getElementById('hgz'))return 'hold';if(typeof fishing!=='undefined'&&fishing)return 'fishing';
if(typeof CRT!=='undefined'&&CRT)return 'crates';return null})()`;
function active(sim) {
  return sim.ev(ACTIVE);
}

const PLAY = { lock: playLock, hold: playHold, fishing: playFishing, fight: playFight, crates: playCrates };
// Play whatever minigame is on screen. Returns null when none is.
function playActive(sim, opts = {}) {
  const g = active(sim);
  return g ? PLAY[g](sim, { ...opts, cast: false }) : null;
}

// Fights skip straight to a result when navigator.webdriver is set unless window.__brawlTest is on (see
// quickFights in js/systems/punchout.js). Call this once after boot so fights are really played.
function realFights(sim) {
  sim.ev('window.__brawlTest=true');
}

module.exports = {
  BANDS,
  band,
  rng,
  active,
  playActive,
  realFights,
  playLock,
  playHold,
  playFishing,
  playFight,
  playCrates,
  minigames,
};
