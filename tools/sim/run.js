'use strict';
// Headless playtest runs from the command line. See README.md.
//
//   node tools/sim/run.js                                  # 30 days, seed 1, aggressive
//   node tools/sim/run.js --days 120 --seed 3 --persona conservative --json out.json
//   node tools/sim/run.js --seeds 1-16 --persona all -j 8 --days 200 --out runs/today
const path = require('path');
const fs = require('fs');
const os = require('os');
const crypto = require('crypto');
const { spawn } = require('child_process');

const PERSONAS = ['conservative', 'aggressive', 'casual'];
const HELP = `Usage: node tools/sim/run.js [options]

  --days N          game days to play (default 30)
  --seed N          seed for the game's randomness (default 1)
  --seeds A-B       many runs, one per seed (also "1,4,9"); use with -j and --out
  --persona P       conservative | aggressive (default) | casual | all
  --until STEP      stop when this story step becomes current
  --stuck-days N    report STUCK after N days on one step (default 10)
  --scenario NAME   start from a dev scenario (development aid, not a natural run)
  --load FILE       start from a state file written by --save (development aid)
  --save FILE       write the final game state here (loads in the browser with __dev.importState)
  --json FILE       write rows, errors and the bot's log (single run)
  --out DIR         many runs: write one JSON per run plus summary.json here
  -j N              runs at a time (default: CPU cores - 1)
  --teleport        jump to places instead of walking (the browser bot's way; faster, less realistic)
  --no-planner      the bot alone, without the goal layer that reads each step's need
  --quiet           no day-by-day table`;

function parseArgs(argv) {
  const a = { days: 30, seed: 1, persona: 'aggressive', stuckDays: 10 };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i],
      v = () => argv[++i];
    if (k === '--days') a.days = +v();
    else if (k === '--seed') a.seed = +v();
    else if (k === '--seeds') a.seeds = v();
    else if (k === '--persona') a.persona = v();
    else if (k === '--until') a.until = v();
    else if (k === '--stuck-days') a.stuckDays = +v();
    else if (k === '--scenario') a.scenario = v();
    else if (k === '--load') a.load = v();
    else if (k === '--save') a.save = v();
    else if (k === '--json') a.json = v();
    else if (k === '--out') a.out = v();
    else if (k === '-j' || k === '--jobs') a.jobs = +v();
    else if (k === '--quiet') a.quiet = true;
    else if (k === '--teleport') a.teleport = true;
    else if (k === '--no-planner') a.noPlanner = true;
    else if (k === '-h' || k === '--help') {
      console.log(HELP);
      process.exit(0);
    } else {
      console.error(`Unknown option ${k}\n\n${HELP}`);
      process.exit(2);
    }
  }
  if (a.persona !== 'all' && !PERSONAS.includes(a.persona)) {
    console.error(`--persona must be one of ${PERSONAS.join(', ')} or all`);
    process.exit(2);
  }
  return a;
}

function seedList(s) {
  return s.split(',').flatMap((part) => {
    const m = part.match(/^(\d+)-(\d+)$/);
    if (!m) return [+part];
    const out = [];
    for (let n = +m[1]; n <= +m[2]; n++) out.push(n);
    return out;
  });
}

/** A short fingerprint of a run, to check that the same seed plays the same game. */
function runHash(rows) {
  const keep = rows.map((r) => [r.d, r.step1, r.dirty, r.clean, r.heat, r.rep, r.sold]);
  return crypto.createHash('sha1').update(JSON.stringify(keep)).digest('hex').slice(0, 10);
}

function summary(res, o, ms) {
  const rows = res.rows,
    last = rows[rows.length - 1] || {};
  const steps = [];
  for (const r of rows) if (r.step1 !== (steps[steps.length - 1] || {}).step) steps.push({ step: r.step1, day: r.d });
  return {
    seed: o.seed,
    persona: o.persona,
    days: rows.length,
    lastDay: last.d,
    step: last.step1 ?? null,
    stuck: !!last.stuck,
    ending: last.ending || null,
    dirty: last.dirty,
    clean: last.clean,
    heat: last.heat,
    errors: res.errors.length,
    walkMin: last.walkMin || 0,
    noPath: last.noPath || 0,
    msPerDay: rows.length ? Math.round(ms / rows.length) : 0,
    hash: runHash(rows),
    steps,
  };
}

function table(rows) {
  const pad = (v, n) => String(v ?? '').padStart(n);
  console.log('day  step reached                    dirty  clean    net   rev   exp  heat  rep  love sold');
  let prev;
  for (const r of rows) {
    const mark = r.step1 !== prev ? '*' : ' ';
    console.log(
      `${pad(r.d, 3)} ${mark} ${String(r.step1).slice(0, 30).padEnd(30)} ${pad(r.dirty, 6)} ${pad(r.clean, 6)} ${pad(r.net || 0, 6)} ${pad(r.rev || 0, 5)} ${pad(r.exp || 0, 5)} ${pad(r.heat, 5)} ${pad(r.rep, 4)} ${pad(r.love || 0, 5)} ${pad(r.sold, 4)}` +
        (r.idle ? ' idle' : '') +
        (r.away ? ' AWAY' : '') +
        (r.buys && r.buys.length ? ' ' + r.buys.join(',') : ''),
    );
    prev = r.step1;
  }
}

