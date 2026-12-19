'use strict';
// ---------- FAMILY LIFE: home moments with choices, and what they do to the family bond ----------
// S.fl = { warn, warnDay, knows, away, left, next, pend, seen, flags, lies, conf, nightsOut, busted, last, found }
// The family bond (S.home.love, 0 to 100) is the only meter. Under FL_BOND_CONFRONT Jenn waits up to talk;
// at FL_BOND_LEAVE or lower, after her\u2063 three warnings (FL_WARN), she\u2063 takes Nathan to her\u2063 mom's.
const FL_BOND_CONFRONT = 25,
  FL_BOND_LEAVE = 5,
  FL_BOND_BACK = 24;
const flAway = () => !!(S && S.fl && S.fl.away && S.day < S.fl.away);
// What Jenn notices on her\u2063 own (nights out, heat, a stash in the house, a bust) wears the bond down:
// half a point of bond for each point, and half of that again once she\u2063 knows what you do.
const flStrain = (n) => loveUp((-n / 2) * (S.fl.knows ? 0.5 : 1));
const flHeld = () => PRODUCT_IDS.reduce((a, id) => a + countItem(id), 0);
const flHomeStash = () =>
  S.flags.movedIn
    ? (S.chests.mansion || []).reduce((a, s) => a + (s && PRODUCT_IDS.includes(s.id) ? s.n : 0), 0)
    : 0;
// Player-skill check for lying to Jenn. Each lie makes the next one harder.
const flLieOdds = () => clamp(0.4 + lvl('player') * 0.05 - (S.fl.lies || 0) * 0.05, 0.1, 0.9);
function flLie(ok, bad) {
  const F = S.fl;
  F.lies = (F.lies || 0) + 1;
  addKarma(-1);
  if (rnd() < flLieOdds()) {
    loveUp(8);
    return `<p>${ok}</p><p class="k">She\u2063 buys it. Family bond up. Lies are getting harder to keep straight.</p>`;
  }
  loveUp(-12);
  return `<p>${bad}</p><p class="k">She\u2063 doesn't buy it. Family bond down.</p>`;
}
function flTruth() {
  const F = S.fl,
    first = !F.knows;
  F.knows = true;
  loveUp(first ? 5 : 8);
  addKarma(2);
  const k = S.karma || 0;
  return `<p>${
    first
      ? k >= 10
        ? 'She\u2063 sits quietly. "I knew. I need to know when this is going to stop."'
        : k <= -10
          ? 'She\u2063 sits on the bed. "I figured. I really wanted to be wrong."'
          : '"Please. No more stories. If something happens, tell me."'
      : '"I wish you\'d told me sooner. But thank you."'
  }</p><p class="k">${first ? 'Jenn knows now. Family bond up, and what she\u2063 notices on her\u2063 own hurts it half as much from here on.' : 'Family bond up.'}</p>`;
}
const LIE_FX = () => [
  [`Lie · ${Math.round(flLieOdds() * 100)}% she\u2063 buys it`, 'wa'],
  ['Path: ruthless', 'dn'],
];
const TRUTH_FX = () =>
  S.fl.knows
    ? [
        ['Bond +8', 'up'],
        ['Path: good', 'up'],
      ]
    : [
        ['She\u2063 knows from now on', 'wa'],
        ['Bond +5', 'up'],
        ['Path: good', 'up'],
      ];
