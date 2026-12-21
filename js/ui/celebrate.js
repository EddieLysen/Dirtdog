'use strict';
// ---------- CELEBRATIONS: level-ups and achievements ----------
// A big burst in the middle of the screen: confetti, the new level slamming in, and what it unlocked.
// It never blocks play; several in a row queue up.
const CEL_Q = [];
let CEL = null;
function celebrate(o) {
  celLog(o);
  CEL_Q.push(o);
  if (!CEL) celNext();
}
// How long a banner stays: the big burst, then a smaller card at the top until it times out.
// Time only counts while nothing covers it (a menu or modal), so you never miss one.
const CEL_DUR = { lvl: 8000, ach: 7000 };
// While you are new, banners and new-item cards wait for you: they stay up until you press Got it
// After POP_LEARN of them they go back to their normal timers; Got it still skips.
const POP_LEARN = 10,
  POP_STAY = 3600000;
const popLearning = () => !!S && (S.popSeen || 0) < POP_LEARN;
const popSeen = () => {
  if (S) S.popSeen = (S.popSeen || 0) + 1;
};
const CEL_LOG_MAX = 60;
function celLog(o) {
  if (!S || !Array.isArray(S.celLog) || o.kind === 'goal') return;
  S.celLog.unshift({
    d: S.day,
    k: o.kind || 'lvl',
    kicker: o.kicker,
    title: o.title,
    sub: o.sub || '',
    list: (o.list || []).slice(0, 6),
    next: o.next || '',
    col: o.col,
    seen: false,
  });
  S.celLog.length = Math.min(S.celLog.length, CEL_LOG_MAX);
}
const celUnseen = () => (S && Array.isArray(S.celLog) ? S.celLog.filter((e) => !e.seen).length : 0);
function celHtml(o) {
  return `<div class="cel-k" style="color:${o.col}">${o.kicker}</div><div class="cel-t">${String(o.title).replace(/\d+/g, '<span class="cel-n">$&</span>')}</div>${o.sub ? `<div class="cel-s">${o.sub}</div>` : ''}<div class="cel-u"><small>${o.listHead || 'YOU GOT'}</small>${o.list && o.list.length ? o.list.map((t) => `<b>${t}</b>`).join('') : o.kind === 'lvl' ? '<b class="cel-none">No new perk at this level</b>' : ''}${o.next ? `<em>${o.next}</em>` : ''}<span class="cel-j">Saved in Journal → Unlocks${TOUCH ? '' : ' (J)'}</span><span class="cel-tm"><i></i></span></div><button type="button" class="cel-ok">Got it ✓${TOUCH ? '' : ' <kbd>Enter</kbd>'}</button>`;
}
// Drop anything queued or showing (dev tools skipping the story use this).
function celClear() {
  CEL_Q.length = 0;
  if (CEL) CEL.done = true;
}
// Anything that takes over the screen hides the banner and stops its clock: menus, the fishing meter, a fight,
// a cutscene, the Admin page. Lock, cooking and lab games are menus already.
const celCovered = () =>
  !!(
    modalOpen ||
    (typeof fishing !== 'undefined' && fishing) ||
    (typeof PO !== 'undefined' && PO) ||
    (typeof CS !== 'undefined' && CS) ||
    $('adminPage')
  );
