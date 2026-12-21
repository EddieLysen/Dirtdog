'use strict';
// ---------- PROMISES ----------
// Every few days somebody at home asks you to show up for something today. Say yes and it's a
// promise: keep it and they remember, break it and they remember that too. The next family scene
// with that person opens differently, and keeping the next one makes it right.
// Keeping one raises the family bond, breaking one lowers it.
// Save: S.prom { cur: {id, day, st: 'ask'|'seen'|'yes'}, last (day asked), lastId, mem: { who: {kept, day, used} } }.
const PROMS = [
  {
    id: 'dinner',
    who: 'jenn',
    from: 'Jenn',
    ask: 'Pot roast at six. Let me know if we should wait for you.',
    what: 'Be home for family dinner tonight (5pm to 9pm)',
    kept: (d) => S.home.dinner === d,
  },
  {
    id: 'catch',
    who: 'nathan',
    from: 'Nathan',
    ask: 'dad\u2061 catch today?? got my glove ready',
    what: 'Play catch with Nathan at home today (before 8pm)',
    kept: (d) => S.home.play === d,
  },
];
const PROM_LINES = {
  jenn: ['"I\'m glad you made it."', '"You said six. Next time, call me."'],
  nathan: ['"Told Tyler you\'d come!"', '"You promised, Dad\u2061."'],
};
const prom = () => S.prom;
const promDef = (id) => PROMS.find((p) => p.id === id);
const promLook = (who) => (who === 'nathan' ? NATHAN : JENN);
onMorning(() => promDay(S.day), 50);
// Night: settle today's promise, then maybe set up tomorrow's ask.
function promDay(today) {
  const P = prom(),
    c = P.cur;
  if (c && c.st === 'yes') {
    const D = promDef(c.id),
      ok = D.kept(c.day),
      was = P.mem[D.who];
    if (ok) {
      loveUp(was && was.kept === false ? 8 : 5);
      earnRep('home', 3, 4);
      sms(
        D.from,
        D.who === 'nathan'
          ? 'BEST DAY EVER!!!'
          : was && was.kept === false
            ? 'He was so happy you were there.'
            : 'Thanks for tonight. I needed that.',
        'good',
      );
    } else {
      loveUp(-9);
      sms(
        D.from,
        D.who === 'nathan' ? 'its fine mom\u2063 said you were busy' : 'Nathan kept asking where you were.',
        'bad',
      );
    }
    P.mem[D.who] = { kept: ok, day: c.day, used: false };
  }
  P.cur = null;
  if (flAway() || !S.flags.metFamily || today < 2 || (P.last && today - P.last < 3)) return;
  const pool = PROMS.filter((p) => p.id !== P.lastId);
  if (!pool.length) return;
  const D = pick(pool);
  P.cur = { id: D.id, day: today, st: 'ask' };
  P.last = today;
  P.lastId = D.id;
}
let promT = 0;
onTick(() => promTick(), 140);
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
