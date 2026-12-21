# Tests

Browser tests drive the real game (`../index.html`, which loads `../css/` and `../js/`) with Playwright. A test fails on a Python error, a failed check or any page error. A few tests need no browser (they say so below).

```bash
pip install -r tests/requirements.txt && playwright install chromium
npm ci && npm ci --prefix tools/sim   # once: ESLint for test_lint, the headless harness for test_sim_*
python tests/run_all.py            # everything (about 2.5 minutes, 4 at a time)
python tests/run_all.py pets save_ # just tests whose names contain these
python tests/run_all.py -j 1       # one at a time
```

Run them after every change. GitHub Actions also runs them on every pull request and on pushes to `main` and `dev` (`.github/workflows/tests.yml`); a failed run uploads `tests/shots/` as an artifact.

## Writing a test

- One file per area, named `test_<area>_<what>.py` for what it checks. `run_all.py` picks up every `tests/test_*.py`.
- Add the file to the list below, once, with one line on what it checks.
- Set up the game state with the dev tools, not field by field: open `index.html?dev=1` and use `window.__dev` (`__dev.load('harbor', {seed: 3})`, story and skill jumps, time skips, snapshots). Every command is listed at the top of `js/dev/dev.js`. `window.__g` (`js/test-hook.js`) gives the game's own names (`__g.S`, `__g.endDay()`).
- Fixed waits make a test flaky on a busy machine. Run a failure once more on its own before treating it as real.
- Lessons are off under automation unless the test sets `window.__lessonsOn`.
- Browser tests run with `navigator.webdriver` set, so fights resolve with a quick roll unless a test sets `window.__brawlTest`, and new games skip the character creator.

## What each test covers

A test with no detail after the dash is a walk through that part of the game that fails only on a page error.

### Saves

| Test | What it checks |
|---|---|
| `test_save_round_trip` | A save reloads unchanged, defaults fill in at any depth, and the game saves when the tab is hidden or closed. |
| `test_save_old_build_loads` | A save made by `fixtures/old_build.html` loads with nothing lost. |
| `test_save_migrate_missing_fields` | A save with fields missing (side stories, seen items) loads and plays. |
| `test_save_migrate_open_court_case` | A save with an open court case and no `courtDebt` loads and goes to court. |
| `test_save_home_migration` | Old family saves: suspicion folds into the family bond with nobody leaving on load, Jess and Mia are removed (support forgiven, the drawing taken out), "well rested" becomes the one rested state. |
| `test_save_old_rewards_convert` | Old reward saves: challenges, collections, the big score, Scrap, keys and street crates convert, and nothing is paid twice. |
| `test_law_money_old_saves` | The heat floor from your record or a warrant, and the HUD line that explains it; 7 tickers, buy and sell only, rounded prices. An old save drops its case file, buys back shorts, sells removed tickers and keeps its heat. |
| `test_save_tutorial_to_lessons` | An old save part-way through the tutorial carries on at the same first-day lesson. |
| `test_story_step_ids` | Every main-story step has a unique id, the save names the step it is on, and a save loads at the named step even when its step number is wrong or a step was added. An unknown id falls back to the numbers. |
| `test_story_step_adds` | A save from before a story step was added keeps its place (an old Kingpin save is still at Kingpin after "Down payment"). |
| `test_save_cloud` | The cloud save flow against a fake `Cloud` (no network), including that an unchanged save is not sent twice. |
| `test_save_and_quit` | Title screen buttons; Save & quit in the pause menu returns to the title. |
| `test_pause_start_over` | Start over asks first and backs up the current game; a new game seeds every stock. |
| `test_guest_play` | Start without signing in, nothing saved, signing in mid-game keeps the game, picking between two games, surviving a redirect sign-in (fake `Cloud`). |

`cloud-emu/` is not in the suite. It runs `cloud.js` and `firestore.rules` (saves and the balance `config/` docs) against the Firebase emulators; see its README.

### First day and core play

