'use strict';
// Casino sweep: plays every table and machine for many rounds with a fixed strategy and reports payback,
// variance, time per $100 wagered, washing throughput against cageLimit()/washReq(), and XP per hour.
// Report only: it changes nothing in the game. See README.md.
//
//   node tools/sim/casino/sweep.js                  # every arm, 3 seeds, default rounds, writes runs/casino/
//   node tools/sim/casino/sweep.js --games bj,cr --rounds 20000 --seeds 1,2,3,4 --out out/casino
//   node tools/sim/casino/sweep.js --quick           # a few hundred rounds per arm, for a smoke test
//   -j 4 runs four games at once (one Node process each); default is the number of CPUs, at most 8
const path = require('path');
const os = require('os');
const { fork } = require('child_process');
const fs = require('fs');
const { boot, seeded } = require('../harness');

// What each arm plays. bet = the base unit for that game (per hand, spot, spin, line or roll).
const ARMS = [
  { game: 'bj', strat: 'basic', bet: 5, rounds: 20000 },
  { game: 'bj', strat: 'basic', bet: 100, rounds: 20000 },
  { game: 'rl', strat: 'red', bet: 5, rounds: 20000 },
  { game: 'rl', strat: 'red', bet: 100, rounds: 20000 },
  { game: 'rl', strat: 'straight', bet: 5, rounds: 20000 },
  { game: 'cr', strat: 'pass', bet: 5, rounds: 40000 },
  { game: 'cr', strat: 'odds', bet: 5, rounds: 40000 },
  { game: 'cr', strat: 'odds', bet: 100, rounds: 40000 },
  { game: 'cr', strat: 'place68', bet: 6, rounds: 40000 },
  { game: 'sl', strat: 'min line', bet: 1, rounds: 40000 },
  { game: 'sl', strat: 'max bet', bet: 25, rounds: 40000 },
  { game: 'dl', strat: 'min bet', bet: 25, rounds: 60000 },
  { game: 'dl', strat: 'max bet', bet: 500, rounds: 60000 },
];
const NAMES = {
  bj: 'Blackjack',
  rl: 'Roulette',
  cr: 'Crapless craps',
  sl: 'Tidewater Riches',
  dl: 'Dirt Dog Link',
};

function args(argv) {
  const o = {
    seeds: [1, 2, 3],
    think: 0.6,
    out: null,
    quick: false,
    games: null,
    rounds: null,
    step: 25,
    jobs: Math.min(8, os.cpus().length),
    job: null,
  };
  for (let i = 2; i < argv.length; i++) {
    const a = argv[i],
      v = () => argv[++i];
    if (a === '--seeds') o.seeds = v().split(',').map(Number);
    else if (a === '--games') o.games = v().split(',');
    else if (a === '--rounds') o.rounds = +v();
    else if (a === '--think') o.think = +v();
    else if (a === '--out') o.out = v();
    else if (a === '--step') o.step = +v();
    else if (a === '--quick') o.quick = true;
    else if (a === '-j' || a === '--jobs') o.jobs = Math.max(1, +v());
    else if (a === '--job') o.job = v().split(',').map(Number); // internal: arm index, seed
    else if (a === '-h' || a === '--help') {
      console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 8).join('\n'));
      process.exit(0);
    } else throw new Error('unknown argument ' + a);
  }
  return o;
}

// The tables shuffle and spin with crypto.getRandomValues (crand in js/casino/table.js). Seed it, so a
// seed gives the same run every time. Same generator as the harness's Math.random.
function seedCrypto(w, seed) {
  const r = seeded(seed * 7919 + 17);
  const grv = (a) => {
    for (let i = 0; i < a.length; i++) a[i] = Math.floor(r() * 4294967296) >>> 0;
    return a;
  };
  try {
    Object.defineProperty(w.crypto, 'getRandomValues', { value: grv, configurable: true });
  } catch (e) {
    Object.defineProperty(w, 'crypto', { value: { getRandomValues: grv }, configurable: true });
  }
}

