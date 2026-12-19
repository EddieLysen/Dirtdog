'use strict';
// ---------- the world soundscape: ambience, weather, distant events, footsteps, music layers ----------
// Runs ten times a second from auTick (audio.js). Everything fades: beds and music layers move
// toward a target level over a few seconds, so nothing ever cuts in or out.
//
// Beds (looping): what's around you decides the mix. The town map is sampled near the player
// (roads, trees and grass, ocean, river), plus the hour, the season, the weather and the district.
// A recorded bed (audio/manifest.json) is used once it has loaded; until then a synthesized
// version plays, made once in memory. Outdoor beds go through a filter that closes indoors.
//
// Events: now and then something happens off-screen: a siren across town, a dog, a train horn,
// thunder in a storm. Each comes from a random spot around you, panned and dulled by distance.
//
// Music: a theme (musicWant in audio.js) is a set of recorded stems. Pads stay, the beat and the
// lead layers come and go, and every few minutes it all drops back to just the pad for a while.
// A theme without its stems recorded falls back to the sequencer in audio.js.

const SC = {
  t: 0,
  env: null,
  envT: 0,
  beds: {},
  evNext: 12,
  stem: {
    theme: null,
    listKey: '',
    cur: null,
    pad: null,
    left: 0,
    resting: false,
    songs: 0,
    prev: null,
    last: null,
  },
};

// ----- what's around the player -----
function nightAmt() {
  const h = hr();
  if (h < 5 || h >= 21) return 1;
  if (h < 7) return 1 - (h - 5) / 2;
  if (h >= 18) return (h - 18) / 3;
  return 0;
}
// Storms: some rainy days roll in heavy, more often in fall and winter.
const stormy = () => !!S.rain && (S.day * 7 + seasonI() * 3) % (seasonI() >= 2 ? 3 : 5) === 0;
function scapeEnv() {
  const e = {
    o: S.scene === 'town',
    city: 0,
    green: 0,
    forest: 0,
    ocean: 0,
    river: 0,
    wx: 0,
    wy: 0,
    alley: 0,
  };
  if (e.o) {
    const cx = Math.floor(S.px / T),
      cy = Math.floor(S.py / T);
    let n = 0,
      ocx = 0,
      ocy = 0,
      rcx = 0,
      rcy = 0;
    for (let y = -14; y <= 14; y += 2)
      for (let x = -14; x <= 14; x += 2) {
        const t = at(cx + x, cy + y);
        n++;
        if (t === 2 || t === 1 || t === 5 || t === 9) e.city++;
        else if (t === 3) e.city += 0.5;
        else if (t === 0 || t === 13) e.green++;
        else if (t === 10) e.forest++;
        else if (t === 4) e.alley++;
        if (t === 7) {
          e.ocean++;
          ocx += x;
          ocy += y;
        } else if (t === 11) {
          e.river++;
          rcx += x;
          rcy += y;
        }
      }
    e.wx = e.ocean ? ocx / e.ocean : 0;
    e.rx = e.river ? rcx / e.river : 0;
    e.city = Math.min(1, e.city / (n * 0.45));
    e.green = Math.min(1, (e.green + e.forest) / (n * 0.3));
    e.forest = Math.min(1, e.forest / (n * 0.25));
    e.ocean = Math.min(1, e.ocean / (n * 0.15));
    e.river = Math.min(1, e.river / (n * 0.08));
    e.alley = Math.min(1, e.alley / (n * 0.12));
    e.dist = curDist().id;
  }
  return e;
}
function scapeRoom(e) {
  if (!e.o) {
    const s = S.scene;
    if (s === 'jail' || s === 'wh' || s === 'run' || s === 'laundry') return 'concrete';
    if (s === 'court' || s === 'mansion' || s === 'tavern') return 'hall';
    return 'small';
  }
  if (e.dist === 'canyon') return 'forest';
  if (e.alley > 0.35) return 'alley';
  return 'open';
}