| Test | What it checks |
|---|---|
| `test_page_loads` | The page loads and a new game starts with no page error. |
| `test_opening` | Title scene, the first-day lessons and story order, a day one that can't fail, the leftover plant and cracked pot, day-one buyers and the stray, Rosa's and Dee's scenes, the pinned first goal, the first-dinner cutscene, old saves untouched. |
| `test_tutorial_steps` | The first-day lessons: ten steps of at most 30 words and two sentences that name their key, the bar at the top pointing at the step, the quiet screen while they run, Skip the tips, and the first four Chapter 1 objectives and rewards. |
| `test_lessons` | Lessons: the speaker must be someone you have met, pause and spotlight, one key to move on, the gap and daily cap, the errand arrow, door lines once, Skip the tips, old saves. |
| `test_first_day_loop` | Plant, water, open the backpack, fish and sleep on day one. |
| `test_central_loop` | The advisor picks the right bottleneck, off-street rep is capped per day, the one rested state (good or bad night), and meals go to crew, dinner and the stall. |
| `test_movement_running` | Shift runs faster, costs energy and stops below 15 energy; movement eases in and out. |
| `test_camera_smooth_scroll` | The camera scrolls in screen pixels, not whole world pixels. |
| `test_input_actions` | `act()` names drive the game the same way the keyboard does. |
| `test_seasons_clock` | The clock and the season line as days pass. |
| `test_buyers_haggle_skills` | Selling to a buyer and the XP it gives. |
| `test_haggle_ring` | The buyer deal card (portrait, buyer type, patience) and the haggle ring: Take locked until a hit, three hits pay the full bonus, running out of patience means 10% off, Back off keeps the haggle; regulars keep one buyer type. |
| `test_pickpocket_and_fishing` | A pickpocket attempt and a fishing catch, with their stats. |
| `test_item_tooltips` | Item tooltips show for each kind of item. |
| `test_shop_owned_counts` | Shop item cards: icons, prices, "N in bag", locked and owned cards, number keys, phone layout. |
| `test_stash_partial` | Moving part of a stack between backpack and stash (All, Half, presets, typed amount); hiding and taking part of your dirty cash. |
| `test_stash_finder` | Backpack → Stashes: cards with districts and plants, the By item view, the Go arrow, map stash tags and the parked car, "Also stashed" on item cards. |
| `test_wardrobe_outfits` | Wardrobe buttons equip and take off clothes. |
| `test_character_creator` | Character creator, mirror and custom family names. |
| `test_goals_orders` | The pinned goal chip, the chapter payout, laundry upgrades, big orders from regulars. |

### Touch and phones

| Test | What it checks |
|---|---|
| `test_input_touch_controls` | Touch controls on a phone held sideways: joystick, Use, Menu, Phone and Bag, the collapsed HUD strip and its sheet, the close button for menus, press-and-hold item cards, the turn-your-phone card. |
| `test_touch_stick_pace` | A small push on the stick walks slowly, most of the way walks at full speed, and only dragging past the ring runs. |
| `test_touch_no_zoom` | Touch screens never zoom the page. |
| `test_touch_new_item_card` | The New item card on a sideways iPhone SE and iPhone 13: fully on screen, its close button works, clear of the buttons, stick and hotbar. |
| `test_phone_landscape_layout` | On a sideways phone: title buttons, menu title bar, HUD goals, backpack grid width, Journal tab column, stash cash row, menus open at the top. |
| `test_phone_play_fixes` | On a sideways iPhone SE and iPhone 13: arcade tap arrows, Fire and Quit; the fight Run button; creator choices on the first screen; all 12 hotbar slots between the stick and Use; phone apps inside the phone; the map key beside the map; menu notifications in the title bar; the hotbar steps aside while reeling. |
| `test_toasts_phone` | Phone notifications: small, under the status strip, at most 2, clear of the controls, ×N repeats, tap to open, swipe to dismiss, one line in the menu's title bar; Messages lists them all. |
| `test_casino_phone` | Every casino table on a sideways iPhone SE and iPhone 13: controls fit, tap wording, hold to take a chip back, slide to aim a bet, craps Pull all keeps contract bets up. |

