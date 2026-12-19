# Full-UI playtest bot (M5)

Plays the real game in Chromium, at real speed, through real keys and clicks, with the same bot brain as the
headless sim (`tools/playbot/playbot.js` plus the goal layer `tools/sim/planner.js`). Where the sim is for
fast tuning sweeps over many seeds, this is for watching the game the way a player meets it: walking takes
real time, menus are clicked, minigames are played with key presses, and anything the UI gets in the way of
shows up. Expect about 8 real minutes per game day, so it is meant for overnight chapter runs.

## Run

Node 20+ and Chromium for Playwright, once:

```
npm ci --prefix tools/uibot
npx --prefix tools/uibot playwright install chromium
```

Then, from the repo root:

```
node tools/uibot/run.js --days 3                       # headless, new game
node tools/uibot/run.js --days 2 --headed               # watch it play
node tools/uibot/run.js --chapter 4 --days 10 --video   # chapter 4 from its snapshot, with a video
node tools/uibot/run.js --load state.json --until "Clean books" --ui
```

`--help` lists every option. `--chapter N` loads `tools/uibot/snapshots/ch<N>*.json` (or `--snapshots DIR`),
or else the dev panel's scenario for that chapter start (chapters 1, 3-8, 10 and 13). Make a snapshot with the sim (`node tools/sim/run.js --days 40 --save --json x.json`, which writes the state) or take
a stall snapshot from the metrics run. `--skill weak|median|strong` picks the minigame agents' skill band.

## Output (in `--out`, default `tools/uibot/out/<persona>-seed<N>-<time>/`)

- `rows.ndjson`: one row per game day as it finishes, the same fields as the sim's rows (`d`, `step0`,
  `step1`, `dirty`, `clean`, `heat`, `rev`, `exp`, ...), so the metrics and report code read both, plus
  `realSec` (real seconds the day took), `walkSec`, `walks`, `noPath`, `stuckWalks` and `clickMiss`.
- `run.json`: all rows, page errors, the bot's last log lines and a summary (`tools/sim/run.js` summary(),
  plus `realSecPerDay`).
- `shots/d<day>-<step>.png`: a screenshot each time a new story step starts; `shots/ui-*` with `--ui`: screens
  the overflow scan flagged (the scan from `playbot.py --ui`).
- `video/*.webm` with `--video` (about 10 MB per real minute, so 5 GB a night), `trace-d<N>.zip` per day with `--trace` (open with
  `npx playwright show-trace`).
- `state.json` with `--save`: the state after each day, to carry on from with `--load`.

## How it works

- `transform.js` rewrites the bot's page code as it loads (the files themselves are not changed): every bot
  function that moves, waits, uses or clicks becomes `async` and is awaited, `interact()` becomes a real E
  press and `button.click()` a real mouse click (Playwright, through `window.__uibInput`).
- `page.js` replaces `__ap.tp` with walking: a walkable-tile grid from the game's `boxFree`, a breadth-first
  path, and held arrow keys until each waypoint is within about 6 px; stuck for a second means plan again
  (three times, then it jumps there and counts a `stuckWalks`). A cop or mugger stopping you on the way ends
  the walk. `__ap.tick(sec)` just waits, because the game runs itself.
- `bridge.js` runs the minigame agents from `tools/sim/agents` unchanged in a worker thread, with a stand-in
  `sim` whose calls block while the main thread reads the page and presses real keys. The agents' frame clock
  is paced to the wall clock.

## What is still a shortcut

The brain is the playbot's, so its own shortcuts stay: it opens some menus by calling them (buyers, Jess,
the lab bench, the crew and property menus, the Pit), steps into its own grow rooms without walking through
the door, washes money with the cage shortcut, buys a few things by changing the state, and sleeps with
`endDay()`. Walking to people, pressing E, clicking every menu button it presses and all the minigames are
real. Tell the "Build the fast headless playtest bot" thread if a shortcut should become a real action in
the shared brain.

`node tools/uibot/selftest.js` checks the rewrite of the bot (no browser needed).
