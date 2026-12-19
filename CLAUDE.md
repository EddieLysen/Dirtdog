# Working on Dirtdogs

The game is `index.html` (markup only) plus the styles in `css/` and the scripts in `js/`. The player wiki (`wiki/index.html`) is generated from the game's data.

## Code layout

- `css/`: one file per part of the screen (base, hud, modal, phone, tables, cutscene, title...).
- `js/`: plain scripts, not ES modules, loaded in the order listed in `index.html`. They share one global scope, so a name defined in one file can be used in any other. There is no build step, and the game still runs straight from disk.
  - `core/` cloud saves (`cloud.js`, loads first), canvas setup, helpers, time, actions (every player command, shared by keyboard and touch), input, audio (`audio.js` mixer and effects, `audio-scape.js` ambience, footsteps and recorded music; files in `audio/`) · `data/` map, items, wardrobe and other tables (`balance.js` holds the tunable numbers from the balance pass: yields, delivery pay, casino fee, heat band names; `tuning.js` lets admins override them and `STRAINS` from Firestore, see `docs/firebase-setup.md`) · `state/` save state (`state.js`), old-save fixes (`migrate.js`), inventory, skills, perks
  - `art/` all art, drawn in code (there are no image files); `fighter.js` draws the neon comic-noir boxers for fights · `world/` entities, interactions, buildings, update, render
  - `systems/` quests, fishing, crime, stocks, side stories and other gameplay · `life/` phone-era systems: seasons, cooking, crew, cars, court, the rival boss, pets
  - `casino/` the casino, its full-screen tables and classic slots · `ui/` menus, journal, tutorial, guide, phone UI, cutscenes, character creator, the admins-only Admin page (`admin.js`, balance settings), touch controls (`touch.js`, styles in `css/touch.css`; add `?touch=1` to the address to try them on a desktop)
  - `test-hook.js` exposes `window.__g` for the tests and the wiki exporter. Keep its names working.
  - `main.js` starts the game. It loads last.
- `css/theme-noir.css` is generated from the parchment CSS by `python tools/theme/gen_noir.py` (hand-written noir rules live in `tools/theme/noir-base.css`). Rerun it after changing colors in `css/`; `test_ui_theme` fails if it's stale.
- Load order matters only for code that runs as a file loads (top-level statements). A function can call anything, but top-level code can only use files listed before it.
- A system that needs to hear about bedtime, the new morning, each hour or the twice-a-second check registers from its own file with `onNight(fn, order)`, `onMorning(fn, order)`, `onHour(fn, order)` or `onTick(fn, order)` (`js/core/helpers.js`); `endDay()` and `update()` run the lists. The order numbers are part of the game (the hooks share the seeded random streams): give a new hook its own number and add it to `tests/test_day_hooks.py`.
- New file: start it with `'use strict';` and add a `<script src>` line to `index.html` in the right place. `tests/test_file_layout.py` fails if a file isn't linked.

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

Players see a `main` push within a minute or two, so only merge a release PR once staging has been checked. The workflow publishes `index.html`, `css/`, `js/`, `wiki/` and the installable-app files (`manifest.webmanifest`, `sw.js`, `icons/`) and `patch-notes/` as committed, stamps the build into `sw.js` and the version line, and adds `?v=<commit>` to every css/js link so browsers never mix old and new files. It does not rebuild the wiki, so run step 5 before pushing. Keep the game at the repo root and the repo named `Dirtdog` — saves are tied to that address, and changing it wipes everyone's progress.

Staging runs on the same origin as the live game, so the workflow renames the dev copy's storage keys in `index.html` and every `js/` file (`g2g_save` becomes `g2g_dev_save`, and so on). A dev build can never read or change a player's real save. Don't add a storage key that doesn't start with `g2g_` (in single quotes), or the dev copy will share it. Repo settings this needs are in `docs/deploy-setup.md`.

## Standing rules

- Never break existing saves: `fromSave()` merges old saves into `newState()` at every depth, so add new state fields to `newState()` (every saved field has its default there; never create one on first use with `S.x = S.x || ...`) and migrate anything that changes shape. Old-save fixes all live in `js/state/migrate.js`: add yours at the end of `migrate()` (raw save) or `migrateLoaded()` (after defaults), guarded by its own condition. Values that only matter while the page is open (animation, per-frame flags) stay off `S`. Keep `docs/save-format.md` up to date when you add or change a top-level save field.
- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
- Every story step (main story in `js/data/game-data.js`, side stories, contact stories) needs a `need` field saying what it asks of the player, for the playtest bot, e.g. `need: { harvest: ['glue', 1] }` or `need: { talk: 'teal' }`. The game ignores it; `chk` and `talk` still decide when the step is done. The vocabulary is in the comment above `STORY`; use `need: 'manual'` when nothing fits. `test_step_needs` fails if a new step has none. A main-story step's id comes from its title and saves store it, so adding or moving a step needs no save fix; if you reword a title, give the step `id: '<the old id>'` (`stepSlug` in `js/data/game-data.js`). (A hand-in item on a side-story step is `bring`, not `need`.)
- Players can be a man or a woman with a wife or a husband. Write family text for a man with a wife, then tag every word that depends on either: put `\u2063` right after a partner word (she, her as possessive, Mom), `\u2062` after a partner "her" that means "him", and `\u2061` after a player word (Dad, husband). `gx()` in `js/ui/creator.js` swaps them. `test_household_alerts` checks it.

## Documentation

- `README.md`: what the game is, controls, repo layout, rebuilding the wiki.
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
