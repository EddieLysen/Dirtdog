# Headless playtest harness

Runs the real game (`index.html`, `css/`, `js/`, unchanged) in Node under jsdom, with time on a fake clock, and plays it with the playtest bot (`tools/playbot/playbot.js`). A game day takes about 0.2 s instead of 10 to 40 s in a browser, a run is the same every time for the same seed, and many runs go side by side. Plan and background: [design doc](https://claude.ai/artifact/EhM3XN58YM21LVtqQ3HVAu).

```bash
npm ci --prefix tools/sim                       # once (Node 20+; plain Windows Node is fine)
node tools/sim/run.js                           # 30 days, seed 1, aggressive persona, day-by-day table
node tools/sim/run.js --days 120 --seed 3 --persona conservative --json out.json
node tools/sim/run.js --until "Meet Dre"        # stop at a story step
node tools/sim/run.js --save st.json            # final state; load it in the browser with __dev.importState
node tools/sim/run.js --seeds 1-16 --persona all --days 200 -j 8 --out runs/today
```

`--seeds` (or `--persona all`, or `--out`) runs each seed and persona in its own process, `-j` at a time (default: cores minus one), writes `<persona>-seed<N>.json` per run and a `summary.json` with the last step, stuck flag, money, heat, the day each step was reached and a run hash. `runs/` is git-ignored. `node tools/sim/run.js --help` lists every option; they match `tools/playbot/playbot.py`.

## Balance changes and sweeps

`--set PATH=VALUE` changes any game value reachable from the game's global scope, after boot and before the new game: `--set STRAINS.kush.base=40`, `--set BAL.deliveryMult*=1.2` (also `+=`, `-=`), `--set "BAL.kushYield[0]=5"`. Values are JSON (a value that isn't is taken as a string). A path that doesn't exist stops the run, and each run's summary records every override with its value before and after. Batches (`--seeds`, `--out`) print progress with an ETA and skip runs whose JSON is already in `--out`, so running the same command again resumes a killed batch (`--redo` plays them again).

`sweep.js` plays the same seeds and personas under several setups and compares each with the first:

```bash
node tools/sim/sweep.js --arm "kush40: STRAINS.kush.base=40; BAL.deliveryMult=1.5" --seeds 1-10 --persona all --days 200 -j 6 --out runs/kush40
node tools/sim/sweep.js --grid "BAL.deliveryMult=1.2|1.5|2" --seeds 1-8 --days 120 --out runs/delivery
node tools/sim/report/ab.js runs/kush40       # rebuild the report from what has run so far
```

An arm is `"name: set; set"`; a `base` arm with no changes is added first as the control unless `--grid` gives one (its first value). Runs go to `DIR/<arm>/<persona>-seed<N>.json`, arms interleaved, so a sweep stopped early still compares every arm on the first seeds. `report/ab.js` writes `ab.html` and `ab.csv`: for days in each chapter, cash on day N (`--money-days 30,60,90`), stuck rate, ending rate, last chapter reached, and what arrests cost (arrests per run and per 100 days, cash taken in busts, fines paid; every row carries the running totals as `law`), the two means, the paired difference (arm minus control) and a 95% bootstrap interval, overall and per persona. Compare against `--no-planner` and earlier sweeps on the same seeds before trusting a change.

## Files

- `harness.js`: `boot({seed, query, scripts, draw})` returns `{w, ev, clock, advance, realtime, key, click, newGame, close}`. This is the contract other sim code builds on:
  - `ev(src)` evaluates in the game's global scope (`ev('S.day')`).
  - `advance(sec)` steps the game's `update()` by `sec` of game time (a game minute is 0.35 s, a day about 504 s) with nothing drawn.
  - `realtime(ms, onFrame)` runs the browser loop (frames, timers) on the fake clock in 16 ms frames, for minigames; `onFrame` returning true stops early.
  - `key('keydown', ' ')` sends a key; `click(/regex/)` presses a menu button; `newGame()` starts a game from the title screen.