// ----- synthesized beds, made once in memory (a few seconds each, looping seamlessly) -----
const PROC = {};
function mkLoop(sec, fill) {
  // noise beds don't need full bandwidth: half the rate is half the work (the browser resamples)
  const a = AU.ctx,
    sr = 22050,
    X = Math.floor(sr * 1.5),
    n = Math.floor(sr * sec),
    b = a.createBuffer(2, n, sr);
  for (let ch = 0; ch < 2; ch++) {
    const raw = new Float32Array(n + X);
    fill(raw, sr, ch);
    // fold the tail into the head (equal-power) so the loop point can't be heard
    const d = b.getChannelData(ch);
    for (let i = 0; i < n; i++) d[i] = raw[i];
    for (let i = 0; i < X; i++) {
      const k = i / X;
      d[i] = raw[i] * Math.sin((k * Math.PI) / 2) + raw[n + i] * Math.cos((k * Math.PI) / 2);
    }
  }
  return b;
}
const rnd01 = Math.random;
const PROC_GEN = {
  // brown noise through a slowly moving filter, with gusts
  wind: (d, sr, ch) => {
    let b = 0,
      lp = 0;
    const p1 = rnd01() * 6,
      p2 = rnd01() * 6;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        gust = 0.55 + 0.3 * Math.sin(t * 0.37 + p1) + 0.2 * Math.sin(t * 0.13 + p2 + ch);
      b = (b + 0.02 * (rnd01() * 2 - 1)) / 1.02;
      const c = 0.02 + 0.05 * gust;
      lp += c * (b - lp);
      d[i] = lp * 6 * gust;
    }
  },
  trees: (d, sr, ch) => {
    PROC_GEN.wind(d, sr, ch);
    let hp = 0,
      prev = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        r = Math.max(0, Math.sin(t * 0.9 + ch) * Math.sin(t * 0.31)) ** 2;
      const x = rnd01() * 2 - 1;
      hp = 0.8 * (hp + x - prev);
      prev = x;
      d[i] += hp * 0.05 * r;
    }
  },
  city: (d, sr, ch) => {
    let b = 0,
      lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      b = (b + 0.02 * (rnd01() * 2 - 1)) / 1.02;
      lp += 0.01 * (b - lp);
      const swell = 0.6 + 0.4 * Math.sin(t * 0.21 + ch * 1.7) * Math.sin(t * 0.07);
      d[i] =
        lp * 9 * swell + 0.004 * Math.sin(2 * Math.PI * 60 * t) + 0.002 * Math.sin(2 * Math.PI * 120 * t);
    }
  },
  rain: (d, sr, ch, heavy) => {
    let hp = 0,
      prev = 0,
      lp = 0;
    const amt = heavy ? 0.35 : 0.2;
    for (let i = 0; i < d.length; i++) {
      const x = rnd01() * 2 - 1;
      hp = 0.97 * (hp + x - prev);
      prev = x;
      lp += 0.35 * (hp - lp);
      d[i] = lp * amt * (heavy ? 0.85 + 0.15 * Math.sin((i / sr) * 0.5 + ch) : 1);
    }
    // drops: tiny damped clicks at random pitches, a different pattern per ear
    const drops = Math.floor((d.length / sr) * (heavy ? 140 : 70));
    for (let k = 0; k < drops; k++) {
      const at0 = Math.floor(rnd01() * (d.length - 800)),
        f = 1800 + rnd01() * 4000,
        v = 0.02 + rnd01() * 0.05;
      for (let j = 0; j < 600; j++)
        d[at0 + j] += v * Math.sin((2 * Math.PI * f * j) / sr) * Math.exp(-j / 70);
    }
  },
  rainHeavy: (d, sr, ch) => PROC_GEN.rain(d, sr, ch, true),
  rainIn: (d, sr, ch) => {
    PROC_GEN.rain(d, sr, ch);
    let lp = 0;
    for (let i = 0; i < d.length; i++) {
      lp += 0.06 * (d[i] - lp);
      d[i] = lp * 2.2;
    }
  },
  surf: (d, sr, ch) => {
    let lp = 0,
      lp2 = 0;
    const per = 7 + rnd01() * 2;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr,
        ph = ((t + ch * 0.4) % per) / per,
        sw = Math.pow(Math.sin(Math.PI * Math.min(1, ph * 1.4)), 2);
      const x = rnd01() * 2 - 1;
      lp += (0.02 + 0.2 * sw) * (x - lp);
      lp2 += 0.01 * (x - lp2);
      d[i] = lp * 0.5 * (0.2 + sw) + lp2 * 1.5;
    }
  },
  river: (d, sr, ch) => {
    let bp1 = 0,
      bp2 = 0;
    for (let i = 0; i < d.length; i++) {
      const x = rnd01() * 2 - 1;
      bp1 += 0.25 * (x - bp1);
      bp2 += 0.05 * (bp1 - bp2);
      const bub = 0.7 + 0.3 * Math.sin((i / sr) * (9 + ch * 3) + Math.sin((i / sr) * 1.3) * 3);
      d[i] = (bp1 - bp2) * 0.35 * bub;
    }
  },
  insects: (d, sr, ch) => {
    for (let c = 0; c < 4; c++) {
      if ((c + ch) % 2) continue; // half the crickets in each ear
      const f = 4200 + rnd01() * 900,
        gap = 0.5 + rnd01() * 0.6,
        v = 0.02 + rnd01() * 0.02;
      for (let t0 = rnd01() * gap; t0 < d.length / sr - 0.2; t0 += gap * (0.85 + rnd01() * 0.3))
        for (let p = 0; p < 3; p++) {
          const s0 = Math.floor((t0 + p * 0.045) * sr);
          for (let j = 0; j < sr * 0.03; j++) {
            const env = Math.sin((Math.PI * j) / (sr * 0.03));
            d[s0 + j] += v * env * Math.sin((2 * Math.PI * f * j) / sr);
          }
        }
    }
  },
  birds: (d, sr, ch) => {
    for (let t0 = rnd01() * 2; t0 < d.length / sr - 0.5; t0 += 1.2 + rnd01() * 2.5) {
      if (rnd01() < 0.5 === !!ch) continue;
      const notes = 2 + Math.floor(rnd01() * 4),
        base = 2600 + rnd01() * 1800,
        v = 0.012 + rnd01() * 0.012;
      for (let k = 0; k < notes; k++) {
        const s0 = Math.floor((t0 + k * 0.11) * sr),
          len = sr * (0.05 + rnd01() * 0.05),
          up = rnd01() < 0.5 ? 1 : -1;
        let ph = 0;
        for (let j = 0; j < len; j++) {
          const f = base * (1 + up * 0.25 * (j / len)) * (1 + 0.04 * Math.sin(j / 40));
          ph += (2 * Math.PI * f) / sr;
          d[s0 + j] += v * Math.sin((Math.PI * j) / len) * Math.sin(ph);
        }
      }
    }
  },
  drone: (d, sr, ch) => {
    const fs = [36.7, 55, 55.3 + ch * 0.2, 73.4, 110.2],
      vs = [0.05, 0.05, 0.04, 0.025, 0.012];
    let b = 0,
      lp = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      let s = 0;
      for (let k = 0; k < fs.length; k++)
        s +=
          vs[k] * Math.sin(2 * Math.PI * fs[k] * t + k) * (0.7 + 0.3 * Math.sin(t * (0.05 + k * 0.03) + k));
      b = (b + 0.02 * (rnd01() * 2 - 1)) / 1.02;
      lp += 0.004 * (b - lp);
      d[i] = s + lp * 6;
    }
  },
};
function procBuf(k) {
  if (!PROC_GEN[k]) return null;
  if (!PROC[k]) {
    // building one is real work: at most one per tick, so starting the game never stutters
    if (SC.built) return null;
    SC.built = true;
    PROC[k] = mkLoop(k === 'drone' ? 16 : 12, PROC_GEN[k]);
  }
  return PROC[k];
}
// bed id → where it plays (out: muffled indoors, in: inside only) and its synthesized stand-in
const BEDS = {
  amb_city_day: { bus: 'out', proc: 'city', pg: 0.5 },
  amb_city_night: { bus: 'out', proc: 'city', pg: 0.45 },
  amb_wind_low: { bus: 'out', proc: 'wind', pg: 0.5 },
  amb_wind_trees: { bus: 'out', proc: 'trees', pg: 0.6 },
  amb_day_birds: { bus: 'out', proc: 'birds', pg: 0.6 },
  amb_day_cozy: { bus: 'out' },
  amb_winter: { bus: 'out' },
  amb_night_insects: { bus: 'out', proc: 'insects', pg: 0.55 },
  amb_drone_night: { bus: 'out', proc: 'drone', pg: 0.6 },
  amb_surf: { bus: 'out', proc: 'surf', pg: 0.6, pan: 'wx' },
  amb_harbor: { bus: 'out', pan: 'wx' },
  amb_river: { bus: 'out', proc: 'river', pg: 0.6, pan: 'rx' },
  amb_casino: { bus: 'in' },
  amb_bar: { bus: 'in' },
  amb_room: { bus: 'in' },
  wx_rain: { bus: 'wx', proc: 'rain', pg: 0.6 },
  wx_rain_heavy: { bus: 'wx', proc: 'rainHeavy', pg: 0.6 },
  wx_rain_inside: { bus: 'wxIn', proc: 'rainIn', pg: 0.6 },
};
const BED_BUS = () => ({ out: AU.outLP, in: AU.amb, wx: AU.wxLP, wxIn: AU.wx });
function bedTargets(e) {
  const n = nightAmt(),
    day = 1 - n,
    o = e.o ? 1 : 0,
    si = seasonI(),
    rain = S.rain ? 1 : 0,
    storm = stormy() ? 1 : 0,
    inner = e.o ? 1 : 0.22; // outdoor beds still leak in, muffled, when you're inside
  const h = hr(),
    dark = e.dist === 'rail' || e.dist === 'flats' || e.dist === 'harbor' ? 1 : 0,
    casino = $('tbl').style.display === 'flex' || (modalOpen && /Tidewater/.test($('mt').textContent || ''));
  return {
    amb_city_day: (e.o ? e.city * (1 - 0.5 * e.forest) : 0.7) * day * 0.9 * inner,
    amb_city_night: (e.o ? e.city : 0.7) * n * inner,
    amb_wind_low: (0.3 + 0.4 * n) * (1 - 0.5 * e.forest) * (si >= 2 ? 1.25 : 1) * (1 + 0.3 * storm) * inner,
    amb_wind_trees: e.forest * o,
    amb_day_birds:
      e.green *
      day *
      o *
      (h > 5.5 && h < 19 ? 1 : 0) *
      (rain ? 0.15 : 1) *
      (si === 3 ? 0.2 : si === 0 ? 1 : 0.6),
    // a warm, lived-in afternoon (birds, a breeze, kids far off) wherever there's grass and homes
    amb_day_cozy:
      Math.min(1, e.green + 0.4 * e.city) *
      day *
      (h > 7 && h < 19 ? 1 : 0) *
      (rain ? 0 : 1) *
      (si === 3 ? 0 : si === 1 ? 1 : 0.8) *
      (1 - 0.7 * e.forest) *
      (dark ? 0.3 : 1) *
      inner,
    amb_winter: (si === 3 ? 1 : 0) * day * (1 - 0.6 * e.ocean) * (rain ? 0.4 : 1) * inner,
    amb_night_insects: e.green * n * o * (rain ? 0 : 1) * [0.8, 1, 0.55, 0.08][si],
    amb_drone_night: n * n * (0.45 + 0.4 * dark) * inner,
    amb_surf: e.ocean * inner,
    amb_harbor: e.ocean * (e.dist === 'harbor' || e.dist === 'bay' ? 1 : 0.35) * (0.5 + 0.5 * n) * o,
    amb_river: e.river * o,
    amb_casino: casino ? 1 : 0,
    amb_bar: S.scene === 'tavern' && !casino ? 1 : 0,
    amb_room: !e.o && ['home', 'apt', 'motel', 'cabin', 'mansion', 'trap'].includes(S.scene) ? 0.6 : 0,
    wx_rain: rain * o * (storm ? 0.5 : 1),
    wx_rain_heavy: storm * o,
    wx_rain_inside: rain * (1 - o),
  };
}
function bedStart(id, useAsset) {
  const a = AU.ctx,
    B = BEDS[id];
  let vi = useAsset ? Math.floor(Math.random() * asCount(id)) : 0,
    buf = useAsset ? asBuf(id, vi) : procBuf(B.proc);
  if (!buf && useAsset) buf = asBuf(id, (vi = 0));
  if (!buf) return null;
  const s = useAsset ? asLoopSrc(id, vi, buf) : a.createBufferSource(),
    g = a.createGain();
  if (!useAsset) s.buffer = buf;
  s.loop = true;
  s.playbackRate.value = 0.97 + Math.random() * 0.06;
  g.gain.value = 0;
  let node = s;
  let p = null;
  if (B.pan) {
    p = a.createStereoPanner();
    node = node.connect(p);
  }
  node.connect(g).connect(BED_BUS()[B.bus]);
  s.start(0, Math.random() * (s.loopEnd || buf.duration));
  return {
    s,
    g,
    p,
    asset: useAsset,
    idle: 0,
    gain: useAsset ? (AS.def[id] || {}).gain || 0.5 : B.pg || 0.5,
    ph: Math.random() * 6,
  };
}
function bedStop(L) {
  try {
    L.s.stop();
    L.g.disconnect();
  } catch (e) {}
}
function bedsTick(dt, e) {
  const T0 = bedTargets(e),
    t = AU.ctx.currentTime;
  for (const id in BEDS) {
    const want = Math.max(0, Math.min(1, T0[id] || 0)),
      have = asCount(id) > 0 && asReady(id),
      B = BEDS[id];
    let L = SC.beds[id];
    if (want > 0.01 && AS.man !== false) {
      // a recorded bed just finished loading: crossfade from the synthesized one
      if (L && !L.asset && have) {
        L.g.gain.setTargetAtTime(0, t, 1.5);
        L.dying = true;
        SC.beds[id + '~old'] = L;
        L = null;
      }
      if (!L && (have || B.proc)) {
        L = bedStart(id, have);
        if (L) SC.beds[id] = L;
      }
    }
    if (!L) continue;
    L.ph += dt * 0.05;
    const breathe = 0.85 + 0.15 * Math.sin(L.ph); // slow drift so a loop never sits still
    L.g.gain.setTargetAtTime(want * L.gain * breathe, t, want > 0.01 ? 2.5 : 1.8);
    if (L.p) L.p.pan.setTargetAtTime(Math.max(-0.8, Math.min(0.8, (e[B.pan] || 0) / 10)), t, 1);
    L.idle = want > 0.01 ? 0 : L.idle + dt;
    if (L.idle > 8) {
      bedStop(L);
      delete SC.beds[id];
    }
  }
  for (const k in SC.beds)
    if (k.endsWith('~old') && (SC.beds[k].dieT = (SC.beds[k].dieT || 0) + dt) > 6) {
      bedStop(SC.beds[k]);
      delete SC.beds[k];
    }
  // indoors, outdoor sound is heard through walls; rain inside has its own bed
  AU.outLP.frequency.setTargetAtTime(e.o ? 18000 : 380, t, 0.5);
  AU.wxLP.frequency.setTargetAtTime(e.o ? 18000 : 500, t, 0.5);
}

