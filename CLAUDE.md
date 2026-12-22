# Working on Dirtdogs

The game is `index.html` (markup only) plus the styles in `css/` and the scripts in `js/`. The player wiki (`wiki/index.html`) is generated from the game's data.

## Code layout

A map of how the pieces fit (frame loop, state and saves, day hooks, menus, story steps, balance, tests and bots) is in `docs/architecture.md`.

- `css/`: one file per part of the screen (base, hud, modal, phone, tables, cutscene, title...).
- `js/`: plain scripts, not ES modules, loaded in the order listed in `index.html`. They share one global scope, so a name defined in one file can be used in any other. There is no build step, and the game still runs straight from disk.
  - `core/`: cloud saves (`cloud.js`, loads first), canvas setup and constants (`boot.js`), helpers (`helpers.js`: random streams, the day-hook registry, formatting), time and movement (`time.js`, with the per-frame values in `MV`), actions (`actions.js`: every player command, shared by keyboard and touch), input, audio (`audio.js` mixer and effects, `audio-scape.js` ambience, footsteps and recorded music; files in `audio/`).
  - `data/`: map, items, wardrobe, interiors and the story (`game-data.js`: `STORY`, ranks, contacts). `balance.js` holds the tunable numbers (`BAL`: yields, pay, fees, heat tiers, business prices); `tuning.js` lets admins override them and `STRAINS` from Firestore, see `docs/firebase-setup.md`. `patch-notes.js` is generated.
  - `state/`: the save state (`state.js`: `newState()`, `fromSave()`, `stateText()`, `save()`), old-save fixes (`migrate.js`), inventory, skills, perks.
  - `art/`: all art, drawn in code (there are no image files); `fighter.js` draws the neon comic-noir boxers for fights.
  - `world/`: entities, interactions (with `endDay()`), buildings, the update step, cop sight, lighting, render, the later districts (`expansion.js`).
  - Gameplay is grouped by feature:
    - `story/`: Act II helpers (`act2.js`), quests, side stories and contact stories, the first fifteen minutes (`opening.js`), Teal's Tavern, completion. `lessons.js` teaches the game, including the first day.
    - `family/`: home and family (`home.js`, `family-life.js` with the bond meter), outings, promises, decor, cooking and its minigame, food buffs, pets.
    - `street/`: crime (locks, theft), cops and cop stops, buyers (`market.js`) and regulars, tunnel runs, the lab (`lab.js`, `scale.js`), pests, crew, court and the heat floor (`court.js`), the courthouse, fights (`punchout.js`, `pit-fighters.js`), the rival boss.
    - `money/`: `hooks.js` is the rewards file (the one Achievements list, crate rarities and odds, payday); `crates.js` opens crates; collections, the central loop (`loop.js`), what's possible today (`feasible.js`), stocks, bank, offshore, businesses.
    - `phone/`: texts, the phone's calendar, errands, delivery.
    - `cars/`: driving (`cars.js`) and the garage.
    - `leisure/`: fishing, the arcade, festivals, seasons.
  - `casino/`: the casino floor and cage (`casino.js`), the full-screen tables (`table.js`, blackjack, roulette, craps) and the two slot machines (`tidewater.js` Tidewater Riches, `dirt-link.js` Dirt Dog Link).
  - `ui/`: `ui.js` (`openModal()`, HUD, toasts), the Journal (6 tabs), pause menu, Guide, phone (13 apps), conversation scenes, shops, cutscenes, character creator, the admins-only Admin page (`admin.js`, balance settings), touch controls (`touch.js`, styles in `css/touch.css`; add `?touch=1` to the address to try them on a desktop).
  - `dev/`: the admin dev tools (`dev.js` is `window.__dev`, `panel.js` the Dev panel). Not linked in `index.html`: `test-hook.js` loads them for admins and for `?dev=1` on a local copy.
  - `test-hook.js` exposes `window.__g` for the tests and the wiki exporter. Keep its names working.
  - `main.js` starts the game and holds the frame loop. It loads last.
