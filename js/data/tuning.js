'use strict';
// ---------- TUNING (balance overrides) ----------
// The game's balance numbers keep their defaults in code (BAL in balance.js, STRAINS in items.js).
// Admins can override some of them from the Dev panel's Balance tab without a deploy: the overrides are
// stored in Firestore (config/live for the live game, config/dev for staging), keyed by path, and applied
// once at boot before any game starts. A missing doc, a missing key or an unreachable server just leaves
// the defaults. Paths are the same ones the sim's --set takes (tools/sim), e.g. "STRAINS.kush.base" or
// "BAL.casinoFee", so a change can be tried in the sim first and then pushed live.
//
// Only numbers (and arrays of numbers) under these roots can be overridden, and only where the default
// already exists, so a typo or a stale key never adds anything new to the game.
const TUNE_ROOTS = { BAL, STRAINS };
// The defaults, as the code has them, before any override.
const TUNE_DEFAULTS = JSON.parse(JSON.stringify(TUNE_ROOTS));
// What was applied at boot: { path: value } (only the ones that took), and the ones refused, with why.
const TUNE = { applied: {}, refused: {}, rev: 0 };

const isNumArr = (v) => Array.isArray(v) && v.length > 0 && v.every((x) => typeof x === 'number');
const tuneKind = (v) => (typeof v === 'number' ? 'num' : isNumArr(v) ? 'arr' : null);

// Split "STRAINS.kush.base" or "BAL.kushYield[2]" into ['STRAINS','kush','base'] / ['BAL','kushYield',2].
function tuneParts(path) {
  if (!/^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*|\[\d+\])*$/.test(path)) return null;
  return path.split(/\.|(?=\[)/).map((k) => (k[0] === '[' ? +k.slice(1, -1) : k));
}
// The object that holds the value and its key, in the given tree (live values or defaults).
function tuneSlot(path, tree = TUNE_ROOTS) {
  const p = tuneParts(path);
  if (!p || p.length < 2 || !Object.prototype.hasOwnProperty.call(tree, p[0])) return null;
  let o = tree[p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    if (o == null || typeof o !== 'object' || !Object.prototype.hasOwnProperty.call(o, p[i])) return null;
    o = o[p[i]];
  }
  const k = p[p.length - 1];
  if (o == null || typeof o !== 'object' || !Object.prototype.hasOwnProperty.call(o, k)) return null;
  return { o, k };
}
const tuneDefault = (path) => {
  const s = tuneSlot(path, TUNE_DEFAULTS);
  return s ? s.o[s.k] : undefined;
};
// Hard crops (Snow Leaf, Red Poppy) have a street price of 0 because they are never sold as bags; a price
// there would make the game count them as sellable, so it stays locked.
const tuneLocked = (path) => {
  const m = /^STRAINS\.(\w+)\.base$/.exec(path);
  return !!(m && TUNE_DEFAULTS.STRAINS[m[1]] && TUNE_DEFAULTS.STRAINS[m[1]].hard);
};
// Why a value can't be used for this path, or '' if it can.
function tuneProblem(path, v) {
  const d = tuneDefault(path),
    kind = tuneKind(d);
  if (d === undefined) return 'no such setting';
  if (!kind) return 'not a tunable number';
  if (tuneLocked(path)) return 'not used: this crop is cooked, not sold as bags';
  if (tuneKind(v) !== kind) return kind === 'num' ? 'needs a number' : 'needs a list of numbers';
  if ((kind === 'num' ? [v] : v).some((x) => !Number.isFinite(x) || x < 0)) return 'must be 0 or more';
  return '';
}
// Every tunable setting with its default, for the admin page: [{path, group, def}].
function tuneList() {
  const out = [];
  const walk = (o, path, group) => {
    for (const [k, v] of Object.entries(o)) {
      const p = `${path}.${k}`;
      if (tuneKind(v) && !tuneLocked(p)) out.push({ path: p, group, def: v });
      else if (v && typeof v === 'object' && !Array.isArray(v)) walk(v, p, group);
    }
  };
  walk(TUNE_DEFAULTS.BAL, 'BAL', 'Balance');
  for (const id of Object.keys(TUNE_DEFAULTS.STRAINS))
    walk(TUNE_DEFAULTS.STRAINS[id], `STRAINS.${id}`, 'Strain: ' + TUNE_DEFAULTS.STRAINS[id].name);
  return out;
}
// Apply a { path: value } map of overrides. Called once at boot (main.js), before a game starts.
function applyTuning(overrides, rev) {
  TUNE.applied = {};
  TUNE.refused = {};
  TUNE.rev = rev | 0;
  if (!overrides || typeof overrides !== 'object') return TUNE;
  for (const [path, v] of Object.entries(overrides)) {
    const why = tuneProblem(path, v);
    if (why) {
      TUNE.refused[path] = why;
      continue;
    }
    const s = tuneSlot(path);
    s.o[s.k] = Array.isArray(v) ? v.slice() : v;
    TUNE.applied[path] = v;
  }
  // seed sell-back prices were worked out from the defaults when items.js loaded
  for (const k of Object.keys(STRAINS))
    if (ITEMS['seed_' + k]) ITEMS['seed_' + k].p = Math.floor(STRAINS[k].seed / 2);
  const n = Object.keys(TUNE.applied).length;
  if (n || Object.keys(TUNE.refused).length)
    console.info(`Balance overrides rev ${TUNE.rev}: ${n} applied`, TUNE.applied, TUNE.refused);
  return TUNE;
}
