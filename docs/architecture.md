# How the game is put together

A short map for someone opening the repo for the first time. The rules for changing the game are in
[CLAUDE.md](../CLAUDE.md); this page says where things are and how they connect.

## Scripts and the shared scope

- The game is [index.html](../index.html) (markup), the styles in `css/` and the scripts in `js/`.
  There is no build step and no bundler: the page works opened straight from disk.
- The scripts are plain scripts, not modules. `index.html` loads them in a fixed order and they all
  share one global scope. A `function` or top-level `const` in one file is visible in every other.
- Load order matters only for code that runs while a file loads. A function body can call anything.
  Top-level statements can only use names from files listed earlier. Roughly: `core/` → `data/` →
  `state/` → `art/` → `world/`, `ui/`, the feature folders
  (`story/`, `family/`, `street/`, `money/`, `phone/`, `cars/`, `leisure/`, in an order that mixes them), `casino/` → `test-hook.js` → `main.js`.
- The deployed site joins those scripts, in the same order, into one `js/game.js`
  ([tools/deploy/join_scripts.py](../tools/deploy/join_scripts.py), run by the deploy workflow), so
  players download one file. `js/core/cloud.js` keeps its own tag because it is the one file that
  isn't strict. The repo and the tests use the separate files; `test_joined_build` checks the joined
  page. Every other file starts with `'use strict';`, or the join fails.
- Because every top-level name is global, two files must not declare the same one. `npm run lint`
  checks that ([tools/lint/globals.mjs](../tools/lint/globals.mjs)) and reports any name no script
  defines ([eslint.config.mjs](../eslint.config.mjs)).
- Art is drawn in code ([js/art/](../js/art/)); there are no image files. Sound is recorded files in
  `audio/` with a synth fallback ([audio.md](audio.md)).

## The frame loop

`frame()` in [js/main.js](../js/main.js) runs once per screen refresh:

1. **Update.** `update(dt)` in [js/world/update.js](../js/world/update.js) moves the clock (a game
   minute is 0.35 s), the player, people, cops and plants. It is skipped while a menu, a lesson or a
   touch overlay is open, so the game pauses behind menus. Something that takes time behind a menu
   moves the clock itself: `spendMinutes(m)` in [js/core/time.js](../js/core/time.js) jumps it, runs
   `hourPassed()` for each hour on the way and stops at 2am (each casino round does this through
   `casinoClock()`, `BAL.casinoMin` minutes a round). Stock prices and the twice-a-second checks only
   move in `update()`, so they stand still through such a jump and carry on afterwards.
2. **Render.** `render()` in [js/world/render.js](../js/world/render.js) draws the world on the
   canvas. The town is drawn once at load and reused
   ([js/art/world-prerender.js](../js/art/world-prerender.js)); lighting is in
   [js/world/lighting.js](../js/world/lighting.js).
3. **HUD.** `drawHUD()` and `drawHotbar()` ([js/ui/ui.js](../js/ui/ui.js)) update the HTML around the
   canvas, then the "press E" prompt and the objective bar.

Values that only matter while the page is open (movement, animation, `frameDt`) live in `MV` and
module variables in [js/core/time.js](../js/core/time.js), never in the save.

Player commands go through `act(name, arg)` in [js/core/actions.js](../js/core/actions.js). The
keyboard ([js/core/input.js](../js/core/input.js)) and the touch controls
([js/ui/touch.js](../js/ui/touch.js)) both call it, so a new command works on both.

## State and saves

- `S` is the whole game state: one plain object. `newState()` in
  [js/state/state.js](../js/state/state.js) builds a new game and is the list of every saved field
  with its default.
- `stateText()` turns `S` into the save text (JSON, plus the id of the current story step). `save()`
  writes it.
- `fromSave(saved)` loads a save: `migrate(saved)` fixes the raw save, the save is merged over
  `newState()` at every depth (so new fields get their defaults), then `migrateLoaded(s, saved)`
  fixes what needs the defaults. Both fix functions are in
  [js/state/migrate.js](../js/state/migrate.js), the one place for old-save fixes.
- Where it is stored: on the hosted game, in Firestore under the player's Google account
  ([js/core/cloud.js](../js/core/cloud.js), [firebase-setup.md](firebase-setup.md)). Opened from disk,
  in `localStorage` (`g2g_save`). A guest on the hosted game is not saved at all.
- Field-by-field reference and the rules for changing the save: [save-format.md](save-format.md).

## The day cycle and the hook registry

The clock runs from morning to 2am. At 2am, or when the player sleeps, `endDay(where)` in
[js/world/interactions.js](../js/world/interactions.js) ends the day and starts the next.

Systems do not get called by name from `endDay()` or `update()`. Each registers its own work from
its own file, with an order number ([js/core/helpers.js](../js/core/helpers.js)):

