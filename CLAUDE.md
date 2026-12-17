# Working on Gutter to Glory

The game is the single file `index.html`. The player wiki (`wiki/index.html`) is generated from the game's data.

## After every code change

1. Run the tests: `python tests/run_all.py` (no page errors; `tmig` confirms old saves still load). Add a test for any new system.
2. If items, fish, cars, skills, quests or rules changed, rebuild the wiki:
   `python tools/wiki/export_data.py && python tools/wiki/gen.py`
3. Commit with a short message that says what changed, and push to `main`.
4. Update the private dev copy of the game.

## Friends' copy

Friends play from a public link. Only update it when Eddie asks ("send my friends a new copy"). Never break existing saves: `fromSave()` merges old saves into `newState()`, so add new state fields to `newState()` and migrate anything that changes shape.

## Standing rules

- Don't rename places or people Eddie has named (Boone's, Michael's, Logan's, Jeret's Laundry, Adel's Exchange, Megan's, Sterling).
- Keep minigames as hard as they are unless asked; smooth them, don't make them easier.
- Keep the economy grindy and cross-skill gated.
- Use fictional names for drugs, casinos, brands and cars.
