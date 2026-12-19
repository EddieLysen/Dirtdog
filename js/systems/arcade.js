'use strict';
// Arcade cabinets: Star Swarm (space shooter) and Maze Muncher (maze chase), personal top scores.
function lbSubmit(board, score) {
  S.lb = S.lb || {};
  const L = (S.lb[board] = S.lb[board] || []);
  L.push({ s: score, d: S.day });
  L.sort((a, b) => b.s - a.s);
  L.length = Math.min(L.length, 5);
}
let ARC = null;
function arcadePlay(k) {
  if (S.dirty + S.clean < 1) return toast('A dollar a game.', 'bad');
  const nm = k === 'swarm' ? 'Star Swarm' : 'Maze Muncher',
    best = k === 'swarm' ? stt('swarmBest') : stt('mazeBest'),
    top = (S.lb && S.lb[k]) || [];
  openModal(
    nm,
    `<p>${k === 'swarm' ? 'Alien bugs swoop down from a starfield. Shoot them before they get you.' : 'Eat every dot in the maze. Four ghosts want you dead. Eat a big dot and the tables turn.'}</p>
   <p class="k">$1 a game. Prize tickets for every point (spend them at the counter). Your best: <b>${best.toLocaleString()}</b>.</p>
   <p class="k">${TOUCH ? (k === 'swarm' ? 'Controls: hold ◀ ▶ to move, Fire to shoot.' : 'Controls: tap the arrows to steer.') + ' Pause and Quit sit on the right.' : (k === 'swarm' ? 'Controls: A/D or arrows to move, Space to fire.' : 'Controls: WASD or arrows to steer.') + ' P pauses, Esc quits.'}</p>
   ${top.length ? `<div class="lbl">Your top scores</div>${top.map((r, i) => `<div class="item" style="padding:4px 0"><div>${i + 1}. <b>${r.s.toLocaleString()}</b> <span class="k">· day ${r.d}</span></div></div>`).join('')}` : ''}`,
    [
      {
        l: 'Insert $1',
        f: () => {
          pay(1);
          closeModal();
          arcStart(k);
        },
      },
      closeBtn,
    ],
  );
}
function arcStart(k) {
  const W = k === 'swarm' ? 224 : 228,
    H = k === 'swarm' ? 288 : 288;
  let el = $('arc');
  if (!el) {
    el = document.createElement('div');
    el.id = 'arc';
    document.body.appendChild(el);
  }
  // Buttons for phones (and mouse): a pad on the left, fire/pause/quit on the right.
  const pad =
    k === 'swarm'
      ? '<button data-h="arrowleft" aria-label="Left">◀</button><button data-h="arrowright" aria-label="Right">▶</button>'
      : '<button class="up" data-d="u" aria-label="Up">▲</button><button data-d="l" aria-label="Left">◀</button><button data-d="r" aria-label="Right">▶</button><button class="dn" data-d="d" aria-label="Down">▼</button>';
  el.innerHTML = `<div class="arcbox${TOUCH ? ' arct' : ''}"><div class="arcl arcpad${k === 'swarm' ? ' sw' : ''}">${pad}</div><div class="arcmid"><canvas id="arcc"></canvas><div class="arch">${TOUCH ? '' : 'Esc quit · P pause'}</div></div><div class="arcr">${k === 'swarm' ? '<button class="fire" data-h=" ">Fire</button>' : ''}<button data-a="pause">Pause</button><button data-a="quit">Quit</button></div></div>`;
  el.querySelectorAll('button').forEach((b) => {
    const h = b.dataset.h,
      d = b.dataset.d,
      a = b.dataset.a;
    b.onpointerdown = (e) => {
      e.preventDefault();
      if (!ARC) return;
      if (ARC.over && a !== 'quit') return arcEnd(false);
      if (h) ARC.keys[h] = true;
      if (d && ARC.mz) ARC.mz.want = d;
      if (a === 'pause') ARC.paused = !ARC.paused;
      if (a === 'quit') arcEnd(true);
    };
    if (h) b.onpointerup = b.onpointerleave = b.onpointercancel = () => ARC && (ARC.keys[h] = false);
  });
  const c = $('arcc');
  c.onpointerdown = () => ARC && ARC.over && arcEnd(false);
  c.width = W;
  c.height = H;
  el.style.display = 'flex';
  modalOpen = true;
  for (const kk in keys) keys[kk] = false;
  ARC = {
    k,
    W,
    H,
    g: usePixelText(c.getContext('2d')),
    keys: {},
    t: 0,
    last: performance.now(),
    score: 0,
    lives: 3,
    over: false,
    paused: false,
    msg: 'READY',
    msgT: 1.6,
  };
  ARC.g.imageSmoothingEnabled = false;
  if (k === 'swarm') swInit();
  else mzInit();
  ARC.kd = (e) => {
    const kk = e.key.toLowerCase();
    ARC.keys[kk] = true;
    if (kk === 'escape') arcEnd(true);
    else if (kk === 'p') ARC.paused = !ARC.paused;
    else if (ARC.over && (kk === 'enter' || kk === ' ')) arcEnd(false);
    if (ARC && ARC.k === 'maze') {
      const d = {
        arrowup: 'u',
        w: 'u',
        arrowdown: 'd',
        s: 'd',
        arrowleft: 'l',
        a: 'l',
        arrowright: 'r',
        d: 'r',
      }[kk];
      if (d) ARC.mz.want = d;
    }
    e.preventDefault();
    e.stopPropagation();
  };
  ARC.ku = (e) => {
    ARC && (ARC.keys[e.key.toLowerCase()] = false);
    e.stopPropagation();
  };
  addEventListener('keydown', ARC.kd, true);
  addEventListener('keyup', ARC.ku, true);
  const loop = (now) => {
    if (!ARC) return;
    const dt = Math.min(0.05, (now - ARC.last) / 1000);
    ARC.last = now;
    if (!ARC.paused && !ARC.over) {
      ARC.t += dt;
      if (ARC.msgT > 0) ARC.msgT -= dt;
      else (ARC.k === 'swarm' ? swTick : mzTick)(dt);
    }
    (ARC.k === 'swarm' ? swDraw : mzDraw)();
    arcHud();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
function arcHud() {
  const g = ARC.g;
  g.fillStyle = '#fff';
  g.font = 'bold 10px monospace';
  g.textAlign = 'left';
  g.fillText('SCORE ' + ARC.score, 4, 11);
  g.textAlign = 'right';
  g.fillText(
    'BEST ' + Math.max(ARC.score, ARC.k === 'swarm' ? stt('swarmBest') : stt('mazeBest')),
    ARC.W - 4,
    11,
  );
  g.textAlign = 'left';
  for (let i = 0; i < ARC.lives - 1; i++) {
    g.fillStyle = ARC.k === 'swarm' ? '#e8e8f0' : '#ffd23a';
    g.fillRect(6 + i * 10, ARC.H - 9, 7, 6);
  }
  g.textAlign = 'center';
  if (ARC.msgT > 0 && !ARC.over) {
    g.fillStyle = '#ffd23a';
    g.font = 'bold 14px monospace';
    g.fillText(ARC.msg, ARC.W / 2, ARC.H / 2);
  }
  if (ARC.paused) {
    g.fillStyle = '#fff';
    g.font = 'bold 14px monospace';
    g.fillText('PAUSED', ARC.W / 2, ARC.H / 2);
  }
  if (ARC.over) {
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(0, ARC.H / 2 - 40, ARC.W, 80);
    g.fillStyle = '#ff5a5a';
    g.font = 'bold 16px monospace';
    g.fillText('GAME OVER', ARC.W / 2, ARC.H / 2 - 14);
    g.fillStyle = '#fff';
    g.font = 'bold 10px monospace';
    g.fillText(`${ARC.score} pts · +${ARC.tix} tickets`, ARC.W / 2, ARC.H / 2 + 4);
    g.fillText(TOUCH ? 'TAP to continue' : 'ENTER to continue', ARC.W / 2, ARC.H / 2 + 22);
  }
}
function arcGameOver() {
  ARC.over = true;
  const k = ARC.k,
    key = k === 'swarm' ? 'swarmBest' : 'mazeBest';
  ARC.tix = Math.floor(ARC.score / (k === 'swarm' ? 400 : 300));
  S.tickets = (S.tickets || 0) + ARC.tix;
  if (ARC.score > (S.stats[key] || 0)) {
    S.stats[key] = ARC.score;
    ARC.newBest = true;
  }
  lbSubmit(k, ARC.score);
  S.stats.arcadeGames = (S.stats.arcadeGames || 0) + 1;
  sfx(ARC.newBest ? 'level' : 'busted');
}
function arcEnd(quit) {
  if (!ARC) return;
  if (quit && !ARC.over) arcGameOver();
  removeEventListener('keydown', ARC.kd, true);
  removeEventListener('keyup', ARC.ku, true);
  const r = ARC;
  ARC = null;
  $('arc').style.display = 'none';
  modalOpen = false;
  toast(
    `${r.k === 'swarm' ? 'Star Swarm' : 'Maze Muncher'}: ${r.score.toLocaleString()} points, +${r.tix || 0} prize tickets.${r.newBest ? ' New personal best!' : ''}`,
    r.newBest ? 'lvl' : 'good',
  );
}
function swInit() {
  const A = ARC;
  A.ship = { x: A.W / 2, inv: 2, dead: 0 };
  A.shots = [];
  A.eb = [];
  A.parts = [];
  A.wave = 0;
  A.stars = Array.from({ length: 60 }, () => [rnd() * A.W, rnd() * A.H, 0.3 + rnd() * 1.2]);
  swWave();
}
function swWave() {
  const A = ARC;
  A.wave++;
  A.en = [];
  const rows = [
    [2, 4],
    [1, 8],
    [1, 8],
    [0, 10],
    [0, 10],
  ];
  rows.forEach(([ty, n], r) => {
    for (let i = 0; i < n; i++) {
      const hx = A.W / 2 + (i - (n - 1) / 2) * 18,
        hy = 36 + r * 16;
      A.en.push({
        ty,
        hx,
        hy,
        x: hx + (i % 2 ? -120 : 120),
        y: -20 - r * 14 - i * 4,
        st: 'enter',
        t: 0,
        hp: ty === 2 ? 2 : 1,
      });
    }
  });
  A.diveT = 2.2;
  A.msg = `WAVE ${A.wave}`;
  A.msgT = 1.2;
}
function swTick(dt) {
  const A = ARC,
    K = A.keys,
    sh = A.ship,
    sp = Math.min(1.8, 1 + A.wave * 0.08);
  for (const st of A.stars) {
    st[1] += st[2] * 30 * dt;
    if (st[1] > A.H) st[1] = 0;
  }
  if (sh.dead > 0) {
    sh.dead -= dt;
    if (sh.dead <= 0) {
      if (A.lives <= 0) return arcGameOver();
      sh.x = A.W / 2;
      sh.inv = 2;
    }
  } else {
    const mv = (K.arrowright || K.d ? 1 : 0) - (K.arrowleft || K.a ? 1 : 0);
    sh.x = clamp(sh.x + mv * 110 * dt, 10, A.W - 10);
    sh.inv = Math.max(0, sh.inv - dt);
    A.cool = (A.cool || 0) - dt;
    if ((K[' '] || K.arrowup || K.w) && A.cool <= 0 && A.shots.length < 2) {
      A.shots.push({ x: sh.x, y: A.H - 30 });
      A.cool = 0.22;
      sfx('click');
    }
  }
  for (const b of A.shots) b.y -= 240 * dt;
  A.shots = A.shots.filter((b) => b.y > -6);
  for (const b of A.eb) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  A.eb = A.eb.filter((b) => b.y < A.H + 6);
  const sway = Math.sin(A.t * 1.2) * 14;
  A.diveT -= dt;
  if (A.diveT <= 0) {
    const cand = A.en.filter((e) => e.st === 'form');
    if (cand.length) {
      const e = pick(cand);
      e.st = 'dive';
      e.t = 0;
      e.dx = e.x;
      e.fire = 1 + Math.floor(rnd() * 2);
    }
    A.diveT = Math.max(0.5, 2.2 - A.wave * 0.18) * (0.6 + rnd() * 0.8);
  }
  for (const e of A.en) {
    e.t += dt;
    const fx = e.hx + sway,
      fy = e.hy;
    if (e.st === 'enter') {
      e.x += (fx - e.x) * Math.min(1, dt * 2.2);
      e.y += (fy - e.y) * Math.min(1, dt * 2.2);
      if (Math.abs(e.x - fx) < 1 && Math.abs(e.y - fy) < 1) e.st = 'form';
    } else if (e.st === 'form') {
      e.x = fx;
      e.y = fy;
    } else if (e.st === 'dive') {
      e.y += (70 + A.wave * 7) * sp * dt;
      e.x += Math.sin(e.t * 3) * 60 * dt + (sh.x - e.x) * 0.7 * dt;
      if (e.fire > 0 && e.y > 80 && rnd() < dt * 1.4) {
        e.fire--;
        const d = Math.hypot(sh.x - e.x, A.H - e.y) || 1;
        A.eb.push({
          x: e.x,
          y: e.y + 6,
          vx: ((sh.x - e.x) / d) * 90,
          vy: Math.max(80, ((A.H - e.y) / d) * 130),
        });
      }
      if (e.y > A.H + 12) {
        e.y = -12;
        e.st = 'enter';
      }
    }
    if (sh.dead <= 0 && sh.inv <= 0 && Math.abs(e.x - sh.x) < 10 && Math.abs(e.y - (A.H - 24)) < 10) {
      swBoom(sh.x, A.H - 24, '#e8e8f0');
      sh.dead = 1.6;
      A.lives--;
      e.hp = 0;
    }
  }
  for (const b of A.shots)
    for (const e of A.en)
      if (e.hp > 0 && Math.abs(b.x - e.x) < 7 && Math.abs(b.y - e.y) < 7) {
        b.y = -99;
        e.hp--;
        if (e.hp <= 0) {
          const base = [50, 80, 150][e.ty];
          A.score += e.st === 'dive' ? base * 2 : base;
          swBoom(e.x, e.y, ['#5ad0ff', '#ff6fd8', '#ffd23a'][e.ty]);
          sfx('punch');
        } else sfx('click');
      }
  A.en = A.en.filter((e) => e.hp > 0);
  if (sh.dead <= 0 && sh.inv <= 0)
    for (const b of A.eb)
      if (Math.abs(b.x - sh.x) < 6 && Math.abs(b.y - (A.H - 24)) < 7) {
        b.y = A.H + 99;
        swBoom(sh.x, A.H - 24, '#e8e8f0');
        sh.dead = 1.6;
        A.lives--;
      }
  for (const p of A.parts) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.t -= dt;
  }
  A.parts = A.parts.filter((p) => p.t > 0);
  if (!A.en.length) {
    A.score += 500 * A.wave;
    sfx('win');
    swWave();
  }
}
function swBoom(x, y, c) {
  for (let i = 0; i < 14; i++) {
    const a = rnd() * 7,
      v = 30 + rnd() * 70;
    ARC.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0.5 + rnd() * 0.4, c });
  }
}
function swDraw() {
  const A = ARC,
    g = A.g;
  g.fillStyle = '#05040c';
  g.fillRect(0, 0, A.W, A.H);
  for (const [x, y, z] of A.stars) {
    g.fillStyle = z > 1 ? '#fff' : '#6a6a8a';
    g.fillRect(x | 0, y | 0, 1, 1);
  }
  const R = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(Math.round(x), Math.round(y), w, h);
    },
    flap = Math.floor(A.t * 4) % 2;
  for (const e of A.en) {
    const x = e.x - 6,
      y = e.y - 5;
    if (e.ty === 0) {
      R(x + 2, y + 2, 8, 6, '#5ad0ff');
      R(x + 4, y, 4, 2, '#5ad0ff');
      R(x + (flap ? 0 : 1), y + 4, 2, 5, '#3a8ac0');
      R(x + (flap ? 10 : 9), y + 4, 2, 5, '#3a8ac0');
      R(x + 4, y + 3, 1, 1, '#fff');
      R(x + 7, y + 3, 1, 1, '#fff');
    } else if (e.ty === 1) {
      R(x + 3, y + 1, 6, 8, '#ff6fd8');
      R(x + (flap ? 0 : 1), y + 2, 3, 4, '#e8e8f0');
      R(x + (flap ? 9 : 8), y + 2, 3, 4, '#e8e8f0');
      R(x + 5, y + 9, 2, 2, '#ffd23a');
      R(x + 4, y + 3, 1, 1, '#1a1a2a');
      R(x + 7, y + 3, 1, 1, '#1a1a2a');
    } else {
      R(x + 1, y, 10, 9, e.hp > 1 ? '#3aa84a' : '#ffd23a');
      R(x + (flap ? -2 : -1), y + 2, 3, 6, '#ff5a3a');
      R(x + (flap ? 11 : 10), y + 2, 3, 6, '#ff5a3a');
      R(x + 3, y + 3, 2, 2, '#fff');
      R(x + 7, y + 3, 2, 2, '#fff');
      R(x + 5, y - 2, 2, 2, '#ff5a3a');
    }
  }
  for (const b of A.shots) R(b.x - 1, b.y - 4, 2, 6, '#ffd23a');
  for (const b of A.eb) R(b.x - 1, b.y - 2, 2, 4, '#ff5a5a');
  for (const p of A.parts) {
    g.globalAlpha = Math.max(0, p.t * 1.6);
    R(p.x, p.y, 2, 2, p.c);
  }
  g.globalAlpha = 1;
  const sh = A.ship;
  if (sh.dead <= 0 && !(sh.inv > 0 && Math.floor(A.t * 10) % 2)) {
    const x = sh.x - 7,
      y = A.H - 30;
    R(x + 6, y, 2, 4, '#e8e8f0');
    R(x + 4, y + 4, 6, 6, '#e8e8f0');
    R(x, y + 8, 14, 4, '#e8e8f0');
    R(x, y + 6, 2, 4, '#ff5a3a');
    R(x + 12, y + 6, 2, 4, '#ff5a3a');
    R(x + 6, y + 5, 2, 2, '#3a6ac0');
    R(x + 5, y + 12, 4, 2, Math.floor(A.t * 12) % 2 ? '#ffd23a' : '#ff8a3a');
  }
}
const MZ_MAP = [
  '###################',
  '#........#........#',
  '#o##.###.#.###.##o#',
  '#.................#',
  '#.##.#.#####.#.##.#',
  '#....#...#...#....#',
  '####.###.#.###.####',
  '   #.#.......#.#   ',
  '####.#.##-##.#.####',
  '    ...#GGG#...    ',
  '####.#.#####.#.####',
  '   #.#.......#.#   ',
  '####.#.#####.#.####',
  '#........#........#',
  '#.##.###.#.###.##.#',
  '#o.#.....P.....#.o#',
  '##.#.#.#####.#.#.##',
  '#....#...#...#....#',
  '#.######.#.######.#',
  '#.................#',
  '###################',
];
const MZD = { u: [0, -1], d: [0, 1], l: [-1, 0], r: [1, 0] },
  MZR = { u: 'd', d: 'u', l: 'r', r: 'l' };
