'use strict';
// ---------- data ----------
const RANKS = [
  [0, 'Nobody'],
  [30, 'Corner Kid'],
  [100, 'Hustler'],
  [250, 'Known Name'],
  [600, 'Street Boss'],
  [1500, 'Kingpin'],
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const XPL = [0, 50, 150, 300, 500, 800, 1200, 1700, 2300, 3000, 99999];
const SKILLS = {
  grow: {
    name: 'Grower',
    ab: 'Gr',
  },
  hustle: {
    name: 'Hustler',
    ab: 'Hu',
  },
  player: {
    name: 'Player',
    ab: 'Pl',
  },
  thief: { name: 'Thief', ab: 'Th' },
  chem: { name: 'Chemist', ab: 'Ch' },
  fish: {
    name: 'Angler',
    ab: 'An',
  },
};
const GEAR = [
  {
    id: 'can',
    lv: 1,
    name: 'Copper watering can',
    d: 'Waters a whole row of pots at once.',
    cost: 150,
    req: ['grow', 2],
  },
  {
    id: 'can',
    lv: 2,
    name: 'Steel watering can',
    d: "Waters every pot in the spot you're standing in.",
    cost: 550,
    req: ['grow', 4],
  },
  {
    id: 'can',
    lv: 3,
    name: 'Drip irrigation',
    d: 'Waters every pot you own automatically each morning.',
    cost: 1500,
    req: ['grow', 6],
  },
  {
    id: 'pots',
    lv: 1,
    name: 'Fabric grow pots',
    d: '+1 bag from every harvest.',
    cost: 250,
    req: ['grow', 2],
  },
  {
    id: 'pots',
    lv: 2,
    name: 'Smart pots',
    d: 'Another +1 bag from every harvest.',
    cost: 1400,
    req: ['grow', 6],
  },
  {
    id: 'lights',
    lv: 1,
    name: 'Clamp grow lights',
    d: 'Plants finish 1 day sooner.',
    cost: 400,
    req: ['grow', 3],
  },
  {
    id: 'lights',
    lv: 2,
    name: 'LED panels',
    d: 'Plants finish another day sooner (2 days minimum).',
    cost: 2200,
    req: ['grow', 7],
  },
  { id: 'bag', lv: 1, name: 'Bigger backpack', d: '24 inventory slots.', cost: 200, req: null },
  { id: 'bag', lv: 2, name: 'Hiking pack', d: '36 inventory slots.', cost: 600, req: ['hustle', 4] },
  { id: 'shoes', lv: 1, name: 'Running shoes', d: 'Move 25% faster. Outrun the law.', cost: 180, req: null },
  {
    id: 'shoes',
    lv: 2,
    name: 'Ghost runners',
    d: 'Move 45% faster. Cops tire out quicker.',
    cost: 950,
    req: ['hustle', 5],
  },
  {
    id: 'phone',
    lv: 1,
    name: 'Burner phone',
    d: 'Arrows point you to nearby buyers. Adds Bank and Crew apps (P).',
    cost: 200,
    req: ['hustle', 2],
  },
  {
    id: 'phone',
    lv: 2,
    name: 'Encrypted phone',
    d: 'Buyers also show on your map (M). Adds DropBox delivery, and stock trading anywhere at Player Lv 3.',
    cost: 850,
    req: ['hustle', 5],
  },
  { id: 'tent', lv: 1, name: 'Pop-up tent', d: 'Alley sleep restores 90% energy.', cost: 300, req: null },
];
const LEGENDS = ['kingfish', 'marlin', 'sturgeon', 'coelacanth'];
const RODS = [
  { name: 'Bamboo rod', bar: 0, luck: 1 },
  { name: 'Fiberglass rod', bar: 7, luck: 1.2, cost: 350, req: 2, who: 'Sterling' },
  { name: 'Carbon rod', bar: 13, luck: 1.6, cost: 1300, req: 5, cross: { grow: 3 }, who: 'Ines' },
  { name: 'Kingfisher rod', bar: 20, luck: 2, src: 'Challenge: Big catch III' },
  {
    name: 'Tournament Pro rod',
    bar: 22,
    luck: 2.6,
    cost: 6000,
    req: 8,
    cross: { hustle: 5, grow: 5, player: 3 },
    who: 'Sterling',
  },
];
RODS.forEach((r, i) => {
  r.bar = [0, 1, 2, 3, 4][i];
  r.tier = [3, 4, 5, 6, 7][i];
  r.line = [1, 1.15, 1.3, 1.45, 1.6][i];
});
const crossOK = (c) => !c || Object.entries(c).every(([k, v]) => lvl(k) >= v);
const crossTxt = (c) =>
  c
    ? Object.entries(c)
        .map(([k, v]) => `${SKILLS[k].name} ${v}`)
        .join(', ')
    : '';
const PROPS = {
  apt: {
    name: "Michael's Apartments",
    cost: 3500,
    d: 'A one-bedroom over the alley. Real bed, a kitchen, a storage chest and a closet grow tent with 8 pots that never gets rained on.',
  },
  laundry: {
    name: "Jeret's Laundry",
    cost: 9000,
    // Jeret takes up to half of the price under the table, so dirty money can buy the thing that cleans it.
    dirtyShare: 0.5,
    d: 'Jeret will take up to half in dirty cash. A coin laundry. Drop dirty cash in the register and it comes out clean the next morning, minus a 6% fee (3% at Player level 5). The casino keeps 12%.',
  },
  trap: {
    name: 'Trap House',
    cost: 6000,
    d: 'A boarded-up house in the Flats. A mattress, a chest and a back room with 6 grow pots. Cops rarely come out here.',
  },
  wh: {
    name: 'Dock Warehouse',
    cost: 20000,
    d: 'Concrete, quiet, out of the way. 16 grow pots under lights, a cot, and room to grow your empire.',
  },
  cabin: {
    name: 'Riverside Cabin',
    cost: 28000,
    d: 'A log cabin on the river in Pinewood Canyon. Fireplace, a real bed, a chest and 4 pots by the window. Nobody will ever find you.',
  },
  mansion: {
    name: 'Hillcrest Mansion',
    cost: 90000,
    d: 'Marble floors, a grand piano and a 10-pot grow wing. The final word in getting out of the gutter.',
  },
};
const NEWS_UP = [
  'beats earnings estimates',
  'wins a major contract',
  'announces a buyback',
  'gets an analyst upgrade',
  'reports a record quarter',
];
const NEWS_DN = [
  'misses earnings',
  'faces a federal probe',
  'CEO resigns suddenly',
  'cuts its outlook',
  'loses a key lawsuit',
];
const NEWS_BIO_UP = ['drug trial succeeds', 'gets fast-track approval'];
const NEWS_BIO_DN = ['drug trial fails', 'approval delayed a year'];
const CONTACTS = {
  mo: {
    name: 'Big Mo',
    x: 6,
    y: 25.5,
    look: {
      skin: '#8a5a3a',
      hair: '#1a1210',
      style: 'buzz',
      hat: 'cap',
      hatc: '#c0303a',
      top: '#2a2a2a',
      ts: 'jacket',
      inner: '#e8e0d0',
      pants: '#3a3a4a',
      shoes: '#e8e0d0',
      acc: 'chain',
    },
    spot: "outside Adel's Exchange",
  },
  dee: {
    name: 'Lil Dee',
    x: 24.5,
    y: 21.5,
    look: {
      skin: '#c98a6a',
      hair: '#6a2a1a',
      style: 'long',
      top: '#e86aa8',
      ts: 'tee',
      pants: '#2a3a6a',
      shoes: '#f3ead8',
    },
    spot: 'by the park bench',
  },
  sal: {
    name: 'Sal',
    x: 57,
    y: 26,
    look: {
      skin: '#e0b090',
      hair: '#7a7a7a',
      style: 'short',
      top: '#2a2a3a',
      ts: 'jacket',
      inner: '#c03a3a',
      pants: '#1a1a22',
      shoes: '#3a2a1a',
    },
    spot: 'by the casino',
  },
  rosa: {
    name: 'Rosa',
    x: 15,
    y: 9,
    look: {
      skin: '#b07a52',
      hair: '#1a1210',
      style: 'bun',
      top: '#3a8a7a',
      ts: 'hoodie',
      pants: '#4a3a2a',
      shoes: '#2a2a2a',
    },
    spot: 'at the end of your alley',
  },
  coop: {
    name: 'Coop',
    x: 38,
    y: 10,
    look: {
      skin: '#e8c0a0',
      hair: '#d8b060',
      style: 'mohawk',
      top: '#6a4a8a',
      ts: 'tee',
      pants: '#2a2a2a',
      shoes: '#c03a3a',
      acc: 'chain',
    },
    spot: 'outside the motel',
  },
  pete: {
    name: 'Sterling',
    x: 29,
    y: 47.4,
    look: {
      skin: '#d8a07a',
      hair: '#e8e8e8',
      style: 'short',
      hat: 'beanie',
      hatc: '#3a5a8a',
      top: '#e8c040',
      ts: 'jacket',
      inner: '#3a5a8a',
      pants: '#3a4a5a',
      shoes: '#5a3a2a',
    },
    spot: 'at the end of the pier',
    vendor: true,
  },
  dre: {
    name: 'Dre',
    x: 71,
    y: 25.6,
    look: {
      skin: '#6a4028',
      hair: '#1a1210',
      style: 'buzz',
      hat: 'beanie',
      hatc: '#2a2a2a',
      top: '#3a3a3a',
      ts: 'hoodie',
      pants: '#2a2a2a',
      shoes: '#e8e0d0',
      acc: 'chain',
    },
    spot: 'on the corner in the Flats',
  },
  sly: {
    name: 'Sly',
    x: 84.5,
    y: 9.6,
    look: {
      skin: '#d8a880',
      hair: '#5a3a2a',
      style: 'long',
      top: '#5a2a6a',
      ts: 'jacket',
      inner: '#2a2a2a',
      pants: '#1a1a22',
      shoes: '#2a2a2a',
      acc: 'shades',
    },
    spot: 'outside his shop in the Flats',
  },
  ines: {
    name: 'Captain Ines',
    x: 68.5,
    y: 47.6,
    look: {
      skin: '#c08a62',
      hair: '#2a1a12',
      style: 'bun',
      hat: 'cap',
      hatc: '#1a2a4a',
      top: '#2a3a5a',
      ts: 'jacket',
      inner: '#e8e0d0',
      pants: '#2a2a3a',
      shoes: '#3a2a1a',
    },
    spot: 'at the Port Office',
  },
  cole: {
    name: 'Ranger Cole',
    x: 137,
    y: 23.6,
    look: {
      skin: '#e0b090',
      hair: '#8a6a3a',
      style: 'short',
      hat: 'bucket',
      hatc: '#6a7a3a',
      top: '#7a6a3a',
      ts: 'jacket',
      inner: '#3a5a2a',
      pants: '#4a4a2a',
      shoes: '#4a3020',
    },
    spot: 'at the Ranger Station',
  },
  vic: {
    name: 'Victoria',
    x: 122,
    y: 24.6,
    look: {
      skin: '#f0c8a0',
      hair: '#e8d090',
      style: 'long',
      top: '#e8e0f0',
      ts: 'jacket',
      inner: '#c0a0e0',
      pants: '#e8e0f0',
      shoes: '#c0a060',
      acc: 'chain',
    },
    spot: 'outside the Boutique',
  },
  jess: {
    name: 'Jess',
    x: 55.4,
    y: 9.8,
    look: {
      skin: '#c98a6a',
      hair: '#3a1a12',
      style: 'long',
      top: '#7a9ac8',
      ts: 'hoodie',
      pants: '#3a3a4a',
      shoes: '#e8e0d0',
    },
    spot: 'outside her building on Fifth Street',
  },
  guard: {
    name: 'Hillcrest Guard',
    x: 88.6,
    y: 15.6,
    look: {
      skin: '#a86a48',
      hair: '#1a1210',
      style: 'buzz',
      hat: 'cap',
      hatc: '#2a2a2a',
      top: '#2a2a2a',
      ts: 'uniform',
      pants: '#1a1a22',
      shoes: '#111',
    },
    spot: 'at the Hillcrest gate',
  },
};
const CHALS = [
  {
    id: 'family',
    name: 'Family time',
    unit: 'family outings',
    f: (s) => s.stats.famOutings || 0,
    tiers: [3, 10, 25, 60],
    sk: 'player',
  },
  {
    id: 'perfish',
    name: 'Perfect form',
    unit: 'perfect catches',
    f: (s) => s.stats.perfectFish || 0,
    tiers: [3, 15, 40, 100],
    sk: 'fish',
  },
  {
    id: 'trophy',
    name: 'Wall of fame',
    unit: 'trophy fish',
    f: (s) => s.stats.trophies || 0,
    tiers: [1, 5, 15, 40],
    sk: 'fish',
  },
  {
    id: 'chef',
    name: 'Steady hands',
    unit: 'perfect cooks',
    f: (s) => s.stats.perfectCooks || 0,
    tiers: [3, 10, 30, 80],
    sk: 'grow',
  },
  {
    id: 'bugs',
    name: 'Pest control',
    unit: 'infestations treated',
    f: (s) => s.stats.pestsFixed || 0,
    tiers: [5, 20, 60, 150],
    sk: 'grow',
  },
  {
    id: 'cool',
    name: 'Cool customer',
    unit: 'cop stops talked out of',
    f: (s) => s.stats.stopsPassed || 0,
    tiers: [3, 10, 25, 60],
    sk: 'hustle',
  },
  {
    id: 'haggle',
    name: 'Silver tongue',
    unit: 'successful haggles',
    f: (s) => s.stats.haggles || 0,
    tiers: [5, 20, 60, 150],
    sk: 'hustle',
  },
  {
    id: 'pick',
    name: 'Light fingers',
    unit: 'pockets picked',
    f: (s) => s.stats.picks || 0,
    tiers: [5, 20, 60, 150],
    sk: 'hustle',
  },
  {
    id: 'burg',
    name: 'Night shift',
    unit: 'cars and homes hit',
    f: (s) => (s.stats.cars || 0) + (s.stats.burgs || 0),
    tiers: [5, 20, 60, 150],
    sk: 'hustle',
    items: { 0: 'w_knucks' },
  },
  {
    id: 'brawl',
    name: 'Brawler',
    unit: 'fights won',
    f: (s) => s.stats.fightsWon || 0,
    tiers: [5, 20, 60, 150],
    sk: 'hustle',
    items: { 1: 'w_bat' },
  },
  {
    id: 'collect',
    name: 'Collector',
    unit: 'items discovered',
    f: (s) => collCount(),
    tiers: [20, 45, 70, 100],
    sk: 'player',
  },
  {
    id: 'sides',
    name: 'Loose ends',
    unit: 'side stories finished',
    f: (s) => sideDone(),
    tiers: [1, 2, 3],
    sk: 'hustle',
  },
  {
    id: 'sold',
    name: 'Moving weight',
    unit: 'bags sold',
    f: (s) => s.stats.sold,
    tiers: [25, 100, 400, 1000],
    sk: 'hustle',
    items: { 1: 't_grill' },
  },
  {
    id: 'harv',
    name: 'Green thumb',
    unit: 'harvests',
    f: (s) => s.stats.harvested,
    tiers: [10, 40, 150, 400],
    sk: 'grow',
    items: { 1: 't_gloves' },
  },
  {
    id: 'fished',
    name: 'Big catch',
    unit: 'fish caught',
    f: (s) => s.stats.fished,
    tiers: [10, 50, 200, 500],
    sk: 'fish',
    items: { 0: 't_lure', 2: 'ROD3' },
  },
  {
    id: 'species',
    name: "Angler's log",
    unit: 'species caught',
    f: (s) => Object.keys(s.stats.species || {}).length,
    tiers: [5, 10, 15, 20],
    sk: 'fish',
  },
  {
    id: 'wash',
    name: 'Spin cycle',
    unit: 'laundered',
    f: (s) => s.stats.laundered,
    tiers: [1000, 10000, 50000, 250000],
    sk: 'player',
    money: true,
  },
  {
    id: 'won',
    name: 'House money',
    unit: 'chips won',
    f: (s) => s.stats.chipsWon,
    tiers: [500, 5000, 25000, 100000],
    sk: 'player',
    items: { 0: 't_coin' },
  },
  {
    id: 'quests',
    name: 'Reliable',
    unit: 'quests done',
    f: (s) => s.stats.quests,
    tiers: [5, 20, 60, 150],
    sk: 'hustle',
  },
  {
    id: 'escape',
    name: 'Slippery',
    unit: 'chases escaped',
    f: (s) => s.stats.escapes || 0,
    tiers: [1, 5, 15, 40],
    sk: 'hustle',
  },
  {
    id: 'explore',
    name: 'Explorer',
    unit: 'districts discovered',
    f: (s) => Object.keys(s.visited || {}).length,
    tiers: [2, 3, 4, 5],
    sk: 'hustle',
  },
  {
    id: 'port',
    name: 'Wall Street',
    unit: 'portfolio peak',
    f: (s) => s.stats.portPeak,
    tiers: [1000, 10000, 50000, 250000],
    sk: 'player',
    money: true,
  },
  {
    id: 'props',
    name: 'Landlord',
    unit: 'properties owned',
    f: (s) => Object.values(s.props).filter(Boolean).length,
    tiers: [1, 3, 5, 6],
    sk: 'hustle',
  },
];
const CH_REW = [
  [100, 40],
  [400, 100],
  [1500, 250],
  [5000, 600],
];
const stt = (k) => S.stats[k] || 0,
  sIn = (k, d) => (S.stats[k] && S.stats[k][d]) || 0;
// Every story step (here, SIDE and CST) has a `need`: what a playtest bot should aim for.
// The game ignores it; `chk`/`talk` decide when a step is done. All keys in one need apply together.
//   talk: npc · harvest: [crop|'fish'|'any', n] · make: [product, n] · carry: [item, n] or a list of those
//   sell: [product|'any', n] or a list · cash / clean: amount · drip: n · own: prop|'gear'|'room'
//   visit: place · win: ['pit'|'fight'|'vipers'|'darts'|'trim', n] · level: [skill|'any', n]
//   choose: which choice (the bot's persona picks) · in: where it has to happen
// Use need: 'manual' when none of these fit (the bot then needs a hand-written handler).
// tests/test_step_needs.py fails if a step has none.
const STORY = [
  {
    t: 'The Gutter',
    intro: "You're 25 and your address is a dumpster on Fifth Street.",
    prod: 'Alley Kush',
    steps: [
      {
        t: 'Pick the plant',
        need: { harvest: ['kush', 1] },
        d: 'Walk up to the bushy plant in the cracked pot in your alley and press E to pick it.',
        chk: () => stt('harvested') >= 1 || !S.plants.alley.some((p) => p && p.left),
        // each Chapter 1 reward is something to use on the next step, and says so
        rw: () => {
          giveItem('bag_kush', 1);
          return '1 more bag of Kush was tucked behind the pot: sell it with the rest.';
        },
      },
      {
        t: 'Sell 3 bags',
        need: { sell: ['any', 3] },
        d: 'Walk up to people with a green $ bubble on Fifth Street and press E to sell them 3 bags.',
        chk: () => stt('sold') >= 3,
        rw: () => {
          S.rep += 5;
          giveItem('seed_kush', 1);
          return '+5 rep and 1 more Kush seed: a spare for the next time a pot is empty.';
        },
      },
      {
        t: 'Plant your seeds',
        need: 'manual',
        d: 'Press 2 to hold your seeds and press E at both empty pots in your alley, then water them with the can (1).',
        chk: () => stt('planted') >= 2,
        rw: () => {
          S.energy = 100;
          return 'You catch your breath: Energy is back to full for the rest of the day.';
        },
      },
      {
        t: 'Do a board job',
        need: 'manual',
        d: 'Press E at the quest board by the park fountain, take a job and finish it.',
        chk: () => stt('quests') >= 1,
        rw: () => {
          S.dirty += 30;
          return "+$30: the price of two Kush seeds at Boone's for when you replant.";
        },
      },
      {
        t: 'Big Mo',
        need: { talk: 'mo' },
        d: "Big Mo wants a word. He's outside Adel's Exchange.",
        talk: 'mo',
        lines: [
          '"You selling out of that alley on Fifth?"',
          '"Heard you moved everything by noon. Not bad."',
          '"Go talk to Rosa. She used to grow for my brother. Knows more than half the people in this town."',
        ],
      },
    ],
  },
  {
    t: 'Corner Kid',
    intro: 'On Fifth Street, a man you never met nods first.',
    prod: 'Gutter Glue',
    steps: [
      {
        t: "Rosa's lesson",
        need: { talk: 'rosa' },
        d: 'Talk to Rosa at the end of your alley.',
        talk: 'rosa',
        lines: [
          '"Mo sent you? Ha. Look at those sad little Kush plants."',
          '"Gutter Glue. Sticky, heavy, and buyers pay double for it. Takes a day longer and it drinks more water."',
          '"Boone\'s carries the seeds. Tell him Rosa said so."',
          '"And kid. Watch your leaves. Bugs get in, the whole plant stops. Boone sells spray."',
        ],
        rw: () => "Gutter Glue seeds are now at Boone's.",
      },
      {
        t: 'Sticky fingers',
        need: { harvest: ['glue', 1] },
        d: 'Grow and harvest a Gutter Glue plant.',
        chk: () => sIn('harvBy', 'glue') >= 1,
      },
      {
        t: 'Tools of the trade',
        need: { own: 'gear' },
        d: "Buy any upgrade at Logan's Pawn.",
        chk: () => Object.values(S.gear).some((v) => v > 0),
        rw: () => {
          giveItem('fert', 2);
          return '+2 fertilizer.';
        },
      },
      {
        t: 'Glue moves',
        need: { sell: ['glue', 8] },
        d: 'Sell 8 bags of Gutter Glue. Try haggling with a buyer.',
        chk: () => sIn('soldBy', 'glue') >= 8,
      },
      {
        t: 'Gone fishing',
        need: { harvest: ['fish', 1] },
        d: 'Get a rod from Sterling at the end of the pier and catch a fish.',
        chk: () => stt('fished') >= 1,
        rw: () => {
          giveItem('bait', 10);
          return '+10 bait.';
        },
      },
      {
        t: 'Wash it',
        need: { clean: 300 },
        d: 'Launder $300 through the Tidewater cage: buy chips with dirty cash, play, cash out clean.',
        chk: () => stt('laundered') >= 300,
        rw: () => {
          S.rep += 10;
          return '+10 rep.';
        },
      },
      {
        t: 'Off the street',
        need: { own: 'room' },
        d: 'Rent a room at the Seaview Motel or buy a property (clean cash).',
        chk: () => S.room || Object.values(S.props).some(Boolean),
        rw: () => {
          S.potsMax = 8;
          return 'You can now run 8 pots in the alley.';
        },
      },
      {
        t: "Mo's connect",
        need: { talk: 'mo' },
        d: "Go see Big Mo outside Adel's Exchange.",
        talk: 'mo',
        lines: [
          '"Look at you. Got a door that locks and everything."',
          '"Downtown\'s getting hot. Too many eyes, and the same buyers get tired of the same bag."',
          '"East of here is the Flats. Man named Dre runs the corner. Tell him Mo sent you."',
        ],
      },
    ],
  },
  {
    t: 'The Flats',
    intro: 'Boarded windows, empty lots, one working streetlight.',
    prod: 'Snow Leaf · White Line',
    steps: [
      {
        t: 'Meet Dre',
        need: { talk: 'dre' },
        d: 'Head east to the Flats and find Dre on the corner.',
        talk: 'dre',
        lines: [
          '"Mo sent you? Then you\'re alright with me."',
          '"See that fenced lot? Nobody owns it. Plant there. Just know the cops raid it when the heat gets high."',
          '"And go see Sly. He doesn\'t take cash. You\'ll see."',
        ],
      },
      {
        t: 'Vacant lot',
        need: 'manual',
        d: 'Plant something in the vacant lot garden in the Flats.',
        chk: () => sIn('plantedIn', 'lot') >= 1,
      },
      {
        t: 'Meet the Fence',
        need: { talk: 'sly' },
        d: 'Talk to Sly outside his shop in the Flats.',
        talk: 'sly',
        lines: [
          '"I don\'t take cash, friend. I take Cred. You earn it by making a name."',
          '"But you want to play bigger? Snow Leaf. Grows slow, six days. The leaves are worthless until they go through a bench."',
          '"I\'ll rent you my back room bench. I keep a cut. Get your own bench later if you buy a place."',
          '"One more thing. This stuff is not weed. People stop breathing. You understand me?"',
        ],
        rw: () => "Snow Leaf seeds and Sly's back-room bench unlocked.",
      },
      {
        t: 'Snow Leaf',
        need: { harvest: ['coca', 1] },
        d: 'Buy Snow Leaf seeds from Sly, grow them, and harvest.',
        chk: () => sIn('harvBy', 'coca') >= 1,
      },
      {
        t: 'The back room',
        need: { make: ['white', 1] },
        d: 'Process the leaves into White Line on a bench. Keep the heat steady.',
        chk: () => sIn('madeBy', 'white') >= 1,
      },
      {
        t: 'Be ready',
        need: { carry: ['narcan', 1] },
        d: "Buy Narcan at Boone's and keep it on you. Test strips help too.",
        chk: () => countItem('narcan') >= 1,
        rw: () => "You're carrying Narcan. If a buyer goes down, you can bring them back.",
      },
      {
        t: 'Corner of the Flats',
        need: { sell: ['any', 12], in: 'flats' },
        d: 'Sell 12 bags or hits in the Flats.',
        chk: () => sIn('soldIn', 'flats') >= 12,
      },
      {
        t: 'Dock pass',
        need: { talk: 'dre' },
        d: 'Go back to Dre.',
        talk: 'dre',
        lines: [
          '"You sold out and nobody bled. Good week."',
          '"Captain Ines runs the Harbor. Ships come in, things come off them. Here\'s a dock pass."',
          "\"Don't lose it. And don't tell her I'm the one who gave it to you.\"",
        ],
        rw: () => {
          S.unlock.harbor = true;
          return 'The Harbor gates are open.';
        },
      },
    ],
  },
  {
    t: 'The Harbor',
    intro: 'Cranes, containers, diesel. The gulls here are fat.',
    prod: 'Red Poppy · Black Tar',
    steps: [
      {
        t: 'Port authority',
        need: { talk: 'ines' },
        d: 'Find Captain Ines at the Port Office in the Harbor.',
        talk: 'ines',
        lines: [
          '"Dre\'s pass. Of course."',
          '"I run a clean port, mostly. I have a crate that needs to not be in my yard."',
          '"First, show me you can handle the water. Catch something off my docks."',
        ],
      },
      {
        t: 'Deep water',
        need: { harvest: ['fish', 1], in: 'harbor' },
        d: 'Catch a fish anywhere in the Harbor.',
        chk: () => sIn('fishIn', 'harbor') >= 1,
      },
      {
        t: 'Night shipment',
        need: 'manual',
        d: "Pick up Ines's crate in the container yard (east of the warehouses), then take it to Sly in the Flats.",
        chk: () => S.flags.crateDone,
        onStart: () => {
          S.flags.crateReady = true;
        },
        rw: () => 'Sly: "Poppy seed came in on that boat. It\'s yours if you want it."',
      },
      {
        t: 'Red Poppy',
        need: { harvest: ['poppy', 2] },
        d: "Grow and harvest 2 Red Poppy plants (seeds at Sly's).",
        chk: () => sIn('harvBy', 'poppy') >= 2,
      },
      {
        t: 'Black Tar',
        need: { make: ['tar', 1] },
        d: 'Process poppy pods into Black Tar on a bench. Needs Chemist Lv 2: cook White Line to practice.',
        chk: () => sIn('madeBy', 'tar') >= 1,
      },
      {
        t: 'Rough trade',
        need: { sell: ['hd_tar', 5] },
        d: "Sell 5 Black Tar. It's the riskiest thing you've sold so far.",
        chk: () => sIn('soldBy', 'hd_tar') >= 5,
      },
      {
        t: 'Clean books',
        need: { clean: 5000 },
        d: 'Have $5,000 in clean cash on hand.',
        chk: () => S.clean >= 5000,
      },
      {
        t: 'The trail',
        need: { talk: 'ines' },
        d: 'Report back to Captain Ines.',
        talk: 'ines',
        lines: [
          '"Sly got his crate. You\'re reliable. That\'s rare."',
          '"There\'s a ranger up in Pinewood Canyon, Cole. Owes me a favor. I\'ve had the trail cleared for you."',
          '"My father\'s compass. Reads a hair east."',
        ],
        rw: () => {
          S.unlock.canyon = true;
          giveItem('t_compass', 1);
          return 'Pinewood Canyon is open. You got the Old Compass.';
        },
      },
    ],
  },
  {
    t: 'Pinewood',
    intro: 'Pine trees, a cold river, no streetlights. Phone shows one bar.',
    prod: 'Blue Glass',
    steps: [
      {
        t: 'The ranger',
        need: { talk: 'cole' },
        d: 'Meet Ranger Cole at the Ranger Station in Pinewood Canyon (east past the Harbor).',
        talk: 'cole',
        lines: [
          '"Ines said you\'d come. My eyes aren\'t what they were."',
          '"There\'s a clearing across the north bridge. Good sun, good soil, no visitors."',
          '"River fish are the best eating in the county, too."',
        ],
      },
      {
        t: 'River run',
        need: { harvest: ['fish', 3], in: 'river' },
        d: 'Catch 3 fish from the canyon river.',
        chk: () => sIn('fishIn', 'river') >= 3,
      },
      {
        t: 'Hidden clearing',
        need: { harvest: ['any', 1], in: 'clear' },
        d: 'Harvest a plant from the hidden clearing across the north bridge.',
        chk: () => sIn('harvIn', 'clear') >= 1,
      },
      {
        t: 'Word from Sly',
        need: { talk: 'sly' },
        d: 'Sly sent word he has something new. Go see him in the Flats.',
        talk: 'sly',
        lines: [
          '"Lab kits. Came in from up north."',
          '"Blue Glass. No plants, no waiting, just the kit and a steady hand on the heat."',
          '"The fumes stink for blocks. Cops smell it, you\'re done. Cook it far from people, or pay for the risk."',
        ],
        rw: () => "Lab kits are now sold at Sly's.",
      },
      {
        t: 'Blue Glass',
        need: { make: ['blue', 1] },
        d: 'Cook a batch of Blue Glass on a bench. Needs Chemist Lv 3.',
        chk: () => sIn('madeBy', 'blue') >= 1,
      },
      {
        t: 'Sharpen up',
        need: { level: ['any', 5] },
        // level 5 needs every other skill at 1 or more, so the step names the ones still at 0
        get d() {
          const base = 'Reach level 5 in any skill.';
          try {
            const miss = Object.keys(SKILLS).filter((j) => rawLvl(j) < 1 && !(j === 'chem' && !unl('white')));
            if (!miss.length) return base;
            return `${base} A skill stops at 4 until every other skill is at least level 1. Still at 0: ${miss.map((j) => SKILLS[j].name).join(', ')}.`;
          } catch (e) {
            return base;
          }
        },
        chk: () => Object.keys(SKILLS).some((k) => lvl(k) >= 5),
      },
      {
        t: 'An invitation',
        need: { talk: 'cole' },
        d: 'Talk to Ranger Cole again.',
        talk: 'cole',
        lines: [
          '"A woman from Hillcrest came by asking about you. Victoria."',
          '"Old money. Very particular. The guards won\'t let you through the gate looking like that."',
          '"Get some drip on you, then go see her outside the Boutique."',
        ],
        rw: () => {
          S.unlock.hill = true;
          return 'Hillcrest is open to you once you have 6+ drip.';
        },
      },
    ],
  },
  {
    t: 'Hillcrest',
    intro: 'Gated lawns, heated pools. Nobody up here asks the price.',
    prod: 'Velvet Violet · Pink Lace',
    steps: [
      {
        t: 'Dress the part',
        need: { drip: 6, visit: 'hill' },
        d: 'Get through the Hillcrest gate (6+ drip, check your wardrobe with C).',
        chk: () => !!(S.visited && S.visited.hill),
      },
      {
        t: 'Victoria',
        need: { talk: 'vic' },
        d: 'Meet Victoria outside the Boutique in Hillcrest.',
        talk: 'vic',
        lines: [
          '"So you\'re the one Cole can\'t describe. You clean up nicely."',
          '"My friends want the very best. Velvet Violet, nothing else. Boone will sell you the seeds if you mention my name."',
          '"Keep us supplied and the gate guard learns your name."',
        ],
        rw: () => "Velvet Violet seeds are now at Boone's.",
      },
      {
        t: 'Velvet Violet',
        need: { harvest: ['violet', 2] },
        d: 'Grow and harvest 2 Velvet Violet plants.',
        chk: () => sIn('harvBy', 'violet') >= 2,
      },
      {
        t: 'High society',
        need: { sell: ['violet', 10], in: 'hill' },
        d: 'Sell 10 bags of Velvet Violet in Hillcrest.',
        chk: () => sIn('violetIn', 'hill') >= 10,
      },
      {
        t: 'Something stronger',
        need: { talk: 'vic' },
        d: 'Victoria wants to talk again.',
        talk: 'vic',
        lines: [
          '"My friends are bored, darling. Bored people are dangerous."',
          '"There\'s a pink powder going around the yacht club. Pink Lace. They say it\'s like nothing else."',
          "\"I'm told it takes poppy and one of those little kits. I'm told it's also how the Ashby boy ended up in the hospital.\"",
          '"Make it or don\'t. Somebody will."',
        ],
        rw: () => 'Pink Lace can now be made on a bench (poppy pods + lab kit).',
      },
      {
        t: 'Pink Lace',
        need: { make: ['pink', 1] },
        d: 'Make a batch of Pink Lace (needs Chemist Lv 4). It is the most dangerous thing in the game.',
        chk: () => sIn('madeBy', 'pink') >= 1,
      },
      {
        t: 'The whole menu',
        need: {
          sell: [
            ['kush', 1],
            ['glue', 1],
            ['violet', 1],
            ['hd_white', 1],
            ['hd_tar', 1],
            ['hd_blue', 1],
            ['hd_pink', 1],
          ],
        },
        d: 'Sell at least one of every product: Kush, Glue, Violet, White Line, Black Tar, Blue Glass and Pink Lace.',
        chk: () =>
          ['kush', 'glue', 'violet', 'hd_white', 'hd_tar', 'hd_blue', 'hd_pink'].every(
            (k) => sIn('soldBy', k) >= 1,
          ),
      },
      {
        t: 'Kingpin',
        need: { own: 'mansion' },
        d: 'Reach the Kingpin rank and buy the Hillcrest Mansion.',
        chk: () => S.props.mansion && rankIdx() >= 5,
        rw: () => {
          giveItem('t_ring', 1);
          return 'You got the Kingpin Ring.';
        },
      },
    ],
  },
  {
    t: 'Home',
    intro: "The deed is in your jacket, next to Nathan's drawing.",
    prod: '',
    steps: [
      {
        t: 'Tell Jenn',
        need: { talk: 'jenn' },
        d: 'Go home (south end of Fifth Street) and tell Jenn about the house in Hillcrest.',
        talk: 'jenn',
        lines: [
          '"Wait. A house? In Hillcrest? You\'re serious."',
          '"Marble floors. Who do you think mops those?"',
          '"...But Nathan would lose his mind over a real yard."',
        ],
      },
      {
        t: 'Be there',
        need: 'manual',
        d: 'Raise your family bond to 80: dinners, catch, fishing trips, little league and beach days.',
        chk: () => S.home.love >= 80,
      },
      {
        t: 'Moving day',
        need: { talk: 'nathan' },
        d: 'Go home and talk to Nathan.',
        talk: 'nathan',
        lines: [
          '"Is it true? I get my own room?"',
          '"Can we still go fishing at Sterling\'s pier?"',
          '"Okay. I\'m packing my fish drawings first. All of them."',
        ],
        rw: () => {
          S.flags.movedIn = true;
          setTimeout(epilogue, 700);
          return 'Jenn and Nathan moved into the Hillcrest Mansion with you.';
        },
      },
    ],
  },
  {
    t: 'New Money',
    intro: 'The house is on the hill. The money still smells like the street.',
    prod: '',
    steps: [
      {
        t: 'Meet Teal',
        need: { talk: 'teal' },
        d: "Everybody on the Boardwalk says Teal knows everything. Find him behind the bar at Teal's Tavern (east along the coast highway, 11am to 3am).",
        talk: 'teal',
        lines: [
          'A man with teal hair and a goatee slides a glass down the bar without being asked.',
          '"You\'re the one who bought the Hillcrest place. Cash, I heard. Everybody heard."',
          '"That\'s your problem. Money that big needs a story. A business, a front, something with a receipt."',
          '"Get your books clean and I\'ll tell you who\'s asking about you."',
        ],
      },
      {
        t: 'Balance the books',
        need: { clean: 25000 },
        d: 'Have $25,000 in clean cash on hand.',
        chk: () => S.clean >= 25000,
      },
      {
        t: 'A front',
        need: { own: 'laundry' },
        d: "Own Jeret's Laundry on Fifth Street. Nothing explains money like quarters.",
        chk: () => !!S.props.laundry,
      },
      {
        t: 'Rumor mill',
        need: { talk: 'teal', sell: ['any', 10], in: 'rumor' },
        d: 'Ask Teal for a rumor, then sell 10 product in that district while the tip is hot.',
        chk: () => stt('frenzySold') - (S.flags.a2frenzy0 || 0) >= 10,
        onStart: () => {
          S.flags.a2frenzy0 = stt('frenzySold');
        },
      },
      {
        t: "Somebody's asking",
        need: { talk: 'teal' },
        d: 'Teal has news. Go see him.',
        talk: 'teal',
        lines: [
          "Teal doesn't smile this time.",
          '"A woman came in yesterday. Nice suit, cheap shoes. Ordered water. Asked about you by name."',
          '"Agent Hollis. Federal. She\'s putting a task force together, and she already knows things she shouldn\'t."',
          '"Somebody close to you is talking."',
        ],
      },
    ],
  },
  {
    t: 'The Task Force',
    intro: 'Agent Hollis has a corkboard with your picture in the middle of it.',
    prod: '',
    steps: [
      {
        t: 'Lay low',
        need: 'manual',
        d: 'End 3 days with heat under 20.',
        chk: () => stt('coolDays') - (S.flags.a2cool0 || 0) >= 3,
        onStart: () => {
          S.flags.a2cool0 = stt('coolDays');
        },
      },
      {
        t: 'Low profile, high thread count',
        need: 'manual',
        d: 'Take a spa day at the Paloma Resort on Bayside Island (ferry from the Harbor pier).',
        chk: () => stt('spaDays') >= 1,
      },
      {
        t: 'Find the leak',
        need: { talk: 'dutch' },
        d: 'Dutch at the Chop Shop in the Rail Yards hears everything that rolls through. Ask him.',
        talk: 'dutch',
        lines: [
          'Dutch keeps cutting. Sparks fly between you.',
          '"Your guy Benny. Little Benny, drives for you. He\'s been riding around in a Fed\'s back seat."',
          "\"I'm not saying what you should do. I'm saying I'd want to know.\"",
        ],
      },
      {
        t: 'The rat',
        need: { talk: 'dutch', choose: 'benny' },
        d: "Deal with Benny. He's waiting behind the Chop Shop.",
        talk: 'dutch',
        fn: (done) => ratChoice(done),
      },
      {
        t: 'Word on the boardwalk',
        need: { talk: 'teal' },
        d: "Tell Teal it's handled.",
        talk: 'teal',
        lines: [
          '"It\'s handled? Good. Don\'t tell me how."',
          "\"Different problem. There's a kid running the boardwalk now. Calls himself Junior. Says he's Nicky Snorlax's nephew.\"",
          '"Moose runs fights at The Pit in the Rail Yards. Moose knows everybody Junior\'s hurt."',
        ],
      },
    ],
  },
  {
    t: 'The Boardwalk',
    intro: 'Neon, saltwater, and a kid with a famous uncle.',
    prod: '',
    steps: [
      {
        t: 'Moose',
        need: { talk: 'moose' },
        d: 'Find Moose at The Pit in the Rail Yards after 9pm.',
        talk: 'moose',
        when: () => hr() >= 21 || hr() < 3,
        notNow: '"Fights are at night, man. Nine o\'clock."',
        lines: [
          "Moose is six and a half feet of tattoos, and he's eating a cup of yogurt.",
          '"Junior sends his boys to collect from every stand on the Boardwalk. Bait shack, the arcade, even Teal."',
          '"You want the Boardwalk to listen to you? Win here first. People bet on winners."',
        ],
      },
      {
        t: 'Make a name',
        need: { win: ['pit', 3] },
        d: 'Win 3 fights at The Pit (after 9pm).',
        chk: () => stt('pitWins') - (S.flags.a2pit0 || 0) >= 3,
        onStart: () => {
          S.flags.a2pit0 = stt('pitWins');
        },
      },
      {
        t: 'Boardwalk business',
        need: { sell: ['any', 20], in: 'board' },
        d: 'Sell 20 product on the Boardwalk.',
        chk: () => sIn('soldIn', 'board') - (S.flags.a2board0 || 0) >= 20,
        onStart: () => {
          S.flags.a2board0 = sIn('soldIn', 'board');
        },
      },
      {
        t: 'Junior',
        need: { talk: 'moose', win: ['fight', 1] },
        d: 'Junior is waiting for you at The Pit after 9pm. Moose set it up.',
        talk: 'moose',
        when: () => hr() >= 21 || hr() < 3,
        notNow: '"Junior only shows up after dark."',
        fn: (done) => juniorFight(done),
      },
    ],
  },
  {
    t: 'Across the Bay',
    intro: "Nicky Snorlax's real money isn't on the street. It's on a boat.",
    prod: '',
    steps: [
      {
        t: 'Follow the money',
        need: { talk: 'teal' },
        d: 'Teal has a lead.',
        talk: 'teal',
        lines: [
          '"Junior was the loud part. The quiet part is on Bayside Island."',
          '"Snorlax parks his money with the yacht club crowd. Investors. Golden Coast Resorts."',
          '"Get in that room. Dress like you belong there."',
        ],
      },
      {
        t: 'Members only',
        need: { drip: 10, visit: 'yacht' },
        d: 'Get seated at the Yacht Club on Bayside Island. They want 10+ drip.',
        chk: () => !!S.flags.yachtIn,
      },
      {
        t: 'Island clientele',
        need: { sell: ['any', 8], in: 'bay' },
        d: 'Sell 8 product on Bayside Island.',
        chk: () => sIn('soldIn', 'bay') >= 8,
      },
      {
        t: 'Wings',
        need: { talk: 'rook' },
        d: 'Rook at Hangar 3 on the Mesa Airfield wants to talk.',
        talk: 'rook',
        fn: (done) => rookFirst(done),
      },
      {
        t: 'Paper trail',
        need: { clean: 100000 },
        d: 'Have $100,000 in clean cash on hand.',
        chk: () => S.clean >= 100000,
      },
    ],
  },
  {
    t: 'Family Ties',
    intro: 'A big house. Your side of the bed is still made.',
    prod: '',
    steps: [
      {
        t: 'The talk',
        need: { talk: 'jenn' },
        d: "Jenn wants to talk. She\u2063's at home.",
        talk: 'jenn',
        lines: [
          'Jenn is sitting at the kitchen table with a cup of coffee that went cold an hour ago.',
          '"Nathan asked me if you still live here."',
          '"I said yes. Then I checked your closet to be sure."',
          '"Put the phone down. Sit."',
        ],
      },
      {
        t: 'Make time for home',
        need: 'manual',
        d: "Do 3 family outings (talk to Jenn for today's plan).",
        chk: () => stt('famOutings') - (S.flags.a2fam0 || 0) >= 3,
        onStart: () => {
          S.flags.a2fam0 = stt('famOutings');
        },
      },
      {
        t: 'The championship',
        need: { talk: 'nathan' },
        d: "Nathan's championship game is Saturday, 9am to 2pm. Be home and talk to him.",
        talk: 'nathan',
        when: () => (S.day - 1) % 7 === 5 && hr() >= 9 && hr() < 14,
        notNow: '"The game\'s Saturday morning! You promised."',
        lines: [
          'Bottom of the sixth. Two outs. Nathan steps up with a bat bigger than his arm.',
          'He looks for you in the stands. You stand up so he can see you.',
          'Line drive over the shortstop. He rounds first screaming.',
          '"DAD\u2061! DID YOU SEE IT?"',
        ],
        rw: () => {
          loveUp(15);
          return 'Family bond +15.';
        },
      },
      {
        t: 'Sunset',
        need: 'manual',
        d: 'Take Jenn on a sunset cruise from the Yacht Club (5pm to 9pm).',
        chk: () => stt('cruises') >= 1,
      },
    ],
  },
  {
    t: 'Glory',
    intro: 'Nicky Snorlax has heard of you now.',
    prod: '',
    steps: [
      {
        t: 'The invitation',
        need: { talk: 'teal' },
        d: 'Teal has a message for you.',
        talk: 'teal',
        lines: [
          'Teal slides a cocktail napkin across the bar. Gold ink, perfect handwriting.',
          '<i>"Dinner. Tonight. Paloma Resort. Just the two of us. N.S."</i>',
          '"He doesn\'t get up for anybody," Teal says. "He\'s getting up for you. Think about that."',
        ],
      },
      {
        t: 'The sit-down',
        need: { talk: 'snorlax', choose: 'ending' },
        d: 'Meet Nicky Snorlax at the Paloma Resort on Bayside Island, 8pm to 1am. Decide how this ends.',
        talk: 'snorlax',
        when: () => hr() >= 20 || hr() < 1,
        notNow: 'The maitre d\' checks his book. "Mr. Snorlax dines at eight."',
        fn: (done) => sitDown(done),
      },
    ],
  },
];
const OLD_STEPS = [
  ['Plant your seeds', 'Patience', 'Sell 3 bags', 'Do a board job', 'Big Mo'],
  ['Tools of the trade', 'Gone fishing', 'Wash it', 'Off the street', "Mo's connect"],
  ['Meet Dre', 'Vacant lot', 'Meet the Fence', 'Corner of the Flats', 'Dock pass'],
  ['Port authority', 'Deep water', 'Night shipment', 'Clean books', 'The trail'],
  ['The ranger', 'River run', 'Hidden clearing', 'Sharpen up', 'An invitation'],
  ['Dress the part', 'Victoria', 'High society', 'Kingpin'],
  ['Tell Jenn', 'Be there', 'Moving day'],
];
// product unlocks by story position [chapter, step]: unlocked once you're at or past it
const UNL = {
  glue: [1, 1],
  coca: [2, 3],
  white: [2, 3],
  poppy: [3, 3],
  tar: [3, 3],
  blue: [4, 4],
  violet: [5, 2],
  pink: [5, 5],
};
const unl = (k) => {
  const u = UNL[k];
  if (!u) return true;
  return S.story.ch > u[0] || (S.story.ch === u[0] && S.story.st >= u[1]);
};
const hardOpen = () => HKEYS.filter(unl);
const curStep = () => {
  const c = STORY[S.story.ch];
  return c ? c.steps[S.story.st] : null;
};
function storyAdvance() {
  const c = STORY[S.story.ch];
  if (!c) return;
  const step = c.steps[S.story.st];
  const r = step.rw ? step.rw() : '';
  S.story.st++;
  toast(`STORY · ${step.t} done.${r ? ' ' + r : ''}`, 'good');
  if (S.story.st >= c.steps.length) {
    S.story.ch++;
    S.story.st = 0;
    S.cred += 3;
    S.clean += 250 * S.story.ch;
    giveKey(1);
    const nx = STORY[S.story.ch];
    celebrate({
      kind: 'ch',
      kicker: `CHAPTER ${S.story.ch} COMPLETE`,
      title: c.t,
      col: '#ff6fd8',
      cols: ['#ff6fd8', '#ffd56a', '#4ad6ff'],
      listHead: 'PAYOUT',
      list: [`${fmt(250 * S.story.ch)} clean`, '3 Cred', '1 crate key'],
      next: nx
        ? `Next: Chapter ${S.story.ch + 1} · ${nx.t}${nx.prod ? `. New product: ${nx.prod}` : nx.perk ? `. ${nx.perk}` : ''}`
        : 'The city is yours.',
      dur: 10000,
      sound: 'rare',
    });
    csWant(S.story.ch >= STORY.length ? 'end' : 'ch' + S.story.ch);
    const n = STORY[S.story.ch];
    if (n) setTimeout(() => toast(`Chapter ${S.story.ch + 1}: ${n.t}. ${n.intro}`, 'lvl'), 900);
    else setTimeout(() => toast('You went from the gutter to glory. The city is yours.', 'lvl'), 900);
  }
  const ns = curStep();
  if (ns && ns.onStart) ns.onStart();
}
function storyCheck() {
  const s = curStep();
  if (s && !s.talk && s.chk && s.chk()) storyAdvance();
}