### Story and side stories

| Test | What it checks |
|---|---|
| `test_step_needs` | Every story, side-story and contact-story step has a playtest-bot `need` from the shared vocabulary, with real ids. |
| `test_districts_visit` | Walking into each district, the interiors, Mo's story talk and the river pool. |
| `test_lab_buyers_heat_family` | Harvesting a hard crop, the lab bench, a hard-product buyer and an overdose, and the heat that follows. |
| `test_home_family_chapter7` | Going home, dinner with Jenn and Nathan, and the Chapter 7 story talk. |
| `test_contact_handins` | A contact story waiting on items you don't have never blocks Sly taking the story crate or a board delivery you can fill. |
| `test_side_heist_vipers_burglary` | The heist and Vipers side stories and a burglary. |
| `test_rosa_pests_stops_pete` | Rosa's story talk, pests on plants, the lab in Sly's back room, a haggle and a cop stop. |
| `test_family_outings` | Family plans: pick one, go, finish it, and what it does to the bond. |
| `test_family_life` | Home moments with choices, the one family bond meter, Jenn's confrontation, her leaving and coming back. |
| `test_household_alerts` | Man/woman and husband/wife word swaps in scenes, popups, alerts and texts; every cutscene plays without an error; the HUD returns after the pause menu; early banners wait for Got it. |
| `test_lab_job_home` | The lab board job shows only when a batch can be cooked and counts real batches; a missed dinner costs family bond. |
| `test_promises` | Promises: ask, keep or break, remembered in the next family scene, making it right. |
| `test_festival` | Festival days: decorations and crowds where it is held, the first pitch kept or missed, news the day before. |
| `test_story_threads` | The watcher's scenes by chapter and record, one family scene per chapter, contact stories and their perks. |
| `test_rival_boss_contacts` | Contacts and the Duke side story. |
| `test_story_act2` | Chapters 8-13 play through: good and bad choices, the Pit ladder, Rook's runs and an ending. |
| `test_teals_tavern` | Teal's Tavern: the Last Call side story to co-ownership, the nightly share and register laundering, karaoke, trivia and darts nights. |
| `test_runs` | The Tunnels: smuggler runs, guards and flashlights, getting caught, heists, safes, the alarm, payouts. |
| `test_scenes` | Story scenes, in-world bubbles and phone chats render; keys pick; closing resets. |
| `test_cutscenes_garage` | The intro, car and bust cutscenes, and buying cars at the garage. |
| `test_cutscene_settings` | The Skip button; all / story only / off; Memories replays skipped scenes. |

### Journal, phone and rewards

| Test | What it checks |
|---|---|
| `test_journal_tabs` | The Journal has six tabs and each opens; Story and Skills are pages of sections with jump buttons; the Guide is under Help in the pause menu and in the phone's Guide app. |
| `test_journal_progress_tab` | Journal → Skills → Progress opens on a new game. |
| `test_nav_journal` | The objective bar and arrow, the rewards pill, celebrations and what they unlocked, Journal → Skills → Unlocks, the Journal's six-tab sidebar. |
| `test_phone_apps` | 13 apps; Messages holds texts and alerts with one badge; Bank holds the offshore account; no Journal app; the Guide under Help and on the phone; the path shown without a number. |
| `test_phone_era_tour` | The phone, bank, delivery orders, crew, a car and the Duke in one walk through. |
| `test_phone_errands` | The Errands app: bills, texting regulars, rideshare, crew drops and pickups, the stash overview. |
| `test_achievements_rewards_payday` | The one Achievements list: medals pay crates, cash, Cred, XP and items; collections as achievements; the featured job's crate; Journal → Rewards; the late sale bonus; completion reaches 100. |
| `test_crates_reel_loot_cred` | One crate per rarity, the reel, an item or cash by the odds, an item you already have pays Cred, open all, the loot found list, missing items for Cred at Sly's. |
| `test_crate_tiers` | Crate loot gets better with rarity: trinket numbers, worn perks on Epic and Legendary clothes, perk text in crate contents and results, cash tiers that never overlap. |
| `test_world_map` | The wide map window, the you and objective pins, hover names a marker, key chips hide a kind. |
| `test_hud_toggles` | H hides and shows the HUD. |