const flMoney = (n) => {
  if (S.dirty >= n) S.dirty -= n;
  else return pay(n);
  return true;
};
// Each moment: kind 'home' (plays next time you walk in) or 'timed' (texted in the morning, plays at that hour
// wherever you are). Choices return the result text.
const FL_EVENTS = [
  {
    id: 'play',
    kind: 'timed',
    at: 18.75,
    intro: ['Nathan', 'my play is at 7!! im the TREE!!!!'],
    title: "Nathan's school play",
    text: () =>
      `<p>The play starts in fifteen minutes. Nathan's been practicing his tree pose in the hallway all week.</p><p class="k">Rico just texted: a buyer at the Rail Yards wants ${fmt(flDeal())} worth, tonight only.</p>`,
    ch: [
      {
        fx: [
          ['Bond +10', 'up'],
          ['Path: good', 'up'],
          ['2 hrs', 'wa'],
        ],
        l: 'Go to the play (2 hrs)',
        f: () => {
          S.min += 120;
          loveUp(10);
          addKarma(1);
          return '<p>Nathan spots you in the crowd and waves both branches.</p><p class="k">Family bond way up.</p>';
        },
      },
      {
        fx: () => [
          [`+${fmt(flDeal())}`, 'up'],
          ['Bond −8', 'dn'],
          ['He remembers', 'dn'],
        ],
        l: () => `Take the deal (${fmt(flDeal())} dirty)`,
        f: () => {
          S.dirty += flDeal();
          loveUp(-8);
          S.fl.flags.missedPlay = true;
          return `<p>The deal goes clean. Jenn texts you a video of Nathan bowing. He's looking at the empty seat next to her\u2062.</p><p class="k">+${fmt(flDeal())} dirty. Family bond down. He'll remember this.</p>`;
        },
      },
      {
        fx: [
          ['Bond +8', 'up'],
          ['Half the cash', 'wa'],
          ['25% it goes bad', 'dn'],
        ],
        l: 'Send a crew member to the deal',
        req: () => (S.crew || []).length > 0,
        f: () => {
          S.min += 120;
          loveUp(8);
          const half = Math.round(flDeal() / 2);
          if (rnd() < 0.25) {
            S.heat = clamp(S.heat + 12, 0, 100);
            return `<p>You make the play. Your guy at the Rail Yards gets spooked by a patrol car and dumps the bag.</p><p class="k">Family bond up. No money, heat +12.</p>`;
          }
          S.dirty += half;
          return `<p>You make the play, and your crew handles the Rail Yards. Your cut comes in by text during the curtain call.</p><p class="k">Family bond up, +${fmt(half)} dirty (crew keeps half).</p>`;
        },
      },
    ],
    miss: () => {
      loveUp(-10);
      S.fl.flags.missedPlay = true;
      return 'You missed Nathan\'s play. Jenn: "He kept asking where you were."';
    },
  },
  {
    id: 'laundry',
    kind: 'home',
    cond: () => S.dirty >= 1500,
    title: 'Jenn did the laundry',
    text: () => `<p>Jenn holds up a roll of bills. "I found two grand in your jeans."</p>`,
    ch: [
      {
        fx: LIE_FX,
        l: '"Poker winnings at the Tidewater"',
        f: () =>
          flLie(
            '"You won? Alright, Mr. Lucky. Nathan needs cleats."',
            '"Since when do you play poker?" She\u2063 sets the money down.',
          ),
      },
      { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
      {
        fx: [
          ['−$2,000', 'dn'],
          ['Bond +5', 'up'],
        ],
        l: 'Give it to her\u2062 for the house ($2,000)',
        f: () => {
          S.dirty -= Math.min(S.dirty, 2000);
          loveUp(5);
          return '<p>"Fix the dryer, get Nathan his cleats." Jenn takes it. "Where\'d you get this?"</p><p class="k">Family bond up.</p>';
        },
      },
    ],
  },
  {
    id: 'fight',
    kind: 'home',
    title: 'Nathan got in a fight',
    text: () =>
      '<p>Nathan has a scraped cheek. Jenn: "Some kid said you deal drugs. Nathan pushed him. The school called."</p>',
    ch: [
      {
        fx: [
          ['Bond +3', 'up'],
          ['Path: good', 'up'],
        ],
        l: 'Tell him fighting is never the answer',
        f: () => {
          loveUp(3);
          addKarma(1);
          return '<p>You sit with him until bedtime. "You don\'t have to fight people for me."</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['Path: ruthless', 'dn'],
          ["Jenn won't like it", 'wa'],
        ],
        l: 'Teach him to throw a real punch',
        f: () => {
          addKarma(-1);
          return '<p>Ten minutes in the backyard and Nathan has a decent jab. Jenn watches from the window with her\u2063 arms crossed.</p><p class="k">Nathan loves it. Jenn does not.</p>';
        },
      },
      {
        fx: [
          ['Path: ruthless', 'dn'],
          ['Heat +6', 'dn'],
          ['Bond −3', 'dn'],
        ],
        l: "Pay the other kid's dad a visit",
        f: () => {
          addKarma(-3);
          S.heat = clamp(S.heat + 6, 0, 100);
          loveUp(-3);
          S.fl.flags.scaredDad = true;
          return '<p>You find the dad washing his truck. You hold the hose for him while you talk. Nobody at that school says anything about Nathan\'s dad\u2061 again.</p><p class="k">Your path leans ruthless, heat +6. Jenn hears about it. Family bond down.</p>';
        },
      },
    ],
  },
  {
    id: 'cops',
    kind: 'home',
    cond: () => S.heat >= BAL.heatAt.family,
    title: 'Cops on the street',
    text: () =>
      '<p>Jenn meets you at the door. "Two detectives came by. Mrs. Alvarez said they had your picture."</p>',
    ch: [
      {
        fx: LIE_FX,
        l: '"Must be about the car I sold"',
        f: () =>
          flLie(
            '"Well, sort it out. I don\'t want them coming back."',
            '"You sold that Civic two years ago." She\u2063 locks the door.',
          ),
      },
      { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
      {
        fx: [
          ['Bond +3', 'up'],
          ['3 dinners at home', 'wa'],
        ],
        l: 'Promise to lay low for a while',
        f: () => {
          loveUp(3);
          S.fl.flags.layLow = S.day + 3;
          return '<p>"Just be here for dinner the next three nights, okay?"</p><p class="k">Family bond up a little. Eat dinner at home for the next 3 nights or you lose double that.</p>';
        },
      },
    ],
  },
  {
    id: 'bday',
    kind: 'timed',
    at: 17,
    intro: ['Nathan', 'ITS MOMS\u2063 BIRTHDAY. made a card. do u have her\u2063 present'],
    title: "Jenn's birthday",
    text: () => "<p>Nathan won't let Jenn see the card until you're there.</p>",
    ch: [
      {
        fx: [
          ['−$300', 'dn'],
          ['Bond +10', 'up'],
          ['2 hrs', 'wa'],
        ],
        l: "Dinner at Teal's Tavern ($300)",
        req: () => S.dirty + S.clean >= 300,
        f: () => {
          flMoney(300);
          S.min += 120;
          loveUp(10);
          return '<p>Teal brings over a slice of cake. "Happy birthday. I found a candle and everything." Nathan leads the singing.</p><p class="k">Family bond way up.</p>';
        },
      },
      {
        fx: [
          ['−$1,500', 'dn'],
          ['Bond +8', 'up'],
        ],
        l: 'A diamond necklace ($1,500)',
        req: () => S.dirty + S.clean >= 1500,
        f: () => {
          flMoney(1500);
          loveUp(8);
          return '<p>Jenn opens the box. "It\'s beautiful. Seriously, though. How much was this?"</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['Bond +7', 'up'],
          ['1 hr', 'wa'],
        ],
        l: 'Something homemade with Nathan',
        f: () => {
          S.min += 60;
          loveUp(7);
          return '<p>You and Nathan make pancakes. He tries to spell MOM\u2063 with the batter.</p><p class="k">Family bond up.</p>';
        },
      },
    ],
    miss: () => {
      loveUp(-12);
      return 'Nathan gives Jenn his card without you.';
    },
  },
  {
    id: 'teacher',
    kind: 'timed',
    at: 15.5,
    intro: ['Jenn', "School meeting at 4. Nathan's having trouble with math. Can you make it?"],
    title: 'Parent-teacher conference',
    text: () =>
      "<p>The conference is in half an hour. Mrs. Okafor says Nathan is bright but won't do his math homework.</p>",
    ch: [
      {
        fx: [
          ['Bond +6', 'up'],
          ['1 hr', 'wa'],
        ],
        l: 'Go (1 hr)',
        f: () => {
          S.min += 60;
          loveUp(6);
          return '<p>You squeeze into a tiny chair. Nathan holds your hand on the way out.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['−$400', 'dn'],
          ['Bond +4', 'up'],
        ],
        l: 'Hire him a tutor ($400)',
        req: () => S.dirty + S.clean >= 400,
        f: () => {
          flMoney(400);
          loveUp(4);
          S.fl.flags.tutor = true;
          return '<p>A college kid named Priya starts Tuesdays. By the next week Nathan is explaining fractions to you.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [['Bond −5', 'dn']],
        l: "Skip it, you're busy",
        f: () => {
          loveUp(-5);
          return '<p>Jenn leaves Nathan\'s worksheet on your pillow.</p><p class="k">Family bond down.</p>';
        },
      },
    ],
    miss: () => {
      loveUp(-5);
      return 'You missed the parent-teacher conference.';
    },
  },
  {
    id: 'car',
    kind: 'home',
    cond: () => S.heat >= 30 || S.day > 20,
    title: 'A car outside',
    text: () => '<p>"That gray car\'s been there two nights. Have you noticed?"</p>',
    ch: [
      {
        fx: [
          ['Cop or lookout, 50/50', 'wa'],
          ['Energy −15', 'dn'],
        ],
        l: 'Go knock on the window',
        f: () => {
          S.energy = Math.max(0, S.energy - 15);
          if (rnd() < 0.5) {
            S.heat = clamp(S.heat + 10, 0, 100);
            return '<p>The window comes down. A badge comes out. "Evening. Just sitting here. Free country." You walk back inside slowly.</p><p class="k">It was a cop. Heat +10.</p>';
          }
          addKarma(-1);
          return '<p>The kid behind the wheel is one of Nicky Snorlax\'s lookouts. He leaves after you explain things to him. He won\'t be back.</p><p class="k">Handled. Energy -15.</p>';
        },
      },
      {
        fx: [['Bond −4', 'dn']],
        l: 'Tell Jenn to keep the doors locked',
        f: () => {
          loveUp(-4);
          return '<p>"Why? What\'s going on?" Jenn locks the door.</p><p class="k">Family bond down.</p>';
        },
      },
      {
        fx: [['Bond −2', 'dn']],
        l: '"It\'s probably nothing"',
        f: () => {
          loveUp(-2);
          return '<p>The car\'s gone by morning. Jenn checks again before leaving.</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'baggie',
    kind: 'home',
    cond: () => flHeld() > 0,
    title: 'Nathan found something',
    text: () => '<p>Nathan holds up a bag from your jacket. "What\'s this?"</p>',
    ch: [
      {
        fx: [
          ['Path: ruthless', 'dn'],
          ['35% Jenn hears', 'wa'],
        ],
        l: '"That\'s Daddy\u2061\'s medicine"',
        f: () => {
          addKarma(-2);
          const caught = rnd() < 0.35;
          if (caught) loveUp(-5);
          return `<p>He hands it back and runs off. ${caught ? 'Jenn is standing in the doorway.' : ''}</p><p class="k">Your path leans ruthless.${caught ? ' Family bond down.' : ''}</p>`;
        },
      },
      {
        fx: [
          ['Path: good', 'up'],
          ['Bond −2', 'dn'],
        ],
        l: "Sit him down and tell him it's bad stuff",
        f: () => {
          addKarma(2);
          loveUp(-2);
          return '<p>You tell him not to touch it and throw it away. He tells Jenn at dinner.</p><p class="k">Your path leans good. Family bond down a little.</p>';
        },
      },
      {
        fx: [
          ['−1 bag', 'dn'],
          ['Path: good', 'up'],
        ],
        l: 'Flush it (lose 1 bag)',
        f: () => {
          const id = PRODUCT_IDS.find((i) => countItem(i) > 0);
          if (id) removeItem(id, 1);
          addKarma(1);
          return '<p>You dispose of the bag while Nathan watches.</p><p class="k">One bag gone. Your path leans good.</p>';
        },
      },
    ],
  },
  {
    id: 'date',
    kind: 'timed',
    at: 19.5,
    intro: ['Jenn', "Mom's got Nathan tonight. Want to do something? 8?"],
    title: 'Date night',
    text: () => '<p>"So what\'s the plan?" Jenn grabs her\u2063 earrings.</p>',
    ch: [
      {
        fx: [
          ['−$200', 'dn'],
          ['Bond +10', 'up'],
        ],
        l: 'Dinner on the Boardwalk ($200, 2 hrs)',
        req: () => S.dirty + S.clean >= 200,
        f: () => {
          flMoney(200);
          S.min += 120;
          loveUp(10);
          return '<p>Shrimp and the Ferris wheel. Jenn steals half your fries.</p><p class="k">Family bond way up.</p>';
        },
      },
      {
        fx: [['Bond +5', 'up']],
        l: 'Movie on the couch (1.5 hrs)',
        f: () => {
          S.min += 90;
          loveUp(5);
          return '<p>She\u2063 falls asleep on you twenty minutes into the movie.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [['Bond −8', 'dn']],
        l: '"Sorry, work. Can we do this tomorrow?"',
        f: () => {
          loveUp(-8);
          return '<p>"Okay. I\'ll take these off, then."</p><p class="k">Family bond down.</p>';
        },
      },
    ],
    miss: () => {
      loveUp(-8);
      return 'You stood Jenn up for date night.';
    },
  },
  {
    id: 'news',
    kind: 'home',
    title: 'The evening news',
    text: () =>
      '<p>The news reports a shooting on Fifth Street. Nathan looks up. "Dad\u2061, don\'t you work there?"</p>',
    ch: [
      {
        fx: LIE_FX,
        l: '"Nope, I work at the docks"',
        f: () =>
          flLie('Nathan goes back to his cereal. Jenn changes the channel.', 'Jenn turns up the volume.'),
      },
      {
        fx: [['He believes you', 'wa']],
        l: '"I stay far away from that stuff"',
        f: () => {
          addKarma((S.karma || 0) >= 0 ? 1 : -1);
          return '<p>"Good. You gotta come to my game Saturday."</p><p class="k">Nathan believes you.</p>';
        },
      },
      {
        fx: [['Bond −2', 'dn']],
        l: 'Change the channel',
        f: () => {
          loveUp(-2);
          return '<p>Nathan watches cartoons. Jenn keeps looking at you.</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'rent',
    kind: 'home',
    cond: () => !S.flags.movedIn,
    title: 'Rent is short',
    text: () => '<p>"We\'re six hundred short on rent. I can ask about another shift."</p>',
    ch: [
      {
        fx: [
          ['−$600 clean', 'dn'],
          ['Bond +6', 'up'],
        ],
        l: 'Cover it with clean money ($600)',
        req: () => S.clean >= 600,
        f: () => {
          S.clean -= 600;
          loveUp(6);
          return '<p>You transfer the money. "It\'s covered." Jenn relaxes.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['−$600 dirty', 'dn'],
          ['She\u2063 wonders', 'wa'],
        ],
        l: 'Hand her\u2062 cash ($600 dirty)',
        req: () => S.dirty >= 600,
        f: () => {
          S.dirty -= 600;
          return '<p>She\u2063 takes the money. "All cash again?"</p><p class="k">Rent is covered. She\u2063 wonders where it came from.</p>';
        },
      },
      {
        fx: [['Bond −4', 'dn']],
        l: 'Let her\u2062 pick up the shifts',
        f: () => {
          loveUp(-4);
          return '<p>Jenn picks up double shifts. She\u2063\'s asleep on the couch when you get home.</p><p class="k">Family bond down.</p>';
        },
      },
    ],
  },
  {
    id: 'derby',
    kind: 'home',
    title: 'The pier derby',
    text: () => '<p>"Dad\u2061! There\'s a fishing contest for kids! Can you teach me?"</p>',
    ch: [
      {
        fx: [
          ['Bond +8', 'up'],
          ['Angler XP', 'up'],
          ['2 hrs', 'wa'],
        ],
        l: 'Coach him (needs Angler 3, 2 hrs)',
        req: () => lvl('fish') >= 3,
        f: () => {
          S.min += 120;
          loveUp(8);
          gainXP('fish', 30);
          return '<p>Nathan takes second place. He insists the fish was a shark.</p><p class="k">Family bond way up. +30 Angler XP.</p>';
        },
      },
      {
        fx: [
          ['−$250', 'dn'],
          ['Bond +5', 'up'],
        ],
        l: 'Buy him a good rod ($250)',
        req: () => S.dirty + S.clean >= 250,
        f: () => {
          flMoney(250);
          loveUp(5);
          return '<p>He hooks the backyard fence four times. Gets it on the fifth.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [['Bond −3', 'dn']],
        l: '"Maybe next year, buddy"',
        f: () => {
          loveUp(-3);
          return '<p>Nathan folds the flyer and puts it away.</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'watch',
    kind: 'home',
    title: 'Neighborhood watch',
    text: () =>
      '<p>"Mrs. Alvarez is starting a neighborhood watch. First meeting\'s tonight at her place."</p>',
    ch: [
      {
        fx: [
          ['Heat −5', 'up'],
          ['Bond +2', 'up'],
          ['1 hr', 'wa'],
        ],
        l: 'Go to the meeting (1 hr)',
        f: () => {
          S.min += 60;
          S.heat = clamp(S.heat - 5, 0, 100);
          loveUp(2);
          return '<p>You eat three of Mrs. Alvarez\'s cookies and volunteer for Thursday patrols. Nobody suspects the guy\u2061 who brought folding chairs.</p><p class="k">Heat -5, family bond up a little.</p>';
        },
      },
      {
        fx: [['Bond −2', 'dn']],
        l: 'Skip it',
        f: () => {
          loveUp(-2);
          return '<p>Jenn comes home with a clipboard. "They asked about you."</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'missedplay',
    kind: 'home',
    cond: () => S.fl.flags.missedPlay,
    title: 'Nathan wants to talk',
    text: () => '<p>"Billy\'s dad came to practice again. Can you come next time?"</p>',
    ch: [
      {
        fx: [
          ['Bond +4', 'up'],
          ['Keep it this time', 'wa'],
        ],
        l: 'Promise to be at the next one',
        f: () => {
          S.fl.flags.missedPlay = false;
          S.fl.flags.promise = true;
          loveUp(4);
          return '<p>"Pinky promise?" Pinky promise.</p><p class="k">Family bond up. Don\'t break this one.</p>';
        },
      },
      {
        fx: [['Bond −4', 'dn']],
        l: '"I work hard so you can have stuff"',
        f: () => {
          S.fl.flags.missedPlay = false;
          loveUp(-4);
          return '<p>"I know. I just want you there."</p><p class="k">Family bond down.</p>';
        },
      },
    ],
  },
];
const flDeal = () => 300 + 200 * rankIdx();
const FL_CONFRONT = {
  id: 'confront',
  title: 'Jenn is waiting up',
  text: () => {
    const why = [];
    if (S.heat >= BAL.heatAt.family) why.push('cops asking around the neighborhood');
    if (S.fl.nightsOut >= 2) why.push("all the nights you didn't come home");
    if (flHomeStash()) why.push('the smell in the closet');
    if (S.fl.busted) why.push('the call from the county jail');
    return `<p>Every light is off except the kitchen. Jenn is at the table with a cold cup of tea. "We need to talk. ${why.length ? 'About ' + why.join(', and ') + '.' : 'About whatever is going on with you.'}"</p><p class="k">If the bond runs out, she\u2063 takes Nathan to her\u2063 mom's.</p>`;
  },
  ch: [
    {
      fx: LIE_FX,
      l: 'Lie your way out of it',
      f: () =>
        flLie(
          '"Okay. I\'m sorry. I\'ve been worried sick." She\u2063 hugs you.',
          '"Stop. Please. Just stop lying to me." She\u2063 goes to bed. You take the couch.',
        ),
    },
    { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
    {
      fx: [
        ['Bond +5', 'up'],
        ['No product at home', 'wa'],
      ],
      l: 'Swear to keep it out of the house',
      f: () => {
        S.fl.flags.pledge = true;
        loveUp(5);
        return '<p>"I don\'t care what else happens. Nothing comes into this house."</p><p class="k">Family bond up. Keep product out of the home stash, or she\u2063\'ll find out.</p>';
      },
    },
  ],
};
const FL_WHO = {
  play: 'nathan',
  bday: 'nathan',
  baggie: 'nathan',
  news: 'nathan',
  derby: 'nathan',
  missedplay: 'nathan',
};
const flLook = (who) => (who === 'nathan' ? NATHAN : JENN);
const flName = (who) => (who === 'nathan' ? 'Nathan' : 'Jenn');
// A moment plays as a story scene at home, or as a phone chat when it started with a text.
function flPlay(ev, done) {
  const who = FL_WHO[ev.id] || 'jenn',
    chat = ev.kind === 'timed';
  const meter = () => ({ label: 'Family bond', v: S.home.love });
  const choices = ev.ch.map((c) => ({
    l: typeof c.l === 'function' ? c.l() : c.l,
    fx: typeof c.fx === 'function' ? c.fx() : c.fx,
    dis: !!(c.req && !c.req()),
    f: () => {
      lockModal = false;
      S.fl.seen[ev.id] = (S.fl.seen[ev.id] || 0) + 1;
      const r = c.f();
      sfx('level');
      talk({
        style: 'scene',
        look: flLook(who),
        name: flName(who),
        tag: 'AT HOME',
        title: ev.title,
        text: r,
        meter: meter(),
        choices: [
          {
            l: 'Okay',
            f: () => {
              closeModal();
              flAfter();
              if (done) done();
            },
          },
        ],
      });
    },
  }));
  if (chat)
    talk({
      style: 'chat',
      look: flLook(who),
      name: flName(who),
      sub: who === 'nathan' ? `Kid · bond ${Math.round(S.home.love)}%` : 'Jenn',
      title: ev.title,
      msgs: [
        { time: 'This morning' },
        ...ev.intro[1].split(/(?<=[.!?])\s+/).map((t) => ({ t })),
        { time: clockStr() },
      ],
      text: ev.text(),
      choices,
    });
  else
    talk({
      style: 'scene',
      look: flLook(who),
      name: flName(who),
      tag: ev.id === 'confront' ? 'TONIGHT' : 'AT HOME',
      title: ev.title,
      text: ev.text(),
      meter: meter(),
      choices,
    });
  lockModal = true;
}
// Pick the next moment: unseen first, conditions met, not the same one twice in a row.
function flPick() {
  const F = S.fl;
  const ok = FL_EVENTS.filter((e) => e.id !== F.last && (!e.cond || e.cond()));
  if (!ok.length) return null;
  const min = Math.min(...ok.map((e) => F.seen[e.id] || 0));
  const fresh = ok.filter((e) => (F.seen[e.id] || 0) === min);
  return pick(fresh.some((e) => e.id === 'missedplay') ? fresh.filter((e) => e.id === 'missedplay') : fresh);
}
function flSchedule() {
  const F = S.fl;
  if (flAway() || F.pend || S.day < F.next || !S.flags.metFamily) return;
  const ev = flPick();
  F.next = S.day + 2 + Math.floor(rnd() * 3);
  if (!ev) return;
  F.last = ev.id;
  if (ev.kind === 'timed') {
    F.pend = { id: ev.id, day: S.day, at: ev.at };
    setTimeout(() => sms(ev.intro[0], ev.intro[1]), 2600);
  } else F.pend = { id: ev.id, until: S.day + 2, home: true };
}
onNight((where) => flNight(where), 10);
// Called overnight from endDay.
function flNight(where) {
  const F = S.fl;
  if (!S.flags.metFamily) return;
  const home = where === homeScene();
  if (flAway()) {
    // nothing grows while they're gone
  } else {
    // Nights away only count once there is a bed for you at home (the house on the hill). Before that
    // you are expected to sleep elsewhere, and what Jenn notices is whether you came to dinner.
    const bedAtHome = !!(INTERIORS[homeScene()] && INTERIORS[homeScene()].bed);
    if (home) F.nightsOut = 0;
    else if (where !== 'jail' && bedAtHome) {
      F.nightsOut = (F.nightsOut || 0) + 1;
      flStrain(4 + F.nightsOut);
    } else if (!bedAtHome) {
      F.nightsOut = 0;
      if (!H_dinner()) flStrain(BAL.missedDinner);
    }
    if (S.heat > BAL.heatAt.family) flStrain(Math.round((S.heat - BAL.heatAt.family) / 10));
    const st = flHomeStash();
    if (st) flStrain(F.flags.pledge ? 25 : 6);
    if (st && F.flags.pledge) {
      F.flags.pledge = false;
      F.found = true;
    }
    if (F.flags.layLow) {
      if (!H_dinner() && S.day <= F.flags.layLow) {
        loveUp(-6);
        F.flags.layLow = 0;
      } else if (S.day >= F.flags.layLow) F.flags.layLow = 0;
    }
  }
  // a timed moment you never showed up for
  if (F.pend && !F.pend.home && F.pend.day < S.day + 1) {
    const ev = FL_EVENTS.find((e) => e.id === F.pend.id);
    F.pend = null;
    if (ev && ev.miss) {
      const m = ev.miss();
      setTimeout(() => toast(m, 'bad'), 2200);
    }
  }
  if (F.pend && F.pend.home && S.day + 1 > F.pend.until) F.pend = null;
}
const H_dinner = () => S.home.dinner === S.day;
onMorning(() => flMorning(), 210);
// Morning: they come back, she leaves, or a moment is queued.
function flMorning() {
  const F = S.fl;
  if (!S.flags.metFamily) return;
  if (F.away && S.day >= F.away) {
    F.away = 0;
    S.home.love = Math.max(S.home.love, FL_BOND_BACK);
    F.conf = S.day;
    setTimeout(
      () =>
        openModal(
          "They're back",
          '<p>Jenn\'s car is in the driveway. Nathan runs up and hugs you. "We\'re back," Jenn says. "Let\'s not do this again."</p><p class="k">The bond is still thin. One more slip and she\u2063\'ll go again.</p>',
          [closeBtn],
        ),
      1800,
    );
    return;
  }
  if (!flAway() && S.home.love <= FL_BOND_LEAVE && flWarn(true)) {
    F.away = S.day + 3;
    F.warn = 0;
    F.left = (F.left || 0) + 1;
    F.pend = null;
    addKarma(-1);
    if (famOut()) famSendHome();
    setTimeout(
      () =>
        openModal(
          "Jenn took Nathan to her\u2063 mom's",
          `<p>There's a note on the counter in Jenn's handwriting.</p><p style="font-size:18px">"We're at my mom's. Nathan thinks it's a vacation. He packed his glove in case you come. Don't call for a few days."</p><p class="k">The house is empty until Day ${F.away}. ${F.left > 1 ? `This is time number ${F.left}.` : ''}</p>`,
          [closeBtn],
        ),
      1800,
    );
    return;
  }
  if (F.found) {
    F.found = false;
    setTimeout(
      () =>
        openModal(
          'She\u2063 found it',
          '<p>Jenn is holding a bag from the closet. "You swore on Nathan." She\u2063 sets it on the counter and waits.</p><p class="k">You broke your promise. Family bond way down.</p>',
          [closeBtn],
        ),
      1800,
    );
  }
  flWarn();
  flSchedule();
}
function flAfter() {
  const F = S.fl;
  if (S.home.love <= FL_BOND_LEAVE && !flAway() && (F.warn || 0) >= 3)
    toast("Jenn has had enough. She\u2063's packing a bag.", 'bad');
  else flWarn();
}
// Walking into the house.
function flHome() {
  const F = S.fl;
  if (!S.flags.metFamily || modalOpen) return;
  if (flAway()) {
    setTimeout(
      () => toast(`The house is quiet. Jenn and Nathan are at her\u2063 mom's until Day ${F.away}.`, 'bad'),
      500,
    );
    return;
  }
  if (S.home.love < FL_BOND_CONFRONT && S.day - (F.conf || -99) >= 4 && hr() >= 17) {
    F.conf = S.day;
    return setTimeout(() => flPlay(FL_CONFRONT), 600);
  }
  if (F.pend && F.pend.home) {
    const ev = FL_EVENTS.find((e) => e.id === F.pend.id);
    F.pend = null;
    if (ev && (!ev.cond || ev.cond())) setTimeout(() => flPlay(ev), 600);
  }
}
onTick(() => flTick(), 100);
// Every tick: a timed moment whose hour has come.
function flTick() {
  const F = S && S.fl;
  if (!F || !F.pend || F.pend.home || modalOpen || lockModal || F.pend.day !== S.day || hr() < F.pend.at)
    return;
  if (CS) return;
  const ev = FL_EVENTS.find((e) => e.id === F.pend.id);
  F.pend = null;
  if (ev) flPlay(ev);
}
function flBusted() {
  if (!S.fl || !S.flags.metFamily) return;
  S.fl.busted = true;
  flStrain(8);
}

// ---- Fair warning ----
// Jenn does not leave out of nowhere. As the bond drops she says so, one step at a time, and each
// step is said once per slide: a casual text, real frustration, then a serious one. The steps come at
// least FL_WARN_GAP days apart, and she only leaves that long after the serious one, so there is always
// time to turn it around. S.fl.warn is the last step said (0 to 3);
// it drops again as things improve, so the same lines can come back if you slide a second time.
// [bond at or under which it is said, the text, toast colour]
const FL_WARN_GAP = 6;
const flWarnWaited = () => !S.fl.warnDay || S.day - S.fl.warnDay >= FL_WARN_GAP;
const FL_WARN = [
  [30, '"Hey, you coming home tonight?"', ''],
  [20, '"Nathan asked if he should wait up."', 'bad'],
  [10, '"I can\'t keep doing this on my own."', 'bad'],
];
// Says the next line that is due. Returns true only when every warning was given and the last one was
// FL_WARN_GAP days ago or more, which is what lets the leaving go ahead.
function flWarn(leaving) {
  const F = S.fl;
  if (!S.flags.metFamily || flAway()) return false;
  const b = S.home.love;
  let w = F.warn || 0;
  // things got better: forget the steps that no longer apply
  while (w > 0 && b > FL_WARN[w - 1][0] + 8) w--;
  // one step at a time, days apart
  if (w < FL_WARN.length && b <= FL_WARN[w][0] && flWarnWaited()) {
    const [, line, cls] = FL_WARN[w];
    w++;
    F.warn = w;
    F.warnDay = S.day;
    sms('Jenn', line, cls);
    return false;
  }
  F.warn = w;
  return !!leaving && w >= FL_WARN.length && flWarnWaited();
}

// ---- Old saves ----
// One bond meter, one family, one rested state. Called from fromSave() on the raw save, before it is
// merged over newState().
//  - Suspicion (fl.sus, 0 to 100) folds into the bond: bond = love - 0.3 x suspicion, but never under the
//    level that matches how far along her warnings were, so nobody is closer to being left than before.
//  - Jess and Mia are gone: S.family is dropped (support owed is forgiven), Mia's Drawing leaves the
//    backpack, every chest and the trinket slots, and a pending promise to Mia is cancelled.
//  - "Well rested" (restedFor) becomes the one rested state (rest).
function migrateHome(saved) {
  if (!saved) return;
  const F = saved.fl;
  if (F && typeof F.sus === 'number') {
    const H = saved.home || (saved.home = {});
    const love = typeof H.love === 'number' ? H.love : 40,
      r = F.sus / 85,
      floor = r < 0.45 ? 31 : r < 0.65 ? 21 : r < 0.85 ? 11 : FL_BOND_LEAVE + 1;
    H.love = clamp(Math.max(love - 0.3 * F.sus, floor), 0, 100);
    delete F.sus;
  }
  if (saved.family) delete saved.family;
  const drop = (arr) =>
    (arr || []).forEach((x, i) => {
      if (x && x.id === 'drawing') arr[i] = null;
    });
  drop(saved.inv);
  for (const k in saved.chests || {}) drop(saved.chests[k]);
  if (Array.isArray(saved.trink)) saved.trink = saved.trink.map((t) => (t === 'drawing' ? null : t));
  const P = saved.prom;
  if (P) {
    if (P.cur && P.cur.id === 'mia') P.cur = null;
    if (P.lastId === 'mia') delete P.lastId;
    if (P.mem) delete P.mem.mia;
    delete P.kept;
    delete P.broken;
  }
  if (saved.restedFor !== undefined) {
    if (saved.restedFor && saved.restedFor === saved.day && !(saved.rest && saved.rest.day === saved.day))
      saved.rest = { day: saved.day, k: 'good' };
    delete saved.restedFor;
  }
}