// The game's async steps (await tsleep) resume in microtasks; a macrotask turn runs them all.
const flush = () => new Promise((r) => setImmediate(r));

async function runArm(arm, seed, o) {
  const sim = await boot({ seed, scripts: [path.join(__dirname, 'agents.js')] });
  const { w, clock, ev } = sim;
  sim.newGame();
  seedCrypto(w, seed);
  ev('closeModal&&closeModal()');
  ev('S.chips=1e9; S.heat=0');
  const ag = w.__cas[arm.game];
  ag.setup({ bet: arm.bet, strat: arm.strat });
  const rounds = o.rounds || (o.quick ? Math.ceil(arm.rounds / 20) : arm.rounds);
  const snap = () => [ev('S.chips'), ev('S.today.wagered'), ev('S.xp.player||0'), clock.now, ag.handle];
  let n = 0,
    sNet = 0,
    sNet2 = 0,
    sWag = 0,
    sHandle = 0,
    sXp = 0,
    sGameMin = 0,
    sMs = 0,
    sPress = 0,
    hits = 0,
    big = 0,
    worst = 0,
    run = 0;
  const t0 = Date.now();
  let prev = snap();
  for (let r = 0; r < rounds; r++) {
    // Rounds take game time (BAL.casinoMin), and at 2am the floor closes: keep the clock at noon so a long
    // sweep measures the games, not the night ending.
    ev('S.min = 12 * 60');
    let presses = 0,
      guard = 0;
    for (;;) {
      const a = ag.act();
      if (a === 'end') break;
      if (a === 'press') {
        presses++;
        await flush(); // let the game's awaits after the key run
      } else {
        clock.tick(o.step);
        await flush();
      }
      if (++guard > 200000) {
        const st =
          arm.game === 'dl'
            ? ev(
                'JSON.stringify({spin:!!DL.spin,hs:DL.hs&&{left:DL.hs.left,go:DL.hs.go,spin:!!DL.hs.spin,n:DL.hs.cells.filter(c=>c).length},fs:DL.fs,fsReady:DL.fsReady,wait:DL.wait,auto:DL.auto,cel:DL.celebrate&&DL.celebrate.kind,msg:DL.msg,timers:0})',
              )
            : ev('JSON.stringify(TB&&TB.kind)');
        throw new Error(`${arm.game} stuck after round ${r}: ${st} timers=${clock.countTimers()}`);
      }
    }
    const cur = snap();
    const net = cur[0] - prev[0],
      wag = cur[1] - prev[1];
    n++;
    sNet += net;
    sNet2 += (net / arm.bet) ** 2;
    sWag += wag;
    sHandle += cur[4] == null ? wag : cur[4] - prev[4];
    sXp += cur[2] - prev[2];
    sGameMin += ev('S.min') - 12 * 60;
    sMs += cur[3] - prev[3];
    sPress += presses;
    if (net > 0) hits++;
    if (net >= arm.bet * 25) big++;
    run = Math.min(0, run + net);
    worst = Math.min(worst, run);
    prev = cur;
  }
  const extra = arm.game === 'dl' ? ag.feat : null;
  const errors = sim.errors.slice(0, 5);
  sim.close();
  return { n, sNet, sNet2, sWag, sHandle, sXp, sGameMin, sMs, sPress, hits, big, worst, extra, errors, cpu: Date.now() - t0 };
}

// Game rules read from a booted game, so the report follows the code (cage limits, wash share, fee).
async function rules() {
  const sim = await boot({ seed: 1 });
  sim.newGame();
  const ev = sim.ev;
  const out = { fee: ev('BAL.casinoFee'), cageMin: ev('BAL.casinoMin.cage'), levels: [] };
  for (const L of [0, 1, 2, 5, 8, 10]) {
    ev(`S.xp.player=XPL[${L}]; S.story.ch=13; for (const k in S.xp) if (k!=='player') S.xp[k]=Math.max(S.xp[k], XPL[9]);`);
    const lv = ev("lvl('player')");
    const base = ev('cageLimit()'),
      req = ev('washReq()');
    out.levels.push({ L: lv, limit: base, req, traits: base + 2500 });
  }
  // cross-check from the game's own simulation
  out.dlSim = ev('dlSim(300000)');
  sim.close();
  return out;
}

