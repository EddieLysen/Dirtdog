# Playtest bot

A bot that plays the real game, fast, and reports how it went: days per story step, money, heat, rep and anywhere it gets stuck. Use it after a change to the economy, quests or early game to see what a player would feel, or to look for a step that can't be finished.

This folder holds two things:

- `playbot.js`: the bot's brain. It runs inside the game page and is shared by all three runners.
- `playbot.py`: the browser runner (Playwright), described here. Use it for the `--ui` screen scan or to rule out a difference between the browser and the headless harness.

For pacing and balance work use the headless harness in `tools/sim/` instead: same brain, about 50 times faster, repeatable per seed, and it walks instead of teleporting. `tools/uibot/` plays the real page at real speed with real keys and clicks.

```bash
pip install -r tests/requirements.txt && playwright install chromium
python tools/playbot/playbot.py                     # 30 days from a new game
python tools/playbot/playbot.py --days 60 --seed 3  # more days, fixed randomness
python tools/playbot/playbot.py --until "Meet Dre"  # stop at a story step
python tools/playbot/playbot.py --json out.json     # also save the day-by-day table
python tools/playbot/playbot.py --persona conservative   # or aggressive (default) or casual
python tools/playbot/playbot.py --ui                # also scan every main screen at each new story step
python tools/playbot/playbot.py --ui --phone        # same at 844x390 with the touch layout
python tools/playbot/playbot.py --scenario boardwalk --save st.json   # start from a dev scenario; write the final state
```

It prints one row per day. A `*` marks the day a new story step became current. It exits non-zero on a page error and prints `STUCK` when one step takes more than `--stuck-days` days.

## UI pass

`--ui` opens the HUD, backpack, journal, wardrobe, map and phone at the first day and each new story step. It flags anything that sits off the screen (outside a scrolling panel) or has clipped text, prints `UI day N screen: ...` lines and saves a screenshot of each flagged screen to `tests/shots/playbot_dN_<screen>.png`. Look at those shots: the scan finds candidates, a person decides if it is a real problem. It does not judge looks, colours or wording.

## Personas

`--persona` changes how the bot plays (`A.PERSONAS` in `playbot.js`):

- `conservative`: sells a little, stops selling once heat is Noticeable (25), goes home for dinner every night, prefers safe board jobs.
- `aggressive` (default): sells all it can until heat is 70, never goes home, buys pots as soon as it can.
- `casual`: skips about a third of its sales and a quarter of its watering days, goes home about half the nights, stays up late.

Each row also records net worth, the day's revenue and expenses (from the game's own ledger), family bond, whether the family is away, dinners, purchases and whether the day was idle (no sale, harvest, job or story progress).

## How it works

- `playbot.py` opens `index.html?dev=1` in Playwright, starts a new game and injects `playbot.js` through `window.__devBridge`, so the bot runs inside the game's own scope.
- Each morning the bot buys seeds and pots, tends the pots, takes a board job and sells to buyers who aren't near a cop. It then reads the current story step and runs its handler (talk to Mo, Rosa or Dre, buy gear, rent the motel, fish and so on). It sleeps at night with `endDay()`.
- It uses the game's real code (`interact()`, `buyerMenu()`, `storyCheck()`, `endDay()`), not the dev panel. Time passes by calling the game's `update(dt)` in a loop with nothing drawn, so a day takes a few seconds instead of about 8 minutes.

## Known shortcuts and limits

- It teleports next to targets instead of walking, so it misses random cop encounters on the way.
- Laundering ("Wash it") calls the cage functions directly instead of playing a table.
- Fishing is played for real, in `playbot.py`.
- A story step is played by its branch in `A.hooks` in `playbot.js`; a step without one is reported as STUCK. To add one, put an `else if (st === 'Step name') ...` branch there. (In the sim and the UI bot, the planner in `tools/sim/planner.js` also works toward each step's `need`.) The lab bench and fishing are played for real in `playbot.py`.
- In this runner, with no planner, the bot fills every pot with the crop the current step asks for and can run short of income in the middle chapters. Treat a STUCK as the bot's, not the game's, until checked by hand or in the sim.
- After the "Wash it" step, the careful personas (`support` above 0 in `A.PERSONAS`) also launder up to $1,000 every other day through the same cage shortcut (buy chips, bet what the cage asks at about 97% payback, cash out). The shortcut moves the clock as $100 blackjack hands and the cash-out would (`BAL.casinoMin`).
- The UI pass finds overflow and clipping only. Animation, input feel and general look are not checked. The scripted checks in `tests/` and a person's eyes still cover those.
- One run is one sample. Run a few seeds before drawing a conclusion.
- During "Rough trade" the bot sells up to 20 heat past its persona's limit, since the step is selling. It fires a runner who has had nothing to sell for two days and waits 10 days before hiring another. It leaves bags in the runners' chest instead of fetching them back each morning.
- The `exp` column includes the overnight charges (crew wages, court debt, rent) that `endDay()` books, shown on their own as `night` in the JSON.

`tests/test_playbot_smoke.py` runs it for a few days so the bot keeps working as the game changes.

## What the bot can play

- Every chapter: crops, selling, board jobs, the lab, fishing, pickpocketing, laundering, dinners, court dates (it pleads; the aggressive persona goes to trial).
- Real fights (`fightAgent` in `playbot.js`): it reads the other fighter's tell, slips or ducks, and punches in the openings. The bot turns off the game's quick-fight roll, so Pit fights and story fights are all played.
- Family outings: walk-to and shop plans in the page; catch with Nathan and the fishing lesson from `playbot.py`.
- Property, crew and Rook's runs (`A.expand()`), and the ending choice by persona.
- `day()` can pause for a real minigame (`rec.pause` = pit, fight, hold, catch, lesson); the runner plays it and calls `day(1)` to carry on with the same day.

A run from day 1 in this runner takes 20 to 40 seconds per game day and rarely gets past the clean-cash gates of the middle chapters. For late chapters start from a dev scenario (`--scenario harbor|pinewood|hillcrest|kingpin|act2|boardwalk|finale`) and say in the report that it was not a natural run, or use the sim, whose planner saves for those gates.

Still shortcuts in every runner: the bot keeps its rod and bait in the backpack, takes free bait when fishing, and pays the ferry fare without riding it.
