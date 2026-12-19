'use strict';
// Turns a folder of sim runs (tools/sim/metrics/run.js output) into one static report:
//   report.html   pacing, cash and heat bands, gates, stalls and incidents, by persona
//   runs.csv      one row per run
//   steps.csv     days on each story step, per run
//   chapters.csv  days per chapter, per run
//   bands.csv     cash and heat p10 / p50 / p90 per persona per day since start
//   gates.csv     days spent at each money, drip and Chemist gate, per run
//
//   node tools/sim/report/build.js sim-out/baseline [--out sim-out/baseline/report] [--start fresh]
const fs = require('fs');
const path = require('path');
const { checkTargets } = require('./targets');

// Story steps that wait on a number, not a task. Days on the step = days blocked by the gate.
const GATES = [
  { id: 'clean5k', label: '$5k clean (Clean books)', step: 'Clean books' },
  { id: 'clean25k', label: '$25k clean (Balance the books)', step: 'Balance the books' },
  { id: 'clean100k', label: '$100k clean (Paper trail)', step: 'Paper trail' },
  { id: 'mansion90k', label: '$90k mansion + Kingpin rank (Kingpin)', step: 'Kingpin' },
  { id: 'drip6', label: '6+ drip (Dress the part)', step: 'Dress the part' },
  { id: 'drip10', label: '10+ drip (Members only)', step: 'Members only' },
  { id: 'chem2', label: 'Chemist 2 (Black Tar)', step: 'Black Tar' },
  { id: 'chem3', label: 'Chemist 3 (Blue Glass)', step: 'Blue Glass' },
  { id: 'chem4', label: 'Chemist 4 (Pink Lace)', step: 'Pink Lace' },
];
const INCIDENTS = ['arrest', 'raid', 'overdose', 'fight', 'case', 'fine', 'court'];

const readNd = (f) =>
  fs.existsSync(f)
    ? fs
        .readFileSync(f, 'utf8')
        .split('\n')
        .filter(Boolean)
        .map((l) => JSON.parse(l))
    : [];

function loadRuns(dir) {
  const runs = [];
  for (const name of fs.readdirSync(dir).sort()) {
    const d = path.join(dir, name);
    const rj = path.join(d, 'run.json');
    if (!fs.statSync(d).isDirectory() || !fs.existsSync(rj)) continue;
    const run = JSON.parse(fs.readFileSync(rj, 'utf8'));
    run.id = run.id || name;
    run.persona = run.persona || 'unknown';
    run.dayRows = readNd(path.join(d, 'days.ndjson'));
    run.events = readNd(path.join(d, 'events.ndjson'));
    runs.push(run);
  }
  return runs;
}

// p in 0..1, linear interpolation; null for an empty list
function quantile(xs, p) {
  const a = xs.filter((x) => x != null && !Number.isNaN(x)).sort((x, y) => x - y);
  if (!a.length) return null;
  const i = (a.length - 1) * p,
    lo = Math.floor(i),
    hi = Math.ceil(i);
  return a[lo] + (a[hi] - a[lo]) * (i - lo);
}
const q3 = (xs) => [quantile(xs, 0.1), quantile(xs, 0.5), quantile(xs, 0.9)];

// Days on each step, from the day rows (each row is the step at bedtime). A step finished the same
// day it started counts 0 days. done = the run moved past it.
function stepSpans(run) {
  const out = [];
  let cur = null;
  for (const r of run.dayRows) {
    const key = r.ch + '|' + r.step;
    if (!cur || cur.key !== key) {
      if (cur) cur.done = true;
      cur = { key, ch: r.ch, step: r.step, first: r.day, last: r.day, days: 0, done: false };
      out.push(cur);
    }
    cur.days++;
    cur.last = r.day;
  }
  // story events catch steps that started and finished within one day
  for (const e of run.events)
    if (e.t === 'story' && !out.some((s) => s.ch === e.ch && s.step === e.step))
      out.push({
        key: e.ch + '|' + e.step,
        ch: e.ch,
        step: e.step,
        first: e.d,
        last: e.d,
        days: 0,
        done: true,
      });
  if (cur && run.how === 'ending') cur.done = true;
  out.sort((a, b) => a.ch - b.ch || a.first - b.first);
  // a run from a scenario may begin partway into its first step, so that span doesn't count as a time
  if (run.start && run.start !== 'fresh' && out.length) out[0].partial = true;
  return out;
}

