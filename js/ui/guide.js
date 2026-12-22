'use strict';
// ---------- GUIDE ----------
const GUIDE = [
  [
    'Controls',
    `<table class="keys"><tr><td><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></td><td>Move (arrow keys work too)</td></tr><tr><td><kbd>Shift</kbd></td><td>Hold to run. Uses a little energy; you can't run below 15 energy</td></tr><tr><td><kbd>E</kbd> / click</td><td>Interact with whatever the prompt says</td></tr><tr><td><kbd>P</kbd></td><td>Phone (messages, bank, crew, cars, lawyer, calendar, this guide)</td></tr><tr><td><kbd>V</kbd></td><td>Get in or out of your car</td></tr><tr><td><kbd>1</kbd>–<kbd>0</kbd> <kbd>-</kbd> <kbd>=</kbd></td><td>Pick a hotbar slot (or scroll / click)</td></tr><tr><td><kbd>I</kbd></td><td>Backpack</td></tr><tr><td><kbd>C</kbd></td><td>Wardrobe and trinkets</td></tr><tr><td><kbd>J</kbd></td><td>Journal: story, jobs, skills, property, family, rewards</td></tr><tr><td><kbd>M</kbd></td><td>Map</td></tr><tr><td><kbd>Esc</kbd></td><td>Close a window / pause menu (Help has this guide)</td></tr></table><p class="k">In menus, number keys press the matching button.</p>`,
    `<table class="keys"><tr><td>Joystick</td><td>Move. Push further to walk faster, and past the ring to run (uses a little energy; you can't run below 15 energy)</td></tr><tr><td><b>Use</b></td><td>Interact with whatever the prompt says. While fishing it becomes <b>Reel</b></td></tr><tr><td><b>Phone</b></td><td>Messages, bank, crew, cars, lawyer, calendar, this guide</td></tr><tr><td><b>Car</b></td><td>Get in or out of your car</td></tr><tr><td>Hotbar</td><td>Tap a slot to hold that item. Press and hold an item anywhere to read about it</td></tr><tr><td><b>Bag</b></td><td>Backpack</td></tr><tr><td><b>Menu</b></td><td>Journal (story, jobs, skills, property, family, rewards), map, wardrobe and trinkets, settings and help</td></tr><tr><td>Status strip</td><td>Tap the strip at the top for the full status panels (the game pauses)</td></tr><tr><td><b>×</b></td><td>Close a window</td></tr></table>`,
  ],
  [
    'Your first week',
    `<ol><li>Plant your 2 Kush seeds in the alley pots and water them every morning.</li><li>Take jobs from the quest board by the park fountain.</li><li>Harvest after 3 watered days and sell to buyers with a green <b>$</b> bubble in the afternoon and evening.</li><li>Buy more seeds and pots at <b>Boone's</b>.</li><li>Follow the story goals on the right. They unlock new products, places and people.</li><li>Have dinner with Jenn at home (south end of Fifth Street) between 5 and 9pm.</li><li>Sleep in your dumpster before 2am.</li></ol>`,
  ],
  [
    'Growing',
    `<p>Hold seeds and press <kbd>E</kbd> on an empty pot. Water once a day with the can. A plant only grows on days it was watered. Fertilizer from Boone's speeds it up.</p><p><b>Bugs:</b> plants can catch bugs overnight and stop growing. Spray them (bug spray at Boone's) or pick them off by hand. Left for 3 days, the plant dies.</p><p><b>More space:</b> extra alley pots at Boone's, the free vacant lot in the Flats (raided when heat is over ${BAL.heatAt.lotRaid}), the hidden clearing in Pinewood, and the properties you buy.</p><p><b>Gear at Logan's:</b> better cans, grow pots (+bags), grow lights (faster) and drip irrigation (waters everything automatically).</p><p><b>New products</b> unlock through the story, one chapter at a time. Some need a lab bench to process: Sly rents his back room, or you install lab gear in your Trap House or Warehouse.</p>`,
  ],
  [
    'Selling',
    `<p>Walk up to a buyer and press <kbd>E</kbd>. The deal card shows their offer, what kind of buyer they are and their patience. <b>Haggle</b>: a needle sweeps around the price tag. Stop it in the green to raise the price, three hits for the full bonus, or take what you've got. Miss until their patience runs out and they want 10% off. Easygoing, Jittery, Cheapskate and Hard-nosed buyers each haggle differently.</p><p>Selling the same product on the same block floods the market and drops the price. Move between districts and products. Prices recover each day.</p><p><b>Bonuses stack:</b> rank, Hustler level, drip and trinkets all raise your price. Past 3x, each extra bit counts half, so no single build runs away with it.</p><p><b>Hard products</b> pay a lot more but bring more heat, and a buyer can overdose. Test strips lower the risk, and carrying Narcan lets you save someone. A death brings heavy heat and a task force.</p><p>Watch for undercover cops once you're known. Hustler level 8 gives them away.</p>`,
  ],
  [
    'Heat and cops',
    `<p><b>Heat</b> (top left) rises when you sell, steal or fight. Cops in blue walk the streets. The higher your heat, the more likely they notice you.</p><p>Sometimes a cop stops you and asks questions. Pick the calm answer. Other times they chase you, so run. Better shoes help.</p><p><b>Busted:</b> you lose product, some of the dirty cash you carry (never much more than a day of your recent sales), stolen goods and illegal weapons, and spend the night in holding.</p><p>Heat cools over time and when you sleep. Lie low after a big day.</p><p><b>Your record holds heat up.</b> Each conviction keeps heat from dropping below ${BAL.recordFloor.per} more, up to ${BAL.recordFloor.cap}. A warrant or probation holds it higher for a few days. The heat bar tells you when something is holding it.</p>`,
  ],
  [
    'Fights',
    `<p>A fight is a boxing match seen over your shoulder. Don't swing wildly: punching a raised guard just tires you out. Watch for the <b>!</b> and the fist that pulls back and blinks, then answer it:</p><p><kbd>A</kbd> / <kbd>D</kbd> slip left or right · <kbd>S</kbd> duck (hold it to block) · <kbd>Q</kbd> / <kbd>E</kbd> jab or hook to the head · <kbd>Z</kbd> / <kbd>C</kbd> jab or hook to the body · <kbd>Space</kbd> star punch · <kbd>Esc</kbd> run (when you can).</p><p>A hook from one side: slip to the other side, or duck. A wide swing at your head: duck. A rush, an overhand or an uppercut: get out of the way. Blocking only softens jabs and hooks. Slip or duck at the last moment and he stumbles <b>wide open</b>: that's when your punches count.</p><p><b>Stars</b> come from cheap shots while he's showing off, and from beating an uppercut to the punch. Spend one on a star punch. The blue bar is your wind: empty it and you can't punch for a couple of seconds.</p><p>Everyone fights their own way. Muggers swing big and slow, knife guys stab twice and fake, bruisers only open up after they miss, boxers throw combinations, and bosses get back up faster each time. Your first three fights show hints. Prefer dice? Switch to quick fights in Settings.</p>`,
    `<p>A fight is a boxing match seen over your shoulder. Don't swing wildly: punching a raised guard just tires you out. Watch for the <b>!</b> and the fist that pulls back and blinks, then answer it:</p><p><b>◀</b> / <b>▶</b> slip left or right · <b>▼</b> duck (hold it to block) · <b>HEAD JAB</b>, <b>HEAD HOOK</b>, <b>BODY JAB</b>, <b>BODY HOOK</b> punch · <b>★</b> star punch · <b>Run</b> gets out (when you can).</p><p>A hook from one side: slip to the other side, or duck. A wide swing at your head: duck. A rush, an overhand or an uppercut: get out of the way. Blocking only softens jabs and hooks. Slip or duck at the last moment and he stumbles <b>wide open</b>: that's when your punches count.</p><p><b>Stars</b> come from cheap shots while he's showing off, and from beating an uppercut to the punch. Spend one on a star punch. The blue bar is your wind: empty it and you can't punch for a couple of seconds.</p><p>Everyone fights their own way. Muggers swing big and slow, knife guys stab twice and fake, bruisers only open up after they miss, boxers throw combinations, and bosses get back up faster each time. Your first three fights show hints. Prefer dice? Switch to quick fights in Settings.</p>`,
  ],
  [
    'Dirty and clean money',
    `<p>Everything you make on the street is <b>dirty</b>. Shops take either, but properties, stocks and some gear need <b>clean</b> money.</p><p><b>Wash it</b> at the Tidewater Casino: buy chips with dirty cash, play a bit, and cash out at the cage as clean (there's a daily limit). Or buy Jeret\'s Laundry and wash cash overnight for a small fee. From Chapter 11, an <b>offshore account</b> (in the Bank app) washes big money through stocks: wire dirty cash out, buy shares, sell, and send it home clean, up to a weekly cap.</p>`,
  ],
  [
    'Energy and time',
    `<p>Most actions cost energy. Eat food or fish to refill it, or sleep. A day runs from morning to 2am. Pass out on the street at 2am and someone takes 25% of your dirty cash. Each property has a bed, and better beds restore more.</p>`,
  ],
  [
    'Fishing',
    `<p>Get a rod from Sterling at the end of the pier. Hold the rod, face water and press <kbd>E</kbd>. When the <b>!</b> appears, press <kbd>E</kbd> fast, then hold <kbd>E</kbd>, <kbd>Space</kbd> or the mouse to keep the fish inside the green bar. Sell fish to Sterling or eat them for energy.</p><p><b>Fish are rated ★1 to ★7.</b> The nicer the fish, the harder the fight: a smaller catch bar, faster runs, and your progress drains faster. Your rod sets the biggest fish you can hook (Bamboo ★3, Fiberglass ★4, Carbon ★5, Kingfisher ★6, Tournament Pro ★7). Better rods don't make fish easier, they let you hook nastier ones.</p><p><b>Line tension (★4+):</b> the meter under the bar. Holding while the fish runs downward strains the line. Let go when it flashes red or it snaps. Stronger rods take more strain. There are 38 species, including exotics (purple stars) and four legends.</p>`,
  ],
  [
    'Family',
    `<p><b>Jenn and Nathan</b> live at the south end of Fifth Street. Dinner (5 to 9pm), hugs, playing catch, fishing trips, little league on Saturdays and the beach on Sundays all raise your family bond. Neglect lowers it.</p>`,
  ],
  [
    'Casino',
    `<p>Buy chips at the cashier cage. Every game runs on real odds and a true random shuffle or spin, so streaks happen naturally, both ways.</p><p>Play takes time: every hand, spin and roll moves the clock (a couple of minutes a blackjack hand, less for a slot spin), and so does cashing out. The clock is in the table's corner. At 2am the floor closes and you pass out like anywhere else.</p><ul><li><b>Blackjack:</b> 2-deck shoe, up to 3 hands at once (click the circles). Stands on all 17s, 3:2 blackjack, double after split.</li><li><b>Roulette:</b> American wheel. Click near lines for splits, corners, streets and six lines. Right-click removes chips.</li><li><b>Crapless craps:</b> click the felt to bet. Pass line, 5x odds, come, place, field, hardways, one-roll props and the Fire Bet (up to 999:1). Keys: O max odds, A across, P press.</li><li><b>Tidewater Riches slots:</b> 20 lines, wilds, free spins at 3x, and a progressive jackpot for 5 crowns at max bet.</li><li><b>Dirt Dog Link slots:</b> 243 ways. Six golden paw coins start Hold &amp; Spin; fill all 15 spots for the GRAND. Three dog bowls give free games.</li></ul><p>Washing money still works the same: buy in dirty, play for real, cash out clean.</p>`,
  ],
  [
    'Family outings',
    `<p>Talk to Jenn or Nathan at home to bring them along. They follow you around town, and you can't sell, steal or fight while they're with you. They head home at 9pm.</p><p>Jenn has a <b>family plan</b> each day: a sunset on the pier, catch in the park, new sneakers for Nathan, a grocery run, a fishing lesson, a boardwalk stroll or a day trip to Pinewood. Plans raise your family bond.</p>`,
  ],
  [
    'Phone',
    `<p>Press <kbd>P</kbd> (P or Esc again to put it away). <b>Memories</b> replays the cutscenes you've unlocked. <b>Messages</b> holds your texts and your alerts. Messages, map, calendar, cars and your lawyer work on any phone. A <b>Burner phone</b> (Logan's) adds the <b>Bank</b> (clean savings, 0.1% interest a day, safe from busts) and <b>Crew</b>. An <b>Encrypted phone</b> adds <b>DropBox</b> next-day delivery (25% fee) and, at Player Lv 3, trading stocks from anywhere. From Chapter 11 the offshore account is in the Bank app too. The Journal is not on the phone: press <kbd>J</kbd>.</p>`,
  ],
  [
    'Seasons',
    `<p>Each season lasts 20 days. <b>Spring</b> is rainy; <b>Summer</b> brings tourists (pickpockets pay more); <b>Fall</b> and <b>Winter</b> have their own fish, and in winter outdoor plants (alley, lot, clearing) grow on only about half their watered days. Indoor grows don't care. Festivals: Opening Day (Spring 7), Boardwalk Festival (Summer 14, product +20%), Harvest Fair (Fall 14, fish +25%), Holiday Eve (Winter 18, sleep at home).</p>`,
  ],
  [
    'Cooking',
    `<p>Buy <b>Groceries</b> at Boone's and a <b>Kitchen stove</b> on Logan's Furniture floor (or cook family dinner at Jenn's). Meals give energy, and some give an XP boost for the rest of the day: fish tacos (Hustler), seafood boil (Angler), fisherman's stew (Grower). A perfect cook makes an extra portion.</p>`,
  ],
  [
    'Crew',
    `<p>Hire from the phone. Crew size grows with your rank. <b>Lookout</b> (Hustler 2): heat cools faster. <b>Grower</b> (Hustler 3, Grower 3): tends one grow spot each morning using seeds in its chest. <b>Runner</b> (Hustler 4): sells up to 6 bags a day from a chest at 75%, and earns you a little rep. <b>Cook</b> (Hustler 4, Chemist 3): one lab batch a day. Wages come out every morning. Unpaid or ignored crew skim, quit or snitch.</p>`,
  ],
  [
    'Cars and racing',
    `<p><b>Garage app</b> on the phone. Street cars from Coastline Motors, then exotics you have to earn: the '69 Thunderhawk (3 race wins), Bulwark Armored SUV (cops can't stop or bust you while driving it), Vesuvio Tempesta (8 wins), '57 Silvermoon Gullwing (+10 drip) and the Kaiser Nachtfalke (every skill at 8, 15 wins, Nicky Snorlax finished). Your active car adds its drip to your style. Swap cars from the garage. Once Hillcrest is open, Valentina runs Midnight Runs there at night for $10k–$50k (sport car or faster).</p><p>Buy a car with clean money from the phone. Press <kbd>V</kbd> in town to get in or out. You move much faster but can't deal, steal or fish from the car. Park next to it to use the trunk. At night, Dez races in the Flats for dirty cash: a shifting timing game, easier in faster cars.</p>`,
  ],
  [
    'Busts and court',
    `<p>A bust sets a <b>court date</b> 4 days later with a <b>severity from 1 to 7</b>: base 1, hard product +2, weapon +1, each prior conviction +1 (max +${BAL.priorsCap}), open warrant +2, probation +2, unpaid court debt +1. Busted again before court? It stacks on the open case. The <b>Lawyer</b> app on your phone shows the full breakdown, your trial odds and what each choice costs.</p><p><b>Marisol Vega</b> costs ${fmt(BAL.lawyerPerSev)} × severity in clean money, or 25% more on credit (added to your court debt, up to $6,000). She adds +40% to trial odds. Odds start at 25%, drop 7% per severity point above 1 and 4% per prior, and always land between 5% and 85%.</p><p>On court day, go to the <b>Courthouse</b> on Fifth Street (south of the park) between 9am and 4pm. Judge Holloway hears your case: <b>plead guilty</b> (${fmt(BAL.finePerSev)} × severity, 7 days probation, +1 prior), <b>plead guilty and ask for community service</b> at severity 4 or less (half the fine, 5 days probation, bag 8 piles of trash in the park within 2 days), or go to <b>trial</b> (walk free, or pay double, +1 prior and 10 bags of community service; 2 days in county at severity 4+). Don't show up by 4pm and a 7-day warrant goes out (heat stays 45+). Skipping community service costs $500 and a warrant.</p><p>The <b>clerk's window</b> in the courthouse takes court debt payments, clears a warrant if you turn yourself in ($750), and if your path is Good Heart or better, seals a prior for $15,000 × your priors. Fewer priors means heat can drop lower again.</p><p><b>Court debt:</b> any fine you can't cover (after clean, dirty and savings) becomes debt. It grows 2% a day and the court takes a quarter of your cash every morning until it's paid.</p>`,
  ],
  [
    'Decorating',
    `<p>Logan's sells furniture on his <b>Furniture floor</b>. Hold a piece inside your family's house, the motel room or a property you own, face open floor and press <kbd>E</kbd>. Press <kbd>E</kbd> on it again to pick it up.</p><p><b>Comfort</b> at home raises your family bond every day. Sleeping somewhere with 10+ comfort gives +10% XP the next day.</p>`,
  ],
  [
    'Getting around',
    `<p>Press <kbd>M</kbd> for the map. Districts open through the story: the Flats, the Harbor, Pinewood Canyon and Hillcrest. Hillcrest also needs 6+ drip (clothes and trinkets in your wardrobe). Bus stops take you to any district you've visited for $5.</p>`,
  ],
  [
    'Getting stronger',
    `<p><b>Skills</b> level up as you do things: Grower, Hustler, Thief, Chemist, Player (casino) and Angler. Each level unlocks perks. Journal → Skills has your progress, perks, unlocks, gear and trinkets on one page.</p><p><b>Achievements</b> (Journal → Rewards) pay crates, clean cash, XP, items and <b>Cred</b> the moment you earn a medal. Finding one of everything in a set (every fish, every outfit) is an achievement too.</p><p><b>Crates</b> come in four rarities. Open one for an item or cash. An item you already have pays Cred instead. The quest board's <b>featured job</b> pays a crate every day.</p><p>Spend <b>Cred</b> at Sly's on trinkets, tools and the crate items you are missing.</p><p><b>Side stories</b> (Journal → Story), achievements, the things you have found and properties all count toward your <b>Completion %</b>.</p>`,
  ],
  [
    'Tips',
    `<ul><li>Water first thing every morning, then go make money.</li><li>Take 2–3 jobs at a time. They often overlap with what you're doing anyway.</li><li>Keep some clean money. You'll need it for the motel, Logan's upgrades and properties.</li><li>Don't carry product past a cop with high heat.</li><li>Rain waters outdoor plants for you.</li><li>Your game saves every time you sleep.</li></ul>`,
  ],
];
// An entry's third text, when it has one, is what a touch screen shows instead (Controls, Fights).
function guideHTML() {
  return `<div class="guide">${GUIDE.map(([h, k, t]) => [h, (TOUCH && t) || k])
    .map(([h, b], i) => `<details ${i < 2 ? 'open' : ''}><summary>${h}</summary><div>${b}</div></details>`)
    .join('')}</div>`;
}
function guideModal() {
  openModal('How to play', guideHTML(), [{ l: 'Close', f: closeModal }]);
}
