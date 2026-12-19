'use strict';
// Plays the game with the playtest bot (tools/playbot/playbot.js, unchanged) inside the headless harness.
// This is a Node port of play() in tools/playbot/playbot.py: the same day loop and the same minigame
// players, but on the harness's fake clock, so waiting for a bite or a punch costs no real time.
// Minigame players live in MINIGAMES below; pass { minigames: {...} } to play() to swap any of them.
const path = require('path');
const fs = require('fs');
const { boot, ROOT } = require('./harness');
const { attachApi } = require('./api');

const BOT = path.join(ROOT, 'tools', 'playbot', 'playbot.js');
const PLANNER = path.join(__dirname, 'planner.js');
const T = 16; // tile size in pixels, as in the game

// ---------- minigame players (ports of the functions of the same name in playbot.py) ----------

/** Catch one fish with real casts: hold the rod at the pier, wait for a bite, keep the fish in the bar. */
function fish(sim, x = 10, y = 41, done = "stt('fished')") {
  const { ev } = sim;
  ev(
    `(()=>{if(!countItem('rod'))window.__ap.fetch('rod');if(!countItem('rod')){if(!S.gear.rod)pay(25);addItem('rod',1);}addItem('bait',3);S.hot=S.inv.findIndex(s=>s&&s.id==='rod');S.scene='town';S.px=${x}*16+8;S.py=${y}*16+8;})()`,
  );
  const n0 = ev(done);
  sim.realtime(300);
  for (let cast = 0; cast < 8; cast++) {
    for (let i = 0; i < 8; i++) {
      ev('closeModal()');
      sim.realtime(120);
      if (!ev('modalOpen')) break;
    }
    ev('interact()');
    sim.realtime(100);
    let ph = null;
    sim.realtime(12000, () => (ph = ev('fishing&&fishing.phase')) === 'bite');
    if (ph !== 'bite') continue;
    ev('fishPress()');
    sim.realtime(300);
    let held = false;
    sim.realtime(12000, () => {
      const st = ev('fishing?[fishing.phase,fishing.fy,fishing.by,fishing.barH]:null');
      if (!st || st[0] !== 'game') return true;
      const want = st[1] > st[2] + st[3] / 2;
      if (want !== held) sim.key(want ? 'keydown' : 'keyup', ' ');
      held = want;
      return false;
    });
    if (held) sim.key('keyup', ' ');
    sim.realtime(300);
    if (ev(done) !== n0) return true;
  }
  return false;
}

/** The hold game (the lab bench, Rook's flying run): hold Space while the marker is left of the middle of
 *  the green zone, let go when it is right of it. */
function holdGame(sim) {
  const { w } = sim;
  let held = false;
  sim.realtime(120000, () => {
    const z = w.document.getElementById('hgz'),
      m = w.document.getElementById('hgm');
    if (!z || !m) return true;
    const a = parseFloat(z.style.left) || 0,
      wd = parseFloat(z.style.width) || 0,
      x = parseFloat(m.style.left) || 0;
    const want = x < a + wd / 2;
    if (want !== held) sim.key(want ? 'keydown' : 'keyup', ' ');
    held = want;
    return false;
  });
  if (held) sim.key('keyup', ' ');
}

/** Cook one batch at Sly's back-room bench by playing the hold game for real. */
function lab(sim, key) {
  const { ev, w } = sim;
  ev(
    "(()=>{closeModal();const n=npcs.find(n=>n.type==='contact'&&n.id==='sly');if(n){S.scene='town';S.px=n.x-8;S.py=n.y+4;}labMenu(true);})()",
  );
  sim.realtime(250);
  const idx = ev(`window.__ap.labIndex(${JSON.stringify(key)})`);
  const b = w.document.querySelector(`#body button[data-a="${idx}"]`);
  if (!b || b.disabled) {
    ev('closeModal()');
    return false;
  }
  b.click();
  holdGame(sim);
  sim.realtime(300);
  ev('closeModal()');
  return true;
}

