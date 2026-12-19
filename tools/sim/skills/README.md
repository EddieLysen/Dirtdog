# Planner skills

Each `*.js` file here is evaluated in the game's scope after `tools/playbot/playbot.js` and `tools/sim/planner.js`, in file-name order, unless the run has `--no-planner`. A skill steers the bot (`window.__ap`) toward what story steps ask for. It wraps the bot's functions the way `planner.js` does: keep the old one, call it, and add to it.

Rules:
- One file per area, owned by one thread at a time (see `/mnt/project-files/playtest-sim/workstreams.md`).
- Start with `'use strict';` and wrap the file in `(() => { const A = window.__ap; if (!A) return; ... })();`.
- Use the game's own functions and menus. Any shortcut goes in the README's shortcut list.
- Steer by a step's `need` (and `curStep()`) where you can, not by its title.
- Check with `node tools/sim/run.js --seeds 1-4 --persona all -j 4 --days 200 --stuck-days 45 --out runs/x`, and compare against `--no-planner`.

A skill that has to play a minigame (frames, key presses) pauses the day: set the day's pause to `'page:name'` the way the bot's own pauses work, and define `window.__ap.name = () => new Promise(...)` driven by `requestAnimationFrame`, like `__ap.fightAgent`. `play.js` runs it on the fake clock until it settles, then calls `__ap.day(1)` to carry on with the same day.
