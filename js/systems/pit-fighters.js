'use strict';
// ---------- THE PIT: ten named fighters ----------
// Every rung of the Pit ladder is a person with a face. Five are headliners with their own
// fighting style and a signature move that gets called out when it starts.
// A fighter's look can carry fight-only extras in `fx` (read by js/art/fighter.js):
//   bare (no shirt), gloves (colour), band (headband colour), scar, tooth (gold).
const PIT_STYLES = {
  // rank 2: slow and enormous. Everything he throws hurts and leaves him open.
  pit_lou: {
    label: 'BIG LOU',
    build: 'bruiser',
    guard: 0.7,
    gap: 1.15,
    hp: 1.25,
    taunt: 0.15,
    kd: 2,
    moves: [
      M('wrecking ball', [['O', 0.9, 20, 1.6]]),
      M('shoulder check', [['C', 0.85, 22, 1.6]]),
      M('big slap', [['L', 0.62, 13, 1.1]]),
      M('big slap', [['R', 0.62, 13, 1.1]]),
      M(
        'Lou-nar Eclipse',
        [
          ['O', 0.8, 16, 0],
          ['O', 0.55, 16, 0],
          ['C', 0.7, 24, 2.0],
        ],
        { sig: 1 },
      ),
    ],
  },
  // rank 4: a real boxer. Fast hands, short openings.
  pit_knuckles: {
    label: 'KNUCKLES KOWALSKI',
    build: 'boxer',
    guard: 0.7,
    gap: 0.85,
    hp: 1.05,
    taunt: 0.06,
    kd: 2,
    moves: [
      M('one-two', [
        ['J', 0.42, 8, 0],
        ['R', 0.36, 14, 1.1],
      ]),
      M('body hook', [['L', 0.48, 14, 1.0]]),
      M('uppercut', [['U', 0.55, 21, 1.5]], { star: 1 }),
      M(
        'feint',
        [
          ['L', 0.36, 0, 0],
          ['R', 0.38, 15, 1.1],
        ],
        { feint: 1 },
      ),
      M(
        'The Typewriter',
        [
          ['J', 0.42, 7, 0],
          ['J', 0.26, 7, 0],
          ['J', 0.26, 7, 0],
          ['R', 0.4, 16, 1.6],
        ],
        { sig: 1 },
      ),
    ],
  },
  // rank 6: all power and all ego. Shows off a lot, which is your chance.
  pit_hector: {
    label: 'HECTOR "THE HAMMER"',
    build: 'swinger',
    guard: 0.5,
    gap: 1.0,
    hp: 1.2,
    taunt: 0.32,
    kd: 2,
    moves: [
      M('hammer hook', [['L', 0.55, 17, 1.2]]),
      M('hammer hook', [['R', 0.55, 17, 1.2]]),
      M('rising hammer', [['U', 0.6, 22, 1.5]], { star: 1 }),
      M(
        'Hammer Time',
        [
          ['O', 0.5, 0, 0],
          ['O', 0.62, 28, 1.9],
        ],
        { feint: 1, sig: 1 },
      ),
    ],
  },
  // rank 8: nobody gets past her twice. Wide arms, then the uppercut.
  pit_mama: {
    label: 'MAMA BEAR',
    build: 'bruiser',
    guard: 0.78,
    gap: 0.95,
    hp: 1.3,
    taunt: 0.12,
    kd: 2,
    moves: [
      M('swat', [['L', 0.5, 15, 1.0]]),
      M('swat', [['R', 0.5, 15, 1.0]]),
      M('wooden spoon', [
        ['J', 0.4, 9, 0],
        ['J', 0.32, 9, 1.0],
      ]),
      M('lights out', [['O', 0.7, 22, 1.5]]),
      M(
        'Bear Hug',
        [
          ['H', 0.6, 14, 0],
          ['H', 0.45, 14, 0],
          ['U', 0.5, 23, 1.8],
        ],
        { sig: 1, star: 1 },
      ),
    ],
  },
  // rank 10: runs the door, runs the Pit. A bit of everything, and three knockdowns.
  pit_moose: {
    label: 'MOOSE',
    build: 'nicky',
    guard: 0.8,
    gap: 0.9,
    hp: 1.5,
    taunt: 0.14,
    kd: 3,
    moves: [
      M('door slam', [['L', 0.5, 17, 1.1]]),
      M('door slam', [['R', 0.5, 17, 1.1]]),
      M('last call', [['O', 0.7, 23, 1.5]]),
      M('clipboard', [['H', 0.5, 8, 1.2]], { blind: 1.4 }),
      M('bounce', [['U', 0.58, 24, 1.5]], { star: 1 }),
      M(
        'Stampede',
        [
          ['C', 0.72, 22, 0],
          ['C', 0.5, 22, 1.9],
        ],
        { sig: 1 },
      ),
    ],
  },
};
Object.assign(PO_STYLES, PIT_STYLES);
const PL = (skin, hair, style, top, o = {}) => ({
  skin,
  hair,
  style,
  top,
  ts: 'tee',
  pants: '#2a2a3a',
  shoes: '#1a1418',
  ...o,
});
const PIT_CARD = [
  {
    name: 'Skinny Pete',
    nick: 'The Opening Act',
    style: 'swinger',
    look: PL('#e8b890', '#c8a060', 'mohawk', '#5a8a4a', { id: 'pit0' }),
    line: '"I been practicing on the heavy bag. The bag is winning."',
  },
  {
    name: 'Big Lou',
    nick: 'The Wrecking Ball',
    style: 'pit_lou',
    head: true,
    sig: 'Lou-nar Eclipse',
    look: PL('#c98a6a', '#1a1210', 'buzz', '#c8a030', { id: 'pit1', beard: 'full', fx: { band: '#c8a030' } }),
    line: '"Stand still. This goes quicker if you stand still."',
  },
  {
    name: 'The Mailman',
    nick: 'Always Delivers',
    style: 'boxer',
    look: PL('#8a5a3a', '#1a1210', 'short', '#3a5a9a', {
      id: 'pit2',
      hat: 'cap',
      hatc: '#3a5a9a',
      beard: 'mustache',
    }),
    line: '"Got a package for you. Signature required."',
  },
  {
    name: 'Knuckles Kowalski',
    nick: 'Pride of the Docks',
    style: 'pit_knuckles',
    head: true,
    sig: 'The Typewriter',
    look: PL('#f0c8a0', '#b84a2a', 'slick', '#2a4a9a', {
      id: 'pit3',
      beard: 'stubble',
      fx: { bare: true, gloves: '#2a5ac8', scar: true },
    }),
    line: '"Forty fights. Lost two. Both of them to my mother."',
  },
  {
    name: 'Iron Ike',
    nick: 'The Anvil',
    style: 'bruiser',
    look: PL('#5e3a24', '#1a1210', 'buzz', '#6a6a72', { id: 'pit4', beard: 'goatee' }),
    line: '"Hit me. Go on. Everybody gets one."',
  },
  {
    name: 'Hector "The Hammer"',
    nick: 'Loves the Crowd',
    style: 'pit_hector',
    head: true,
    sig: 'Hammer Time',
    look: PL('#c98a6a', '#1a1210', 'ponytail', '#c03a3a', {
      id: 'pit5',
      beard: 'goatee',
      acc: 'chain',
      fx: { bare: true, band: '#c03a3a', tooth: true },
    }),
    line: '"You hear that? They are chanting my name. Mostly."',
  },
  {
    name: 'Twin Turbo',
    nick: 'Fights Dirty, Twice',
    style: 'dirty',
    look: PL('#e0a982', '#e8d060', 'mohawk', '#8a3aa8', { id: 'pit6', fx: { band: '#3ad0c8' } }),
    line: '"My brother is the nice one. He is not here."',
  },
  {
    name: 'Mama Bear',
    nick: 'Den Mother',
    style: 'pit_mama',
    head: true,
    sig: 'Bear Hug',
    look: PL('#8a5a3a', '#3a2a22', 'bun', '#a84a6a', { id: 'pit7', fx: { gloves: '#e8a0b8' } }),
    line: '"I raised five boys. You are not even the worst thing I have dealt with today."',
  },
  {
    name: 'The Reverend',
    nick: 'Says Grace First',
    style: 'boxer',
    look: PL('#5e3a24', '#d8d8d8', 'short', '#1a1a22', {
      id: 'pit8',
      ts: 'jacket',
      inner: '#f3ead8',
      beard: 'full',
    }),
    line: '"Bow your head, son. I find it helps with what comes next."',
  },
  {
    name: 'Moose',
    nick: 'Runs the Door',
    style: 'pit_moose',
    head: true,
    sig: 'Stampede',
    look: PL('#e8b890', '#6a3a1a', 'buzz', '#1a1a22', {
      id: 'pit9',
      beard: 'full',
      acc: 'chain',
      fx: { scar: true },
    }),
    line: 'Moose puts the clipboard down. "Nobody is left on the list but me."',
  },
];
// the ladder's names come from the card now
PIT.splice(0, PIT.length, ...PIT_CARD.map((c) => c.name));
const pitCard = (r) => PIT_CARD[Math.min(r, PIT_CARD.length - 1)];
