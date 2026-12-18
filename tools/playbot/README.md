# Playtest bot

A bot that plays the real game, fast, and reports how it went: days per story step, money, heat, rep and anywhere it gets stuck. Use it after a change to the economy, quests or early game to see what a player would feel, or to look for a step that can't be finished.

```bash
pip install -r tests/requirements.txt && playwright install chromium
python tools/playbot/playbot.py                     # 30 days from a new game
python tools/playbot/playbot.py --days 60 --seed 3  # more days, fixed randomness
python tools/playbot/playbot.py --until "Meet Dre"  # stop at a story step
python tools/playbot/playbot.py --json out.json     # also save the day-by-day table
```

It prints one row per day. A `*` marks the day a new story step became current. It exits non-zero on a page error and prints `STUCK` when one step takes more than `--stuck-days` days.

## How it works

- `playbot.py` opens `index.html?dev=1` in Playwright, starts a new game and injects `playbot.js` through `window.__devBridge`, so the bot runs inside the game's own scope.
- Each morning the bot buys seeds and pots, tends the pots, takes a board job and sells to buyers who aren't near a cop. It then reads the current story step and runs its handler (talk to Mo, Rosa or Dre, buy gear, rent the motel, fish and so on). It sleeps at night with `endDay()`.
- It uses the game's real code (`interact()`, `buyerMenu()`, `storyCheck()`, `endDay()`), not the dev panel. Time passes by calling the game's `update(dt)` in a loop with nothing drawn, so a day takes a few seconds instead of about 8 minutes.

## Known shortcuts and limits

- It teleports next to targets instead of walking, so it misses random cop encounters on the way.
- Laundering ("Wash it") calls the cage functions directly instead of playing a table.
- Fishing is played for real, in `playbot.py`.
- Only about a dozen story steps have handlers (chapters 1 and 2 up to "Vacant lot"). A step without one is reported as STUCK. To add one, put an `else if (st === 'Step name') ...` branch in `A.hooks` in `playbot.js`.
- Animation, input feel and layout are not checked. The scripted checks in `tests/` and a person's eyes still cover those.
- One run is one sample. Run a few seeds before drawing a conclusion.

`tests/test_playbot_smoke.py` runs it for a few days so the bot keeps working as the game changes.
