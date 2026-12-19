'use strict';
// --set overrides for sim runs: change any game value reachable from the game's global scope, after the
// game boots and before the new game starts, so a sweep can try a balance change without editing the game.
//
//   --set STRAINS.kush.base=40       set a number (values are JSON: 40, 1.2, true, "text", [1,2])
//   --set BAL.deliveryPay*=1.2       scale what is there (also +=, -=)
//   --set "STRAINS.kush.name=Kush"   a value that is not JSON is taken as a string
//
// Each override is checked: the path must already exist (catches typos), and the run records the value
// before and after.
const PATH = /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*|\[\d+\]|\[(['"])[^'"]*\2\])*$/;

/** "a.b=1" / "a.b*=1.2" -> {path, op, value}. Throws on a malformed one. */
function parseSet(s) {
  const m = String(s).match(/^\s*([^=*+-]+?)\s*([*+-]?=)\s*([\s\S]*)$/);
  if (!m || !PATH.test(m[1]))
    throw new Error(`--set wants path=value, like STRAINS.kush.base=40 (got "${s}")`);
  let value;
  try {
    value = JSON.parse(m[3]);
  } catch (e) {
    value = m[3];
  }
  if (m[2] !== '=' && typeof value !== 'number')
    throw new Error(`--set ${m[1]}${m[2]} needs a number (got "${m[3]}")`);
  return { path: m[1], op: m[2], value };
}

const label = (o) => `${o.path}${o.op}${JSON.stringify(o.value)}`;

/** Apply parsed overrides in the game's scope. Returns [{set, path, before, after}]. Throws if a path is missing. */
function applySets(sim, sets) {
  const out = [];
  for (const o of sets) {
    const has = sim.ev(`(()=>{try{return typeof (${o.path})!=='undefined'}catch(e){return false}})()`);
    if (!has) throw new Error(`--set ${label(o)}: ${o.path} does not exist in the game`);
    const read = () => JSON.parse(sim.ev(`JSON.stringify(${o.path})`) ?? 'null');
    const before = read();
    if (o.op !== '=' && typeof before !== 'number')
      throw new Error(`--set ${label(o)}: ${o.path} is not a number`);
    const v = JSON.stringify(o.value);
    sim.ev(o.op === '=' ? `${o.path}=${v}` : `${o.path}${o.op}${v}`);
    out.push({ set: label(o), path: o.path, before, after: read() });
  }
  return out;
}

/**
 * play() boots its own game. Wrap the harness's boot() so overrides land right after boot, before
 * newGame(). Call before requiring play.js (it keeps its own reference to boot). Returns a holder whose
 * .applied lists what changed once the game has booted.
 */
function hookBoot(sets) {
  const H = require('./harness');
  const holder = { applied: [] };
  if (!sets.length || H.boot.__overrides) return holder;
  const boot = H.boot;
  H.boot = async (o) => {
    const sim = await boot(o);
    holder.applied = applySets(sim, sets);
    return sim;
  };
  H.boot.__overrides = true;
  return holder;
}

module.exports = { parseSet, applySets, hookBoot, label };