/** Catch with Nathan: playbot.py's lock_agent is still empty, so this does nothing yet (kept for parity). */
function lockAgent() {}

/** Run an in-page promise (such as __ap.fightAgent()) on the fake clock until it settles. Promise
 *  callbacks only run once this code yields, so it awaits between short stretches of frames. */
async function settle(sim, src, maxMs = 600000) {
  let done = false,
    out;
  Promise.resolve(sim.ev(src)).then(
    (v) => {
      done = true;
      out = v;
    },
    (e) => {
      done = true;
      out = 'error: ' + e.message;
    },
  );
  for (let used = 0; !done && used < maxMs; used += 160) {
    sim.realtime(160);
    await null;
  }
  return out;
}

/** Fight the bout on offer: press the game's own Fight button, then let the in-page fighter play it. */
async function boutOnly(sim) {
  const { ev } = sim;
  for (let i = 0; i < 8; i++) {
    if (ev("typeof PO!=='undefined'&&!!PO")) break;
    sim.click(/Fight \(/) || sim.click(/Next|Continue/);
    sim.realtime(350);
  }
  if (!ev("typeof PO!=='undefined'&&!!PO")) return false;
  const r = await settle(sim, 'window.__ap.fightAgent()');
  if (r === 'timeout') ev('PO=null');
  sim.realtime(700);
  return r;
}

async function bout(sim) {
  const r = await boutOnly(sim);
  for (let i = 0; i < 5; i++) {
    sim.ev('window.__ap.dialog()');
    sim.realtime(200);
  }
  return r;
}

/** The two family outings that are minigames: catch with Nathan and the fishing lesson. */
function outing(sim, kind) {
  const { ev } = sim;
  const n0 = ev("stt('famOutings')");
  if (!ev('window.__ap.outingStart()')) {
    ev('window.__ap.outDay=S.day');
    return false;
  }
  if (kind === 'catch') {
    if (ev('window.__ap.catchSpot()')) lockAgent(sim);
    sim.realtime(400);
  } else {
    for (let i = 0; i < 3; i++) {
      if (ev("stt('famOutings')") > n0) break;
      fish(sim);
    }
  }
  return ev('window.__ap.outingEnd()') > n0;
}

/** Pick one pocket for real: click the lock bar each time the marker is inside the zone. */
function pickPocket(sim) {
  const { ev, w } = sim;
  const ok = ev(
    "(()=>{closeModal();const n=npcs.find(n=>n.type==='civ'&&!n.done&&MARKS[n.mark||'local'].lv<=lvl('thief'));if(!n)return false;S.scene='town';S.px=n.x-8;S.py=n.y+2;pickpocket(n);return !!document.getElementById('lk')})()",
  );
  if (!ok) return false;
  let n = 0,
    cool = 0;
  sim.realtime(60000, () => {
    const d = w.document,
      z = d.getElementById('lkz'),
      m = d.getElementById('lkm'),
      lk = d.getElementById('lk');
    if (!z || !m || !lk || n++ > 3000) return true;
    const a = parseFloat(z.style.left),
      wd = parseFloat(z.style.width),
      x = parseFloat(m.style.left);
    if (cool > 0) cool--;
    else if (x > a + wd * 0.3 && x < a + wd * 0.7) {
      (lk.onpointerdown || lk.onclick || (() => {}))({ preventDefault() {} });
      cool = 12;
    }
    return false;
  });
  sim.realtime(300);
  ev('closeModal()');
  return true;
}

/** Fight at The Pit for real, up to three fights a night (or the Junior story fight). */
async function pit(sim) {
  const { ev, w } = sim;
  const wins0 = ev("stt('pitWins')");
  if (ev('window.__ap.step()') === 'Junior') {
    ev('(()=>{closeModal();pitMenu();window.__ap.adv(/Fight \\(/);})()');
    sim.realtime(200);
    await boutOnly(sim);
    sim.realtime(600);
    return ev('window.__ap.juniorPick()');
  }
  const fightOffered = () => {
    const f = w.document.getElementById('foot');
    return !!w.document.querySelector('#foot button') && /Fight /.test(f.textContent);
  };
  for (let i = 0; i < 3; i++) {
    ev("(()=>{closeModal();if(typeof CS!=='undefined'&&CS)csEnd();pitMenu();})()");
    sim.realtime(250);
    for (let j = 0; j < 6; j++) {
      if (fightOffered()) break;
      ev('window.__ap.dialog()');
      ev('pitMenu()');
      sim.realtime(200);
    }
    if (!sim.click(/Fight [A-Z]/)) break;
    sim.realtime(400);
    if (!(await bout(sim))) ev('window.__ap.dialog()');
  }
  return ev("stt('pitWins')") - wins0;
}

const MINIGAMES = { fish, holdGame, lab, outing, pickPocket, pit, bout };

// ---------- the day loop (play() in playbot.py) ----------

/**
 * Play a run. Returns { rows, errors, log, state? }.
 * @param {object} o  days, seed, until, stuckDays, persona, scenario, load (state JSON text), save (bool),
 *                    minigames (overrides), onDay(row) callback, onStart(sim, api) callback, noPlanner (bool: the bot alone, no goal layer), teleport (bool: skip walking, like the
 *                    browser bot; by default the bot walks to every place it goes and the time counts)
 */
async function play(o = {}) {
  const days = o.days ?? 30,
    stuckDays = o.stuckDays ?? 10,
    persona = o.persona || 'aggressive';
  const mg = { ...MINIGAMES, ...(o.minigames || {}) };
  const sim = await boot({ seed: o.seed ?? 1 });
  const { ev } = sim;
  const rows = [];
  try {
    sim.newGame();
    ev(fs.readFileSync(BOT, 'utf8'));
    if (!o.noPlanner) {
      ev(fs.readFileSync(PLANNER, 'utf8')); // steer the bot by each step's `need`
      const dir = path.join(__dirname, 'skills');
      for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.js')).sort()) ev(fs.readFileSync(path.join(dir, f), 'utf8'));
    }
    // the browser bot advances time with update(0.5) in a loop; route that through the harness so the
    // fake clock (timers, performance.now) keeps pace with the game
    sim.w.__ap.tick = (sec) => sim.advance(sec);
    // what arrests cost, totalled over the run and copied onto every row (rows[].law): busts, dirty cash
    // the busts took and fines paid
    ev(`(()=>{const L=window.__law={busts:0,took:0,fines:0};
      const b0=window.bust0;window.bust0=function(){const d=S.dirty;L.busts++;const r=b0.apply(this,arguments);L.took+=Math.max(0,Math.round(d-S.dirty));return r;};
      const pf=window.payFine;window.payFine=function(f){L.fines+=Math.round(f)||0;return pf.apply(this,arguments);};})()`);
    const api = attachApi(sim);
    // The browser bot teleports (A.tp). Here it walks the tile path instead, so travel costs game time
    // and passes cops and muggers on the way. --teleport keeps the old behaviour for comparison.
    if (!o.teleport) {
      const tp = sim.w.__ap.tp;
      sim.w.__ap.tp = (x, y) => {
        if (ev("S.scene!=='town'||modalOpen")) return tp(x, y);
        api.goto(x, y);
        ev("S.scene='town'");
      };
    }
    if (o.scenario) {
      ev(`__dev.load(${JSON.stringify(o.scenario)})`);
      sim.realtime(400);
    }
    if (o.load) {
      sim.w.__dev.importState(o.load);
      sim.realtime(400);
    }
    ev(`window.__ap.cfg=window.__ap.PERSONAS[${JSON.stringify(persona)}]`);
    if (o.onStart) o.onStart(sim, api); // hook for tools that watch a run (instrumentation, diagnostics)
    let same = 0,
      last;
    for (let d = 0; d < days; d++) {
      let r = ev('window.__ap.day()');
      for (let i = 0; i < 20; i++) {
        const why = r.pause;
        if (!why) break;
        let done;
        // 'page:name': a skill's own in-page player (window.__ap.name(), a promise driven by frames, like
        // fightAgent), run on the fake clock until it settles
        if (String(why).startsWith('page:')) done = { page: [why.slice(5), await settle(sim, 'window.__ap.' + why.slice(5) + '()')] };
        else if (why === 'pit') done = { pitWins: await mg.pit(sim) };
        else if (why === 'fight') done = { fight: await mg.bout(sim) };
        else if (why === 'hold') {
          mg.holdGame(sim);
          sim.realtime(400);
          ev('window.__ap.dialog()');
          done = { flew: true };
        } else done = { outing: [why, await mg.outing(sim, why)] };
        r = ev('window.__ap.day(1)');
        Object.assign(r, done);
      }
      // still paused after 20 minigames: leave the rest of the day, but don't read the missing step as the end
      if (r.pause && r.step1 === undefined) r.step1 = ev('window.__ap.step()');
      r = JSON.parse(JSON.stringify(r)); // out of the page's realm
      r.law = ev('JSON.stringify(window.__law)');
      r.law = r.law ? JSON.parse(r.law) : undefined;
      r.errors = sim.errors.length;
      r.walkMin = Math.round(api.stats.walkedSec / 0.35); // game minutes spent walking so far
      r.noPath = api.stats.noPath;
      rows.push(r);
      if (r.step1 === 'Gone fishing' && !ev("stt('fished')")) mg.fish(sim);
      r.lab = [];
      for (let i = 0; i < 3; i++) {
        const k = ev('window.__ap.wantLab()');
        if (!k || !mg.lab(sim, k)) break;
        r.lab.push(k);
      }
      if (r.step1 === 'Deep water') r.fish = mg.fish(sim, 66, 51, "sIn('fishIn','harbor')");
      // A skill past level 4 needs every other skill at 1+, past 6 at 3+ (CAPS in js/state/skills.js). A player
      // who wants their main skills higher rounds out the rest, so train whichever skill a cap names: Thief
      // by pickpocketing on Fifth Street, Fisher by fishing at the pier. Without this the bot stopped every
      // skill at 6 for good.
      const gap = (k) =>
        ev(`(()=>{let n=0;for(const j of Object.keys(SKILLS)){const c=capOf(j);if(c&&c.miss.includes('${k}'))n=Math.max(n,c.need);}return rawLvl('${k}')<n?n:0;})()`);
      if (gap('thief') && ev('S.energy>=10')) {
        const want = gap('thief');
        r.picks = 0;
        ev(`closeModal();S.scene='town';S.px=20*${T};S.py=12*${T};`);
        sim.advance(25); // stand on Fifth Street until people walk by
        for (let i = 0; i < 6; i++) {
          if (ev(`rawLvl('thief')>=${want}`)) break;
          if (mg.pickPocket(sim)) r.picks++;
        }
      }
      if (gap('fish') && ev('S.energy>=10')) r.fishTrain = mg.fish(sim);
      if (r.step1 === 'River run') {
        for (let i = 0; i < 3; i++) {
          if (ev("sIn('fishIn','river')") >= 3) break;
          mg.fish(sim, 147, 1, "sIn('fishIn','river')");
        }
      }
      if (o.onDay) o.onDay(r);
      same = r.step1 === last ? same + 1 : 0;
      last = r.step1;
      if (same >= stuckDays) {
        r.stuck = true;
        break;
      }
      if (r.ending) break;
      if (r.step1 == null || (o.until && o.until === r.step1)) break;
    }
    const log = ev('window.__ap.log.slice(-40)').slice();
    const state = o.save ? ev('__dev.exportState()') : undefined;
    return { rows, errors: sim.errors.slice(), log, state };
  } finally {
    sim.close();
  }
}

module.exports = { play, MINIGAMES };
