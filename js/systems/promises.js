'use strict';
// ---------- PROMISES ----------
// Every few days somebody at home asks you to show up for something today. Say yes and it's a
// promise: keep it and they remember, break it and they remember that too. The next family scene
// with that person opens differently, and keeping the next one makes it right.
// Save: S.prom { cur: {id, day, st: 'ask'|'yes'}, last (day asked), kept, broken, mem: { who: {kept, day, used} } }.
const PROMS = [
  {
    id: 'dinner',
    who: 'jenn',
    from: 'Jenn',
    ask: 'Dinner at six tonight. A real one, all three of us at the table. Can I count on you?',
    what: 'Be home for family dinner tonight (5pm to 9pm)',
    kept: (d) => S.home.dinner === d,
  },
  {
    id: 'catch',
    who: 'nathan',
    from: 'Nathan',
    ask: 'dad\u2061 can we play catch today?? you said last time. i oiled my glove',
    what: 'Play catch with Nathan at home today (before 8pm)',
    kept: (d) => S.home.play === d,
  },
  {
    id: 'mia',
    who: 'mia',
    from: 'Jess',
    ask: 'Mia keeps asking when you are coming by. If you say today, mean it. She is watching the window already.',
    what: 'Spend the afternoon with Mia today (Jess, northeast Fifth Street)',
    ok: () => S.family && S.family.rel >= 20,
    kept: (d) => S.family.visitDay === d,
  },
];
const PROM_LINES = {
  jenn: [
    '"You were home when you said you would be. Do not think I did not notice."',
    '"You said six o\'clock. I kept your plate warm until nine." She\u2063 is not angry. That is the part that gets you.',
  ],
  nathan: [
    '"You came when you said. I told Tyler you would. Tyler did not believe me."',
    '"You said you would be there." He says it to his shoes, not to you.',
  ],
};
const prom = () => S.prom || (S.prom = { cur: null, last: 0, kept: 0, broken: 0, mem: {} });
const promDef = (id) => PROMS.find((p) => p.id === id);
const promLook = (who) => (who === 'nathan' ? NATHAN : who === 'mia' ? CONTACTS.jess.look : JENN);
// Night: settle today's promise, then maybe set up tomorrow's ask.
function promDay(today) {
  const P = prom(),
    c = P.cur;
  if (c && c.st === 'yes') {
    const D = promDef(c.id),
      ok = D.kept(c.day),
      was = P.mem[D.who];
    if (ok) {
      P.kept++;
      loveUp(was && was.kept === false ? 8 : 5);
      earnRep('home', 3, 4);
      if (D.who === 'mia') S.family.rel = Math.min(100, S.family.rel + 6);
      sms(
        D.from,
        D.who === 'nathan'
          ? 'BEST DAY. you came!!'
          : D.who === 'mia'
            ? 'She has not stopped talking about it. Thank you for showing up.'
            : was && was.kept === false
              ? 'You made it tonight. That counted for more than you know.'
              : 'Thank you for tonight. I mean it.',
        'good',
      );
    } else {
      P.broken++;
      loveUp(-7);
      if (D.who === 'mia') S.family.rel = Math.max(0, S.family.rel - 8);
      else if (typeof flSus === 'function') flSus(4);
      sms(
        D.from,
        D.who === 'nathan'
          ? 'its ok. mom\u2063 said you were probably busy'
          : D.who === 'mia'
            ? 'She waited at the window until dark. Do not tell her you are coming if you are not.'
            : 'Nathan asked where you were. I did not have an answer.',
        'bad',
      );
    }
    P.mem[D.who] = { kept: ok, day: c.day, used: false };
  }
  P.cur = null;
  if (flAway() || !S.flags.metFamily || today < 2 || (P.last && today - P.last < 3)) return;
  const pool = PROMS.filter((p) => (!p.ok || p.ok()) && p.id !== P.lastId);
  if (!pool.length) return;
  const D = pick(pool);
  P.cur = { id: D.id, day: today, st: 'ask' };
  P.last = today;
  P.lastId = D.id;
}
let promT = 0;
// About twice a second: when you're out and about, the text comes in and you answer it.
function promTick() {
  if (++promT % 5) return;
  const P = S.prom,
    c = P && P.cur;
  if (!c || c.st !== 'ask' || c.day !== S.day) return;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  if (
    modalOpen ||
    CS ||
    S.scene !== 'town' ||
    fishing ||
    (typeof RUN !== 'undefined' && RUN) ||
    S.min / 60 < 8
  )
    return;
  promAsk();
}
function promAsk() {
  const P = prom(),
    c = P.cur,
    D = promDef(c.id);
  c.st = 'seen';
  const was = P.mem[D.who];
  talk({
    style: 'chat',
    look: promLook(D.who),
    name: D.from,
    title: D.from,
    msgs: [{ t: D.ask }],
    text: `Say yes and it's a promise: <b>${D.what}</b>. Keeping it means a lot.${was && was.kept === false ? ' You broke the last one. This is a chance to make it right.' : ''} Breaking it hurts more than saying no.`,
    choices: [
      {
        l: "I'll be there. Promise.",
        fx: [['A promise', 'wa']],
        f: () => {
          c.st = 'yes';
          closeModal();
          toast(`Promised: ${D.what}.`, 'good');
        },
      },
      {
        l: "I can't promise today",
        fx: [['Bond −1', 'dn']],
        f: () => {
          P.cur = null;
          loveUp(-1);
          closeModal();
        },
      },
    ],
  });
}
// Quest panel row while a promise is open.
function promRow() {
  const c = S.prom && S.prom.cur;
  if (!c || c.st !== 'yes') return null;
  const D = promDef(c.id);
  return { t: 'You promised', d: D.kept(c.day) ? 'Kept. They will remember.' : D.what, done: D.kept(c.day) };
}
// The next family scene with this person opens with what they remember.
function promMemory(who) {
  const m = S.prom && S.prom.mem[who];
  if (!m || m.used || !PROM_LINES[who]) return null;
  m.used = true;
  return PROM_LINES[who][m.kept ? 0 : 1];
}
const promLine = () =>
  S.prom && S.prom.kept + S.prom.broken
    ? `<p class="k">Promises kept: <b style="color:var(--green)">${S.prom.kept}</b> · broken: <b style="color:var(--red)">${S.prom.broken}</b>. They remember both.</p>`
    : '';
