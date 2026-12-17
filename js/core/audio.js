'use strict';
// ---------- audio: music + sound effects ----------
const AU = {
  on: false,
  ctx: null,
  master: null,
  mus: null,
  fx: null,
  noise: null,
  set: { music: true, mvol: 0.45, sfx: true, svol: 0.7, vol: 0.8, mute: false },
  cur: null,
  want: null,
  step: 0,
  next: 0,
  timer: null,
  playFor: 0,
  rest: 0,
  loops: 0,
  seed: 1,
  last: {},
};
try {
  Object.assign(AU.set, JSON.parse(localStorage.getItem('g2g_audio') || '{}'));
} catch (e) {}
function auSave() {
  try {
    localStorage.setItem('g2g_audio', JSON.stringify(AU.set));
  } catch (e) {}
}
function auInit() {
  if (AU.ctx) {
    // 'interrupted' is iOS Safari's state after a call or switching apps
    if (AU.ctx.state !== 'running' && AU.ctx.state !== 'closed') AU.ctx.resume().catch(() => {});
    return;
  }
  // iOS: play through the ring/silent switch, like a game or video does (Safari 16.4+)
  try {
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
  } catch (e) {}
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    const a = (AU.ctx = new C());
    AU.master = a.createGain();
    const comp = a.createDynamicsCompressor();
    AU.master.connect(comp).connect(a.destination);
    AU.mus = a.createGain();
    AU.fx = a.createGain();
    AU.mus.connect(AU.master);
    AU.fx.connect(AU.master);
    auVol();
    AU.noise = a.createBuffer(1, a.sampleRate, a.sampleRate);
    const d = AU.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.on = true;
    AU.timer = setInterval(auTick, 25);
    if (a.state !== 'running') a.resume().catch(() => {});
  } catch (e) {}
}
function auVol() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime;
  AU.master.gain.setTargetAtTime(AU.set.mute ? 0 : AU.set.vol, t, 0.05);
  AU.mus.gain.setTargetAtTime(AU.set.music ? AU.set.mvol : 0, t, 0.3);
  AU.fx.gain.setTargetAtTime(AU.set.sfx ? AU.set.svol : 0, t, 0.05);
}
// Browsers only let audio start inside a user gesture. A touch's pointerdown doesn't count
// as one (only its pointerup/touchend/click do), so phones need those too or sound never starts.
for (const ev of ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'])
  addEventListener(ev, auInit, true);
// Coming back to the tab or app: wake the audio up again
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && AU.ctx && AU.ctx.state !== 'running') AU.ctx.resume().catch(() => {});
});
// Master volume control: a speaker button (click to mute or unmute) and a slider.
// Used on the title screen and in the Sound menu; both share AU.set.vol and AU.set.mute.
const VOL_ICON = (m, v) =>
  `<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>${
    m || v <= 0
      ? '<path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
      : `<path d="M15.5 9a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>${
          v > 0.5
            ? '<path d="M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
            : ''
        }`
  }</svg>`;