// ----- events in the distance -----
const EVENTS = [
  {
    id: 'ev_siren_far',
    w: (c) => c.city * (c.n ? 1.2 : 0.5) + (S.heat > 50 ? 0.8 : 0),
    d: [25, 45],
    fb: 'siren',
  },
  { id: 'ev_dog_far', w: (c) => c.city * 0.7 + c.green * 0.3, d: [15, 35], fb: 'bark' },
  { id: 'ev_car_pass', w: (c) => c.city * (c.late ? 0.4 : 1.4), d: [5, 12], pass: true, fb: 'car' },
  { id: 'ev_moto_pass', w: (c) => c.city * c.n * 0.4, d: [6, 14], pass: true, fb: 'car' },
  { id: 'ev_train_horn', w: (c) => (c.dist === 'rail' ? 2 : 0.25 * c.n), d: [30, 60], fb: 'horn' },
  { id: 'ev_train_pass', w: (c) => (c.dist === 'rail' ? 1 : 0), d: [10, 20], pass: true, fb: 'train' },
  { id: 'ev_foghorn', w: (c) => c.ocean * (c.n ? 1.4 : 0.5), d: [40, 60], fb: 'foghorn' },
  { id: 'ev_gull', w: (c) => c.ocean * (1 - c.n) * 1.4, d: [8, 25] },
  { id: 'ev_owl', w: (c) => (c.forest * 1.5 + c.green * 0.3) * c.n, d: [12, 30], fb: 'owl' },
  { id: 'ev_coyote', w: (c) => (c.dist === 'canyon' || c.dist === 'mesa' ? 1 : 0) * c.n, d: [40, 60] },
  { id: 'ev_branch', w: (c) => c.forest * c.n, d: [5, 12], fb: 'branch' },
  { id: 'ev_metal', w: (c) => (c.city * 0.5 + c.alley) * c.n * 0.8, d: [10, 25], fb: 'metal' },
  { id: 'ev_glass', w: (c) => c.city * c.n * 0.3, d: [15, 30] },
  { id: 'ev_shout', w: (c) => c.city * c.late * 0.3, d: [15, 30] },
  { id: 'ev_heli', w: (c) => c.city * (c.n * 0.25 + (S.heat > 60 ? 1 : 0)), d: [30, 50], pass: true },
  { id: 'ev_door_far', w: (c) => c.city * 0.3, d: [10, 25] },
  { id: 'wx_thunder', w: (c) => (c.storm ? 3 : 0), d: [30, 80], fb: 'thunder', wx: true },
  {
    id: 'wx_gust',
    w: (c) => (0.3 + c.n * 0.4) * (seasonI() >= 2 ? 1.5 : 1),
    d: [3, 8],
    fb: 'gust',
    wx: true,
  },
];
// Synthesized stand-ins for the events that sound fine without a recording (others wait for one).
const EV_SYNTH = {
  siren: (t) => SFXB.siren(t),
  bark: (t) => SFXB.bark(t),
  car: (t, D) => {
    const a = AU.ctx,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = AU.noise;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 0.8;
    f.frequency.setValueAtTime(380, t);
    f.frequency.linearRampToValueAtTime(700, t + 1.6);
    f.frequency.linearRampToValueAtTime(320, t + 3.4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.25, t + 1.6);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3.6);
    s.connect(f).connect(g).connect(D);
    s.start(t);
    s.stop(t + 3.7);
  },
  train: (t, D) => {
    for (let i = 0; i < 14; i++) {
      akick(t + i * 0.42, 0.12, false, D);
      akick(t + i * 0.42 + 0.12, 0.1, false, D);
    }
    EV_SYNTH.car(t, D);
  },
  horn: (t, D) =>
    [58, 62, 65].forEach((n) =>
      tn(t, amf(n - 12), 2.4, 'sawtooth', 0.025, { lp: 600, a: 0.15, r: 0.8, dest: D }),
    ),
  foghorn: (t, D) => tn(t, 62, 3.5, 'sawtooth', 0.08, { lp: 260, a: 0.4, r: 1.5, dest: D }),
  owl: (t, D) => {
    for (const [o, f] of [
      [0, 390],
      [0.5, 370],
      [0.75, 370],
    ])
      tn(t + o, f, 0.25, 'sine', 0.05, { a: 0.06, r: 0.15, lp: 900, dest: D });
  },
  branch: (t, D) => {
    for (let i = 0; i < 4; i++)
      nz(t + i * 0.03 + Math.random() * 0.02, 0.03, 0.2, 'bandpass', 1800 + i * 500, 3, D);
  },
  metal: (t, D) =>
    [523, 1307, 2211, 3020].forEach((f, i) =>
      tn(t, f * (0.97 + Math.random() * 0.06), 0.9 - i * 0.15, 'sine', 0.03, { r: 1.2, dest: D }),
    ),
  thunder: (t, D) => {
    nz(t, 0.25, 0.4, 'lowpass', 1400, 0.7, D);
    const a = AU.ctx,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = AU.noise;
    s.loop = true;
    f.type = 'lowpass';
    f.frequency.value = 140;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9, t + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 5.5);
    s.connect(f).connect(g).connect(D);
    s.start(t);
    s.stop(t + 5.6);
  },
  gust: (t, D) => {
    const a = AU.ctx,
      s = a.createBufferSource(),
      f = a.createBiquadFilter(),
      g = a.createGain();
    s.buffer = AU.noise;
    s.loop = true;
    f.type = 'bandpass';
    f.Q.value = 0.7;
    f.frequency.setValueAtTime(300, t);
    f.frequency.linearRampToValueAtTime(900, t + 1.8);
    f.frequency.linearRampToValueAtTime(400, t + 4);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.3, t + 1.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 4.2);
    s.connect(f).connect(g).connect(D);
    s.start(t);
    s.stop(t + 4.3);
  },
};
function evPick(e) {
  const n = nightAmt(),
    c = { ...e, n: n > 0.5 ? 1 : n, late: hr() < 5 ? 1 : 0, storm: stormy() };
  const opts = EVENTS.filter(
    (v) => (e.o || v.id === 'wx_thunder') && (asCount(v.id) || (v.fb && EV_SYNTH[v.fb])),
  )
    .map((v) => [v, Math.max(0, v.w(c))])
    .filter((x) => x[1] > 0);
  const tot = opts.reduce((s, x) => s + x[1], 0);
  let r = Math.random() * tot;
  for (const [v, w] of opts) if ((r -= w) <= 0) return v;
  return null;
}
// Play one event at a spot around the player. Returns the event (for tests).
function evPlay(v, e) {
  if (!v) return null;
  const a = AU.ctx,
    far = v.d[0] + Math.random() * (v.d[1] - v.d[0]),
    ang = Math.random() * Math.PI * 2,
    x = S.px + Math.cos(ang) * far * T,
    y = S.py + Math.sin(ang) * far * T,
    sp = auSpatial(x, y),
    f = a.createBiquadFilter(),
    p = a.createStereoPanner(),
    g = a.createGain(),
    t = a.currentTime + 0.05;
  f.type = 'lowpass';
  f.frequency.value = e.o ? sp.lp : 450;
  p.pan.value = v.pass ? (Math.random() < 0.5 ? -0.85 : 0.85) : sp.pan;
  g.gain.value = Math.max(0.12, sp.gain * 2.2) * (e.o ? 1 : 0.5);
  const bus = v.wx ? AU.wxLP : AU.fx;
  f.connect(p).connect(g).connect(bus);
  // distant things ring out a little more
  if (v.wx || far > 20) {
    const r = a.createGain();
    r.gain.value = 0.35;
    g.connect(r).connect(AU.rvIn);
  }
  const panTo = v.pass ? -p.pan.value : null;
  if (!asPlay(v.id, { dest: f, gain: 1, pan: null })) {
    if (v.fb && EV_SYNTH[v.fb]) {
      AU.dest = f;
      try {
        EV_SYNTH[v.fb](t, f);
      } catch (err) {}
      AU.dest = null;
    }
  }
  if (panTo != null) p.pan.linearRampToValueAtTime(panTo, t + (v.id === 'ev_train_pass' ? 9 : 3.5));
  setTimeout(() => {
    try {
      f.disconnect();
      g.disconnect();
    } catch (err) {}
  }, 14000);
  SC.lastEv = v.id;
  return v;
}
function eventsTick(dt, e) {
  SC.evNext -= dt;
  if (SC.evNext > 0) return;
  const n = nightAmt();
  // irregular gaps, shorter at night and in storms
  SC.evNext = (stormy() ? 6 : 12) + Math.random() * (n > 0.5 ? 22 : 34);
  if (!running || modalOpen) return;
  evPlay(evPick(e), e);
}

