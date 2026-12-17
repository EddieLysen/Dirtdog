# Working on Dirtdogs

The game is the single file `index.html`. The player wiki (`wiki/index.html`) is generated from the game's data.

## After every code change

1. Run the tests: `python tests/run_all.py` (no page errors; `tmig` confirms old saves still load). GitHub Actions runs the same suite on every PR. Add a test for any new system.
2. If items, fish, cars, skills, quests or rules changed, rebuild the wiki:
   `python tools/wiki/export_data.py && python tools/wiki/gen.py`
3. Commit with a short message that says what changed, and push to `main`. This publishes straight to the live site, so only push what you have tested.
4. Update the private dev copy of the game.

## Deploying

Pushing to `main` deploys the game and wiki to GitHub Pages automatically (`.github/workflows/deploy-pages.yml`). There is no separate promotion step — players see the new build within a minute or two:

- Game: https://eddielysen.github.io/Dirtdog/
- Wiki: https://eddielysen.github.io/Dirtdog/wiki/

The workflow publishes `index.html` and `wiki/` as committed. It does not rebuild the wiki, so run step 2 before pushing or the wiki will be stale. Keep the game at the repo root and the repo named `Dirtdog` — saves are tied to that address, and changing it wipes everyone's progress.

## Standing rules

- Never break existing saves: `fromSave()` merges old saves into `newState()`, so add new state fields to `newState()` and migrate anything that changes shape.
- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