const pct = (x, d = 1) => (x * 100).toFixed(d) + '%';
const money = (x) => '$' + Math.round(x).toLocaleString('en-US');

// Run every (arm, seed) pair, o.jobs at a time, each in its own Node process. Each result is kept in
// <out>/jobs/, so a killed sweep picks up where it stopped (delete the folder to start over). A failed
// job is reported and left out; the others still finish.
const jobKey = (arm, seed) => `${arm.game}-${arm.strat.replace(/\W+/g, '_')}-${arm.bet}-r${arm.n}-s${seed}`;
function runAll(arms, o, out) {
  const dir = path.join(out, 'jobs');
  fs.mkdirSync(dir, { recursive: true });
  const jobs = [];
  for (const arm of arms) for (const seed of o.seeds) jobs.push([arm, seed]);
  const res = new Map(),
    failed = [];
  const todo = jobs.filter(([arm, seed]) => {
    const f = path.join(dir, jobKey(arm, seed) + '.json');
    if (fs.existsSync(f)) res.set(jobKey(arm, seed), JSON.parse(fs.readFileSync(f, 'utf8')));
    return !res.has(jobKey(arm, seed));
  });
  let next = 0,
    done = 0;
  const pass = process.argv.slice(2).filter((a, i, all) => a !== '-j' && all[i - 1] !== '-j');
  return new Promise((resolve) => {
    if (!todo.length) return resolve({ res, failed });
    const launch = () => {
      if (next >= todo.length) return;
      const [arm, seed] = todo[next++];
      const k = jobKey(arm, seed);
      const ch = fork(__filename, pass.concat(['--job', ARMS.indexOf(arm) + ',' + seed]));
      ch.on('message', (r) => {
        res.set(k, r);
        fs.writeFileSync(path.join(dir, k + '.json'), JSON.stringify(r));
      });
      ch.on('exit', (code) => {
        if (code || !res.has(k)) failed.push(k);
        done++;
        process.stderr.write(`\r  ${done}/${todo.length} runs done${failed.length ? `, ${failed.length} failed` : ''}   `);
        if (done === todo.length) {
          process.stderr.write('\n');
          resolve({ res, failed });
        } else launch();
      });
    };
    for (let i = 0; i < Math.min(o.jobs, todo.length); i++) launch();
  });
}

