'use strict';
// Generated from CHANGELOG.md by tools/release/sync.mjs. Don't edit by hand:
// add a changeset (npx changeset) and the release workflow rebuilds this file.
const GAME_VERSION = "0.2.0";
// The deploy replaces __BUILD__ with the commit it published.
const GAME_BUILD = '__BUILD__'.startsWith('__') ? 'local' : '__BUILD__';
const PATCH_NOTES = [
 {
  "v": "0.2.0",
  "date": "2026-12-17",
  "sections": [
   {
    "t": "New",
    "items": [
     "Achievements, loot crates with rarities, a daily big score with streaks, payday and mastery rewards.",
     "New things to do: two arcade cabinets (Star Swarm and Maze Muncher) with tickets and a prize counter, real-time brawls (or quick dice fights, set in the pause menu), batch cooking and bench upgrades, the Mesa farm, and more at Teal's Tavern with the Last Call side story.",
     "The game now has a version number and patch notes. Find them on the title screen and in the pause menu.",
     "Play on phones and tablets with touch controls, and install Dirtdogs as an app from your browser so it opens full screen and starts with no signal."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "If your saved game can't be loaded after signing in, the title screen now says why instead of staying stuck on &quot;Loading your game…&quot;.",
     "Tidier menus on phones held sideways: the title screen fits without scrolling, menus use the full height with a title bar and close button that stay put, the full HUD no longer squeezes your goals into a sliver, and the casino tables show plain Clear and Deal buttons.",
     "The Esc menu has a new Save and quit button that saves your game and takes you back to the title screen. Export save and Import save are gone, since your game now saves to your Google account.",
     "The game now saves when you switch away from it or close the tab, so you no longer lose the day's progress. If the same game is saved from two devices at once, the progress that loses out is kept as your backup save instead of being thrown away.",
     "The title screen has a volume slider, and tapping the speaker mutes or unmutes the game. The same control is in the Sound menu. Sound now starts properly on phones and tablets, and plays on iPhones even with the silent switch on."
    ]
   }
  ]
 },
 {
  "v": "0.1.0",
  "date": "2026-12-16",
  "sections": [
   {
    "t": "The first versioned build",
    "items": [
     "Grow, cook, sell and launder your way up from an alley off Fifth Street in Port Paloma.",
     "Five districts plus the Rail Yards, the Boardwalk, Mesa Airfield and Bayside Island.",
     "Act I and Act II: thirteen chapters, a good path and a bad path, and three endings.",
     "Fishing, crab pots, a stock market, the casino, a crew to run, cars, court, and Nicky Snorlax.",
     "Character creator, custom family names, pets, music and sound effects."
    ]
   }
  ]
 }
];
