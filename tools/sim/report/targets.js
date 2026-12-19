'use strict';
// Checks a report's runs against the target bands in targets.json: median days per chapter (runs that
// finished it) and the median day of the ending. build.js writes the result as targets.csv and prints it.
const fs = require('fs');
const path = require('path');

const median = (xs) => {
  if (!xs.length) return null;
  const s = xs.slice().sort((a, b) => a - b),
    m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/** runs: loadRuns() output after aggregate() (each run has .chapters and .ending/.lastDay). */
function checkTargets(runs, file = path.join(__dirname, 'targets.json')) {
  const T = JSON.parse(fs.readFileSync(file, 'utf8'));
  const rows = [];
  for (const [ch, [lo, hi]] of Object.entries(T.chapters || {})) {
    const days = runs.flatMap((r) => (r.chapters || []).filter((c) => c.ch === +ch && c.done).map((c) => c.days));
    const m = median(days);
    rows.push({ what: 'chapter ' + ch, n: days.length, median: m, lo, hi, ok: m == null ? null : m >= lo && m <= hi });
  }
  if (T.ending) {
    const days = runs.filter((r) => r.how === 'ending').map((r) => r.lastDay);
    const m = median(days),
      [lo, hi] = T.ending;
    rows.push({ what: 'ending day', n: days.length, median: m, lo, hi, ok: m == null ? null : m >= lo && m <= hi });
  }
  return rows;
}

module.exports = { checkTargets };
