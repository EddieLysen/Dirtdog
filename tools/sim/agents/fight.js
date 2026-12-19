'use strict';
// Fights (brawl in js/systems/punchout.js). The other boxer winds up (a "tell") and the cue says what beats
// it: dodge left (A), dodge right (D) or duck (S). Dodge it and he is open for a counter: left hand (J), right
// hand (K) or a star punch (Space) once you have stars. Its punches go to the body (no W held). Ported from fightAgent in tools/playbot/playbot.js, which dodged
// 0.26 s before the punch landed and countered whenever he was open.
// The agent notices a tell after its reaction time, so a fast tell can beat a slow agent. It aims the dodge
// for 0.26 s before impact, off by its jitter, and with chance err picks the wrong way. Counters start once
// it notices he is open. All input goes through the fight's own key handler.
const { agent } = require('./common');

const READ = `(()=>{if(typeof PO==='undefined'||!PO)return null;const e=PO.e,p=PO.p;return {res:PO.res,over:PO.over,msg:PO.msgT||0,
es:e&&e.state,et:e&&e.t,tellT:e&&e.tellT,mv:e&&e.move&&e.move.name,hi:e&&e.hi,cue:e&&e.move&&e.state==='tell'?e.move.hits[e.hi][0]:null,
act:p&&p.act,stun:p?p.stun:0,gas:p?p.gas:0,st:p?p.st:0,stars:p?p.stars:0,eHp:e?e.hp:0,pHp:p?p.hp:0}})()`;
const DODGE_KEY = { left: 'a', right: 'd', duck: 's' };
const PUNCH_KEY = { jab: 'j', hook: 'k', star: ' ' };

// The right answers to a cue, read from the game's own PO_AVOID table.
function answers(sim, cue) {
  return sim.ev(`Object.keys(PO_AVOID[${JSON.stringify(cue)}]||{})`);
}

// Fight the bout that is on screen until it ends. Returns {game, result, dodges, wrong, late, punches, sec}.
// result is the game's own ('win', 'lose', ...) or 'timeout'.
function playFight(sim, opts = {}) {
  const A = agent(sim, 'fight', opts),
    b = A.b,
    max = opts.maxSec || 240;
  if (!sim.ev(READ)) return { game: 'fight', result: 'none', error: 'no fight on screen' };
  const ans = {};
  let tellKey = '',
    nextPunch = 0,
    res = null;
  const stat = { dodges: 0, wrong: 0, late: 0, punches: 0, hpLeft: 0 };
  while (A.t < max) {
    const o = sim.ev(READ);
    if (!o) break;
    if (o.res) {
      res = o.res;
      stat.hpLeft = Math.round(o.pHp);
      if (o.over > 1.3) {
        A.tap('Enter');
        A.step('clock');
        break;
      }
      A.step('clock');
      continue;
    }
    const p = A.look(o);
    if (p && p.o.es === 'tell' && p.o.mv) {
      // a new tell: the agent was not watching a tell a moment ago, or the combo moved on to its next hit
      const k = `${p.o.mv}:${p.o.hi}`;
      if (k !== tellKey) {
        tellKey = k;
        A.todo = []; // a new punch is coming: drop any counter still waiting
        const right = ans[p.o.cue] || (ans[p.o.cue] = answers(sim, p.o.cue));
        let pickK = right.includes('duck') ? 'duck' : right[0];
        const wrong = Object.keys(DODGE_KEY).filter((x) => !right.includes(x));
        if (wrong.length && A.r.chance(b.err))
          ((pickK = wrong[Math.floor(A.r() * wrong.length)]), stat.wrong++);
        // p.o.et is how long was left on the tell when the agent saw it, react seconds ago
        const impact = p.t + p.o.et,
          at = Math.max(A.t, impact - 0.26 + A.r.gauss() * b.jitter);
        if (impact - A.t < 0.08) stat.late++;
        A.at(at, () => {
          stat.dodges++;
          A.tap(DODGE_KEY[pickK]);
        });
        A.note(`tell ${p.o.cue} -> ${pickK} in ${(at - A.t).toFixed(3)}s`);
      }
    } else if (p) tellKey = '';
    if (p && (p.o.es === 'open' || p.o.es === 'taunt')) {
      if (!o.act && o.stun <= 0 && o.gas <= 0 && A.t >= nextPunch && (o.es === 'open' || o.es === 'taunt')) {
        const pk = o.stars > 0 ? 'star' : o.st > 30 ? 'hook' : o.st > 12 ? 'jab' : null;
        if (pk) {
          stat.punches++;
          A.tap(PUNCH_KEY[pk]);
          nextPunch = A.t + 0.05 + Math.abs(A.r.gauss()) * b.jitter * 2;
        }
      }
    }
    A.step('clock');
  }
  A.releaseAll();
  if (!res && sim.ev(READ)) res = 'timeout';
  return { game: 'fight', result: res || 'done', ...stat, sec: +A.t.toFixed(2), log: A.log };
}

module.exports = { playFight };