function volCtlHTML() {
  return `<div class="volctl"><button type="button" class="volBtn"></button><input type="range" class="volRange" min="0" max="100" step="1" aria-label="Volume"></div>`;
}
function volCtlSync() {
  const A = AU.set,
    pct = Math.round(A.vol * 100);
  document.querySelectorAll('.volctl').forEach((el) => {
    const b = el.querySelector('.volBtn'),
      r = el.querySelector('.volRange'),
      off = A.mute || A.vol <= 0;
    b.innerHTML = VOL_ICON(A.mute, A.vol);
    b.title = off ? 'Unmute' : 'Mute';
    b.setAttribute('aria-label', b.title);
    b.classList.toggle('muted', off);
    if (document.activeElement !== r) r.value = A.mute ? 0 : pct;
    r.style.setProperty('--p', (A.mute ? 0 : pct) + '%');
  });
}
function volSet(v) {
  AU.set.vol = Math.max(0, Math.min(1, v));
  AU.set.mute = AU.set.vol <= 0;
  auSave();
  auVol();
  volCtlSync();
}
function volToggleMute() {
  const A = AU.set;
  if (A.mute || A.vol <= 0) {
    A.mute = false;
    if (A.vol <= 0) A.vol = 0.8; // muted by dragging to zero: come back at a usable level
  } else A.mute = true;
  auSave();
  auVol();
  volCtlSync();
}
document.addEventListener('click', (e) => {
  if (e.target.closest && e.target.closest('.volctl .volBtn')) volToggleMute();
});
document.addEventListener('input', (e) => {
  if (e.target.classList && e.target.classList.contains('volRange')) volSet(e.target.value / 100);
});
(() => {
  const t = document.getElementById('title');
  if (t) {
    t.insertAdjacentHTML('beforeend', volCtlHTML().replace('class="volctl"', 'class="volctl" id="titleVol"'));
    volCtlSync();
  }
})();
const amf = (m) => 440 * Math.pow(2, (m - 69) / 12);
function tn(t, f, dur, type, vol, o = {}) {
  const a = AU.ctx,
    os = a.createOscillator(),
    g = a.createGain();
  os.type = type;
  os.frequency.setValueAtTime(f, t);
  if (o.to) os.frequency.exponentialRampToValueAtTime(o.to, t + (o.gl || dur));
  if (o.det) os.detune.value = o.det;
  let node = os;
  if (o.lp) {
    const fl = a.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.value = o.lp;
    fl.Q.value = o.q || 0.7;
    os.connect(fl);
    node = fl;
  }
  const at = o.a || 0.005,
    r = o.r || 0.06;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + at);
  g.gain.setValueAtTime(vol, t + Math.max(at, dur * 0.6));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur + r);
  node.connect(g).connect(o.dest || AU.fx);
  os.start(t);
  os.stop(t + dur + r + 0.05);
}
function nz(t, dur, vol, type, freq, q = 1, dest) {
  const a = AU.ctx,
    s = a.createBufferSource(),
    f = a.createBiquadFilter(),
    g = a.createGain();
  s.buffer = AU.noise;
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f)
    .connect(g)
    .connect(dest || AU.fx);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}
