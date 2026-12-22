# Save format

A save is the whole game state `S` written as one JSON string by `stateText()` in
`js/state/state.js` (`JSON.stringify(S)` plus the current story step's id). Where it
is stored (Firestore or localStorage) is in [firebase-setup.md](firebase-setup.md); this page
is about what is inside it.

- Sizes, measured December 2026: a fresh save is about 8.5 KB. A played save around day 60 (from the
  headless bot, `node tools/sim/run.js --save`) is about 39 KB, most of it `celLog` (11 KB), `regs`
  (8 KB), `texts` (5 KB) and `stocks` (3 KB). The dev tools' `postgame` scenario is about 12.5 KB (it
  sets the state directly, so its logs are short). Firestore rules cap a save at 900 KB.
- `newState()` in `js/state/state.js` builds a new game and is the list of defaults.
- `fromSave(saved)` loads a save: it runs `migrate(saved)`, starts from `newState()` and copies the
  save over it with `mergeDefaults()`, then runs `migrateLoaded(s, saved)`. Plain objects are merged at every depth, so a field added to `newState()`
  anywhere gets its default in older saves. Arrays, `null` and other values come from the save
  as they are.
- `tests/test_save_round_trip.py` checks that a save from the current build loads back unchanged and that
  defaults fill in at any depth. `tests/test_save_old_build_loads.py` loads a save from an old build.

## Changing the save

- **New field:** add it to `newState()`. Old saves pick up the default on load. Never create a
  saved field on first use (`S.x = S.x || ...`): every field `S` has is listed in `newState()`.
- **Runtime-only values** (animation, per-frame flags) don't go on `S` at all: keep them in a
  module variable or `MV`.
- **Changed shape** (a field changes type, an array changes length, a key is renamed): add a fix
  to `js/state/migrate.js` that converts the old shape. Old saves must keep loading.
- **Removed field:** old saves keep carrying it, which does no harm. Delete it in `migrate()`
  only if it gets in the way.
- **Bounded lists:** anything that grows each day needs a cap (see `texts`, `news`, stock
  history below), or saves grow forever.
- Update this page when you add or change a top-level field.

## Old-save fixes

All of them are in `js/state/migrate.js`, in the order they run:

- `migrate(saved)` works on the raw save before the defaults are merged: the small one-off fixes,
  then one call per system, each defined in its system's file: `migrateLawMoney`
  (`js/money/stocks.js`), `migrateRewards` (`js/money/hooks.js`), `migrateHome`
  (`js/family/family-life.js`) and `migrateMenus` (`js/story/lessons.js`). New calls go at the end.
- `migrateLoaded(s, saved)` works on the merged state: the very old inventory format, story
  position, skills, side stories, cars and court cases.

Each fix checks its own condition and does nothing to a save that is already fine. There is no
version ladder; `v` is stamped at the end.

## Top-level fields

Defaults are from `newState()`. "Bounded" notes how a growing field is capped.

### Time, money and the player

| Field | Type | What it is |
| --- | --- | --- |
| `v` | number | Format number (`SAVE_V` in `js/state/migrate.js`, now 4), set on every load. For information only: no fix is skipped because of it. |
| `day`, `min` | number | Game day (from 1) and minute of the day (7:00 = 420). `day` is also stored next to the save in Firestore. |
| `dirty`, `clean`, `chips` | number | Dirty cash, clean cash, casino chips. |
| `stashCash` | number | Cash hidden in the stash. |
| `energy`, `heat`, `rep`, `cred`, `karma` | number | Energy, police heat (0 to 100, the one law meter), reputation, Cred (the one reward currency) and karma (-100 to 100; players see it only as a path name, never the number). |
| `px`, `py`, `face`, `dir`, `scene` | number, string | Position, facing and current scene (`town` or an interior key). |
| `wear`, `hood`, `hair`, `skin`, `beard`, `looked` | object, boolean, string | Character look; `looked` is true once the character creator has run. |
| `names` | object | Partner's and kid's names (`partner`, `kid`). |
| `xp` | object | XP per skill: `grow`, `hustle`, `player`, `fish`, `thief`, `chem`. |
| `gear` | object | Upgrade level per tool (`can`, `pots`, `lights`, `bag`, `shoes`, `phone`, `tent`, `rod`). |
| `buffs` | object | Active buffs by id. |
| `rain` | boolean | Whether it is raining today. |

### Items and places

