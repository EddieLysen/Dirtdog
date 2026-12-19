'use strict';
// Teal's Tavern: Last Call side story, co-ownership, event nights.
ITEMS.t_opener = {
  name: "Teal's Bottle Opener",
  type: 'trinket',
  desc: "+10% Hustler XP and drinks at Teal's are free. Equip it in your wardrobe (C).",
  p: 0,
};
TRINKETS.t_opener = {
  name: "Teal's Bottle Opener",
  d: "+10% Hustler XP and drinks at Teal's are free.",
  src: "Side story: Last Call at Teal's",
  rar: 'epic',
};
NEWT.t_opener = {
  name: "Teal's Bottle Opener",
  rar: 'epic',
  d: "+10% Hustler XP and drinks at Teal's are free.",
  fx: { xp_hustle: 0.1 },
};
ITEMS.t_dartcup = {
  name: 'Golden Dart',
  type: 'trinket',
  desc: 'Won at Saturday darts. +5% sale prices. Equip it in your wardrobe (C).',
  p: 0,
};
TRINKETS.t_dartcup = {
  name: 'Golden Dart',
  d: '+5% sale prices.',
  src: "Saturday darts tournament at Teal's",
  rar: 'legendary',
};
NEWT.t_dartcup = { name: 'Golden Dart', rar: 'legendary', d: '+5% sale prices.', fx: { price: 0.05 } };
const LK_VISE = {
  id: 'vise',
  skin: '#d8a880',
  hair: '#2a2a2a',
  style: 'slick',
  top: '#3a3a48',
  ts: 'jacket',
  inner: '#c03a3a',
  pants: '#2a2a3a',
  shoes: '#1a1418',
  acc: 'chain',
};
Object.assign(SIDE, {
  teal: {
    gen: true,
    t: "Last Call at Teal's",
    need: 'Meet Teal (Chapter 8), or visit his tavern after Chapter 5.',
    avail: () => S.story.ch >= 5 && !!(S.visited && S.visited.board),
    rw: "Co-ownership of Teal's (clean income, launders cash), Teal's Bottle Opener",
    steps: [
      {
        t: 'Trouble at the bar',
        need: { talk: 'teal' },
        d: "Teal looks like he hasn't slept. Talk to him at Teal's Tavern.",
        talk: 'teal',
        lines: [
          'Teal counts the register again. "Funny. It was short the first two times as well."',
          '"Vinnie Vise. Dad borrowed from him in \'89. Dad died. Apparently the interest didn\'t."',
          '"Twelve grand by the end of the month or he gets the bar. Great retirement plan."',
          '"Three regulars owe me tabs. Collect those first. I\'m tired of being everybody\'s bank."',
        ],
        onDone: (q) => {
          q.tabs = 0;
        },
      },
      {
        t: 'Collect the tabs',
        need: 'manual',
        d: 'Three deadbeats owe Teal. They drink on the Boardwalk at night (after 8pm). Collect from all three: talk them into it or knock it out of them.',
        talk: 'teal',
        fn: (done) => tabsStep(done),
      },
      {
        t: 'Anniversary party',
        need: { carry: ['bag_glue', 10], harvest: ['fish', 5], talk: 'teal' },
        d: "Teal's turns 35 this week. Teal wants a party that brings people back. Bring him 10 bags of Gutter Glue and 5 fish for the fry.",
        talk: 'teal',
        bring: { id: 'bag_glue', n: 10 },
        bringLine: '"Ten Glue and five fish. It\'s an anniversary party, not a church picnic."',
        fn: (done) => {
          const fc = S.inv.reduce((t, x) => t + (x && x.id.startsWith('fish_') ? x.n : 0), 0);
          if (fc < 5)
            return dialog(
              'Teal',
              ['"Five fish for the fry. I\'m not picky. Have you seen our kitchen?"'],
              0,
              () => {},
            );
          removeItem('bag_glue', 10);
          let left = 5;
          for (const id of [...new Set(fishIds())]) {
            const t = Math.min(left, countItem(id));
            removeItem(id, t);
            left -= t;
            if (!left) break;
          }
          dialog(
            'Teal',
            [
              "The party goes until 3am. Somebody's uncle plays the accordion. Moose dances.",
              '"Four grand. Best night in ten years. I\'m considering paying the electric bill."',
              '"Vise is coming Saturday. Wants to settle it with darts. You\'d think a loan shark could afford a hobby."',
            ],
            0,
            done,
          );
        },
      },
      {
        t: 'Darts with Vinnie Vise',
        need: { talk: 'teal', win: ['darts', 1] },
        d: "Beat Vinnie Vise at darts at Teal's on a Saturday night (8pm to 2am). Score 100 or better in three throws.",
        talk: 'teal',
        when: () => (S.day - 1) % 7 === 5 && (hr() >= 20 || hr() < 2),
        notNow: '"Saturday nights only. Tradition, apparently. God forbid we inconvenience the man."',
        fn: (done) => viseDarts(done),
      },
    ],
  },
});
SKEYS2.push('teal');
function tabsStep(done) {
  const q = sq('teal');
  q.tabs = q.tabs || 0;
  const h = hr();
  if (!(h >= 20 || h < 3))
    return dialog(
      'Teal',
      ['"They\'ll be on the Boardwalk after eight. They\'re very committed to everything but paying me."'],
      0,
      () => {},
    );
  const names = ['Lefty Ray', 'Big Sal', 'The Professor'],
    nm = names[q.tabs];
  dialog(
    nm,
    [
      `${nm} is nursing a beer on the boardwalk rail.`,
      '"Teal sent you? Come on. I was literally gonna pay him tomorrow."',
    ],
    0,
    () => {
      openModal(
        nm,
        `<p style="font-size:18px">${nm} owes Teal $${[300, 800, 1500][q.tabs]}.</p><p class="k">Talk him into it (a timing game, Hustler helps), or make it physical.</p>`,
        [
          {
            l: 'Talk him into it',
            f: () => {
              closeModal();
              lockGame(
                {
                  title: 'Lean on him',
                  text: 'Find the right words. Hustler skill makes it easier.',
                  pins: 2,
                  speed: 1.0,
                  zone: 0.12 + lvl('hustle') * 0.008,
                  misses: 1,
                },
                (ok, ab) => {
                  if (ab) return;
                  if (ok) {
                    addKarma(2);
                    next();
                  } else toast(`${nm} laughs at you. Try again tomorrow night, or try harder.`, 'bad');
                },
              );
            },
          },
          {
            l: 'Make it physical',
            f: () => {
              closeModal();
              fight(
                {
                  name: nm,
                  look: randLook(false),
                  diff: 0.12 + q.tabs * 0.08,
                  leave: true,
                  run: false,
                  line: '"We doing this over two beers and some fries?"',
                },
                (r) => {
                  if (r === 'win') {
                    addKarma(-3);
                    next();
                  }
                },
              );
            },
          },
          { l: 'Not tonight', f: closeModal },
        ],
      );
    },
  );
  function next() {
    q.tabs++;
    toast(`${nm} pays up. Tabs collected: ${q.tabs}/3.`, 'good');
    if (q.tabs >= 3)
      dialog(
        'Teal',
        [
          '"All three? I asked for money, not a miracle."',
          '"Twenty-six hundred. Still short. Before you ask, no, I\'m not selling the jukebox."',
        ],
        0,
        done,
      );
  }
}
function viseDarts(done) {
  dialog(
    'Vinnie Vise',
    [
      'Vise sits beside the dartboard. Teal silently puts the good darts away.',
      '"Best of three throws. I win, I take the bar. You win, we\'re square. Your friend\'s dad used to play."',
      'He throws first: 20, 25, bullseye. <b>95.</b>',
    ],
    0,
    () => {
      let score = 0,
        n = 0;
      const one = () =>
        lockGame(
          {
            title: `Darts vs Vise · throw ${n + 1} of 3`,
            text: `You need 100. Score so far: ${score}.`,
            pins: 1,
            speed: 1.15,
            zone: 0.085,
            misses: 0,
          },
          (ok, ab) => {
            if (ab) return;
            n++;
            score += ok ? (rnd() < 0.4 ? 50 : 30) : Math.floor(rnd() * 20) + 1;
            if (n < 3) return one();
            if (score >= 100) {
              S.flags.tealOwner = true;
              giveItem('t_opener', 1);
              S.cred += 4;
              addKarma(5);
              dialog(
                'Teal',
                [
                  `<b>${score}.</b> Vise looks at the board for a long time. Then he tears up the note and leaves without his coat.`,
                  'Teal pours two shots. "On the house. While there\'s still a house."',
                  '"We\'re partners. Half the register, drinks free. Don\'t bring your whole family in on that last part."',
                ],
                0,
                () => {
                  done();
                  toast(
                    "You're co-owner of Teal's Tavern. It pays you clean money every night and can launder cash.",
                    'lvl',
                  );
                },
              );
            } else
              dialog(
                'Vinnie Vise',
                [
                  `<b>${score}.</b> "Close. Close doesn\'t count." He grins. "Same time next Saturday. The interest is going up."`,
                ],
                0,
                () => {},
              );
          },
        );
      one();
    },
  );
}
function tavRegister() {
  const cap = 1500 + lvl('player') * 400;
  S.tav2 = S.tav2 || { dep: 0 };
  openModal(
    "Teal's register",
    `<p>Bar sales cover a lot of cash. Put dirty money in the register and it comes out clean tomorrow morning (85%), on top of your nightly share.</p><p class="k">In the register: ${fmt(S.tav2.dep)} of ${fmt(cap)} max. Your share of the bar: about ${fmt(250 + Math.round(S.rep * 2))} clean a night.</p>`,
    [
      {
        l: 'Deposit max',
        dis: S.dirty < 1 || S.tav2.dep >= cap,
        f: () => {
          const a = Math.min(S.dirty, cap - S.tav2.dep);
          S.dirty -= a;
          S.tav2.dep += a;
          tavRegister();
        },
      },
      {
        l: 'Take it back',
        dis: !S.tav2.dep,
        f: () => {
          S.dirty += S.tav2.dep;
          S.tav2.dep = 0;
          tavRegister();
        },
      },
      { l: 'Back', f: tealMenu },
    ],
  );
}
function tavNight() {
  if (!S.flags.tealOwner) return;
  const share = 250 + Math.round((S.rep || 0) * 2);
  let net = 0;
  if (S.tav2 && S.tav2.dep > 0) {
    net = Math.floor(S.tav2.dep * 0.85);
    S.stats.laundered = (S.stats.laundered || 0) + S.tav2.dep;
    S.tav2.dep = 0;
  }
  S.clean += share + net;
  setTimeout(
    () =>
      toast(
        `Teal's paid you ${fmt(share + net)} clean${net ? ` (${fmt(net)} of it laundered)` : ''}.`,
        'good',
      ),
    2600,
  );
}
const TRIVIA = [
  ['Who runs the pier and sells bait?', ['Sterling', 'Boone', 'Logan'], 0],
  ["What's the casino on Fifth Street called?", ['The Tidewater', 'Paloma', 'Golden Coast'], 0],
  ['Which district is behind a gate that wants drip?', ['Hillcrest', 'The Flats', 'The Harbor'], 0],
  ['Who sells Cred gear in the Flats?', ['Sly', 'Dre', 'Moose'], 0],
  ['What does Narcan do?', ['Reverses an overdose', 'Cures bugs on plants', 'Cleans money'], 0],
  [
    'Where do you catch a ferry to Bayside Island?',
    ['The Harbor pier', "Sterling's pier", 'The Boardwalk pier'],
    0,
  ],
  ['Who flies cargo out of Hangar 3?', ['Rook', 'Teal', 'Ines'], 0],
  [
    'What does a Ferris wheel have that a Boardwalk bait shack does not?',
    ['Gondolas', 'Worms', 'Burgers'],
    0,
  ],
  ['Which ranger watches Pinewood Canyon?', ['Cole', 'Dre', 'Sal'], 0],
  ['Who taught you to grow Gutter Glue?', ['Rosa', 'Victoria', 'Candy'], 0],
];
function tavNightBtn() {
  const dow = (S.day - 1) % 7,
    h = hr(),
    night = h >= 19 || h < 2,
    tv = S.tavE && S.tavE.day === S.day ? S.tavE : (S.tavE = { day: S.day, done: false });
  if (!night) return [];
  if (dow === 1)
    return [
      {
        l: tv.done ? 'Karaoke (done tonight)' : 'Karaoke night!',
        dis: tv.done,
        f: () => {
          tv.done = true;
          closeModal();
          lockGame(
            {
              title: 'Karaoke night',
              text: 'Hit the notes. The whole bar is watching.',
              pins: 4,
              speed: 0.95,
              zone: 0.15,
              misses: 2,
              steady: true,
            },
            (ok, ab) => {
              if (ab) return;
              const tx = ok ? 25 : 8;
              S.tickets = (S.tickets || 0) + tx;
              addRep(ok ? 4 : 1);
              toast(
                ok
                  ? `Standing ovation. +${tx} prize tickets, +4 rep.`
                  : `Somebody throws a peanut. +${tx} tickets for trying.`,
                ok ? 'good' : 'bad',
              );
            },
          );
        },
      },
    ];
  if (dow === 3)
    return [
      {
        l: tv.done ? 'Trivia (done tonight)' : 'Trivia night!',
        dis: tv.done,
        f: () => {
          tv.done = true;
          trivia(0, 0, [...TRIVIA].sort(() => rnd() - 0.5).slice(0, 3));
        },
      },
    ];
  if (dow === 5 && S.flags.tealOwner)
    return [
      {
        l: tv.done ? 'Darts tournament (done)' : 'Darts tournament ($200 entry)',
        dis: tv.done || S.dirty + S.clean < 200,
        f: () => {
          tv.done = true;
          pay(200);
          closeModal();
          dartsTourney(0);
        },
      },
    ];
  return [];
}
function trivia(i, right, qs) {
  if (i >= qs.length) {
    const tx = right * 15,
      cash = right * 150;
    S.tickets = (S.tickets || 0) + tx;
    S.dirty += cash;
    if (right === qs.length) {
      S.cred += 2;
      toast('A perfect trivia night. +2 Cred.', 'good');
    }
    return openModal(
      'Trivia night',
      `<p style="font-size:18px">You got ${right} of ${qs.length}.</p><p class="k">+${tx} prize tickets, +${fmt(cash)}.</p>`,
      [closeBtn],
    );
  }
  const [q, a, ok] = qs[i];
  const order = [0, 1, 2].sort(() => rnd() - 0.5);
  openModal(
    `Trivia · question ${i + 1} of ${qs.length}`,
    `<p style="font-size:18px">${q}</p>`,
    order.map((j) => ({
      l: a[j],
      f: () => {
        const good = j === ok;
        sfx(good ? 'coin' : 'bad');
        trivia(i + 1, right + (good ? 1 : 0), qs);
      },
    })),
  );
}
function dartsTourney(r) {
  const foes = [
    ['Dusty', 70],
    ['Jojo the Knife', 90],
    ['Teal', 110],
  ];
  if (r >= foes.length) {
    S.dirty += 2000;
    const had = hasT('t_dartcup') || countItem('t_dartcup');
    if (!had) giveItem('t_dartcup', 1);
    sfx('win');
    return openModal(
      'Champion!',
      `<p style="font-size:18px">You win the Saturday darts tournament.</p><p class="k">+$2,000${had ? '' : ' and the Golden Dart trinket (+5% sale prices)'}.</p>`,
      [closeBtn],
    );
  }
  const [nm, need] = foes[r];
  let score = 0,
    n = 0;
  const one = () =>
    lockGame(
      {
        title: `Round ${r + 1} vs ${nm} · throw ${n + 1} of 3`,
        text: `${nm} scored ${need}. Beat it. You have ${score}.`,
        pins: 1,
        speed: 1.1 + r * 0.05,
        zone: 0.085,
        misses: 0,
      },
      (ok, ab) => {
        if (ab) return;
        n++;
        score += ok ? (rnd() < 0.4 ? 50 : 30) : Math.floor(rnd() * 20) + 1;
        if (n < 3) return one();
        if (score > need) {
          toast(`Beat ${nm}, ${score} to ${need}.`, 'good');
          dartsTourney(r + 1);
        } else
          openModal('Knocked out', `<p>${nm} wins, ${need} to ${score}.</p><p class="k">Next Saturday.</p>`, [
            closeBtn,
          ]);
      },
    );
  one();
}
