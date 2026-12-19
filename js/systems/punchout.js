'use strict';
// ---------- FIGHTS: read the tell, dodge the punch, hit where he isn't guarding ----------
// A behind-the-shoulder boxing match used by fight(). Every opponent style has its own moves, and every move has
// a tell and a right answer: dodge left or right, duck, or block. Dodge it and he's open for a counter; block
// and you only take a little. While he's set, his guard sits high or low and moves: punch where it isn't.
// He watches you, too: lean on one dodge and he starts faking it.
// Controls (NES style): A/D or ←/→ dodge, S/↓ tap to duck, hold to block. J left hand (fast), K right hand
// (heavy). Hold W/↑ while punching to go to the head; otherwise it's a body shot. J+K together (or Space) is the
// star punch. Esc runs. Touch: ◀ ▼ ▶ on the left; L and R on the right, top half head, bottom half body.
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
// What a block (holding ↓) keeps out, and the share of the damage that still gets through.
const PO_BLOCK = { L: 0.25, R: 0.25, J: 0.2, O: 0.5 };
const PO_HINT = {
  L: 'DODGE RIGHT OR DUCK',
  R: 'DODGE LEFT OR DUCK',
  J: 'HOLD ↓ TO BLOCK, OR DODGE',
  U: "DODGE! CAN'T BLOCK IT",
  O: 'DODGE TO A SIDE',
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
// How each style holds his guard while he's set: hi = share of the time it sits high (the rest low),
// shift = seconds between moves of the guard. Nicky's belly turns body shots away unless he's open.
const PO_GUARD = {
  swinger: { hi: 0.6, shift: 1.6 },
  slasher: { hi: 0.5, shift: 1.0 },
  bruiser: { hi: 0.5, shift: 1.8 },
  boxer: { hi: 0.55, shift: 0.9 },
  dirty: { hi: 0.4, shift: 1.2 },
  nicky: { hi: 1, shift: 9, belly: 1 },
  pit_lou: { hi: 0.7, shift: 1.7 },
  pit_knuckles: { hi: 0.5, shift: 0.8 },
  pit_hector: { hi: 0.65, shift: 1.3 },
  pit_mama: { hi: 0.45, shift: 1.0 },
  pit_moose: { hi: 0.6, shift: 0.9 },
};
const poGuardFor = (sk) => PO_GUARD[sk] || PO_GUARD[(PO_STYLES[sk] || {}).build] || { hi: 0.5, shift: 1.2 };
// Your moves: t = how long it takes, hit = when a punch lands, a..b = when a dodge is safe, st = stamina.
// jab is the left hand, hook the right.
const PO_P = {
  jab: { t: 0.22, hit: 0.09, dmg: 6, st: 7 },
  hook: { t: 0.42, hit: 0.2, dmg: 12, st: 13 },
  star: { t: 0.62, hit: 0.34, dmg: 34, st: 0 },
  left: { t: 0.44, a: 0.04, b: 0.36, st: 5 },
  right: { t: 0.44, a: 0.04, b: 0.36, st: 5 },
  duck: { t: 0.46, a: 0.04, b: 0.38, st: 5 },
};
// Keys: what each one does in a fight.
const PO_KEYS = {
  a: 'left',
  arrowleft: 'left',
  d: 'right',
  arrowright: 'right',
  s: 'duck',
  arrowdown: 'duck',
  j: 'jab',
  k: 'hook',
  ' ': 'star',
};
const PO_UP = { w: 1, arrowup: 1 };
function brawl(en, c, w, done) {
  const W = 320,
    H = 180;
  let el = $('brw');
  if (!el) {
    el = document.createElement('div');
    el.id = 'brw';
    el.innerHTML =
      '<div class="arcbox"><canvas id="brc"></canvas><div class="pkb pob">' +
      '<div class="pob-d"><button data-k="left" aria-label="Dodge left">◀</button><button data-k="duck" aria-label="Duck, hold to block">▼<small>hold: block</small></button><button data-k="right" aria-label="Dodge right">▶</button></div>' +
      '<button data-k="run" class="porun">Run</button>' +
      '<div class="pob-p"><button data-k="jab" class="pob-h" aria-label="Left hand"><span>HEAD</span><b>L</b><span>BODY</span></button><button data-k="hook" class="pob-h" aria-label="Right hand"><span>HEAD</span><b>R</b><span>BODY</span></button></div>' +
      '</div><div class="arch" id="brh"></div></div>';
    document.body.appendChild(el);
    el.querySelectorAll('.pob button').forEach((b) => {
      const k = b.dataset.k;
      b.onpointerdown = (e) => {
        e.preventDefault();
        if (PO && PO.res && PO.over > 1.2) return poEnd();
        if (!PO) return;
        if (k === 'run') return !PO.res && PO.en.run !== false && poRun();
        if (k === 'duck') {
          PO.p.blockHeld = true;
          return poAct('duck');
        }
        if (k === 'jab' || k === 'hook') {
          // the top half of the button is a head shot, the bottom half a body shot
          const r = b.getBoundingClientRect();
          return poHand(k, e.clientY < r.top + r.height / 2 ? 'head' : 'body');
        }
        poAct(k);
      };
      if (k === 'duck')
        b.onpointerup = b.onpointerleave = b.onpointercancel = () => PO && (PO.p.blockHeld = false);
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
    : `A/D dodge · S duck (hold: block) · J left · K right · hold W: head · J+K star${en.run !== false ? ' · Esc run' : ''}`;
  el.querySelector('.porun').style.display = en.run !== false ? '' : 'none';
  const sk = poStyleFor(en),
    ST = PO_STYLES[sk],
    G = poGuardFor(sk);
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
    parts: [],
    zoom: 0,
    vig: 0,
    over: 0,
    res: null,
    style: sk,
    kind: ST.build || sk,
    venue: en.nick || /pit/.test(sk) ? 'pit' : 'street',
    sub: en.nick || '',
    freeze: 0,
    ST,
    G,
    hints: stt('brawls') < 3,
    speed: 1 - Math.min(0.45, en.diff * 0.5),
    // how readily he catches on to a habit
    adapt: Math.min(0.85, 0.3 + en.diff * 0.6),
    pdm: (0.75 + c * 0.8 + (w.p - 0.5) * 0.1) * (1 + petFx('fight')),
    edm: 0.75 + en.diff * 0.9,
    p: {
      hp: pMax,
      max: pMax,
      st: 100,
      act: null,
      at: 0,
      aim: 'body',
      stun: 0,
      gas: 0,
      stars: 0,
      blockHeld: false,
      upHeld: false,
      hitDone: false,
      pos: 0,
      hist: [],
      press: { jab: -9, hook: -9 },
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
      gz: rnd() < G.hi ? 'high' : 'low',
      gt: G.shift,
      rage: false,
    },
    msg: en.nick ? en.name.toUpperCase() : ST.label,
    msgT: 1.4,
    hits: 0,
    taken: 0,
    reads: 0,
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
    if (PO_UP[k]) PO.p.upHeld = true;
    if (k === 's' || k === 'arrowdown') PO.p.blockHeld = true;
    if (e.repeat) return;
    const a = PO_KEYS[k];
    if (a === 'jab' || a === 'hook') poHand(a);
    else if (a) poAct(a);
  };
  PO.ku = (e) => {
    const k = e.key.toLowerCase();
    if (PO && PO_UP[k]) PO.p.upHeld = false;
    if (PO && (k === 's' || k === 'arrowdown')) PO.p.blockHeld = false;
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
// Holding ↓ blocks, but not in the middle of a punch or while stunned. A duck keeps its guard up too.
const poBlocking = () => PO.p.blockHeld && PO.p.stun <= 0 && (!PO.p.act || PO.p.act === 'duck');
// A punch from the J or K key (or the L / R button). Both hands inside a tenth of a second is the star punch.
function poHand(k, aim) {
  const p = PO && PO.p;
  if (!p) return;
  const other = k === 'jab' ? 'hook' : 'jab';
  p.press[k] = PO.t;
  if (p.stars > 0 && PO.t - p.press[other] < 0.1 && p.act === other && !p.hitDone) {
    p.act = null;
    p.st += PO_P[other].st;
    return poAct('star', aim);
  }
  poAct(k, aim);
}
// A player action: dodge left or right, duck, jab, hook or star punch.
function poAct(k, aim) {
  const p = PO && PO.p;
  if (!p || PO.res || p.act || p.stun > 0 || PO.msgT > 0.6) return;
  const A = PO_P[k];
  if (!A) return;
  const punch = k === 'jab' || k === 'hook' || k === 'star';
  if (punch && p.gas > 0) return (PO.gasFlash = 0.5);
  if (k === 'star') {
    if (p.stars < 1) return;
    p.stars--;
  }
  p.act = k;
  p.at = 0;
  p.hitDone = false;
  p.aim = aim || (p.upHeld ? 'head' : 'body');
  if (k === 'star') p.aim = 'head';
  p.st = Math.max(0, p.st - A.st);
  if (punch) sfx('whiff');
  else {
    // he remembers how you get out of the way
    p.hist.push(k);
    if (p.hist.length > 6) p.hist.shift();
  }
  if (p.st <= 0 && punch) {
    p.gas = 2.2;
    PO.gasFlash = 0.8;
  }
}
// A word that pops up and floats away (only for the moments that matter: dodges, counters, the KO).
const poNum = (txt, x, y, c) => PO.nums.push({ txt, x, y, t: 0.8, c });
function poEvading() {
  const p = PO.p;
  if (!p.act || !PO_P[p.act].b) return null;
  return p.at >= PO_P[p.act].a && p.at <= PO_P[p.act].b ? p.act : null;
}
// Sweat and spit off a hit, or sparks off a guard. x/y in fight pixels (960x540).
function poSpray(x, y, n, col, sp = 1) {
  for (let i = 0; i < n; i++) {
    const a = -Math.PI / 2 + (rnd() - 0.5) * 2.6;
    PO.parts.push({
      x,
      y,
      vx: Math.cos(a) * (120 + rnd() * 260) * sp,
      vy: Math.sin(a) * (120 + rnd() * 240) * sp,
      t: 0.45 + rnd() * 0.3,
      r: 3 + rnd() * 4,
      c: col,
    });
  }
}
// Where your punch lands on screen (fight pixels).
function poAimPoint(aim) {
  const h = PO.hd || { x: 480, y: 160, r: 80, cy: 330 };
  return aim === 'head'
    ? { x: h.x, y: h.y + h.r * 0.2 }
    : { x: h.x + (PO.p.act === 'hook' ? 40 : -40), y: h.cy };
}
// Your punch lands (or doesn't) depending on what he's doing right now, and where you aimed.
function poLand(kind) {
  const e = PO.e,
    p = PO.p,
    A = PO_P[kind],
    aim = p.aim,
    pt = poAimPoint(aim);
  let dmg = A.dmg * PO.pdm * (0.92 + rnd() * 0.16);
  const hit = (d, word, col) => {
    e.hp -= d;
    e.hitT = 0.18;
    e.hitAim = aim;
    PO.hits++;
    PO.shake = kind === 'jab' ? 3 : 7;
    PO.zoom = kind === 'jab' ? 0.012 : kind === 'star' ? 0.05 : 0.028;
    // a beat of stillness on the heavy ones
    if (kind !== 'jab') PO.freeze = kind === 'star' ? 0.1 : 0.055;
    PO.burst = { x: pt.x, y: pt.y, t: 0.22, big: kind !== 'jab', col: '#ffffff' };
    poSpray(pt.x, pt.y, kind === 'jab' ? 4 : 9, aim === 'head' ? '#bfe8ff' : '#fff0d0');
    sfx('punch');
    if (word) poNum(word, 160 + (rnd() - 0.5) * 30, 70, col || '#7cf0a0');
  };
  const guarded = (soft) => {
    p.st = Math.max(0, p.st - 6);
    sfx('click');
    PO.clank = { x: pt.x, y: pt.y, t: 0.2, soft };
    poSpray(pt.x, pt.y, 4, soft ? '#ffe6c0' : '#8ac8ff', 0.6);
    if (p.st <= 0) {
      p.gas = 2.2;
      PO.gasFlash = 0.8;
    }
  };
  if (e.state === 'down' || e.state === 'rise') return;
  if (kind === 'star') {
    hit(dmg, 'STAR!', '#ffd56a');
    PO.flash = 0.25;
    if (e.state !== 'open') {
      e.state = 'open';
      e.t = 0.7;
    }
  } else if (e.state === 'open') {
    // head shots hurt more; body shots keep him open a little longer
    if (aim === 'head') hit(dmg * 1.25);
    else {
      hit(dmg);
      e.t = Math.min(e.t + 0.12, e.openMax || 2);
    }
    e.openHits++;
  } else if (e.state === 'taunt') {
    hit(dmg * 1.2, 'CHEAP SHOT', '#ffd56a');
    p.stars = Math.min(3, p.stars + 1);
    PO.starPop = 0.6;
    e.state = 'open';
    e.t = 0.6;
  } else if (e.state === 'tell' && e.move.star && e.hi === e.move.hits.length - 1 && aim === 'head') {
    // beat him to the punch: it has to be to the head
    hit(dmg * 1.3, 'COUNTER!', '#7cf0a0');
    p.stars = Math.min(3, p.stars + 1);
    PO.starPop = 0.6;
    e.state = 'open';
    e.t = 0.9;
  } else if (e.state === 'idle') {
    if (PO.G.belly && aim === 'body') return guarded(true);
    const zone = aim === 'head' ? 'high' : 'low';
    if (zone !== e.gz) {
      // past the guard: it counts, but a tight guard takes the sting out, and he answers right away
      hit(dmg * 0.55 * (1.15 - PO.ST.guard * 0.7));
      if (rnd() < PO.ST.guard) ((e.gz = zone), (e.gt = PO.G.shift));
      e.t = Math.min(e.t, 0.35 + rnd() * 0.3);
    } else if (rnd() > PO.ST.guard + 0.35) hit(dmg * 0.4);
    else return guarded();
  } else return guarded();
  if (e.hp <= 0) poKnockdown();
  else if (!e.rage && e.hp < e.max * 0.4) {
    // hurt and angry: quicker, and he strings moves together
    e.rage = true;
    PO.speed *= 0.9;
    PO.call = "HE'S HEATED";
    PO.callT = 1.3;
  }
}
function poKnockdown() {
  const e = PO.e;
  e.kd++;
  e.hp = 0;
  e.move = null;
  PO.shake = 12;
  PO.flash = 0.3;
  PO.freeze = 0.22;
  PO.zoom = 0.07;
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
    const ducking = p.act === 'duck' && ev === 'duck';
    if (ev && PO_AVOID[cue][ev]) {
      sfx('whiff');
      poNum('DODGE!', 160, 122, '#7cf0a0');
    } else if ((poBlocking() || ducking) && PO_BLOCK[cue]) {
      const d = Math.max(1, Math.round(dmg * PO_BLOCK[cue]));
      p.hp -= d;
      p.st = Math.max(0, p.st - 10);
      PO.taken += d;
      sfx('click');
      PO.clank = { x: 480, y: 420, t: 0.22 };
      poSpray(480, 420, 6, '#8ac8ff', 0.7);
      PO.shake = 3;
      e.missed = false;
      if (last) return poIdle(0.7);
    } else {
      p.hp -= dmg;
      PO.taken += dmg;
      p.stun = 0.4;
      p.act = null;
      PO.shake = 9;
      PO.flash = 0.12;
      PO.vig = 0.7;
      PO.zoom = -0.02;
      sfx('punch');
      poSpray(480, 470, 8, '#ffd0d0', 0.8);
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
    e.t = e.openMax = open * (0.85 + PO.speed * 0.25);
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
  // heated, he sometimes goes straight into the next one
  if (e.rage && mult !== 0.6 && rnd() < 0.35) e.t = 0.25;
}
// His next move. If you keep getting out of the way the same way, he may set a trap for it.
function poPick() {
  const e = PO.e,
    h = PO.p.hist.slice(-4);
  if (h.length === 4 && h.every((x) => x === h[0]) && rnd() < PO.adapt) {
    PO.p.hist.length = 0;
    PO.reads++;
    PO.call = 'HE READ YOU';
    PO.callT = 1.2;
    const d = 14 + PO.en.diff * 8;
    if (h[0] === 'left')
      return M(
        'read you',
        [
          ['R', 0.42, 0, 0],
          ['L', 0.4, d, 1.1],
        ],
        { feint: 1, read: 1 },
      );
    if (h[0] === 'right')
      return M(
        'read you',
        [
          ['L', 0.42, 0, 0],
          ['R', 0.4, d, 1.1],
        ],
        { feint: 1, read: 1 },
      );
    return M('read you', [['O', 0.6, d + 3, 1.4]], { read: 1 });
  }
  const mv = PO.ST.moves;
  let i = Math.floor(rnd() * mv.length);
  if (i === e.last) i = (i + 1) % mv.length;
  e.last = i;
  return mv[i];
}
function poTick(dt) {
  const p = PO.p,
    e = PO.e;
  PO.shake = Math.max(0, PO.shake - dt * 40);
  PO.flash = Math.max(0, PO.flash - dt);
  PO.blind = Math.max(0, PO.blind - dt);
  PO.vig = Math.max(0, PO.vig - dt * 1.6);
  PO.gasFlash = Math.max(0, (PO.gasFlash || 0) - dt);
  PO.starPop = Math.max(0, (PO.starPop || 0) - dt);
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
  if (e.state === 'idle') {
    // the guard moves between high and low
    e.gt -= dt;
    if (e.gt <= 0) {
      e.gz = rnd() < PO.G.hi ? 'high' : 'low';
      e.gt = PO.G.shift * (0.7 + rnd() * 0.6) * (0.6 + PO.speed * 0.4);
    }
  }
  if (e.state === 'idle' && e.t <= 0) {
    if (rnd() < PO.ST.taunt && e.last !== 'taunt') {
      e.state = 'taunt';
      e.t = 0.9;
      e.last = 'taunt';
    } else {
      e.move = poPick();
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
  // particles
  for (const q of PO.parts) {
    q.t -= dt;
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.vy += 900 * dt;
  }
  PO.parts = PO.parts.filter((q) => q.t > 0);
}
function poRun() {
  const rc = clamp(0.35 + 0.15 * (S.gear.shoes || 0), 0, 0.8);
  if (rnd() < rc) {
    PO.res = 'ran';
    PO.msg = 'YOU GOT AWAY';
    PO.msgT = 9;
  } else {
    PO.p.hp = Math.max(0, PO.p.hp - 15);
    PO.vig = 0.6;
    PO.shake = 6;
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
// ---------- drawing ----------
// The canvas is 960x540. Fighters and effects are drawn in those pixels (js/art/fighter.js); the HUD is laid
// out on a 320x180 grid scaled 3x.
const PO_SCALE = 3;
const PO_PS = 0.74; // you are drawn at this scale, anchored to the bottom middle of the screen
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
// The arena, painted once: the Pit's back room for ladder fights, a wet alley for street fights.
function poBackdrop(g, venue) {
  const W = 960,
    H = 540;
  g.fillStyle = '#0a0612';
  g.fillRect(-40, -40, W + 80, H + 80);
  const sign = (x, y, txt, c, size) => {
    g.save();
    g.font = `900 ${size}px ${PO_FONT || 'system-ui, sans-serif'}`;
    g.shadowColor = c;
    g.shadowBlur = 26;
    g.fillStyle = c;
    g.fillText(txt, x, y);
    g.shadowBlur = 0;
    g.lineWidth = 2;
    g.strokeStyle = '#fff';
    g.globalAlpha = 0.5;
    g.strokeText(txt, x, y);
    g.restore();
  };
  if (venue === 'pit') {
    // brick back wall, a cage of chain link, two neon signs
    g.globalAlpha = 0.22;
    for (let y = 0; y < 330; y += 24)
      for (let x = ((y / 24) % 2) * 32 - 32; x < W; x += 64) {
        g.fillStyle = (x + y) % 3 ? '#3a2030' : '#2a1828';
        g.fillRect(x + 2, y + 2, 60, 20);
      }
    g.globalAlpha = 1;
    sign(46, 140, 'THE PIT', '#ff4fd8', 46);
    sign(712, 168, 'NO REFS', '#3fe0ff', 34);
    g.strokeStyle = 'rgba(160,140,200,0.12)';
    g.lineWidth = 2;
    for (let i = -20; i < 60; i++) {
      g.beginPath();
      g.moveTo(i * 26, 190);
      g.lineTo(i * 26 + 150, 340);
      g.moveTo(i * 26 + 150, 190);
      g.lineTo(i * 26, 340);
      g.stroke();
    }
  } else {
    // alley: fire escape, a dumpster, a liquor sign, a lit window
    g.fillStyle = '#120c1c';
    g.fillRect(0, 0, 220, 360);
    g.fillRect(760, 0, 200, 360);
    g.strokeStyle = '#2a2036';
    g.lineWidth = 5;
    for (const y of [80, 180]) {
      g.strokeRect(20, y, 170, 60);
      for (let x = 30; x < 190; x += 16) {
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 60);
        g.stroke();
      }
    }
    g.fillStyle = 'rgba(255,200,110,0.18)';
    g.fillRect(800, 60, 70, 90);
    g.strokeStyle = '#05030a';
    g.lineWidth = 6;
    g.strokeRect(800, 60, 70, 90);
    sign(240, 120, 'LIQUOR', '#3fe0ff', 40);
    sign(560, 94, 'OPEN 24', '#ff4fd8', 34);
    g.fillStyle = '#1a2a22';
    g.fillRect(790, 250, 170, 110);
    g.strokeStyle = '#05030a';
    g.strokeRect(790, 250, 170, 110);
  }
  // the crowd's back row is drawn every frame; here, the floor and the light
  g.fillStyle = '#14101e';
  g.fillRect(-40, 360, W + 80, 220);
  g.strokeStyle = 'rgba(255,79,216,0.5)';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(-40, 300);
  g.lineTo(W + 40, 300);
  g.stroke();
  g.strokeStyle = 'rgba(63,224,255,0.5)';
  g.beginPath();
  g.moveTo(-40, 332);
  g.lineTo(W + 40, 332);
  g.stroke();
  // puddle reflections of the neon
  g.globalAlpha = 0.18;
  g.fillStyle = '#ff4fd8';
  g.fillRect(80, 420, 180, 6);
  g.fillStyle = '#3fe0ff';
  g.fillRect(660, 450, 220, 6);
  g.globalAlpha = 1;
  const sp = g.createRadialGradient(480, 260, 30, 480, 260, 420);
  sp.addColorStop(0, 'rgba(255,255,255,.10)');
  sp.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = sp;
  g.fillRect(-40, -40, W + 80, H + 80);
}
// His pose: where the body and fists want to be this frame (fight pixels around his waist).
function poPose(B) {
  const e = B.e,
    F = FT_BUILD[B.kind] || FT_BUILD.swinger,
    ht = F.ht;
  const cue = e.state === 'tell' ? e.move.hits[e.hi][0] : null;
  const tp = e.state === 'tell' ? 1 - e.t / e.tellT : 0;
  const bob = Math.sin(B.t * 5) * 5;
  // guard: high covers the chin, low covers the belly
  const hiG = e.gz === 'high';
  const T = {
    lx: hiG ? -58 : -76,
    ly: (hiG ? -ht - 44 : -150) + bob,
    rx: hiG ? 60 : 78,
    ry: (hiG ? -ht - 52 : -140) - bob,
    lean: Math.sin(B.t * 1.7) * 10,
    crouch: hiG ? 0 : 10,
    tilt: 0,
    rot: 0,
    drop: 0,
    sc: 1,
  };
  let gl = 0,
    gr = 0;
  if (cue === 'L') ((T.lx = -200 - 40 * tp), (T.ly = -ht - 70 - 30 * tp), (T.lean = -30 * tp), (gl = 1));
  if (cue === 'R') ((T.rx = 200 + 40 * tp), (T.ry = -ht - 70 - 30 * tp), (T.lean = 30 * tp), (gr = 1));
  if (cue === 'J') ((T.rx = 50), (T.ry = -ht - 20 + 20 * tp), (T.lean = 12), (gr = 1));
  if (cue === 'U')
    ((T.rx = 90),
      (T.ry = -110 + 40 * tp),
      (T.crouch = 34 * tp),
      (T.lean = 18 * tp),
      (T.tilt = 0.12 * tp),
      (gr = 1));
  if (cue === 'O')
    ((T.lx = -70), (T.rx = 70), (T.ly = T.ry = -ht - 230 - 40 * tp), (T.crouch = -14 * tp), (gl = gr = 1));
  if (cue === 'H') ((T.lx = -250 - 50 * tp), (T.rx = 250 + 50 * tp), (T.ly = T.ry = -ht - 20), (gl = gr = 1));
  if (cue === 'C')
    ((T.lx = -120),
      (T.rx = 120),
      (T.ly = T.ry = -190),
      (T.crouch = 26),
      (T.sc = 1 + 0.12 * tp),
      (gl = gr = 1));
  if (e.state === 'open')
    ((T.lx = -160),
      (T.rx = 160),
      (T.ly = -60),
      (T.ry = -70),
      (T.tilt = Math.sin(B.t * 6) * 0.35),
      (T.lean = Math.sin(B.t * 6) * 18),
      (T.crouch = 18));
  if (e.state === 'taunt') {
    if (B.kind === 'nicky') ((T.rx = 70), (T.ry = -ht - 120), (T.lx = -150), (T.ly = -80));
    else ((T.lx = -170), (T.rx = 170), (T.ly = T.ry = -ht - 140 + Math.sin(B.t * 12) * 12));
  }
  if (e.hitT > 0) {
    // snaps back from a head shot, folds over a body shot
    if (e.hitAim === 'head') ((T.tilt = 0.4), (T.crouch = -12), (T.lean = 26));
    else ((T.tilt = -0.15), (T.crouch = 30), (T.lean = -10));
  }
  const down = e.state === 'down';
  if (down) ((T.rot = 1.2), (T.drop = 170), (T.lx = -120), (T.rx = 120), (T.ly = T.ry = -60));
  if (e.state === 'rise') ((T.rot = 1.2 * (e.t / 0.6)), (T.drop = 170 * (e.t / 0.6)));
  return { T, gl, gr, cue, tp, ht };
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
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.save();
  // camera: a little punch-in on big hits, and shake
  B.zoom *= Math.exp(-dt * 9);
  const zm = 1 + (B.zoom || 0);
  g.translate(480, 300);
  g.scale(zm, zm);
  g.translate(-480, -300);
  if (B.shake > 0) g.translate((rnd() - 0.5) * B.shake * 3, (rnd() - 0.5) * B.shake * 3);
  if (!B.bg) {
    B.bg = document.createElement('canvas');
    B.bg.width = 1040;
    B.bg.height = 620;
    const bg = B.bg.getContext('2d');
    bg.translate(40, 40);
    poBackdrop(bg, B.venue);
  }
  g.drawImage(B.bg, -40, -40);
  // neon flicker and the crowd, bobbing
  if (Math.sin(B.t * 13) > 0.96) {
    g.fillStyle = 'rgba(10,6,18,0.25)';
    g.fillRect(0, 0, 960, 200);
  }
  for (let i = 0; i < 26; i++) {
    const x = i * 40 - 20 + ((i * 37) % 17),
      r = 15 + ((i * 7) % 6),
      y = 322 + ((i * 13) % 3) * 9 + Math.sin(B.t * (3 + (i % 4)) + i) * (i % 5 ? 3 : 7);
    g.fillStyle = i % 2 ? '#06040c' : '#0c0816';
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fill();
    g.beginPath();
    g.ellipse(x, y + r * 2.6, r * 1.7, r * 1.9, 0, 0, 7);
    g.fill();
    g.strokeStyle = i % 3 ? 'rgba(255,79,216,0.22)' : 'rgba(63,224,255,0.22)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y, r, i % 3 ? 3.6 : 4.4, i % 3 ? 5.2 : 6.0);
    g.stroke();
    // somebody always has a fist up
    if (i % 4 === 1) {
      g.fillStyle = '#06040c';
      g.beginPath();
      g.arc(x + r * 1.4, y - r * 1.4 - Math.abs(Math.sin(B.t * 6 + i)) * 10, r * 0.55, 0, 7);
      g.fill();
    }
  }
  if (B.venue === 'street') {
    g.strokeStyle = 'rgba(140,190,255,0.16)';
    g.lineWidth = 1.5;
    for (let i = 0; i < 70; i++) {
      const x = (i * 137 + B.t * 60) % 1000,
        y = (i * 97 + B.t * 700) % 560;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x - 6, y + 24);
      g.stroke();
    }
  }
  // --- him ---
  const { T, gl, gr, cue, tp, ht } = poPose(B);
  const Z = B.pz || (B.pz = { ...T });
  const a = 1 - Math.exp(-dt * (e.hitT > 0 ? 30 : 14));
  for (const k in T) Z[k] += (T[k] - Z[k]) * a;
  let bigL = 1,
    bigR = 1,
    lx = Z.lx,
    ly = Z.ly,
    rx = Z.rx,
    ry = Z.ry,
    sc = Z.sc * (B.kind === 'nicky' || B.kind === 'bruiser' ? 0.84 : 0.88);
  if (B.punch) {
    // the fist that was wound up snaps at you
    B.punch.t -= dt;
    const q = Math.sin(Math.min(1, Math.max(0, 1 - B.punch.t / 0.2)) * Math.PI),
      c = B.punch.cue,
      mix = (v, to) => v + (to - v) * q;
    if (c === 'L' || c === 'O' || c === 'H' || c === 'C')
      ((lx = mix(lx, c === 'L' ? 20 : -30)), (ly = mix(ly, -ht + 40)), (bigL = 1 + 1.0 * q));
    if (c !== 'L')
      ((rx = mix(rx, c === 'R' ? -20 : 30)),
        (ry = mix(ry, c === 'U' ? -ht - 60 : -ht + 40)),
        (bigR = 1 + 1.0 * q));
    if (c === 'C') sc += 0.1 * q;
    if (B.punch.t <= 0) B.punch = null;
  }
  const down = e.state === 'down';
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
              ? 'snarl'
              : B.kind === 'nicky'
                ? 'sleepy'
                : 'angry';
  const pulse = 0.6 + 0.4 * Math.sin(B.t * 22);
  const ex = 480,
    ey = 478;
  const hd = drawFighter(g, {
    x: ex + (e.hitT > 0 ? (rnd() - 0.5) * 8 : 0),
    y: ey,
    sc,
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
    rot: Z.rot,
    drop: Z.drop,
    face,
    glowL: gl * pulse,
    glowR: gr * pulse,
    bigL,
    bigR,
    white: e.hitT > 0 ? e.hitT * 4 : 0,
    t: B.t,
  });
  B.hd = { x: hd.headX, y: hd.headY, r: hd.headR, cy: ey - ht * sc * 0.42 };
  if (!down && e.state !== 'rise') {
    if (e.state === 'open')
      for (let i = 0; i < 3; i++) {
        const q = B.t * 5 + i * 2.1;
        ftStar(g, hd.headX + Math.cos(q) * 90, hd.headY - hd.headR * 0.9 + Math.sin(q) * 16, 15, '#ffd56a');
      }
    if (e.state === 'tell' && tp < 0.45) {
      // the flash that says "here it comes"
      const r = 26 + (1 - tp / 0.45) * 10,
        bx = hd.headX + hd.headR * 1.1,
        bY = hd.headY - hd.headR * 0.6;
      g.beginPath();
      for (let i = 0; i < 16; i++) {
        const q = (i / 16) * Math.PI * 2,
          rr = i % 2 ? r * 0.55 : r;
        g.lineTo(bx + Math.cos(q) * rr, bY + Math.sin(q) * rr);
      }
      g.closePath();
      g.fillStyle = '#ff3a5a';
      g.fill();
      g.lineWidth = 5;
      g.strokeStyle = '#120d18';
      g.stroke();
      g.save();
      g.scale(3, 3);
      poText(g, '!', bx / 3, bY / 3 + 4.6, 14, '#fff');
      g.restore();
    }
  }
  // --- you, from behind ---
  const ducking = p.act === 'duck' && p.at < PO_P.duck.b;
  const Y = B.py || (B.py = { x: 0, duck: 0 });
  const pa = 1 - Math.exp(-dt * 22);
  Y.x += (p.pos * 170 - Y.x) * pa;
  Y.duck += ((ducking ? 130 : 0) + (p.stun > 0 ? 30 : 0) - Y.duck) * pa;
  const px = 480 + Y.x,
    sh = 440 + Math.sin(B.t * 4) * 4;
  const toLocal = (pt) => [480 + (pt.x - 480) / PO_PS, 540 + (pt.y - 540) / PO_PS];
  let l = [px - 118, sh - 112 + Y.duck],
    r = [px + 118, sh - 116 + Y.duck],
    sl = 1,
    sr = 1;
  const blocking = poBlocking();
  if (blocking) ((l = [px - 44, sh - 170 + Y.duck]), (r = [px + 44, sh - 174 + Y.duck]), (sl = sr = 1.08));
  if (p.gas > 0 && !p.act) ((l[1] += 50), (r[1] += 50));
  if (p.stun > 0) ((l = [px - 150, sh - 40]), (r = [px + 150, sh - 40]));
  const reach = (from, to, k) => [from[0] + (to[0] - from[0]) * k, from[1] + (to[1] - from[1]) * k];
  if (p.act === 'jab' || p.act === 'hook' || p.act === 'star') {
    const A = PO_P[p.act],
      aimAt = toLocal(poAimPoint(p.aim)),
      // the glove travels most of the way; the hit itself is sold on him
      tgt = [aimAt[0] + (px - aimAt[0]) * 0.22, aimAt[1] + (sh - 120 - aimAt[1]) * 0.3];
    if (p.act === 'jab') {
      const k = Math.sin(Math.min(1, p.at / A.t) * Math.PI);
      l = reach(l, tgt, k);
      sl = 1 - 0.3 * k;
    } else if (p.act === 'hook') {
      const k = Math.sin(Math.min(1, p.at / A.t) * Math.PI);
      r = reach(r, tgt, k);
      r[0] += 120 * Math.sin(k * Math.PI) * (1 - k);
      sr = 1 - 0.3 * k;
    } else {
      const k = Math.min(1, p.at / A.hit),
        back = Math.max(0, 1 - p.at / 0.12);
      r = reach([px + 160, sh - 40 + 60 * back], tgt, k * k);
      sr = 1.3 - 0.65 * k;
    }
  }
  g.save();
  g.translate(480, 540);
  g.scale(PO_PS, PO_PS);
  g.translate(-480, -540);
  if (p.stun > 0) g.filter = 'brightness(1.6) saturate(.6)';
  drawFighterBack(g, {
    x: px,
    y: sh,
    L: playerLook(),
    fem: typeof youF === 'function' && youF(),
    duck: Y.duck,
    lean: p.pos,
    lx: l[0],
    ly: l[1],
    rx: r[0],
    ry: r[1],
    sl,
    sr,
    gl: p.gas > 0 ? '#9a7ae8' : '#d23a3a',
    alpha: 0.96,
  });
  g.filter = 'none';
  g.restore();
  // --- impacts ---
  if (B.burst) {
    B.burst.t -= dt;
    const k = 1 - Math.max(0, B.burst.t) / 0.22,
      R0 = (B.burst.big ? 46 : 28) * (0.4 + k),
      n = B.burst.big ? 12 : 8;
    g.save();
    g.globalAlpha = 1 - k;
    g.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const q = (i / (n * 2)) * Math.PI * 2 + 0.3,
        rr = i % 2 ? R0 * 0.4 : R0 * 1.5;
      g.lineTo(B.burst.x + Math.cos(q) * rr, B.burst.y + Math.sin(q) * rr);
    }
    g.closePath();
    g.fillStyle = '#fff';
    g.fill();
    g.lineWidth = 5;
    g.strokeStyle = '#ffd56a';
    g.stroke();
    g.restore();
    if (B.burst.t <= 0) B.burst = null;
  }
  if (B.clank) {
    B.clank.t -= dt;
    const k = 1 - Math.max(0, B.clank.t) / 0.22;
    g.save();
    g.globalAlpha = 1 - k;
    g.strokeStyle = B.clank.soft ? '#ffe6c0' : '#8ac8ff';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(B.clank.x, B.clank.y, 20 + 50 * k, 0, 7);
    g.stroke();
    g.restore();
    if (B.clank.t <= 0) B.clank = null;
  }
  for (const q of B.parts) {
    g.globalAlpha = Math.min(1, q.t * 3);
    g.fillStyle = q.c;
    g.beginPath();
    g.ellipse(q.x, q.y, q.r, q.r * 1.5, Math.atan2(q.vy, q.vx) + Math.PI / 2, 0, 7);
    g.fill();
  }
  g.globalAlpha = 1;
  g.restore();
  // --- screen washes ---
  if (B.flash > 0) {
    g.fillStyle = `rgba(255,255,255,${B.flash * 1.6})`;
    g.fillRect(0, 0, 960, 540);
  }
  if (B.vig > 0) {
    const v = g.createRadialGradient(480, 270, 180, 480, 270, 560);
    v.addColorStop(0, 'rgba(255,30,60,0)');
    v.addColorStop(1, `rgba(255,30,60,${Math.min(0.6, B.vig)})`);
    g.fillStyle = v;
    g.fillRect(0, 0, 960, 540);
  }
  if (B.blind > 0) {
    g.fillStyle = `rgba(190,160,100,${Math.min(0.92, B.blind)})`;
    g.fillRect(0, 0, 960, 540);
  }
  // --- HUD (320x180 grid) ---
  g.setTransform(PO_SCALE, 0, 0, PO_SCALE, 0, 0);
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
  const gf = B.gasFlash > 0 && Math.sin(B.t * 40) > 0;
  bar(8, 17, 72, 5.5, p.st / 100, p.gas > 0 || gf ? '#b08aff' : '#4ad6ff');
  if (p.gas > 0) poText(g, 'GASSED', 44, 30, 6, '#b08aff');
  bar(W - 120, 7, 112, 8, e.hp / e.max, '#ff6f9a', true);
  poText(g, 'YOU', 9, 32, 7, '#fff', 'left');
  const pop = B.starPop > 0 ? 1 + B.starPop : 1;
  for (let i = 0; i < 3; i++)
    ftStar(g, 90 + i * 11, 20.5, 4.6 * (i === p.stars - 1 ? pop : 1), i < p.stars ? '#ffd56a' : '#2a2042');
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
    poText(g, n.txt, n.x, n.y, 11, n.c);
    g.globalAlpha = 1;
  }
  if (B.callT > 0 && !B.res) {
    g.globalAlpha = Math.min(1, B.callT * 3);
    poText(g, B.call, 62, 50, 9, '#ff6fd8');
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
  const up = TOUCH ? 'TOP HALF' : 'HOLD ↑';
  if (B.hints && e.state === 'tell' && !(e.move.feint && e.hi === 0))
    pill(PO_HINT[e.move.hits[e.hi][0]], '#ffd56a');
  else if (B.hints && e.state === 'open') pill("HE'S OPEN! PUNCH!", '#7cf0a0');
  else if (B.hints && e.state === 'idle' && !B.res && B.msgT <= 0)
    pill(
      PO.G.belly
        ? `BELLY'S NO GOOD. ${up} FOR THE HEAD`
        : e.gz === 'high'
          ? 'GUARD HIGH: GO TO THE BODY'
          : `GUARD LOW: ${up} FOR THE HEAD`,
      '#8ac8ff',
    );
  if (B.msgT > 0) {
    const k = Math.min(1, (B.msgT > 8 ? 9 - B.msgT : 1.4 - B.msgT) * 6 + 0.4);
    poText(g, B.msg, W / 2, 62, 20 * Math.min(1, Math.max(0.6, k)), B.res === 'lose' ? '#ff6a5a' : '#ffd56a');
  }
  if (B.msgT > 0 && !B.res && B.sub && B.t < 1.6) poText(g, B.sub.toUpperCase(), W / 2, 76, 8, '#4ad6ff');
  if (B.res && B.over > 1.2) poText(g, TOUCH ? 'TAP TO GO ON' : 'PRESS ENTER', W / 2, 78, 8, '#fff');
}