### Law, money and businesses

| Test | What it checks |
|---|---|
| `test_exploit_fixes` | Comps pay a share of the house's expected take and never beat it; dirty chips held over night still owe their play; stock round trips earn no XP; court debt reaches savings and grows while you have money anywhere. |
| `test_cop_vision_regulars` | Cop sight cones and their suspicion mark, wanted stars, regular buyers who remember you. |
| `test_heat_tiers` | Lot raids, family worry, patrols on a sale and the dinner penalty start at `BAL.heatAt`, on the named heat tier edges; an override moves them; each has Admin page help. |
| `test_bust_cap` | A bust takes its usual share of carried dirty cash, capped at `BAL.bustCapDays` days of recent income; court fines follow `BAL.finePerSev`; the day rollover fills `S.earnLog`; the bust screen names the whole amount. |
| `test_court_debt_lawyer_credit` | A lawyer on credit, losing a trial with no money, court debt and the morning garnish. |
| `test_courthouse` | The summons, Judge Holloway, community service in the park, the clerk, missing court. |
| `test_summary_safety` | The payday ledger by source, the court floor, crew IOUs, day labor. |
| `test_dirty_money_earl` | The laundry bought half with dirty cash and the pinned goal counting it, the casino's 20% wager rule, Gutter Glue priced above Kush, Rosa telling you about Earl once. |
| `test_businesses` | Car wash, scanner, Boardwalk stall, export contracts, family business, the city's cut. |
| `test_offshore` | The offshore account (Chapter 11): wire dirty cash out, it lands two nights later less the fee, buy stock, hold overnight, sell, send home clean under the weekly cap. |
| `test_stocks_news` | The Stocks app, market news and Player XP from trading. |
| `test_feasible` | Board jobs sized by what you can do today, one featured job a day, crate cash sized by a day's income. |
| `test_economy_balance` | The product ladder per pot-day, the 3x soft cap on stacked sale bonuses, wages, rent and board jobs growing with rank and chapter. |
| `test_balance_dec18` | Kush price and yield, the first-delivery premium, Lay Low pay, the casino fee on dirty money only, heat band names, the first fish, Jenn's staged warnings, 2am on the sleep prompt. |
| `test_balance_knobs` | The mansion price, rank thresholds, bust take, fines, rep caps and runner rep are `BAL` settings the Admin page lists, and an override changes the value the game reads. |
| `test_balance_overrides` | Firestore balance overrides apply at boot, bad keys are refused, every setting has help text, only admins see the Admin button; its page saves a new revision, logs it, rolls back and fills live from dev; the Dev panel's Balance tab shows the same editor. |
| `test_bot_findings` | Family plans rotate with 6 or 7 outings, court reminders, "Sharpen up" names the skills at 0, slow-day labor capped at 3 a week. |
| `test_review_fixes` | Blackjack settles a round once; craps pays XP only for bets that roll and returns bets when you leave; the 2am pass-out can't be jumped; the quest board never takes a 4th or duplicate job; a stock order never goes half through; paying court debt costs the cash; big wins are 25x. |
| `test_bughunt_play` | 2026-12-21 gameplay fixes: story items can't be trashed and a lost crate comes back; a lost trial plays its two nights; sleeping on the couch at home; motel check-out and first-week rent; court debt pays off in one morning; Sly takes the crate first; Corner of the Flats counts from its start; the rumor tip length comes from `BAL.rumorMin`. |
| `test_bughunt_code` | Overnight pay (laundry, court, businesses, crew) lands in the next payday and the bust cap still sees the day's sales; savings deposits and offshore wires aren't counted as losses; a full backpack keeps a crate shut and Sly keeps the Cred; Sly's shop and the Kingfisher rod count items in any chest; the moved balance numbers are in `BAL` with their old values and help text; the stock chart has its own random stream. |
| `test_bughunt_ui` | 2026-12-21 UI fixes: level-up and medal banners hide while fishing, Enter presses Got it, a docked banner doesn't hold back tips and is a slim strip on phones; tips wait for Payday; touch Guide text; parchment hotbar fits two rows; craps and roulette controls fold into a rail on phones; shop cards show their whole text; parchment colours; Done after the last chapter; notifications wait out cutscenes; a pet's big find waits for a menu; no "Spin $0". |

