'use strict';
// Baseline runner: plays many headless games with the metrics recorder attached and writes one folder
// per run under --out. The policy is today's tools/playbot/playbot.js day loop, unchanged. Minigames
// are played by tools/sim/agents if that folder exists (handle(h, ctx) -> true when it played one);
// without it, a minigame step simply stalls and the stall is recorded, which is data too.
//
//   node tools/sim/metrics/run.js --seeds 1-10 --personas aggressive,conservative,casual \
//        --starts fresh,flats,harbor --days 120 --jobs 3 --out sim-out/baseline
//
// Then: node tools/sim/report/build.js sim-out/baseline
const path = require('path');
const fs = require('fs');
const { fork } = require('child_process');
const { attach } = require('./recorder');

const ROOT = path.resolve(__dirname, '../../..');
const PLAYBOT = 'tools/playbot/playbot.js';

function args(argv) {
  const o = {
    seeds: '1-3',
    personas: 'aggressive',
    starts: 'fresh',
    days: 120,
    jobs: 1,
    out: 'sim-out/baseline',
    stall: 30,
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
  const p = path.join(__dirname, '..', 'agents', 'index.js');
  if (!fs.existsSync(p)) return null;
  try {
    return require(p);
  } catch (e) {
    console.error('agents failed to load, running without them:', e.message);
    return null;
  }
}

// The game loads js/dev/dev.js through a <script> tag it adds itself, which a headless harness may not
// run. Load it directly if __dev is missing (no panel: nothing to show).
function ensureDev(h) {
  if (h.ev('!!window.__dev')) return;
  h.ev('window.__devNoPanel=true;window.__devBridge=window.__devBridge||((s)=>(0,eval)(s))');
  h.ev(fs.readFileSync(path.join(ROOT, 'js/dev/dev.js'), 'utf8'));
}

async function newGame(h, start) {
  ensureDev(h);
  h.ev("document.getElementById('btnNew').click()");
  h.clock.tick(500);
  h.ev("[...document.querySelectorAll('#foot button')].find(b=>/know what/i.test(b.textContent))?.click()");
  h.clock.tick(500);
  if (start && start !== 'fresh') {
    const ok = h.ev(`window.__dev&&__dev.load(${JSON.stringify(start)})`);
    if (ok === false) throw new Error('unknown scenario ' + start);
    h.clock.tick(500);
    h.ev('closeModal&&closeModal()');
  }
}

// one game, start to finish
async function runOne({ seed, persona, start, days, out, stall }) {
  const { boot } = require(path.join(ROOT, 'tools/sim/harness.js'));
  const id = `${start}-${persona}-s${seed}`;
  const dir = path.join(out, id);
  const h = await boot({ seed, query: '?dev=1', scripts: [PLAYBOT] });
  let rec = null;
  try {
    await newGame(h, start);
    h.ev(`window.__ap.cfg=window.__ap.PERSONAS[${JSON.stringify(persona)}]`);
    const agents = agentsModule();
    rec = attach(h, {
      dir,
      stallDays: Number(stall),
      meta: { id, seed, persona, start, policy: 'playbot.js', agents: !!agents },
    });
    const d0 = h.ev('S.day');
    let resume = false;
    while (h.ev('S.day') - d0 < days) {
      const r = JSON.parse(h.ev(`JSON.stringify(window.__ap.day(${resume ? 1 : ''}))`));
      resume = false;
      rec.act(`day ${r.d}: ${r.step0} -> ${r.step1}${r.pause ? ' (pause ' + r.pause + ')' : ''}`);
      if (r.pause) {
        const played =
          agents && agents.handle ? await agents.handle(h, { pause: r.pause, step: r.step1, rec }) : false;
        rec.act(played ? 'played ' + r.pause : 'no agent for ' + r.pause);
        resume = true;
        continue;
      }
      if (agents && agents.handle) await agents.handle(h, { step: r.step1, rec });
      for (const l of JSON.parse(h.ev('JSON.stringify(window.__ap.log.splice(0))'))) rec.act(l);
      rec.drain();
      if (r.ending || h.ev('!!(S.flags&&S.flags.ending)')) return await rec.close('ending');
      if (rec.stalled()) {
        rec.stall(`no story progress for ${rec.stuckFor()} days`);
        return await rec.close('stall');
      }
    }
    return await rec.close('days');
  } catch (e) {
    if (rec) {
      rec.stall('error: ' + e.message);
      return await rec.close('error', { error: String(e.stack || e).slice(0, 2000) });
    }
    fs.mkdirSync(dir, { recursive: true });
    const r = { id, seed, persona, start, how: 'error', error: String(e.stack || e).slice(0, 2000) };
    fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(r, null, 1));
    return r;
  } finally {
    h.close();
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
        plan.push({ seed, persona, start, days: Number(o.days), out, stall: o.stall });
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
module.exports = { runOne, newGame };
