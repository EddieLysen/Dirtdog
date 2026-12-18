'use strict';
// ---------- FAMILY LIFE: home moments with choices, and what Jenn suspects ----------
// S.fl = { sus, knows, away, left, next, pend, seen, flags, lies, conf, dinnerDay, homeDay, busted }
const FL_SUS_CONFRONT = 50,
  FL_SUS_LEAVE = 85;
const flAway = () => !!(S && S.fl && S.fl.away && S.day < S.fl.away);
const flSus = (n) => {
  const F = S.fl;
  if (n > 0 && F.knows) n = Math.ceil(n / 2);
  F.sus = clamp(F.sus + n, 0, 100);
};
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
    flSus(-15);
    return `<p>${ok}</p><p class="k">She\u2063 buys it. Suspicion down. Lies are getting harder to keep straight.</p>`;
  }
  flSus(15);
  loveUp(-5);
  return `<p>${bad}</p><p class="k">She\u2063 doesn't buy it. Suspicion up, family bond down.</p>`;
}
function flTruth() {
  const F = S.fl,
    first = !F.knows;
  F.knows = true;
  F.sus = clamp(F.sus - 35, 0, 100);
  loveUp(first ? -10 : -3);
  addKarma(2);
  const k = S.karma || 0;
  return `<p>${
    first
      ? k >= 10
        ? 'She\u2063 is quiet for a long time. "I knew. I do the laundry. Is there a day this stops? Not a speech. A day."'
        : k <= -10
          ? 'She\u2063 sits on the edge of the bed. "I knew. I was hoping to be wrong for once." She\u2063 sleeps facing the wall.'
          : 'She\u2063 cries a little, then gets angry, then just tired. "No more lies. If you\'re in it, I need to know when it gets bad."'
      : '"Thank you for telling me. I hate it. But thank you."'
  }</p><p class="k">${first ? 'Jenn knows now. Suspicion drops and rises half as fast from here on, but the bond takes a hit.' : 'Suspicion down.'}</p>`;
}
const LIE_FX = () => [
  [`Lie · ${Math.round(flLieOdds() * 100)}% she\u2063 buys it`, 'wa'],
  ['Karma −1', 'dn'],
];
const TRUTH_FX = () =>
  S.fl.knows
    ? [
        ['Suspicion −35', 'up'],
        ['Bond −3', 'dn'],
        ['Karma +2', 'up'],
      ]
    : [
        ['She\u2063 knows from now on', 'wa'],
        ['Bond −10', 'dn'],
        ['Suspicion −35', 'up'],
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
    intro: ['Nathan', 'My play is tonight at 7!! I am the TREE. Mom\u2063 says you better come'],
    title: "Nathan's school play",
    text: () =>
      `<p>The play starts in fifteen minutes. Nathan's been practicing his tree pose in the hallway all week.</p><p class="k">Rico just texted: a buyer at the Rail Yards wants ${fmt(flDeal())} worth, tonight only.</p>`,
    ch: [
      {
        fx: [
          ['Bond +10', 'up'],
          ['Karma +1', 'up'],
          ['2 hrs', 'wa'],
        ],
        l: 'Go to the play (2 hrs)',
        f: () => {
          S.min += 120;
          loveUp(10);
          addKarma(1);
          return '<p>Nathan stands perfectly still for the whole second act. When the lights come up he finds you in the crowd and waves with both branches.</p><p class="k">Family bond way up.</p>';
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
      return 'You missed Nathan\'s play. Jenn: "He watched the door."';
    },
  },
  {
    id: 'laundry',
    kind: 'home',
    cond: () => S.dirty >= 1500,
    title: 'Jenn did the laundry',
    text: () =>
      `<p>Jenn is standing by the washer holding a roll of bills with a rubber band around it. "This was in your jeans. It's two thousand dollars."</p>`,
    ch: [
      {
        fx: LIE_FX,
        l: '"Poker winnings at the Tidewater"',
        f: () =>
          flLie(
            'She\u2063 raises an eyebrow, then laughs. "You? Fine. Buy Nathan new cleats with it."',
            '"You don\'t play poker. You don\'t even like cards." She\u2063 puts the money on the dryer and walks out.',
          ),
      },
      { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
      {
        fx: [
          ['−$2,000', 'dn'],
          ['Bond +8', 'up'],
          ['Suspicion +6', 'dn'],
        ],
        l: 'Give it to her\u2062 for the house ($2,000)',
        f: () => {
          S.dirty -= Math.min(S.dirty, 2000);
          loveUp(8);
          flSus(6);
          return '<p>"For the house. Fix the dryer, get Nathan\'s cleats." She\u2063 takes it slowly. "Where is this coming from?"</p><p class="k">Family bond up, but she\u2063\'s wondering. Suspicion up a little.</p>';
        },
      },
    ],
  },
  {
    id: 'fight',
    kind: 'home',
    title: 'Nathan got in a fight',
    text: () =>
      '<p>Nathan has a scraped cheek and won\'t look at you. Jenn: "The school called. A kid said his dad\u2061 is a drug dealer. Nathan pushed him off the monkey bars."</p>',
    ch: [
      {
        fx: [
          ['Bond +3', 'up'],
          ['Karma +1', 'up'],
        ],
        l: 'Tell him fighting is never the answer',
        f: () => {
          loveUp(3);
          addKarma(1);
          return '<p>You sit on his bed and talk for a long time. He asks if what the kid said is true. You tell him to go to sleep.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['Bond +2', 'up'],
          ['Karma −1', 'dn'],
          ['Suspicion +4', 'dn'],
        ],
        l: 'Teach him to throw a real punch',
        f: () => {
          loveUp(2);
          addKarma(-1);
          flSus(4);
          return '<p>Ten minutes in the backyard and Nathan has a decent jab. Jenn watches from the window with her\u2063 arms crossed.</p><p class="k">Nathan loves it. Jenn does not. Suspicion up a little.</p>';
        },
      },
      {
        fx: [
          ['Karma −3', 'dn'],
          ['Heat +6', 'dn'],
          ['Suspicion +6', 'dn'],
        ],
        l: "Pay the other kid's dad a visit",
        f: () => {
          addKarma(-3);
          S.heat = clamp(S.heat + 6, 0, 100);
          flSus(6);
          S.fl.flags.scaredDad = true;
          return '<p>You find the dad washing his truck. You hold the hose for him while you talk. Nobody at that school says anything about Nathan\'s dad\u2061 again.</p><p class="k">Karma down, heat +6. Jenn hears about it. Suspicion up.</p>';
        },
      },
    ],
  },
  {
    id: 'cops',
    kind: 'home',
    cond: () => S.heat >= 40,
    title: 'Cops on the street',
    text: () =>
      '<p>Jenn meets you at the door. "Two detectives were knocking on doors today. Mrs. Alvarez said they showed her a picture. Of you."</p>',
    ch: [
      {
        fx: LIE_FX,
        l: '"Must be about the car I sold"',
        f: () =>
          flLie(
            '"The Civic? Ugh. Call them and sort it out, okay?"',
            '"You sold that car two years ago." She\u2063 locks the front door and checks it twice.',
          ),
      },
      { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
      {
        fx: [
          ['Suspicion −6', 'up'],
          ['3 dinners at home', 'wa'],
        ],
        l: 'Promise to lay low for a while',
        f: () => {
          flSus(-6);
          S.fl.flags.layLow = S.day + 3;
          return '<p>"Three nights home for dinner. In a row. Then I\'ll believe you."</p><p class="k">Suspicion down a little. Eat dinner at home the next 3 nights or it comes back double.</p>';
        },
      },
    ],
  },
  {
    id: 'bday',
    kind: 'timed',
    at: 17,
    intro: ['Nathan', 'dont forget its MOMS\u2063 BIRTHDAY. i made a card. you have to get the present'],
    title: "Jenn's birthday",
    text: () => "<p>It's Jenn's birthday. Nathan has been guarding his card all day.</p>",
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
          return '<p>Teal sends over a slice of cake with a candle in it. Nathan sings louder than the whole bar.</p><p class="k">Family bond way up.</p>';
        },
      },
      {
        fx: [
          ['−$1,500', 'dn'],
          ['Bond +12', 'up'],
          ['Suspicion +8', 'dn'],
        ],
        l: 'A diamond necklace ($1,500)',
        req: () => S.dirty + S.clean >= 1500,
        f: () => {
          flMoney(1500);
          loveUp(12);
          flSus(8);
          return '<p>She\u2063 opens the box and goes very still. "This is real. How did you afford this?" She\u2063 wears it anyway.</p><p class="k">Family bond way up. Suspicion up.</p>';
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
          return '<p>You and Nathan make breakfast for dinner. The pancakes say "MOM\u2063" if you squint.</p><p class="k">Family bond up.</p>';
        },
      },
    ],
    miss: () => {
      loveUp(-12);
      return "You forgot Jenn's birthday. Nathan gave her\u2062 his card alone.";
    },
  },
  {
    id: 'teacher',
    kind: 'timed',
    at: 15.5,
    intro: ['Jenn', "Parent-teacher thing at 4 today. Nathan's struggling in math. Can you come?"],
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
          return '<p>You sit in a chair made for a seven-year-old and nod a lot. On the way out Nathan holds your hand without being asked.</p><p class="k">Family bond up.</p>';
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
          return '<p>Jenn goes alone. She\u2063 leaves the math worksheet on your pillow.</p><p class="k">Family bond down.</p>';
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
    text: () =>
      '<p>"That gray sedan has been parked across the street two nights now," Jenn says. "Nobody gets out."</p>',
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
        fx: [['Suspicion +8', 'dn']],
        l: 'Tell Jenn to keep the doors locked',
        f: () => {
          flSus(8);
          return '<p>"Why would I need to lock the doors?" She\u2063 locks them anyway, and checks them twice.</p><p class="k">Suspicion up.</p>';
        },
      },
      {
        fx: [['Suspicion +3', 'dn']],
        l: '"It\'s probably nothing"',
        f: () => {
          flSus(3);
          return '<p>The car is gone in the morning. Jenn keeps glancing at the spot where it was.</p><p class="k">Suspicion up a little.</p>';
        },
      },
    ],
  },
  {
    id: 'baggie',
    kind: 'home',
    cond: () => flHeld() > 0,
    title: 'Nathan found something',
    text: () =>
      '<p>Nathan holds up one of your bags from your jacket pocket. "Is this candy? It smells weird."</p>',
    ch: [
      {
        fx: [
          ['Karma −2', 'dn'],
          ['35% Jenn hears', 'wa'],
        ],
        l: '"That\'s Daddy\u2061\'s medicine"',
        f: () => {
          addKarma(-2);
          const caught = rnd() < 0.35;
          if (caught) flSus(10);
          return `<p>He hands it back and runs off. ${caught ? 'Jenn was in the doorway. She\u2063 heard.' : ''}</p><p class="k">Karma down.${caught ? ' Suspicion up.' : ''}</p>`;
        },
      },
      {
        fx: [
          ['Karma +2', 'up'],
          ['Bond +3', 'up'],
          ['Suspicion +10', 'dn'],
        ],
        l: "Sit him down and tell him it's bad stuff",
        f: () => {
          addKarma(2);
          loveUp(3);
          flSus(10);
          return "<p>You tell him it's dangerous and he should never touch it, and that's why it's going in the trash. He tells Jenn everything at dinner.</p><p class=\"k\">Karma up. Family bond up. Suspicion up.</p>";
        },
      },
      {
        fx: [
          ['−1 bag', 'dn'],
          ['Karma +1', 'up'],
        ],
        l: 'Flush it (lose 1 bag)',
        f: () => {
          const id = PRODUCT_IDS.find((i) => countItem(i) > 0);
          if (id) removeItem(id, 1);
          addKarma(1);
          return '<p>It goes down the toilet while Nathan watches, amazed. "Whoa." You keep your jacket on a hook out of reach after that.</p><p class="k">One bag gone. Karma up.</p>';
        },
      },
    ],
  },
  {
    id: 'date',
    kind: 'timed',
    at: 19.5,
    intro: ['Jenn', 'Mom can watch Nathan tonight. Date night? You and me. 8pm.'],
    title: 'Date night',
    text: () => '<p>Jenn is putting on earrings. "So? Where are you taking me?"</p>',
    ch: [
      {
        fx: [
          ['−$200', 'dn'],
          ['Bond +8', 'up'],
          ['Suspicion −5', 'up'],
        ],
        l: 'Dinner on the Boardwalk ($200, 2 hrs)',
        req: () => S.dirty + S.clean >= 200,
        f: () => {
          flMoney(200);
          S.min += 120;
          loveUp(8);
          flSus(-5);
          return '<p>Fried shrimp, the Ferris wheel, and she\u2063 laughs at all your jokes, even the bad one twice.</p><p class="k">Family bond up. Suspicion down a little.</p>';
        },
      },
      {
        fx: [['Bond +5', 'up']],
        l: 'Movie on the couch (1.5 hrs)',
        f: () => {
          S.min += 90;
          loveUp(5);
          return '<p>She\u2063 falls asleep twenty minutes in with her\u2063 feet on you. You watch the whole thing anyway.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['Bond −6', 'dn'],
          ['Suspicion +4', 'dn'],
        ],
        l: '"Work\'s calling, rain check"',
        f: () => {
          loveUp(-6);
          flSus(4);
          return '<p>"Work. Sure." She\u2063 takes the earrings off.</p><p class="k">Family bond down. Suspicion up.</p>';
        },
      },
    ],
    miss: () => {
      loveUp(-6);
      flSus(4);
      return 'You stood Jenn up for date night.';
    },
  },
  {
    id: 'news',
    kind: 'home',
    title: 'The evening news',
    text: () =>
      '<p>The TV is on. "...another shooting on Fifth Street, police say gang related..." Nathan looks up from his cereal. "Dad\u2061, isn\'t that where you work?"</p>',
    ch: [
      {
        fx: LIE_FX,
        l: '"Nope, I work at the docks"',
        f: () =>
          flLie(
            'Nathan goes back to his cereal. Jenn changes the channel.',
            'Jenn looks at you over his head and turns the volume up one notch.',
          ),
      },
      {
        fx: [['He believes you', 'wa']],
        l: '"I stay far away from that stuff"',
        f: () => {
          addKarma((S.karma || 0) >= 0 ? 1 : -1);
          return '<p>"Good," says Nathan, very seriously. "Because I need you to come to my game Saturday."</p><p class="k">Nathan believes you. Do you?</p>';
        },
      },
      {
        fx: [['Suspicion +3', 'dn']],
        l: 'Change the channel',
        f: () => {
          flSus(3);
          return '<p>Cartoons. Nathan forgets. Jenn doesn\'t.</p><p class="k">Suspicion up a little.</p>';
        },
      },
    ],
  },
  {
    id: 'rent',
    kind: 'home',
    cond: () => !S.flags.movedIn,
    title: 'Rent is short',
    text: () =>
      '<p>Jenn has the bills spread on the kitchen table. "We\'re $600 short on rent again. I can pick up extra shifts."</p>',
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
          return '<p>You transfer it from the account. She\u2063 exhales for what feels like the first time in a month.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [
          ['−$600 dirty', 'dn'],
          ['Bond +4', 'up'],
          ['Suspicion +8', 'dn'],
        ],
        l: 'Hand her\u2062 cash ($600 dirty)',
        req: () => S.dirty >= 600,
        f: () => {
          S.dirty -= 600;
          loveUp(4);
          flSus(8);
          return '<p>Six hundred in twenties, a little damp. She\u2063 counts it twice. "Why is it always cash with you?"</p><p class="k">Family bond up. Suspicion up.</p>';
        },
      },
      {
        fx: [['Bond −4', 'dn']],
        l: 'Let her\u2062 pick up the shifts',
        f: () => {
          loveUp(-4);
          return '<p>She\u2063 works doubles all week. You see her\u2062 mostly asleep on the couch in scrubs.</p><p class="k">Family bond down.</p>';
        },
      },
    ],
  },
  {
    id: 'mia',
    kind: 'home',
    cond: () => S.family && S.family.rel >= 50,
    title: 'About Mia',
    text: () =>
      '<p>Jenn: "I\'ve been thinking. Nathan should know his sister. What if Mia came for a weekend? I can call Jess."</p>',
    ch: [
      {
        fx: [
          ['Bond +5', 'up'],
          ['Jess trusts you more', 'up'],
          ['Karma +1', 'up'],
        ],
        l: '"Yeah. Let\'s do it."',
        f: () => {
          S.family.rel = Math.min(100, S.family.rel + 10);
          loveUp(5);
          addKarma(1);
          return '<p>Mia comes Saturday. She and Nathan build a blanket fort the size of the living room and refuse to leave it. Jess picks her up Sunday and actually says thanks.</p><p class="k">Family bond up. Jess trusts you more.</p>';
        },
      },
      {
        fx: [['Bond −2', 'dn']],
        l: '"Not yet. It\'s complicated."',
        f: () => {
          loveUp(-2);
          return '<p>"It\'s always complicated." She\u2063 lets it go. For now.</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'derby',
    kind: 'home',
    title: 'The pier derby',
    text: () =>
      '<p>Nathan has a flyer. "Kids\' fishing derby at Sterling\'s pier! First prize is a trophy THIS big. Can you teach me?"</p>',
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
          return '<p>Nathan takes second place with a fish he insists is a baby shark. He sleeps with the ribbon.</p><p class="k">Family bond way up. +30 Angler XP.</p>';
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
          return '<p>He practices casting in the backyard until dark and hooks the fence four times.</p><p class="k">Family bond up.</p>';
        },
      },
      {
        fx: [['Bond −3', 'dn']],
        l: '"Maybe next year, buddy"',
        f: () => {
          loveUp(-3);
          return '<p>He folds the flyer very small and puts it in his pocket.</p><p class="k">Family bond down a little.</p>';
        },
      },
    ],
  },
  {
    id: 'watch',
    kind: 'home',
    title: 'Neighborhood watch',
    text: () =>
      '<p>"The neighbors started a watch group," Jenn says. "I signed us up. First meeting is tonight at the Alvarezes\'."</p>',
    ch: [
      {
        fx: [
          ['Heat −5', 'up'],
          ['Suspicion −4', 'up'],
          ['1 hr', 'wa'],
        ],
        l: 'Go to the meeting (1 hr)',
        f: () => {
          S.min += 60;
          S.heat = clamp(S.heat - 5, 0, 100);
          flSus(-4);
          return '<p>You eat three of Mrs. Alvarez\'s cookies and volunteer for Thursday patrols. Nobody suspects the guy\u2061 who brought folding chairs.</p><p class="k">Heat -5, suspicion down a little.</p>';
        },
      },
      {
        fx: [['Suspicion +3', 'dn']],
        l: 'Skip it',
        f: () => {
          flSus(3);
          return '<p>Jenn goes alone and comes back with a clipboard and a look.</p><p class="k">Suspicion up a little.</p>';
        },
      },
    ],
  },
  {
    id: 'missedplay',
    kind: 'home',
    cond: () => S.fl.flags.missedPlay,
    title: 'Nathan wants to talk',
    text: () =>
      '<p>Nathan is drawing at the kitchen table. Without looking up: "Billy\'s dad comes to everything. Why don\'t you?"</p>',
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
          return '<p>"I have stuff." He keeps drawing. It is the bleachers. Billy\'s dad is in them, twice.</p><p class="k">Family bond down.</p>';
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
    if (S.heat >= 40) why.push('cops asking around the neighborhood');
    if (S.fl.nightsOut >= 2) why.push("all the nights you didn't come home");
    if (flHomeStash()) why.push('the smell in the closet');
    if (S.fl.busted) why.push('the call from the county jail');
    return `<p>Every light is off except the kitchen. Jenn is at the table with a cold cup of tea. "We need to talk. ${why.length ? 'About ' + why.join(', and ') + '.' : 'About whatever is going on with you.'}"</p><p class="k">If she\u2063 gets to the top, she\u2063 takes Nathan to her\u2063 mom's.</p>`;
  },
  ch: [
    {
      fx: LIE_FX,
      l: 'Lie your way out of it',
      f: () =>
        flLie(
          '"...Okay. Okay. I\'m sorry. I\'ve just been so worried." She\u2063 hugs you. You watch the clock.',
          '"Stop. Just stop. I\'m not stupid." She\u2063 goes to bed. You sleep on the couch.',
        ),
    },
    { fx: TRUTH_FX, l: 'Tell her\u2062 the truth', f: () => flTruth() },
    {
      fx: [
        ['Suspicion −10', 'up'],
        ['No product at home', 'wa'],
      ],
      l: 'Swear to keep it out of the house',
      f: () => {
        S.fl.flags.pledge = true;
        flSus(-10);
        return '<p>"Nothing comes in this house. Nothing. Not in the closet, not in your pockets." You swear on Nathan.</p><p class="k">Suspicion down. Keep product out of the home stash, or she\u2063\'ll find out.</p>';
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
  const meter =
    who === 'jenn' && (S.fl.sus >= 20 || ev.id === 'confront')
      ? { label: S.fl.knows ? 'How worried she\u2063 is' : 'How much she\u2063 suspects', v: S.fl.sus }
      : { label: 'Family bond', v: S.home.love };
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
        meter:
          who === 'jenn'
            ? { label: 'How much she\u2063 suspects', v: S.fl.sus }
            : { label: 'Family bond', v: S.home.love },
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
      meter,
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
// Called overnight from endDay.
function flNight(where) {
  const F = S.fl;
  if (!S.flags.metFamily) return;
  const home = where === homeScene();
  const before = F.sus;
  if (flAway()) {
    // nothing grows while they're gone
  } else {
    // Nights away only count once there is a bed for you at home (the house on the hill). Before that
    // you are expected to sleep elsewhere, and what Jenn notices is whether you came to dinner.
    const bedAtHome = !!(INTERIORS[homeScene()] && INTERIORS[homeScene()].bed);
    if (home) F.nightsOut = 0;
    else if (where !== 'jail' && bedAtHome) {
      F.nightsOut = (F.nightsOut || 0) + 1;
      flSus(4 + F.nightsOut);
    } else if (!bedAtHome) {
      F.nightsOut = 0;
      if (!H_dinner()) flSus(BAL.missedDinner);
    }
    if (S.heat > 40) flSus(Math.round((S.heat - 40) / 10));
    const st = flHomeStash();
    if (st) flSus(F.flags.pledge ? 25 : 6);
    if (st && F.flags.pledge) {
      F.flags.pledge = false;
      F.found = true;
    }
    if (H_dinner()) flSus(-4);
    if (F.flags.layLow) {
      if (!H_dinner() && S.day <= F.flags.layLow) {
        flSus(12);
        F.flags.layLow = 0;
      } else if (S.day >= F.flags.layLow) F.flags.layLow = 0;
    }
    if (F.sus === before) F.sus = Math.max(0, F.sus - 2);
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
// Morning: they come back, she leaves, or a moment is queued.
function flMorning() {
  const F = S.fl;
  if (!S.flags.metFamily) return;
  if (F.away && S.day >= F.away) {
    F.away = 0;
    F.sus = 55;
    F.conf = S.day;
    setTimeout(
      () =>
        openModal(
          "They're back",
          '<p>Jenn\'s car is in the driveway. Nathan runs straight into you. Jenn stays by the car a little longer. "We\'re home. Don\'t make me do that again."</p><p class="k">Suspicion is still high. One more slip and she\u2063\'ll go again.</p>',
          [closeBtn],
        ),
      1800,
    );
    return;
  }
  if (!flAway() && F.sus >= FL_SUS_LEAVE && flWarn(true)) {
    F.away = S.day + 3;
    F.warn = 0;
    F.left = (F.left || 0) + 1;
    F.pend = null;
    loveUp(-10);
    addKarma(-1);
    if (famOut()) famSendHome();
    setTimeout(
      () =>
        openModal(
          "Jenn took Nathan to her\u2063 mom's",
          `<p>There's a note on the counter in Jenn's handwriting.</p><p style="font-size:18px">"We're at my mom's. Nathan thinks it's a vacation. He packed his glove in case you come. Don't call for a few days."</p><p class="k">The house is empty until Day ${F.away}. Family bond down. ${F.left > 1 ? `This is time number ${F.left}.` : ''}</p>`,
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
          '<p>Jenn is holding a bag from the closet. "You swore on Nathan." She\u2063 sets it on the counter and waits.</p><p class="k">You broke your promise. Suspicion way up.</p>',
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
  if (F.sus >= FL_SUS_LEAVE && !flAway() && (F.warn || 0) >= 3)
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
  if (F.sus >= FL_SUS_CONFRONT && S.day - (F.conf || -99) >= 4 && hr() >= 17) {
    F.conf = S.day;
    return setTimeout(() => flPlay(FL_CONFRONT), 600);
  }
  if (F.pend && F.pend.home) {
    const ev = FL_EVENTS.find((e) => e.id === F.pend.id);
    F.pend = null;
    if (ev && (!ev.cond || ev.cond())) setTimeout(() => flPlay(ev), 600);
  }
}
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
  flSus(20);
}

// ---- Fair warning ----
// Jenn does not leave out of nowhere. As suspicion climbs she says so, one step at a time, and each
// step is said once per climb: a casual text, real frustration, then a serious one. She only leaves
// after the serious one has been said on an earlier day. S.fl.warn is the last step said (0 to 3);
// it drops again as things improve, so the same lines can come back if you slide a second time.
const FL_WARN = [
  [0.45, '"You coming home tonight?"', ''],
  [0.65, '"Nathan was asking for you again."', 'bad'],
  [0.85, '"I can\'t keep doing this by myself."', 'bad'],
];
// Says the next line that is due. Returns true only when every warning was already given before
// today, which is what lets the leaving go ahead.
function flWarn(leaving) {
  const F = S.fl;
  if (!S.flags.metFamily || flAway()) return false;
  const r = F.sus / FL_SUS_LEAVE;
  let w = F.warn || 0;
  // things got better: forget the steps that no longer apply
  while (w > 0 && r < FL_WARN[w - 1][0] - 0.15) w--;
  // one step a day at most
  if (w < FL_WARN.length && r >= FL_WARN[w][0] && F.warnDay !== S.day) {
    const [, line, cls] = FL_WARN[w];
    w++;
    F.warn = w;
    F.warnDay = S.day;
    sms('Jenn', line, cls);
    return false;
  }
  F.warn = w;
  return !!leaving && w >= FL_WARN.length && F.warnDay !== S.day;
}
