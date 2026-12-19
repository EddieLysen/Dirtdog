'use strict';
// Lets the minigame agents in tools/sim/agents play the real page, unchanged.
//
// The agents are written for the headless harness: they call sim.ev(src) and get the answer back at once,
// press keys with sim.w.dispatchEvent(new KeyboardEvent(...)) and wait one frame with sim.realtime(16).
// Playwright only answers asynchronously, so an agent runs here in a worker thread with a stand-in `sim`
// whose calls block (Atomics.wait) while the main thread does the real work: evaluating in the page and
// pressing real keys with Playwright. realtime(ms) sleeps real time, paced so the agent's own clock keeps up
// with the wall clock (one step per display frame).
//
//   const { playAgent } = require('./bridge');
//   await playAgent(page, 'hold', { skill: 'median', seed: 3 });  // -> the agent's result
const path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const AGENTS = path.join(__dirname, '..', 'sim', 'agents');
const BUF = 1 << 20; // room for one answer from the page (JSON)

// Playwright key names for the keys the agents and the game use
const KEY = { ' ': 'Space', e: 'e', enter: 'Enter', escape: 'Escape' };
const pwKey = (k) => KEY[k.toLowerCase()] || (k.length === 1 ? k.toLowerCase() : k);

/** Evaluate game-scope code in the page (?dev=1 provides __devBridge). */
const evIn = (page, src) => page.evaluate((s) => window.__devBridge(s), src);

// ---------- main thread ----------
function playAgent(page, game, opts = {}) {
  const sab = new SharedArrayBuffer(BUF + 8);
  const flag = new Int32Array(sab, 0, 2);
  const bytes = new Uint8Array(sab, 8);
  const worker = new Worker(__filename, { workerData: { sab, game, opts } });
  const answer = (v) => {
    const s = Buffer.from(JSON.stringify(v === undefined ? null : v));
    if (s.length > BUF) throw new Error('answer too big');
    bytes.set(s);
    flag[1] = s.length;
    Atomics.store(flag, 0, 1);
    Atomics.notify(flag, 0);
  };
  const held = new Set();
  return new Promise((resolve, reject) => {
    worker.on('message', async (m) => {
      if (m.done) {
        for (const k of held) await page.keyboard.up(k).catch(() => {});
        worker.terminate();
        return m.error ? reject(new Error(m.error)) : resolve(m.result);
      }
      try {
        let v = null;
        if (m.op === 'ev') v = await evIn(page, m.src);
        else if (m.op === 'key') {
          const k = pwKey(m.key);
          if (m.down) {
            held.add(k);
            await page.keyboard.down(k);
          } else {
            held.delete(k);
            await page.keyboard.up(k);
          }
        } else if (m.op === 'press') await page.keyboard.press(pwKey(m.key));
        else if (m.op === 'click') v = await clickText(page, new RegExp(m.re, m.flags));
        answer({ v });
      } catch (e) {
        answer({ error: String(e && e.message) });
      }
    });
    worker.on('error', reject);
  });
}

/** Click the first enabled menu button whose text matches, with a real mouse click. */
async function clickText(page, re) {
  const btns = page.locator('#foot button:enabled, #modal button:enabled');
  const n = await btns.count();
  for (let i = 0; i < n; i++) {
    const b = btns.nth(i);
    if (!re.test(await b.innerText().catch(() => ''))) continue;
    try {
      await b.click({ timeout: 1500 });
    } catch (e) {
      await b.evaluate((el) => el.click()).catch(() => {});
    }
    return true;
  }
  return false;
}

// ---------- worker thread ----------
function workerMain() {
  const { sab, game, opts } = workerData;
  const flag = new Int32Array(sab, 0, 2);
  const bytes = new Uint8Array(sab, 8);
  const call = (msg) => {
    Atomics.store(flag, 0, 0);
    parentPort.postMessage(msg);
    Atomics.wait(flag, 0, 0);
    const r = JSON.parse(Buffer.from(bytes.slice(0, flag[1])).toString());
    if (r.error) throw new Error(r.error);
    return r.v;
  };
  const nap = new Int32Array(new SharedArrayBuffer(4));
  const sleep = (ms) => ms > 0 && Atomics.wait(nap, 0, 0, ms);
  let due = Date.now();
  class KeyboardEvent {
    constructor(type, o = {}) {
      this.type = type;
      this.key = o.key;
    }
  }
  const sim = {
    // an agent casting a line calls interact(): make that the real E press
    ev: (src) => (/^\s*interact\(\)\s*;?\s*$/.test(src) ? call({ op: 'press', key: 'e' }) : call({ op: 'ev', src })),
    realtime(ms, until) {
      const end = Date.now() + ms;
      if (until) {
        while (Date.now() < end) {
          if (until()) return;
          sleep(16);
        }
        return;
      }
      // keep the agent's frame clock in step with the wall clock; if the page fell far behind, start over
      due = Math.max(due + ms, Date.now() - 200);
      sleep(due - Date.now());
    },
    click: (re) => call({ op: 'click', re: re.source, flags: re.flags }),
    key: (type, k) => call({ op: 'key', key: k, down: type === 'keydown' }),
    w: {
      KeyboardEvent,
      dispatchEvent: (e) => (call({ op: 'key', key: e.key, down: e.type === 'keydown' }), true),
    },
  };
  try {
    const G = require(AGENTS);
    const fn = {
      lock: G.playLock,
      hold: G.playHold,
      fishing: G.playFishing,
      fight: G.playFight,
      crates: G.playCrates,
    }[game];
    if (!fn) throw new Error('no agent for ' + game);
    due = Date.now();
    const result = fn(sim, opts);
    parentPort.postMessage({ done: true, result });
  } catch (e) {
    parentPort.postMessage({ done: true, error: e && e.stack ? e.stack : String(e) });
  }
}

if (!isMainThread && workerData && workerData.sab) workerMain();

/** True when the minigame agents (tools/sim/agents, PR 126) are in this checkout. */
function agentsAvailable() {
  try {
    require.resolve(AGENTS);
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { playAgent, clickText, evIn, pwKey, agentsAvailable };
