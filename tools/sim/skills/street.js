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
    if (!cs.length) return (A.street._fleeing = false);
    if (!A.street._fleeing) A.street.flees++;
    A.street._fleeing = true;
    if (modalOpen && !lockModal) closeModal();
    if (modalOpen) return; // a scene that can't be left; the cop gets there
    const run = S.energy >= 15;
    const v = 62 * (S.energy < 15 ? 0.6 : 1) * [1, 1.25, 1.45][S.gear.shoes || 0] * (run ? 1.6 : 1) * runSpeed();
    const far = (x, y) => Math.min(...cs.map((c) => Math.hypot(c.x - x, c.y - y)));
    // a few small moves per step, each in the open direction that gets furthest from the nearest chaser
    const n = 2,
      d = (v * dt) / n;
    for (let k = 0; k < n; k++) {
      let best = null,
        bestD = far(S.px, S.py);
      for (let a = 0; a < 16; a++) {
        const x = S.px + Math.cos((a * Math.PI) / 8) * d,
          y = S.py + Math.sin((a * Math.PI) / 8) * d;
        if (!boxFree(x, y)) continue;
        const fd = far(x, y);
        if (fd > bestD) (bestD = fd), (best = [x, y]);
      }
      if (!best) break;
      S.px = best[0];
      S.py = best[1];
    }
    if (run) S.energy = Math.max(0, S.energy - restCost(dt * 0.5) * (1 - petFx('run')) * (1 - wearFx('run')));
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
