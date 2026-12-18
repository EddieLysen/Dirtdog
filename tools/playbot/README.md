# Playtest bot

A bot that plays the real game, fast, and reports how it went: days per story step, money, heat, rep and anywhere it gets stuck. Use it after a change to the economy, quests or early game to see what a player would feel, or to look for a step that can't be finished.

```bash
pip install -r tests/requirements.txt && playwright install chromium
python tools/playbot/playbot.py                     # 30 days from a new game
python tools/playbot/playbot.py --days 60 --seed 3  # more days, fixed randomness
python tools/playbot/playbot.py --until "Meet Dre"  # stop at a story step
python tools/playbot/playbot.py --json out.json     # also save the day-by-day table
python tools/playbot/playbot.py --persona conservative   # or aggressive (default) or casual
python tools/playbot/playbot.py --ui                # also scan every main screen at each new story step
python tools/playbot/playbot.py --ui --phone        # same at 844x390 with the touch layout
```

It prints one row per day. A `*` marks the day a new story step became current. It exits non-zero on a page error and prints `STUCK` when one step takes more than `--stuck-days` days.

## UI pass

`--ui` opens the HUD, backpack, journal, wardrobe, map and phone at the first day and each new story step. It flags anything that sits off the screen (outside a scrolling panel) or has clipped text, prints `UI day N screen: ...` lines and saves a screenshot of each flagged screen to `tests/shots/playbot_dN_<screen>.png`. Look at those shots: the scan finds candidates, a person decides if it is a real problem. Known false alarm: none yet. It does not judge looks, colours or wording.

## Personas

`--persona` changes how the bot plays (`A.PERSONAS` in `playbot.js`):

- `conservative`: sells a little, stops selling once heat is Noticeable (25), goes home for dinner every night, pays child support, prefers safe board jobs.
- `aggressive` (default): sells all it can until heat is 70, never goes home, never pays support, buys pots as soon as it can.
- `casual`: skips about a third of its sales and a quarter of its watering days, goes home about half the nights, pays support most of the time, stays up late.

Each row also records net worth, the day's revenue and expenses (from the game's own ledger), family bond, Jenn's suspicion, whether the family is away, dinners, purchases and whether the day was idle (no sale, harvest, job or story progress).

## How it works

- `playbot.py` opens `index.html?dev=1` in Playwright, starts a new game and injects `playbot.js` through `window.__devBridge`, so the bot runs inside the game's own scope.
- Each morning the bot buys seeds and pots, tends the pots, takes a board job and sells to buyers who aren't near a cop. It then reads the current story step and runs its handler (talk to Mo, Rosa or Dre, buy gear, rent the motel, fish and so on). It sleeps at night with `endDay()`.
- It uses the game's real code (`interact()`, `buyerMenu()`, `storyCheck()`, `endDay()`), not the dev panel. Time passes by calling the game's `update(dt)` in a loop with nothing drawn, so a day takes a few seconds instead of about 8 minutes.

## Known shortcuts and limits

- It teleports next to targets instead of walking, so it misses random cop encounters on the way.
- Laundering ("Wash it") calls the cage functions directly instead of playing a table.
- Fishing is played for real, in `playbot.py`.
- Story steps have handlers into chapter 4 (The Harbor): the lab bench is played for real in `playbot.py` (`lab`), as is fishing in the Harbor. Known bot weaknesses past that point: it fills every pot with the crop the current step asks for and runs out of income at "Black Tar", the crate pickup in "Night shipment" does not always register, and the aggressive persona stalls at "The back room". Treat a STUCK there as the bot's, not the game's, until checked by hand.
- After the "Wash it" step, personas that pay support also launder up to $1,000 every other day through the same cage shortcut. A step without one is reported as STUCK. To add one, put an `else if (st === 'Step name') ...` branch in `A.hooks` in `playbot.js`.
- The UI pass finds overflow and clipping only. Animation, input feel and general look are not checked. The scripted checks in `tests/` and a person's eyes still cover those.
- One run is one sample. Run a few seeds before drawing a conclusion.

`tests/test_playbot_smoke.py` runs it for a few days so the bot keeps working as the game changes.