- `sw.js`: the service worker for the installed app (one cache per build, and a separate cache for recorded sounds).
- `css/theme-noir.css` is generated from the parchment CSS by `python tools/theme/gen_noir.py` (hand-written noir rules live in `tools/theme/noir-base.css`). Rerun it after changing colors in `css/`; `test_ui_theme` fails if it's stale. Screens that are dark on both themes (title, Admin page, Dev panel) use the `.night` class in `css/nav.css`, which repeats the noir values; keep the two in sync.
- Load order matters only for code that runs as a file loads (top-level statements). A function can call anything, but top-level code can only use files listed before it.
- A system that needs to hear about bedtime, the new morning, each hour or the twice-a-second check registers from its own file with `onNight(fn, order)`, `onMorning(fn, order)`, `onHour(fn, order)` or `onTick(fn, order)` (`js/core/helpers.js`); `endDay()` and `update()` run the lists. The order numbers are part of the game (the hooks share the seeded random streams): give a new hook its own number and add it to `tests/test_day_hooks.py`.
- New file: start it with `'use strict';` and add a `<script src>` line to `index.html` in the right place. `tests/test_file_layout.py` fails if a file isn't linked. Top-level names are global, so pick one no other script uses; `npm run lint` fails on a clash.

## After every code change

1. Format: `npx prettier --write "css/**/*.css" "js/**/*.js"` (settings in `.prettierrc.json`).
2. Lint: `npm run lint` (run `npm ci` once first). ESLint (`eslint.config.mjs`) reports names that no script defines; `tools/lint/globals.mjs` fails if two scripts declare the same top-level name. `test_lint` runs both.
3. Run the tests: `python tests/run_all.py` (no page errors; `test_save_old_build_loads` confirms old saves still load). GitHub Actions runs the same suite on every PR. Add a test for any new system.
4. If players will notice the change, add a patch note (a changeset): `npx changeset` (run `npm ci` once first), pick patch/minor/major, and write it for players. Claude can't answer the interactive prompts, so it writes the `.changeset/<topic>.md` file by hand (format in the `dirtdog-deploy` skill). See `docs/releasing.md`.
5. If items, fish, cars, skills, quests or rules changed, rebuild the wiki:
   `python tools/wiki/export_data.py && python tools/wiki/gen.py`
6. Commit with a short message that says what changed, then ship it as in "Branches and releases" below.

## Branches and releases

Full steps are in the `dirtdog-deploy` skill (`.claude/skills/dirtdog-deploy/SKILL.md`).

- Never commit or push straight to `main` or `dev`. Branch from `dev`, and open a pull request into `dev`.
- Tests run on every PR. Once they pass, merge into `dev` (Claude may merge its own PRs into `dev`).
- Merging into `dev` publishes staging at https://eddielysen.github.io/Dirtdog/dev/. Check the change there; signed-in admins can use the Dev panel to jump to the right game state (`dirtdog-admin` skill). On the live site admins play normally and only get the Dev panel with `?dev=1` in the address; keep that gate (`devWanted()` in `js/test-hook.js`).
- Players get changes only through a release. A person checks staging, then merges the bot's release PR into `dev`. That's the go-live step: once that PR's own tests have passed, the Ship release workflow merges `dev` into `main`, deploys live, tags `vX.Y.Z` and creates the GitHub release. Nobody opens a `dev` → `main` PR, and Claude never merges the release PR or pushes to `main` unless a person asks.
- Versions and patch notes: the version is in `package.json`, notes in `CHANGELOG.md`, managed by Changesets. Never bump the version or write `CHANGELOG.md` entries by hand: every player-facing PR adds a changeset (step 4), and the bot PR "Release the next version (patch notes)" into `dev` turns them into the version bump and notes. Merging that PR ships the release. Details in `docs/releasing.md`.

## Deploying

`.github/workflows/deploy-pages.yml` publishes both branches to one GitHub Pages site on every push to `main` or `dev`:

- Live (`main`): https://eddielysen.github.io/Dirtdog/ and /wiki/
- Staging (`dev`): https://eddielysen.github.io/Dirtdog/dev/ and /dev/wiki/

