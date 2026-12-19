'use strict';
// Headless harness: boots the real game (index.html + css/ + js/, unchanged) in Node under jsdom.
//
//   const { boot } = require('./harness');
//   const sim = await boot({ seed: 3 });
//   sim.newGame();                  // title screen -> new game, like a player (skips the first-day tips)
//   sim.ev('S.day');                // evaluate in the game's global scope
//   sim.advance(60);                // 60 s of game time (about 3 game hours) with nothing drawn
//   sim.realtime(2000, () => done); // run the browser loop (frames, timers) for 2 s of virtual time
//   sim.close();
//
// What is faked, and why:
// - canvas 2D contexts are a do-nothing Proxy (jsdom has no canvas); nothing is drawn.
// - There is no AudioContext, so the game runs silent (it already handles that).
// - localStorage is in memory (jsdom refuses it on file://), so a run never touches a real save.
// - innerText maps to textContent (jsdom has no layout, so no innerText).
// - Math.random is seeded before any game script runs (all game randomness goes through rnd()).
// - Timers, requestAnimationFrame, performance.now and Date run on a fake clock (@sinonjs/fake-timers),
//   so time only moves when the harness moves it and a run is the same every time for the same seed.
// - Animation frames (the game's main loop in js/main.js, minigame loops, effects) are held back while
//   advance() steps update() directly, so time is never counted twice and nothing is drawn. realtime()
//   releases them and runs the browser loop, for minigames that live on frames.
// There is no layout: getBoundingClientRect, offsetWidth and scrollHeight are 0.
const path = require('path');
const fs = require('fs');
const { JSDOM, VirtualConsole } = require('jsdom');
const FakeTimers = require('@sinonjs/fake-timers');

const ROOT = path.resolve(__dirname, '..', '..');
const INDEX = path.join(ROOT, 'index.html');

