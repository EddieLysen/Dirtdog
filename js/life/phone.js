'use strict';
// ---------- phone ----------
function calendarApp() {
  const ev = [];
  const sd = seasonDay();
  for (const f of FEST)
    if (f.s === seasonI() && f.d >= sd) ev.push(`${seasonName()} ${f.d}: <b>${f.n}</b> · ${f.t}`);
  if (S.case) ev.push(`Day ${S.case.day}: <b>Court date</b>${S.case.lawyer ? ' (Marisol retained)' : ''}`);
  if (S.family.owed > 0) ev.push(`Day ${S.family.due}: Child support due (${fmt(S.family.owed)})`);
  for (const o of S.stocks || [])
    if ((S.shares[o.s] || 0) !== 0 && o.earn) ev.push(`Day ${o.earn}: ${o.s} earnings`);
  if ((S.day - 1) % 7 !== 0) ev.push(`Day ${S.day + (7 - ((S.day - 1) % 7))}: Dividends paid`);
  openModal(
    'Calendar',
    `<p style="font-size:20px;font-weight:900">${seasonName()} ${sd} · Day ${S.day}</p><p class="k">Seasons last 20 days. Winter slows outdoor plants; summer brings tourists; each season has its own fish. Rain today: ${S.rain ? 'yes' : 'no'}.</p>${ev.map((e) => `<p style="margin:4px 0">· ${e}</p>`).join('') || '<p class="k">Nothing scheduled.</p>'}`,
    [{ l: 'Back', f: phoneMenu }],
  );
}
let stkView = false;
