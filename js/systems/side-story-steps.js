'use strict';
// ---------- MORE SIDE STORIES (generic steps) ----------
ITEMS.parts = {
  name: 'Outboard parts',
  type: 'tool',
  desc: "A rebuilt carburetor and a new pull cord for Sterling's boat.",
};
ITEMS.poster = {
  name: 'Poster kit',
  type: 'tool',
  desc: "Trifold poster board, markers and glue for Nathan's science fair.",
};
Object.assign(SIDE, {
  pete: {
    gen: true,
    t: "Sterling's Last Voyage",
    need: 'Finish Chapter 1.',
    avail: () => S.story.ch >= 1,
    rw: "Captain's Hat, 2 Cred",
    steps: [
      {
        t: 'The Margie',
        need: { talk: 'pete' },
        d: 'Sterling on the pier looks troubled.',
        talk: 'pete',
        lines: [
          '"See that boat? The Margie. Named her after my wife."',
          '"Forty years we took her out. Engine went last spring. My knees went a little before that."',
          '"Margie\'s been gone six years. I\'d like to take her out once more. Scatter her ashes."',
          '"Logan\'s has the parts. Six hundred. Bit more than I\'ve got."',
        ],
      },
      {
        t: 'Engine parts',
        need: { carry: ['parts', 1] },
        d: "Buy outboard parts at Logan's Pawn ($600).",
        chk: () => countItem('parts') > 0,
      },
      {
        t: 'Fix the Margie',
        need: { carry: ['parts', 1], talk: 'pete' },
        d: 'Bring the parts to Sterling.',
        talk: 'pete',
        bring: { id: 'parts', n: 1 },
        bringLine: '"Logan\'s got the outboard parts. I\'ll be here."',
        lines: [
          '"Well, would you look at that. Pass me the wrench."',
          '"Hear that? Been a while."',
          '"Margie always brought a cooler. Catch a few different fish for the trip."',
        ],
      },
      {
        t: 'Fill the cooler',
        need: 'manual',
        d: 'Catch 6 different species of fish (any water).',
        chk: () => Object.keys(S.stats.species || {}).length >= 6,
      },
      {
        t: 'One last trip',
        need: { talk: 'pete' },
        d: 'Meet Sterling on the pier at dawn (before 10am).',
        talk: 'pete',
        when: () => hr() < 10,
        notNow: '"Come by at dawn. That was her favorite time."',
        lines: [
          'The engine starts. Sterling steers the boat out of the harbor.',
          'Sterling opens a small tin and scatters the ashes over the water.',
          '"Thanks for coming with me, kid."',
          '"Margie bought me this hat in \'81. Figured you might get some use out of it."',
        ],
        rw: () => {
          giveItem('t_hat', 1);
          S.cred += 2;
          addRep(5);
          return '';
        },
      },
    ],
  },
  rosa: {
    gen: true,
    t: "Rosa's Blue Ribbon",
    need: "Get Rosa's lesson in Chapter 2.",
    avail: () => unl('glue'),
    rw: 'Blue Ribbon trinket (+1 bag per harvest), 2 Cred',
    steps: [
      {
        t: 'The county fair',
        need: { talk: 'rosa' },
        d: 'Rosa has a proposition.',
        talk: 'rosa',
        lines: [
          '"The county fair\'s coming. I\'m entering my tomatoes."',
          '"Eleven ribbons. Then Gladys Pruitt won three years straight. Her tomatoes taste like water."',
          '"I need help. Show me you can look after a garden."',
        ],
        onDone: (q) => {
          q.b = S.stats.cleanHarv || 0;
        },
      },
      {
        t: 'A clean garden',
        need: { harvest: ['any', 6] },
        d: 'Harvest 6 plants that never caught bugs.',
        chk: (q) => (S.stats.cleanHarv || 0) - (q.b || 0) >= 6,
      },
      {
        t: 'Show me',
        need: { carry: ['bag_glue', 10], talk: 'rosa' },
        d: 'Bring Rosa 10 bags of Gutter Glue so she can judge your trimming.',
        talk: 'rosa',
        bring: { id: 'bag_glue', n: 10 },
        bringLine: '"Ten bags of Glue, kid. I want to see your trim."',
        lines: ['"Not bad. You listened."', '"Saturday morning. We\'ll get the tomatoes ready together."'],
      },
      {
        t: 'Judging day',
        need: { talk: 'rosa', win: ['trim', 1] },
        d: 'Meet Rosa on a Saturday morning (before noon) and trim the show plant.',
        talk: 'rosa',
        when: () => (S.day - 1) % 7 === 5 && hr() < 12,
        notNow: '"Saturday before noon. Don\'t make me ask Gladys for help."',
        fn: (done) => {
          lockGame(
            {
              title: 'Trim the show plant',
              text: 'Rosa watches over your shoulder. Clean cuts, no bruised leaves.',
              pins: 4,
              speed: 0.95,
              zone: 0.13,
              misses: 1,
            },
            (ok, ab) => {
              if (ab) return;
              if (ok) {
                dialog(
                  'Rosa',
                  [
                    'The judge holds up your tomato to the light for a long, long time.',
                    '"First place: Rosa Delgado and partner."',
                    '"GLADYS! Did you hear them?"',
                    '"Here, keep the ribbon. You earned it."',
                  ],
                  0,
                  () => {
                    giveItem('t_ribbon', 1);
                    S.cred += 2;
                    done();
                  },
                );
              } else
                dialog(
                  'Rosa',
                  [
                    '"Second place. Behind Gladys. Again."',
                    '"Fine. Absolutely fine. We\'re coming back next Saturday."',
                  ],
                  0,
                  () => {},
                );
            },
          );
        },
      },
    ],
  },
  fair: {
    gen: true,
    t: "Nathan's Science Fair",
    need: 'Reach Chapter 3.',
    avail: () => S.story.ch >= 2,
    rw: "Nathan's Ribbon (+3 drip), family bond +15",
    steps: [
      {
        t: 'A big idea',
        need: { talk: 'nathan' },
        d: "Nathan wants to tell you something. He's at home.",
        talk: 'nathan',
        lines: [
          '"Dad\u2061! Science fair! I\'m doing fish!"',
          '"Can you catch me some? I need to draw the gills."',
          '"Real fish. Not the internet ones."',
        ],
        onDone: (q) => {
          q.b = S.stats.fished || 0;
        },
      },
      {
        t: 'Specimens',
        need: { harvest: ['fish', 4] },
        d: "Catch 4 fish for Nathan's project.",
        chk: (q) => (S.stats.fished || 0) - (q.b || 0) >= 4,
      },
      {
        t: 'Supplies',
        need: { carry: ['poster', 1] },
        d: "Buy a poster kit at Boone's ($20).",
        chk: () => countItem('poster') > 0,
      },
      {
        t: 'Build night',
        need: { carry: ['poster', 1], talk: 'nathan' },
        d: 'Help Nathan build the poster at home, in the evening (6pm to 10pm).',
        talk: 'nathan',
        bring: { id: 'poster', n: 1 },
        bringLine: '"Boone\'s has the big poster kit. Can we get one?"',
        when: () => hr() >= 18 && hr() < 22,
        notNow: '"After dinner. You can hold the glue."',
        fn: (done) => {
          removeItem('poster', 1);
          holdGame(
            {
              noChem: true,
              title: 'Hold the poster steady',
              text: 'Nathan is gluing the gill diagram. Keep the board level while the glue sets.',
              dur: 6,
              w: 0.3,
            },
            (sc) => {
              S.home.love = Math.min(100, S.home.love + 5);
              dialog(
                'Nathan',
                sc >= 0.5
                  ? ['"Look! You can see all the gills!"', '"You\'ll come Saturday, right?"']
                  : ['"Um. It\'s not straight."', "\"It's okay. It's SCIENCE. Nobody's perfect.\""],
                0,
                done,
              );
            },
          );
        },
      },
      {
        t: 'Fair day',
        need: { talk: 'nathan' },
        d: 'Be home with Nathan on Saturday before noon.',
        talk: 'nathan',
        when: () => (S.day - 1) % 7 === 5 && hr() < 12,
        notNow: '"Saturday morning, Dad\u2061! Don\'t forget!"',
        lines: [
          'The gym smells like floor wax and baking soda volcanoes.',
          "Nathan spends six minutes explaining gills. The judge can't get a word in.",
          '"SECOND PLACE! DAD\u2061!"',
          'He pins it on your jacket. "We both did it, so you get to keep it."',
        ],
        rw: () => {
          giveItem('t_nribbon', 1);
          S.home.love = Math.min(100, S.home.love + 15);
          return '';
        },
      },
    ],
  },
});
Object.assign(TRINKETS, {
  t_hat: {
    name: "Captain's Hat",
    d: 'Fish sell for 15% more and rare fish bite more often.',
    src: "Side story: Sterling's Last Voyage",
  },
  t_ribbon: { name: 'Blue Ribbon', d: '+1 bag from every harvest.', src: "Side story: Rosa's Blue Ribbon" },
  t_nribbon: {
    name: "Nathan's Ribbon",
    d: '+3 drip. You wear it with pride.',
    src: "Side story: Nathan's Science Fair",
  },
});
for (const k of ['t_hat', 't_ribbon', 't_nribbon'])
  ITEMS[k] = {
    name: TRINKETS[k].name,
    type: 'trinket',
    desc: TRINKETS[k].d + ' Equip it in your wardrobe (C).',
    p: 0,
  };
