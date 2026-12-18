'use strict';
// ---------- FESTIVAL DAYS ----------
// On a festival the town looks and plays differently where it's held: bunting and balloons go up,
// the streets fill with people (more buyers, more pockets, more patrols), and the news talks about
// it the day before. Opening Day also has Nathan's first pitch at the park, which he remembers.
// Zones are in tiles: centre and radius.
const FEST_ZONE = {
  'Opening Day': { cx: 22, cy: 21, r: 13, where: 'the park', cols: ['#e83a3a', '#f3ead8', '#2a6ac0'] },
  'Boardwalk Festival': {
    cx: 180,
    cy: 62,
    r: 18,
    where: 'the Boardwalk',
    cols: ['#ff4fae', '#4ad6ff', '#ffd56a'],
  },
  'Harvest Fair': { cx: 22, cy: 21, r: 13, where: 'the park', cols: ['#e08a3a', '#c8a030', '#8a3a1a'] },
  'Holiday Eve': { cx: 40, cy: 30, r: 22, where: 'Fifth Street', cols: ['#e83a3a', '#3aa84a', '#ffd56a'] },
};
const festZone = () => {
  const f = typeof festToday === 'function' && festToday();
  return f ? { f, ...FEST_ZONE[f.n] } : null;
};
// Is the player standing inside today's festival?
function festHere() {
  const z = festZone();
  return !!(z && S.scene === 'town' && Math.hypot(S.px / T - z.cx, S.py / T - z.cy) < z.r);
}
// Bunting, balloons and confetti over the festival zone. Called from render after the tree canopy.
function drawFestival(ox, oy) {
  const z = festZone();
  if (!z || S.scene !== 'town') return;
  const x0 = (z.cx - z.r) * T,
    x1 = (z.cx + z.r) * T,
    y0 = (z.cy - z.r) * T,
    y1 = (z.cy + z.r) * T;
  if (x1 < ox || x0 > ox + VW || y1 < oy || y0 > oy + VH) return;
  // strings of flags every few tiles, sagging between posts
  for (let y = y0 + 3 * T, row = 0; y < y1; y += 5 * T, row++) {
    for (let x = x0 + (row % 2) * 3 * T; x < x1; x += 6 * T) {
      const sx = x - ox,
        sy = y - oy;
      if (sx > VW || sx + 6 * T < 0 || sy < -8 || sy > VH + 8) continue;
      vx.fillStyle = 'rgba(20,16,28,.7)';
      for (let i = 0; i <= 6 * T; i += 2) {
        const k = i / (6 * T),
          sag = Math.sin(k * Math.PI) * 5;
        vx.fillRect(Math.round(sx + i), Math.round(sy + sag), 2, 1);
        if (i % 8 === 0) {
          vx.fillStyle = z.cols[(i / 8 + row) % z.cols.length];
          vx.fillRect(Math.round(sx + i), Math.round(sy + sag + 1), 4, 2);
          vx.fillRect(Math.round(sx + i + 1), Math.round(sy + sag + 3), 2, 2);
          vx.fillStyle = 'rgba(20,16,28,.7)';
        }
      }
    }
  }
  // balloon bunches at the corners and centre
  const pts = [
    [z.cx, z.cy - 3],
    [z.cx - z.r * 0.6, z.cy - z.r * 0.5],
    [z.cx + z.r * 0.6, z.cy - z.r * 0.5],
    [z.cx - z.r * 0.6, z.cy + z.r * 0.5],
    [z.cx + z.r * 0.6, z.cy + z.r * 0.5],
  ];
  pts.forEach(([tx, ty], n) => {
    const bx = tx * T - ox,
      by = ty * T - oy;
    if (bx < -20 || bx > VW + 20 || by < -30 || by > VH + 30) return;
    for (let i = 0; i < 3; i++) {
      const sway = Math.sin(anim * 1.6 + n + i) * 2,
        x = Math.round(bx + (i - 1) * 5 + sway),
        y = Math.round(by - 14 - (i === 1 ? 4 : 0));
      vx.fillStyle = 'rgba(20,16,28,.5)';
      vx.fillRect(Math.round(bx), y + 6, 1, Math.round(by - y - 6));
      vx.fillStyle = '#1a1418';
      vx.fillRect(x - 3, y - 4, 7, 9);
      vx.fillStyle = z.cols[(i + n) % z.cols.length];
      vx.fillRect(x - 2, y - 3, 5, 7);
      vx.fillStyle = 'rgba(255,255,255,.5)';
      vx.fillRect(x - 1, y - 2, 1, 2);
    }
  });
  // confetti while you're in it
  if (festHere())
    for (let i = 0; i < 26; i++) {
      const x = (i * 53 + anim * (14 + (i % 5) * 3)) % VW,
        y = (i * 37 + anim * (22 + (i % 7) * 4)) % VH;
      vx.fillStyle = z.cols[i % z.cols.length];
      vx.fillRect(Math.round(x), Math.round(y), 2, 1);
    }
}
// How many extra people the festival puts on the street around you.
const festCrowd = () => (festHere() ? { civ: 6, buyers: 2, cops: 1 } : { civ: 0, buyers: 0, cops: 0 });
// The quest panel line for today's festival.
function festRow() {
  const z = festZone();
  if (!z) return null;
  const op = z.f.n === 'Opening Day';
  return {
    t: z.f.n,
    d: op
      ? S.flags['pitch' + S.day]
        ? `You were there for the first pitch. ${cap1(z.where)} is packed all day: more buyers, more pockets, more patrols.`
        : `Be at the park between 10am and 1pm for Nathan's first pitch. It's packed: more buyers, more pockets, more patrols.`
      : `${cap1(z.where)} is packed all day: more buyers, more pockets, more patrols. ${z.f.t}`,
  };
}
const cap1 = (s) => s[0].toUpperCase() + s.slice(1);
let festT = 0;
// About twice a second: Opening Day's first pitch happens when you're at the park in the window.
function festTick() {
  if (++festT % 4) return;
  const z = festZone();
  if (!z || z.f.n !== 'Opening Day' || S.flags['pitch' + S.day]) return;
  const h = S.min / 60;
  if (h < 10 || h >= 13 || !festHere() || modalOpen || CS || flAway()) return;
  S.flags['pitch' + S.day] = true;
  loveUp(8);
  prom().mem.nathan = { kept: true, day: S.day, used: false };
  prom().kept++;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn)
    return toast("You made Nathan's first pitch. He saw you. Family bond up.", 'good');
  const pages = [
    'The bleachers are full. Jenn has saved you a seat with her\u2063 jacket and a look that says she\u2063 was not sure she\u2063 needed to.',
    'Nathan is on the mound in a uniform two sizes too big. He finds you in the crowd before he finds the catcher.',
    'The pitch bounces twice and the whole park cheers anyway. He is still pointing at you when the umpire tells him to stop.',
  ];
  const go = (i) =>
    talk({
      style: 'scene',
      look: NATHAN,
      name: 'Nathan',
      tag: 'OPENING DAY',
      title: 'First pitch',
      text: `<p>${pages[i]}</p>`,
      choices: [
        {
          l: i === pages.length - 1 ? 'Best seat in the park' : 'Next',
          f: () =>
            i === pages.length - 1
              ? (closeModal(), toast('Family bond up. Nathan will remember this.', 'good'))
              : go(i + 1),
        },
      ],
    });
  go(0);
}
// Night: a missed first pitch is remembered. Morning: tomorrow's festival is on the news.
function festNight(yesterdayHadOpener, wasThere) {
  if (yesterdayHadOpener && !wasThere && !flAway()) {
    loveUp(-5);
    prom().mem.nathan = { kept: false, day: S.day - 1, used: false };
    prom().broken++;
    sms('Nathan', 'i looked for you the whole first inning', 'bad');
  }
  const t = FEST.find((f) => f.s === Math.floor(S.day / 20) % 4 && f.d === (S.day % 20) + 1);
  if (t)
    sms(
      'Channel 6',
      `${t.n} is tomorrow at ${FEST_ZONE[t.n].where}. Expect crowds and extra patrols.${t.n === 'Opening Day' ? ' First pitch at 10am.' : ''}`,
    );
}
