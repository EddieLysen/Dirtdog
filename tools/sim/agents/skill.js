'use strict';
// Skill bands for the minigame agents. Every agent reads the same five knobs:
//   react   seconds between something happening on screen and the agent acting on it (bites, punch tells)
//   jitter  standard deviation, in seconds, of a planned press (lock bar timing, dodges)
//   err     chance per decision of a plain mistake (wrong dodge, a stray press, a wrong-way hold)
//   noise   how far off the agent's read of a bar is, as a fraction of the bar (hold game, fishing)
//   lead    how much the agent allows for its own reaction delay by reading where things are heading (0 to 1)
//   tension fishing only: how red the line gets before the agent eases off (1 = never)
// Numbers are a first guess from human reaction-time ranges and are meant to be tuned against real play.
const BANDS = {
  weak: { react: 0.3, jitter: 0.06, err: 0.1, noise: 0.04, lead: 0, tension: 0.92 },
  median: { react: 0.22, jitter: 0.035, err: 0.04, noise: 0.02, lead: 0.5, tension: 0.78 },
  strong: { react: 0.16, jitter: 0.018, err: 0.01, noise: 0.01, lead: 1, tension: 0.62 },
};

// Pick a band by name ('weak', 'median', 'strong') or pass an object; missing knobs come from median.
function band(skill) {
  if (skill && typeof skill === 'object') return { ...BANDS.median, ...skill };
  const b = BANDS[skill || 'median'];
  if (!b) throw new Error(`unknown skill band "${skill}" (use weak, median or strong)`);
  return { ...b };
}

// The agents' own random numbers, kept apart from the game's so an agent never shifts the game's dice.
function rng(seed) {
  let a = typeof seed === 'string' ? hash(seed) : seed >>> 0 || 1;
  const next = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  next.gauss = () => {
    const u = next() || 1e-9,
      v = next();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  next.chance = (p) => next() < p;
  return next;
}
function hash(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

module.exports = { BANDS, band, rng };