### Home, cooking, pets and farming

| Test | What it checks |
|---|---|
| `test_home_decorating` | Buying furniture and placing each piece at home. |
| `test_car_driving_cooking` | Driving is faster than walking; cooking a meal. |
| `test_cook_game` | The cooking minigame: chop on the beat, heat in the green, season from memory; stars, gold dishes, batches. |
| `test_batch_cooking_farming` | Batch cooking (x3, x5, x10 with bench upgrades), plant-a-row and harvest-all, the Mesa farm. |
| `test_pets` | The alley stray, adoption, care, companion finds, nightly upkeep. |
| `test_pet_traits` | A trait per breed, walking-only dog traits, best friends. |

### Fishing, casino, arcade and fights

| Test | What it checks |
|---|---|
| `test_fishing_spots_sterling` | Sterling's menu, the day's fishing spots, bait and a crab pot. |
| `test_fishing_crab_pots` | Dropping a crab pot, waiting and hauling it. |
| `test_fishing_difficulty_tiers` | Which fish each rod can meet, by difficulty tier. |
| `test_casino_game_time` | Casino rounds and the cash-out move the clock (`BAL.casinoMin`), the table shows the time, long sessions run each hour's work, 2am closes the floor and ends the day, a paid-for round still plays, Admin help for each setting. |
| `test_casino_floor_menu` | The casino menu as table cards, number keys, the cage's chip cards and washing meters, phone layout, each table's felt and chip buttons. |
| `test_casino_blackjack_roulette` | A hand of blackjack and roulette bets and spins. |
| `test_casino_craps_slots` | A craps roll, and spins and a big-win screen on Tidewater Riches. |
| `test_casino_dirt_dog_link` | Dirt Dog Link: bet, payback simulation, bonuses wait for a tap, auto spin, Hold & Spin respins and payout, the GRAND, jackpots scaled by bet, the phone bar. |
| `test_arcade` | Star Swarm and Maze Muncher play, score and end; tickets, best scores, the prize counter. |
| `test_fights` | Read-the-tell boxing: dodges, ducks, hold-S blocks, Q/E head and Z/C body punches against a moving guard, the touch punch grid and ★ button, the belly, he reads a habit, he gets heated, counters, stars, knockdowns, styles. |

### World, look and sound

| Test | What it checks |
|---|---|
| `test_map_expansion` | Rail Yards, Boardwalk, Mesa, Bayside Island, the ferry, Teal's Tavern and the later shops. |
| `test_look_character` | Every person sprite is 18x34 in each direction and walk frame, soles on one row, nothing clipped; the wardrobe mirror turns, previews a hovered piece and still equips. |
| `test_look_farm_items` | Pot, plant, water drop, chest, pickpocket mask and slot icon art; rarity frames on slots. |
| `test_look_scenery` | Every district draws by day, dusk and night; the prerendered world is the same on every load; the sky grade, window lights and shop light pools. |
| `test_render_perf_caches` | Per-frame caches give the same output; no DOM rewrites while idle. |
| `test_ui_theme` | Neon noir by default, the parchment setting, and `css/theme-noir.css` is up to date. |
| `test_music_sound` | Sound starts on first input, a theme per place, N toggles music, the Sound menu works, every effect plays. |
| `test_audio_assets` | Every recorded sound is on disk; songs, ambience, footsteps and effects play from the recordings over http. |
| `test_title_volume_mute` | The title screen's speaker mutes, the slider, kept on reload, a tap on a phone starts audio. |
| `test_installable_app` | The manifest and icons load, the service worker registers, the game opens again with no network; recorded sounds go in their own cache, and a new revision replaces the old copy. |
| `test_screens_town_overview`, `test_screens_day_night`, `test_screens_storefronts_night`, `test_screens_hud_sly_casino`, `test_screens_adel_jeret_megan` | Screenshot passes: take pictures of the town, the HUD and the shops and fail only on page errors. |

