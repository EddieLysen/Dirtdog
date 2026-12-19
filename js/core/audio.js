'use strict';
// ---------- audio: mixer, recorded sounds, effects and the fallback synth ----------
// Signal flow (one AudioContext for the whole game):
//   music ─┐
//   ambient ─ (outdoor beds pass through `outLP`, which closes indoors) ─┐
//   weather ─ (through `wxLP`, same idea) ─────────────────────────────┤
//   sfx / player / ui ────────────────────────────────────────────────┤──▶ master ─▶ limiter ─▶ speakers
//   reverb (one convolver; groups send to it, the room decides its size) ┘
// Each group has its own volume (Settings → Sound). Recorded sounds come from audio/ (made with
// ElevenLabs, see docs/audio.md); anything not recorded yet falls back to a synthesized version.
// js/core/audio-scape.js runs the world soundscape and the music layers on top of this.
const AU = {
  on: false,
  ctx: null,
  master: null,
  mus: null,
  fx: null,
  noise: null,
  set: {
    music: true,
    mvol: 0.4,
    sfx: true,
    svol: 0.7,
    avol: 0.7,
    wvol: 0.7,
    vol: 0.8,
    mute: false,
  },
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
  voices: 0,
  tick: 0,
};
try {
  Object.assign(AU.set, JSON.parse(localStorage.getItem('g2g_audio') || '{}'));
} catch (e) {}
// settings saved before the mixer existed: start the new sliders where the old ones were
if (AU.set.avol == null) AU.set.avol = 0.7;
if (AU.set.wvol == null) AU.set.wvol = 0.7;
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
    // master → limiter: a hard-knee compressor just under 0 dB, so stacked sounds never clip
    AU.master = a.createGain();
    const lim = a.createDynamicsCompressor();
    lim.threshold.value = -6;
    lim.knee.value = 4;
    lim.ratio.value = 18;
    lim.attack.value = 0.003;
    lim.release.value = 0.25;
    AU.master.connect(lim).connect(a.destination);
    AU.lim = lim;
    const bus = (to = AU.master) => {
      const g = a.createGain();
      g.connect(to);
      return g;
    };
    // music: a duck stage (dips under big moments) and a gentle top cut that keeps it lo-fi
    // and warm (4.2 kHz: the air of the recordings goes, the keys and horns stay)
    AU.duck = bus();
    AU.musLP = a.createBiquadFilter();
    AU.musLP.type = 'lowpass';
    AU.musLP.frequency.value = 4200;
    AU.musLP.Q.value = 0.5;
    AU.musLP.connect(AU.duck);
    AU.mus = bus(AU.musLP);
    AU.amb = bus();
    AU.wx = bus();
    // outdoor sounds go through a filter that closes when you step inside
    AU.outLP = a.createBiquadFilter();
    AU.outLP.type = 'lowpass';
    AU.outLP.frequency.value = 18000;
    AU.outLP.connect(AU.amb);
    AU.wxLP = a.createBiquadFilter();
    AU.wxLP.type = 'lowpass';
    AU.wxLP.frequency.value = 18000;
    AU.wxLP.connect(AU.wx);
    AU.fx = bus();
    AU.ply = bus();
    AU.ui = bus();
    // one reverb for the whole game; the room you're in sets its size (auRoom)
    AU.rv = a.createConvolver();
    AU.rvOut = bus();
    AU.rv.connect(AU.rvOut);
    AU.rvIn = a.createGain();
    AU.rvIn.connect(AU.rv);
    AU.rvSend = {};
    for (const k of ['amb', 'fx', 'ply', 'wx']) {
      const s = a.createGain();
      s.gain.value = 0;
      AU[k].connect(s).connect(AU.rvIn);
      AU.rvSend[k] = s;
    }
    auRoom('open', true);
    auVol();
    AU.noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = AU.noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    AU.on = true;
    AU.timer = setInterval(auTick, 25);
    if (a.state !== 'running') a.resume().catch(() => {});
    asLoadManifest();
  } catch (e) {}
}
function auVol() {
  if (!AU.ctx) return;
  const t = AU.ctx.currentTime,
    A = AU.set;
  AU.master.gain.setTargetAtTime(A.mute ? 0 : A.vol, t, 0.05);
  AU.mus.gain.setTargetAtTime(A.music ? A.mvol : 0, t, 0.4);
  const fx = A.sfx ? A.svol : 0;
  AU.fx.gain.setTargetAtTime(fx, t, 0.05);
  AU.ply.gain.setTargetAtTime(fx * 0.9, t, 0.05);
  AU.ui.gain.setTargetAtTime(fx * 0.8, t, 0.05);
  AU.amb.gain.setTargetAtTime(A.avol, t, 0.3);
  AU.wx.gain.setTargetAtTime(A.wvol, t, 0.3);
}
// Duck the music for a moment (a level-up, getting busted) so the moment reads, then bring it back.
function auDuck(depth = 0.45, hold = 1.2) {
  if (!AU.on) return;
  const g = AU.duck.gain,
    t = AU.ctx.currentTime;
  g.cancelScheduledValues(t);
  g.setTargetAtTime(depth, t, 0.06);
  g.setTargetAtTime(1, t + hold, 0.6);
}
// Rooms: how much echo, how long it rings, how dark it is. The convolver's impulse is made
// from decaying noise, so no files are needed. Changing rooms rebuilds it once.
const ROOMS = {
  open: { send: 0.05, len: 0.9, damp: 3500 },
  forest: { send: 0.1, len: 1.3, damp: 2600 },
  alley: { send: 0.11, len: 1.0, damp: 3600 },
  small: { send: 0.09, len: 0.5, damp: 3000 },
  hall: { send: 0.16, len: 1.7, damp: 3400 },
  concrete: { send: 0.18, len: 1.3, damp: 4000 },
};
function auRoom(k, force) {
  if (!AU.ctx || !ROOMS[k] || (AU.room === k && !force)) return;
  AU.room = k;
  const a = AU.ctx,
    R = ROOMS[k],
    n = Math.floor(a.sampleRate * R.len),
    ir = a.createBuffer(2, n, a.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = ir.getChannelData(ch);
    let lp = 0;
    const c = Math.exp((-2 * Math.PI * R.damp) / a.sampleRate);
    for (let i = 0; i < n; i++) {
      const x = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6);
      lp = lp * c + x * (1 - c);
      d[i] = lp * 2.2;
    }
  }
  AU.rv.buffer = ir;
  const t = a.currentTime;
  for (const [g, m] of [
    ['amb', 0.7],
    ['fx', 1],
    ['ply', 0.8],
    ['wx', 0.4],
  ])
    AU.rvSend[g].gain.setTargetAtTime(R.send * m, t, 0.4);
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