async function main() {
  const o = args(process.argv);
  if (o.job) {
    const r = await runArm(ARMS[o.job[0]], o.job[1], o);
    process.send(r);
    return;
  }
  const arms = ARMS.filter((a) => !o.games || o.games.includes(a.game));
  const out = o.out || path.join('runs', 'casino'); // runs/ is git-ignored
  fs.mkdirSync(out, { recursive: true });
  const R = await rules();
  for (const arm of arms) arm.n = o.rounds || (o.quick ? Math.ceil(arm.rounds / 20) : arm.rounds);
  const { res: all, failed } = await runAll(arms, o, out);
  if (failed.length) console.warn('failed (left out of the report):', failed.join(', '));
  const rows = [];
  for (const arm of arms) {
    const acc = { n: 0, sNet: 0, sNet2: 0, sWag: 0, sHandle: 0, sXp: 0, sGameMin: 0, sMs: 0, sPress: 0, hits: 0, big: 0, worst: 0, cpu: 0 };
    const feat = { hs: 0, fg: 0, stall: 0 };
    const per = [];
    for (const seed of o.seeds) {
      const r = all.get(jobKey(arm, seed));
      if (!r) continue;
      if (r.sHandle == null) r.sHandle = r.sWag; // saved by an older sweep
      if (r.errors.length) console.warn(`  page errors (${arm.game} seed ${seed}):`, r.errors);
      for (const k in acc) acc[k] = k === 'worst' ? Math.min(acc.worst, r.worst) : acc[k] + r[k];
      if (r.extra) for (const k in feat) feat[k] += r.extra[k] || 0;
      per.push(1 + r.sNet / r.sHandle);
    }
    const n = acc.n;
    if (!n) continue;
    const mean = acc.sNet / n / arm.bet;
    const sd = Math.sqrt(Math.max(0, acc.sNet2 / n - mean * mean)); // per round, in base bets
    const wagPerRound = acc.sWag / n;
    // payback per dollar the bets actually settled; washLoss per dollar the game counts as wagered
    const payback = 1 + acc.sNet / acc.sHandle;
    const washLoss = -acc.sNet / acc.sWag;
    const se = (sd * arm.bet) / Math.sqrt(n) / (acc.sHandle / n);
    const machineS = acc.sMs / 1000,
      humanS = machineS + acc.sPress * o.think;
    const row = {
      game: arm.game,
      name: NAMES[arm.game],
      strat: arm.strat,
      bet: arm.bet,
      rounds: n,
      wagered: acc.sWag,
      payback,
      washLoss,
      countedPerSettled: acc.sWag / acc.sHandle,
      ci95: 1.96 * se,
      perSeed: per,
      sdPerRound: sd,
      wagerPerRound: wagPerRound,
      hitRate: acc.hits / n,
      bigWins: acc.big,
      worstRun: acc.worst,
      secPerRound: humanS / n,
      machineSecPerRound: machineS / n,
      secPer100: (humanS / acc.sWag) * 100,
      wagerPerHour: (acc.sWag / humanS) * 3600,
      xpPerHour: (acc.sXp / humanS) * 3600,
      xpPer100: (acc.sXp / acc.sWag) * 100,
      gameMinPerRound: acc.sGameMin / n,
      hsPerSpin: arm.game === 'dl' ? feat.hs / n : undefined,
      fgPerSpin: arm.game === 'dl' ? feat.fg / n : undefined,
      fgStalls: arm.game === 'dl' ? feat.stall : undefined,
      cpuSec: acc.cpu / 1000,
    };
    rows.push(row);
    console.log(
      `${row.name.padEnd(17)} ${row.strat.padEnd(9)} ${money(arm.bet).padStart(5)}  payback ${pct(payback, 2)} ±${pct(row.ci95, 2)}  ` +
        `${row.secPer100.toFixed(1)} s/$100  ${Math.round(row.xpPerHour)} XP/h  (${n} rounds, ${row.cpuSec.toFixed(0)} s)`,
    );
  }
  // Washing: a day's cage limit of dirty cash, washReq() of it wagered before cashing out
  const wash = [];
  for (const L of R.levels)
    for (const row of rows) {
      const need = L.limit * L.req;
      const hours = need / row.wagerPerHour;
      const lossPct = row.washLoss * L.req;
      wash.push({
        level: L.L,
        limit: L.limit,
        req: L.req,
        game: row.name,
        strat: row.strat,
        bet: row.bet,
        minutes: hours * 60,
        gameMinutes: (need / row.wagerPerRound) * row.gameMinPerRound + R.cageMin,
        costPct: R.fee + lossPct,
        cleanOut: L.limit * (1 - R.fee - lossPct),
      });
    }
  fs.writeFileSync(path.join(out, 'casino.json'), JSON.stringify({ opts: o, rules: R, rows, wash }, null, 1));
  const cols = Object.keys(rows[0]).filter((k) => k !== 'perSeed');
  fs.writeFileSync(
    path.join(out, 'casino.csv'),
    [cols.join(',')].concat(rows.map((r) => cols.map((c) => (r[c] == null ? '' : r[c])).join(','))).join('\n') + '\n',
  );
  fs.writeFileSync(path.join(out, 'casino.md'), report(o, R, rows, wash));
  console.log('wrote', path.relative(process.cwd(), out) + '/casino.{md,csv,json}');
}

