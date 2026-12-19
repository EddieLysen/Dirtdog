---
name: dirtdog-playtest
description: Use to playtest Dirtdogs with the bot (tools/sim headless harness, or tools/playbot in a browser) - find stuck story steps, check pacing, money and heat, add a bot handler for a new step, or extend the bot to more chapters.
---

# Playtesting Dirtdogs with the bot

`tools/playbot/` plays the real game fast and reports days per story step, money, heat, rep and where it gets stuck. Read `tools/playbot/README.md` for what it does and its limits.

## Run it

Prefer the headless harness: it plays the same bot about 50 times faster, repeats exactly for a seed, and runs many seeds at once (`tools/sim/README.md`):

```bash
npm ci --prefix tools/sim                                   # once
node tools/sim/run.js --days 60 --seed 3                    # same table as playbot.py
node tools/sim/run.js --seeds 1-8 --persona all -j 6 --days 200 --out runs/now   # many runs + summary.json
```

Use the browser version below for `--ui` screen scans, or to rule out a jsdom difference before calling something a game bug.

```bash
pip install -r tests/requirements.txt && playwright install chromium   # once
python tools/playbot/playbot.py --days 30                 # table, one row per day, * = new step
python tools/playbot/playbot.py --until "Meet Dre" --seed 3
python tools/playbot/playbot.py --json /tmp/run.json      # keep the rows
```

Add `--ui` (and `--phone` for the 844x390 touch layout) to scan the main screens at each new step; flagged screens are saved to `tests/shots/playbot_*.png`. Open those images before calling anything a bug.

Late chapters: a run from day 1 rarely gets past the money gates, so start from a dev save with `--scenario harbor|pinewood|hillcrest|kingpin|act2|boardwalk|finale` (both tools) and say in the report that it wasn't a natural run.

Runs repeat exactly for a seed: the sim calls the game's `seedRng(n)`, which gives each system its own random stream (`rnd(k)` with keys weather, buyers, cops, loot, market, fishing, crime; see `js/core/helpers.js`). Live play is unseeded and unchanged.

Run two or three seeds before drawing a conclusion; one run is one sample. A page error makes it exit 1. `STUCK` means one step took more than `--stuck-days` days.

## Full-UI bot (real speed, real input)

`tools/uibot/` plays the real page in Chromium like a person: the same bot brain, but it walks with held arrow keys, presses E, clicks menu buttons with the mouse and plays every minigame with key presses (the `tools/sim/agents` agents, unchanged). About 6-8 real minutes per game day, so use it for overnight chapter runs, to see how the UI holds up, and to check a sim finding in the real game, not for tuning sweeps. Prefer Rusty's Windows PC (plain Node, headless by default; it runs fine in the cloud container but slower). Read `tools/uibot/README.md`.

```bash
npm ci --prefix tools/uibot && npx --prefix tools/uibot playwright install chromium   # once
node tools/uibot/run.js --days 3                          # new game, headless
node tools/uibot/run.js --chapter 4 --days 10 --video     # from chapter 4 (snapshot, else the dev scenario)
node tools/uibot/run.js --load state.json --headed --ui   # watch it, scan screens at each new step
```

It writes `rows.ndjson` (the sim's day rows plus `realSec`, `walkSec`, `stuckWalks`, `clickMiss`), `run.json`, a screenshot per new story step, and a video or per-day traces if asked. High `stuckWalks` or `clickMiss` point at map or UI problems worth a look.

## Reading the result

- Days per step and money per day show pacing. Compare against the economy rules in `CLAUDE.md` (grindy, cross-skill gated).
- A STUCK step is either a missing bot handler or a real dead end. Check by doing the step by hand with `__dev.load(...)` (see the `dirtdog-admin` skill) before calling it a game bug.
- A day's row shows only the step current at bedtime, so steps that finish the same day look skipped. Check `S.story` and the step flags in the `--save` state before calling a step skipped.
- `exp` includes overnight charges (crew wages, court debt, rent) as `night`. Court fines, shop and seed purchases (`pay()`) and the casino fee never reach the game's ledger, so compare day-to-day cash with `rev - exp` to find money leaving off the books.
- Bot causes found so far (2026-12-18 playtest, [findings doc](https://claude.ai/artifact/2EgQXqDmht6Rerm5GBegfb)): idle runners eating wages, a stashed fishing rod, too little selling under a low heat limit. Rule these out before blaming the game. Log real game findings in that doc.
- Report findings only unless asked to fix. Say which results come from the bot's own limits (it teleports, and launders through a shortcut).

## Add or extend a handler

1. Find the step in `STORY` (`js/data/game-data.js`): its `t` is the title, `chk` the check, `talk` the contact to speak to, and `need` what a bot should aim for (vocabulary in the comment above `STORY`: talk, harvest, make, sell, cash, clean, own, visit, win, level, choose...). Steps marked `need: 'manual'` get a hand-written handler; `tests/test_step_needs.py` fails if a step has no `need`.
2. In `tools/playbot/playbot.js`, add a branch to `A.hooks` (`else if (st === 'Step name') r = ...`). Use the game's real functions (`interact()`, a menu function, `A.talk('id')`). Keep it free of dev shortcuts except where README lists one.
3. Run `node tools/sim/run.js --until "<next step>"` (or `--scenario` to start near it) and confirm the step passes. Minigames that need key holds go in `tools/sim/play.js` and `playbot.py` (see `fish`): change both until `playbot.py` is retired, since the sim has its own port and only `playbot.js` is shared.
4. Update the shortcuts list in `tools/playbot/README.md`.

## After a change to the bot

Run `python tests/run_all.py playbot sim_harness` (`test_playbot_smoke`, `test_sim_harness`). Follow the usual branch and PR rules in `CLAUDE.md`; a bot change needs no changeset because players don't see it.
