'use strict';
// Street smarts: what a player does when a cop comes for them.
// - "Stop right there!" (a chase): close whatever menu is open and sprint away from the cop until the
//   chase ends, as a player holding Shift and an arrow key would. The chase lasts about 6 s and cops run
//   at 42-50 px/s, so a sprinting player usually gets away; one standing in a menu always gets caught.
// - A stop (three questions): give the calm answer. Without this the bot closed the stop menu and walked
//   off, which skips the stop and its outcome entirely.
// - Carrying more than a day's selling: stash the rest (A.carry in planner.js).
// The harness calls window.__simStep(dt) after every update() step (tools/sim/harness.js), so this runs
// every half second of game time (every 1/30 s while a cop is near), walking or not. api.js goto() waits while a chase is on.
(() => {
  const A = window.__ap;
  if (!A) return;
  const CALM = COPQ.map((q) => q[1][0].replace(/"/g, ''));
  A.street = { flees: 0, caught: 0, stops: 0 };
  const chasers = () => npcs.filter((c) => c.type === 'cop' && c.chase > 0 && Math.hypot(c.x - S.px, c.y - S.py) < 16 * 30);
  A.chased = () => S.scene === 'town' && chasers().length > 0;

  function answerStop() {
    if (!modalOpen || document.getElementById('mt').textContent !== 'Stopped by a cop') return;
    const b = [...document.querySelectorAll('#modal button')].find((x) =>
      CALM.includes(x.textContent.trim().replace(/^\d+/, '')),
    );
    if (b) {
      if (!A.street._inStop) A.street.stops++;
      A.street._inStop = true;
      b.click();
    }
  }

  function flee(dt) {
    const cs = chasers();
    if (!cs.length) {
      A.street._path = null;
      return (A.street._fleeing = false);
    }
    if (!A.street._fleeing) A.street.flees++;
    A.street._fleeing = true;
    if (modalOpen && !lockModal) closeModal();
    if (modalOpen) return; // a scene that can't be left; the cop gets there
    const run = S.energy >= 15;
    const v = 62 * (S.energy < 15 ? 0.6 : 1) * [1, 1.25, 1.45][S.gear.shoes || 0] * (run ? 1.6 : 1) * runSpeed();
    const far = (x, y) => Math.min(...cs.map((c) => Math.hypot(c.x - x, c.y - y)));
    // Chasing cops cut through anything, so run along open tiles to the spot that ends furthest from them,
    // counting the ground they make up while the bot follows a bent path. Re-plan twice a second.
    A.street._replan = (A.street._replan || 0) - dt;
    if (!A.street._path || !A.street._path.length || A.street._replan <= 0) {
      A.street._path = fleePath(far, 44 / v);
      A.street._replan = 0.5;
    }
    let left = v * dt;
    const p = A.street._path;
    while (left > 0 && p.length) {
      const [tx, ty] = p[0],
        d = Math.hypot(tx - S.px, ty - S.py);
      if (d <= left) {
        S.px = tx;
        S.py = ty;
        left -= d;
        p.shift();
      } else {
        S.px += ((tx - S.px) / d) * left;
        S.py += ((ty - S.py) / d) * left;
        left = 0;
      }
    }
    if (run) S.energy = Math.max(0, S.energy - restCost(dt * 0.5) * (1 - petFx('run')) * (1 - wearFx('run')));
  }

  // breadth-first over open tiles (up to 24 steps out); score = distance from the cops at the end, less the
  // ground they gain while the bot walks there (k = cop speed / bot speed)
  function fleePath(far, k) {
    const T = 16,
      R = 24;
    const free = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH && boxFree(x * T + 8, y * T + 10);
    let sx = Math.floor(S.px / T),
      sy = Math.floor(S.py / T);
    if (!free(sx, sy)) {
      let best = null;
      for (let r = 1; r < 3 && !best; r++)
        for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) if (!best && free(sx + dx, sy + dy)) best = [sx + dx, sy + dy];
      if (!best) return [];
      [sx, sy] = best;
    }
    const key = (x, y) => y * MW + x;
    const prev = new Map([[key(sx, sy), -1]]),
      depth = new Map([[key(sx, sy), 0]]);
    const q = [[sx, sy]];
    let bestK = key(sx, sy),
      bestS = -1e9;
    while (q.length) {
      const [x, y] = q.shift(),
        kk = key(x, y),
        dd = depth.get(kk);
      const sc = far(x * T + 8, y * T + 10) - k * dd * T;
      if (sc > bestS) (bestS = sc), (bestK = kk);
      if (dd >= R) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const nx = x + dx,
          ny = y + dy,
          nk = key(nx, ny);
        if (prev.has(nk) || !free(nx, ny)) continue;
        if (dx && dy && !(free(x + dx, y) && free(x, y + dy))) continue;
        prev.set(nk, kk);
        depth.set(nk, dd + 1);
        q.push([nx, ny]);
      }
    }
    const out = [];
    for (let c = bestK; c !== -1; c = prev.get(c)) out.unshift([(c % MW) * T + 8, Math.floor(c / MW) * T + 10]);
    return out;
  }

  window.__simStep = (dt) => {
    if (S.scene !== 'town') return;
    if (A.carry && !modalOpen && productTotal() > A.CARRY) A.carry();
    if (modalOpen) answerStop();
    else A.street._inStop = false;
    flee(dt);
    // while a cop is close or chasing, step at 30 fps like the real game, so the bot reacts in time
    return A.street._fleeing || npcs.some((c) => c.type === 'cop' && Math.hypot(c.x - S.px, c.y - S.py) < 16 * 6) ? 1 / 30 : 0;
  };
})();
