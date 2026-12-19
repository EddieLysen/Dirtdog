'use strict';
// Baseline runner: plays many headless games with the metrics recorder attached and writes one folder
// per run under --out. Each game is tools/sim/play.js (the playtest bot's day loop on the harness), and
// its minigames are played by tools/sim/agents at --skill when that folder exists, otherwise by
// play.js's own players. Nothing in the game or the bot is changed.
//
//   node tools/sim/metrics/run.js --seeds 1-10 --personas aggressive,conservative,casual \
//        --starts fresh,flats,harbor --days 150 --jobs 3 --out sim-out/baseline
//   --skill weak|median|strong   minigame agents' skill (default median); --agents off uses play.js's players
//
// Then: node tools/sim/report/build.js sim-out/baseline --start fresh
const path = require('path');
const fs = require('fs');
const { fork } = require('child_process');
const { attach } = require('./recorder');

const SIM = path.resolve(__dirname, '..');

function args(argv) {
  const o = {
    seeds: '1-3',
    personas: 'aggressive',
    starts: 'fresh',
    days: 120,
    jobs: 1,
    out: 'sim-out/baseline',
    stall: 30,
    skill: 'median',
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const k = a.slice(2);
      const v = argv[i + 1] && !argv[i + 1].startsWith('--') ? argv[++i] : true;
      o[k] = v;
    }
  }
  return o;
}
const range = (s) =>
  String(s)
    .split(',')
    .flatMap((p) => {
      const [a, b] = p.split('-').map(Number);
      return b ? Array.from({ length: b - a + 1 }, (_, i) => a + i) : [a];
    });

function agentsModule() {
  const p = path.join(SIM, 'agents', 'index.js');
  if (!fs.existsSync(p)) return null;
  try {
    return require(p);
  } catch (e) {
    console.error('agents failed to load, using play.js minigame players:', e.message);
    return null;
  }
}

// play() boots its own game, so catch the booted game by wrapping the harness's boot() before play.js
// takes its copy. That is where the recorder goes in, before the first day is played.
function hookBoot(onBoot) {
  const H = require(path.join(SIM, 'harness.js'));
  const boot = H.boot;
  H.boot = async (o) => {
    const sim = await boot(o);
    onBoot(sim);
    return sim;
  };
  return require(path.join(SIM, 'play.js'));
}

// one game, start to finish
async function runOne({ seed, persona, start, days, out, stall, skill, noAgents }) {
  const id = `${start}-${persona}-s${seed}`;
  const dir = path.join(out, id);
  const agents = noAgents ? null : agentsModule();
  let sim = null,
    rec = null,
    dumped = false;
  const { play } = hookBoot((s) => {
    sim = s;
    if (agents && agents.realFights) agents.realFights(s);
    // The recorder goes in just before the first day is played: after the new game, the bot and any
    // scenario load, so its day rows and possessions start from the state the run really starts in.
    const ev = s.ev;
    s.ev = (src) => {
      if (!rec && src === 'window.__ap.day()') {
        rec = attach(s, { dir, stallDays: Number(stall), meta });
        rec.act('start ' + start);
      }
      return ev(src);
    };
  });
  const meta = { id, seed, persona, start, skill, policy: 'play.js', agents: !!agents };
  try {
    const res = await play({
      days,
      seed,
      persona,
      scenario: start === 'fresh' ? undefined : start,
      stuckDays: Number(stall),
      minigames: agents && agents.minigames ? agents.minigames({ skill, seed }) : undefined,
      onDay: (r) => {
        rec.act(`day ${r.d}: ${r.step0} -> ${r.step1}${r.pause ? ' (pause ' + r.pause + ')' : ''}`);
        for (const l of sim.ev('window.__ap.log.splice(0)').slice()) rec.act(l);
        rec.drain();
        if (!dumped && rec.stalled()) {
          dumped = true;
          rec.stall(`no story progress for ${rec.stuckFor()} days`);
        }
      },
    });
    if (!rec) throw new Error('no day was played');
    const last = res.rows[res.rows.length - 1] || {};
    const how = last.ending ? 'ending' : dumped || last.stuck ? 'stall' : 'days';
    return await rec.close(how, { pageErrors: res.errors.length, lastRow: { d: last.d, step1: last.step1, ending: last.ending, pause: last.pause }, rows: res.rows.length });
  } catch (e) {
    if (rec) {
      try {
        rec.stall('error: ' + e.message);
      } catch (e2) {}
      return await rec.close('error', { error: String(e.stack || e).slice(0, 2000) });
    }
    fs.mkdirSync(dir, { recursive: true });
    const r = Object.assign({}, meta, { how: 'error', error: String(e.stack || e).slice(0, 2000) });
    fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(r, null, 1));
    return r;
  }
}

async function main() {
  const o = args(process.argv.slice(2));
  if (o.one) {
    // child process: one run, result back to the parent
    const r = await runOne(JSON.parse(o.one));
    process.send ? process.send(r) : console.log(JSON.stringify(r));
    return;
  }
  const out = path.resolve(o.out);
  const plan = [];
  for (const start of String(o.starts).split(','))
    for (const persona of String(o.personas).split(','))
      for (const seed of range(o.seeds))
        plan.push({
          seed,
          persona,
          start,
          days: Number(o.days),
          out,
          stall: o.stall,
          skill: o.skill,
          noAgents: o.agents === 'off',
        });
  console.log(`${plan.length} runs, ${o.jobs} at a time -> ${out}`);
  const t0 = Date.now();
  let next = 0,
    done = 0;
  const one = () =>
    new Promise((res) => {
      if (next >= plan.length) return res();
      const job = plan[next++];
      const c = fork(__filename, ['--one', JSON.stringify(job)], {
        stdio: ['ignore', 'inherit', 'inherit', 'ipc'],
      });
      let got = null;
      c.on('message', (m) => (got = m));
      c.on('exit', () => {
        done++;
        const r = got || { id: `${job.start}-${job.persona}-s${job.seed}`, how: 'crashed' };
        console.log(
          `[${done}/${plan.length}] ${r.id}: ${r.how} day ${r.lastDay ?? '?'} ch${r.ch ?? '?'} "${r.step ?? ''}" ${r.msPerDay ?? '?'} ms/day`,
        );
        res(one());
      });
    });
  await Promise.all(Array.from({ length: Math.max(1, Number(o.jobs)) }, one));
  console.log(`done in ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}

if (require.main === module) main();
module.exports = { runOne };