// ----- footsteps that match the ground -----
const STEP_TILE = {
  0: 'grass',
  13: 'grass',
  10: 'grass',
  1: 'concrete',
  2: 'concrete',
  4: 'concrete',
  5: 'concrete',
  9: 'concrete',
  12: 'concrete',
  6: 'wood',
  8: 'dirt',
  14: 'dirt',
  15: 'gravel',
  16: 'sand',
};
function stepSurface() {
  if (S.scene !== 'town') {
    const s = S.scene;
    if (s === 'wh' || s === 'laundry' || s === 'run' || s === 'jail') return 'concrete';
    if (s === 'arcade' || s === 'mansion' || s === 'court') return 'carpet';
    return 'wood';
  }
  const t = at(Math.floor(S.px / T), Math.floor((S.py + 4) / T)),
    s = STEP_TILE[t] || 'concrete';
  return S.rain && s === 'concrete' && Math.random() < 0.45 ? 'puddle' : s;
}
function stepSfx() {
  const s = stepSurface(),
    run = typeof MV !== 'undefined' && MV.run;
  if (asPlay('step_' + s, { gain: run ? 1 : 0.75, jitter: 0.1 })) return s;
  if (asPlay('step_concrete', { gain: run ? 1 : 0.75, jitter: 0.1 }) && s === 'concrete') return s;
  AU.dest = AU.ply;
  try {
    stepSynth(AU.ctx.currentTime + 0.01, s);
  } catch (e) {}
  AU.dest = null;
  return s;
}

