---
name: dirtdog-admin
description: Use for Dirtdogs admin work - the in-game Dev panel and window.__dev tools, jumping to a game state, loading a player's save to reproduce a bug, shared snapshots, adding or removing admins, and changing or deploying firestore.rules.
---

# Dirtdogs admin tools

Admins are Google accounts on a whitelist in Firestore. A signed-in admin gets the dev tools
(`js/dev/dev.js` and the Dev panel in `js/dev/panel.js`); players never download them.
On the live site admins only get them with `?dev=1` in the address (see below).
Eddie and Rusty are admins.

## Facts to keep straight

- **One Firebase project for everything:** `gutter-glory-9fab9`. `CONFIGS.live` and
  `CONFIGS.dev` in `js/core/cloud.js` share its config (live saves in `players/`, staging in
  `dev_players/`), so a rules change or a data change affects dev and live together.
- **Live needs `?dev=1`:** on https://eddielysen.github.io/Dirtdog/ an admin plays like any player
  (no DEV badge, no panel, no sandbox) so admins can actually play. Open
  https://eddielysen.github.io/Dirtdog/?dev=1 to get the tools there. On `/dev/` staging admins
  always get them. The gate is `devWanted(Cloud.env)` in `js/test-hook.js`, called from
  `afterSignIn` in `js/main.js`; `test_tools_admin` covers it. Keep it when changing either file.
- **Whitelist:** the `admins` collection. Document ID = the account's Gmail address in lowercase
  (or its Firebase uid). Fields don't matter; `name: "Eddie"` helps. Deleting the doc removes access.
  `firestore.rules` makes `admins/` unwritable from the game, so changes are made by hand in
  the Firebase console (Firestore Database → Data) by the project owner (Rusty) or anyone he
  added to the Firebase project. Claude cannot add admins.
- **Sandbox:** from the first dev-tool change, saves go to `players/{uid}/saves/sandbox`, never
  the admin's real save (`main`). Reloading the page goes back to the real save.
- **Rules enforce everything.** The client check (`Cloud.isAdmin()` in `js/core/cloud.js`) only
  decides whether to load the tools. Admins can read, never write, other players' profiles and saves.

## Using the tools in the game

1. Open https://eddielysen.github.io/Dirtdog/dev/ (or the live site with `?dev=1`) and sign in
   with the whitelisted Google account.
2. The DEV badge shows bottom-left. Press backtick (`` ` ``) to open the panel.
3. Tabs: **Start** (scenarios + seed), **Story** (chapter/step, karma, ending, side stories),
   **Skills**, **Stuff** (money, rank, items, fill the bag with product to sell, gear, cars, crew, pets, drip, family, court),
   **Time** (sleep N nights, jump day/season/festival, clock), **Events** (cop stop, bust,
   mugging, overdose, rival hit, court today, payday, loot crate, quest board, next morning, and
   replay any cutscene; each sets up what it needs first), **State** (inspect and
   edit `S`, run `check()`), **Snapshots** (shared with every admin), **Players** (load a
   player's save by email or uid into your sandbox, read-only), **Balance** (the same editor as the title screen's Admin button, which admins see on live and /dev/ without `?dev=1`: override
   `BAL.*` / `STRAINS.*` numbers in Firestore `config/dev` or `config/live` without a deploy,
   with a change log and rollback; players get it on their next load; details in
   `docs/firebase-setup.md`).

The same things from the browser console on `window.__dev` (full list at the top of `js/dev/dev.js`):

```js
__dev.scenarios()                 // fresh, flats, harbor, pinewood, hillcrest, kingpin, act2,
                                  // boardwalk, finale, postgame, busted, winter
__dev.load('harbor', {seed: 7})   // fresh character at a chapter, fixed randomness
__dev.story(4, 2)                 // walk the story to Chapter 5 step 3 (0-based)
__dev.skill('fish', 7); __dev.money({clean: 50000}); __dev.give('id', 3); __dev.car('id')
__dev.gear('bag', 2); __dev.fillBag('hard')  // biggest bag, every slot 99 product ('weed', 'hard', 'all')
__dev.sleep(10)                   // real overnight ticks: rent, growth, court, texts
__dev.check()                     // list anything inconsistent in the save
__dev.events(); __dev.event('copStop')    // fire an event now; __dev.cutscene('prop') replays one
await __dev.snap('name'); await __dev.restore('name'); await __dev.snaps()
await __dev.player('someone@gmail.com')   // their main save into your sandbox
__dev.exportState() / __dev.importState(json)
```

Every change goes through the game's own code where it has it, and tags the save with
`S.dev = {touched: true, log: [...]}` so dev-made saves can be told apart.

## Using the tools from Claude (no sign-in)

Claude can't sign in to Google. Locally the tools load without sign-in when the page is opened
from `file://` or `localhost` with `?dev=1`; snapshots then live in localStorage and the Players
tab is off. Use this to reproduce a state, screenshot it, or write a test:

```python
from playwright.sync_api import sync_playwright
import pathlib
url = pathlib.Path('index.html').resolve().as_uri() + '?dev=1'
with sync_playwright() as p:
    b = p.chromium.launch(); pg = b.new_page()
    pg.goto(url); pg.wait_for_function('window.__dev')
    print(pg.evaluate("__dev.load('busted', {seed: 3})"))
    pg.screenshot(path='/tmp/busted.png')
```

To reproduce a player's bug from Claude: ask the admin to export the save from the Players tab
(or `copy(__dev.exportState())` after loading it) and paste the JSON, then `__dev.importState(json)`.
Treat player saves as private: don't commit them; strip names/emails if one becomes a test fixture.

## Changing the tools

- New scenario: add it to `SC` in `js/dev/dev.js` as a recipe of the levers (`D.story`, `D.skill`, ...),
  not a saved blob, so it stays valid when `newState()` gains fields.
- New lever: add the function, put it in `API`, and add a panel control in `js/dev/panel.js`.
- Tests: `python tests/run_all.py tools_` (whitelist gate, sandbox, snapshots, player
  load, every panel tab; every scenario loads, sleeps and round-trips clean). Then the full
  suite as in CLAUDE.md.

## Changing access rules

1. Edit `firestore.rules`. Keep `admins/` write-protected and keep player saves writable only by
   their owner (`me(uid)`); admins get read only.
2. Test against the emulator (see "Testing" in `docs/firebase-setup.md`) and run `test_tools_admin`.
3. Ship the rules change in a PR like any other change (`dirtdog-deploy` skill).
4. Deploying rules is a separate, manual step that hits the one shared project, dev and live at
   once. Only after the PR is merged and the person says go:
   `firebase deploy --only firestore --project gutter-glory-9fab9` (needs `firebase login` with
   an account on the project; Claude's cloud sessions usually can't, so hand the command over).
