'use strict';
// Generated from CHANGELOG.md by tools/release/sync.mjs. Don't edit by hand:
// add a changeset (npx changeset) and the release workflow rebuilds this file.
const GAME_VERSION = "0.10.0";
// The deploy replaces __BUILD__ with the commit it published.
const GAME_BUILD = '__BUILD__'.startsWith('__') ? 'local' : '__BUILD__';
const PATCH_NOTES = [
 {
  "v": "0.10.0",
  "date": "2026-12-21",
  "sections": [
   {
    "t": "New",
    "items": [
     "The casino now takes game time. Every blackjack hand, roulette spin, craps roll and slot spin moves the clock, and so does cashing out at the cage; the time shows in the corner of each table. The floor closes at 2am, and a player still at the tables passes out like anywhere else."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "Board jobs pay more as the story goes on: about 40% more in the early chapters and up to 80% more in the late ones, so they're worth taking alongside selling and fishing.",
     "Fixes: money paid while you sleep (Jeret's Laundry, your businesses, your runners, the court's take, motel rent) now shows on the next Payday under its own rows instead of disappearing from the summary, and Teal's nightly share is listed under Businesses. Putting money in savings or wiring it offshore no longer counts as a loss in &quot;Net for the day&quot;. A crate won't open when your backpack and the nearby stash are both full, so a new piece can't be lost, and Sly won't take your Cred for one you have no room for. Sly no longer offers a trinket you keep in a chest, and the Kingfisher rod reward won't hand you a second rod when yours is in a stash.",
     "Story, court and home fixes:",
     "Screen and phone fixes:",
     "Closed four money exploits. Casino comps now pay back part of what the house expects to win from your play, so they never make a game a sure thing (max-bet blackjack used to pay you to play). Dirty chips you sleep on still need their play before the cage cashes them out clean. Buying stock and selling it straight back no longer earns Player XP; selling at a profit still does. Court debt now takes from your bank savings too, and keeps growing every day while you have money anywhere.",
     "Fixes: your crew's grower and cook now use up the seeds and ingredients they take from a stash, even ones deep in the chest (they could reuse them forever). Chips you buy with clean cash are never charged the cage fee, even after losing dirty chips earlier. The Player perk &quot;Cashier needs less play to wash&quot; is listed at level 2, where it really starts, and the Guide now covers Dirt Dog Link and all six skills.",
     "The game loads faster: its scripts now download as one file.",
     "Fix: Sly takes Ines's crate (Night shipment), and a contact takes a board delivery you can fill, even while their own contact story is waiting on something you don't have yet. Before, you were stuck until you brought Sly three phones."
    ]
   }
  ]
 },
 {
  "v": "0.9.0",
  "date": "2026-12-19",
  "sections": [
   {
    "t": "New",
    "items": [
     "The family business opens much sooner: from Chapter 7 you can let Nathan name a shop for $25,000 clean, and it pays $400 clean every day, so the money starts coming in from the middle of the story instead of near the end. The chapter payout screen now names every business that opens in the next chapter, even alongside a new product.",
     "Fewer menus. The Journal has six tabs: Story (with side and contact stories), Jobs, Skills (progress, perks, unlocks, gear and trinkets on one page), Property, Family and Rewards. The how-to-play guide moved to Help in the pause menu and the Guide app. The phone has 13 apps: Texts and Alerts are one Messages app, the offshore account is inside the Bank app, and the Journal opens with J or from the pause menu. The first-day tutorial is now part of the tips: one card at a time, and the bar at the top points the way. Your path shows as a name only, with no number.",
     "Fights have a new look and new controls. Every fighter is redrawn in a neon comic-noir style with a body type, face and outfit of their own, and you now see yourself from behind with your gloves up. Fights happen in the Pit's back room or a rainy alley. Every punch now has its own named button. On a keyboard: A/D dodge, S ducks (hold it to block), Q head jab, E head hook, Z body jab, C body hook, and Space for the star punch. On a phone it's ◀ ▼ ▶ on one side and a HEAD JAB / HEAD HOOK / BODY JAB / BODY HOOK grid on the other, with a ★ button that lights up when you have a star to spend. Opponents now guard high or low and move their guard, so hit where it isn't. Nicky's belly turns body shots away. Fighters also catch on if you always dodge the same way, and they get faster once they're hurt. Damage numbers are gone; hits land with impact, sweat and a camera punch instead.",
     "Selling and haggling got a new look. When a buyer walks up you now get a deal card with their portrait, their offer, what kind of buyer they are and how much patience they have. Haggling is a new minigame: a needle sweeps around the price tag, and every time you stop it in the green the price climbs. Land three hits for the full bonus, or take what you've got and stop while you're ahead. Miss too many times and they'll want 10% off. Buyers haggle differently: Easygoing, Jittery (fast needle, pays more), Cheapskate (small window, lots of patience) and Hard-nosed (one mistake and they're done, but the biggest bonus). Regulars always haggle the same way.",
     "Heat, stocks and the casino floor are simpler. Heat is now the one thing the law tracks: the case file is gone, and your criminal record is what holds heat up (5 for each conviction, up to 15, less if the clerk seals a prior). A warrant or probation still holds it higher for a few days, and the heat bar now tells you why it won't drop. The woman in the gray sedan still turns up, chapter by chapter. Your path (Good Heart, Gray Area, Ruthless...) is shown by name only. Adel's Exchange is buy and sell only with 7 tickers instead of 14: any short position was bought back and shares of the tickers that left were sold at their current price, with the cash in your clean money (or your offshore account). The Classic slot machine has left the Tidewater Casino; Tidewater Riches and Dirt Dog Link are still there.",
     "Chapter 11 now opens an offshore account for washing big money through the stock market. Wire dirty cash to Rook's banker (it lands two nights later, minus a 5% fee), buy shares with it, sell, and send the proceeds home clean: up to $50,000 a week, plus $10,000 for every Player level. Shares have to be held overnight, so the market can grow your money or eat it. Find it in Errands → Businesses or the new Offshore phone app.",
     "Home life is simpler. The family bond is now the only meter at home: lies, nights out, heat and getting busted lower it instead of raising a separate suspicion meter, and Jenn's three warnings and her leaving for her mom's come from a low bond, with days between each warning so there is time to turn it around. Jess, Mia and the weekly support payments are gone (anything you owed is forgiven, and Mia's Drawing is removed). The two overnight bonuses are one: sleep in a place of your own that has 10 or more comfort, or with a family bond of 60 or better, and you wake up Rested, with +10% XP and 15% lower energy costs all day. Passing out, or a bond under 25, means a rough night and 15% higher energy costs.",
     "Rewards are one thing now. Challenges and collections joined the achievements list, and the Journal has a single Rewards tab: your crates, your achievements, and the loot you have found. Everything you already earned is kept. Crates are simpler: four rarities, no keys, no conditions, no Scrap. An item you already have pays Cred, and Sly sells the crate items you are missing for Cred (your old Scrap became Cred, 4 for 1, and street crates became Common crates). The daily big score is now the featured job on the quest board, which pays a crate on top. Mastery stars are gone; from Chapter 8 on, product sells for 8% more instead.",
     "Side jobs keep up with the story: quest board jobs other than deliveries now pay more each chapter (about 50% more than before by Chapter 6), and fish sell for 5% more each chapter. The payday summary now shows your fish sales on their own line.",
     "Conversations got a new look: movie-style black bars top and bottom so you can still see the scene, the speaker's face at the bottom left (their mouth moves while they talk and they blink), the line typing out, and your choices stacked on the right. Click or press Space to finish a line early."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "Getting busted still hurts, but a single bust no longer wipes out weeks of saving: the cops take their usual share of the dirty cash you carry, up to about one day of your recent street sales.",
     "Conversation choices now sit in a centered row just above the bottom bar instead of off to the right.",
     "Cleaner title screen and pause menu: the title screen highlights the button you most likely want (Continue, or New game), and on a phone held sideways the pause menu lists its pages down the left like the Journal, so Settings, Help and Save get the full screen height. The &quot;Guest&quot; reminder no longer covers your cash on a phone.",
     "Heat tiers now mean what they say. At Under Suspicion (heat 50) every sale brings a patrol, cops raid the vacant lot overnight and Jenn hears about it. Before, these kicked in at scattered levels (40, 55 and 60), so the vacant lot and home are safe a little longer, while sales get riskier a little sooner.",
     "Court fines are lower: pleading guilty now costs $200 per point of severity instead of $300 (a lost trial still doubles it), so repeat arrests no longer drain a late-game bankroll. The Guide's court page shows the current fine, lawyer fee and priors limit.",
     "The wiki and the patch notes page now match the game's look and share one menu bar. The wiki is up to date with the simpler game, has a search and a section menu that stay on screen, and its tables fit a phone.",
     "The later chapters last a little longer. The Task Force has a new step, &quot;Cold case&quot;: after Benny, keep your heat under 20 for 4 more days. On the Boardwalk you now sell 30 product (was 20), and Family Ties asks for 4 family outings (was 3).",
     "A second balance pass after the bot's playtest. The Hillcrest Mansion costs $70,000. On the Boardwalk you sell 20 product again. &quot;Paper trail&quot; asks for $175,000 clean. The Boardwalk stall sells up to 5 a night at 70% of Boardwalk prices, and the family business pays $300 a day.",
     "Sounds are kept between updates: after a new version the game no longer downloads all its sounds and music again, only the ones that changed."
    ]
   }
  ]
 },
 {
  "v": "0.8.0",
  "date": "2026-12-19",
  "sections": [
   {
    "t": "New",
    "items": [
     "The road to Kingpin is shorter. The Hillcrest Mansion now costs $60,000 (was $90,000) and Kingpin takes 1,200 rep (was 1,500). &quot;High society&quot; now also asks you to reach Street Boss, and a new step, &quot;Down payment&quot;, has you save half the mansion price first, so the chapter has a checkpoint instead of one long wait."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "From the Kingpin chapter on, fishing, board jobs, family time, your businesses and cooking all earn more rep, with higher daily limits. A day off the corner now still moves you up the ranks.",
     "The town map got a cleanup: it's bigger, your current objective is a bobbing gold pin with a dotted trail from you to it, you're marked with a pulsing ring, and locked districts show a padlock. Hover or tap any marker to see its name, and click the legend to hide shops, buses, buyers, cops or stashes.",
     "Nathan looks like a kid again in the cutscenes: he's now the same small size there as at home and on family outings, about chest-high to the grown-ups.",
     "Your runners now build your name too: every 2 bags they sell earn you 1 rep, up to 6 rep a day. Selling by hand is still the fastest way up the ranks.",
     "Choosing to play as a woman in the character creator now switches your family to a husband (named Eddie by default), so the story, texts and alerts say &quot;husband&quot; instead of &quot;wife&quot;. Choosing a man switches back to a wife. You can still pick either partner under &quot;At home&quot; for any combination."
    ]
   }
  ]
 },
 {
  "v": "0.7.0",
  "date": "2026-12-19",
  "sections": [
   {
    "t": "New",
    "items": [
     "Fresh look for your grow: chunky terracotta pots with real soil (slate gray once you upgrade them), fuller plants with proper fan leaves and fat buds at harvest, and a bobbing water drop over any plant that's thirsty. The watering can and your stash footlocker got redrawn, people you can pickpocket now show a thief's mask in their tier color, and items in your backpack and hotbar are bigger and outlined, with rare, epic and legendary gear framed in its color.",
     "The streets look lived in. Buildings and trees cast soft shadows, sidewalks have curbs, cracks and weeds, and every district has its own clutter: litter and graffiti in the Flats, ropes and crates at the Harbor, logs and pinecones in Pinewood Canyon, and trimmed hedges and flowerbeds in Hillcrest. The light now changes through the day, from warm late afternoons to a purple dusk and deep blue nights, with apartment windows lighting up one by one and warm pools of light under street lamps and in front of shops.",
     "Everyone in Port Paloma stands taller now, with clothes you can actually read: hoodie drawstrings and pockets, jacket zippers and lapels, the long Dogfather coat, a crowned Kingpin cap, caps with brims, gold chains and shades. The wardrobe (C) has a big mirror you can turn with the arrow buttons or keys, and pointing at (or tapping) clothes in your backpack shows them on you, with the drip change and any perk, before you put them on."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "On phones, the arcade cabinets now have tap controls (arrows, Fire, Pause and Quit), so you can play Maze Muncher and Star Swarm and leave when you're done. Street fights have a Run button, and the fight and arcade screens no longer list keyboard keys.",
     "Phone layout fixes: all 12 hotbar slots now show (two rows on small phones), the character creator shows its choices without scrolling, the map's key sits beside the map, every phone app fits on the home screen, and shops show more items at once. Notifications in menus sit in the title bar instead of over the buttons. While you reel in a fish, the meter stays clear of the status bar and buttons, and the hotbar, New item card and notifications step aside. Cooking buttons drop their keyboard hints, and the blackjack table's printing is easier to read."
    ]
   }
  ]
 },
 {
  "v": "0.6.1",
  "date": "2026-12-19",
  "sections": [
   {
    "t": "Fixes and tweaks",
    "items": [
     "<b>Talking to people flows.</b> When Rosa, Lil Dee or anyone else is talking, press Space, Enter or E (or click the text) to finish the line and move on. You no longer have to press 1 for Next.",
     "Rewrote about 550 lines of dialogue across the story, family scenes, side stories and texts: shorter, plainer, and every character sounds more like themselves.",
     "Three new jazz songs: Smoke and rain, a smoky noir tune for city and harbor nights; Easy street, a cozy sax-and-keys tune for days and home; and Who did it, a sneaky detective tune for evenings and the rough side of town at night.",
     "- <b>The guided opening now works on phones and tablets.</b> The lessons point at the top strip and the Menu, Phone and Bag buttons, and say &quot;tap&quot; instead of naming keys. Before this, the money, Heat, Energy, clock and objective lessons never appeared on a touch screen.<br>- <b>Shop owners have faces.</b> Boone, Megan, Logan, Adel, Jeret, Michael and the casino cashier each have a portrait when they tell you what their place is for."
    ]
   }
  ]
 },
 {
  "v": "0.6.0",
  "date": "2026-12-19",
  "sections": [
   {
    "t": "New",
    "items": [
     "<b>People show you the ropes.</b> In your first few days the people you meet explain the game as it comes up, instead of leaving you to stumble on it."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "Fixes from the playtest bot.",
     "- <b>New board job: Back-room order.</b> When you are carrying enough to cook, the board can ask for a batch or two at a lab bench. It pays cash and bonus Chemist XP, so the climb to Black Tar earns while you make it.<br>- <b>Home is a little more forgiving.</b> A missed dinner builds less suspicion than before. Money is as hard as ever.",
     "Music sits warmer and more even: every song plays at the same level, the boomy bass and sharp hi-hats in the busier songs are softened, and nights lean on the jazzy songs instead of synth and trap. City sounds, foghorns, sirens, rain and echoes are quieter under the music, and level-up chimes no longer pull the music down as far."
    ]
   }
  ]
 },
 {
  "v": "0.5.0",
  "date": "2026-12-18",
  "sections": [
   {
    "t": "New",
    "items": [
     "A balance pass on the early game.",
     "Chapters 8 to 13 now each open something new in Errands → Businesses: a car wash that cleans cash every night, a police scanner so cops notice you slower, a Boardwalk stall that sells what you stock overnight, export contracts with Rook paid in clean money, a family business that Nathan names, and the city's cut, a daily take from every district you've opened. The chapter payout screen tells you which one is next.",
     "The casino tables got the casino floor's look: every table now sits on the gold-trimmed carpet in a brass rail, and its control bar is a felt card in that table's color with marquee bulbs, your chip count in a gold pill, real poker chips for the bet sizes and a gold button for deal, spin or roll. On Tidewater Riches the progressive jackpot, win amounts and rules are now in a clear, readable font, and the machine has the same gold trim. Classic slots is now a cabinet with the reels behind glass next to a brass pay table. Same rules and payouts as before, in both looks and on phones.",
     "Everything you do now feeds the same climb.",
     "- <b>Rarer crate loot is now really better.</b> Epic trinkets give +15% XP in their skill (was +10%). Legendary trinkets got stronger: the Diamond Money Clip is +10% sale prices, Rook's Wings is +12% fight odds and +8% sale prices, and the Paper Crown is +12% XP in every skill. Anything you already own is upgraded.<br>- <b>Crate clothes do something while you wear them.</b> Each Epic piece adds +2% to sale prices. The Dogfather coat takes 10% off crew wages, Diamond-sole kicks make running cost 20% less energy, and the Kingpin cap cools heat 15% faster.<br>- <b>You can see it.</b> Crate contents, the pull result, the wardrobe and item cards now show each item's rarity and exactly what it does.",
     "New slot machine on the casino floor: Dirt Dog Link. Land six golden paw coins for Hold &amp; Spin, where coins lock and every new one resets your three respins. Coins carry cash or the Mini and Minor jackpots, and rarely the Major. Fill all 15 spots for the Grand. Three dog bowls give six free games.",
     "The first day is rebuilt around the hook. The tutorial is now your first day in order: meet the dog, pick the plant somebody left, make your first sale, plant your own, get home for dinner, sleep. The story opens on that plant too. Day one can't be failed any more: the first big score is a single sale, the quest board only offers jobs a newcomer can do, and no patrols walk your block until after your first sale. The HUD starts small, with skill boxes appearing as you first earn XP in them, the intro is shorter, and after your first dinner a text from an unknown number gives you a reason to come back. Also fixed: the pause menu was nearly unreadable on the parchment theme, quest board reward stamps and a few dim labels are easier to read, dinner times now agree, and crate messages point to the Trophy case.",
     "- <b>New lines for your first hour.</b> Rosa, Lil Dee, Big Mo and the first dinner at home were rewritten so each of them sounds like their own person.<br>- <b>Nathan's drawing is yours to keep.</b> He hands it to you at the first dinner and it stays with you: it cannot be sold or lost. When you own the house on the hill, hang it over the fireplace. Players who already had that dinner get the drawing too.<br>- <b>Cutscene lines restored.</b> Several rewritten cutscene lines from the last update had gone missing and are back.",
     "You can now start playing without signing in. Pick &quot;Play as guest&quot; on the title screen and you're in the alley straight away. A guest game isn't saved anywhere; a small reminder on screen says so. Sign in with Google at any point (tap the reminder) and the game you're playing is saved to your account from then on. If your account already has a game, you choose which one to keep and the other becomes your backup.",
     "Play as a man or a woman, with a wife or a husband at home.",
     "The Pit now has ten named fighters, each with their own face and nickname. Five are headliners who fight their own way and have a signature move that gets called out as it starts: Big Lou's Lou-nar Eclipse, Knuckles Kowalski's Typewriter, Hector's Hammer Time, Mama Bear's Bear Hug and Moose's Stampede. Fights also show more: opponents pick up a black eye and then a swollen one as they take damage, heavy punches land with a burst and a split-second freeze, and named fighters get an intro card.",
     "The whole game sounds new. Relaxed lo-fi music now changes with the season, the place and the time of day: bright and breezy in spring and summer, mellow in fall, soft and quiet in winter, and darker only late at night. The city has real ambience (traffic, birds, surf, rain on the roof, a cozy neighborhood by day), far-off sirens, trains and foghorns, footsteps that change with the ground under you, and new sounds for doors, cash, fights, fishing and the casino. Ambience and weather get their own volume sliders in Settings.",
     "A new opening built to pull you in. The title screen now shows your alley at night in the rain, with you, the stray and the traffic, instead of paragraphs of text. The intro has the dog, the porch light and a first look at Nicky Snorlax's car. A new game starts with a plant somebody left behind, ready to pick, so your first harvest and first sale happen in minutes (the cracked pot falls apart afterwards, and the first sale goal is 3 bags). Buyers are out on day one, the stray will share your sandwich on day one, Rosa notices you, a kid named Dee asks for credit and remembers what you said, your first upgrade gets pinned on screen, and your first dinner at home has a scene of its own. Existing saves are unchanged.",
     "- <b>A steadier first week.</b> Earl left a second, younger plant in the alley. Water it and it is ready on day 3, between your first pick and your own first harvest.<br>- <b>Always something to do.</b> In your first week the quest board always has at least one job you can do with empty pockets.<br>- <b>The board shows where your jobs stand.</b> Active, done and failed jobs are listed separately, each marked in words, with the reason a job failed.",
     "Every pet breed now has a small trait of its own, on top of what its kind of animal already does. The mutt raises your sale prices while it walks with you, the shepherd keeps cops off your scent, the husky makes running cheaper, the pit makes you hit harder, the corgi brings family bond home, the black lab sells fish for more; cats, rabbits and parrots each help a different skill or system. Traits only work while the pet is fed and bonded, and at bond 80 (&quot;best friends&quot;) they're half again as strong. The trait shows on each pet's card and in the adoption list, you name every pet when you get it, and if you have a dog it's there in the ending.",
     "Goals and prizes now fit where you are in the game. Crate cash is sized from what you earn in a day at your rank and best product: a common crate is a good morning's money, a legendary is most of a week (clean), whether you're on day 2 or running the city. Completing the legendary set pays the same way. Big scores and quest board jobs never ask for more than you could do today: &quot;sell&quot; and &quot;deliver&quot; goals are capped by what you're carrying plus what's ready to pick, &quot;harvest&quot; goals by plants that are actually ready, and casino, stock and fishing jobs only show up once you could do them.",
     "Your family remembers what you promise. Every few days Jenn, Nathan or Jess (for Mia) texts asking you to show up for something today. Say yes and it's a promise shown in your goals: keep it and bond goes up, break it and it drops, and the next scene with that person opens with what they remember. Keeping the next one makes it right. Festival days now change the town: bunting, balloons and confetti go up where it's held, the streets fill with people (more buyers and pockets, more patrols), and the news texts you the day before. On Opening Day, be at the park between 10am and 1pm for Nathan's first pitch.",
     "More story, no extra chores. From Chapter 3 a woman in a gray sedan starts turning up in short scenes, and she keeps a file on you: busts, overdoses and ending the day with high heat add pages, quiet days take them out, and a thick file stops your heat from dropping all the way (Journal → Story shows it). Jenn or Nathan get one short scene every chapter that changes with how things are at home. Big Mo, Rosa, Dre, Sly and Victoria each have a three-step story of their own, one at a time, ending in a choice and a permanent perk such as cheaper seeds, cheaper crew or better delivery pay (Journal → Side). Also fixed: portraits were missing from conversation scenes on the dark theme.",
     "The morning payday screen now shows where the money came from and went: street sales, jobs and orders, businesses, crew, family, rent and court, then your net for the day and net worth, plus what's coming up (your pinned goal, court dates, debts, big orders, festivals). Trouble is also harder to get trapped in: the court never takes your last $150 and your debt doesn't grow on a day it can't collect, an unpaid crew covers for you for two days before loyalty really drops, and when you're nearly broke Errands offers day labor for clean pay. Also fixed the payday numbers being unreadable on the dark theme.",
     "A calmer first day, and an opening that explains itself."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "- <b>Bedtime is explained.</b> At 10pm on your first night the game tells you the day ends at 2am, where you can sleep, and what passing out on the street costs you. After that you get short reminders at 10pm, midnight and 1am.<br>- <b>A better opening.</b> The opening cutscene's lines were rewritten to show more and plead less.",
     "The chihuahua replaces the black lab at the adoption app. It's small, has huge ears, and is loud for its size: muggers jump you 40% less often while it walks with you. If you already have a black lab, it stays yours and keeps its trait.",
     "Colors now mean one thing each. Dirty cash is gold instead of the warning color, with a small marker beside Dirty and Clean so they're told apart by more than color. Red is a true red used only for danger and losses, and pink is kept for story and your rank. Also fixed: your wanted stars stayed grey on the dark theme and now light up gold, then red when you're hot.",
     "Craps has a Pull all button (D key) that takes every bet you're allowed to remove back off the felt. Contract bets stay up, like the pass line once a point is set and come bets that have moved to a number.",
     "Cutscenes and title cards now wait for you. Nothing moves on until you click or press Space, and the hint at the bottom lights up when a line is finished.",
     "Dirt Dog Link: Auto is now an on/off switch (A key) that keeps spinning until you turn it off. When Hold &amp; Spin or free games land, the machine stops and waits for you to tap Start, so you get to see the bonus before it plays.",
     "- Jeret's Laundry now takes up to half of its $9,000 price in dirty cash, so selling hard no longer leaves you stuck with money you can't use. The pinned goal counts it.<br>- The casino's lower wager rule (20% before you can cash out clean) now starts at Player level 2 instead of 4.<br>- Gutter Glue sells for $75 (was $65), so moving up from Kush pays off again.<br>- Got the text telling you to ask Rosa about Earl? Now she'll actually tell you.",
     "Fixed Nathan's drawing replacing Mia's Drawing. They are two separate keepsakes again: Mia's is still a trinket with its XP bonus, and Nathan's is the one you frame at the house on the hill.",
     "Your alley home is now a dumpster: lid propped open, a tarp for a door and a bedroll inside. It replaces the cardboard box. The tent upgrade still replaces it.",
     "- <b>Jenn no longer leaves just because you sleep in the alley.</b> Nights away from home used to pile up suspicion every single night, even though there is no bed for you at home until you buy the house on the hill, so she left about once a week no matter what you did. Now, until you move in, what she notices is whether you came to dinner. Once the house is yours, nights away count again.<br>- <b>Child support texts say what to do.</b> Jess's texts now say where to find her and that missing the payment means the county opens a case and your heat jumps.",
     "Jeret's Laundry now keeps 6% of what it washes (3% at Player level 5), down from 10% and 5%. The casino keeps 12%, so owning the laundry is the cheaper way to clean money.",
     "On a phone held sideways, the &quot;New item&quot; card no longer hangs off the top of the screen. It now sits on the left under your goal, with its title and close button in view.",
     "The opening cutscene has new lines: you were let go from the construction site, the mortgage check bounced, and Nathan asks if you will be home tonight. Rosa now introduces herself after she has watched you water your plants.",
     "Talking to people on a phone works again: story conversations and selling to buyers now fit the screen, with the portrait beside the title, the text at the bottom and every choice readable in a column on the right.",
     "The story now agrees on your age: you are 25, and dinner at home has been at six for six years.",
     "Bug fixes from a full review of the game. Blackjack can no longer pay a round twice or deal an extra card to a busted hand. At craps, leaving the table hands your bets back, come bets on a number now win or lose on the come-out roll too, and Player XP comes from bets that actually roll (not from putting chips up and pulling them back). The 2am pass-out can't be skipped by a ride or a cook any more, and passing out anywhere but your own bed (or home) means waking up in the alley with lighter pockets. The quest board never lets you take a 4th or duplicate job, notes past their deadline come down, and &quot;water every pot&quot; counts every pot you have. Margin calls really buy back your shorts, paying court debt at Marisol's now takes the money, a &quot;big win&quot; means 25x your bet at every table, and Adel's Exchange fits on small phones.",
     "Slow days have something to do. When there is nothing to pick and nothing to sell, a morning note lists what pays today (a board job, day labor, fishing), and day labor is offered on your phone on those days through the first two chapters, not only when you are nearly broke.",
     "Tightened the writing across the cutscenes, chapter openings, family scenes and texts from home. Less pleading, more detail: the first dinner, coming home in Chapter 7 and the ending read differently now."
    ]
   }
  ]
 },
 {
  "v": "0.4.0",
  "date": "2026-12-18",
  "sections": [
   {
    "t": "New",
    "items": [
     "The Tidewater Casino menu is now the casino floor. Each game is its own lit-up table card with a picture and its stakes (the Tidewater Riches card shows the current jackpot), and the cashier cage up top shows how much dirty cash you've bought in today and how much you still need to wager to cash out clean. At the cage, chips are real chips you tap to buy. Your chips, dirty and clean cash sit at the top of both screens.",
     "Crates got a full rework.",
     "Economy rebalance. Every product now pays a bit more than the one before it: White Line and Black Tar make 3 per batch (White Line also sells higher), Pink Lace makes 2 instead of 4, and lab kits cost $200. Sale bonuses still stack, but past 3x each extra bit counts half. Your costs grow with you: crew wages go up 50% per rank, child support and motel rent rise with rank, and quest board jobs pay more each chapter.",
     "Fights got a new look. Opponents are now big, smooth cartoon fighters instead of blown-up pixel sprites: muggers, knife guys, bruisers, bare-chested boxers with gloves, and a very large Nicky Snorlax each have their own build. They wind up, snarl before a punch, go dizzy when they miss and see stars when you hit them, with their fist glowing red and lunging at you. Your guy is drawn from behind with red gloves, and the health bars, hints and messages are cleaner. The fighting itself works exactly as before.",
     "Four things to keep you chasing the next win. Pin a goal (Journal → Progress): a bar under your objective shows how far you are from a property, car or gear upgrade and lights up the moment you can afford it. Finishing a chapter now gets a proper payout screen with cash, Cred, a crate key and a look at what's next. Regulars who trust you text big orders with a deadline (Errands → Big order): they pay above street price for the whole lot and don't flood the block, but missing one costs trust. And Jeret's Laundry has three upgrades you buy with dirty cash, each washing more every night.",
     "Always know what's next. A bar at the top of the screen names your next story step, where it is and how far. An arrow floats over the place when it's on screen and sits on the edge of the screen pointing the way when it isn't (inside a building it points to the door). When you have crates to open or a collection to claim, a &quot;Rewards to collect&quot; button shows up above your hotbar (a dot on the Menu button on phones).",
     "New pause menu (Esc): big options down the left side, and the page you pick on the right. The first page shows your character, money, completion and what's next. Settings are now one organized page (Gameplay, Display, Sound) with real switches and volume sliders, plus a new switch to hide the &quot;where to go next&quot; bar. Help and Save each have their own page, and Start over still asks before it erases anything.",
     "Notifications no longer take over the screen on phones. They're small, sit under the status bar on the right, and show two at a time; repeats count up (×3) instead of piling on. Tap one to open it (a text opens the conversation) or swipe it away. Missed something? The new Alerts app on your phone lists every notification since you started playing, and the Phone button shows a red dot when there's something unread.",
     "Fights are a whole new game. You square up over your own shoulder, boxing style, and winning takes skill: watch for the tell, then slip left or right, duck or block, and counter while he's wide open. Punching a raised guard just tires you out.",
     "Shops got a makeover. Everything for sale is now a card with its picture, price and how many you already carry, grouped by type (seeds and grow gear, everyday supplies, bait, upgrades). Locked items say what unlocks them, owned gear is marked, and prices you can't afford show in red. Your cash is shown at the top of every shop. On phones the cards shrink to fit three across. Shrimp bait, squid bait and crab pots also have their own icons now.",
     "Shops now show how many of each item you're already carrying (&quot;10 in bag&quot;), so you can stock up without checking your backpack first. Works at Boone's, every bait counter, Megan's, the Boutique, Logan's furniture floor and Sly's heavy stuff.",
     "The alley stash menu has a clearer look. A Dirty cash card shows how much is on you and how much is behind the brick, and says that hidden cash is safe from cop stops, muggings and passing out. Hide or take any amount with All, Half, $100, $500, $1k or a typed number. On phones the stash grids now fit the screen.",
     "Never lose track of your stuff: the Backpack has a new Stashes screen that lists every stash, property chest, grow spot and your trunk, with the district each is in, what's inside and which plants are ready. Hit &quot;Show the way&quot; and the arrow walks you there. The map now tags every stash that holds something with how many items are in it, and marks where you parked. Item cards also say where the rest is stashed (&quot;Also stashed: 12 at Trap House, 4 in the trunk&quot;).",
     "Stashes and chests no longer move all or nothing. Pick All, Half, 1, 5, 10, 20, or type any number, and each click moves that many. Got 99 bags and only want to carry 20? Type 79 and click the stack."
    ]
   },
   {
    "t": "Fixes and tweaks",
    "items": [
     "Fixed the Collection badge in the journal and the &quot;Rewards to collect&quot; pill showing 5 when there was nothing to claim. They now count only finished sets you haven't claimed.",
     "Level-ups now stay on screen longer and list exactly what you got, including every perk when you jump several levels at once, plus what's next. After the big burst the banner tucks under the top bar with a timer, and it pauses while a menu is open so you never miss one. Every level-up and medal is saved in the new Journal → Unlocks tab. The pickpocket and lockpick bar shows its gold zone and white marker again on the dark theme, and the fishing treasure meter has a frame so it stands out on dark water. Mastery now shows one star and a number per skill instead of a row of stars. Teal is a man.",
     "Phones and tablets no longer zoom in when you tap a button twice quickly (like Buy $1000 at the cashier cage) or pinch the screen. Fast repeated taps all count.",
     "Pickpocketing, lockpicking and the cooking heat bar are readable again in the neon noir look: the gold zone, the marker and the pin lights show up clearly instead of blending into the dark bar.",
     "Phones held sideways: the Journal's tabs now sit in a column on the left so every tab is in reach and pages get the full height, the backpack grid fits small screens, the stash's Hide and Take buttons share the amount row so your items show without scrolling, and level-up and chapter banners no longer run off the top of the screen. Menus also always open at the top.",
     "Easier to read: numbers and words in the arcade, fights, stash packing and the tunnels now use a crisp pixel font, so 2, 3 and 8 no longer blur together. In the neon look, the completion percentage, chapter names, guide headings and a few other labels that were dark on dark are now bright.",
     "Removed the stash packing mini-game. Cop stops are back to how they were: answer calmly or get searched.",
     "Walking and running scroll smoothly now. The camera used to move in chunky steps at uneven intervals, which looked like the screen shaking, especially on phones.",
     "The game runs smoother, most of all at night near neon signs on phones. Nothing looks or plays differently.",
     "The Stashes screen is easier to read: a quick summary at the top (items, hidden cash, plants ready, plants that need water), then a card for each stash with its district and a Go button. Empty spots fold into one row at the bottom, and a new &quot;By item&quot; view shows each item and where it's kept. Menu scrollbars are thin and match the game's colors now.",
     "Smoother touch joystick: once you run by dragging past the ring, you keep running until your thumb comes back inside it, so walking and running no longer flicker on and off at the edge. Full walking speed also comes a little sooner, and the stick responds faster.",
     "The touch joystick walks by default now: push a little to walk slowly, push further to walk at full speed, and drag your thumb past the ring to run (the ring lights up). Before, reaching the edge of the stick always ran.",
     "The wiki now has Play and Patch notes links, so you can jump back into the game or read what's new without hunting for the address."
    ]
   }
  ]
 },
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