Releases: a workflow keeps a release PR open against `dev` that turns the waiting changesets into a new version, `CHANGELOG.md` entry and patch notes (`js/data/patch-notes.js` and `patch-notes/` are generated; don't edit them by hand). When that PR is merged and its tests have passed, `ship.yml` merges `dev` into `main` and starts the deploy, which tags the version and makes a GitHub release. Details in `docs/releasing.md`.

Players see a `main` push within a minute or two, so only merge a release PR once staging has been checked. The workflow publishes `index.html`, `css/`, `js/`, `wiki/` and the installable-app files (`manifest.webmanifest`, `sw.js`, `icons/`) and `patch-notes/` as committed, stamps the build into `sw.js` and the version line, joins the scripts `index.html` links into one `js/game.js` (`tools/deploy/join_scripts.py`; `cloud.js` keeps its own tag, the separate files are still published, and the repo itself stays unjoined), and adds `?v=<commit>` to every css/js link so browsers never mix old and new files. It does not rebuild the wiki, so run step 5 before pushing. Keep the game at the repo root and the repo named `Dirtdog` — saves are tied to that address, and changing it wipes everyone's progress.

Staging runs on the same origin as the live game, so the workflow renames the dev copy's storage keys in `index.html` and every `js/` file (`g2g_save` becomes `g2g_dev_save`, and so on). A dev build can never read or change a player's real save. Don't add a storage key that doesn't start with `g2g_` (in single quotes), or the dev copy will share it. Repo settings this needs are in `docs/deploy-setup.md`.

## Standing rules

- Never break existing saves: `fromSave()` merges old saves into `newState()` at every depth, so add new state fields to `newState()` (every saved field has its default there; never create one on first use with `S.x = S.x || ...`) and migrate anything that changes shape. Old-save fixes all live in `js/state/migrate.js`: add yours at the end of `migrate()` (raw save) or `migrateLoaded()` (after defaults), guarded by its own condition. Values that only matter while the page is open (animation, per-frame flags) stay off `S`. Keep `docs/save-format.md` up to date when you add or change a top-level save field.
- A system's nightly, morning, hourly or twice-a-second work registers with `onNight`/`onMorning`/`onHour`/`onTick` and gets an entry in `tests/test_day_hooks.py`. Don't call a system's function straight from `endDay()` or `update()`.
- Balance numbers go in `BAL` (`js/data/balance.js`), not in the code that uses them, and every `BAL` number needs a help entry in `TUNE_INFO` in `js/ui/admin.js` (`test_balance_overrides` fails without one).
- Removing a feature means removing all of it: its functions, tables, CSS, tests, docs, Guide text and bot code. `npm run lint` finds leftover names. Keep only the old-save fix.
- Random rolls in game code use `rnd(stream)` (`js/core/helpers.js`), not `Math.random()`, so seeded bot runs repeat.
- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
- Every story step (main story in `js/data/game-data.js`, side stories, contact stories) needs a `need` field saying what it asks of the player, for the playtest bot, e.g. `need: { harvest: ['glue', 1] }` or `need: { talk: 'teal' }`. The game ignores it; `chk` and `talk` still decide when the step is done. The vocabulary is in the comment above `STORY`; use `need: 'manual'` when nothing fits. `test_step_needs` fails if a new step has none. A main-story step's id comes from its title and saves store it, so adding or moving a step needs no save fix; if you reword a title, give the step `id: '<the old id>'` (`stepSlug` in `js/data/game-data.js`). (A hand-in item on a side-story step is `bring`, not `need`.)
- Players can be a man or a woman with a wife or a husband. Write family text for a man with a wife, then tag every word that depends on either: put `\u2063` right after a partner word (she, her as possessive, Mom), `\u2062` after a partner "her" that means "him", and `\u2061` after a player word (Dad, husband). `gx()` in `js/ui/creator.js` swaps them. `test_household_alerts` checks it.

## Documentation

- `README.md`: what the game is, controls, repo layout, rebuilding the wiki.
- `docs/architecture.md`: how the game is put together: load order, frame loop, saves, day hooks, menus, story steps, balance, tests and bots. Read it before a first change.
- `docs/save-format.md`: every top-level field in a save, and how to change the save safely.
- `.changeset/README.md`: how to write a patch note.
- `tools/uibot/README.md`: the bot that plays the real page at real speed with real keys and clicks.
- `tests/README.md`: running tests and what each one covers.
- `docs/deploy-setup.md`: one-time GitHub settings for the live and staging deploys.
- `docs/releasing.md`: versions, changesets, patch notes and tagging releases.
- `tools/pages/README.md`: the header and styles shared by the wiki and the patch notes page; regenerate both pages after changing them.
- `docs/audio.md`: the recorded sounds and music, the manifest, and how to add a sound.
- `docs/firebase-setup.md`: cloud saves, Firestore layout, the admin whitelist, emulator testing.
- `firestore.rules`: who can read and write what. Deploy with `firebase deploy --only firestore --project gutter-glory-9fab9`, only with the go-ahead of a person; that one project serves dev and live.
- `.claude/skills/dirtdog-deploy`: branch, PR, staging check, release, rollback.
- `tools/playbot/README.md` and `.claude/skills/dirtdog-playtest`: the playtest bot that plays the game fast and reports pacing, money and stuck steps.
- `tools/sim/README.md`: the headless harness that runs the game in Node (no browser) for fast, repeatable bot runs across many seeds. `tests/test_sim_harness.py` needs Node 20+ and `npm ci --prefix tools/sim`.
- `.claude/skills/dirtdog-admin`: Dev panel and `window.__dev`, player saves, snapshots, admins, rules.

Keep these up to date in the same PR as the change they describe.
