'use strict';
// ---------- BUYER TYPES ----------
// Every buyer haggles their own way, like the fighters in a fight. speed: how fast the needle
// sweeps (share of the ring a second), zone: size of the green arc, pat: misses they put up with
// before they lose patience, mul: how much of the full haggle bonus three clean hits earn.
const BUYER_TYPES = {
  easy: {
    name: 'Easygoing',
    col: '#2f7a2a',
    speed: 1.0,
    zone: 0.1,
    pat: 2,
    mul: 1,
    tell: 'Relaxed. In no hurry.',
    open: ['Forty, final. Maybe.', "Let's keep it simple.", "Whatever's fair, man."],
    hit: ['Alright, alright.', 'You drive a hard bargain.', 'Fine. Fine.'],
    miss: ['Nah.', "Don't push it.", 'Come on.'],
  },
  jitter: {
    name: 'Jittery',
    col: '#a8307a',
    speed: 1.45,
    zone: 0.12,
    pat: 2,
    mul: 1.2,
    tell: 'Sweating. Eyes on the street. Needs it now.',
    open: ['Quick, quick, name it.', "C'mon, I ain't got all day.", 'Just hurry up.'],
    hit: ['Yeah yeah, okay!', 'Whatever, fine!', 'Just give it here!'],
    miss: ['Huh? Too slow!', 'Forget it, come on!', 'You wasting my time.'],
  },
  cheap: {
    name: 'Cheapskate',
    col: '#1f6f8f',
    speed: 0.95,
    zone: 0.075,
    pat: 3,
    mul: 0.8,
    tell: 'Counting coins. Fights for every dollar.',
    open: ["That's already steep.", 'I know what this goes for.', "Don't rob me."],
    hit: ['Ugh. Okay.', 'That hurts.', "You're killing me."],
    miss: ['Ha. No.', 'Not a chance.', 'Try again.'],
  },
  tough: {
    name: 'Hard-nosed',
    col: '#b4322a',
    speed: 1.3,
    zone: 0.075,
    pat: 1,
    mul: 1.5,
    tell: 'Arms crossed. One wrong word and they walk.',
    open: ['Make it quick.', "I don't haggle twice.", 'Talk.'],
    hit: ['...Go on.', 'Hm.', 'Fine.'],
    miss: ['We done here?', 'Wrong answer.', 'Watch it.'],
  },
};
// Stable per buyer: a regular is always the same type; a street buyer gets one when first met.
function buyerType(n) {
  if (n.bt && BUYER_TYPES[n.bt]) return BUYER_TYPES[n.bt];
  let k;
  if (n.reg) {
    const h = [...String(n.reg)].reduce((a, c) => a + c.charCodeAt(0), 0);
    k = ['easy', 'cheap', 'easy', 'tough', 'jitter'][h % 5];
  } else {
    const r = rnd('haggle'),
      hard = String(n.want).startsWith('hd_');
    k = hard
      ? r < 0.5
        ? 'jitter'
        : r < 0.75
          ? 'tough'
          : 'easy'
      : r < 0.4
        ? 'easy'
        : r < 0.65
          ? 'cheap'
          : r < 0.85
            ? 'jitter'
            : 'tough';
  }
  n.bt = k;
  return BUYER_TYPES[k];
}
// full bonus three clean hits earn from this buyer, e.g. 0.29 for +29%
const haggleTop = (bt) => (0.25 + 0.02 * lvl('hustle')) * bt.mul;
// ---------- HAGGLE ----------
// A needle sweeps around the price tag. Hit it in the green arc to raise the price: three hits
// lands the full bonus, or take what you've climbed so far. Miss too often and they lose patience
// and want a discount, losing anything you'd climbed.
let hagKH = null;
function haggle(n, base) {
  const bt = buyerType(n),
    top = haggleTop(bt),
    HITS = 3;
  const zone0 = bt.zone + 0.012 * lvl('hustle');
  let zone = zone0,
    speed = bt.speed,
    ang = rnd('haggle'),
    zc = 0.3 + rnd('haggle') * 0.4,
    hits = 0,
    miss = 0,
    over = false,
    flash = 0,
    fcol = '',
    lastT = performance.now();
  const line = (a) => a[Math.floor(rnd('haggle') * a.length)];
  const mult = () => 1 + (top * hits) / HITS;
  const priceNow = () => Math.round(base * mult());
  const pips = (on, n, cls) =>
    Array.from({ length: n }, (_, i) => `<i class="${i < on ? cls : ''}"></i>`).join('');
  openModal(
    'Haggle',
    `<div class="hg">
      <div class="hg-say" id="hgSay">"${line(bt.open)}"</div>
      <canvas id="hgC" width="240" height="240"></canvas>
      <div class="hg-info">
      <div class="hg-row"><span>Hits <span class="hg-p" id="hgH">${pips(0, HITS, 'on')}</span></span>
      <span>Patience <span class="hg-p" id="hgP">${pips(bt.pat, bt.pat, 'pat')}</span></span></div>
      <p class="k" style="text-align:center;margin:6px 0 0">${TOUCH ? 'Tap <b>Push</b> or the ring' : '<kbd>E</kbd> or <kbd>Space</kbd>'} when the needle is in the green. Up to <b style="color:var(--green)">+${Math.round(top * 100)}%</b>.</p>
      </div>
    </div>`,
    [
      { l: 'Push', f: () => press() },
      { l: 'Take it', f: () => finish('take') },
      { l: 'Back off', f: () => finish('abort') },
    ],
  );
  $('modal').classList.add('hgm');
  lockModal = true;
  const takeBtn = () => $('foot').querySelectorAll('button')[1];
  const sync = () => {
    const tb = takeBtn();
    if (tb) {
      tb.disabled = hits < 1;
      tb.textContent = (TOUCH ? '' : '2. ') + (hits ? `Take ${fmt(priceNow())}` : 'Take it');
    }
    const h = $('hgH'),
      p = $('hgP');
    if (h) h.innerHTML = pips(hits, HITS, 'on');
    if (p) p.innerHTML = pips(bt.pat - miss, bt.pat, 'pat');
  };
  sync();
  const say = (t) => {
    const s = $('hgSay');
    if (s) s.textContent = '"' + t + '"';
  };
  const cv = $('hgC');
  cv.onclick = () => press();
  if (TOUCH) {
    const fire = (e) => {
      e.preventDefault();
      press();
    };
    const pb = $('foot').querySelector('button');
    cv.onclick = pb.onclick = null;
    cv.onpointerdown = pb.onpointerdown = fire;
  }
  // distance round the ring, 0..0.5
  const dist = (a, b) => {
    const d = Math.abs((((a - b) % 1) + 1) % 1);
    return Math.min(d, 1 - d);
  };
  function press() {
    if (over) return;
    if (dist(ang, zc) <= zone / 2 + 0.008) {
      hits++;
      sfx('cash');
      flash = 1;
      fcol = '#5fbf4a';
      speed *= 1.08;
      zone = Math.max(0.05, zone * 0.92);
      zc = (zc + 0.3 + rnd('haggle') * 0.4) % 1;
      say(line(bt.hit));
      sync();
      if (hits >= HITS) setTimeout(() => finish('win'), 260);
    } else {
      miss++;
      sfx('click');
      flash = 1;
      fcol = '#e24b4a';
      say(line(bt.miss));
      sync();
      const b = $('box');
      if (b) {
        b.classList.remove('hg-shake');
        void b.offsetWidth;
        b.classList.add('hg-shake');
      }
      if (miss >= bt.pat) setTimeout(() => finish('lose'), 300);
    }
  }
  function finish(how) {
    if (over) return;
    if (how === 'take' && hits < 1) return;
    over = true;
    removeEventListener('keydown', hagKH, true);
    hagKH = null;
    lockModal = false;
    $('modal').classList.remove('hgm');
    if (how === 'abort') {
      buyerMenu(n);
      return;
    }
    if (how === 'lose') {
      n.hag = 0.9;
      toast(`${bt.name} buyer's done with you. Now they want 10% off.`, 'bad');
    } else {
      n.hag = mult();
      S.stats.haggles = (S.stats.haggles || 0) + 1;
      gainXP('hustle', 2 + hits * 2);
      toast(
        how === 'win'
          ? `Clean sweep. They pay up: +${Math.round((n.hag - 1) * 100)}%.`
          : `You take the win: +${Math.round((n.hag - 1) * 100)}%.`,
        'good',
      );
      if (how === 'win') sfx('rare');
    }
    buyerMenu(n);
  }
  hagKH = (e) => {
    const k = e.key.toLowerCase();
    if (k === 'e' || k === ' ' || k === '1') {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (!e.repeat) press();
    } else if (k === '2') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish('take');
    } else if (k === 'escape' || k === '3') {
      e.preventDefault();
      e.stopImmediatePropagation();
      finish('abort');
    }
  };
  addEventListener('keydown', hagKH, true);
  // for the tests: is the needle well inside the green right now?
  window.__hgIn = () => !over && dist(ang, zc) <= zone * 0.2;
  const g = cv.getContext('2d'),
    TAU = Math.PI * 2,
    R = 96,
    C = 120;
  (function tick(t) {
    if (over || !$('hgC')) return;
    const dt = Math.min(0.05, (t - lastT) / 1000);
    lastT = t;
    ang = (ang + speed * dt) % 1;
    flash = Math.max(0, flash - dt * 3);
    const a0 = (x) => x * TAU - Math.PI / 2;
    g.clearRect(0, 0, 240, 240);
    // track
    g.lineCap = 'butt';
    g.lineWidth = 18;
    g.strokeStyle = '#4a2812';
    g.beginPath();
    g.arc(C, C, R, 0, TAU);
    g.stroke();
    // green arc
    g.strokeStyle = '#2f7a2a';
    g.beginPath();
    g.arc(C, C, R, a0(zc - zone / 2), a0(zc + zone / 2));
    g.stroke();
    g.lineWidth = 2;
    g.strokeStyle = '#9fd18a';
    g.beginPath();
    g.arc(C, C, R + 10, a0(zc - zone / 2), a0(zc + zone / 2));
    g.stroke();
    // flash ring
    if (flash > 0) {
      g.globalAlpha = flash;
      g.lineWidth = 6;
      g.strokeStyle = fcol;
      g.beginPath();
      g.arc(C, C, R + 14, 0, TAU);
      g.stroke();
      g.globalAlpha = 1;
    }
    // price tag
    g.fillStyle = '#f6e5bf';
    g.beginPath();
    g.arc(C, C, R - 18, 0, TAU);
    g.fill();
    g.lineWidth = 3;
    g.strokeStyle = '#7a4522';
    g.stroke();
    const pulse = 1 + flash * 0.15;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#b5601c';
    g.font = `800 ${Math.round(34 * pulse)}px Nunito, sans-serif`;
    g.fillText(fmt(priceNow()), C, C - 6);
    g.fillStyle = '#77502c';
    g.font = '700 13px Nunito, sans-serif';
    g.fillText(hits ? `+${Math.round((mult() - 1) * 100)}%` : 'their offer', C, C + 22);
    // needle
    const na = a0(ang);
    g.lineCap = 'round';
    g.lineWidth = 5;
    g.strokeStyle = '#fff3d8';
    g.beginPath();
    g.moveTo(C + Math.cos(na) * (R - 14), C + Math.sin(na) * (R - 14));
    g.lineTo(C + Math.cos(na) * (R + 12), C + Math.sin(na) * (R + 12));
    g.stroke();
    requestAnimationFrame(tick);
  })(lastT);
}
// ---------- DEMAND ----------
const dmKey = (d, w) => d + ':' + w;
const demand = (d, w) => (S.demand && S.demand[dmKey(d, w)]) || 1;
function demandHit(d, w, q) {
  S.demand[dmKey(d, w)] = Math.max(0.5, demand(d, w) - 0.035 * q);
}
onMorning(() => demandDay(), 130);
function demandDay() {
  if (!S.demand) return;
  const r = lvl('hustle') >= 4 ? 0.2 : 0.1;
  for (const k in S.demand) {
    S.demand[k] += r;
    if (S.demand[k] >= 1) delete S.demand[k];
  }
}