| Call | When it runs |
| --- | --- |
| `onNight(fn, order)` | Bedtime, before the day number changes |
| `onMorning(fn, order)` | The new day, after plants, heat and weather |
| `onHour(fn, order)` | Each time the clock passes an hour |
| `onTick(fn, order)` | About twice a second while playing |

Hooks run from the lowest order number up. The order is part of the game, because hooks share the
seeded random streams. [tests/test_day_hooks.py](../tests/test_day_hooks.py) lists every hook and
its number; add yours there.

Random rolls use `rnd(stream)` from the same file. In live play it is `Math.random`. After
`seedRng(n)` (bots and tests) each stream (weather, buyers, cops, loot, market, fishing, crime)
repeats exactly.

## Menus

Every menu is one call: `openModal(title, html, btns, acts)` in [js/ui/ui.js](../js/ui/ui.js).

- `html` is the body. `btns` is the footer row: `{ l: 'Label', f: () => ..., dis: true }`. Number
  keys press them.
- A button inside the body carries `data-a="N"` and runs `acts[N]`.
- A menu redraws itself by calling its own function again. `closeModal()` closes it.
- While the phone is open, the same call draws inside the phone
  ([js/ui/phone-ui.js](../js/ui/phone-ui.js), `APPS` lists the 13 apps).
- Conversations use `talk()` in [js/ui/scene.js](../js/ui/scene.js); shops lay out cards with
  `shopGrid()` in [js/ui/shop.js](../js/ui/shop.js); the Journal's six tabs are `JR_TABS` in
  [js/ui/journal.js](../js/ui/journal.js); the pause menu is [js/ui/pause.js](../js/ui/pause.js).
- Short messages are `toast(msg, cls)`. Text written for a keyboard is reworded for touch
  automatically.
- Colors: the parchment CSS is written by hand and `css/theme-noir.css` (the default look) is
  generated from it by `python tools/theme/gen_noir.py`.

## Story steps

- The main story is `STORY` in [js/data/game-data.js](../js/data/game-data.js): a list of chapters,
  each with `steps`. `S.story` holds the chapter `ch` and step `st`.
- A step has a title `t`, a description `d`, and either `chk` (a function that returns true when the
  step is done) or `talk` (the person to speak to). `rw` is its reward. `storyCheck()` runs the
  current step's `chk` and moves the story on.
- `need` says what the step asks of the player (`need: { harvest: ['glue', 1] }`). The game ignores
  it; the playtest bot reads it. The vocabulary is in the comment above `STORY`.
- Each step has an `id` made from its title (`stepSlug`). Saves store the id, so adding or moving a
  step needs no save fix. If a title is reworded, give the step its old `id`.
- Side stories ([js/story/side-stories.js](../js/story/side-stories.js),
  [side-story-steps.js](../js/story/side-story-steps.js)) and contact stories
  ([js/story/story-threads.js](../js/story/story-threads.js)) work the same way with their own
  tables.
- The first day is taught by the lessons in [js/story/lessons.js](../js/story/lessons.js).

## Balance numbers

- Tunable numbers live in `BAL` in [js/data/balance.js](../js/data/balance.js). Strain prices and
  grow times are in `STRAINS` in [js/data/items.js](../js/data/items.js).
- Admins can override both without a deploy. The overrides are stored in Firestore and applied at
  load by `applyTuning()` in [js/data/tuning.js](../js/data/tuning.js). The Admin page
  ([js/ui/admin.js](../js/ui/admin.js)) edits them; each number needs a help entry in `TUNE_INFO`
  there. Details in [firebase-setup.md](firebase-setup.md).
- The headless bot takes the same paths: `--set BAL.deliveryMult=1.5`.

## Tests and bots

- [tests/](../tests/README.md): Playwright scripts that drive the real page. `python
  tests/run_all.py` runs them all. They reach the game through `window.__g`
  ([js/test-hook.js](../js/test-hook.js)) and set up states with the dev tools, `window.__dev`
  ([js/dev/dev.js](../js/dev/dev.js)), which admins also get in the game as the Dev panel.
- [tools/sim/](../tools/sim/README.md): the game in Node with a fake clock. A game day takes about
  0.2 s and a seed repeats exactly. Use it for pacing and balance sweeps.
- [tools/playbot/](../tools/playbot/README.md): the bot's brain (`playbot.js`), shared by the sim,
  and a browser runner for it.
- [tools/uibot/](../tools/uibot/README.md): the same bot playing the real page at real speed with
  real keys and clicks.
- [tools/wiki/](../tools/wiki/): builds the player wiki from the game's own data.

## Shipping

Branch from `dev`, open a PR into `dev`, add a changeset if players will notice. `dev` publishes
staging; merging the release PR ships to players. See [releasing.md](releasing.md) and
[deploy-setup.md](deploy-setup.md).