async function single(a) {
  const { play } = require('./play');
  const t0 = Date.now();
  const res = await play({
    days: a.days,
    seed: a.seed,
    persona: a.persona,
    until: a.until,
    stuckDays: a.stuckDays,
    scenario: a.scenario,
    load: a.load ? fs.readFileSync(a.load, 'utf8') : undefined,
    save: !!a.save,
    teleport: !!a.teleport,
    noPlanner: !!a.noPlanner,
  });
  const ms = Date.now() - t0;
  const sum = summary(res, a, ms);
  if (!a.quiet) table(res.rows);
  const last = res.rows[res.rows.length - 1];
  if (last && last.stuck) console.log(`STUCK on '${last.step1}' for ${a.stuckDays}+ days`);
  if (res.errors.length) console.log('PAGE ERRORS:\n  ' + res.errors.slice(0, 5).join('\n  '));
  console.log(
    `seed ${a.seed} ${a.persona}: ${sum.days} days in ${(ms / 1000).toFixed(1)}s (${sum.msPerDay} ms/day), hash ${sum.hash}`,
  );
  if (a.save && res.state) fs.writeFileSync(a.save, res.state);
  if (a.json) fs.writeFileSync(a.json, JSON.stringify({ summary: sum, rows: res.rows, errors: res.errors, log: res.log }, null, 1));
  return { sum, res };
}

/** Many runs, each in its own process (a crash or leak only loses that run). */
async function many(a) {
  const seeds = seedList(a.seeds || String(a.seed));
  const personas = a.persona === 'all' ? PERSONAS : [a.persona];
  const jobs = Math.max(1, a.jobs || os.cpus().length - 1);
  const out = a.out || path.join('runs', new Date().toISOString().replace(/[:.]/g, '-'));
  fs.mkdirSync(out, { recursive: true });
  const queue = [];
  for (const p of personas) for (const s of seeds) queue.push({ seed: s, persona: p });
  console.log(`${queue.length} runs, ${jobs} at a time, ${a.days} days each -> ${out}`);
  const results = [];
  const t0 = Date.now();
  const extra = [];
  if (a.until) extra.push('--until', a.until);
  if (a.scenario) extra.push('--scenario', a.scenario);
  if (a.load) extra.push('--load', a.load);
  if (a.teleport) extra.push('--teleport');
  if (a.noPlanner) extra.push('--no-planner');
  const worker = async () => {
    for (let job; (job = queue.shift()); ) {
      const file = path.join(out, `${job.persona}-seed${job.seed}.json`);
      const args = [__filename, '--seed', job.seed, '--persona', job.persona, '--days', a.days];
      args.push('--stuck-days', a.stuckDays, '--json', file, '--quiet', ...extra);
      const code = await new Promise((res) => {
        const ch = spawn(process.execPath, args.map(String), { stdio: ['ignore', 'pipe', 'pipe'] });
        let err = '';
        ch.stderr.on('data', (d) => (err += d));
        ch.on('close', (c) => {
          if (c && err) console.error(`seed ${job.seed} ${job.persona} failed:\n${err.slice(-800)}`);
          res(c);
        });
      });
      let sum = { ...job, failed: true, code };
      try {
        sum = JSON.parse(fs.readFileSync(file, 'utf8')).summary;
      } catch (e) {}
      results.push(sum);
      const tag = sum.failed ? 'FAILED' : sum.stuck ? `STUCK on ${sum.step}` : sum.ending ? `ending ${sum.ending}` : sum.step;
      console.log(
        `  ${job.persona.padEnd(12)} seed ${String(job.seed).padEnd(4)} day ${String(sum.lastDay ?? '-').padStart(3)}  ${tag}  (${sum.msPerDay ?? '-'} ms/day, ${sum.errors ?? '?'} errors)`,
      );
    }
  };
  await Promise.all(Array.from({ length: jobs }, worker));
  results.sort((x, y) => (x.persona + x.seed).localeCompare(y.persona + y.seed, undefined, { numeric: true }));
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(results, null, 1));
  const bad = results.filter((r) => r.failed || r.errors);
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)}s; ${bad.length} with page errors or failures; summary.json written`);
  return bad.length ? 1 : 0;
}

async function main() {
  const a = parseArgs(process.argv.slice(2));
  if (a.seeds || a.persona === 'all' || a.out) return many(a);
  const { sum } = await single(a);
  return sum.errors ? 1 : 0;
}

if (require.main === module)
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error(e && e.stack ? e.stack : e);
      process.exit(1);
    },
  );

module.exports = { runHash, summary, seedList };