function chapterDays(run) {
  const m = {};
  for (const r of run.dayRows) m[r.ch] = (m[r.ch] || 0) + 1;
  const last = run.dayRows.length ? run.dayRows[run.dayRows.length - 1].ch : null;
  return Object.entries(m).map(([ch, days]) => ({
    ch: Number(ch),
    days,
    done: Number(ch) !== last || run.how === 'ending',
  }));
}

function aggregate(runs) {
  const personas = [...new Set(runs.map((r) => r.persona))].sort();
  for (const r of runs) {
    r.spans = stepSpans(r);
    r.chapters = chapterDays(r);
  }
  // steps by persona: reached, done, days p10/50/90 over runs that finished the step
  const stepKeys = [];
  const seen = new Set();
  for (const r of runs)
    for (const s of r.spans)
      if (!seen.has(s.key)) {
        seen.add(s.key);
        stepKeys.push({ key: s.key, ch: s.ch, step: s.step });
      }
  stepKeys.sort((a, b) => a.ch - b.ch);
  const steps = stepKeys.map((k) => {
    const row = { ch: k.ch, step: k.step, by: {} };
    for (const p of personas) {
      const sp = runs.filter((r) => r.persona === p).flatMap((r) => r.spans.filter((s) => s.key === k.key));
      const done = sp.filter((s) => s.done);
      row.by[p] = {
        reached: sp.length,
        done: done.length,
        q: q3(done.map((s) => s.days)),
        stalled: sp.filter((s) => !s.done).length,
      };
    }
    return row;
  });
  const chs = [...new Set(runs.flatMap((r) => r.chapters.map((c) => c.ch)))].sort((a, b) => a - b);
  const chapters = chs.map((ch) => {
    const row = { ch, by: {} };
    for (const p of personas) {
      const cs = runs.filter((r) => r.persona === p).flatMap((r) => r.chapters.filter((c) => c.ch === ch));
      const done = cs.filter((c) => c.done && !c.partial);
      row.by[p] = {
        reached: cs.length,
        done: cs.filter((c) => c.done).length,
        q: q3(done.map((c) => c.days)),
      };
    }
    return row;
  });
  // bands by day since the run started (runs can start mid-story from a scenario)
  const bands = {};
  for (const p of personas) {
    const pr = runs.filter((r) => r.persona === p);
    const maxN = Math.max(0, ...pr.map((r) => r.dayRows.length));
    bands[p] = [];
    for (let i = 0; i < maxN; i++) {
      const rows = pr.map((r) => r.dayRows[i]).filter(Boolean);
      bands[p].push({
        n: i + 1,
        runs: rows.length,
        cash: q3(rows.map((x) => x.cash)),
        heat: q3(rows.map((x) => x.heat)),
      });
    }
  }
  const gates = GATES.map((g) => {
    const row = Object.assign({ by: {} }, g);
    for (const p of personas) {
      const sp = runs.filter((r) => r.persona === p).flatMap((r) => r.spans.filter((s) => s.step === g.step));
      row.by[p] = {
        reached: sp.length,
        done: sp.filter((s) => s.done).length,
        q: q3(sp.filter((s) => s.done).map((s) => s.days)),
        stuck: sp.filter((s) => !s.done).length,
      };
    }
    return row;
  });
  const outcome = {};
  for (const p of personas) {
    const pr = runs.filter((r) => r.persona === p);
    const days = pr.reduce((a, r) => a + r.dayRows.length, 0);
    const inc = {};
    for (const t of INCIDENTS) inc[t] = pr.reduce((a, r) => a + r.events.filter((e) => e.t === t).length, 0);
    outcome[p] = {
      runs: pr.length,
      days,
      ending: pr.filter((r) => r.how === 'ending').length,
      stall: pr.filter((r) => r.how === 'stall').length,
      error: pr.filter((r) => r.how === 'error' || r.how === 'crashed').length,
      cap: pr.filter((r) => r.how === 'days').length,
      per100: Object.fromEntries(Object.entries(inc).map(([k, v]) => [k, days ? (v * 100) / days : 0])),
      msPerDay: quantile(
        pr.map((r) => r.msPerDay),
        0.5,
      ),
    };
  }
  // where runs stall, most common first
  const stallAt = {};
  for (const r of runs)
    if (r.how === 'stall' || r.how === 'error') {
      const k = `Ch ${r.ch} · ${r.step}`;
      (stallAt[k] = stallAt[k] || { at: k, n: 0, runs: [] }).n++;
      stallAt[k].runs.push(r.id);
    }
  return {
    personas,
    steps,
    chapters,
    bands,
    gates,
    outcome,
    stalls: Object.values(stallAt).sort((a, b) => b.n - a.n),
    runs,
  };
}

