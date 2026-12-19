'use strict';
// Dev tools (js/dev/dev.js) mute toasts until this time while they change state.
let devQuietUntil = 0;
// ---------- helpers ----------
const hash = (x, y, s = 0) => {
  let h = (x * 374761393 + y * 668265263 + s * 982451653) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
// ---------- randomness ----------
// rnd(stream) returns a number in [0, 1). Unseeded (live play), every stream is Math.random,
// so the stream key changes nothing. Once seedRng(n) is called (the headless sim, or tests),
// each stream gets its own PRNG seeded from n and its key, so extra rolls in one system
// (say, more cop checks) don't shift the rolls of another (say, fishing).
// Streams: weather, buyers, cops, loot, market, fishing, crime; anything else is 'misc'.
let rngSeed = null;
const rngStreams = {};
function rngMake(seed, key) {
  let a = seed >>> 0;
  for (let i = 0; i < key.length; i++) a = Math.imul(a ^ key.charCodeAt(i), 2654435761) >>> 0;
  a = a || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// seedRng(n) seeds every stream; seedRng(null) goes back to Math.random.
function seedRng(n) {
  for (const k in rngStreams) delete rngStreams[k];
  rngSeed = n == null ? null : Number(n) >>> 0;
  return rngSeed;
}
const rnd = (k = 'misc') => {
  if (rngSeed === null) return Math.random();
  return (rngStreams[k] || (rngStreams[k] = rngMake(rngSeed, k)))();
};
const pick = (a, k) => a[Math.floor(rnd(k) * a.length)];
const pick2 = (a, f) => a[Math.floor(f) % a.length];
const randn = (k) => {
  let u = 0,
    v = 0;
  while (!u) u = rnd(k);
  while (!v) v = rnd(k);
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// ---------- DAY HOOKS ----------
// How a system hears that time has passed. Each system registers from its own file:
//   onNight(fn, order)    bedtime, before the day number changes: fn(where)
//   onMorning(fn, order)  the new day, after plants, heat and weather: fn(where, ctx)
//   onHour(fn, order)     the clock passed an hour while playing: fn(hour)
//   onTick(fn, order)     about twice a second while playing
// endDay() (js/world/interactions.js) runs the night and morning lists; update() (js/world/update.js) runs
// the other two. Hooks run from the lowest order number to the highest, whatever order the files load in.
// THE ORDER MATTERS: hooks draw from the game's seeded random streams and read what earlier hooks
// changed, so moving one changes how every seeded run plays out. Give a new hook a number of its own, after
// the ones it depends on (tests/test_day_hooks.py lists the order and fails on a duplicate number).
const DAY_HOOKS = { night: [], morning: [], hour: [], tick: [] };
function hookAdd(list, fn, order) {
  if (typeof fn !== 'function' || typeof order !== 'number')
    throw new Error('hook needs a function and an order number');
  const L = DAY_HOOKS[list];
  let i = L.length;
  while (i > 0 && L[i - 1].order > order) i--;
  L.splice(i, 0, { fn, order });
}
const onNight = (fn, order) => hookAdd('night', fn, order);
const onMorning = (fn, order) => hookAdd('morning', fn, order);
const onHour = (fn, order) => hookAdd('hour', fn, order);
const onTick = (fn, order) => hookAdd('tick', fn, order);
const runNight = (where) => DAY_HOOKS.night.forEach((h) => h.fn(where));
const runMorning = (where, ctx) => DAY_HOOKS.morning.forEach((h) => h.fn(where, ctx));
const runHour = (h) => DAY_HOOKS.hour.forEach((x) => x.fn(h));
const runChecks = () => DAY_HOOKS.tick.forEach((h) => h.fn()); // (runTick is the Tunnels' frame step)
// One shared formatter: same output as toLocaleString(), but much cheaper (the HUD calls this every frame).
const NUMFMT = new Intl.NumberFormat();
const fmt = (n) => '$' + NUMFMT.format(Math.floor(n));
// Sets an element's text only when it changed, so per-frame UI code doesn't touch the DOM for nothing.
function setText(el, t) {
  t = String(t);
  if (el.textContent !== t) el.textContent = t;
}
function shade(hex, a) {
  let n = parseInt(hex.slice(1), 16),
    r = n >> 16,
    g = (n >> 8) & 255,
    b = n & 255;
  if (a < 0) {
    r *= 1 + a;
    g *= 1 + a;
    b *= 1 + a;
  } else {
    r += (255 - r) * a;
    g += (255 - g) * a;
    b += (255 - b) * a;
  }
  return (
    '#' +
    [r, g, b]
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}
const mk = (w, h) => {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  g.imageSmoothingEnabled = false;
  return [c, g];
};
const $ = (id) => document.getElementById(id);