// ----- music made of recorded songs -----
// Each theme (from musicWant) picks a playlist that fits the season, the place and the hour.
// One song plays at a time, a couple of passes each, crossfading to the next; every few songs
// the music rests and only a soft pad (or nothing) is left, so the city can breathe.
const SEASON_SONG = ['song_spring', 'song_summer', 'song_fall', 'song_winter'];
const SONG_NAMES = {
  song_spring: 'Spring morning',
  song_summer: 'Summer haze',
  song_fall: 'Autumn walk',
  song_winter: 'Snow day',
  song_home: 'Home sweet home',
  song_beach: 'Boardwalk breeze',
  song_canyon: 'Canyon calm',
  song_evening: 'Golden hour',
  song_night: 'Midnight drift',
  song_neon: 'Neon rain',
  song_tense: 'Low tide',
  song_lounge: 'Casino lounge',
  song_arcade: 'Arcade glow',
  song_noir: 'Smoke and rain',
  song_cozyjazz: 'Easy street',
  song_detective: 'Who did it',
  mus_keys_day: 'Lazy keys',
  mus_guitar_day: 'Porch guitar',
  mus_pad_night: 'After hours',
};
const HOME_SCENES = ['home', 'mansion', 'apt', 'motel', 'cabin'];
function songList(want) {
  const live = typeof S !== 'undefined' && S && running, // the title screen has no game yet
    si = live ? seasonI() : 0,
    ss = SEASON_SONG[si],
    h = live ? hr() : 21,
    home = live && HOME_SCENES.includes(S.scene),
    d = live && S.scene === 'town' && typeof curDist === 'function' ? curDist().id : '',
    eve = h >= 17 && h < 20;
  switch (want) {
    case 'chip':
      if (live && S.scene === 'arcade') return ['song_arcade'];
      if (d === 'board') return ['song_beach', 'mus_keys_day', 'song_cozyjazz', ss];
      if (d === 'canyon') return ['song_canyon', 'mus_guitar_day'];
      return home
        ? ['mus_keys_day', 'song_cozyjazz', 'mus_guitar_day', 'song_home']
        : ['mus_keys_day', 'song_cozyjazz', 'mus_guitar_day', ss];
    case 'lofi':
      if (home)
        return eve
          ? ['song_home', 'song_evening', 'song_detective']
          : ['song_home', 'song_cozyjazz', ss, 'mus_keys_day'];
      if (eve) return ['song_evening', 'song_detective', ss];
      if (d === 'board' || d === 'harbor') return ['song_beach', 'song_cozyjazz', ss];
      if (d === 'mesa' || d === 'canyon') return ['song_canyon', ss];
      return [ss, 'song_cozyjazz', ss, 'song_home', 'mus_guitar_day', 'song_cozyjazz'];
    case 'lounge':
      return ['song_lounge'];
    case 'neon':
      // night districts: smoky jazz first, the synth song now and then
      return eve
        ? ['song_evening', 'song_detective', 'song_noir', 'song_lounge']
        : ['song_noir', 'song_night', 'song_noir', 'song_evening', 'song_neon'];
    case 'trap':
      // the rough side at night: noir and detective jazz, the trap song only some of the time
      return ['song_noir', 'song_detective', 'song_night', 'song_tense', 'song_detective'];
    case 'night':
      return home
        ? ['song_night', 'mus_pad_night', 'song_home']
        : ['song_night', 'song_noir', 'mus_pad_night'];
  }
  return [];
}
const restPad = (want) =>
  want === 'night' || want === 'neon' || want === 'trap' ? 'mus_pad_night' : 'mus_pad_day';
