# Dirtdogs

A cozy-gritty pixel crime sim in the spirit of Stardew Valley. You start with nothing in an alley in Port Paloma and work your way to the house at the end of Fifth Street: grow, hustle, fish, gamble, invest, build a crew and take on the Duke, all while keeping Jenn and Nathan in your life.

The game is plain HTML, CSS and JavaScript. No install, no build step.

## Play

- **In a browser:** open `index.html` (keep it next to the `css/` and `js/` folders).
- **Online:** [play here](https://eddielysen.github.io/Dirtdog/) — the wiki is at [/wiki/](https://eddielysen.github.io/Dirtdog/wiki/). Every push to `main` republishes both automatically via GitHub Actions. The `dev` branch is published as a staging copy at [/dev/](https://eddielysen.github.io/Dirtdog/dev/), with its own saves; see [docs/deploy-setup.md](docs/deploy-setup.md).

Each release has patch notes: on the title screen, in the pause menu and at [/patch-notes/](https://eddielysen.github.io/Dirtdog/patch-notes/). How versions and releases work: [docs/releasing.md](docs/releasing.md).

## Player wiki

`wiki/index.html` covers every item, fish, car, skill, quest, casino game and rule, with search. Story steps are hidden behind spoiler toggles.

## Controls

| Key | Action |
|---|---|
| WASD / arrows | Move |
| Shift | Run (hold) |
| E / click | Interact |
| 1–0, -, = | Pick hotbar slot |
| P | Phone |
| V | Get in or out of your car |
| M | Map |
| I / Tab | Backpack |
| C | Wardrobe |
| J | Journal |
| H | Hide the HUD |
| N | Music on/off (volume in Esc → Sound) |
| Esc | Menu |

## Saves

Progress is saved in the browser (localStorage key `g2g_save`), not in the file. Updating the game files keeps everyone's progress as long as they open it at the same address in the same browser. Older saves are migrated automatically and backed up first (`g2g_save_backup`).

Use **Save and quit** in the Esc menu to save and go back to the title screen. Save files and save codes (export/import) were removed once saves moved to the player's Google account.

## Rebuilding the wiki

The wiki is generated from the game's own data, so it always matches the numbers in the game. After changing the game:

```bash
pip install playwright && playwright install chromium
python tools/wiki/export_data.py   # reads the game, writes tools/wiki/data.json
python tools/wiki/gen.py           # writes wiki/index.html
```

## Repo layout

```
index.html            the game's page: markup, plus links to css/ and js/
css/                  styles, one file per part of the screen
js/                   game code as plain scripts, loaded in order by index.html
  core/ data/ state/ art/ world/ systems/ life/ casino/ ui/
  test-hook.js        window.__g, used by tests and the wiki exporter
  main.js             starts the game (loads last)
wiki/index.html       the player wiki
tools/wiki/           wiki generator (export_data.py, gen.py, tpl.html)
tests/                browser tests (see tests/README.md)
```

There are no image or sound files: all art is drawn in code (`js/art/`).

Code style is Prettier (`.prettierrc.json`): `npx prettier --write "css/**/*.css" "js/**/*.js"`.
