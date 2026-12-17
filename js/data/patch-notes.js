'use strict';
// Generated from CHANGELOG.md by tools/release/sync.mjs. Don't edit by hand:
// add a changeset (npx changeset) and the release workflow rebuilds this file.
const GAME_VERSION = "0.3.0";
// The deploy replaces __BUILD__ with the commit it published.
const GAME_BUILD = '__BUILD__'.startsWith('__') ? 'local' : '__BUILD__';
const PATCH_NOTES = [
 {
  "v": "0.3.0",
  "date": "2026-12-17",
  "sections": [
   {
    "t": "New",
    "items": [
     "Conversations look like scenes now, not text boxes. Big moments (story talks, Jenn waiting up, cop stops, Judge Holloway) show a big portrait of who's talking, text that types out, and choice cards that tell you what each one costs. Quick talks with buyers and your family happen right in the world: the camera leans in, a speech bubble pops over their head, and your options appear around you. Anything that starts with a text, like Nathan's school play, plays out as a phone chat. Press a number or click to choose.",
     "Cooking is now a skill. Every dish is three quick steps: chop on the beat, stop the heat in the green, and pick the right three seasonings after a quick look at the recipe. You get 1 to 5 stars. 4 stars makes an extra portion, and 5 stars makes a gold version of the dish with more energy and a stronger buff. Cook up to 5 at once and one game sets the quality for the whole batch. Family dinner works the same way.",
     "Cops now see in a cone in front of them: stay out of it, or a &quot;?&quot; fills over their head before they stop you. Sneaking up behind them works, unless you're right on top of them. The HUD shows a 0-5 star wanted level. About half of your buyers are now named regulars who remember you: keep dealing with them and they pay more and eventually tip, but haggle and walk off, or sell them something that puts them in the hospital, and they won't buy again until you make it right.",
     "Court dates now happen at the new Courthouse on Fifth Street. Judge Holloway remembers your record and how you've treated the city, you can ask for community service (bagging trash in the park) instead of a full fine, the clerk's window takes court debt, clears warrants if you turn yourself in, and can seal a prior if you've stayed on the good path. Miss court by 4pm and a warrant goes out.",
     "Cutscenes have a Skip button, and the pause menu can set them to play all, only chapter scenes, or none. Anything you skip can be rewatched in the Memories app, which now also holds the Act II chapter scenes.",
     "Jenn and Nathan are part of your days now, not just a dinner button. Every few days something happens at home: Nathan's school play on the same night as a big deal, Jenn finding cash in your jeans, a strange car parked outside, date night. Your choices move family bond and karma, and some come back later. Jenn also notices things: heat, nights you don't come home, product kept in the house, and arrests all raise her suspicion. Lie, tell her the truth, or swear to keep it out of the house. Push her too far and she takes Nathan to her mom's for a few days.",
     "New look: the HUD, menus, shops and buttons are now neon noir, with matte dark panels, clean type, and color only where it means something (money, heat, what's selected). Prefer the old parchment style? Switch it back any time from the pause menu under &quot;Look&quot;. The phone and the cork quest board keep their own style.",
     "New Errands app on the phone: order deliveries, pay Jess, court costs or send money home, see your regulars and text a 3-star regular to come meet you, take a rideshare to any district you've unlocked ($40 and 45 minutes), send your crew on an overnight drop or have them bring product from a stash, and check every stash and your trunk from anywhere.",
     "Pack for a run: open any stash and choose &quot;Pack for a run&quot; to play a falling-block puzzle. Bags drop into a hidden compartment, and every line you clear hides 4 bags for the rest of the day (an empty board after a clear hides 10 more). If a cop stop goes bad, he only finds what didn't fit. You get 90 seconds, and it drops faster as your rank goes up.",
     "The Tunnels are open. Climb down the manhole in the Rail Yards for two new ways to make money underground:"
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "Casino tables play better on phones. On roulette and craps, hold your finger on the felt to see the name of the bet under it in big letters, then slide to change it and lift to place it. The table controls now fit on small phones without scrolling, and the hints say &quot;tap&quot; instead of naming keyboard keys or right-clicks."
    ]
   }
  ]
 },
 {
  "v": "0.2.0",
  "date": "2026-12-17",
  "sections": [
   {
    "t": "New",
    "items": [
     "Achievements: 29 of them, each with Bronze, Silver and Gold medals that pay out loot crates (Common to Legendary) or trinkets with real effects. Also new: a daily big score with streaks for better crates, a payday summary each morning, and mastery stars past level 9 that raise your sale prices. Find them in Journal → Achievements.",
     "New things to do: two arcade cabinets (Star Swarm and Maze Muncher) with tickets and a prize counter, real-time brawls (or quick dice fights, set in the pause menu), batch cooking and bench upgrades, the Mesa farm, and more at Teal's Tavern with the Last Call side story.",
     "Your game now saves to your Google account, so the same game follows you between your computer, phone and tablet. Sign in with Google on the title screen to play. The first time you sign in, a game saved in this browser before moves into your account. If the same game is opened on two devices at once, saving pauses on one of them so they never overwrite each other.",
     "The game now has a version number and patch notes. Find them on the title screen and in the pause menu.",
     "Play on phones and tablets with touch controls, and install Dirtdogs from your browser to open it full screen like any other app."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "If your saved game can't be loaded after signing in, the title screen now says why instead of staying stuck on &quot;Loading your game…&quot;.",
     "Tidier menus on phones held sideways: the title screen fits without scrolling, menus use the full height with a title bar and close button that stay put, the full HUD no longer squeezes your goals into a sliver, and the casino tables show plain Clear and Deal buttons.",
     "The Esc menu has a new Save and quit button that saves your game and takes you back to the title screen. Export save and Import save are gone, since your game now saves to your Google account.",
     "The game now saves when you switch away from it or close the tab, so you no longer lose the day's progress. If the same game is saved from two devices at once, the progress that loses out is kept as your backup save instead of being thrown away.",
     "Start over in the pause menu now asks before wiping your game, and backs up the current one first.",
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
