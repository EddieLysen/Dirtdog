'use strict';
// Skill-banded drop-ins for the minigame players in tools/sim/play.js:
//   play({ days: 60, seed: 3, minigames: minigames({ skill: 'weak', seed: 3 }) })
// The menu steps (walking to the pier, choosing a mark, pressing the Fight button) are the same as play.js's;
// only the playing is swapped for the agents. play.js's lab() and pit() call its own hold and fight players
// directly, so those two still play at the old bot's level until the planner (M3) routes them here.
const { playLock } = require('./lock');
const { playHold } = require('./hold');
const { playFishing } = require('./fishing');
const { playFight } = require('./fight');

function minigames(o = {}) {
  const skill = o.skill || 'median';
  let n = 0; // every minigame gets its own agent seed, so a run's dice stay the same for the same seed
  const opt = (extra) => ({ skill, seed: `${o.seed == null ? 1 : o.seed}:${n++}`, ...extra });

  // Up to 8 casts at a spot until `done` (a game expression) changes. True if it did.
  function fish(sim, x = 10, y = 41, done = "stt('fished')") {
    const { ev } = sim;
    ev(
      `(()=>{if(!countItem('rod')&&!S.gear.rod){pay(25);addItem('rod',1);}addItem('bait',3);S.hot=S.inv.findIndex(s=>s&&s.id==='rod');S.scene='town';S.px=${x}*16+8;S.py=${y}*16+8;})()`,
    );
    const n0 = ev(done);
    for (let cast = 0; cast < 8; cast++) {
      for (let i = 0; i < 8 && ev('modalOpen'); i++) {
        ev('closeModal()');
        sim.realtime(120);
      }
      let r = playFishing(sim, opt());
      for (let i = 0; i < 3 && r.outcome === 'interrupted'; i++) {
        ev('closeModal()');
        r = playFishing(sim, opt({ cast: false }));
      }
      if (r.error) return false;
      sim.realtime(300);
      if (ev(done) !== n0) return true;
    }
    return false;
  }

  function holdGame(sim) {
    return playHold(sim, opt());
  }

  function pickPocket(sim) {
    const ok = sim.ev(
      "(()=>{closeModal();const n=npcs.find(n=>n.type==='civ'&&!n.done&&MARKS[n.mark||'local'].lv<=lvl('thief'));if(!n)return false;S.scene='town';S.px=n.x-8;S.py=n.y+2;pickpocket(n);return lockModal&&!!document.getElementById('lk')})()",
    );
    if (!ok) return false;
    playLock(sim, opt());
    sim.realtime(300);
    sim.ev('closeModal()');
    return true;
  }

  async function bout(sim) {
    const { ev } = sim;
    for (let i = 0; i < 8; i++) {
      if (ev("typeof PO!=='undefined'&&!!PO")) break;
      sim.click(/Fight \(/) || sim.click(/Next|Continue/);
      sim.realtime(350);
    }
    if (!ev("typeof PO!=='undefined'&&!!PO")) return false;
    const r = playFight(sim, opt());
    sim.realtime(700);
    for (let i = 0; i < 5; i++) {
      ev('window.__ap.dialog()');
      sim.realtime(200);
    }
    return r.result;
  }

  // Family outings: catch with Nathan (the lock bar) and the fishing lesson.
  function outing(sim, kind) {
    const { ev } = sim;
    const n0 = ev("stt('famOutings')");
    if (!ev('window.__ap.outingStart()')) {
      ev('window.__ap.outDay=S.day');
      return false;
    }
    if (kind === 'catch') {
      if (ev('window.__ap.catchSpot()') && ev('lockModal')) playLock(sim, opt());
      sim.realtime(400);
    } else {
      for (let i = 0; i < 3; i++) {
        if (ev("stt('famOutings')") > n0) break;
        fish(sim);
      }
    }
    return ev('window.__ap.outingEnd()') > n0;
  }

  return { fish, holdGame, pickPocket, bout, outing };
}

module.exports = { minigames };