// Same generator as __dev.seed (mulberry32), so a seed means the same thing in the browser and here.
function seeded(n) {
  let a = n >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A do-nothing object that can stand in for a canvas context or an audio graph: every property is a
// function that returns the same object, so chains like ctx.createLinearGradient().addColorStop() work.
function makeNoop() {
  const fakeImage = () => ({ data: new Uint8ClampedArray(4), width: 1, height: 1 });
  const target = function () {};
  const special = {
    canvas: { width: 800, height: 600 },
    measureText: () => ({ width: 8, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 }),
    getImageData: fakeImage,
    createImageData: fakeImage,
    currentTime: 0,
    sampleRate: 44100,
    state: 'running',
    then: undefined, // not a promise
    [Symbol.toPrimitive]: () => 0,
  };
  const noop = new Proxy(target, {
    get: (t, k) => (k in special ? special[k] : noop),
    set: () => true,
    apply: () => noop,
    construct: () => noop,
  });
  return noop;
}

function installStubs(w, seed) {
  if (seed != null) w.Math.random = seeded(seed);
  const noop = makeNoop();
  w.CanvasRenderingContext2D = function CanvasRenderingContext2D() {};
  w.HTMLCanvasElement.prototype.getContext = () => noop;
  w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,';
  w.HTMLCanvasElement.prototype.toBlob = (cb) => cb && cb(null);
  // No Web Audio: the game checks for it and runs silent (initAudio in js/core/audio.js). A stub would
  // make the ambience code synthesise noise buffers sample by sample, which costs more than the game.
  w.AudioContext = w.webkitAudioContext = undefined;
  w.Audio = function Audio() {
    return noop;
  };
  w.matchMedia = (q) => ({
    matches: false,
    media: q,
    addListener() {},
    removeListener() {},
    addEventListener() {},
    removeEventListener() {},
  });
  const mem = new Map();
  Object.defineProperty(w, 'localStorage', {
    configurable: true,
    value: {
      getItem: (k) => (mem.has(k) ? mem.get(k) : null),
      setItem: (k, v) => mem.set(k, String(v)),
      removeItem: (k) => mem.delete(k),
      clear: () => mem.clear(),
      key: (i) => [...mem.keys()][i] ?? null,
      get length() {
        return mem.size;
      },
    },
  });
  Object.defineProperty(w.HTMLElement.prototype, 'innerText', {
    configurable: true,
    get() {
      return this.textContent;
    },
    set(v) {
      this.textContent = v;
    },
  });
  if (!w.HTMLElement.prototype.scrollIntoView) w.HTMLElement.prototype.scrollIntoView = () => {};
  w.scrollTo = () => {};
  // Automated, like Playwright: the game skips the character creator for automation (startNew in js/main.js)
  Object.defineProperty(w.navigator, 'webdriver', { configurable: true, get: () => true });
  if (!w.navigator.vibrate) w.navigator.vibrate = () => false;
}

/**
 * Boot the game. Resolves once every script has run and the title screen is up.
 * @param {object} o
 * @param {number} [o.seed=1]   seed for Math.random; null leaves it unseeded
 * @param {string} [o.query]    query string for the page (default 'dev=1', which loads __dev)
 * @param {string[]} [o.scripts] extra files to evaluate in the game's scope after boot (e.g. a bot)
 * @param {boolean} [o.draw=false] keep the world, HUD and hotbar drawing calls during realtime(); off by
 *   default since nothing can see them and they cost more than the game logic
 */
async function boot(o = {}) {
  const seed = o.seed === undefined ? 1 : o.seed;
  const query = o.query == null ? 'dev=1' : o.query;
  const errors = [];
  const vc = new VirtualConsole();
  vc.on('jsdomError', (e) => {
    const msg = String((e && e.message) || e);
    if (/Could not parse CSS stylesheet/.test(msg)) return; // jsdom's CSS parser, not the game
    if (/Could not load link: "https?:/.test(msg)) return; // a web font or other remote stylesheet failed to download, not the game
    errors.push(msg + (e && e.detail && e.detail.stack ? '\n' + String(e.detail.stack).slice(0, 600) : ''));
  });
  let clock = null;
  let parked = []; // animation-frame callbacks held while the harness steps time itself
  let live = false;
  const dom = await JSDOM.fromFile(INDEX, {
    url: 'file://' + INDEX.replace(/\\/g, '/') + (query ? '?' + query : ''),
    runScripts: 'dangerously',
    resources: 'usable',
    pretendToBeVisual: true,
    virtualConsole: vc,
    beforeParse(w) {
      installStubs(w, seed);
      clock = FakeTimers.withGlobal(w).install({
        now: 1_700_000_000_000,
        toFake: [
          'setTimeout',
          'clearTimeout',
          'setInterval',
          'clearInterval',
          'requestAnimationFrame',
          'cancelAnimationFrame',
          'performance',
          'Date',
        ],
        loopLimit: 100000,
      });
      const raf = w.requestAnimationFrame;
      // Outside realtime() nothing is drawn: frame callbacks wait until the next realtime() call. This also
      // matches the browser bot, which runs a whole day inside one synchronous call where no frame can fire.
      w.requestAnimationFrame = (cb) => {
        if (!live) {
          parked.push(cb);
          return 0;
        }
        return raf(cb);
      };
    },
  });
  const w = dom.window;
  await new Promise((res) => {
    if (w.document.readyState === 'complete') return res();
    w.addEventListener('load', () => res());
  });
  const ev = (src) => w.eval(src);
  // Per-system random streams (weather, buyers, cops, loot, market, fishing, crime) where the game has them,
  // so a change in one system does not reshuffle the others' rolls. Math.random stays seeded for the rest.
  if (seed != null && typeof w.seedRng === 'function') w.seedRng(seed);
  if (!o.draw) for (const f of ['render', 'drawHUD', 'drawHotbar']) if (typeof w[f] === 'function') w[f] = () => {};
  const sim = {
    w,
    dom,
    clock,
    seed,
    errors,
    ev,
    /** Step the simulation by sec of game time, calling update() directly (nothing is drawn). */
    advance(sec, step = 0.5) {
      const update = w.update,
        hook = w.__simStep; // a page-side per-step hook for bot skills (tools/sim/skills/street.js)
      let owed = 0; // ms of clock time not yet ticked: the clock catches up in chunks, which is much cheaper
      let st = (hook && hook(0)) || step;
      for (let t = 0; t < sec - 1e-9; ) {
        const dt = Math.min(st, sec - t);
        update(dt);
        t += dt;
        // the hook may ask for smaller steps for a while (a chase is decided in fractions of a second)
        st = (hook && hook(dt)) || step;
        owed += dt * 1000;
        // with a timer waiting, keep the clock within 100 ms of the game; with none, catch up every 5 s
        if (owed >= (clock.countTimers() ? 100 : 5000)) {
          clock.tick(Math.round(owed));
          owed = 0;
        }
      }
      if (owed) clock.tick(Math.round(owed));
    },
    /**
     * Run the browser loop on the fake clock for up to ms of virtual time, one 16 ms frame at a time.
     * onFrame runs after each frame; return true from it to stop early. Returns the virtual ms used.
     */
    realtime(ms, onFrame) {
      live = true;
      const held = parked;
      parked = [];
      for (const cb of held) w.requestAnimationFrame(cb);
      let used = 0;
      try {
        while (used < ms) {
          clock.tick(16);
          used += 16;
          if (onFrame && onFrame()) break;
        }
      } finally {
        live = false;
      }
      return used;
    },
    key(type, key) {
      w.dispatchEvent(new w.KeyboardEvent(type, { key, bubbles: true, cancelable: true }));
    },
    /** Press a footer or modal button whose text matches re. Returns true if one was clicked. */
    click(re) {
      const b = [...w.document.querySelectorAll('#foot button, #modal button')].find(
        (x) => re.test(x.textContent) && !x.disabled,
      );
      if (b) b.click();
      return !!b;
    },
    /** Title screen -> a new game, the way playbot.py starts one (the first-day tips are skipped). */
    newGame() {
      w.document.getElementById('btnNew').click();
      sim.realtime(500);
      // the intro cutscene, then the first-day tips offer
      ev("typeof CS!=='undefined'&&CS&&csEnd()");
      sim.realtime(500);
      sim.click(/know what/i);
      sim.realtime(300);
      return ev('typeof S!=="undefined"&&S.day');
    },
    close() {
      try {
        clock.uninstall();
      } catch (e) {}
      w.close();
    },
  };
  for (const f of o.scripts || []) ev(fs.readFileSync(path.resolve(f), 'utf8'));
  return sim;
}

module.exports = { boot, seeded, ROOT };
