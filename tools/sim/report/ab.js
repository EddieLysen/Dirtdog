'use strict';
// A/B report for a sweep (tools/sim/sweep.js): each arm against the first (the control), paired run by run
// on the same persona and seed. For each measure: the two means, the mean difference (arm minus control)
// and a 95% bootstrap interval on that difference. An interval that does not cross 0 is marked.
//
//   node tools/sim/report/ab.js runs/kush40        -> runs/kush40/ab.html, ab.csv
//
// Measures: days spent in each chapter (pairs where both runs finished it), cash (dirty + clean) on day N
// of the run, stuck rate, ending rate and the last chapter reached, where chapter 6's rep came from
// (runners, side paths, the street), and what arrests cost (busts, cash taken, fines).
const fs = require('fs');
const path = require('path');

const BOOT = 2000;

function mulberry(a) {
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Mean of d and a 95% percentile bootstrap interval on it (seeded, so a report rebuilds the same). */
function bootstrap(d, n = BOOT, seed = 1) {
  if (!d.length) return { mean: null, lo: null, hi: null };
  const mean = d.reduce((x, y) => x + y, 0) / d.length;
  if (d.length < 2) return { mean, lo: null, hi: null };
  const r = mulberry(seed);
  const ms = new Float64Array(n);
  for (let b = 0; b < n; b++) {
    let s = 0;
    for (let i = 0; i < d.length; i++) s += d[Math.floor(r() * d.length)];
    ms[b] = s / d.length;
  }
  ms.sort();
  return { mean, lo: ms[Math.floor(0.025 * (n - 1))], hi: ms[Math.ceil(0.975 * (n - 1))] };
}

/** The measures of one run, from run.js's JSON (rows + summary). Missing measures are left out. */
function measures(run, o) {
  const rows = run.rows || [],
    sum = run.summary || {};
  const m = {};
  const last = rows[rows.length - 1] || {};
  m.stuck = sum.stuck ? 1 : 0;
  m.ending = sum.ending ? 1 : 0;
  if (last.ch != null) m.lastChapter = last.ch;
  const first = rows.length ? rows[0].ch : null;
  const byCh = {};
  for (const r of rows) if (r.ch != null) byCh[r.ch] = (byCh[r.ch] || 0) + 1;
  for (const k in byCh) {
    const ch = Number(k);
    const finished = rows.some((r) => r.ch > ch) || !!sum.ending;
    // a scenario start drops the run partway into its first chapter
    if (finished && !(o.scenario && ch === first)) m[`days.ch${ch}`] = byCh[k];
  }
  // where rank progress came from in a chapter (default 6, Kingpin): runners, the other capped side paths
  // (home, jobs, fish, biz, cook) and the rest (the street: hand sales, fights, story), as % of the rep gained,
  // and side-path rep per day. Needs rows with repBy (planner.js); older runs leave these out.
  for (const c of o.repCh || [6]) {
    const i0 = rows.findIndex((r) => r.ch === c);
    if (i0 < 0 || !rows.some((r) => r.ch === c && r.repBy)) continue;
    let crew = 0,
      side = 0,
      n = 0;
    for (const r of rows)
      if (r.ch === c) {
        n++;
        for (const k in r.repBy || {}) (k === 'crew' ? (crew += r.repBy[k]) : (side += r.repBy[k]));
      }
    const lastRow = rows.filter((r) => r.ch === c).pop(),
      startRep = i0 ? rows[i0 - 1].rep || 0 : 0,
      gained = (lastRow.rep || 0) - startRep;
    if (gained > 0) {
      m[`rep.ch${c}.crew`] = (100 * crew) / gained;
      m[`rep.ch${c}.side`] = (100 * side) / gained;
      m[`rep.ch${c}.street`] = (100 * Math.max(0, gained - crew - side)) / gained;
    }
    if (n) m[`repday.ch${c}.side`] = side / n;
  }
  for (const n of o.moneyDays || []) {
    const r = rows[n - 1];
    if (r) m[`cash.d${n}`] = (r.dirty || 0) + (r.clean || 0);
  }
  // what arrests cost over the run (rows[].law, totals so far): busts, dirty cash they took, fines paid,
  // and arrests per 100 days played
  const law = last.law;
  if (law) {
    m['law.busts'] = law.busts;
    m['law.took'] = law.took;
    m['law.fines'] = law.fines;
    m['law.cost'] = law.took + law.fines;
    m['law.per100'] = rows.length ? (100 * law.busts) / rows.length : 0;
  }
  return m;
}

function loadArm(dir) {
  const runs = {};
  if (!fs.existsSync(dir)) return runs;
  for (const f of fs.readdirSync(dir)) {
    const m = f.match(/^(\w+)-seed(\d+)\.json$/);
    if (!m) continue;
    try {
      runs[`${m[1]}|${m[2]}`] = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8'));
    } catch (e) {} // a run cut short by a kill: left out until it is played again
  }
  return runs;
}

const ORDER = (k) => {
  const [g, rest] = k.split('.');
  const n = rest ? Number(rest.replace(/\D/g, '')) : 0;
  return ({ days: 0, cash: 1, law: 2 }[g] ?? 3) * 1000 + n;
};
const NAMES = {
  stuck: 'Stuck rate',
  ending: 'Reached an ending',
  lastChapter: 'Last chapter reached',
  'law.busts': 'Arrests per run',
  'law.took': 'Cash taken in busts',
  'law.fines': 'Fines paid',
  'law.cost': 'Busts + fines',
  'law.per100': 'Arrests per 100 days',
};
const REP_NAMES = { crew: 'from runners', side: 'from side paths', street: 'from the street' };
const nameOf = (k) =>
  NAMES[k] ||
  (k.startsWith('rep.ch') && `% of chapter ${k.split('.')[1].slice(2)} rep ${REP_NAMES[k.split('.')[2]]}`) ||
  (k.startsWith('repday.ch') && `Side-path rep a day in chapter ${k.split('.')[1].slice(2)}`) ||
  (k.startsWith('days.ch')
    ? `Days in chapter ${k.slice(7)}`
    : k.startsWith('cash.d')
      ? `Cash on day ${k.slice(6)}`
      : k);
const RATE = new Set(['stuck', 'ending']);

/** Compare every arm with the first. filter(persona) limits to one persona. */
function compare(sweep, armRuns, persona) {
  const control = sweep.arms[0];
  const ctl = armRuns[control.dir];
  const out = [];
  for (const arm of sweep.arms.slice(1)) {
    const runs = armRuns[arm.dir];
    const keys = Object.keys(runs).filter((k) => ctl[k] && (!persona || k.startsWith(persona + '|')));
    const mA = {},
      mB = {};
    for (const k of keys) {
      mA[k] = measures(ctl[k], sweep);
      mB[k] = measures(runs[k], sweep);
    }
    const names = [...new Set(keys.flatMap((k) => Object.keys(mA[k]).concat(Object.keys(mB[k]))))].sort(
      (x, y) => ORDER(x) - ORDER(y),
    );
    const rows = names.map((name, i) => {
      const both = keys.filter((k) => mA[k][name] != null && mB[k][name] != null);
      const a = both.map((k) => mA[k][name]),
        b = both.map((k) => mB[k][name]);
      const avg = (x) => (x.length ? x.reduce((s, v) => s + v, 0) / x.length : null);
      const bs = bootstrap(
        both.map((k, j) => b[j] - a[j]),
        BOOT,
        1 + i,
      );
      return {
        measure: name,
        n: both.length,
        // how many runs had it in each arm: for days per chapter, the runs that finished the chapter
        nA: keys.filter((k) => mA[k][name] != null).length,
        nB: keys.filter((k) => mB[k][name] != null).length,
        control: avg(a),
        arm: avg(b),
        diff: bs.mean,
        lo: bs.lo,
        hi: bs.hi,
        sig: bs.lo != null && (bs.lo > 0 || bs.hi < 0),
      };
    });
    out.push({ arm, pairs: keys.length, rows });
  }
  return out;
}

const esc = (s) =>
  String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function fmt(v, measure, signed) {
  if (v == null) return '–';
  const sign = signed && v > 0 ? '+' : '';
  if (RATE.has(measure)) return sign + Math.round(v * 100) + '%';
  if (measure.startsWith('cash'))
    return (v < 0 ? '−' : sign) + '$' + Math.abs(Math.round(v)).toLocaleString('en-US');
  return sign + (Math.round(v * 10) / 10).toString();
}
const ci = (r) => (r.lo == null ? '–' : `${fmt(r.lo, r.measure, true)} to ${fmt(r.hi, r.measure, true)}`);

function table(cmp, controlName) {
  return cmp
    .map(
      (
        c,
      ) => `<h3>${esc(c.arm.name)} <span class="k">vs ${esc(controlName)} · ${c.pairs} paired runs${c.arm.sets.length ? ' · ' + c.arm.sets.map(esc).join('; ') : ''}</span></h3>
<table><tr><th>Measure</th><th>${esc(controlName)}</th><th>${esc(c.arm.name)}</th><th>Difference</th><th>95% interval</th><th>Pairs</th></tr>
${c.rows
  .map(
    (r) =>
      `<tr${r.sig ? ' class="sig"' : ''}><td>${esc(nameOf(r.measure))}</td><td>${fmt(r.control, r.measure)}</td><td>${fmt(r.arm, r.measure)}</td><td><b>${fmt(r.diff, r.measure, true)}</b></td><td>${ci(r)}${r.sig ? ' <span class="tag">clear</span>' : ''}</td><td class="k">${r.n}${r.nA !== r.nB ? ` (${r.nA} vs ${r.nB} had it)` : ''}</td></tr>`,
  )
  .join('')}</table>`,
    )
    .join('');
}

function buildAB(dir) {
  const sweep = JSON.parse(fs.readFileSync(path.join(dir, 'sweep.json'), 'utf8'));
  const armRuns = {};
  for (const arm of sweep.arms) armRuns[arm.dir] = loadArm(path.join(dir, arm.dir));
  const all = compare(sweep, armRuns);
  const per = sweep.personas.length > 1 ? sweep.personas.map((p) => [p, compare(sweep, armRuns, p)]) : [];
  // CSV: every comparison, overall and per persona
  const head = [
    'arm',
    'persona',
    'measure',
    'pairs',
    'control_mean',
    'arm_mean',
    'diff',
    'ci_lo',
    'ci_hi',
    'clear',
  ];
  const lines = [head.join(',')];
  const put = (persona, cmp) => {
    for (const c of cmp)
      for (const r of c.rows)
        lines.push(
          [c.arm.name, persona, r.measure, r.n, r.control, r.arm, r.diff, r.lo, r.hi, r.sig ? 1 : 0]
            .map((v) =>
              v == null
                ? ''
                : typeof v === 'number'
                  ? String(Math.round(v * 1000) / 1000)
                  : `"${String(v).replace(/"/g, '""')}"`,
            )
            .join(','),
        );
  };
  put('all', all);
  for (const [p, cmp] of per) put(p, cmp);
  fs.writeFileSync(path.join(dir, 'ab.csv'), lines.join('\n') + '\n');
  const control = sweep.arms[0];
  const counts = sweep.arms.map((a) => `${esc(a.name)}: ${Object.keys(armRuns[a.dir]).length}`).join(' · ');
  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dirtdogs sweep: A/B</title>
<style>
:root{color-scheme:light;--bg:#fff;--ink:#191919;--ink2:#666;--grid:#e6e6e6;--hl:#eef5fd;--tag:#257de0}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#191919;--ink:#efefef;--ink2:#9c9c9c;--grid:#333;--hl:#1d2a3a;--tag:#338ced}}
body{background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;margin:24px auto;max-width:1000px;padding:0 16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:26px 0 6px}h3{font-size:15px;margin:18px 0 4px}.k{color:var(--ink2);font-weight:400}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:4px 8px;border-bottom:1px solid var(--grid)}
tr.sig td{background:var(--hl)}.tag{font-size:11px;border:1px solid var(--tag);color:var(--tag);border-radius:4px;padding:0 4px}
details summary{cursor:pointer;margin-top:18px;font-weight:600}
</style></head><body>
<h1>Sweep: each arm vs ${esc(control.name)}</h1>
<p class="k">${sweep.personas.map(esc).join(', ')} · seeds ${esc(sweep.seeds.join(','))} · ${sweep.days} days · ${sweep.planner ? 'planner on' : 'planner off'}${sweep.scenario ? ' · scenario ' + esc(sweep.scenario) : ''} · runs per arm: ${counts}</p>
<p class="k">Differences are arm minus control, paired on the same persona and seed. The interval is a 95% bootstrap over those pairs (${BOOT} resamples). Highlighted rows have an interval that does not cross 0. Days in a chapter only count pairs where both runs finished it, so check the pair count: an arm that gets more runs through a chapter can look slower there.</p>
<h2>All personas</h2>
${table(all, control.name)}
${per.map(([p, cmp]) => `<details><summary>${esc(p)} only</summary>${table(cmp, control.name)}</details>`).join('')}
<p class="k">Data: ab.csv next to this page; each run's rows are in its arm's folder.</p>
</body></html>`;
  const file = path.join(dir, 'ab.html');
  fs.writeFileSync(file, html);
  return { html: file, csv: path.join(dir, 'ab.csv'), all };
}

if (require.main === module) {
  const dir = process.argv[2];
  if (!dir) {
    console.error('usage: node tools/sim/report/ab.js <sweep folder>');
    process.exit(2);
  }
  const r = buildAB(dir);
  console.log(`${r.html}\n${r.csv}`);
}
module.exports = { buildAB, bootstrap, measures, compare };