| Field | Type | What it is |
| --- | --- | --- |
| `inv` | array of 36 | Inventory slots: `{id, n}` or `null`. |
| `hot` | number | Selected hotbar slot. |
| `trink` | array of 3 | Equipped trinkets (item ids or `null`). |
| `plants` | object of arrays | Grow pots per location (`alley`, `apt`, `wh`, `trap`, `cabin`, `mansion`, `lot`, `clear`, `farm`). |
| `chests` | object of arrays | Storage chests per location, 36 slots each. |
| `potsOwned`, `potsMax` | number | Pots bought and pot capacity. |
| `props` | object | Properties owned (`apt`, `laundry`, `wh`, `trap`, `cabin`, `mansion`). |
| `laundry` | object | The laundromat's deposit. |
| `room`, `lab`, `unlockGlue` | boolean | Motel room rented, lab built, glue recipe unlocked. |
| `roomPaid` | number | The last day the motel's first week covers. Monday rent is only charged after it (0 in older saves). |
| `unlock`, `visited` | object | Districts unlocked and visited. |
| `decor` | object | Furniture placed, by place. |
| `garage`, `car`, `driving` | array, object, boolean | Cars owned, the current car, whether driving. |
| `pets`, `petOut` | array, number | Pets and which one is out (-1 for none). |

### Story, quests and people