function report(o, R, rows, wash) {
  const L = [];
  L.push(`# Casino sweep`, '');
  L.push(
    `Seeds ${o.seeds.join(', ')}. Human time assumes ${o.think} s per input on top of the game's own animation and timers. ` +
      `House fee on washed chips ${pct(R.fee, 0)}.`,
    '',
  );
  L.push('| Game | Strategy | Bet | Rounds | Payback | ±95% | SD/round (bets) | Hit rate | s per round | s per $100 | XP per hour | XP per $100 |');
  L.push('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
  for (const r of rows)
    L.push(
      `| ${r.name} | ${r.strat} | ${money(r.bet)} | ${r.rounds} | ${pct(r.payback, 2)} | ${pct(r.ci95, 2)} | ${r.sdPerRound.toFixed(2)} | ${pct(r.hitRate)} | ${r.secPerRound.toFixed(2)} | ${r.secPer100.toFixed(2)} | ${Math.round(r.xpPerHour)} | ${r.xpPer100.toFixed(2)} |`,
    );
  const dl = rows.filter((r) => r.game === 'dl');
  if (dl.length) {
    L.push('', 'Dirt Dog Link features per paid spin: ' + dl.map((r) => `${money(r.bet)}: Hold & Spin 1 in ${Math.round(1 / r.hsPerSpin)}, free games 1 in ${Math.round(1 / r.fgPerSpin)}, free games that sat still after the start tap ${r.fgStalls}`).join('; ') + '.');
  }
  L.push('', `Dirt Dog Link, the game's own dlSim(300000) at $100 with progressives at base: payback ${pct(R.dlSim.rtp, 2)}, Hold & Spin 1 in ${Math.round(1 / R.dlSim.hs)}, free games 1 in ${Math.round(1 / R.dlSim.fg)}.`);
  L.push('', '## Washing a full day at the cage', '');
  L.push(
    'Buy in the whole cage limit with dirty cash, wager washReq() of it, cash out. Cost = house fee + measured chip loss per dollar the game counts toward washReq(). Minutes = real time to wager the requirement at this pace. Game min = how far the game clock moves for it (BAL.casinoMin per round, plus the cash-out).',
    '',
  );
  const lvls = R.levels.filter((x, i, a) => a.findIndex((y) => y.L === x.L) === i);
  L.push(`| Game | Strategy | Bet | ${lvls.map((x) => `Lv ${x.L} cost`).join(' | ')} | ${lvls.map((x) => `Lv ${x.L} min`).join(' | ')} | ${lvls.map((x) => `Lv ${x.L} game min`).join(' | ')} |`);
  L.push('|---|---|---:|' + lvls.map(() => '---:|').join('').repeat(3));
  for (const r of rows) {
    const ws = lvls.map((x) => wash.find((w) => w.level === x.L && w.game === r.name && w.strat === r.strat && w.bet === r.bet));
    L.push(
      `| ${r.name} | ${r.strat} | ${money(r.bet)} | ${ws.map((w) => pct(w.costPct)).join(' | ')} | ${ws.map((w) => w.minutes.toFixed(1)).join(' | ')} | ${ws.map((w) => Math.round(w.gameMinutes)).join(' | ')} |`,
    );
  }
  L.push('', 'Cage limit by level (no Fake ID or chip traits; each adds to it): ' + R.levels.map((x) => `Lv ${x.L} ${money(x.limit)} (wash ${pct(x.req, 0)})`).join(', ') + '.');
  return L.join('\n') + '\n';
}

main().then(() => process.exit(0)).catch((e) => {
  console.error(e);
  process.exit(1);
});
