'use strict';
// Where the money came from, per chapter: each income source's share of all money in, from the day rows of
// run.js / sweep.js runs (row.inc, the day's ledger by key: sales, jobs, fish, biz, crew...).
//
//   node tools/sim/report/income.js runs/sweep            one table per arm (a sweep) or for the runs (a run dir)
//   node tools/sim/report/income.js runs/sweep --ch 4-10   chapters to show (default 3-13)
//   node tools/sim/report/income.js runs/sweep --json out.json
//
// A share is pooled: the source's money over all days in that chapter, in all runs, over all money in. The
// side-income target (tuning plan, phase 4) reads the fish + jobs + biz shares at chapters 6 and 8. Rows with
// a fishing trip (row.trip, from tools/sim/skills/side-income.js) also give fishing's pay per game hour, set
// against street sales per game hour of a day's selling (07:00 to bedtime, about 15 hours).
const fs = require('fs');
const path = require('path');

const KEYS = ['sales', 'crew', 'jobs', 'fish', 'biz', 'family'];
const SELL_HOURS = 15;

function runsIn(dir) {
  return fs
    .readdirSync(dir)
    .filter((f) => /-seed\d+\.json$/.test(f))
    .map((f) => {
      try {
        return { file: f, persona: f.split('-seed')[0], ...JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) };
      } catch (e) {
        return null;
      }
    })
    .filter((r) => r && Array.isArray(r.rows));
}

function median(a) {
  if (!a.length) return null;
  const s = a.slice().sort((x, y) => x - y),
    m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function summarize(runs, chs) {
  const out = {};
  for (const ch of chs) {
    const sum = {},
      perDaySales = [],
      trips = { min: 0, cash: 0, n: 0 };
    let days = 0,
      total = 0;
    for (const r of runs)
      for (const row of r.rows) {
        if (row.ch !== ch || !row.inc) continue;
        days++;
        for (const k in row.inc) {
          const v = row.inc[k];
          if (!(v > 0)) continue;
          sum[k] = (sum[k] || 0) + v;
          total += v;
        }
        if (row.inc.sales > 0) perDaySales.push(row.inc.sales);
        for (const t of row.trips || []) {
          trips.min += t.min;
          trips.cash += t.cash;
          trips.n++;
        }
      }
    const share = {};
    for (const k in sum) share[k] = total ? sum[k] / total : 0;
    const salesDay = median(perDaySales);
    const fishHr = trips.min ? (trips.cash / trips.min) * 60 : null;
    out[ch] = {
      days,
      perDay: days ? total / days : 0,
      share,
      side: (share.fish || 0) + (share.jobs || 0) + (share.biz || 0),
      salesDay,
      trips: trips.n,
      fishHr,
      // a day spent fishing (SELL_HOURS of it) against a median day of street sales
      fishDayVsSales: fishHr != null && salesDay ? (fishHr * SELL_HOURS) / salesDay : null,
    };
  }
  return out;
}

function table(name, s, chs) {
  const pct = (v) => (v == null ? '   -' : String(Math.round(v * 100)).padStart(3) + '%');
  const cols = ['ch', 'days', '$/day', ...KEYS, 'other', 'side', 'trips', 'fish$/h', 'fishday'];
  const lines = [`== ${name}`, cols.map((c) => c.padStart(7)).join('')];
  for (const ch of chs) {
    const x = s[ch];
    if (!x || !x.days) continue;
    const other = 1 - KEYS.reduce((a, k) => a + (x.share[k] || 0), 0);
    lines.push(
      [
        String(ch).padStart(7),
        String(x.days).padStart(7),
        String(Math.round(x.perDay)).padStart(7),
        ...KEYS.map((k) => pct(x.share[k] || 0).padStart(7)),
        pct(Math.max(0, other)).padStart(7),
        pct(x.side).padStart(7),
        String(x.trips).padStart(7),
        (x.fishHr == null ? '-' : String(Math.round(x.fishHr))).padStart(7),
        pct(x.fishDayVsSales).padStart(7),
      ].join(''),
    );
  }
  return lines.join('\n');
}

function main() {
  const argv = process.argv.slice(2);
  let dir = null,
    chs = null,
    json = null,
    persona = null;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--ch') {
      const [a, b] = argv[++i].split('-').map(Number);
      chs = Array.from({ length: (b || a) - a + 1 }, (_, k) => a + k);
    } else if (argv[i] === '--json') json = argv[++i];
    else if (argv[i] === '--persona') persona = argv[++i];
    else dir = argv[i];
  }
  if (!dir) {
    console.error('usage: node tools/sim/report/income.js DIR [--ch 3-13] [--persona NAME] [--json out.json]');
    return 2;
  }
  chs = chs || Array.from({ length: 11 }, (_, k) => k + 3);
  const arms = {};
  const direct = runsIn(dir);
  if (direct.length) arms[path.basename(dir)] = direct;
  else
    for (const d of fs.readdirSync(dir).sort()) {
      const p = path.join(dir, d);
      if (fs.statSync(p).isDirectory()) {
        const r = runsIn(p);
        if (r.length) arms[d] = r;
      }
    }
  const res = {};
  for (const [name, runs0] of Object.entries(arms)) {
    const runs = persona ? runs0.filter((r) => r.persona === persona) : runs0;
    res[name] = summarize(runs, chs);
    console.log(table(`${name} (${runs.length} runs)`, res[name], chs) + '\n');
  }
  if (json) fs.writeFileSync(json, JSON.stringify(res, null, 1));
  return 0;
}

if (require.main === module) process.exitCode = main();
module.exports = { summarize };