// The banner on screen, out of its burst and waiting at the top (first-day tips may show beside it).
const celShowing = () => !!(CEL && CEL.o && !CEL.done && !celCovered());
// Enter, Space or E press Got it on a banner (a menu or tip card on top gets the key instead).
addEventListener(
  'keydown',
  (e) => {
    if (!celShowing() || (typeof LSN !== 'undefined' && LSN) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k !== 'Enter' && k !== ' ' && k !== 'e' && k !== 'E') return;
    e.stopImmediatePropagation();
    e.preventDefault();
    if (e.repeat) return;
    CEL.done = true;
    popSeen();
  },
  true,
);
function celNext() {
  if (celCovered() && CEL_Q.length) {
    CEL = { wait: true };
    return setTimeout(celNext, 400);
  }
  const o = CEL_Q.shift();
  if (!o) {
    CEL = null;
    return;
  }
  let el = $('cel');
  if (!el) {
    el = document.createElement('div');
    el.id = 'cel';
    el.innerHTML = '<canvas id="celc"></canvas><div class="cel-in"></div>';
    document.body.appendChild(el);
  }
  const c = $('celc');
  c.width = innerWidth;
  c.height = innerHeight;
  const box = el.querySelector('.cel-in');
  box.innerHTML = celHtml(o);
  box.onclick = () => {
    CEL.done = true;
    journal('skills', 'unlk');
  };
  const learn = popLearning();
  box.querySelector('.cel-ok').onclick = (e) => {
    e.stopPropagation();
    CEL.done = true;
    popSeen();
  };
  el.style.setProperty('--cc', o.col);
  const dur = learn ? POP_STAY : o.dur || CEL_DUR[o.kind] || 7000;
  el.style.setProperty('--dur', dur + 'ms');
  el.className = learn ? 'show stay' : 'show';
  sfx(o.sound || 'level');
  const cx = innerWidth / 2,
    cy = innerHeight * 0.38;
  const cols = o.cols || ['#ffd56a', '#ff4fae', '#4ad6ff', '#7cf0a0'];
  const P = TYPE_ON
    ? Array.from({ length: 140 }, (_, i) => {
        const a = rnd() * Math.PI * 2,
          v = 260 + rnd() * 520;
        return {
          x: cx,
          y: cy,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v * 0.75 - 180,
          s: 4 + rnd() * 6,
          c: cols[i % cols.length],
          r: rnd() * 6,
          vr: (rnd() - 0.5) * 12,
        };
      })
    : [];
  const g = c.getContext('2d');
  let t = 0,
    last = performance.now();
  CEL = { o };
  const step = (now) => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    const hide = !!(CEL.done || celCovered());
    el.style.visibility = hide ? 'hidden' : '';
    el.classList.toggle('pause', hide);
    if (!hide) t += dt;
    if (t > (learn ? 4 : 2.4) && !CEL.dock) {
      CEL.dock = true;
      el.classList.add('dock');
    }
    g.clearRect(0, 0, c.width, c.height);
    const burst = 2.6;
    if (t < burst && !hide)
      for (const p of P) {
        p.vy += 700 * dt;
        p.vx *= 0.985;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt;
        g.save();
        g.globalAlpha = Math.max(0, 1 - t / burst);
        g.translate(p.x, p.y);
        g.rotate(p.r);
        g.fillStyle = p.c;
        g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        g.restore();
      }
    if (t * 1000 < dur && !CEL.done) requestAnimationFrame(step);
    else {
      el.className = '';
      el.style.visibility = '';
      g.clearRect(0, 0, c.width, c.height);
      setTimeout(celNext, 250);
    }
  };
  requestAnimationFrame(step);
}
function celLevel(k, lv, from = lv - 1) {
  const perks = (typeof PERKS !== 'undefined' && PERKS[k]) || [];
  const got = perks
    .filter(([l]) => l > from && l <= lv)
    .map(([l, t]) => (lv - from > 1 ? `${t} (Lv ${l})` : t));
  // bonuses that grow every level count as something you got too
  perks
    .filter(([l, t]) => l <= from && /per level|every level/i.test(t))
    .forEach(([, t]) => got.push(`${t.replace(/ ?(per|every) level/i, '')} (now Lv ${lv})`));
  const nx = perks.find(([l]) => l > lv);
  celebrate({
    kind: 'lvl',
    kicker: SKILLS[k].name.toUpperCase(),
    title: `LEVEL ${lv}`,
    sub: lv - from > 1 ? `Up ${lv - from} levels at once` : '',
    col: '#ffd56a',
    list: got,
    next: nx ? `Next at Lv ${nx[0]}: ${nx[1]}` : lv >= 10 ? 'Maxed.' : '',
  });
}
// tier: ' II' and so on ('' for a one-tier medal); col: bronze, silver or gold
function celAch(a, tier, col, reward) {
  celebrate({
    kind: 'ach',
    kicker: `ACHIEVEMENT${tier ? ' ·' + tier : ''}`,
    title: a.n,
    sub: a.d,
    col,
    cols: [col, '#ffffff', '#ff4fae'],
    list: reward ? [reward] : [],
    listHead: 'REWARD',
    sound: 'rare',
  });
}