// ---------- CSV ----------
const csvCell = (v) => {
  if (v == null) return '';
  const s = typeof v === 'number' ? String(Math.round(v * 100) / 100) : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const csv = (rows) => rows.map((r) => r.map(csvCell).join(',')).join('\n') + '\n';

function writeCsvs(A, out) {
  const runs = [
    [
      'run',
      'start',
      'persona',
      'seed',
      'how',
      'days',
      'last_day',
      'chapter',
      'step',
      'stuck_days',
      'ending',
      'final_cash',
      'final_heat',
      'ms_per_day',
    ],
  ];
  for (const r of A.runs) {
    const l = r.dayRows[r.dayRows.length - 1] || {};
    runs.push([
      r.id,
      r.start,
      r.persona,
      r.seed,
      r.how,
      r.dayRows.length,
      r.lastDay,
      r.ch,
      r.step,
      r.stuckFor,
      r.ending,
      l.cash,
      l.heat,
      r.msPerDay,
    ]);
  }
  const steps = [['run', 'persona', 'chapter', 'step', 'first_day', 'last_day', 'days', 'done']];
  for (const r of A.runs)
    for (const s of r.spans)
      steps.push([r.id, r.persona, s.ch, s.step, s.first, s.last, s.days, s.done ? 1 : 0]);
  const chapters = [['run', 'persona', 'chapter', 'days', 'done']];
  for (const r of A.runs)
    for (const c of r.chapters) chapters.push([r.id, r.persona, c.ch, c.days, c.done ? 1 : 0]);
  const bands = [
    ['persona', 'day', 'runs', 'cash_p10', 'cash_p50', 'cash_p90', 'heat_p10', 'heat_p50', 'heat_p90'],
  ];
  for (const p of A.personas) for (const b of A.bands[p]) bands.push([p, b.n, b.runs, ...b.cash, ...b.heat]);
  const gates = [['run', 'persona', 'gate', 'step', 'days', 'done']];
  for (const r of A.runs)
    for (const g of GATES)
      for (const s of r.spans.filter((s) => s.step === g.step))
        gates.push([r.id, r.persona, g.id, g.step, s.days, s.done ? 1 : 0]);
  const files = {
    'runs.csv': runs,
    'steps.csv': steps,
    'chapters.csv': chapters,
    'bands.csv': bands,
    'gates.csv': gates,
  };
  for (const [f, rows] of Object.entries(files)) fs.writeFileSync(path.join(out, f), csv(rows));
  return Object.keys(files);
}

// ---------- HTML ----------
const esc = (s) =>
  String(s == null ? '' : s).replace(
    /[&<>"]/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c],
  );
const fmtN = (v, money) =>
  v == null ? '–' : money ? '$' + Math.round(v).toLocaleString('en-US') : String(Math.round(v * 10) / 10);
const qCell = (q, money) =>
  q && q[1] != null
    ? `${fmtN(q[1], money)} <span class="k">(${fmtN(q[0], money)}–${fmtN(q[2], money)})</span>`
    : '–';

// one small-multiple band chart: median line, p10-p90 band, a hover readout
function bandChart(id, rows, key, money, color, yMax) {
  const W = 360,
    H = 150,
    L = 52,
    R = 8,
    T = 8,
    B = 22;
  const n = rows.length;
  if (!n) return '<p class="k">No days.</p>';
  const x = (i) => L + (n === 1 ? 0 : (i / (n - 1)) * (W - L - R));
  const y = (v) => T + (1 - v / (yMax || 1)) * (H - T - B);
  const top = rows.map((r, i) => `${x(i).toFixed(1)},${y(r[key][2]).toFixed(1)}`);
  const bot = rows.map((r, i) => `${x(i).toFixed(1)},${y(r[key][0]).toFixed(1)}`).reverse();
  const mid = rows.map((r, i) => `${x(i).toFixed(1)},${y(r[key][1]).toFixed(1)}`).join(' ');
  const ticks = [0, 0.5, 1].map((f) => {
    const v = f * yMax;
    return `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${fmtN(v, money)}</text>`;
  });
  const data = rows.map((r) => [r.n, r.runs, ...r[key].map((v) => (v == null ? null : Math.round(v)))]);
  return `<svg class="band" viewBox="0 0 ${W} ${H}" data-id="${id}" data-money="${money ? 1 : 0}" data-l="${L}" data-r="${R}" data-w="${W}" data-rows='${JSON.stringify(data)}' role="img" aria-label="${esc(id)}">
${ticks.join('')}
<text x="${L}" y="${H - 6}">day 1</text><text x="${W - R}" y="${H - 6}" text-anchor="end">day ${rows[n - 1].n}</text>
<polygon points="${top.concat(bot).join(' ')}" fill="${color}" fill-opacity="0.18"/>
<polyline points="${mid}" fill="none" stroke="${color}" stroke-width="2"/>
<line class="xh" x1="0" x2="0" y1="${T}" y2="${H - B}" visibility="hidden"/>
</svg>`;
}

const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)'];

function html(A, src) {
  const P = A.personas;
  const col = (p) => COLORS[P.indexOf(p) % COLORS.length];
  const swatch = (p) => `<i class="sw" style="background:${col(p)}"></i>${esc(p)}`;
  const head = (extra = '') => `<tr><th>${extra}</th>${P.map((p) => `<th>${swatch(p)}</th>`).join('')}</tr>`;
  const totalRuns = A.runs.length;
  const stuck = A.runs.filter((r) => r.how === 'stall' || r.how === 'error').length;
  const days = A.runs.reduce((a, r) => a + r.dayRows.length, 0);
  const endings = A.runs.filter((r) => r.how === 'ending').length;
  const agentsOn = A.runs.some((r) => r.agents);
  const starts = [...new Set(A.runs.map((r) => r.start))];
  const cashMax = Math.max(1, ...P.flatMap((p) => A.bands[p].map((b) => b.cash[2] || 0)));
  const bandsHtml = (key, money, max) =>
    `<div class="mult">${P.map((p) => `<figure><figcaption>${swatch(p)}</figcaption>${bandChart(p + '-' + key, A.bands[p], key, money, col(p), max)}</figure>`).join('')}</div>`;
  return `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Dirtdogs sim report</title>
<style>
:root{color-scheme:light;--bg:#fff;--ink:#191919;--ink2:#666;--grid:#e6e6e6;--s1:#257de0;--s2:#f47230;--s3:#00b894;--warn:#b35c00}
@media (prefers-color-scheme:dark){:root{color-scheme:dark;--bg:#191919;--ink:#efefef;--ink2:#9c9c9c;--grid:#333;--s1:#338ced;--s2:#e76624;--s3:#00a888;--warn:#f2a600}}
body{background:var(--bg);color:var(--ink);font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;margin:24px auto;max-width:1120px;padding:0 16px}
h1{font-size:22px;margin:0 0 4px}h2{font-size:17px;margin:28px 0 8px}.k{color:var(--ink2)}
.tiles{display:flex;gap:12px;flex-wrap:wrap;margin:16px 0}.tile{border:1px solid var(--grid);border-radius:8px;padding:10px 14px;min-width:120px}.tile b{display:block;font-size:22px}
table{border-collapse:collapse;width:100%;margin:6px 0 4px;font-variant-numeric:tabular-nums}th,td{text-align:left;padding:4px 8px;border-bottom:1px solid var(--grid);vertical-align:top}th{font-weight:600}
.sw{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:6px;vertical-align:baseline}
.mult{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}figure{margin:0}figcaption{font-weight:600;margin-bottom:2px}
svg.band{width:100%;height:auto;font-size:10px;fill:var(--ink2)}svg .grid{stroke:var(--grid);stroke-width:1}svg .xh{stroke:var(--ink2);stroke-width:1}
#tip{position:fixed;pointer-events:none;background:var(--bg);border:1px solid var(--grid);border-radius:6px;padding:6px 8px;font-size:12px;display:none;box-shadow:0 2px 8px #0003}
.note{border-left:3px solid var(--warn);padding:4px 10px;margin:10px 0}
details summary{cursor:pointer;color:var(--ink2)}
</style></head><body>
<h1>Dirtdogs headless sim report</h1>
<p class="k">${esc(src)} · built ${new Date().toISOString().slice(0, 16).replace('T', ' ')} UTC · starts: ${starts.map(esc).join(', ')} · policy: playbot.js${agentsOn ? ' + minigame agents' : ''}</p>
${agentsOn ? '' : '<p class="note">No minigame agents in these runs, so every step that needs fishing, the lab bench, Rook\'s run or a Pit fight stalls. Treat those stalls as bot gaps, not game bugs. Rerun once tools/sim/agents lands.</p>'}
<div class="tiles">
<div class="tile"><span class="k">Runs</span><b>${totalRuns}</b></div>
<div class="tile"><span class="k">Game days</span><b>${days.toLocaleString('en-US')}</b></div>
<div class="tile"><span class="k">Reached an ending</span><b>${endings}</b></div>
<div class="tile"><span class="k">Stuck rate</span><b>${totalRuns ? Math.round((stuck * 100) / totalRuns) : 0}%</b></div>
</div>

<h2>Outcomes by persona</h2>
<table>${head()}
<tr><td>Runs</td>${P.map((p) => `<td>${A.outcome[p].runs}</td>`).join('')}</tr>
<tr><td>Reached an ending</td>${P.map((p) => `<td>${A.outcome[p].ending}</td>`).join('')}</tr>
<tr><td>Stalled (no story progress)</td>${P.map((p) => `<td>${A.outcome[p].stall}</td>`).join('')}</tr>
<tr><td>Hit the day cap</td>${P.map((p) => `<td>${A.outcome[p].cap}</td>`).join('')}</tr>
<tr><td>Errors</td>${P.map((p) => `<td>${A.outcome[p].error}</td>`).join('')}</tr>
${INCIDENTS.map((t) => `<tr><td>${t[0].toUpperCase() + t.slice(1)}s per 100 days</td>${P.map((p) => `<td>${fmtN(A.outcome[p].per100[t])}</td>`).join('')}</tr>`).join('')}
<tr><td>Speed (ms per game day, median)</td>${P.map((p) => `<td>${fmtN(A.outcome[p].msPerDay)}</td>`).join('')}</tr>
</table>

<h2>Cash on hand, dirty plus clean</h2>
<p class="k">Median line, p10–p90 band, by day since the run started. Hover for values.</p>
${bandsHtml('cash', true, cashMax)}
<h2>Heat</h2>
${bandsHtml('heat', false, 100)}

<h2>Gates: days blocked</h2>
<p class="k">Days spent on each step that waits on a number. Median (p10–p90) over runs that got past it; "stuck" counts runs that ended there.</p>
<table>${head('Gate')}
${A.gates
  .map(
    (g) =>
      `<tr><td>${esc(g.label)}</td>${P.map((p) => {
        const b = g.by[p];
        return `<td>${b.reached ? qCell(b.q) + ` <span class="k">· ${b.done}/${b.reached} past${b.stuck ? ', ' + b.stuck + ' stuck' : ''}</span>` : '<span class="k">not reached</span>'}</td>`;
      }).join('')}</tr>`,
  )
  .join('')}
</table>

<h2>Where runs stall</h2>
${A.stalls.length ? `<table><tr><th>Step</th><th>Runs</th><th>Which</th></tr>${A.stalls.map((s) => `<tr><td>${esc(s.at)}</td><td>${s.n}</td><td class="k">${s.runs.slice(0, 6).map(esc).join(', ')}${s.runs.length > 6 ? ' …' : ''}</td></tr>`).join('')}</table>` : '<p>No stalls.</p>'}

<h2>Days per chapter</h2>
<p class="k">Median (p10–p90) over runs that played the whole chapter, with how many finished it out of how many reached it. A scenario start's first chapter is partial, so it counts as reached but not in the days.</p>
<table>${head('Chapter')}
${A.chapters
  .map(
    (c) =>
      `<tr><td>Ch ${c.ch}</td>${P.map((p) => {
        const b = c.by[p];
        return `<td>${b.reached ? qCell(b.q) + ` <span class="k">· ${b.done}/${b.reached}</span>` : '<span class="k">–</span>'}</td>`;
      }).join('')}</tr>`,
  )
  .join('')}
</table>

<h2>Days per story step</h2>
<details open><summary>${A.steps.length} steps</summary>
<table>${head('Step')}
${A.steps
  .map(
    (s) =>
      `<tr><td>Ch ${s.ch} · ${esc(s.step)}</td>${P.map((p) => {
        const b = s.by[p];
        return `<td>${b.reached ? qCell(b.q) + ` <span class="k">· ${b.done}/${b.reached}</span>` : '<span class="k">–</span>'}</td>`;
      }).join('')}</tr>`,
  )
  .join('')}
</table></details>

<p class="k">Data: runs.csv, steps.csv, chapters.csv, bands.csv, gates.csv next to this page. Raw events and day rows are in each run's folder.</p>
<div id="tip"></div>
<script>
(function(){var tip=document.getElementById('tip');
function f(v,m){return v==null?'–':m?'$'+v.toLocaleString('en-US'):v;}
document.querySelectorAll('svg.band').forEach(function(s){var rows=JSON.parse(s.dataset.rows),L=+s.dataset.l,R=+s.dataset.r,W=+s.dataset.w,m=s.dataset.money==='1',xh=s.querySelector('.xh');
s.addEventListener('mousemove',function(e){var b=s.getBoundingClientRect(),vx=(e.clientX-b.left)*W/b.width,n=rows.length,i=n<2?0:Math.round((vx-L)/(W-L-R)*(n-1));i=Math.max(0,Math.min(n-1,i));var r=rows[i],x=n<2?L:L+i/(n-1)*(W-L-R);
xh.setAttribute('x1',x);xh.setAttribute('x2',x);xh.setAttribute('visibility','visible');
tip.innerHTML='<b>Day '+r[0]+'</b> · '+r[1]+' runs<br>p90 '+f(r[4],m)+'<br>median '+f(r[3],m)+'<br>p10 '+f(r[2],m);tip.style.display='block';tip.style.left=(e.clientX+14)+'px';tip.style.top=(e.clientY+10)+'px';});
s.addEventListener('mouseleave',function(){tip.style.display='none';xh.setAttribute('visibility','hidden');});});})();
</script>
</body></html>`;
}

// start: only runs that began from this scenario (fresh, flats, harbor...). Mixing starts blurs the
// day-by-day bands, so build one report per start when a folder holds several.
function build(dir, out, start) {
  out = out || path.join(dir, start ? 'report-' + start : 'report');
  fs.mkdirSync(out, { recursive: true });
  const runs = loadRuns(dir).filter((r) => !start || r.start === start);
  if (!runs.length)
    throw new Error('no runs (run.json) found under ' + dir + (start ? ' for start ' + start : ''));
  const A = aggregate(runs);
  const files = writeCsvs(A, out);
  fs.writeFileSync(path.join(out, 'report.html'), html(A, path.basename(path.resolve(dir))));
  // the tuning plan's target bands (targets.json): median days per chapter and day of the ending
  const targets = checkTargets(runs);
  fs.writeFileSync(
    path.join(out, 'targets.csv'),
    csv([['what', 'runs', 'median', 'low', 'high', 'in band']].concat(targets.map((t) => [t.what, t.n, t.median, t.lo, t.hi, t.ok == null ? '' : t.ok ? 1 : 0]))),
  );
  return { out, files: files.concat('report.html', 'targets.csv'), runs: runs.length, agg: A, targets };
}

if (require.main === module) {
  const a = process.argv.slice(2);
  const dir = a.find((x, i) => !x.startsWith('--') && !['--out', '--start'].includes(a[i - 1]));
  const oi = a.indexOf('--out'),
    si = a.indexOf('--start');
  if (!dir) {
    console.error(
      'usage: node tools/sim/report/build.js <runs folder> [--out <folder>] [--start <scenario>]',
    );
    process.exit(2);
  }
  const r = build(dir, oi >= 0 ? a[oi + 1] : null, si >= 0 ? a[si + 1] : null);
  console.log(`${r.runs} runs -> ${r.out}: ${r.files.join(', ')}`);
  for (const t of r.targets)
    console.log(`  ${t.what.padEnd(11)} median ${t.median == null ? '-' : t.median} (target ${t.lo}-${t.hi})${t.ok == null ? '' : t.ok ? '' : '  OUT OF BAND'}`);
}
module.exports = { build, aggregate, quantile, stepSpans, GATES };