// ---------- recorded sounds (audio/manifest.json) ----------
// The manifest lists every sound and, under `files`, the ones that have been generated. Files load
// the first time they're wanted, so nothing big downloads at start. Opened straight from disk
// (file://) the browser won't fetch them, and the synthesized versions play instead.
const AS = { man: null, def: {}, buf: {}, pend: {}, bad: {} };
function asLoadManifest() {
  if (AS.man !== null || !/^https?:$/.test(location.protocol)) return;
  AS.man = false;
  fetch('audio/manifest.json', { cache: 'no-cache' })
    .then((r) => (r.ok ? r.json() : null))
    .then((m) => {
      if (!m) return;
      for (const d of m.assets || []) AS.def[d.id] = d;
      AS.man = m;
      asWarm();
    })
    .catch(() => {});
}
// how many recorded variants exist for a sound (0: none yet)
const asCount = (id) => (AS.man && AS.man.files && AS.man.files[id] ? AS.man.files[id].variants || 1 : 0);
function asUrl(id, i) {
  const f = AS.man.files[id];
  return `audio/${f.dir || AS.def[id].group}/${id}-${i + 1}.mp3?v=${f.rev || 1}`;
}
// The decoded buffer for one variant, or null while it loads (it starts loading on first ask).
function asBuf(id, i) {
  const k = id + '#' + i;
  if (AS.buf[k]) return AS.buf[k];
  if (AS.pend[k] || AS.bad[k] || !AU.ctx || !asCount(id)) return null;
  AS.pend[k] = true;
  fetch(asUrl(id, i))
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
    .then((ab) => new Promise((ok, no) => AU.ctx.decodeAudioData(ab, ok, no)))
    .then((b) => (AS.buf[k] = b))
    .catch(() => (AS.bad[k] = true))
    .finally(() => delete AS.pend[k]);
  return null;
}
// Load the small, frequent sounds (footsteps, clicks, game effects) up front so the first one isn't synthesized.
function asWarm() {
  for (const id in AS.def) {
    const d = AS.def[id];
    if (d.kind === 'oneshot' && (d.group === 'player' || d.group === 'ui' || id.startsWith('sfx_')))
      for (let i = 0; i < asCount(id); i++) asBuf(id, i);
  }
}
// Is any variant of this sound ready to play?
function asReady(id) {
  const n = asCount(id);
  for (let i = 0; i < n; i++) if (asBuf(id, i)) return true;
  return false;
}
const GROUP_BUS = { ambient: 'amb', weather: 'wx', sfx: 'fx', player: 'ply', ui: 'ui', music: 'mus' };
// Play a recorded one-shot: a random ready variant, nudged in pitch and level so repeats don't
// sound copied. o: { dest, gain, rate, pan, lp, when }. Returns false when there's no file yet.
const VOICE_MAX = 24;
function asPlay(id, o = {}) {
  if (!AU.on) return false;
  const n = asCount(id);
  if (!n) return false;
  const start = Math.floor(Math.random() * n);
  let b = null;
  for (let j = 0; j < n && !b; j++) b = asBuf(id, (start + j) % n);
  if (!b) return false;
  if (AU.voices >= VOICE_MAX) return true; // too much at once: drop it quietly
  const a = AU.ctx,
    d = AS.def[id] || {},
    s = a.createBufferSource(),
    g = a.createGain();
  s.buffer = b;
  s.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - 0.5) * (o.jitter != null ? o.jitter : 0.08));
  g.gain.value = (d.gain || 0.6) * (o.gain != null ? o.gain : 1) * (0.9 + Math.random() * 0.2);
  let node = s;
  if (o.lp) {
    const f = a.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.lp;
    node = node.connect(f);
  }
  if (o.pan != null) {
    const p = a.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, o.pan));
    if (o.panTo != null)
      p.pan.linearRampToValueAtTime(o.panTo, a.currentTime + b.duration / s.playbackRate.value);
    node = node.connect(p);
  }
  node.connect(g).connect(o.dest || AU[GROUP_BUS[d.group] || 'fx']);
  AU.voices++;
  s.onended = () => {
    AU.voices--;
    try {
      g.disconnect();
    } catch (e) {}
  };
  s.start(o.when || 0);
  return true;
}
// Where a sound in the world sits relative to the player: left/right, how loud, how muffled.
// x, y are world pixels; works for anything on screen or off it.
function auSpatial(x, y) {
  const dx = x - S.px,
    dy = y - S.py,
    d = Math.hypot(dx, dy) / T; // tiles
  return {
    pan: Math.max(-0.9, Math.min(0.9, dx / (T * 18))),
    gain: 1 / (1 + Math.pow(d / 7, 1.5)),
    lp: Math.max(700, 16000 * Math.exp(-d / 22)),
    far: d,
  };
}