### Code, engine and releases

| Test | What it checks |
|---|---|
| `test_file_layout` | Every `css/` and `js/` file is linked and deployed (no browser). |
| `test_lint` | `npm run lint`: no undefined names, no name declared in two scripts (no browser; needs `npm ci` at the repo root). |
| `test_day_hooks` | Every system's night, morning, hourly and twice-a-second call is registered with `onNight`/`onMorning`/`onHour`/`onTick`; each list has distinct order numbers and runs in the listed order. Add a new hook to the list in the test. |
| `test_rng_streams` | Live play rolls straight from `Math.random`; `seedRng(n)` gives weather, buyers, cops, loot, market, fishing and crime their own repeatable streams that don't shift when another system rolls more. |
| `test_joined_build` | The deploy's script join (`tools/deploy/join_scripts.py`): the joined page links only `cloud.js` and `game.js`, loads with no page error, starts a new game and still loads the dev tools with the build's `?v=`; a missing or non-strict file stops the join. |
| `test_release_patch_notes` | The generated patch notes match `CHANGELOG.md`; the title screen and pause menu open them; the deploy publishes them. |
| `test_site_pages` | The wiki and the patch notes page carry the shared header and styles from `tools/pages/`, do not scroll sideways on a phone and list the newest version first; the wiki's search, item filter and section menu work, spoilers start closed, and removed features are not mentioned. |

### Bots and admin tools

| Test | What it checks |
|---|---|
| `test_playbot_smoke` | The playtest bot (`tools/playbot`) plays the first days with no page errors and moves the story on. |
| `test_sim_harness` | The headless harness (`tools/sim`) plays 6 days in Node with no page errors, moves the story on, and repeats exactly for the same seed (Node 20+). |
| `test_sim_agents` | The sim's minigame agents play the lock bar, hold bar, fishing, fights and crates at weak, median and strong skill with no page errors, and strong beats weak. |
| `test_sim_report` | The sim report builder: days per step, gate days, stuck rate and cash bands from two fake runs (Node, no browser). |
| `test_sim_sweep` | `--set` overrides recorded per run, a two-arm sweep, resuming skips finished runs, A/B differences and bootstrap intervals on known numbers. |
| `test_tools_admin` | The admin whitelist gate (and `?dev=1` on live), the sandbox save, snapshots, every Dev panel tab. |
| `test_tools_dev_scenarios` | Every dev scenario loads and round-trips; a full story walk; seeds repeat. |
| `test_tools_dev_panel_buttons` | Every Dev panel button runs without an error; every Events button shows its result; Fill bag fills every slot with the chosen product. |

## Other files here

- `run_all.py`: the runner. Screenshots go to `tests/shots/` (git-ignored) however a test is run.
- `fixtures/old_build.html`: an old build of the game, used to make an old save.
- `fonts.py`: the game loads Google Fonts. Set `FONTS_DIR` to a local `@fontsource` folder to serve them offline; otherwise the tests use fallback fonts, which is fine.
- `sims/`: Node simulations used to tune fishing difficulty (`node tests/sims/fishing_difficulty.js`).
- `cloud-emu/`: the Firebase emulator test (see above).
