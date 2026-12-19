'use strict';
// Sweeps: the same seeds and personas played under several setups ("arms"), side by side, then an A/B
// report of each arm against the first. See README.md.
//
//   node tools/sim/sweep.js --arm base --arm "kush40: STRAINS.kush.base=40" --seeds 1-10 --persona all \
//        --days 200 -j 6 --out runs/kush40
//   node tools/sim/sweep.js --grid "BAL.deliveryMult=1.2|1.5|2" --seeds 1-8 --days 120 --out runs/delivery
//
// An arm is "name: set; set; ..." (sets as in run.js --set; "name" alone is an arm with no changes).
// --grid PATH=a|b|c adds one arm per value; the first value is the control. With only --arm or --grid
// arms that all change something, a "base" arm with no changes is added first as the control.
// Every arm plays the same seeds, so differences are paired run by run. A killed sweep resumes: run it
// again with the same --out and finished runs are skipped. Then the report is rebuilt:
//   node tools/sim/report/ab.js runs/kush40
const path = require('path');
const fs = require('fs');
const { fanout, childArgs, parseArgs, seedList, PERSONAS } = require('./run');
const { parseSet } = require('./overrides');

const HELP = `Usage: node tools/sim/sweep.js [arms] [run options] --out DIR

  --arm "NAME: SET; SET"   one setup (repeatable). The first arm is the control.
  --grid "PATH=A|B|C"      one arm per value of PATH, named PATH=value
  --seeds, --persona, --days, --stuck-days, --scenario, --no-planner, --teleport, -j, --redo
                           as in run.js; every arm uses the same ones
  --money-days 30,60,90    days to compare cash at in the report (default 30,60,90)
  --out DIR                where runs go (DIR/<arm>/<persona>-seed<N>.json) and the report`;

// file and folder names that work on Windows too
const safe = (s) =>
  String(s)
    .replace(/[^A-Za-z0-9_.=+-]+/g, '_')
    .replace(/[=]/g, '-')
    .slice(0, 60) || 'arm';

function parseArm(s) {
  const i = s.indexOf(':');
  const name = (i < 0 ? s : s.slice(0, i)).trim();
  const sets =
    i < 0
      ? []
      : s
          .slice(i + 1)
          .split(';')
          .map((x) => x.trim())
          .filter(Boolean);
  sets.forEach(parseSet); // fail early on a malformed one
  return { name, sets };
}

function parseGrid(s) {
  const m = s.match(/^\s*([^=]+?)\s*=\s*(.+)$/);
  if (!m) throw new Error(`--grid wants PATH=A|B|C (got "${s}")`);
  return m[2].split('|').map((v) => {
    const set = `${m[1]}=${v.trim()}`;
    parseSet(set);
    return { name: set, sets: [set] };
  });
}

function parse(argv) {
  const arms = [],
    rest = [];
  let moneyDays = [30, 60, 90];
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--arm') arms.push(parseArm(argv[++i]));
    else if (k === '--grid') arms.push(...parseGrid(argv[++i]));
    else if (k === '--money-days') moneyDays = argv[++i].split(',').map(Number);
    else if (k === '-h' || k === '--help') {
      console.log(HELP);
      process.exit(0);
    } else rest.push(k);
  }
  const a = parseArgs(rest);
  if (!a.out) throw new Error('--out DIR is required, so a sweep can resume');
  if (!arms.length) throw new Error('give at least one --arm or --grid');
  const fromGrid = arms.length > 1 && arms.every((x) => x.sets.length === 1 && x.name === x.sets[0]);
  if (!fromGrid && arms[0].sets.length) arms.unshift({ name: 'base', sets: [] });
  if (arms.length < 2) throw new Error('a sweep needs at least two arms (one is the control)');
  const names = new Set();
  for (const arm of arms) {
    arm.dir = safe(arm.name);
    if (names.has(arm.dir)) throw new Error(`two arms share the name ${arm.dir}`);
    names.add(arm.dir);
  }
  return { a, arms, moneyDays };
}

async function main() {
  let p;
  try {
    p = parse(process.argv.slice(2));
  } catch (e) {
    console.error(`${e.message}\n\n${HELP}`);
    return 2;
  }
  const { a, arms, moneyDays } = p;
  const seeds = seedList(a.seeds || String(a.seed));
  const personas = a.persona === 'all' ? PERSONAS : [a.persona];
  const out = path.resolve(a.out);
  fs.mkdirSync(out, { recursive: true });
  const manifest = {
    arms: arms.map(({ name, sets, dir }) => ({ name, sets, dir })),
    seeds,
    personas,
    days: a.days,
    stuckDays: a.stuckDays,
    scenario: a.scenario || null,
    planner: !a.noPlanner,
    teleport: !!a.teleport,
    moneyDays,
  };
  const mf = path.join(out, 'sweep.json');
  if (fs.existsSync(mf)) {
    const old = JSON.parse(fs.readFileSync(mf, 'utf8'));
    const same = (k) => JSON.stringify(old[k]) === JSON.stringify(manifest[k]);
    const diff = ['days', 'stuckDays', 'scenario', 'planner', 'teleport'].filter((k) => !same(k));
    if (diff.length && !a.redo) {
      console.error(`${out} holds a sweep with different ${diff.join(', ')}. Use another --out, or --redo.`);
      return 2;
    }
    // keep arms and seeds from earlier runs of this sweep so the report still finds them
    for (const arm of old.arms || [])
      if (!manifest.arms.some((x) => x.dir === arm.dir)) manifest.arms.push(arm);
  }
  fs.writeFileSync(mf, JSON.stringify(manifest, null, 1));
  // interleave arms, so a sweep stopped halfway still has every arm on the first seeds
  const jobs = [];
  for (const s of seeds)
    for (const per of personas)
      for (const arm of arms) {
        const base = { ...a, set: arm.sets };
        jobs.push({
          file: path.join(out, arm.dir, `${per}-seed${s}.json`),
          args: ['--seed', s, '--persona', per, ...childArgs(base)],
          tag: `${arm.name.slice(0, 28).padEnd(28)} ${per.padEnd(12)} seed ${String(s).padEnd(4)}`,
          fields: { seed: s, persona: per, arm: arm.name },
        });
      }
  console.log(
    `${arms.length} arms × ${personas.length} personas × ${seeds.length} seeds, ${a.days} days each -> ${out}`,
  );
  const t0 = Date.now();
  const results = await fanout(jobs, { jobs: a.jobs, redo: a.redo });
  for (const arm of arms)
    fs.writeFileSync(
      path.join(out, arm.dir, 'summary.json'),
      JSON.stringify(
        results.filter((r) => r.arm === arm.name),
        null,
        1,
      ),
    );
  console.log(`runs done in ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  const { buildAB } = require('./report/ab');
  const r = buildAB(out);
  console.log(`report: ${r.html}`);
  return results.some((x) => x.failed) ? 1 : 0;
}

if (require.main === module)
  main().then(
    (code) => process.exit(code),
    (e) => {
      console.error(e && e.stack ? e.stack : e);
      process.exit(1);
    },
  );

module.exports = { parseArm, parseGrid, safe };