// ---------- the synthesized fallback ----------
const amf = (m) => 440 * Math.pow(2, (m - 69) / 12);
// AU.dest redirects the fallback sounds (positional or the player bus) while one plays.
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
  node.connect(g).connect(o.dest || AU.dest || AU.fx);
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
    .connect(dest || AU.dest || AU.fx);
  s.start(t, Math.random() * 1.5);
  s.stop(t + dur + 0.02);
}
function akick(t, v, deep, dest) {
  tn(t, deep ? 80 : 110, deep ? 0.5 : 0.18, 'sine', v, {
    to: deep ? 32 : 42,
    gl: deep ? 0.4 : 0.14,
    r: 0.06,
    dest,
  });
}
// Fallback effects: soft, low and short. Each one is replaced by a recorded `sfx_<name>` when it exists.
const SFXB = {
  cash: (t) => {
    for (let i = 0; i < 4; i++) nz(t + i * 0.045, 0.05, 0.12, 'bandpass', 2600 + i * 300, 1.5);
    tn(t + 0.18, 1318, 0.3, 'sine', 0.05, { r: 0.5 });
  },
  coin: (t) => {
    tn(t, 1568, 0.08, 'sine', 0.06, { r: 0.25 });
    tn(t + 0.05, 2093, 0.1, 'sine', 0.04, { r: 0.3 });
  },
  level: (t) => {
    auDuck(0.72, 1.1);
    [62, 65, 69, 74].forEach((n, i) => {
      tn(t + i * 0.11, amf(n), 0.6, 'sine', 0.07, { r: 0.8, lp: 2400 });
      tn(t + i * 0.11, amf(n - 12), 0.6, 'triangle', 0.035, { r: 0.8, lp: 1200 });
    });
  },
  rare: (t) => {
    auDuck(0.72, 1.1);
    [81, 86, 88, 93].forEach((n, i) => tn(t + i * 0.09, amf(n), 0.5, 'sine', 0.04, { r: 1.2 }));
    tn(t, amf(50), 1.2, 'sine', 0.08, { r: 1 });
  },
  punch: (t) => {
    akick(t, 0.8);
    nz(t, 0.1, 0.3, 'lowpass', 700, 0.7);
  },
  whiff: (t) => {
    const a = AU.ctx,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = AU.noise;
    f.type = 'bandpass';
    f.Q.value = 2;
    f.frequency.setValueAtTime(500, t);
    f.frequency.exponentialRampToValueAtTime(2200, t + 0.18);
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    s.connect(f)
      .connect(g)
      .connect(AU.dest || AU.fx);
    s.start(t);
    s.stop(t + 0.25);
  },
  // footsteps per surface (see stepSurface in audio-scape.js)
  step: (t) => stepSynth(t, 'concrete'),
  bark: (t) => {
    for (const o of [0, 0.22]) {
      tn(t + o, 360, 0.1, 'sawtooth', 0.08, { to: 210, lp: 900, q: 2 });
      nz(t + o, 0.07, 0.06, 'bandpass', 900, 1.5);
    }
  },
  siren: (t) => {
    const a = AU.ctx,
      o = a.createOscillator(),
      g = a.createGain(),
      f = a.createBiquadFilter();
    o.type = 'triangle';
    o.frequency.setValueAtTime(650, t);
    for (let i = 0; i < 3; i++) {
      o.frequency.linearRampToValueAtTime(1150, t + i * 0.6 + 0.3);
      o.frequency.linearRampToValueAtTime(650, t + i * 0.6 + 0.6);
    }
    f.type = 'lowpass';
    f.frequency.value = 1400;
    g.gain.setValueAtTime(0.05, t);
    g.gain.linearRampToValueAtTime(0.0001, t + 1.8);
    o.connect(f)
      .connect(g)
      .connect(AU.dest || AU.fx);
    o.start(t);
    o.stop(t + 1.85);
  },
  splash: (t) => {
    nz(t, 0.35, 0.18, 'bandpass', 900, 0.6);
    nz(t + 0.05, 0.4, 0.06, 'highpass', 4000);
  },
  bite: (t) => {
    for (let i = 0; i < 5; i++) nz(t + i * 0.04, 0.02, 0.08, 'bandpass', 3000, 4);
  },
  card: (t) => {
    nz(t, 0.06, 0.15, 'bandpass', 3800, 0.8);
  },
  paper: (t) => {
    nz(t, 0.14, 0.12, 'bandpass', 2600, 0.6);
  },
  slots: (t) => {
    for (let i = 0; i < 12; i++) nz(t + i * 0.06, 0.02, 0.06, 'bandpass', 2000 + (i % 3) * 400, 4);
  },
  win: (t) => {
    [69, 72, 76].forEach((n, i) => tn(t + i * 0.1, amf(n), 0.45, 'sine', 0.06, { r: 0.6, lp: 2200 }));
  },
  click: (t) => {
    tn(t, 900, 0.025, 'sine', 0.035);
  },
  bad: (t) => {
    tn(t, 160, 0.14, 'sine', 0.08, { to: 120, r: 0.12 });
  },
  busted: (t) => {
    auDuck(0.25, 2.5);
    [50, 49, 48, 43].forEach((n, i) => tn(t + i * 0.25, amf(n), 0.35, 'triangle', 0.06, { lp: 700 }));
    akick(t + 1, 0.8, true);
  },
  door: (t) => {
    nz(t, 0.05, 0.12, 'bandpass', 2200, 3);
    akick(t + 0.25, 0.35);
    nz(t + 0.25, 0.12, 0.1, 'lowpass', 500);
  },
  pickup: (t) => {
    nz(t, 0.12, 0.08, 'bandpass', 2400, 0.8);
  },
};
// Short synthesized footsteps, shaped per surface. Recorded `step_<surface>` replaces them.
function stepSynth(t, surf) {
  const P = {
    concrete: [['bandpass', 1500, 1.2, 0.05, 0.09]],
    grass: [
      ['lowpass', 700, 0.7, 0.07, 0.06],
      ['highpass', 3500, 0.6, 0.06, 0.025],
    ],
    dirt: [
      ['lowpass', 900, 0.8, 0.06, 0.08],
      ['bandpass', 2500, 2, 0.03, 0.03],
    ],
    wood: [
      ['bandpass', 320, 1.5, 0.07, 0.12],
      ['bandpass', 1300, 2, 0.03, 0.04],
    ],
    sand: [['highpass', 2500, 0.5, 0.1, 0.035]],
    gravel: [
      ['bandpass', 2800, 3, 0.02, 0.05],
      ['bandpass', 1900, 3, 0.03, 0.05],
    ],
    puddle: [
      ['bandpass', 800, 0.8, 0.12, 0.1],
      ['highpass', 3800, 0.7, 0.14, 0.04],
    ],
    carpet: [['lowpass', 380, 0.7, 0.06, 0.07]],
  }[surf] || [['lowpass', 600, 0.7, 0.05, 0.07]];
  for (const [ty, f, q, dur, v] of P)
    nz(t + (ty === 'bandpass' && f > 2000 ? 0.012 : 0), dur, v, ty, f * (0.9 + Math.random() * 0.2), q);
}
const SFX_GAP = { step: 0.06, coin: 0.35, bad: 0.5, level: 1.2, click: 0.04, siren: 4, door: 0.4, bark: 0.6 };
// Play a game sound by name. The recorded `sfx_<name>` wins; otherwise the synthesized version.
// Footsteps go through stepSfx (audio-scape.js) so they match the ground.
function sfx(k, o) {
  if (!AU.on || !AU.set.sfx || !(SFXB[k] || asCount('sfx_' + k))) return;
  const now = AU.ctx.currentTime;
  if (AU.last[k] && now - AU.last[k] < (SFX_GAP[k] || 0.05)) return;
  AU.last[k] = now;
  if (k === 'step' && typeof stepSfx === 'function') return stepSfx(o);
  if (k === 'level' || k === 'rare' || k === 'busted')
    auDuck(k === 'busted' ? 0.3 : 0.72, k === 'busted' ? 2.5 : 1.1);
  if (asPlay('sfx_' + k, o)) return;
  try {
    SFXB[k](now + 0.01);
  } catch (e) {}
}
// A game sound coming from a place in the world (a cop's siren, your dog): panned and fading with distance.
function sfxAt(k, x, y, o = {}) {
  if (!AU.on || !AU.set.sfx || S.scene !== 'town') return sfx(k);
  const sp = auSpatial(x, y);
  if (sp.far > 45) return;
  const a = AU.ctx,
    p = a.createStereoPanner(),
    g = a.createGain(),
    f = a.createBiquadFilter();
  p.pan.value = sp.pan;
  f.type = 'lowpass';
  f.frequency.value = sp.lp;
  g.gain.value = sp.gain;
  f.connect(p).connect(g).connect(AU.fx);
  setTimeout(() => {
    try {
      f.disconnect();
      g.disconnect();
    } catch (e) {}
  }, 6000);
  if (asPlay('sfx_' + k, { ...o, dest: f })) return;
  const now = a.currentTime;
  if (AU.last[k] && now - AU.last[k] < (SFX_GAP[k] || 0.05)) return;
  AU.last[k] = now;
  AU.dest = f;
  try {
    SFXB[k] && SFXB[k](now + 0.01);
  } catch (e) {}
  AU.dest = null;
}

