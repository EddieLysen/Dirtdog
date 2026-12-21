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
| Space / Enter / E | Next line in a conversation (arrows pick between choices) |
| 1–0, -, = | Pick hotbar slot |
| P | Phone, once you own one (13 apps: Messages, Map, Calendar, Bank, Crew, Garage, Lawyer, DropBox, Stocks, Memories, Paws, Errands, Guide) |
| V | Get in or out of your car |
| M | Map |
| I / Tab | Backpack |
| C | Wardrobe |
| J | Journal (6 tabs: Story, Jobs, Skills, Property, Family, Rewards) |
| H | Hide the HUD |
| N | Music on/off (volume in Esc → Sound) |
| Esc | Pause menu (Journal, Map, Backpack, Wardrobe, Mirror & names, Settings, Help with the how-to-play guide, Save & quit) |

Fights: A/D or ←/→ dodge, S/↓ duck (hold to block), Q head jab, E head hook, Z body jab, C body hook, Space star punch, Esc to run.

On a phone (held sideways) the game shows a joystick, Use, Menu, Phone and Bag buttons and a tap hotbar. Menu opens the pause menu, which has the Journal. Fights, the arcade cabinets, casino tables and cooking have their own tap buttons, including ◀ ▼ ▶, a HEAD JAB / HEAD HOOK / BODY JAB / BODY HOOK grid, ★ and Run in fights, and Pause and Quit in the arcade.

## Saves

Players sign in with Google and their progress is saved to their account in Firestore, so one game carries across devices. A save left in the browser from before cloud saves (localStorage key `g2g_save`) moves into the account on first sign-in. The game saves at the end of each day, after cutscenes and story steps, and whenever the tab is hidden or closed. A copy of the game opened from disk has no cloud and saves in the browser instead.

How saves are stored: [docs/firebase-setup.md](docs/firebase-setup.md). What's in a save: [docs/save-format.md](docs/save-format.md).

Use **Save & quit** in the Esc menu to save and go back to the title screen. There are no save files or save codes: the account holds the save. A player who has not signed in can play as a guest; a guest game is not saved until they sign in.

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
css/                  styles, one file per part of the screen (theme-noir.css is generated)
js/                   game code as plain scripts, loaded in order by index.html
  core/               cloud saves, canvas setup, helpers, time, actions, input, audio
  data/               map, items, story, balance numbers (balance.js), generated patch notes
  state/              the save state, old-save fixes, inventory, skills, perks
  art/                all art, drawn in code
  world/              people, interactions, buildings, the update step, lighting, render
  story/              main story helpers, quests, side and contact stories, lessons, the first day
  family/             home, family moments, outings, promises, decor, cooking, pets
  street/             crime, cops, buyers, regulars, tunnel runs, the lab, crew, court, fights, the rival
  money/              rewards and crates, achievements, stocks, bank, offshore, businesses, the central loop
  phone/              texts, phone apps, errands, delivery
  cars/               driving and the garage
  leisure/            fishing, the arcade, festivals and seasons
  casino/             the casino floor, blackjack, roulette, craps and two slot machines
  ui/                 menus, Journal, pause menu, phone, cutscenes, touch controls, Admin page
  dev/                admin dev tools (window.__dev and the Dev panel), loaded only for admins
  test-hook.js        window.__g, used by tests and the wiki exporter
  main.js             starts the game and runs the frame loop (loads last)
sw.js, manifest.webmanifest, icons/   the installable app
audio/                recorded music, ambience and sound effects, listed in audio/manifest.json
wiki/index.html       the player wiki (generated)
patch-notes/          the patch notes page (generated)
docs/                 architecture, save format, releasing, deploy, Firebase and audio notes
tests/                browser tests (see tests/README.md)
tools/wiki/           wiki generator (export_data.py, gen.py, tpl.html)
tools/pages/          header and styles shared by the wiki and the patch notes page (README.md)
tools/sim/            headless harness: the game in Node, a day in about 0.2 s, many seeds at once (README.md)
tools/playbot/        the playtest bot's brain, and a browser runner for it (README.md)
tools/uibot/          the same bot playing the real page with real keys and clicks (README.md)
tools/lint/           the check that no two scripts declare the same global name
tools/theme/          builds css/theme-noir.css
tools/release/        builds the patch notes from CHANGELOG.md
```

How the code fits together (load order, the frame loop, saves, the day cycle, menus, story steps,
balance numbers, tests and bots): [docs/architecture.md](docs/architecture.md). Rules for changing
the game: [CLAUDE.md](CLAUDE.md).

There are no image files: all art is drawn in code (`js/art/`). The town is drawn once at load
(`js/art/world-prerender.js`, street detail and shadows in `js/art/world-scenery.js`); the
time-of-day colour and night lights are in `js/world/lighting.js`. Sound is recorded (`audio/`, see
`docs/audio.md`), with synthesized fallbacks when the game is opened straight from disk.

## Checks

```bash
npm ci                                              # once: ESLint and Changesets
npx prettier --write "css/**/*.css" "js/**/*.js"    # format (.prettierrc.json)
npm run lint                                        # undefined names, and names declared in two scripts
python tests/run_all.py                             # the browser tests (tests/README.md)
```
