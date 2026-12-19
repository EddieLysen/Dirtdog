'use strict';
// Plays every agent at every skill band against the real game and prints how each band does.
//   node tools/sim/agents/selftest.js [--n 8] [--seed 1] [--quick]
// Exits non-zero if an agent crashes, the game logs an error, a minigame is left on screen, or the bands come
// out in the wrong order (strong must beat weak overall, and must not do clearly worse at any one game).
const path = require('path');
const { boot } = require(process.env.SIM_HARNESS || path.join(__dirname, '..', 'harness'));
const G = require('./index');

const arg = (k, d) => {
  const i = process.argv.indexOf('--' + k);
  return i < 0
    ? d
    : process.argv[i + 1] === undefined || process.argv[i + 1].startsWith('--')
      ? true
      : process.argv[i + 1];
};
const N = +arg('n', arg('quick', false) ? 4 : 8),
  SEED = +arg('seed', 1);

async function newGame(seed) {
  const sim = await boot({ seed, query: 'dev=1' });
  if (sim.newGame) sim.newGame();
  else sim.ev('startNew()');
  if (sim.realtime) sim.realtime(300);
  else sim.clock.tick(300);
  for (let i = 0; i < 20 && sim.ev('!running||modalOpen||(typeof CS!=="undefined"&&!!CS)'); i++) {
    sim.ev(`if(typeof CS!=='undefined'&&CS)csEnd();closeModal();`);
    if (sim.realtime) sim.realtime(300);
    else sim.clock.tick(300);
  }
  G.realFights(sim);
  sim.ev("S.energy=999;document.getElementById('toasts').style.display='none'");
  return sim;
}

// Each trial starts the minigame the way the game does, then hands it to the agent.
const TRIALS = {
  lock: (sim, o) => {
    sim.ev(
      `closeModal();lockGame({title:'Pickpocket',text:'',pins:3,speed:1.2,zone:0.12,misses:0,steady:true,near:true},()=>{})`,
    );
    const r = G.playLock(sim, o);
    return { win: r.ok, r };
  },
  hold: (sim, o) => {
    sim.ev(`closeModal();holdGame({title:'Cook',text:'',dur:7},()=>{})`);
    const r = G.playHold(sim, o);
    return { win: r.score >= 0.7, score: r.score, r };
  },
  fishing: (sim, o) => {
    sim.ev(`closeModal();if(!countItem('rod'))addItem('rod',1);addItem('bait',1);S.hot=S.inv.findIndex(s=>s&&s.id==='rod');
      S.scene='town';S.px=10*16+8;S.py=41*16+8;S.energy=999;
      npcs.forEach(n=>{if(Math.hypot(n.x-S.px,n.y-S.py)<120)n.x+=600;});`);
    let r = G.playFishing(sim, o);
    // a level-up card or a text can pop up mid-cast: read it (close it) and go back to the line
    for (let i = 0; i < 3 && r.outcome === 'interrupted'; i++) {
      sim.ev('closeModal()');
      r = G.playFishing(sim, { ...o, cast: false });
    }
    return { win: r.outcome === 'caught', r };
  },
  fight: (sim, o) => {
    sim.ev(`closeModal();window.__res=null;fight({name:'Mugger',diff:0.9,line:'x'},r=>window.__res=r)`);
    for (let i = 0; i < 10 && !G.active(sim); i++) {
      sim.ev(
        `(()=>{const b=[...document.querySelectorAll('#foot button')].find(b=>/Fight|Next|Continue/.test(b.textContent));if(b)b.click()})()`,
      );
      if (sim.realtime) sim.realtime(100);
      else sim.clock.tick(100);
    }
    const r = G.playFight(sim, o);
    return { win: r.result === 'win', r };
  },
  crates: (sim, o) => {
    sim.ev(`crState();S.crates.common+=2;S.crates.rare+=1`);
    const r = G.playCrates(sim, o);
    return { win: r.pulls.length >= 3, r };
  },
};

(async () => {
  const t0 = Date.now();
  const sim = await newGame(SEED);
  const out = {};
  let bad = 0;
  for (const game of Object.keys(TRIALS)) {
    out[game] = {};
    for (const skill of ['weak', 'median', 'strong']) {
      let wins = 0,
        score = 0,
        sec = 0;
      for (let i = 0; i < N; i++) {
        const before = sim.errors.length;
        let t;
        try {
          t = TRIALS[game](sim, { skill, seed: SEED * 1000 + i });
        } catch (e) {
          console.error(`${game}/${skill} #${i} crashed:`, e.stack || e);
          bad++;
          continue;
        }
        if (G.active(sim)) {
          console.error(`${game}/${skill} #${i}: minigame still on screen after the agent finished`, t.r);
          bad++;
          G.playActive(sim, { skill }); // never close a minigame from outside: its key handler would linger
        }
        if (t.r.error) (console.error(`${game}/${skill} #${i}: ${t.r.error}`), bad++);
        for (const e of sim.errors.slice(before))
          if (!/Could not parse CSS/.test(e)) (console.error('page error:', e), bad++);
        wins += t.win ? 1 : 0;
        score += t.score || 0;
        sec += t.r.sec || 0;
      }
      out[game][skill] = {
        win: +(wins / N).toFixed(2),
        score: +(score / N).toFixed(2),
        sec: +(sec / N).toFixed(1),
      };
    }
    const o = out[game];
    console.log(
      game.padEnd(8),
      ['weak', 'median', 'strong']
        .map((k) => `${k} ${Math.round(o[k].win * 100)}%${o[k].score ? ' (' + o[k].score + ')' : ''}`)
        .join('  '),
    );
    // a few trials are noisy, so one game may wobble a little; clearly worse is a bug
    if (game !== 'crates' && o.strong.win + o.strong.score < o.weak.win + o.weak.score - 0.25) {
      console.error(`${game}: strong did clearly worse than weak`);
      bad++;
    }
  }
  // over all the skill games together, strong must beat weak outright
  const sum = (k) =>
    ['lock', 'hold', 'fishing', 'fight'].reduce((a, g) => a + out[g][k].win + out[g][k].score, 0);
  if (sum('strong') <= sum('weak')) {
    console.error(
      `strong (${sum('strong').toFixed(2)}) did not beat weak (${sum('weak').toFixed(2)}) overall`,
    );
    bad++;
  }
  sim.close();
  console.log(
    `${Object.keys(TRIALS).length} games x 3 bands x ${N} trials in ${((Date.now() - t0) / 1000).toFixed(1)} s`,
  );
  if (arg('json', false)) require('fs').writeFileSync(arg('json'), JSON.stringify(out, null, 1));
  process.exit(bad ? 1 : 0);
})();
