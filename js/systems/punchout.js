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
      '<div class="arcbox"><canvas id="brc"></canvas><div class="pkb pob"><button data-k="left">◀ Slip</button><button data-k="duck">Duck</button><button data-k="right">Slip ▶</button><button data-k="block">Block</button><button data-k="jab">Jab</button><button data-k="hook">Hook</button><button data-k="star">★</button><button data-k="run" class="porun">Run</button></div><div class="arch" id="brh"></div></div>';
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
          if (k === 'run') return PO && !PO.res && PO.en.run !== false && poRun();
          poAct(k);
        };
    });
  }
  const cv = $('brc');
  cv.width = W * PO_SCALE;
  cv.height = H * PO_SCALE;
  el.style.display = 'flex';
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  $('brh').textContent = TOUCH
    ? ''
    : `A/D slip · S duck · W or L block · J jab · K hook · Space star punch${en.run !== false ? ' · Esc run' : ''}`;
  el.querySelector('.porun').style.display = en.run !== false ? '' : 'none';
  const sk = poStyleFor(en),
    ST = PO_STYLES[sk];
  const pMax = 100 + lvl('hustle') * 6,
    eMax = Math.round((60 + en.diff * 150) * ST.hp);
  PO = {
    en,
    done,
    W,
    H,
    g: cv.getContext('2d'),
    t: 0,
    last: performance.now(),
    shake: 0,
    flash: 0,
    blind: 0,
    nums: [],
    over: 0,
    res: null,
    style: sk,
    kind: ST.build || sk,
    sub: en.nick || '',
    freeze: 0,
    ST,
    hints: stt('brawls') < 3,
    speed: 1 - Math.min(0.45, en.diff * 0.5),
    pdm: (0.75 + c * 0.8 + (w.p - 0.5) * 0.1) * (1 + petFx('fight')),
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
    msg: en.nick ? en.name.toUpperCase() : ST.label,
    msgT: 1.4,
    hits: 0,
    taken: 0,
  };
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
    if (PO.callT > 0) PO.callT -= dt;
    if (PO.freeze > 0) PO.freeze -= dt;
    else if (!PO.res && PO.msgT < 0.6) poTick(dt);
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
    // a beat of stillness on the heavy ones, and sparks where it landed
    if (kind !== 'jab') PO.freeze = kind === 'star' ? 0.09 : 0.05;
    PO.burst = { x: 160 + (kind === 'jab' ? -6 : 8), t: 0.22, big: kind !== 'jab' };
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
  PO.freeze = 0.2;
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
    PO.punch = { cue, t: 0.2 };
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
      if (e.move.sig) {
        PO.call = e.move.name.toUpperCase() + '!';
        PO.callT = 1.3;
      }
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
// ---------- drawing ----------
// Logical screen is 320x180, drawn at 3x with smooth vector art (js/art/fighter.js).
const PO_SCALE = 3;
let PO_FONT = '';
function poText(g, txt, x, y, size, col, align = 'center', ink = '#0a0810') {
  if (!PO_FONT)
    PO_FONT =
      (getComputedStyle(document.body).getPropertyValue('--ui') || '').trim() || 'system-ui, sans-serif';
  g.font = `900 ${size}px ${PO_FONT}`;
  g.textAlign = align;
  g.lineJoin = 'round';
  g.lineWidth = Math.max(1.6, size * 0.28);
  g.strokeStyle = ink;
  g.strokeText(txt, x, y);
  g.fillStyle = col;
  g.fillText(txt, x, y);
}
function poBackdrop(g, B, W, H) {
  const wall = g.createLinearGradient(0, 0, 0, 104);
  wall.addColorStop(0, '#1b1430');
  wall.addColorStop(1, '#2c2040');
  g.fillStyle = wall;
  g.fillRect(-10, -10, W + 20, 114);
  g.strokeStyle = 'rgba(0,0,0,.22)';
  g.lineWidth = 0.8;
  for (let y = 6; y < 100; y += 9) {
    g.beginPath();
    g.moveTo(-10, y);
    g.lineTo(W + 10, y);
    for (let x = ((y / 9) % 2) * 11 - 10; x < W + 10; x += 22) {
      g.moveTo(x, y);
      g.lineTo(x, y + 9);
    }
    g.stroke();
  }
  // lit windows and a neon sign
  for (const [x, y, c] of [
    [26, 22, '#ffd56a'],
    [58, 22, '#4ad6ff'],
    [268, 30, '#ff6fd8'],
  ]) {
    g.fillStyle = c;
    g.globalAlpha = 0.16 + 0.05 * Math.sin(B.t * 3 + x);
    g.fillRect(x, y, 20, 26);
    g.globalAlpha = 1;
    g.strokeStyle = '#0d0a16';
    g.lineWidth = 2;
    g.strokeRect(x, y, 20, 26);
  }
  // the crowd: heads along the back, bobbing
  for (let i = 0; i < 22; i++) {
    const x = i * 15.5 - 4 + (i % 3) * 2,
      y = 96 + (i % 2) * 4 + Math.sin(B.t * (3 + (i % 4)) + i) * 1.2;
    g.fillStyle = i % 2 ? '#120d1e' : '#181126';
    g.beginPath();
    g.arc(x, y, 7.5, 0, 7);
    g.fill();
    g.fillRect(x - 10, y + 5, 20, 14);
  }
  const fl = g.createLinearGradient(0, 104, 0, H);
  fl.addColorStop(0, '#221a30');
  fl.addColorStop(1, '#3a2e4c');
  g.fillStyle = fl;
  g.fillRect(-10, 104, W + 20, H - 94);
  g.strokeStyle = 'rgba(0,0,0,.18)';
  g.lineWidth = 1;
  for (let i = -6; i <= 6; i++) {
    g.beginPath();
    g.moveTo(160 + i * 16, 104);
    g.lineTo(160 + i * 62, H + 10);
    g.stroke();
  }
  const sp = g.createRadialGradient(160, 138, 4, 160, 138, 120);
  sp.addColorStop(0, 'rgba(255,225,150,.26)');
  sp.addColorStop(1, 'rgba(255,225,150,0)');
  g.fillStyle = sp;
  g.fillRect(0, 60, W, H - 60);
  const lamp = g.createLinearGradient(0, 0, 0, 140);
  lamp.addColorStop(0, 'rgba(255,225,150,.2)');
  lamp.addColorStop(1, 'rgba(255,225,150,0)');
  g.fillStyle = lamp;
  g.beginPath();
  g.moveTo(148, -10);
  g.lineTo(172, -10);
  g.lineTo(236, 140);
  g.lineTo(84, 140);
  g.fill();
}
function poDraw() {
  const B = PO,
    g = B.g,
    W = B.W,
    H = B.H,
    p = B.p,
    e = B.e;
  const now = performance.now(),
    dt = Math.min(0.05, (now - (B.drawT || now)) / 1000);
  B.drawT = now;
  g.setTransform(PO_SCALE, 0, 0, PO_SCALE, 0, 0);
  g.save();
  if (B.shake > 0) g.translate((rnd() - 0.5) * B.shake, (rnd() - 0.5) * B.shake);
  // the backdrop never changes, so paint it once and reuse it
  if (!B.bg) {
    B.bg = document.createElement('canvas');
    B.bg.width = (W + 20) * PO_SCALE;
    B.bg.height = (H + 20) * PO_SCALE;
    const bg = B.bg.getContext('2d');
    bg.setTransform(PO_SCALE, 0, 0, PO_SCALE, 10 * PO_SCALE, 10 * PO_SCALE);
    poBackdrop(bg, { t: 0 }, W, H);
  }
  g.drawImage(B.bg, -10, -10, W + 20, H + 20);
  for (let i = 0; i < 22; i++) {
    const x = i * 15.5 - 4 + (i % 3) * 2,
      y = 96 + (i % 2) * 4 + Math.sin(B.t * (3 + (i % 4)) + i) * 1.2;
    g.fillStyle = i % 2 ? '#120d1e' : '#181126';
    g.beginPath();
    g.arc(x, y, 7.5, 0, 7);
    g.fill();
  }
  // --- him: where his body and fists want to be ---
  const cue = e.state === 'tell' ? e.move.hits[e.hi][0] : null;
  const tp = e.state === 'tell' ? 1 - e.t / e.tellT : 0;
  const bob = Math.sin(B.t * 5) * 1.5;
  const T = {
    lx: -13,
    ly: -17 + bob,
    rx: 13,
    ry: -17 - bob,
    lean: Math.sin(B.t * 1.7) * 3,
    crouch: 0,
    tilt: 0,
    sc: 1,
    rot: 0,
    drop: 0,
  };
  let gl = 0,
    gr = 0;
  if (cue === 'L') ((T.lx = -42 - 10 * tp), (T.ly = -20 - 10 * tp), (T.lean = -9 * tp), (gl = 1));
  if (cue === 'R') ((T.rx = 42 + 10 * tp), (T.ry = -20 - 10 * tp), (T.lean = 9 * tp), (gr = 1));
  if (cue === 'J') ((T.rx = 16), (T.ry = -6 - 5 * tp), (T.lean = 3), (gr = 1));
  if (cue === 'U') ((T.rx = 22), (T.ry = 16 + 8 * tp), (T.crouch = 9 * tp), (T.lean = 5 * tp), (gr = 1));
  if (cue === 'O')
    ((T.lx = -15), (T.rx = 15), (T.ly = T.ry = -52 - 12 * tp), (T.crouch = -4 * tp), (gl = gr = 1));
  if (cue === 'H') ((T.lx = -48 - 16 * tp), (T.rx = 48 + 16 * tp), (T.ly = T.ry = -12), (gl = gr = 1));
  if (cue === 'C')
    ((T.lx = -32), (T.rx = 32), (T.ly = T.ry = 2), (T.crouch = 6), (T.sc = 1 + 0.14 * tp), (gl = gr = 1));
  if (e.state === 'open')
    ((T.lx = -36),
      (T.rx = 36),
      (T.ly = T.ry = 20),
      (T.tilt = Math.sin(B.t * 6) * 0.5),
      (T.lean = Math.sin(B.t * 6) * 5),
      (T.crouch = 5));
  if (e.state === 'taunt') {
    if (B.kind === 'nicky') ((T.rx = 20), (T.ry = -30), (T.lx = -40), (T.ly = 14));
    else ((T.lx = -40), (T.rx = 40), (T.ly = T.ry = -36 + Math.sin(B.t * 12) * 3));
  }
  if (e.hitT > 0) ((T.tilt = 0.5), (T.crouch = -3), (T.lean = 6));
  const down = e.state === 'down';
  if (down) ((T.rot = 1.25), (T.drop = 40), (T.lx = -30), (T.rx = 30), (T.ly = T.ry = 20));
  if (e.state === 'rise') ((T.rot = 1.25 * (e.t / 0.6)), (T.drop = 40 * (e.t / 0.6)));
  const Z = B.pz || (B.pz = { ...T });
  const a = 1 - Math.exp(-dt * (e.hitT > 0 ? 30 : 15));
  for (const k in T) Z[k] += (T[k] - Z[k]) * a;
  // the punch itself: the fist that was wound up snaps toward you
  let bigL = 1,
    bigR = 1,
    lx = Z.lx,
    ly = Z.ly,
    rx = Z.rx,
    ry = Z.ry,
    sc = Z.sc * (B.kind === 'nicky' ? 1.14 : B.kind === 'bruiser' ? 1.24 : 1.36);
  if (B.punch) {
    B.punch.t -= dt;
    const q = Math.sin(Math.min(1, Math.max(0, 1 - B.punch.t / 0.2)) * Math.PI),
      c = B.punch.cue,
      mix = (v, to) => v + (to - v) * q;
    if (c === 'L' || c === 'O' || c === 'H' || c === 'C')
      ((lx = mix(lx, c === 'L' ? 8 : -9)), (ly = mix(ly, 6)), (bigL = 1 + 1.1 * q));
    if (c !== 'L')
      ((rx = mix(rx, c === 'R' ? -8 : 9)), (ry = mix(ry, c === 'U' ? -12 : 6)), (bigR = 1 + 1.1 * q));
    if (c === 'C') sc += 0.12 * q;
    if (B.punch.t <= 0) B.punch = null;
  }
  const ex = 160,
    ey = 133 + Z.drop;
  const face =
    down || e.state === 'rise'
      ? 'ko'
      : e.hitT > 0
        ? 'hurt'
        : e.state === 'open'
          ? 'dizzy'
          : e.state === 'taunt'
            ? B.kind === 'nicky'
              ? 'yawn'
              : 'grin'
            : cue
              ? 'angry'
              : B.kind === 'nicky'
                ? 'sleepy'
                : 'idle';
  const pulse = 0.65 + 0.35 * Math.sin(B.t * 22);
  drawFighter(g, {
    x: ex + (e.hitT > 0 ? (rnd() - 0.5) * 3 : 0),
    y: ey,
    L: e.L,
    kind: B.kind,
    hurt: e.hp / e.max < 0.34 || e.kd > 1 ? 2 : e.hp / e.max < 0.67 || e.kd ? 1 : 0,
    lx,
    ly,
    rx,
    ry,
    lean: Z.lean,
    crouch: Z.crouch,
    tilt: Z.tilt,
    sc,
    rot: Z.rot,
    face,
    glowL: gl * pulse,
    glowR: gr * pulse,
    bigL,
    bigR,
    white: e.hitT > 0 ? e.hitT * 4 : 0,
    t: B.t,
  });
  const headY = ey - 54 * sc - (FT_BUILD[B.kind] || FT_BUILD.swinger).hr * 2.3 * sc;
  if (!down && e.state !== 'rise') {
    if (e.state === 'open')
      for (let i = 0; i < 3; i++) {
        const q = B.t * 5 + i * 2.1;
        ftStar(g, ex + Z.lean * sc + Math.cos(q) * 26, headY + 2 + Math.sin(q) * 5, 5, '#ffd56a');
      }
    if (e.state === 'taunt')
      poText(g, B.kind === 'nicky' ? 'YAAAWN' : 'COME ON!', ex, Math.max(46, headY - 3), 9, '#fff');
    if (e.state === 'tell' && tp < 0.45) {
      const r = 8 + (1 - tp / 0.45) * 3,
        bx = ex + Z.lean * sc + 30 * sc,
        bY = headY + 10;
      g.beginPath();
      g.arc(bx, bY, r, 0, 7);
      g.fillStyle = '#ff4a3a';
      g.fill();
      g.lineWidth = 1.6;
      g.strokeStyle = '#0a0810';
      g.stroke();
      poText(g, '!', bx, bY + 4.6, 13, '#fff');
    }
  }
  if (B.burst) {
    B.burst.t -= dt;
    const k = 1 - Math.max(0, B.burst.t) / 0.22,
      bx = B.burst.x + Z.lean * sc,
      bY = headY + 34,
      R0 = (B.burst.big ? 12 : 7) * (0.4 + k),
      n = B.burst.big ? 10 : 7;
    g.save();
    g.globalAlpha = 1 - k;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const q = (i / (n * 2)) * Math.PI * 2 + 0.3,
        rr = i % 2 ? R0 * 0.45 : R0 * 1.5;
      g.lineTo(bx + Math.cos(q) * rr, bY + Math.sin(q) * rr);
    }
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = '#ffd56a';
    g.stroke();
    g.restore();
    if (B.burst.t <= 0) B.burst = null;
  }
  if (B.callT > 0 && !B.res) {
    g.globalAlpha = Math.min(1, B.callT * 3);
    poText(g, B.call, 66, 50, 9, '#ff6fd8');
    g.globalAlpha = 1;
  }
  // --- you, from behind ---
  const ducking = p.act === 'duck' && p.at < PO_P.duck.b;
  const Y = B.py || (B.py = { x: 160, duck: 0 });
  const pa = 1 - Math.exp(-dt * 22);
  Y.x += (160 + p.pos * 54 - Y.x) * pa;
  Y.duck += ((ducking ? 24 : 0) + (p.stun > 0 ? 5 : 0) - Y.duck) * pa;
  const px = Y.x,
    by = 163 + Y.duck + Math.sin(B.t * 4) * 1.2;
  let l = [px - 32, by],
    r = [px + 32, by],
    sl = 1,
    sr = 1;
  if (poBlocking()) ((l = [px - 11, by - 20]), (r = [px + 11, by - 20]));
  if (p.stun > 0) ((l = [px - 36, by + 12]), (r = [px + 36, by + 12]));
  const reach = (from, to, k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
  if (p.act === 'jab') {
    const k = Math.sin(Math.min(1, p.at / PO_P.jab.t) * Math.PI);
    l = reach(l, [153, headY + 36], k);
    sl = 1 - 0.18 * k;
  }
  if (p.act === 'hook') {
    const k = Math.sin(Math.min(1, p.at / PO_P.hook.t) * Math.PI);
    r = reach(r, [170, headY + 40], k);
    r[0] += 16 * Math.sin(k * Math.PI) * (1 - k);
    sr = 1 - 0.15 * k;
  }
  if (p.act === 'star') {
    const k = Math.min(1, p.at / PO_P.star.hit);
    r = reach([px + 24, by + 16], [162, headY + 40], k * k);
    sr = 1.35 - 0.4 * k;
  }
  if (p.stun > 0) g.filter = 'brightness(1.5) saturate(.6)';
  drawFighterBack(g, {
    x: px,
    y: 203 + Y.duck,
    L: playerLook(),
    duck: 0,
    lean: p.pos,
    lx: l[0],
    ly: l[1],
    rx: r[0],
    ry: r[1],
    sl,
    sr,
    gl: p.gas > 0 ? '#9a7ae8' : '#d23a3a',
  });
  g.filter = 'none';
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
  const bar = (x, y, w, h, v, c, flip) => {
    g.beginPath();
    g.roundRect(x, y, w, h, h / 2);
    g.fillStyle = '#0a0810';
    g.fill();
    const fw = Math.max(0, (w - 2) * Math.min(1, v));
    if (fw > 0.5) {
      g.beginPath();
      g.roundRect(flip ? x + w - 1 - fw : x + 1, y + 1, fw, h - 2, (h - 2) / 2);
      g.fillStyle = c;
      g.fill();
      g.fillStyle = 'rgba(255,255,255,.28)';
      g.fillRect(flip ? x + w - 1 - fw + 2 : x + 3, y + 1.6, Math.max(0, fw - 5), 1.2);
    }
    g.lineWidth = 1;
    g.strokeStyle = '#4a3a6e';
    g.beginPath();
    g.roundRect(x, y, w, h, h / 2);
    g.stroke();
  };
  bar(8, 7, 112, 8, p.hp / p.max, '#7cf0a0');
  bar(8, 17, 72, 5.5, p.st / 100, p.gas > 0 ? '#b08aff' : '#4ad6ff');
  bar(W - 120, 7, 112, 8, e.hp / e.max, '#ff6f9a', true);
  poText(g, 'YOU', 9, 32, 7, '#fff', 'left');
  for (let i = 0; i < 3; i++) ftStar(g, 90 + i * 11, 20.5, 4.6, i < p.stars ? '#ffd56a' : '#2a2042');
  poText(g, B.en.name.toUpperCase().slice(0, 22), W - 9, 25, 7, '#fff', 'right');
  for (let i = 0; i < e.maxKd; i++) {
    g.beginPath();
    g.arc(W - 12 - i * 9, 31.5, 3, 0, 7);
    g.fillStyle = i < e.maxKd - e.kd ? '#ffd56a' : '#2a2042';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#0a0810';
    g.stroke();
  }
  for (const n of B.nums) {
    g.globalAlpha = Math.min(1, n.t * 3);
    poText(g, n.txt, n.x, n.y, 10, n.c);
    g.globalAlpha = 1;
  }
  const pill = (txt, col) => {
    g.font = `900 8px ${PO_FONT}`;
    const w = g.measureText(txt).width + 18;
    g.beginPath();
    g.roundRect(160 - w / 2, 163, w, 13, 6.5);
    g.fillStyle = 'rgba(10,8,16,.88)';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = col;
    g.stroke();
    g.textAlign = 'center';
    g.fillStyle = col;
    g.fillText(txt, 160, 172.4);
  };
  if (B.hints && e.state === 'tell' && !(e.move.feint && e.hi === 0))
    pill(PO_HINT[e.move.hits[e.hi][0]], '#ffd56a');
  else if (B.hints && e.state === 'open') pill("HE'S OPEN! PUNCH!", '#7cf0a0');
  if (B.msgT > 0) {
    const k = Math.min(1, (B.msgT > 8 ? 9 - B.msgT : 1.4 - B.msgT) * 6 + 0.4);
    poText(g, B.msg, W / 2, 62, 20 * Math.min(1, Math.max(0.6, k)), B.res === 'lose' ? '#ff6a5a' : '#ffd56a');
  }
  if (B.msgT > 0 && !B.res && B.sub && B.t < 1.6) poText(g, B.sub.toUpperCase(), W / 2, 76, 8, '#4ad6ff');
  if (B.res && B.over > 1.2) poText(g, 'PRESS ENTER', W / 2, 78, 8, '#fff');
}
