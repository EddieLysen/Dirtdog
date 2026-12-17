# Tests

Browser tests drive the real game (`../index.html`, which loads `../css/` and `../js/`) with Playwright and fail on any page error.

```bash
pip install -r tests/requirements.txt && playwright install chromium
python tests/run_all.py            # everything (about 2.5 minutes, 4 at a time)
python tests/run_all.py t38 tmig   # just some
python tests/run_all.py -j 1       # one at a time
```

Run them after every change. GitHub Actions also runs them on every pull request and on pushes to `main` and `dev` (`.github/workflows/tests.yml`); a failed run uploads `tests/shots/` as an artifact. Key ones:

| Test | Covers |
|---|---|
| `tmig` | A save made in an older build (`fixtures/old_build.html`) loads in the current game with nothing lost |
| `t19`, `t46` | Old-save migration and older open court cases |
| `t33`, `t44` | Export/import saves (file and save code) |
| `t29`, `t30` | Blackjack, roulette, crapless craps, slots |
| `t31`, `t32` | Family outings, decorating |
| `t35`–`t37b`, `t42` | Stocks, fishing, crab pots, fish difficulty tiers |
| `t38`–`t41` | Phone, crew, cars, cooking, court, seasons, the Duke, cutscenes |
| `t45` | Severity cap, court debt, lawyer on credit |
| `t47` | Character creator, mirror, custom family names |
| `t48` | Pets: alley stray, adoption, care, companion finds |
| `t49` | Running and movement easing |
| `t50` | Every journal tab opens |
| `tadmin` | Admin tools: whitelist gate, sandbox save, shared snapshots, loading a player's save, every Dev panel tab |
| `tdev` | Dev tools: every scenario loads, sleeps and round-trips clean; full story walk; seeds repeat |
| `t51` | Music themes, rests, N toggle, Sound menu, every sound effect |
| `t52` | Map expansion: new districts, ferry, Teal's Tavern, new shops |
| `t53` | Act II play-through (chapters 8-13), karma, Pit ladder, Rook's runs, endings |
| `t54` | Achievements, crates and rarity, trinket effects, daily big score, payday, mastery |
| `t55` | Cloud saves: sign-in, moving old saves in, pick-one prompt, two-device pause (fake Cloud) |
| `t56` | Arcade: Star Swarm and Maze Muncher, tickets, best scores, prize counter |
| `t57` | Real-time brawler: arena, jab/heavy/block/dodge, KO, losing, running, quick-fight option |
| `t58` | Batch cooking and bench upgrades, plant-a-row and harvest-all, the Mesa farm |
| `t59` | Teal's Tavern: Last Call side story, co-ownership, register, event nights |
| `trelease` | Version number and patch notes: generated files match `CHANGELOG.md`, title screen and pause menu open them, deploy publishes them |
| `tlayout` | Every `css/` and `js/` file is linked from `index.html` and deployed (no browser) |

## Dev tools

Open `index.html?dev=1` (local file, localhost or the `/dev/` staging build) to get `window.__dev` in the console: named scenarios (`__dev.load('harbor')`), story and skill jumps, time skips, fixed seeds and snapshots. Use it in new tests instead of setting `window.__g.S` field by field. Every command is listed at the top of `js/dev/dev.js`.

`sims/` holds the Node simulations used to tune fishing difficulty (`node sims/fishing_difficulty.js`).

Fonts: the game loads Google Fonts. Set `FONTS_DIR` to a local `@fontsource` folder to serve them offline; otherwise the tests use fallback fonts, which is fine.

Browser tests run with `navigator.webdriver` set, so fights resolve instantly (the old dice roll) unless a test sets `window.__brawlTest` (see `t57`).
