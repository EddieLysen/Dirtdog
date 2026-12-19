'use strict';
// Runs inside the game page after the async bot (see transform.js). Gives the bot real input instead of its
// shortcuts: __ap.tp walks with held arrow keys along a tile path, __ap.tick waits real time while the game
// runs itself, interact() is a real E press and button clicks are real mouse clicks. Every key and click goes
// out through window.__uibInput, which run.js provides; it performs them with Playwright, so the browser
// sees the same input events a person makes.
(() => {
  const A = window.__ap;
  const T = 16;
  const input = (o) => window.__uibInput(o);
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const stats = { walks: 0, walkedSec: 0, noPath: 0, stuck: 0, interrupted: 0, uses: 0, clicks: 0, clickMiss: 0 };
  let tag = 0;

  // ---------- walking ----------
  // A walkable-tile grid for the town, rebuilt when the day or the open gates change (the idea of tools/sim/api.js).
  let grid = null,
    gridKey = '';
  function walkGrid() {
    const key = S.day + '|' + GATES.map((g) => (gateOpen(g.id) ? 1 : 0)).join('');
    if (grid && key === gridKey) return grid;
    const scene = S.scene;
    S.scene = 'town';
    const free = new Uint8Array(MW * MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) free[y * MW + x] = boxFree(x * T + 8, y * T + 10) ? 1 : 0;
    S.scene = scene;
    grid = { free };
    gridKey = key;
    return grid;
  }
  function nearestFree(g, tx, ty) {
    for (let r = 0; r < 6; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = tx + dx,
            y = ty + dy;
          if (x >= 0 && y >= 0 && x < MW && y < MH && g.free[y * MW + x]) return [x, y];
        }
    return null;
  }
  // 8-way breadth-first path between tiles (diagonals only where both side tiles are open), with straight
  // runs merged so the walker holds one set of keys per leg, as a person would
  function path(x0, y0, x1, y1) {
    const g = walkGrid();
    const a = nearestFree(g, Math.floor(x0 / T), Math.floor(y0 / T)),
      b = nearestFree(g, Math.floor(x1 / T), Math.floor(y1 / T));
    if (!a || !b) return null;
    const free = g.free,
      start = a[1] * MW + a[0],
      goal = b[1] * MW + b[0];
    const prev = new Int32Array(MW * MH).fill(-1);
    prev[start] = start;
    const q = new Int32Array(MW * MH);
    let h = 0,
      t = 0;
    q[t++] = start;
    while (h < t) {
      const c = q[h++];
      if (c === goal) break;
      const cx = c % MW,
        cy = (c / MW) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          if (!dx && !dy) continue;
          const nx = cx + dx,
            ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
          const n = ny * MW + nx;
          if (prev[n] >= 0 || !free[n]) continue;
          if (dx && dy && !(free[cy * MW + nx] && free[ny * MW + cx])) continue;
          prev[n] = c;
          q[t++] = n;
        }
    }
    if (prev[goal] < 0) return null;
    const cells = [];
    for (let c = goal; c !== start; c = prev[c]) cells.push(c);
    cells.reverse();
    const out = [];
    let pc = start;
    cells.forEach((c, i) => {
      const nx = cells[i + 1];
      const d1 = c - pc,
        d2 = nx == null ? null : nx - c;
      if (d1 !== d2) out.push([(c % MW) * T + 8, ((c / MW) | 0) * T + 10]);
      pc = c;
    });
    return out;
  }

  let held = [];
  async function hold(keys) {
    const k = keys.slice().sort();
    if (k.join() === held.join()) return;
    held = k;
    await input({ op: 'keys', down: k });
  }

  /** Walk to (x, y) in town with the arrow keys. Returns 'ok', 'menu' (a cop or mugger stopped you on the
   *  way), 'day' (the day ended) or 'teleport' (no path, or stuck: the bot jumps there and it is counted). */
  async function walk(x, y) {
    if (S.scene !== 'town') {
      try {
        leaveInside();
      } catch (e) {
        S.scene = 'town';
      }
      await sleep(200);
    }
    const day = S.day,
      t0 = performance.now();
    let p = path(S.px, S.py, x, y),
      replans = 0;
    if (!p) {
      stats.noPath++;
      S.px = x;
      S.py = y;
      return 'teleport';
    }
    stats.walks++;
    // the last step goes to the spot itself only if a player can stand there; a spot in the water or a wall
    // (the end of the pier) is reached by snapping the last few pixels, not by walking into the edge
    if (boxFree(x, y)) p.push([x, y]);
    let i = 0,
      lastMove = performance.now(),
      lx = S.px,
      ly = S.py,
      out = 'ok';
    while (i < p.length) {
      if (modalOpen) {
        out = 'menu';
        stats.interrupted++;
        break;
      }
      if (S.day !== day) {
        out = 'day';
        break;
      }
      const [wx, wy] = p[i],
        dx = wx - S.px,
        dy = wy - S.py;
      const last = i === p.length - 1;
      if (Math.hypot(dx, dy) < (last ? 3 : 6)) {
        i++;
        continue;
      }
      const k = [];
      if (Math.abs(dx) > 2) k.push(dx > 0 ? 'ArrowRight' : 'ArrowLeft');
      if (Math.abs(dy) > 2) k.push(dy > 0 ? 'ArrowDown' : 'ArrowUp');
      await hold(k);
      await sleep(33);
      if (Math.hypot(S.px - lx, S.py - ly) > 3) {
        lx = S.px;
        ly = S.py;
        lastMove = performance.now();
      } else if (performance.now() - lastMove > 1000) {
        // stuck on a corner or an NPC: plan again from here, three times at most
        await hold([]);
        lastMove = performance.now();
        if (++replans > 3) {
          stats.stuck++;
          out = 'teleport';
          break;
        }
        const np = path(S.px, S.py, x, y);
        if (!np) break;
        p = boxFree(x, y) ? np.concat([[x, y]]) : np;
        i = 0;
      }
    }
    await hold([]);
    stats.walkedSec += (performance.now() - t0) / 1000;
    // the last few pixels (or the rest of an interrupted walk) are snapped, as the sim does
    S.px = x;
    S.py = y;
    return out;
  }

  const tp0 = A.tp;
  A.tp = async (x, y) => {
    if (modalOpen) return tp0(x, y); // the bot only does this to stand somewhere while a menu is up
    await walk(x, y);
    S.scene = 'town';
  };

  // ---------- time ----------
  // The game runs at its own speed in the browser (a game minute is 0.35 s), so waiting `sec` game seconds is
  // just waiting. A new story step on the way is reported so run.js can take a screenshot.
  let lastStep = A.step();
  A.tick = async (sec) => {
    await sleep(sec * 1000);
    const s = A.step();
    if (s !== lastStep) {
      lastStep = s;
      await input({ op: 'step', step: s });
    }
  };

  // ---------- use and click ----------
  async function use() {
    stats.uses++;
    // E does nothing while a menu is up (a morning recap, a text), so close it first the way a player would.
    // The bot's shortcut interact() ignored open menus, which hid this.
    for (let i = 0; i < 3 && modalOpen && !lockModal; i++) {
      await input({ op: 'press', key: 'Escape' });
      await sleep(80);
    }
    if (modalOpen && !lockModal) closeModal();
    await input({ op: 'press', key: 'e' });
  }
  async function click(el) {
    if (!el || !el.isConnected) return;
    stats.clicks++;
    const id = 'u' + ++tag;
    el.setAttribute('data-uib', id);
    const ok = await input({ op: 'click', sel: `[data-uib="${id}"]` });
    if (!ok) {
      stats.clickMiss++;
      if (el.isConnected) el.click(); // covered or off-screen: pressed in-page and counted
    }
    if (el.isConnected) el.removeAttribute('data-uib');
  }
  async function each(list, fn) {
    for (let i = 0; i < list.length; i++) await fn(list[i], i, list);
  }

  window.__uib = { walk, path, use, click, each, sleep, stats };
  try {
    AU.set.quickFight = false;
  } catch (e) {}
  window.__brawlTest = true; // fights are played, never rolled
})();