SKEYS2.push('pete', 'rosa', 'fair');
const genStep = (k) => SIDE[k].steps[Math.max(0, sq(k).st)];
function genTalk(id) {
  for (const k of SKEYS2) {
    const Q = SIDE[k];
    if (!Q.gen || !Q.avail() || sideDoneK(k)) continue;
    const s = genStep(k);
    if (!s || s.talk !== id) continue;
    const nm = CONTACTS[id]
        ? CONTACTS[id].name
        : (typeof NPC2 !== 'undefined' && NPC2[id]) || (id === 'nathan' ? 'Nathan' : 'Jenn'),
      st = Math.max(0, sq(k).st);
    if (s.bring && countItem(s.bring.id) < s.bring.n) {
      dialog(nm, [s.bringLine], 0, () => {});
      return true;
    }
    if (s.when && !s.when()) {
      dialog(nm, [s.notNow], 0, () => {});
      return true;
    }
    const fin = () => {
      if (s.bring && !s.fn) removeItem(s.bring.id, s.bring.n);
      if (s.rw) s.rw();
      if (s.onDone) s.onDone(sq(k));
      sideAdvance(k, st + 1);
    };
    if (s.fn) {
      s.fn(fin);
      return true;
    }
    dialog(nm, s.lines, 0, fin);
    return true;
  }
  return false;
}
function genCheck() {
  for (const k of SKEYS2) {
    const Q = SIDE[k];
    if (!Q.gen || !Q.avail() || sideDoneK(k)) continue;
    const st = Math.max(0, sq(k).st),
      s = Q.steps[st];
    if (s && !s.talk && s.chk && s.chk(sq(k))) {
      if (s.rw) s.rw();
      sideAdvance(k, st + 1);
    }
  }
}
const genWants = (id) =>
  SKEYS2.some((k) => SIDE[k].gen && SIDE[k].avail() && !sideDoneK(k) && genStep(k).talk === id);