// true when at least one recorded song for the theme is loaded (then the sequencer stands down)
function stemsCover(want) {
  if (!want) return false;
  let ok = false;
  for (const id of songList(want)) if (asCount(id) && asReady(id)) ok = true;
  return ok;
}
const stemsNow = () => {
  const M = SC.stem;
  if (!M.theme) return null;
  if (M.resting) return 'a quiet moment';
  return M.cur ? SONG_NAMES[M.cur.id] || null : null;
};
// loop points come from the manifest: the exact length of the loop, measured when it was made
function asLoopSrc(id, i, b) {
  const s = AU.ctx.createBufferSource(),
    f = AS.man && AS.man.files && AS.man.files[id],
    len = f && f.len && f.len[i];
  s.buffer = b;
  s.loop = true;
  if (len && len < b.duration) {
    s.loopStart = 0;
    s.loopEnd = len;
  }
  return s;
}
function stemStart(id, lvl) {
  const n = asCount(id);
  if (!n) return null;
  const M = SC.stem;
  let i = Math.floor(Math.random() * n),
    b = null;
  for (let j = 0; j < n && !b; j++) {
    const k = (i + j) % n;
    if (n > 1 && M.last === id + '#' + k && j < n - 1) continue;
    b = asBuf(id, k);
    if (b) i = k;
  }
  if (!b) return null;
  M.last = id + '#' + i;
  const a = AU.ctx,
    t = a.currentTime,
    s = asLoopSrc(id, i, b),
    g = a.createGain(),
    def = AS.def[id] || {},
    f = AS.man && AS.man.files && AS.man.files[id],
    trim = f && f.trim && f.trim[i] ? Math.pow(10, f.trim[i] / 20) : 1;
  g.gain.value = 0;
  // tone per song (manifest eq: [low shelf dB, high shelf dB]) takes the boom and the sizzle off
  // the busier recordings, so every song sits in the same warm, soft place
  let src = s;
  if (def.eq) {
    const lo = a.createBiquadFilter(),
      hi = a.createBiquadFilter();
    lo.type = 'lowshelf';
    lo.frequency.value = 140;
    lo.gain.value = def.eq[0] || 0;
    hi.type = 'highshelf';
    hi.frequency.value = 5500;
    hi.gain.value = def.eq[1] || 0;
    src = s.connect(lo).connect(hi);
  }
  src.connect(g).connect(AU.mus);
  s.start(t + 0.05);
  // trim evens out takes of the same song that came out louder or quieter than the others
  g.gain.setTargetAtTime(lvl * (def.gain || 0.45) * trim, t, 2.2);
  const len = (s.loopEnd || b.duration) / 1;
  return { id, s, g, len };
}
function stemStop(L, fade) {
  if (!L) return;
  const t = AU.ctx.currentTime;
  L.g.gain.setTargetAtTime(0, t, fade || 2);
  setTimeout(
    () => {
      try {
        L.s.stop();
        L.g.disconnect();
      } catch (e) {}
    },
    (fade || 2) * 5000,
  );
}
function stemsTick(dt) {
  const M = SC.stem;
  let want = AU.set.music ? musicWant() : null;
  if (want && !stemsCover(want)) want = null;
  const list = want ? songList(want) : [];
  const listKey = list.join(',');
  if (want !== M.theme || listKey !== M.listKey) {
    // a new place or time: move to a song that fits it, unless the one playing already does
    const keep = M.cur && list.includes(M.cur.id) && !M.resting;
    M.theme = want;
    M.listKey = listKey;
    if (!keep) {
      stemStop(M.cur, 2.5);
      M.cur = null;
      M.resting = false;
      stemStop(M.pad, 2.5);
      M.pad = null;
      M.left = 0;
    }
  }
  if (!want) {
    stemStop(M.cur, 2.5);
    stemStop(M.pad, 2.5);
    M.cur = M.pad = null;
    return;
  }
  M.left -= dt;
  if (M.left > 0) return;
  if (M.resting || !M.cur) {
    // pick the next song: not the one just heard if there's a choice
    stemStop(M.pad, 3);
    M.pad = null;
    const ready = list.filter((id) => asCount(id) && asReady(id));
    let pick = ready.filter((id) => id !== M.prev);
    if (!pick.length) pick = ready;
    if (!pick.length) return;
    const id = pick[Math.floor(Math.random() * pick.length)];
    const L = stemStart(id, 1);
    if (!L) return;
    M.cur = L;
    M.prev = id;
    M.resting = false;
    M.songs = (M.songs || 0) + 1;
    // two or three passes, about a minute or two
    M.left = Math.max(45, L.len * (2 + Math.floor(Math.random() * 2)));
    return;
  }
  // the song has had its time: rest after every two or three songs, else go straight to the next
  stemStop(M.cur, 3);
  M.cur = null;
  if (M.songs >= 2 + Math.floor(Math.random() * 2)) {
    M.songs = 0;
    M.resting = true;
    M.left = 30 + Math.random() * 40;
    const pad = restPad(want);
    if (asCount(pad) && asReady(pad)) M.pad = stemStart(pad, 0.55);
  } else M.left = 3;
}

// ----- the tick -----
function scapeTick(dt) {
  if (!AU.on || typeof S === 'undefined' || !S || typeof running === 'undefined') return;
  SC.built = false;
  SC.envT -= dt;
  if (!SC.env || SC.envT <= 0) {
    SC.env = running ? scapeEnv() : { o: false, city: 0, green: 0, forest: 0, ocean: 0, river: 0 };
    SC.envT = 0.6;
    auRoom(scapeRoom(SC.env));
  }
  if (running) {
    bedsTick(dt, SC.env);
    eventsTick(dt, SC.env);
  } else for (const id in SC.beds) SC.beds[id].g.gain.setTargetAtTime(0, AU.ctx.currentTime, 1);
  stemsTick(dt);
}
