# Working on Dirtdogs

The game is `index.html` (markup only) plus the styles in `css/` and the scripts in `js/`. The player wiki (`wiki/index.html`) is generated from the game's data.

## Code layout

- `css/`: one file per part of the screen (base, hud, modal, phone, tables, cutscene, title...).
- `js/`: plain scripts, not ES modules, loaded in the order listed in `index.html`. They share one global scope, so a name defined in one file can be used in any other. There is no build step, and the game still runs straight from disk.
  - `core/` cloud saves (`cloud.js`, loads first), canvas setup, helpers, time, actions (every player command, shared by keyboard and touch), input, audio · `data/` map, items, wardrobe and other tables · `state/` save state, migrations, inventory, skills, perks
  - `art/` all pixel art, drawn in code (there are no image files) · `world/` entities, interactions, buildings, update, render
  - `systems/` quests, fishing, crime, stocks, side stories and other gameplay · `life/` phone-era systems: seasons, cooking, crew, cars, court, the rival boss, pets
  - `casino/` the casino, its full-screen tables and classic slots · `ui/` menus, journal, tutorial, guide, phone UI, cutscenes, character creator, touch controls (`touch.js`, styles in `css/touch.css`; add `?touch=1` to the address to try them on a desktop)
  - `test-hook.js` exposes `window.__g` for the tests and the wiki exporter. Keep its names working.
  - `main.js` starts the game. It loads last.
- Load order matters only for code that runs as a file loads (top-level statements). A function can call anything, but top-level code can only use files listed before it.
- New file: start it with `'use strict';` and add a `<script src>` line to `index.html` in the right place. `tests/tlayout.py` fails if a file isn't linked.

## After every code change

1. Format: `npx prettier --write "css/**/*.css" "js/**/*.js"` (settings in `.prettierrc.json`).
2. Run the tests: `python tests/run_all.py` (no page errors; `tmig` confirms old saves still load). GitHub Actions runs the same suite on every PR. Add a test for any new system.
3. If players will notice the change, add a patch note: `npx changeset` (run `npm ci` once first), pick patch/minor/major, and write it for players. See `docs/releasing.md`.
4. If items, fish, cars, skills, quests or rules changed, rebuild the wiki:
   `python tools/wiki/export_data.py && python tools/wiki/gen.py`
5. Commit with a short message that says what changed, and push to `dev`. That publishes the staging copy at https://eddielysen.github.io/Dirtdog/dev/. Check it there, then open a pull request from `dev` to `main`; merging it publishes to players.

## Deploying

`.github/workflows/deploy-pages.yml` publishes both branches to one GitHub Pages site on every push to `main` or `dev`:

- Live (`main`): https://eddielysen.github.io/Dirtdog/ and /wiki/
- Staging (`dev`): https://eddielysen.github.io/Dirtdog/dev/ and /dev/wiki/

Releases: a workflow keeps a release PR open against `dev` that turns the waiting changesets into a new version, `CHANGELOG.md` entry and patch notes (`js/data/patch-notes.js` and `patch-notes/` are generated; don't edit them by hand). When a new version reaches `main`, the deploy tags it and makes a GitHub release. Details in `docs/releasing.md`.

Players see a `main` push within a minute or two, so only merge to `main` what has been checked on staging. The workflow publishes `index.html`, `css/`, `js/`, `wiki/` and the installable-app files (`manifest.webmanifest`, `sw.js`, `icons/`) and `patch-notes/` as committed, stamps the build into `sw.js` and the version line, and adds `?v=<commit>` to every css/js link so browsers never mix old and new files. It does not rebuild the wiki, so run step 4 before pushing. Keep the game at the repo root and the repo named `Dirtdog` — saves are tied to that address, and changing it wipes everyone's progress.

Staging runs on the same origin as the live game, so the workflow renames the dev copy's storage keys in `index.html` and every `js/` file (`g2g_save` becomes `g2g_dev_save`, and so on). A dev build can never read or change a player's real save. Don't add a storage key that doesn't start with `g2g_` (in single quotes), or the dev copy will share it. Repo settings this needs are in `docs/deploy-setup.md`.

## Standing rules

- Never break existing saves: `fromSave()` merges old saves into `newState()`, so add new state fields to `newState()` and migrate anything that changes shape.
- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