- `api.js`: actions and observations for bots. `attachApi(sim)` gives `choice()` (the open menu's buttons and cards, captured from `openModal`/`phoneApp`, so no DOM scraping), `choose(i | /regex/)`, `walkTime(x, y)` and `goto(x, y)`: the player walks a tile path while the game runs, so travel costs game time and meets cops and muggers on the way. `stats` counts walks, walking time and trips with no path (those teleport).
- `planner.js`: a goal layer over the bot, driven by each story step's `need` (comment above `STORY` in `js/data/game-data.js`). It holds back property and crew spending while a money goal is within about two weeks of income, washes dirty money daily toward a clean-cash goal, grows, cooks and sells whatever product a `sell`/`make` need still lacks (practising cheaper recipes up to the Chemist level a product needs), and only walks to a garden bed when a pot there needs something. `--no-planner` runs the bot alone.
- `skills/`: more planner pieces, one page-side file per area, loaded after `planner.js` in name order (see `skills/README.md`).
- Money and stock rules in `planner.js`: the bot carries at most `A.CARRY` (20) product and stashes the rest instantly in a property chest away from the family home (a shortcut: no walk; a bust takes everything carried), tops up the runners' chest from the stash each morning, plants money crops only while unsold bags plus growing plants stay under about four days of sales (floor 40 bags), stops its lab habit once 15 of a product sit unsold, and sells in person while a step is short of rank (runner sales give no rep). On a step that asks for family bond it eats dinner at home and keeps heat under 30 whatever the persona.
- `skills/side-income.js`: fishing trips of about two game hours (once a day) when the bot holds a Catch of the day job, can't sell (heat at its stop line, or no product), or fishing has paid more per hour than today's street sales; it sells the catch at Sterling's and takes Catch of the day jobs. Trips go on the day row as `trips`. `report/income.js DIR` prints each income source's share per chapter (from `row.inc`, the day's ledger by key) and fishing's pay per hour.
- `skills/street.js`: during a chase the bot closes any menu and sprints along open tiles to the spot furthest from the cops; at a stop it gives the calm answers. It runs through `window.__simStep(dt)`, which `harness.advance()` calls after every `update()` step (a page hook may return a smaller step size; this one asks for 1/30 s while a cop is near).
- `skills/businesses.js`: buys a business (Errands → Businesses, `BAL.biz`) once it is open and pays for itself within about 45 days at what it would earn (the family business 68), costs no more than 25 days of income and leaves $2,500, never while the planner holds money for a story goal within three weeks of income. It buys through the menu's buttons, stocks the Boardwalk stall each morning to three nights of sales (never what the step still needs), and hands Rook's export load over at Mesa Airfield. Shortcut: stall stock comes from the stash chests with no walk, as for the runners, and an export load is fetched from the chests into the backpack (`A.fetch`) before the walk to the airfield.
- `play.js`: the day loop and minigame players, ported from `playbot.py` (fishing, the lab hold bar, pickpocketing, fights at The Pit, family outings). `play({days, seed, persona, minigames})`; pass `minigames` to swap in other players.
- `run.js`: the command line, and many-run fan-out. `overrides.js`: `--set`. `sweep.js`: A/B sweeps; the report is `report/ab.js`.
- `selftest.js`: quick checks of the harness and the action API (run by the test).
- `agents/`: minigame agents with weak, median and strong skill bands (lock bar, hold bar, fishing, fights, crates). `play({minigames: minigames({skill: 'weak'})})` plays a run with them. See `agents/README.md`.
- `metrics/` and `report/`: the metrics recorder (NDJSON events, a row per day, stall dumps) and the baseline report (one HTML page plus CSVs from many runs). See `metrics/README.md`.

## What is faked

- Canvas contexts are a do-nothing stand-in, and the world, HUD and hotbar drawing calls are switched off (`boot({draw: true})` keeps them). Drawing the rain uses `rnd()`, so switching drawing on or off changes which random numbers the game gets, but no game state.
- There is no Web Audio, so the game runs silent (it already handles that).
- `localStorage` is in memory, so a run never touches a real save. `navigator.webdriver` is true, as under Playwright, so the game skips the character creator.
- `Math.random` is seeded before any game script runs, with the same generator as `__dev.seed`.
- Timers, animation frames, `performance.now` and `Date` run on [@sinonjs/fake-timers](https://github.com/sinonjs/fake-timers). Frames are held back during `advance()` and released in `realtime()`.
- There is no layout: sizes and positions read as 0. The `--ui` screen scan therefore stays in `playbot.py`.

## Limits

The bot walks everywhere here (its `A.tp` calls go through `goto`); `--teleport` restores the browser bot's jumps for comparison. Expect slower progress per game day than the browser bot: with the planner (which only walks to beds that need work and sells to the nearest buyers first) it walks about 3 to 4 game hours a day; the bot alone walked 7 to 12. Its other shortcuts and gaps are as in `tools/playbot/README.md` (it launders through a cage shortcut, betting what the cage asks at about 97% payback like a careful blackjack player, in the game time of $100 blackjack hands plus the cash-out, and needs a handler per story step). Each day row has `walkMin` (game minutes walked so far) and `noPath`. Treat a STUCK as the bot's until a person checks the step by hand.

`tests/test_sim_harness.py` plays 6 days twice and checks for page errors, story progress and the same run hash.
