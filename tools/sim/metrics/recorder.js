'use strict';
// Node half of the metrics. attach(h, opts) puts probe.js into a booted game (tools/sim/harness.js)
// and writes, into opts.dir:
//   events.ndjson   one JSON event per line (story, arrest, raid, overdose, fight, case, fine, buy...)
//   days.ndjson     one row per game day (cash, heat, step, skills, income and spend by ledger key)
//   run.json        run summary: seed, persona, start, how it ended, final step, wall time
//   stall-dN.json   on a stall: __dev.exportState() and the last 500 events and bot actions
// Nothing here edits the game: the probe wraps game functions from outside.
const fs = require('fs');
const path = require('path');

const PROBE = fs.readFileSync(path.join(__dirname, 'probe.js'), 'utf8');

function attach(h, opts = {}) {
  const dir = opts.dir || path.resolve('sim-out', 'run');
  fs.mkdirSync(dir, { recursive: true });
  const meta = Object.assign({ seed: null, persona: null, start: 'fresh', policy: null }, opts.meta || {});
  const stallDays = opts.stallDays || 30;
  h.ev(PROBE);
  const wrapped = JSON.parse(h.ev('JSON.stringify({w:__simM.wrapped,m:__simM.missing})'));
  const ev = fs.createWriteStream(path.join(dir, 'events.ndjson'));
  const dy = fs.createWriteStream(path.join(dir, 'days.ndjson'));
  const t0 = Date.now();
  const tag = { run: meta.id || path.basename(dir) };
  let lastStep = null,
    stepSince = null,
    days = 0,
    events = 0,
    last = null,
    ended = null;

  const drain = () => {
    const { q, days: rows } = JSON.parse(h.ev('__simM.drain()'));
    for (const e of q) {
      ev.write(JSON.stringify(e) + '\n');
      events++;
    }
    for (const r of rows) {
      dy.write(JSON.stringify(r) + '\n');
      days++;
      last = r;
      const key = r.ch + ':' + r.step;
      if (key !== lastStep) {
        lastStep = key;
        stepSince = r.day;
      }
    }
    return rows;
  };

  const rec = {
    dir,
    wrapped: wrapped.w,
    missing: wrapped.m,
    // a bot action, for the stall dump
    act: (a) => h.ev('__simM.act(' + JSON.stringify(String(a)) + ')'),
    event: (t, data) => h.ev('__simM.push(' + JSON.stringify(t) + ',' + JSON.stringify(data || {}) + ')'),
    drain,
    // days spent on the current step, counting the day just finished
    stuckFor: () => (last && stepSince != null ? last.day - stepSince + 1 : 0),
    stalled: () => rec.stuckFor() >= stallDays,
    stall: (reason) => {
      drain();
      let state = null;
      try {
        state = JSON.parse(h.ev('window.__dev&&__dev.exportState()'));
      } catch (e) {
        state = { error: String(e && e.message) };
      }
      const ring = JSON.parse(h.ev('JSON.stringify(__simM.ring)'));
      const day = last ? last.day : 0;
      const file = path.join(dir, `stall-d${day}.json`);
      fs.writeFileSync(
        file,
        JSON.stringify({ reason, day, step: last && last.step, ch: last && last.ch, ring, state }),
      );
      return file;
    },
    // finish the run: how = 'ending' | 'stall' | 'days' | 'error'
    close: (how, extra = {}) => {
      if (ended) return ended;
      try {
        drain();
      } catch (e) {} // the game may be closed already; every day was drained as it ended
      ended = Object.assign(
        {},
        tag,
        meta,
        {
          how,
          days,
          events,
          lastDay: last && last.day,
          ch: last && last.ch,
          step: last && last.step,
          stuckFor: rec.stuckFor(),
          ending: last && last.ending,
          wallMs: Date.now() - t0,
          msPerDay: days ? Math.round((Date.now() - t0) / days) : null,
          missingHooks: wrapped.m,
        },
        extra,
      );
      fs.writeFileSync(path.join(dir, 'run.json'), JSON.stringify(ended, null, 1));
      return new Promise((res) => ev.end(() => dy.end(() => res(ended))));
    },
  };
  return rec;
}

module.exports = { attach, PROBE };