| Field | Type | What it is |
| --- | --- | --- |
| `story` | object | Main story position: chapter `ch`, step `st`, and in the save text `id`, the current step's id (made from its title, see `stepSlug` in `js/data/game-data.js`). On load the id decides the position, so adding or moving a step needs no save fix; a save with no id or an unknown one uses `ch`/`st`. `stateText()` writes the id; the state in play doesn't carry it. |
| `storyV`, `capsV` | number | Markers that old-save fixes in `js/state/migrate.js` have run. `storyV` 3 adds the "Down payment" step and 4 the "Cold case" step (`STEP_ADDS` in `js/data/game-data.js`); older saves keep their place. Steps added from now on need no entry there (saves carry `story.id`). |
| `side` | object | Side stories by key, each with step `st` (-1 = not started) and its own fields. |
| `flags` | object | One-off story and first-day flags (`firstCrate`: a featured-job crate earned on the quiet first day, handed over when the first-day tips end; old saves' `tutCrate` is renamed on load). |
| `cs` | object | Cutscenes already seen. |
| `home`, `fam` | object | Home life (`love` is the family bond, 0 to 100, the only family meter; dinners, gifts) and family missions. Old saves may carry `family` (Jess and Mia, removed); `migrateHome()` drops it. |
| `board`, `boardDay`, `active` | array, number, array | Job board, the day it was dealt, accepted jobs. One board job a day has `feat: true` and `rw.crate` (the featured job). |
| `crew`, `orders` | array | Crew members and delivery orders. |
| `texts`, `unread` | array, number | Phone messages, newest first. Bounded: last 40. |
| `case`, `record`, `courtDebt` | object, number | Open court case, criminal record, unpaid court costs. The record also sets the heat floor (`heatFloor()` in `js/street/court.js`, `BAL.recordFloor`). |
| `recGrace` | boolean | True on a save from before the record held heat up whose heat was under that floor on load; cleared once heat climbs past it, so nobody's heat jumps on load. |
| `earnLog` | array | Dirty income (street and crew sales) for each of the last 7 days, newest last. Read by the bust cap (`BAL.bustCapDays`). |
| `regs` | object | Regular buyers by id (`<district>_<n>`): `{name, dist, look, deals, burned, gone, met, last}`. |
| `fl` | object | Family life: `warn` (0 to 3, how many of Jenn's warnings have been said) and `warnDay`, `knows`, `away` (day they return from her mom's), `left`, the queued moment `pend`, `seen` counts per moment, choice `flags`, `lies`, `nightsOut`. |
| `drops`, `regText` | array, object | Crew drops out overnight (`{name, bags, day}`), and the day each regular was last texted to meet. |
| `runs` | object | The Tunnels: `smug` runs delivered, `heists` pulled, `best` heist cut, `last` day each route or target was last done. A save made mid-run loads in town (`scene` `run` is never kept). |
| `ach`, `cfound`, `rwV` | object, object, number | Achievements: tiers already paid, by id (`ACH` in `js/money/hooks.js`; old challenges and collections are in this list, collections as `c_<set>`). Crate items found (`id: 1`). `rwV: 1` marks a save already converted by `migrateRewards()`: older saves had `chal`, `collect`, `bs`, `bsBest`, `keys`, `scrap`, `pity`, `csets` and `crates.street`, which it folds into `ach`, `stats.featured`, `cred` (4 Scrap = 1 Cred) and `crates.common`. |
| `celLog` | array | Journal → Skills → Unlocks: the last 60 level-ups and medals, newest first: `{d, k ('lvl'/'ach'), kicker, title, sub, list, next, col, seen}`. |
| `pin`, `bulk`, `bulkLast` | object or null, object or null, number | Pinned goal `{k ('prop'/'gear'/'car'), id, lv, ready}`; the open big order from a regular `{reg, item, n, pay, due}`; and the day the last one ended. `laundry.up` counts laundry upgrades bought (0–3). |
| `beats`, `cst` | object, object | Story threads: which one-off scenes have played (`id: day`) and contact stories `{active, st: {key: step}, day}`. |
| `prom` | object | Promises: `{cur: {id, day, st ('ask'/'seen'/'yes')} or null, last, lastId, mem: {who: {kept, day, used}}}`. |
| `biz` | object | Businesses (unlock chapters and prices in `BAL.biz`): `{wash, scanner, stall, stock: {item: n}, fam (name or ''), exp: {item, n, pay, due} or null, expLast}`. |
| `off` | object | Offshore account (Chapter 11): `{wires: [{a, day}], cash (wired, stock only), clean (sale proceeds, can go home), sh: {sym: n}, basis: {sym: $}, held: {sym: day bought}, wk (week of the last withdrawal), out (sent home that week), intro}`. |
| `laborDay` | number | The day you last worked day labor (Errands, once a day). `dlog.led` holds the day's ledger by source for the payday screen, and crew members carry `iou` (unpaid days in a row). |
| `learn` | object | Showing you the ropes (`js/story/lessons.js`): `seen` maps lesson id to the day it was given, `done` is true once the player skips the tips (or for saves already past day 3 when the lessons were added), `go`/`goDay` hold today's errand so its route arrow survives a reload, `day`/`n` count today's lessons for the daily cap. `f` is the first-day step you are on (index into the lessons marked `first`; -1 when they are not running, 10 once finished) and `dog` is set once you have met the stray. Old saves with the separate tutorial (`tut`) part-way through are converted by `migrateMenus()`: `f` takes the tutorial's step and earlier steps are marked seen; `tut` is dropped. |
| `laborWk` | object | `{wk, n}`: slow-day labor shifts worked this week (capped at 3). Reset when the week number changes. `case.remDay/remNoon/rem3` mark which court reminders have been sent. |
| `repCap` | object or null | Rep earned today from off-street sources (`{ day, fish, jobs, home, biz, cook }`), so each has a daily cap. |
| `jobLog` | array | Board jobs finished or failed today and yesterday (`{ t, st: 'done' or 'failed', why, day }`), shown on the quest board. |
| `rest` | object or null | The one rested state (`{ day, k: 'good' or 'bad' }`), set each morning by `restNight()`: good after a night in your own place with 10+ comfort or a family bond of 60+, bad after passing out or with a bond under 25. Old saves' `restedFor` is converted by `migrateHome()`. Crew members also carry `fed` (the day they last got a meal). |
| `sex` | string | `'m'` or `'f'`: whether you play a man or a woman. |
| `mate` | object | Who is at home: `{ sex: 'f' wife or 'm' husband, look: husband design 0-2 }`. Story text is written for a man with a wife; gendered words are tagged in the source with invisible characters (`\u2061` player, `\u2063` partner, `\u2062` partner "her" as an object) and swapped by `gx()` in `js/ui/creator.js`. |
| `popSeen` | number | How many banners and new-item cards you have dismissed. Under 10, alerts wait for Got it. Saves past day 2 without it load as 99. |
| `flags.drawing` | string | Nathan's drawing from the first dinner: `'kept'` (item `nathan_drawing` in the backpack or a chest), then `'framed'` (hung at Hillcrest). Old saves past the first dinner load as `'owed'` and are given it on the next tick. |
| `fl.warn`, `fl.warnDay` | number | The last of Jenn's three warnings given (0 to 3) and the day it was given. She leaves only after the third, on a later day. |
| `flags.firstDelivery` | boolean | Set once any board delivery is completed; the $145 first-job bonus is offered only before that. |
| opening flags | in `flags` | `opPlant` (leftover plant picked), `op1`/`op2` (Rosa's and Dee's scenes, the day they played), `opFront` (day you fronted Dee, 0 once settled, -1 if refused), `opDinner`. New games start with `potsOwned: 3` and a plant with `left: true` in the third alley pot; harvesting it drops back to 2. |
| `cserv` | object or null | Community service sentence: `{need, done, due, spots}` (trash piles in the Fifth Street park, by tile). |

### Markets and records

| Field | Type | What it is |
| --- | --- | --- |
| `stocks` | array | One entry per ticker in `STOCKS2` (7): price `p` and `open` (4 decimals), `hist` and `intra` (cents). Bounded: 60 days of history. `shares`/`basis` are by ticker and never negative (no short selling). `migrateLawMoney()` in `js/money/stocks.js` buys back old shorts, sells tickers that no longer trade and drops the old `caseFile`. |
| `shares`, `basis` | object | Shares held and cost basis, by ticker. |
| `news` | array | Market news lines. Bounded: last 10. |
| `demand` | object | Price pressure per product, cleared as it recovers. |
| `today`, `dirtyChipsOut` | object, number | Today's casino totals (`wagered`, `cageDirty` bought in at the cage, `theo` the house's expected take, which comps pay a share of each morning) and dirty chips not yet cashed. |
| `wash` | object | The cage's play-before-cash-out rule: `need` (wager asked for the dirty chips bought since the last cash-out) and `owe` (still to wager). Kept over night; cleared at cash-out. Old saves' `today.dirtyChips` becomes this in `migrateLoaded()`. |
| `bank` | object | Bank balance and interest earned. |
| `stats` | object | Lifetime counters (planted, sold, fished...) and per-place and per-species maps. |
| `seen`, `hit` | object | Items seen (what the collection achievements count), and one-time hit markers. |
| `dev` | object or `null` | Set by the admin dev tools: marks a save they changed. |

