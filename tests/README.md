# Tests

Browser tests drive the real game (`../index.html`, which loads `../css/` and `../js/`) with Playwright and fail on any page error.

```bash
pip install -r tests/requirements.txt && playwright install chromium
python tests/run_all.py            # everything (about 2.5 minutes, 4 at a time)
python tests/run_all.py pets save_ # just tests whose names contain these
python tests/run_all.py -j 1       # one at a time
```

Run them after every change. GitHub Actions also runs them on every pull request and on pushes to `main` and `dev` (`.github/workflows/tests.yml`); a failed run uploads `tests/shots/` as an artifact. Each file is named `test_<area>_<what>.py` for what it checks:

| Area | Tests |
|---|---|
| Saves | `test_save_old_build_loads` (a save from `fixtures/old_build.html` loads with nothing lost), `test_save_migrate_missing_fields`, `test_save_migrate_open_court_case`, `test_save_cloud` (fake Cloud, no network), `test_save_and_quit` (title buttons; Esc menu Save and quit returns to the title), `test_save_round_trip` (a save reloads unchanged, defaults fill at any depth, saving when the tab is hidden or closed). `cloud-emu/` (not in the suite) runs `cloud.js` and the rules against the Firebase emulators. |
| Core play | `test_page_loads`, `test_first_day_loop`, `test_tutorial_steps`, `test_movement_running`, `test_camera_smooth_scroll`, `test_input_actions`, `test_input_touch_controls`, `test_touch_stick_pace`, `test_touch_no_zoom`, `test_phone_landscape_layout` (title buttons, menu title bar, HUD goals, backpack grid width, journal tab column, stash cash row, menus open at the top), `test_toasts_phone` (phone notifications: small, under the status strip, at most 2, clear of the controls, ×N repeats, tap to open, swipe to dismiss, one line in menus; the Alerts app lists them all), `test_wardrobe_outfits`, `test_character_creator`, `test_item_tooltips`, `test_shop_owned_counts` (shop item cards: icons, prices, "N in bag", locked and owned cards, number keys, phone layout), `test_buyers_haggle_skills`, `test_pickpocket_and_fishing`, `test_seasons_clock` |
| Story and side stories | `test_districts_visit`, `test_lab_buyers_heat_family`, `test_home_family_chapter7`, `test_side_heist_vipers_burglary`, `test_rosa_pests_stops_pete`, `test_family_outings`, `test_home_decorating`, `test_rival_boss_contacts`, `test_story_act2`, `test_teals_tavern` |
| Phone-era systems | `test_phone_era_tour`, `test_car_driving_cooking`, `test_cutscenes_garage`, `test_cutscene_settings` (Skip button; all / story only / off; Memories replays skipped scenes), `test_court_debt_lawyer_credit`, `test_courthouse` (summons, Judge Holloway, community service in the park, the clerk, missing court), `test_crates` (the reel, items and condition, duplicates to Scrap, bad-luck protection, keys and street crates, open all, trophy case, Scrap trade), `test_nav_journal` (objective bar and arrow, rewards pill, celebrations and what they unlocked, Journal → Unlocks, mastery numbers, timing bars on the dark theme, grouped journal sidebar; the pause menu's pages are covered by `test_ui_theme`, `test_cutscene_settings`, `test_pause_start_over` and `test_save_and_quit`), `test_ui_theme` (neon noir by default, parchment setting, generated theme up to date), `test_runs` (tunnels: smuggler runs, guards and flashlights, getting caught, heists, safes, alarm, payouts), `test_scenes` (story scene, in-world bubble and phone chat render; keys pick; closing resets), `test_phone_errands` (Errands app: bills, texting regulars, rideshare, crew drops and pickups, stash overview), `test_stash_finder` (Backpack Stashes screen: cards with districts and plants, By item view, Go arrow, map stash tags and parked car, "Also stashed" on item cards), `test_cook_game` (chop on the beat, heat in the green, season from memory; stars, gold dishes, batches), `test_stash_partial` (move part of a stack between backpack and stash: All, Half, presets, typed amount; hide and take part of your dirty cash), `test_family_life` (home moments with choices, Jenn's suspicion, her leaving and coming back), `test_cop_vision_regulars` (cop sight cones and suspicion, wanted stars, regular buyers), `test_pets`, `test_pet_traits` (a trait per breed, walking-only dog traits, best friends), `test_achievements_crates_payday`, `test_batch_cooking_farming` |
| Economy | `test_feasible` (big scores and board jobs sized by what you can do today, crate cash sized by a day's income), `test_economy_balance` (product ladder per pot-day, 3x soft cap on stacked sale bonuses, wages, support, rent and board jobs growing with rank and chapter) |
| Central loop | `test_central_loop` (the advisor picks the right bottleneck, off-street rep is capped per day, the family bond changes the next day's energy, and meals go to crew, dinner and the stall) |
| Household and alerts | `test_household_alerts` (man/woman and husband/wife word swaps in scenes, popups, alerts and texts; every cutscene plays without an error; HUD returns after the pause menu; early banners wait for Got it; Journal Crates tab) |
| Story threads | `test_story_threads` (the watcher and her case file, one family scene per chapter, contact stories and their perks) |
| Businesses | `test_businesses` (car wash, scanner, Boardwalk stall, export contracts, family business, the city's cut) |
| Summary and safety nets | `test_summary_safety` (payday ledger by source, court floor, crew IOUs, day labor) |
| Guest play | `test_guest_play` (start without signing in, nothing saved, sign in mid-game keeps the game, picking between two games, surviving a redirect sign-in; fake Cloud) |
| Opening | `test_opening` (title scene, the first-day tutorial and story order, an unfailable day one, leftover plant and cracked pot, day-one buyers and stray, Rosa and Dee scenes, pinned first goal, first-dinner cutscene, old saves untouched) |
| Promises and festivals | `test_promises` (ask, keep or break, remembered in the next family scene, making it right), `test_festival` (zone decorations and crowds, first pitch kept or missed, news the day before) |
| Goals and orders | `test_goals_orders` (pinned goal chip, chapter payout, laundry upgrades, big orders from regulars) |
| Fishing | `test_fishing_spots_sterling`, `test_fishing_crab_pots`, `test_fishing_difficulty_tiers` |
| Casino, arcade, fights, money | `test_casino_floor_menu` (the casino menu as table cards, number keys, the cage's chip cards and washing meters, phone layout, classic slots, each table's felt and chip buttons), `test_casino_blackjack_roulette`, `test_casino_craps_slots`, `test_casino_dirt_dog_link` (Dirt Dog Link slot: bet, payback simulation, bonuses wait for a tap, auto spin on/off, Hold & Spin respins and payout, the GRAND, jackpots scaled by bet, phone bar), `test_casino_phone` (every table on a sideways iPhone SE and iPhone 13: controls fit, tap wording, hold to take a chip back, slide to aim a bet, craps Pull all keeps contract bets up), `test_arcade`, `test_fights` (smooth cartoon fighters; read-the-tell boxing: slips, ducks, blocks, counters, stars, knockdowns, styles), `test_stocks_news` |
| World and presentation | `test_map_expansion`, `test_journal_tabs`, `test_journal_progress_tab`, `test_hud_toggles`, `test_render_perf_caches` (per-frame caches give the same output; no DOM rewrites while idle), `test_music_sound`, `test_audio_assets` (every recorded sound is on disk; songs, ambience, footsteps and effects play from the recordings over http), `test_title_volume_mute` (speaker mutes, slider, kept on reload, phone tap starts audio), `test_installable_app`, `test_pause_start_over`, `test_file_layout` (every `css/` and `js/` file is linked and deployed; no browser) |
| Releases | `test_release_patch_notes` (generated patch notes match `CHANGELOG.md`; title screen and pause menu open them; deploy publishes them) |
| Screenshot passes | `test_screens_*`: take screenshots and fail only on page errors |
| Tools | `test_tools_admin` (whitelist gate, sandbox save, snapshots, every Dev panel tab), `test_tools_dev_scenarios` (every scenario loads and round-trips; full story walk; seeds repeat), `test_tools_dev_panel_buttons` (every panel button runs without an error; every Events button shows its result; Fill bag fills every slot with the chosen product) |

Screenshots go to `tests/shots/` (git-ignored) however a test is run.

## Dev tools

Open `index.html?dev=1` (local file or localhost; a signed-in admin on `/dev/` gets it without the parameter, and on the live site only with it) to get `window.__dev` in the console: named scenarios (`__dev.load('harbor')`), story and skill jumps, time skips, fixed seeds and snapshots. Use it in new tests instead of setting `window.__g.S` field by field. Every command is listed at the top of `js/dev/dev.js`.

`sims/` holds the Node simulations used to tune fishing difficulty (`node sims/fishing_difficulty.js`).

Fonts: the game loads Google Fonts. Set `FONTS_DIR` to a local `@fontsource` folder to serve them offline; otherwise the tests use fallback fonts, which is fine.

Browser tests run with `navigator.webdriver` set, so fights resolve instantly (the old dice roll) unless a test sets `window.__brawlTest` (see `test_fights` (smooth cartoon fighters; read-the-tell boxing: slips, ducks, blocks, counters, stars, knockdowns, styles)).
