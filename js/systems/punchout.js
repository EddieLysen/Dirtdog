'use strict';
// ---------- FIGHTS: read the tell, slip the punch, counter ----------
// A behind-the-shoulder boxing match used by fight(). Every opponent style has its own moves, and every move has
// a tell and a right answer: slip left or right, duck, or block. Slip or duck correctly and he's open for a
// counter; block and you only take a little. Punching a guard just tires you out.
// Controls: A/D slip, S duck, W or L block (hold), J jab, K hook, Space star punch, Esc run.
const quickFights = () =>
  AU.set.quickFight !== undefined ? !!AU.set.quickFight : navigator.webdriver && !window.__brawlTest;
let PO = null;
// What beats each kind of attack. L/R = hook coming from that side of the screen.
const PO_AVOID = {
  L: { right: 1, duck: 1 },
  R: { left: 1, duck: 1 },
  J: { left: 1, right: 1 },
  U: { left: 1, right: 1 },
  O: { left: 1, right: 1 },
  C: { left: 1, right: 1 },
  H: { duck: 1 },
};
const PO_BLOCK = { L: 0.25, R: 0.25, J: 0.2, O: 0.5 };
const PO_HINT = {
  L: 'SLIP RIGHT OR DUCK',
  R: 'SLIP LEFT OR DUCK',
  J: 'BLOCK OR SLIP',
  U: "SLIP! CAN'T BLOCK IT",
  O: 'SLIP TO A SIDE',
  C: 'GET OUT OF THE WAY',
  H: 'DUCK!',
};
// mv: [cue, tell seconds, damage, open seconds after a miss]. A move is one or more hits in a row.
const M = (name, hits, o = {}) => ({ name, hits, ...o });
const PO_STYLES = {
  // muggers and street trash: big slow swings, sloppy guard, gets tired
  swinger: {
    label: 'WILD SWINGER',
    guard: 0.35,
    gap: 1.15,
    hp: 1,
    taunt: 0.18,
    moves: [
      M('haymaker', [['L', 0.78, 14, 1.4]]),
      M('haymaker', [['R', 0.78, 14, 1.4]]),
      M('overhand', [['O', 0.95, 19, 1.7]]),
    ],
  },
  // knife guys: quick doubles and fakes, short openings
  slasher: {
    label: 'SLASHER',
    guard: 0.55,
    gap: 0.9,
    hp: 0.85,
    taunt: 0.05,
    moves: [
      M('double stab', [
        ['J', 0.46, 9, 0],
        ['J', 0.34, 9, 1.0],
      ]),
      M('slash', [['L', 0.52, 13, 1.0]]),
      M('slash', [['R', 0.52, 13, 1.0]]),
      M(
        'fake and slash',
        [
          ['L', 0.4, 0, 0],
          ['R', 0.42, 14, 1.1],
        ],
        { feint: 1 },
      ),
    ],
  },
  // bruisers: guard like a wall, only open after they miss
  bruiser: {
    label: 'BRUISER',
    guard: 0.9,
    gap: 1.25,
    hp: 1.35,
    taunt: 0.08,
    moves: [
      M('bull rush', [['C', 0.85, 22, 1.7]]),
      M('hammer', [['O', 0.75, 20, 1.5]]),
      M('clothesline', [['H', 0.62, 17, 1.4]]),
    ],
  },
  // trained fighters: combinations, uppercuts you can beat to the punch
  boxer: {
    label: 'BOXER',
    guard: 0.9,
    gap: 0.8,
    hp: 1.1,
    taunt: 0.06,
    moves: [
      M('one-two', [
        ['J', 0.4, 8, 0],
        ['L', 0.36, 13, 1.1],
      ]),
      M('one-two', [
        ['J', 0.4, 8, 0],
        ['R', 0.36, 13, 1.1],
      ]),
      M('uppercut', [['U', 0.55, 21, 1.5]], { star: 1 }),
      M(
        'feint',
        [
          ['R', 0.36, 0, 0],
          ['L', 0.38, 14, 1.1],
        ],
        { feint: 1 },
      ),
    ],
  },
  // dirty fighters: sand in the eyes, cheap shots, lots of mouth
  dirty: {
    label: 'DIRTY FIGHTER',
    guard: 0.5,
    gap: 1.0,
    hp: 0.95,
    taunt: 0.3,
    moves: [
      M('sand', [['H', 0.5, 6, 1.2]], { blind: 1.6 }),
      M('sucker punch', [['L', 0.44, 13, 1.0]]),
      M('sucker punch', [['R', 0.44, 13, 1.0]]),
      M('headbutt', [['U', 0.6, 18, 1.4]], { star: 1 }),
    ],
  },
  // Nicky Snorlax: sleepy and enormous. Yawns leave him wide open; the belly does not.
  nicky: {
    label: 'THE BIG MAN',
    guard: 0.8,
    gap: 1.3,
    hp: 1.6,
    taunt: 0.4,
    kd: 3,
    moves: [
      M('belly bounce', [['C', 1.0, 26, 1.8]]),
      M('sleepy slam', [
        ['O', 0.8, 18, 0],
        ['O', 0.6, 18, 1.6],
      ]),
      M('backhand', [['L', 0.6, 16, 1.2]]),
      M('backhand', [['R', 0.6, 16, 1.2]]),
      M('big yawn uppercut', [['U', 0.75, 28, 1.8]], { star: 1 }),
    ],
  },
};
// Bosses and named fighters get a style and extra knockdowns; everyone else is picked by how tough they are.
function poStyleFor(en) {
  if (en.style && PO_STYLES[en.style]) return en.style;
  const n = (en.name || '').toLowerCase();
  if (n.includes('snorlax') && !n.includes('guard')) return 'nicky';
  if (/mugger|benny|drunk/.test(n)) return 'swinger';
  if (/viper|kane|knife/.test(n)) return 'slasher';
  if (/swat|guard|security|moose|lou|bouncer/.test(n)) return 'bruiser';
  if (/junior|champ|rex|kid/.test(n)) return 'boxer';
  if (/nicky|sly|rat/.test(n)) return 'dirty';
  return ['swinger', 'dirty', 'slasher', 'bruiser', 'boxer'][Math.min(4, Math.floor(en.diff * 8))];
}
const PO_P = {
  jab: { t: 0.22, hit: 0.09, dmg: 6, st: 7 },
  hook: { t: 0.42, hit: 0.2, dmg: 12, st: 13 },
  star: { t: 0.62, hit: 0.34, dmg: 34, st: 0 },
  left: { t: 0.44, a: 0.04, b: 0.36, st: 5 },
  right: { t: 0.44, a: 0.04, b: 0.36, st: 5 },
  duck: { t: 0.46, a: 0.04, b: 0.38, st: 5 },
};
function brawl(en, c, w, done) {
  const W = 320,
    H = 180;
  let el = $('brw');
  if (!el) {
    el = document.createElement('div');
    el.id = 'brw';
    el.innerHTML =
      '<div class="arcbox"><canvas id="brc"></canvas><div class="pkb pob"><button data-k="left">◀ Slip</button><button data-k="duck">Duck</button><button data-k="right">Slip ▶</button><button data-k="block">Block</button><button data-k="jab">Jab</button><button data-k="hook">Hook</button><button data-k="star">★</button></div><div class="arch" id="brh"></div></div>';
    document.body.appendChild(el);
    el.querySelectorAll('.pob button').forEach((b) => {
      const k = b.dataset.k;
      if (k === 'block') {
        b.onpointerdown = (e) => {
          e.preventDefault();
          if (PO) PO.p.blockHeld = true;
        };
        b.onpointerup = b.onpointerleave = () => PO && (PO.p.blockHeld = false);
      } else
        b.onpointerdown = (e) => {
          e.preventDefault();
          if (PO && PO.res && PO.over > 1.2) return poEnd();
          poAct(k);
        };
    });
  }
  const cv = $('brc');
  cv.width = W;
  cv.height = H;
  el.style.display = 'flex';
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  $('brh').textContent =
    `A/D slip · S duck · W or L block · J jab · K hook · Space star punch${en.run !== false ? ' · Esc run' : ''}`;
  const sk = poStyleFor(en),
    ST = PO_STYLES[sk];
  const pMax = 100 + lvl('hustle') * 6,
    eMax = Math.round((60 + en.diff * 150) * ST.hp);
  PO = {
    en,
    done,
    W,
    H,
    g: usePixelText(cv.getContext('2d')),
    t: 0,
    last: performance.now(),
    shake: 0,
    flash: 0,
    blind: 0,
    nums: [],
    over: 0,
    res: null,
    style: sk,
    ST,
    hints: stt('brawls') < 3,
    speed: 1 - Math.min(0.45, en.diff * 0.5),
    pdm: 0.75 + c * 0.8 + (w.p - 0.5) * 0.1,
    edm: 0.75 + en.diff * 0.9,
    p: {
      hp: pMax,
      max: pMax,
      st: 100,
      act: null,
      at: 0,
      stun: 0,
      gas: 0,
      stars: 0,
      blockHeld: false,
      hitDone: false,
      pos: 0,
    },
    e: {
      hp: eMax,
      max: eMax,
      state: 'idle',
      t: ST.gap * 1.2,
      move: null,
      hi: 0,
      kd: 0,
      maxKd: en.kd || ST.kd || (en.diff >= 0.5 ? 2 : 1),
      L: en.look || randLook(false),
      hitT: 0,
      last: -1,
      openHits: 0,
    },
    msg: ST.label,
    msgT: 1.4,
    hits: 0,
    taken: 0,
  };
  PO.g.imageSmoothingEnabled = false;
  PO.kd = (e) => {
    const k = e.key.toLowerCase();
    e.preventDefault();
    e.stopPropagation();
    if (!PO) return;
    if (PO.res) {
      if (PO.over > 1.2 && (k === 'enter' || k === ' ' || k === 'e')) poEnd();
      return;
    }
    if (k === 'escape' && en.run !== false) return poRun();
    if (k === 'w' || k === 'l' || k === 'shift' || k === 'arrowup') PO.p.blockHeld = true;
    if (e.repeat) return;
    const a = {
      a: 'left',
      arrowleft: 'left',
      d: 'right',
      arrowright: 'right',
      s: 'duck',
      arrowdown: 'duck',
      j: 'jab',
      k: 'hook',
      ' ': 'star',
    }[k];
    if (a) poAct(a);
  };
  PO.ku = (e) => {
    const k = e.key.toLowerCase();
    if (PO && (k === 'w' || k === 'l' || k === 'shift' || k === 'arrowup')) PO.p.blockHeld = false;
    e.stopPropagation();
  };
  addEventListener('keydown', PO.kd, true);
  addEventListener('keyup', PO.ku, true);
  const loop = (now) => {
    if (!PO) return;
    const dt = Math.min(0.05, (now - PO.last) / 1000);
    PO.last = now;
    PO.t += dt;
    if (PO.msgT > 0) PO.msgT -= dt;
    if (!PO.res && PO.msgT < 0.6) poTick(dt);
    else if (PO.res) PO.over += dt;
    poDraw();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}
const poBlocking = () => PO.p.blockHeld && !PO.p.act && PO.p.stun <= 0;
// A player action: slip, duck, jab, hook or star punch.
function poAct(k) {
  const p = PO && PO.p;
  if (!p || PO.res || p.act || p.stun > 0 || PO.msgT > 0.6) return;
  const A = PO_P[k];
  if (!A) return;
  const punch = k === 'jab' || k === 'hook' || k === 'star';
  if (punch && p.gas > 0) return poNum('GASSED', 160, 150, '#b08aff');
  if (k === 'star') {
    if (p.stars < 1) return;
    p.stars--;
  }
  p.act = k;
  p.at = 0;
  p.hitDone = false;
  p.st = Math.max(0, p.st - A.st);
  if (punch) sfx('whiff');
  if (p.st <= 0 && punch) {
    p.gas = 2.2;
    poNum('GASSED', 160, 150, '#b08aff');
  }
}
const poNum = (txt, x, y, c) => PO.nums.push({ txt, x, y, t: 0.8, c });
function poEvading() {
  const p = PO.p;
  if (!p.act || !PO_P[p.act].b) return null;
  return p.at >= PO_P[p.act].a && p.at <= PO_P[p.act].b ? p.act : null;
}
// Your punch lands (or doesn't) depending on what he's doing right now.
function poLand(kind) {
  const e = PO.e,
    p = PO.p,
    A = PO_P[kind];
  let dmg = A.dmg * PO.pdm * (0.92 + rnd() * 0.16);
  const hit = (d, txt, col) => {
    e.hp -= d;
    e.hitT = 0.18;
    PO.hits++;
    PO.shake = kind === 'jab' ? 2 : 5;
    sfx(kind === 'jab' ? 'punch' : 'punch');
    poNum((txt ? txt + ' ' : '') + Math.round(d), 160 + (rnd() - 0.5) * 30, 62, col || '#ffe08a');
  };
  if (e.state === 'down' || e.state === 'rise') return;
  if (kind === 'star') {
    hit(dmg, 'STAR', '#ffd56a');
    PO.flash = 0.25;
    if (e.state !== 'open') {
      e.state = 'open';
      e.t = 0.7;
    }
  } else if (e.state === 'open') {
    hit(dmg);
    e.openHits++;
  } else if (e.state === 'taunt') {
    hit(dmg * 1.2, 'CHEAP SHOT');
    p.stars = Math.min(3, p.stars + 1);
    poNum('+STAR', 40, 44, '#ffd56a');
    e.state = 'open';
    e.t = 0.6;
  } else if (e.state === 'tell' && e.move.star && e.hi === e.move.hits.length - 1) {
    // beat him to the punch
    hit(dmg * 1.3, 'COUNTER', '#7cf0a0');
    p.stars = Math.min(3, p.stars + 1);
    poNum('+STAR', 40, 44, '#ffd56a');
    e.state = 'open';
    e.t = 0.9;
  } else if (e.state === 'idle' && rnd() > PO.ST.guard) {
    hit(dmg * 0.55);
  } else {
    // into the guard
    p.st = Math.max(0, p.st - 6);
    sfx('click');
    poNum('BLOCKED', 160, 70, '#a397c4');
    if (p.st <= 0) {
      p.gas = 2.2;
      poNum('GASSED', 160, 150, '#b08aff');
    }
    return;
  }
  if (e.hp <= 0) poKnockdown();
}
function poKnockdown() {
  const e = PO.e;
  e.kd++;
  e.hp = 0;
  e.move = null;
  PO.shake = 9;
  PO.flash = 0.3;
  sfx('level');
  if (e.kd >= e.maxKd) {
    PO.res = 'win';
    PO.msg = 'KNOCKOUT!';
    PO.msgT = 9;
    e.state = 'down';
    e.t = 99;
  } else {
    e.state = 'down';
    e.t = 2.4;
    PO.msg = 'DOWN!';
    PO.msgT = 0.59;
  }
}
// His attack arrives.
function poStrike() {
  const e = PO.e,
    p = PO.p,
    mv = e.move,
    [cue, , dmg0, open] = mv.hits[e.hi];
  const fake = mv.feint && e.hi === 0;
  const last = e.hi === mv.hits.length - 1;
  if (!fake) {
    const ev = poEvading();
    const dmg = dmg0 * PO.edm;
    if (ev && PO_AVOID[cue][ev]) {
      sfx('whiff');
      poNum(ev === 'duck' ? 'DUCKED' : 'SLIPPED', 160, 120, '#7cf0a0');
    } else if (poBlocking() && PO_BLOCK[cue]) {
      const d = Math.max(1, Math.round(dmg * PO_BLOCK[cue]));
      p.hp -= d;
      p.st = Math.max(0, p.st - 10);
      PO.taken += d;
      sfx('click');
      poNum('BLOCK ' + d, 160, 130, '#8ac8ff');
      e.missed = false;
      if (last) return poIdle(0.7);
    } else {
      p.hp -= dmg;
      PO.taken += dmg;
      p.stun = 0.4;
      p.act = null;
      PO.shake = 7;
      PO.flash = 0.18;
      sfx('punch');
      poNum(String(Math.round(dmg)), 160, 130, '#ff6a5a');
      if (mv.blind) PO.blind = mv.blind;
      e.missed = false;
      if (p.hp <= 0) {
        p.hp = 0;
        PO.res = 'lose';
        PO.msg = 'YOU GOT DROPPED';
        PO.msgT = 9;
        return;
      }
      // he doesn't stop mid-combination
      if (!last) return poNext();
      return poIdle(0.8);
    }
  }
  if (!last) return poNext();
  // every real hit missed: he's wide open
  if (open > 0) {
    e.state = 'open';
    e.t = open * (0.85 + PO.speed * 0.25);
    e.openHits = 0;
  } else poIdle(0.6);
}
function poNext() {
  const e = PO.e;
  e.hi++;
  e.state = 'tell';
  e.t = e.move.hits[e.hi][1] * PO.speed;
  e.tellT = e.t;
  sfx('click');
}
function poIdle(mult) {
  const e = PO.e;
  e.state = 'idle';
  e.move = null;
  e.t = PO.ST.gap * PO.speed * (mult || 1) * (0.8 + rnd() * 0.5);
}
function poTick(dt) {
  const p = PO.p,
    e = PO.e;
  PO.shake = Math.max(0, PO.shake - dt * 30);
  PO.flash = Math.max(0, PO.flash - dt);
  PO.blind = Math.max(0, PO.blind - dt);
  for (const n of PO.nums) {
    n.t -= dt;
    n.y -= dt * 22;
  }
  PO.nums = PO.nums.filter((n) => n.t > 0);
  // you
  p.stun = Math.max(0, p.stun - dt);
  p.gas = Math.max(0, p.gas - dt);
  if (p.act) {
    const A = PO_P[p.act];
    p.at += dt;
    if (A.hit && !p.hitDone && p.at >= A.hit) {
      p.hitDone = true;
      poLand(p.act);
      if (PO.res) return;
    }
    if (p.at >= A.t) p.act = null;
  } else if (p.gas <= 0) p.st = Math.min(100, p.st + (poBlocking() ? 7 : 16) * dt);
  const want = p.act === 'left' ? -1 : p.act === 'right' ? 1 : 0;
  p.pos += (want - p.pos) * Math.min(1, dt * 22);
  // him
  e.hitT = Math.max(0, e.hitT - dt);
  e.t -= dt;
  if (e.state === 'idle' && e.t <= 0) {
    if (rnd() < PO.ST.taunt && e.last !== 'taunt') {
      e.state = 'taunt';
      e.t = 0.9;
      e.last = 'taunt';
    } else {
      let i = Math.floor(rnd() * PO.ST.moves.length);
      if (i === e.last) i = (i + 1) % PO.ST.moves.length;
      e.last = i;
      e.move = PO.ST.moves[i];
      e.hi = 0;
      e.state = 'tell';
      e.t = e.move.hits[0][1] * PO.speed;
      e.tellT = e.t;
      sfx('click');
    }
  } else if (e.state === 'tell' && e.t <= 0) poStrike();
  else if (e.state === 'taunt' && e.t <= 0) poIdle(0.5);
  else if (e.state === 'open' && (e.t <= 0 || e.openHits >= 5)) poIdle(0.6);
  else if (e.state === 'down' && e.t <= 0 && !PO.res) {
    e.state = 'rise';
    e.t = 0.6;
    e.hp = Math.round(e.max * 0.5);
    PO.speed *= 0.86;
    PO.msg = "HE'S UP. AND MAD.";
    PO.msgT = 1.3;
  } else if (e.state === 'rise' && e.t <= 0) poIdle(1);
}
function poRun() {
  const rc = clamp(0.35 + 0.15 * (S.gear.shoes || 0), 0, 0.8);
  if (rnd() < rc) {
    PO.res = 'ran';
    PO.msg = 'YOU GOT AWAY';
    PO.msgT = 9;
  } else {
    PO.p.hp = Math.max(0, PO.p.hp - 15);
    poNum('CAUGHT', 160, 130, '#ff6a5a');
    if (PO.p.hp <= 0) {
      PO.res = 'lose';
      PO.msg = 'YOU GOT DROPPED';
      PO.msgT = 9;
    }
  }
}
function poEnd() {
  const B = PO;
  if (!B) return;
  removeEventListener('keydown', B.kd, true);
  removeEventListener('keyup', B.ku, true);
  PO = null;
  $('brw').style.display = 'none';
  modalOpen = false;
  S.stats.brawls = (S.stats.brawls || 0) + 1;
  if (B.res === 'win' && B.p.hp >= B.p.max * 0.8) S.stats.flawless = (S.stats.flawless || 0) + 1;
  if (B.res === 'win' && B.taken === 0) S.stats.untouched = (S.stats.untouched || 0) + 1;
  B.done(B.res);
}
// ----- drawing -----
function poDraw() {
  const B = PO,
    g = B.g,
    W = B.W,
    H = B.H,
    p = B.p,
    e = B.e;
  const R = (x, y, w, h, c) => {
    g.fillStyle = c;
    g.fillRect(Math.round(x), Math.round(y), w, h);
  };
  g.save();
  if (B.shake > 0) g.translate((rnd() - 0.5) * B.shake, (rnd() - 0.5) * B.shake);
  // back alley
  R(0, 0, W, H, '#1a1420');
  for (let y = 0; y < 96; y += 6)
    for (let x = -6; x < W; x += 14)
      R(x + ((y / 6) % 2) * 7, y, 13, 5, (x * 3 + y) % 5 ? '#2c2230' : '#332838');
  R(0, 96, W, H - 96, '#26242c');
  for (let i = 0; i < 9; i++) R(i * 40 - 10 + (i - 4) * 6, 96, 1, 84, '#1e1c24');
  R(0, 96, W, 2, '#15131a');
  R(250, 20, 3, 76, '#3a3a44');
  R(244, 16, 16, 5, '#ffd56a');
  g.fillStyle = 'rgba(255,213,106,.08)';
  g.beginPath();
  g.moveTo(252, 21);
  g.lineTo(200, 130);
  g.lineTo(300, 130);
  g.fill();
  // --- him ---
  const cue = e.state === 'tell' ? e.move.hits[e.hi][0] : null;
  const tp = e.state === 'tell' ? 1 - e.t / e.tellT : 0;
  let ex = 160,
    ey = 134,
    sc = 5,
    rot = 0;
  if (cue === 'L') ex -= 10 * tp;
  if (cue === 'R') ex += 10 * tp;
  if (cue === 'U') ey += 9 * tp;
  if (cue === 'C') {
    sc = 5 - 0.6 * tp;
    ey -= 8 * tp;
  }
  if (cue === 'O' || cue === 'H') ey -= 4 * tp;
  if (e.state === 'open') {
    rot = Math.sin(B.t * 14) * 0.08;
    ey += 3;
  }
  if (e.state === 'taunt') ey += Math.sin(B.t * 18) * 2;
  if (e.hitT > 0) {
    ex += (rnd() - 0.5) * 5;
    ey -= 2;
  }
  const down = e.state === 'down';
  if (down) rot = 1.45;
  if (e.state === 'rise') rot = 1.45 * (e.t / 0.6);
  const spr = charSprite(e.L, 'down', 0);
  g.fillStyle = 'rgba(0,0,0,.35)';
  g.beginPath();
  g.ellipse(160, 137, 36, 7, 0, 0, 7);
  g.fill();
  g.save();
  g.translate(ex, ey + (down ? 4 : 0));
  g.rotate(rot);
  if (e.hitT > 0) g.filter = 'brightness(2.2)';
  const wide = B.style === 'nicky' ? 1.3 : B.style === 'bruiser' ? 1.12 : 1;
  g.drawImage(spr, (-spr.width * sc * wide) / 2, -spr.height * sc, spr.width * sc * wide, spr.height * sc);
  g.filter = 'none';
  g.restore();
  // his fists: the one that's coming pulls back and blinks
  if (!down && e.state !== 'rise') {
    const fy = ey - spr.height * sc * 0.42,
      blink = Math.floor(B.t * 16) % 2 ? '#ffd0a0' : '#ff5a4a';
    let l = [ex - 22, fy],
      r = [ex + 22, fy],
      lc = '#e8b890',
      rc = '#e8b890';
    const guard = e.state === 'idle' || e.state === 'rise';
    if (guard) {
      l = [ex - 12, fy - 8];
      r = [ex + 12, fy - 8];
    }
    if (cue === 'L') ((l = [ex - 34 - 10 * tp, fy - 6 - 8 * tp]), (lc = blink));
    if (cue === 'R') ((r = [ex + 34 + 10 * tp, fy - 6 - 8 * tp]), (rc = blink));
    if (cue === 'J') ((r = [ex + 8, fy + 2 - 10 * tp]), (rc = blink));
    if (cue === 'U') ((r = [ex + 16, fy + 26 + 6 * tp]), (rc = blink));
    if (cue === 'O')
      ((l = [ex - 14, fy - 38 * tp - 14]), (r = [ex + 14, fy - 38 * tp - 14]), (lc = rc = blink));
    if (cue === 'H')
      ((l = [ex - 30 - 22 * tp, fy - 4]), (r = [ex + 30 + 22 * tp, fy - 4]), (lc = rc = blink));
    if (cue === 'C') ((l = [ex - 26, fy + 4]), (r = [ex + 26, fy + 4]), (lc = rc = blink));
    if (e.state === 'open') ((l = [ex - 30, fy + 26]), (r = [ex + 30, fy + 26]));
    if (e.state === 'taunt') ((l = [ex - 34, fy - 26]), (r = [ex + 34, fy - 26]));
    for (const [f, c] of [
      [l, lc],
      [r, rc],
    ]) {
      R(f[0] - 6, f[1] - 6, 12, 12, '#1a1418');
      R(f[0] - 5, f[1] - 5, 10, 10, c);
      R(f[0] - 5, f[1] - 5, 10, 2, 'rgba(255,255,255,.35)');
    }
    if (e.state === 'open') {
      for (let i = 0; i < 3; i++) {
        const a = B.t * 5 + i * 2.1;
        R(ex + Math.cos(a) * 16 - 1, ey - spr.height * sc - 4 + Math.sin(a) * 4, 3, 3, '#ffd56a');
      }
    }
    if (e.state === 'taunt') {
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.font = 'bold 8px monospace';
      g.fillText(B.style === 'nicky' ? 'YAAAWN' : 'COME ON!', ex, ey - spr.height * sc - 6);
    }
    if (e.state === 'tell' && tp < 0.35) {
      g.fillStyle = '#ff5a4a';
      g.textAlign = 'center';
      g.font = 'bold 16px monospace';
      g.fillText('!', ex, ey - spr.height * sc - 4);
    }
  }
  // --- you, from behind ---
  const ps = charSprite(playerLook(), 'up', 0);
  const ducking = p.act === 'duck' && p.at < PO_P.duck.b;
  const px = 160 + p.pos * 54,
    py = 240 + (ducking ? 22 : 0) + (p.stun > 0 ? 4 : 0);
  g.save();
  g.translate(px, py);
  g.rotate(p.pos * 0.16);
  if (p.stun > 0) g.filter = 'brightness(1.8) saturate(.5)';
  g.globalAlpha = 0.94;
  g.drawImage(ps, (-ps.width * 4) / 2, -ps.height * 4, ps.width * 4, ps.height * 4);
  g.globalAlpha = 1;
  g.filter = 'none';
  g.restore();
  // your fists
  {
    const by = py - ps.height * 4 + 22;
    let l = [px - 34, by],
      r = [px + 34, by];
    const blk = poBlocking();
    if (blk) ((l = [px - 12, by - 14]), (r = [px + 12, by - 14]));
    if (p.act === 'jab') {
      const k = Math.sin(Math.min(1, p.at / PO_P.jab.t) * Math.PI);
      l = [px - 34 + (160 - px + 28) * k, by - 62 * k];
    }
    if (p.act === 'hook') {
      const k = Math.sin(Math.min(1, p.at / PO_P.hook.t) * Math.PI);
      r = [px + 34 + (160 - px - 26) * k + 10 * (1 - k), by - 66 * k];
    }
    if (p.act === 'star') {
      const k = Math.min(1, p.at / PO_P.star.hit);
      r = [px + 30 - 22 * k, by + 12 - 96 * k * k];
    }
    const col = p.gas > 0 ? '#b08aff' : '#c8483a';
    for (const f of [l, r]) {
      R(f[0] - 8, f[1] - 8, 16, 16, '#1a1418');
      R(f[0] - 7, f[1] - 7, 14, 14, col);
      R(f[0] - 7, f[1] - 7, 14, 3, 'rgba(255,255,255,.3)');
    }
  }
  g.restore();
  if (B.flash > 0) {
    g.fillStyle = `rgba(255,255,255,${B.flash * 1.6})`;
    g.fillRect(0, 0, W, H);
  }
  if (B.blind > 0) {
    g.fillStyle = `rgba(190,160,100,${Math.min(0.92, B.blind)})`;
    g.fillRect(0, 0, W, H);
  }
  // HUD
  const bar = (x, y, w, v, c) => {
    R(x - 1, y - 1, w + 2, 7, '#0a0810');
    R(x, y, w, 5, '#2a2042');
    R(x, y, Math.max(0, w * v), 5, c);
  };
  bar(8, 8, 110, p.hp / p.max, '#7cf0a0');
  bar(8, 17, 70, p.st / 100, p.gas > 0 ? '#b08aff' : '#4ad6ff');
  bar(W - 118, 8, 110, e.hp / e.max, '#ff6f9a');
  g.textAlign = 'left';
  g.fillStyle = '#fff';
  g.font = 'bold 8px monospace';
  g.fillText('YOU', 8, 34);
  g.fillStyle = '#ffd56a';
  g.fillText('*'.repeat(p.stars), 84, 24);
  g.textAlign = 'right';
  g.fillStyle = '#fff';
  g.fillText(B.en.name.toUpperCase().slice(0, 22), W - 8, 25);
  for (let i = 0; i < e.maxKd; i++) R(W - 14 - i * 8, 28, 6, 4, i < e.maxKd - e.kd ? '#ffd56a' : '#3a2c58');
  for (const n of B.nums) {
    g.textAlign = 'center';
    g.fillStyle = '#0a0810';
    g.fillText(n.txt, n.x + 1, n.y + 1);
    g.fillStyle = n.c;
    g.fillText(n.txt, n.x, n.y);
  }
  g.textAlign = 'center';
  if (B.hints && e.state === 'tell' && !(e.move.feint && e.hi === 0)) {
    g.fillStyle = '#0a0810';
    g.fillRect(70, 164, 180, 12);
    g.fillStyle = '#ffd56a';
    g.fillText(PO_HINT[e.move.hits[e.hi][0]], 160, 174);
  } else if (B.hints && e.state === 'open') {
    g.fillStyle = '#0a0810';
    g.fillRect(90, 164, 140, 12);
    g.fillStyle = '#7cf0a0';
    g.fillText("HE'S OPEN! PUNCH!", 160, 174);
  }
  if (B.msgT > 0) {
    g.font = 'bold 16px monospace';
    g.fillStyle = '#0a0810';
    g.fillText(B.msg, W / 2 + 1, 71);
    g.fillStyle = B.res === 'lose' ? '#ff6a5a' : '#ffd56a';
    g.fillText(B.msg, W / 2, 70);
  }
  if (B.res && B.over > 1.2) {
    g.font = 'bold 8px monospace';
    g.fillStyle = '#fff';
    g.fillText('PRESS ENTER', W / 2, 88);
  }
}