function akick(t, v, deep, dest) {
  tn(t, deep ? 95 : 150, deep ? 0.5 : 0.16, 'sine', v, {
    to: deep ? 32 : 45,
    gl: deep ? 0.4 : 0.12,
    r: 0.05,
    dest,
  });
}
// sound effects (pack B: punchy and modern)
const SFXB = {
  cash: (t) => {
    nz(t, 0.05, 0.3, 'highpass', 3000);
    tn(t + 0.03, 2093, 0.25, 'sine', 0.16, { r: 0.3 });
    tn(t + 0.03, 2637, 0.2, 'sine', 0.1, { r: 0.3 });
    tn(t + 0.12, 3136, 0.25, 'sine', 0.08, { r: 0.4 });
  },
  coin: (t) => {
    tn(t, 1760, 0.12, 'triangle', 0.12, { r: 0.2 });
    tn(t + 0.06, 2637, 0.18, 'sine', 0.08, { r: 0.3 });
  },
  level: (t) => {
    [60, 64, 67, 72].forEach((n, i) => {
      tn(t + i * 0.09, amf(n + 12), 0.4, 'triangle', 0.12, { r: 0.5 });
      tn(t + i * 0.09, amf(n), 0.4, 'sine', 0.08, { r: 0.5 });
    });
    nz(t + 0.3, 0.6, 0.05, 'highpass', 8000);
  },
  rare: (t) => {
    [84, 88, 91, 96, 100].forEach((n, i) => tn(t + i * 0.07, amf(n), 0.5, 'sine', 0.1, { r: 0.8 }));
    tn(t, amf(48), 0.6, 'triangle', 0.12, { r: 0.6 });
  },
  punch: (t) => {
    akick(t, 1);
    nz(t, 0.12, 0.45, 'bandpass', 900, 0.7);
    nz(t + 0.01, 0.05, 0.2, 'highpass', 4000);
  },
  whiff: (t) => {
    const a = AU.ctx,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = AU.noise;
    f.type = 'bandpass';
    f.Q.value = 3;
    f.frequency.setValueAtTime(600, t);
    f.frequency.exponentialRampToValueAtTime(3500, t + 0.18);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.3, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    s.connect(f).connect(g).connect(AU.fx);
    s.start(t);
    s.stop(t + 0.25);
  },
  step: (t) => {
    nz(t, 0.05, 0.07, 'lowpass', 500 + Math.random() * 250);
  },
  bark: (t) => {
    for (const o of [0, 0.2]) {
      tn(t + o, 420, 0.11, 'sawtooth', 0.13, { to: 220, lp: 1400, q: 3 });
      nz(t + o, 0.08, 0.1, 'bandpass', 1200, 1.5);
    }
  },
  siren: (t) => {
    const a = AU.ctx,
      o = a.createOscillator(),
      g = a.createGain(),
      f = a.createBiquadFilter();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(700, t);
    for (let i = 0; i < 3; i++) {
      o.frequency.linearRampToValueAtTime(1300, t + i * 0.6 + 0.3);
      o.frequency.linearRampToValueAtTime(700, t + i * 0.6 + 0.6);
    }
    f.type = 'lowpass';
    f.frequency.value = 1800;
    g.gain.setValueAtTime(0.06, t);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.8);
    o.connect(f).connect(g).connect(AU.fx);
    o.start(t);
    o.stop(t + 1.85);
  },
  splash: (t) => {
    nz(t, 0.35, 0.3, 'bandpass', 1200, 0.6);
    nz(t + 0.05, 0.4, 0.12, 'highpass', 5000);
  },
  bite: (t) => {
    tn(t, 1568, 0.08, 'sine', 0.12);
    tn(t + 0.08, 1568, 0.08, 'sine', 0.12);
  },
  card: (t) => {
    nz(t, 0.05, 0.28, 'bandpass', 4500, 0.8);
    nz(t + 0.02, 0.04, 0.1, 'lowpass', 800);
  },
  paper: (t) => {
    nz(t, 0.12, 0.22, 'bandpass', 3200, 0.6);
    nz(t + 0.05, 0.08, 0.12, 'highpass', 6000);
  },
  slots: (t) => {
    for (let i = 0; i < 14; i++) nz(t + i * 0.05, 0.02, 0.1, 'bandpass', 2500 + (i % 3) * 500, 4);
  },
  win: (t) => {
    [76, 79, 84].forEach((n, i) => tn(t + i * 0.08, amf(n), 0.3, 'triangle', 0.12, { r: 0.3 }));
  },
  click: (t) => {
    tn(t, 1400, 0.03, 'sine', 0.06);
    nz(t, 0.015, 0.05, 'highpass', 6000);
  },
  bad: (t) => {
    tn(t, 220, 0.12, 'triangle', 0.08, { to: 170, r: 0.1 });
  },
  busted: (t) => {
    [55, 54, 53, 48].forEach((n, i) => tn(t + i * 0.22, amf(n), 0.3, 'sawtooth', 0.08, { lp: 900 }));
    akick(t + 0.88, 1, true);
  },
};
const SFX_GAP = { step: 0.06, coin: 0.35, bad: 0.5, level: 1.2, click: 0.04, siren: 4 };
function sfx(k) {
  if (!AU.on || !AU.set.sfx || !SFXB[k]) return;
  const now = AU.ctx.currentTime;
  if (AU.last[k] && now - AU.last[k] < (SFX_GAP[k] || 0.05)) return;
  AU.last[k] = now;
  try {
    SFXB[k](now + 0.01);
  } catch (e) {}
}
// music: picked themes, with variations and rests so it doesn't loop forever
const CHD = { m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], d7: [0, 4, 7, 10], m: [0, 3, 7], M: [0, 4, 7] };
const SONGS = {
  lofi: {
    n: 'Fifth Street lo-fi',
    bpm: 80,
    swing: 0.18,
    prog: [
      [
        [57, 'm7'],
        [62, 'm7'],
        [55, 'd7'],
        [60, 'M7'],
      ],
      [
        [53, 'M7'],
        [52, 'm7'],
        [50, 'm7'],
        [55, 'd7'],
      ],
    ],
    k: 'x.....x...x.....',
    s: '....x.......x...',
    h: 'x.x.x.x.x.x.x.x.',
    pad: { type: 'triangle', vol: 0.06, lp: 1400 },
    bass: { pat: 'x.....x.x.......', type: 'sine', vol: 0.28 },
    lead: { type: 'triangle', vol: 0.06, lp: 2200 },
  },
  chip: {
    n: 'Cozy chiptune',
    bpm: 116,
    swing: 0,
    prog: [
      [
        [60, 'M'],
        [67, 'M'],
        [57, 'm'],
        [65, 'M'],
      ],
      [
        [65, 'M'],
        [60, 'M'],
        [62, 'm'],
        [67, 'M'],
      ],
    ],
    k: 'x.......x.......',
    s: '....x.......x...',
    h: '..x...x...x...x.',
    pad: { type: 'square', vol: 0.03, lp: 2200, arp: true },
    bass: { pat: 'x...x...x...x...', type: 'triangle', vol: 0.2 },
    lead: { type: 'square', vol: 0.055, lp: 3200 },
  },
  neon: {
    n: 'Neon noir synthwave',
    bpm: 100,
    swing: 0,
    prog: [
      [
        [53, 'm'],
        [49, 'M'],
        [56, 'M'],
        [51, 'M'],
      ],
      [
        [58, 'm'],
        [53, 'm'],
        [49, 'M'],
        [51, 'M'],
      ],
    ],
    k: 'x...x...x...x...',
    s: '....x.......x...',
    h: 'x.x.x.x.x.x.x.x.',
    clap: true,
    pad: { type: 'sawtooth', vol: 0.035, lp: 1800, det: 12 },
    bass: { pat: 'xxxxxxxxxxxxxxxx', type: 'sawtooth', vol: 0.11, lp: 700, oct: true },
    lead: { type: 'sawtooth', vol: 0.045, lp: 2600 },
  },
  trap: {
    n: 'Gritty trap',
    bpm: 140,
    swing: 0,
    half: true,
    prog: [
      [
        [52, 'm'],
        [52, 'm'],
        [48, 'M'],
        [50, 'M'],
      ],
      [
        [52, 'm'],
        [55, 'M'],
        [48, 'M'],
        [47, 'M'],
      ],
    ],
    k: 'x......x..x.....',
    s: '........x.......',
    h: 'x.x.x.x.xxx.x.xx',
    clap: true,
    deep: true,
    pad: { type: 'sine', vol: 0.05, lp: 900 },
    bass: { pat: 'x......x..x.....', type: 'sine', vol: 0.3, slide: true },
    lead: { type: 'square', vol: 0.03, lp: 1200 },
  },
  lounge: {
    n: 'Casino lounge',
    bpm: 124,
    swing: 0.22,
    brush: true,
    prog: [
      [
        [62, 'm7'],
        [55, 'd7'],
        [60, 'M7'],
        [57, 'd7'],
      ],
      [
        [65, 'M7'],
        [64, 'm7'],
        [62, 'm7'],
        [55, 'd7'],
      ],
    ],
    k: 'x.......x.......',
    s: '....x.......x...',
    h: 'x..xx..xx..xx..x',
    pad: { type: 'sine', vol: 0.065, lp: 3000, vib: true },
    bass: { pat: 'x...x...x...x...', type: 'triangle', vol: 0.24, walk: true },
    lead: { type: 'sine', vol: 0.07 },
  },
};
function musicWant() {
  if (!running) return 'neon';
  if (S.scene === 'jail') return null;
  const h = hr();
  if ($('tbl').style.display === 'flex' || (/Tidewater/.test($('mt').textContent || '') && modalOpen))
    return 'lounge';
  if (S.scene === 'tavern') return AU.juke || 'lounge';
  if (S.scene === 'arcade') return 'chip';
  if (S.scene === 'home' || S.scene === 'mansion' || S.scene === 'apt' || S.scene === 'motel')
    return h >= 6 && h < 11 ? 'chip' : 'lofi';
  if (S.scene !== 'town') return h >= 20 || h < 5 ? 'trap' : 'lofi';
  const d = curDist().id,
    night = h >= 20 || h < 5;
  if (d === 'rail') return 'trap';
  if (d === 'board') return night ? 'neon' : 'chip';
  if (d === 'mesa') return night ? 'neon' : 'lofi';
  if (d === 'bay') return 'lounge';
  if (d === 'canyon') return night ? 'lofi' : 'chip';
  if (d === 'flats' || d === 'harbor') return night ? 'trap' : d === 'harbor' ? 'neon' : 'trap';
  if (d === 'hill') return night ? 'neon' : 'lounge';
  return night ? 'neon' : h < 11 ? 'chip' : 'lofi';
}
let mLead = [];
function genLead(sg) {
  const out = [];
  let deg = 0;
  const r = () => {
    AU.seed = (AU.seed * 9301 + 49297) % 233280;
    return AU.seed / 233280;
  };
  for (let i = 0; i < 16; i++) {
    if (r() < (sg.half ? 0.28 : 0.42)) {
      deg = Math.max(-2, Math.min(9, deg + [-2, -1, 1, 2, 0, 3][Math.floor(r() * 6)]));
      out.push(deg);
    } else out.push(null);
  }
  return out;
}
const MSCALE = [0, 2, 3, 5, 7, 8, 10, 12, 14, 15, 17, 19];
function auTick() {
  if (!AU.on) return;
  const a = AU.ctx;
  const dt = 0.025;
  if (typeof S === 'undefined' || !S) {
  }
  const want = AU.set.music ? musicWant() : null;
  if (AU.rest > 0) {
    AU.rest -= dt;
    if (AU.rest > 0 && want === AU.restFor) return;
    AU.rest = 0;
  }
  if (want !== AU.cur) {
    AU.cur = want;
    AU.step = 0;
    AU.next = a.currentTime + 0.1;
    AU.loops = 0;
    AU.playFor = 90 + Math.random() * 60;
    AU.var = 0;
    if (want) mLead = genLead(SONGS[want]);
  }
  if (!AU.cur) return;
  const sg = SONGS[AU.cur];
  const spb = (60 / sg.bpm / 4) * (sg.half ? 2 : 1);
  while (AU.next < a.currentTime + 0.15) {
    mSched(sg, AU.step, AU.next, spb);
    AU.next += spb * (AU.step % 2 === 0 ? 1 + sg.swing : 1 - sg.swing);
    AU.step++;
    if (AU.step % 64 === 0) {
      AU.loops++;
      AU.var = (AU.var + 1) % 4;
      if (AU.var === 0 || AU.var === 2) mLead = genLead(sg);
    }
  }
  AU.playFor -= dt;
  if (AU.playFor <= 0 && AU.step % 64 === 0) {
    AU.restFor = AU.cur;
    AU.rest = 25 + Math.random() * 35;
    AU.cur = '__rest';
  }
}
function mSched(sg, st, t, spb) {
  const D = AU.mus,
    s = st % 16,
    bar = Math.floor(st / 16) % 4,
    v = AU.var,
    prog = sg.prog[v >= 2 ? 1 : 0],
    [root, ty] = prog[bar],
    ch = CHD[ty];
  const drums = !(v === 3 && bar < 2);
  if (drums && sg.k[s] === 'x') akick(t, 0.8, sg.deep, D);
  if (drums && sg.s[s] === 'x') {
    if (sg.brush) nz(t, 0.2, 0.1, 'bandpass', 3000, 0.5, D);
    else {
      nz(t, sg.clap ? 0.16 : 0.12, 0.3, 'bandpass', sg.clap ? 1400 : 1800, sg.clap ? 1.4 : 0.8, D);
      if (!sg.clap) tn(t, 190, 0.06, 'triangle', 0.2, { dest: D });
    }
  }
  if (sg.h[s] === 'x') nz(t, 0.04, sg.brush ? 0.04 : 0.08, 'highpass', 7000, 1, D);
  if (sg.half && s % 4 === 3 && Math.random() < 0.3)
    for (let i = 0; i < 3; i++) nz(t + (i * spb) / 3, 0.04, 0.05, 'highpass', 7000, 1, D);
  const P = sg.pad;
  if (P.arp) tn(t, amf(root + ch[s % ch.length] + 12), spb * 0.9, P.type, P.vol, { lp: P.lp, dest: D });
  else if (s === 0)
    ch.forEach((n) =>
      tn(t, amf(root + n), spb * 15, P.type, P.vol, {
        lp: P.lp,
        det: P.det ? (Math.random() - 0.5) * P.det * 2 : 0,
        a: 0.08,
        r: 0.4,
        dest: D,
      }),
    );
  if (P.vib && s === 8)
    ch.forEach((n) => tn(t, amf(root + n + 12), spb * 4, 'sine', P.vol * 0.7, { a: 0.003, r: 0.6, dest: D }));
  const B = sg.bass;
  if (B.pat[s] === 'x') {
    let n = root - 24;
    if (B.oct && s % 2) n += 12;
    if (B.walk) n = root - 24 + [0, 4, 7, 9][(s / 4) | 0];
    tn(t, amf(n), B.slide ? spb * 6 : spb * 1.6, B.type, B.vol, {
      lp: B.lp,
      to: B.slide && s > 0 ? amf(n - 5) : 0,
      gl: spb * 5,
      r: B.slide ? 0.2 : 0.05,
      dest: D,
    });
  }
  const L = sg.lead,
    ln = mLead[s];
  if (ln != null && v !== 3 && (bar % 2 === 1 || v === 1 || v === 2))
    tn(t, amf(root + MSCALE[Math.max(0, ln + 2)] + 12), spb * 1.8, L.type, L.vol, {
      lp: L.lp,
      a: 0.01,
      r: 0.12,
      dest: D,
    });
}
function soundMenu() {
  const A = AU.set,
    acts = [];
  const B = (l, on, f) => {
    acts.push(() => {
      f();
      auSave();
      auVol();
      soundMenu();
    });
    return `<button class="mini ${on ? 'on' : ''}" data-a="${acts.length - 1}">${l}</button>`;
  };
  const vols = (k) =>
    [0.15, 0.3, 0.45, 0.6, 0.8, 1]
      .map((v) =>
        B(Math.round(v * 100) + '%', Math.abs(A[k] - v) < 0.01, () => {
          A[k] = v;
        }),
      )
      .join(' ');
  openModal(
    'Sound',
    `<div class="lbl">Volume</div>${volCtlHTML()}
   <div class="lbl" style="margin-top:10px">Music</div><p>${B('On', A.music, () => {
     A.music = true;
   })} ${B('Off', !A.music, () => {
     A.music = false;
   })}</p><p>${vols('mvol')}</p>
   <p class="k">Now playing: ${AU.cur && SONGS[AU.cur] ? SONGS[AU.cur].n : AU.cur === '__rest' ? 'a quiet break' : 'nothing'}. Each district has its own theme, and it changes with the time of day. Every couple of minutes the music takes a break so it doesn't get repetitive. Press <kbd>N</kbd> anytime to turn music on or off.</p>
   <div class="lbl" style="margin-top:10px">Sound effects</div><p>${B('On', A.sfx, () => {
     A.sfx = true;
   })} ${B('Off', !A.sfx, () => {
     A.sfx = false;
   })}</p><p>${vols('svol')}</p>
   ${AU.on ? '' : '<p class="k">Sound starts after your first click or key press.</p>'}`,
    [{ l: 'Back', f: pauseMenu }, closeBtn],
    acts,
  );
  volCtlSync();
}
