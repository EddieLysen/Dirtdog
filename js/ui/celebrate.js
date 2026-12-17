'use strict';
// ---------- CELEBRATIONS: level-ups and achievements ----------
// A big burst in the middle of the screen: confetti, the new level slamming in, and what it unlocked.
// It never blocks play; several in a row queue up.
const CEL_Q = [];
let CEL = null;
function celebrate(o) {
  CEL_Q.push(o);
  if (!CEL) celNext();
}
function celNext() {
  if (modalOpen && CEL_Q.length) {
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
  el.querySelector('.cel-in').innerHTML =
    `<div class="cel-k" style="color:${o.col}">${o.kicker}</div><div class="cel-t">${o.title}</div>${o.sub ? `<div class="cel-s">${o.sub}</div>` : ''}${o.list && o.list.length ? `<div class="cel-u"><small>${o.listHead || 'UNLOCKED'}</small>${o.list.map((t) => `<b>${t}</b>`).join('')}</div>` : ''}`;
  el.style.setProperty('--cc', o.col);
  el.className = 'show';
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
  const g = c.getContext('2d'),
    t0 = performance.now(),
    dur = o.dur || 2600;
  CEL = { o };
  const step = (now) => {
    const t = (now - t0) / 1000;
    el.style.visibility = modalOpen ? 'hidden' : '';
    g.clearRect(0, 0, c.width, c.height);
    for (const p of P) {
      const dt = 1 / 60;
      p.vy += 700 * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.vr * dt;
      g.save();
      g.globalAlpha = Math.max(0, 1 - t / (dur / 1000));
      g.translate(p.x, p.y);
      g.rotate(p.r);
      g.fillStyle = p.c;
      g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
      g.restore();
    }
    if (now - t0 < dur) requestAnimationFrame(step);
    else {
      el.className = '';
      g.clearRect(0, 0, c.width, c.height);
      setTimeout(celNext, 250);
    }
  };
  requestAnimationFrame(step);
}
function celLevel(k, lv) {
  const perks = (typeof PERKS !== 'undefined' && PERKS[k]) || [];
  const got = perks.filter(([l]) => l === lv).map(([, t]) => t);
  celebrate({
    kicker: SKILLS[k].name.toUpperCase(),
    title: `LEVEL ${lv}`,
    col: '#ffd56a',
    list: got,
  });
}
const TIER_COL = ['#d89a5a', '#d8dde8', '#ffd56a'];
function celAch(a, tier, reward) {
  celebrate({
    kicker: `ACHIEVEMENT · ${TIERN[tier].toUpperCase()}`,
    title: a.n,
    sub: a.d,
    col: TIER_COL[tier] || '#ffd56a',
    cols: [TIER_COL[tier] || '#ffd56a', '#ffffff', '#ff4fae'],
    list: reward ? [reward] : [],
    listHead: 'REWARD',
    sound: 'rare',
  });
}