function mzInit() {
  const A = ARC;
  A.lvl = 1;
  A.mz = { want: 'l' };
  mzLevel(true);
}
function mzLevel(first) {
  const A = ARC;
  A.grid = MZ_MAP.map((r) => r.split(''));
  A.dots = 0;
  for (const r of A.grid) for (const ch of r) if (ch === '.' || ch === 'o') A.dots++;
  if (!first) A.lvl++;
  mzReset();
  A.msg = first ? 'READY' : `LEVEL ${A.lvl}`;
  A.msgT = 1.6;
}
function mzReset() {
  const A = ARC;
  A.pl = { x: 9, y: 15, d: 'l', p: 0 };
  A.mz.want = 'l';
  const cols = ['#ff4a4a', '#ffb0e0', '#4ae8ff', '#ffb04a'];
  A.gh = [0, 1, 2, 3].map((i) => ({
    x: i === 0 ? 9 : 7 + i,
    y: i === 0 ? 7 : 9,
    d: 'l',
    p: 0,
    c: cols[i],
    home: i !== 0,
    rel: i * 3.5,
    mode: 'norm',
    id: i,
  }));
  A.fright = 0;
  A.chain = 0;
  A.mt = 0;
}
const mzOpen = (x, y, ghost) => {
  const A = ARC;
  if (y < 0 || y >= 21) return false;
  x = (x + 19) % 19;
  const ch = A.grid[y][x];
  return ch !== '#' && (ghost || ch !== '-') && !(ch === 'G' && !ghost);
};
function mzStep(e, spd, dt, choose) {
  e.p += spd * dt;
  while (e.p >= 1) {
    e.p -= 1;
    const [dx, dy] = MZD[e.d];
    e.x = (e.x + dx + 19) % 19;
    e.y += dy;
    choose(e);
  }
}
function mzTick(dt) {
  const A = ARC,
    P = A.pl,
    sp = 1 + (A.lvl - 1) * 0.06;
  A.mt += dt;
  // player
  const canGo = (d) => {
    const [dx, dy] = MZD[d];
    return mzOpen(P.x + dx, P.y + dy, false);
  };
  if (P.p === 0 || P.p < 0.12) {
    if (A.mz.want && A.mz.want !== P.d && canGo(A.mz.want)) {
      if (A.mz.want === MZR[P.d] && P.p > 0) P.p = 1 - P.p;
      P.d = A.mz.want;
    }
  } else if (A.mz.want === MZR[P.d]) {
    P.d = A.mz.want;
    P.p = 1 - P.p;
    const [dx, dy] = MZD[MZR[P.d]];
    P.x = (P.x + dx + 19) % 19;
    P.y += dy;
  }
  if (canGo(P.d) || P.p > 0)
    mzStep(P, 7.2 * sp, dt, (e) => {
      const ch = A.grid[e.y][e.x];
      if (ch === '.') {
        A.grid[e.y][e.x] = ' ';
        A.score += 10;
        A.dots--;
        if (A.dots % 4 === 0) sfx('step');
      } else if (ch === 'o') {
        A.grid[e.y][e.x] = ' ';
        A.score += 50;
        A.dots--;
        A.fright = Math.max(2.5, 7 - A.lvl * 0.6);
        A.chain = 0;
        sfx('coin');
        for (const g of A.gh) if (g.mode === 'norm' && !g.home) g.d = MZR[g.d];
      }
      if (A.mz.want && canGo(A.mz.want)) e.d = A.mz.want;
      if (!canGo(e.d)) e.p = 0;
    });
  if (!canGo(P.d) && P.p <= 0) P.p = 0;
  if (A.dots <= 0) {
    A.score += 1000;
    sfx('win');
    return mzLevel(false);
  }
  if (A.fright > 0) A.fright -= dt;
  const scatter = A.mt % 27 < 7;
  for (const g of A.gh) {
    if (g.home) {
      g.rel -= dt;
      if (g.rel <= 0) {
        g.home = false;
        g.x = 9;
        g.y = 7;
        g.p = 0;
        g.d = pick(['l', 'r']);
      }
      continue;
    }
    const fr = A.fright > 0 && g.mode === 'norm',
      spd = g.mode === 'eyes' ? 14 : fr ? 3.6 : g.y === 9 && (g.x < 4 || g.x > 14) ? 3.5 : 6.6 * sp;
    mzStep(g, spd, dt, (e) => {
      if (e.mode === 'eyes' && e.x === 9 && e.y === 7) {
        e.mode = 'norm';
        e.home = true;
        e.rel = 2;
        e.x = 9;
        e.y = 9;
        return;
      }
      let tx, ty;
      if (e.mode === 'eyes') {
        tx = 9;
        ty = 7;
      } else if (scatter) {
        tx = [18, 0, 18, 0][e.id];
        ty = [0, 0, 21, 21][e.id];
      } else {
        const [pdx, pdy] = MZD[P.d];
        if (e.id === 0) {
          tx = P.x;
          ty = P.y;
        } else if (e.id === 1) {
          tx = P.x + pdx * 4;
          ty = P.y + pdy * 4;
        } else if (e.id === 2) {
          tx = P.x + pdx * 2 + (P.x - A.gh[0].x);
          ty = P.y + pdy * 2 + (P.y - A.gh[0].y);
        } else {
          const dd = Math.hypot(P.x - e.x, P.y - e.y);
          tx = dd > 8 ? P.x : 0;
          ty = dd > 8 ? P.y : 21;
        }
      }
      const opts = ['u', 'l', 'd', 'r'].filter(
        (d) =>
          d !== MZR[e.d] &&
          mzOpen(e.x + MZD[d][0], e.y + MZD[d][1], true) &&
          !(
            A.grid[e.y + MZD[d][1]] &&
            A.grid[e.y + MZD[d][1]][(e.x + MZD[d][0] + 19) % 19] === '-' &&
            e.mode !== 'eyes'
          ),
      );
      if (!opts.length) {
        e.d = MZR[e.d];
        return;
      }
      if (fr && e.mode === 'norm') {
        e.d = pick(opts);
        return;
      }
      e.d = opts.reduce(
        (b, d) => {
          const nx = e.x + MZD[d][0],
            ny = e.y + MZD[d][1],
            v = (nx - tx) ** 2 + (ny - ty) ** 2;
          return v < b[1] ? [d, v] : b;
        },
        ['', 1e9],
      )[0];
    });
    const px = P.x + MZD[P.d][0] * P.p,
      py = P.y + MZD[P.d][1] * P.p,
      gx = g.x + MZD[g.d][0] * g.p,
      gy = g.y + MZD[g.d][1] * g.p;
    if (Math.abs(px - gx) < 0.6 && Math.abs(py - gy) < 0.6) {
      if (fr) {
        g.mode = 'eyes';
        A.chain++;
        const pts = 200 * Math.pow(2, A.chain - 1);
        A.score += pts;
        sfx('rare');
      } else if (g.mode === 'norm') {
        A.lives--;
        sfx('busted');
        if (A.lives <= 0) return arcGameOver();
        mzReset();
        A.msg = 'READY';
        A.msgT = 1.4;
        return;
      }
    }
  }
}
function mzDraw() {
  const A = ARC,
    g = A.g,
    T2 = 12,
    oy = 14;
  g.fillStyle = '#05040c';
  g.fillRect(0, 0, A.W, A.H);
  for (let y = 0; y < 21; y++)
    for (let x = 0; x < 19; x++) {
      const ch = A.grid[y][x],
        X = x * T2,
        Y = y * T2 + oy;
      if (ch === '#') {
        g.fillStyle = '#1a2a8a';
        g.fillRect(X, Y, T2, T2);
        g.fillStyle = '#3a5aff';
        const o = (a, b) => A.grid[b] && A.grid[b][a] !== '#';
        if (o(x, y - 1)) g.fillRect(X, Y, T2, 2);
        if (o(x, y + 1)) g.fillRect(X, Y + T2 - 2, T2, 2);
        if (o(x - 1, y)) g.fillRect(X, Y, 2, T2);
        if (o(x + 1, y)) g.fillRect(X + T2 - 2, Y, 2, T2);
      } else if (ch === '.') {
        g.fillStyle = '#ffd8b0';
        g.fillRect(X + 5, Y + 5, 2, 2);
      } else if (ch === 'o' && Math.floor(A.t * 4) % 2) {
        g.fillStyle = '#ffd8b0';
        g.beginPath();
        g.arc(X + 6, Y + 6, 4, 0, 7);
        g.fill();
      } else if (ch === '-') {
        g.fillStyle = '#ffb0e0';
        g.fillRect(X, Y + 5, T2, 2);
      }
    }
  const P = A.pl,
    px = (P.x + MZD[P.d][0] * P.p) * T2 + 6,
    py = (P.y + MZD[P.d][1] * P.p) * T2 + 6 + oy,
    ang = { r: 0, d: Math.PI / 2, l: Math.PI, u: -Math.PI / 2 }[P.d],
    m = 0.05 + Math.abs(Math.sin(A.t * 14)) * 0.35;
  g.fillStyle = '#ffd23a';
  g.beginPath();
  g.moveTo(px, py);
  g.arc(px, py, 5.5, ang + m, ang + Math.PI * 2 - m);
  g.closePath();
  g.fill();
  for (const gh of A.gh) {
    const x = (gh.x + MZD[gh.d][0] * gh.p) * T2 + 6,
      y = (gh.y + MZD[gh.d][1] * gh.p) * T2 + 6 + oy,
      fr = A.fright > 0 && gh.mode === 'norm' && !gh.home;
    if (gh.mode !== 'eyes') {
      g.fillStyle = fr ? (A.fright < 1.5 && Math.floor(A.t * 8) % 2 ? '#f2f2ff' : '#2a3aff') : gh.c;
      g.beginPath();
      g.arc(x, y - 1, 5.5, Math.PI, 0);
      g.lineTo(x + 5.5, y + 5);
      for (let k = 0; k < 3; k++) {
        g.lineTo(x + 5.5 - (k * 2 + 1) * 1.84, y + (k % 2 ? 5 : 3));
      }
      g.lineTo(x - 5.5, y + 5);
      g.closePath();
      g.fill();
    }
    if (!fr) {
      const [dx, dy] = MZD[gh.d];
      g.fillStyle = '#fff';
      g.fillRect(x - 4, y - 3, 3, 3);
      g.fillRect(x + 1, y - 3, 3, 3);
      g.fillStyle = '#1a2a8a';
      g.fillRect(x - 3 + dx, y - 2 + dy, 1, 1);
      g.fillRect(x + 2 + dx, y - 2 + dy, 1, 1);
    } else {
      g.fillStyle = '#ffd8b0';
      g.fillRect(x - 3, y - 2, 2, 2);
      g.fillRect(x + 1, y - 2, 2, 2);
    }
  }
  g.fillStyle = '#fff';
  g.font = 'bold 9px monospace';
  g.textAlign = 'right';
  g.fillText('LV ' + A.lvl, A.W - 4, A.H - 3);
}
