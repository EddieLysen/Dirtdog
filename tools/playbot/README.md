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
- After the "Wash it" step, personas that pay support also launder up to $1,000 every other day through the same cage shortcut (buy chips, bet what the cage asks at about 97% payback, cash out). A step without one is reported as STUCK. To add one, put an `else if (st === 'Step name') ...` branch in `A.hooks` in `playbot.js`.
- The UI pass finds overflow and clipping only. Animation, input feel and general look are not checked. The scripted checks in `tests/` and a person's eyes still cover those.
- One run is one sample. Run a few seeds before drawing a conclusion.
- During "Rough trade" the bot sells up to 20 heat past its persona's limit, since the step is selling. It fires a runner who has had nothing to sell for two days and waits 10 days before hiring another . It leaves bags in the runners' chest instead of fetching them back each morning.
- The `exp` column includes the overnight charges (crew wages, court debt, rent) that `endDay()` books, shown on their own as `night` in the JSON.

`tests/test_playbot_smoke.py` runs it for a few days so the bot keeps working as the game changes.

## Where this stands (18 December 2026) — pick up here

Goal: all three personas play every chapter from day 1 with real actions, then we review each chapter.

**What the bot can do now**

- Chapters 1–6 from a fresh start (crops, selling, board jobs, lab, fishing, pickpocketing, laundering, support, dinners).
- Court dates: goes to court and pleads (aggressive goes to trial). Before this it skipped court, got a bench warrant
  and sat at heat 41 for a week at a time.
- Real fights (`fightAgent` in `playbot.js`): reads the other fighter's tell and slips or ducks, punches in the openings.
  The bot turns off the game's quick-fight roll, so Pit fights, Junior, Benny and the Snorlax fight are all played.
- Family outings: walk-to and shop plans in the page; catch with Nathan and the fishing lesson from `playbot.py`.
- Late steps, each tested on its own from a dev scenario: Teal's rumor, Lay low, spa day, Benny, Moose, three Pit
  wins, Boardwalk sales, Junior, Yacht Club, island sales, Rook's flying run, the talk, the championship (Saturday),
  the sunset cruise, the sit-down and the ending choice.
- `day()` can pause for a real minigame (`rec.pause` = pit, fight, hold, catch, lesson); `playbot.py` plays it and
  calls `day(1)` to carry on with the same day.

**Not verified yet**

- One unbroken run through chapters 10–13 (it was stopped part-way; every step passed on its own).
- `A.expand()` — buying the apartment, Trap House and warehouse, tending indoor pots, hiring a lookout and runners,
  stocking the runners' chest, and Rook's daily run. Written and loads without errors, not yet seen working in a run.
- A fresh natural run past Chapter 4. The last one (`docs/playtests/2026-12-18-conservative-60d-natural.json`)
  stalled at "Rough trade" from day 30 because of the skipped court dates, which is now fixed.

**Next steps**

1. `python3 tools/playbot/playbot.py --days 60 --scenario boardwalk --persona conservative --stuck-days 14 --json /tmp/late.json`
   to confirm chapters 10–13 end to end (a development check, not a natural run).
2. `python3 tools/playbot/playbot.py --days 300 --seed 2 --persona conservative --stuck-days 40 --json out.json --save st.json`
   for the first full natural run. About 20–40 seconds per game day; run one bot at a time (two cores).
3. Watch the clean-cash gates: $5,000 (ch 4), $90,000 mansion (ch 6), $25,000 (ch 8), $100,000 (ch 11). If the bot
   sits on one, check whether `A.expand()` is hiring and whether runners are selling before blaming the game.
4. Then aggressive and casual, and the chapter-by-chapter review.

**Things the bot found in the game (not yet changed)**

- With Pinewood unlocked there are 7 family plans and `famToday()` uses `(day*7+3) % 7`, so "Today's plan" is
  Grocery run every day (Fishing lesson on the days after one).
- Skipping court pins heat at 45 for 7 days; one missed pop-up costs a week of selling.
- "Sharpen up" is silently blocked by the cross-skill cap when any skill is 0.
- The bot keeps its rod and bait in the backpack and takes the rod back from a chest before fishing.
- Still shortcuts: the bot teleports, takes free bait when fishing, and pays the ferry fare without riding it.
