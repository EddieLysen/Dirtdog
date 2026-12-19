'use strict';
// Actions and observations for bots, on top of the harness (see README.md).
//
//   const api = attachApi(sim);
//   api.choice()          -> { title, options: [{ i, label, enabled, kind }] } for the open menu, or null
//   api.choose(1)         -> press option 1 of the open menu (or api.choose(/Sell 3/))
//   api.walkTime(x, y)    -> game seconds it would take to walk there from where the player stands
//   api.goto(x, y)        -> walk there: the player moves along a tile path while the game runs, so the
//                            clock, energy, cops and muggers along the way all happen as for a player
//   api.stats             -> { walks, walkedSec, noPath, teleports } since attach
//
// Menus: every game menu goes through openModal(title, html, btns, acts) (js/ui/ui.js) or phoneApp() on the
// phone. attachApi wraps both and keeps the buttons and card actions, so a bot can see and press the same
// choices a player gets without reading the DOM.
const T = 16;

function attachApi(sim) {
  const { w, ev } = sim;
  const stats = { walks: 0, walkedSec: 0, noPath: 0, teleports: 0 };
  let menu = null; // { title, btns, acts }

  for (const name of ['openModal', 'phoneApp']) {
    const orig = w[name];
    if (typeof orig !== 'function') continue;
    w[name] = function (title, html, btns = [], acts = []) {
      menu = { title: String(title), btns: btns || [], acts: acts || [] };
      return orig.apply(this, arguments);
    };
  }

  function choice() {
    if (!ev('modalOpen') || !menu) return null;
    const cards = [...w.document.querySelectorAll('#body [data-a]')];
    const options = [];
    menu.btns.forEach((b, i) => {
      if (b) options.push({ i: options.length, label: String(b.l || '').trim(), enabled: !b.dis, kind: 'button', f: b.f });
    });
    cards.forEach((el) => {
      const a = +el.dataset.a;
      if (menu.acts[a])
        options.push({
          i: options.length,
          label: el.textContent.replace(/\s+/g, ' ').trim(),
          enabled: !el.disabled,
          kind: 'card',
          f: menu.acts[a],
        });
    });
    return { title: menu.title, options };
  }

  function choose(sel) {
    const c = choice();
    if (!c) return false;
    const o = typeof sel === 'number' ? c.options[sel] : c.options.find((x) => x.enabled && sel.test(x.label));
    if (!o || !o.enabled) return false;
    o.f();
    return true;
  }

  // ---------- walking ----------
  // A walkable-tile grid for the town, rebuilt when the day or the open gates change.
  let grid = null,
    gridKey = '';
  function walkGrid() {
    const key = ev("S.day+'|'+GATES.map(g=>gateOpen(g.id)?1:0).join('')");
    if (grid && key === gridKey) return grid;
    const MW = ev('MW'),
      MH = ev('MH');
    const scene = ev('S.scene');
    ev("S.scene='town'");
    const free = new Uint8Array(MW * MH);
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) free[y * MW + x] = w.boxFree(x * T + 8, y * T + 10) ? 1 : 0;
    ev(`S.scene=${JSON.stringify(scene)}`);
    grid = { MW, MH, free };
    gridKey = key;
    return grid;
  }

  function nearestFree(g, tx, ty) {
    if (tx >= 0 && ty >= 0 && tx < g.MW && ty < g.MH && g.free[ty * g.MW + tx]) return [tx, ty];
    for (let r = 1; r < 6; r++)
      for (let dy = -r; dy <= r; dy++)
        for (let dx = -r; dx <= r; dx++) {
          const x = tx + dx,
            y = ty + dy;
          if (x >= 0 && y >= 0 && x < g.MW && y < g.MH && g.free[y * g.MW + x]) return [x, y];
        }
    return null;
  }

  // 8-way breadth-first path between tiles; diagonals only where both side tiles are open
  function path(x0, y0, x1, y1) {
    const g = walkGrid();
    const a = nearestFree(g, Math.floor(x0 / T), Math.floor(y0 / T)),
      b = nearestFree(g, Math.floor(x1 / T), Math.floor(y1 / T));
    if (!a || !b) return null;
    const { MW, MH, free } = g;
    const start = a[1] * MW + a[0],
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
    const out = [];
    for (let c = goal; c !== start; c = prev[c]) out.push([(c % MW) * T + 8, ((c / MW) | 0) * T + 10]);
    out.reverse();
    return out;
  }

  // the player's walking speed in px per game-second, as in update() (no running)
  const speed = () => ev('62*(S.energy<15?0.6:1)*[1,1.25,1.45][S.gear.shoes||0]*runSpeed()');

  function pathLen(x0, y0, p) {
    let len = 0,
      px = x0,
      py = y0;
    for (const [x, y] of p) {
      len += Math.hypot(x - px, y - py);
      px = x;
      py = y;
    }
    return len;
  }

  function walkTime(x, y) {
    if (ev('S.scene') !== 'town') return 0;
    const x0 = ev('S.px'),
      y0 = ev('S.py');
    const p = path(x0, y0, x, y);
    return p ? (pathLen(x0, y0, p) + Math.hypot(x - (p.at(-1) || [x0])[0], y - (p.at(-1) || [0, y0])[1])) / speed() : null;
  }

  /** Walk to (x, y) in town. Stops early if a menu opens on the way (a cop, a mugger) or the day ends. */
  function goto(x, y, depth = 0) {
    const S = ev('S'); // the game's state object (a let binding, so not on window)
    if (S.scene !== 'town') {
      // inside a building: step out (interiors are small) and carry on from the door
      try {
        w.leaveInside();
      } catch (e) {
        S.scene = 'town';
      }
    }
    const day = S.day;
    const p = path(S.px, S.py, x, y);
    if (!p) {
      stats.noPath++;
      stats.teleports++;
      S.px = x;
      S.py = y;
      return false;
    }
    stats.walks++;
    let owed = 0,
      px = S.px,
      py = S.py;
    const v = speed();
    for (const [nx, ny] of p.concat([[x, y]])) {
      const dt = Math.hypot(nx - px, ny - py) / v;
      S.px = px = nx;
      S.py = py = ny;
      owed += dt;
      stats.walkedSec += dt;
      if (owed >= 0.5) {
        sim.advance(owed);
        owed = 0;
        if (ev('!!(window.__ap&&__ap.chased&&__ap.chased())')) {
          // a cop is chasing: the street skill runs from the cop; wait it out, then walk on from wherever we are
          for (let i = 0; i < 40 && S.day === day && ev('__ap.chased()'); i++) sim.advance(0.5);
          if (S.day !== day || depth > 2) return false;
          return goto(x, y, depth + 1);
        }
        if (S.day !== day || ev('modalOpen')) {
          S.px = x;
          S.py = y;
          return false;
        }
      }
    }
    if (owed) sim.advance(owed);
    S.px = x;
    S.py = y;
    return true;
  }

  return { choice, choose, walkTime, goto, path, stats };
}

module.exports = { attachApi };