// ---------- fallback music: a soft, dark lo-fi sequencer ----------
// Used for a theme until its recorded stems exist (audio-scape.js plays those instead).
// Each theme keeps its key (the tavern jukebox and the tests use them).
const CHD = {
  m7: [0, 3, 7, 10],
  M7: [0, 4, 7, 11],
  d7: [0, 4, 7, 10],
  m9: [0, 3, 7, 14],
  m: [0, 3, 7],
  M: [0, 4, 7],
};
const SONGS = {
  lofi: {
    n: 'Fifth Street lo-fi',
    bpm: 78,
    swing: 0.2,
    prog: [
      [
        [57, 'm7'],
        [62, 'm9'],
        [55, 'd7'],
        [60, 'M7'],
      ],
      [
        [53, 'M7'],
        [52, 'm7'],
        [50, 'm9'],
        [55, 'd7'],
      ],
    ],
    k: 'x.....x...x.....',
    s: '....x.......x...',
    h: 'x.x.x.x.x.x.x.x.',
    pad: { type: 'triangle', vol: 0.045, lp: 1100 },
    bass: { pat: 'x.....x.x.......', type: 'sine', vol: 0.22 },
    lead: { type: 'sine', vol: 0.04, lp: 1800 },
  },
  chip: {
    n: 'Morning haze',
    bpm: 72,
    swing: 0.12,
    prog: [
      [
        [60, 'M7'],
        [57, 'm7'],
        [53, 'M7'],
        [55, 'd7'],
      ],
      [
        [65, 'M7'],
        [64, 'm7'],
        [62, 'm7'],
        [55, 'd7'],
      ],
    ],
    k: '................',
    s: '................',
    h: '..x...x...x...x.',
    pad: { type: 'sine', vol: 0.05, lp: 1400, vib: true },
    bass: { pat: 'x.......x.......', type: 'sine', vol: 0.16 },
    lead: { type: 'sine', vol: 0.035, lp: 2000 },
  },
  neon: {
    n: 'Neon rain',
    bpm: 84,
    swing: 0,
    prog: [
      [
        [50, 'm'],
        [46, 'M'],
        [53, 'M'],
        [48, 'M'],
      ],
      [
        [55, 'm'],
        [50, 'm'],
        [46, 'M'],
        [48, 'M'],
      ],
    ],
    k: 'x.......x.......',
    s: '....x.......x...',
    h: '..x...x...x...x.',
    pad: { type: 'sawtooth', vol: 0.022, lp: 800, det: 10 },
    bass: { pat: 'x.......x...x...', type: 'triangle', vol: 0.12, lp: 380 },
    lead: { type: 'triangle', vol: 0.03, lp: 1400 },
  },
  trap: {
    n: 'Low tide',
    bpm: 136,
    swing: 0,
    half: true,
    prog: [
      [
        [50, 'm'],
        [50, 'm'],
        [46, 'M'],
        [48, 'M'],
      ],
      [
        [50, 'm'],
        [53, 'M'],
        [46, 'M'],
        [45, 'M'],
      ],
    ],
    k: 'x......x..x.....',
    s: '........x.......',
    h: 'x...x.x.x...x.x.',
    clap: true,
    deep: true,
    pad: { type: 'sine', vol: 0.04, lp: 700 },
    bass: { pat: 'x......x..x.....', type: 'sine', vol: 0.24, slide: true },
    lead: { type: 'sine', vol: 0.025, lp: 1000 },
  },
  lounge: {
    n: 'Casino lounge',
    bpm: 118,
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
    pad: { type: 'sine', vol: 0.05, lp: 2400, vib: true },
    bass: { pat: 'x...x...x...x...', type: 'triangle', vol: 0.2, walk: true },
    lead: { type: 'sine', vol: 0.05 },
  },
  night: {
    n: 'Midnight drift',
    bpm: 60,
    swing: 0,
    prog: [
      [
        [50, 'm9'],
        [50, 'm9'],
        [46, 'M7'],
        [45, 'm7'],
      ],
      [
        [43, 'm7'],
        [46, 'M7'],
        [50, 'm9'],
        [45, 'm'],
      ],
    ],
    k: '................',
    s: '................',
    h: '................',
    sparse: true,
    pad: { type: 'sine', vol: 0.05, lp: 650 },
    bass: { pat: 'x...............', type: 'sine', vol: 0.14 },
    lead: { type: 'sine', vol: 0.03, lp: 1200 },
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
    return h >= 6 && h < 11 ? 'chip' : h >= 22 || h < 5 ? 'night' : 'lofi';
  if (S.scene !== 'town') return h >= 20 || h < 5 ? 'neon' : 'lofi';
  const d = curDist().id,
    night = h >= 20 || h < 5,
    late = h >= 0 && h < 5;
  if (late && d !== 'rail' && d !== 'flats') return 'night';
  // only the night gets dark; days stay relaxed everywhere
  if (d === 'rail') return night ? 'trap' : 'lofi';
  if (d === 'board') return night ? 'neon' : 'chip';
  if (d === 'mesa') return night ? 'neon' : 'lofi';
  if (d === 'bay') return 'lounge';
  if (d === 'canyon') return night ? 'night' : 'chip';
  if (d === 'flats' || d === 'harbor') return night ? 'trap' : 'lofi';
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
    if (r() < (sg.sparse ? 0.12 : sg.half ? 0.22 : 0.3)) {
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
  if (++AU.tick % 4 === 0 && typeof scapeTick === 'function') {
    try {
      scapeTick(0.1);
    } catch (e) {}
  }
  let want = AU.set.music ? musicWant() : null;
  // a theme whose recorded stems are playing doesn't need the sequencer
  if (want && typeof stemsCover === 'function' && stemsCover(want)) want = null;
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
    AU.playFor = 80 + Math.random() * 60;
    AU.var = 0;
    if (want) mLead = genLead(SONGS[want]);
  }
  if (!AU.cur || !SONGS[AU.cur]) return;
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
  // long quiet breaks between passes, so the music never wears on you
  if (AU.playFor <= 0 && AU.step % 64 === 0) {
    AU.restFor = AU.cur;
    AU.rest = 40 + Math.random() * 50;
    AU.cur = '__rest';
  }
}
// tape wobble: every note a few cents off, the way a worn cassette drifts
const wob = () => (Math.random() - 0.5) * 14;
function mSched(sg, st, t, spb) {
  const D = AU.mus,
    s = st % 16,
    bar = Math.floor(st / 16) % 4,
    v = AU.var,
    prog = sg.prog[v >= 2 ? 1 : 0],
    [root, ty] = prog[bar],
    ch = CHD[ty];
  const drums = !(v === 3 && bar < 2);
  if (drums && sg.k[s] === 'x') akick(t, 0.55, sg.deep, D);
  if (drums && sg.s[s] === 'x') {
    if (sg.brush) nz(t, 0.2, 0.06, 'bandpass', 2600, 0.5, D);
    else nz(t, sg.clap ? 0.16 : 0.14, 0.14, 'bandpass', sg.clap ? 1200 : 1500, sg.clap ? 1.2 : 0.7, D);
  }
  if (sg.h[s] === 'x') nz(t, 0.03, sg.brush ? 0.025 : 0.035, 'highpass', 6500, 1, D);
  if (sg.half && s % 4 === 3 && Math.random() < 0.2)
    for (let i = 0; i < 3; i++) nz(t + (i * spb) / 3, 0.03, 0.025, 'highpass', 6500, 1, D);
  // vinyl crackle under everything
  if (Math.random() < 0.35)
    nz(t + Math.random() * spb, 0.006, 0.03 + Math.random() * 0.04, 'highpass', 3000, 0.7, D);
  const P = sg.pad;
  if (s === 0)
    ch.forEach((n) =>
      tn(t, amf(root + n), spb * 15, P.type, P.vol, {
        lp: P.lp,
        det: (P.det ? (Math.random() - 0.5) * P.det * 2 : 0) + wob(),
        a: sg.sparse ? 1.2 : 0.25,
        r: sg.sparse ? 2.5 : 0.8,
        dest: D,
      }),
    );
  if (P.vib && s === 8)
    ch.forEach((n) =>
      tn(t, amf(root + n + 12), spb * 4, 'sine', P.vol * 0.5, { a: 0.01, r: 0.8, det: wob(), dest: D }),
    );
  const B = sg.bass;
  if (B.pat[s] === 'x') {
    let n = root - 24;
    if (B.walk) n = root - 24 + [0, 4, 7, 9][(s / 4) | 0];
    tn(t, amf(n), B.slide ? spb * 6 : spb * (sg.sparse ? 12 : 1.8), B.type, B.vol, {
      lp: B.lp || 500,
      to: B.slide && s > 0 ? amf(n - 5) : 0,
      gl: spb * 5,
      a: sg.sparse ? 0.4 : 0.01,
      r: B.slide ? 0.2 : sg.sparse ? 1.5 : 0.08,
      dest: D,
    });
  }
  const L = sg.lead,
    ln = mLead[s];
  if (ln != null && v !== 3 && (bar % 2 === 1 || v === 1 || v === 2))
    tn(t, amf(root + MSCALE[Math.max(0, ln + 2)] + 12), spb * (sg.sparse ? 6 : 2), L.type, L.vol, {
      lp: L.lp,
      det: wob(),
      a: 0.01,
      r: sg.sparse ? 2 : 0.3,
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
   <p class="k">Now playing: ${musicNowName()}. Each district has its own mood, and it changes with the time of day. The music takes long breaks, so the city can breathe.</p>
   <div class="lbl" style="margin-top:10px">Sound effects</div><p>${B('On', A.sfx, () => {
     A.sfx = true;
   })} ${B('Off', !A.sfx, () => {
     A.sfx = false;
   })}</p><p>${vols('svol')}</p>
   <div class="lbl" style="margin-top:10px">Ambience</div><p>${vols('avol')}</p>
   <div class="lbl" style="margin-top:10px">Weather</div><p>${vols('wvol')}</p>
   ${AU.on ? '' : '<p class="k">Sound starts after your first click or key press.</p>'}`,
    [{ l: 'Back', f: pauseMenu }, closeBtn],
    acts,
  );
  volCtlSync();
}
// What the music is doing right now, in words (Settings and the Sound menu show it).
function musicNowName() {
  if (typeof stemsNow === 'function' && stemsNow()) return stemsNow();
  return AU.cur && SONGS[AU.cur] ? SONGS[AU.cur].n : AU.cur === '__rest' ? 'a quiet break' : 'nothing';
}
