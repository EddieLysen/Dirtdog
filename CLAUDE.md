# Working on Dirtdogs

The game is the single file `index.html`. The player wiki (`wiki/index.html`) is generated from the game's data.

## After every code change

1. Run the tests: `python tests/run_all.py` (no page errors; `tmig` confirms old saves still load). GitHub Actions runs the same suite on every PR. Add a test for any new system.
2. If items, fish, cars, skills, quests or rules changed, rebuild the wiki:
   `python tools/wiki/export_data.py && python tools/wiki/gen.py`
3. Commit with a short message that says what changed, and push to `dev`. That publishes the staging copy at https://eddielysen.github.io/Dirtdog/dev/. Check it there, then open a pull request from `dev` to `main`; merging it publishes to players.
4. Update the private dev copy of the game.

## Deploying

`.github/workflows/deploy-pages.yml` publishes both branches to one GitHub Pages site on every push to `main` or `dev`:

- Live (`main`): https://eddielysen.github.io/Dirtdog/ and /wiki/
- Staging (`dev`): https://eddielysen.github.io/Dirtdog/dev/ and /dev/wiki/

Players see a `main` push within a minute or two, so only merge to `main` what has been checked on staging. The workflow publishes `index.html` and `wiki/` as committed and does not rebuild the wiki, so run step 2 before pushing. Keep the game at the repo root and the repo named `Dirtdog` — saves are tied to that address, and changing it wipes everyone's progress.

Staging runs on the same origin as the live game, so the workflow renames the dev copy's storage keys (`g2g_save` becomes `g2g_dev_save`, and so on). A dev build can never read or change a player's real save. Don't add a storage key that doesn't start with `g2g_`, or the dev copy will share it. Repo settings this needs are in `docs/deploy-setup.md`.

## Standing rules

- Never break existing saves: `fromSave()` merges old saves into `newState()`, so add new state fields to `newState()` and migrate anything that changes shape.
- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