### Daily and occasional fields

Fields a system fills in when it first needs them, or again each day. They have defaults in
`newState()` like everything else; `null` means "not yet" or "not today".

| Field | What it is |
| --- | --- |
| `crates`, `dlog` | Loot crates by rarity (`common`, `rare`, `epic`, `legendary`), the day's log for payday (a new one starts at bedtime, right after the payday summary, so overnight pay lands in the next payday; `led.xfer` is money moved to savings or offshore, left out of the net). |
| `legacyLv` | Skill levels a very old save already had when level caps were added (`null` otherwise). |
| `fishRec`, `fspots`, `fmkt`, `cpots`, `baitSel`, `frenzy` | Fishing records, today's fishing spots and fish market, crab pots, chosen bait, feeding frenzy. |
| `pit`, `tav`, `tavE`, `tav2`, `lb`, `tickets`, `jp` | Act II pit rank, today's tavern visit and event, cash in the tavern register, arcade leaderboard, arcade tickets, casino jackpot. |
| `ddl` | Dirt Dog Link slot progressives: `major` and `grand` at max-bet size (a smaller bet pays its share). |
| `paws`, `petWalk` | Pet events and today's pet walk. |
| `pp`, `wary`, `taskforce`, `warrant`, `probation`, `heatFloor` | Today's catch of the day at Sterling's, wary marks, police task force, warrant and probation end days (0 for none), and a temporary heat floor `{min, until}` from a warrant, probation or an overdose death (the record's floor is on top, see `record`). |
| `labTier`, `mktEvents` | Lab tier, today's market events. |
| `_dist` | The district last announced on screen, so loading a save doesn't announce it again. |

### Not in the save

Values that only matter while the page is open live outside `S`, so they are never written:
`MV` in `js/core/time.js` holds movement (`moving`, `wd` for the walk cycle, `passed` for "tonight's
day end already ran"). Old saves that carry `moving`, `wd`, `_passed` or `pack` (the removed
stash-packing game) have them deleted on load. Everything that writes a save goes through
`stateText()` in `js/state/state.js`.

## Outside the save

- UI settings (`UI`): the profile doc's `ui` map in Firestore, or `g2g_ui` in localStorage.
- Sound settings: `g2g_audio` in localStorage, on every copy (not synced).
- Backup save: `saves/prev` in Firestore, or `g2g_save_backup` in localStorage.
