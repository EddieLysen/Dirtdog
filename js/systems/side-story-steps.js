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
          '"See that boat at the end of the slip? The Margie. Named her after my wife."',
          '"Forty years we fished together, me and that boat. Engine quit last spring. So did my knees, near enough."',
          '"Margie\'s been gone six years now. I\'d like to take the boat out one more time and scatter her ashes past the breakwater."',
          '"Logan\'s has the parts. Six hundred. I don\'t have six hundred."',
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
        bringLine: '"Logan\'s. Outboard parts. I\'ll be right here."',
        lines: [
          '"Well I\'ll be. Hand me that wrench."',
          '"There. Hear that? She remembers how."',
          '"One more thing. Margie always packed a cooler. Catch me a few different fish so we don\'t go out empty."',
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
        notNow: '"Dawn, kid. Margie loved the dawn. Come back early."',
        lines: [
          'The engine coughs, then catches. Sterling steers past the breakwater with one hand on the tiller.',
          "He doesn't say anything for a long time. Then he opens the little tin and lets the wind take it.",
          '"Thank you. I mean it."',
          '"Here. Margie bought me this hat in 1981. It\'s caught more fish than I have. It\'s yours now."',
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
          '"The county fair has a tomato contest. Don\'t laugh."',
          '"I won it eleven years running. Then my back gave out and Gladys Pruitt won three in a row. Gladys!"',
          '"I need a partner with young knees. Show me you can keep a clean garden."',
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
        lines: [
          '"Mm. Tight. Clean. You might have hands after all."',
          '"Fair\'s on any Saturday. Meet me here in the morning and we\'ll trim the tomatoes together."',
        ],
      },
      {
        t: 'Judging day',
        need: { talk: 'rosa', win: ['trim', 1] },
        d: 'Meet Rosa on a Saturday morning (before noon) and trim the show plant.',
        talk: 'rosa',
        when: () => (S.day - 1) % 7 === 5 && hr() < 12,
        notNow: '"Saturday morning, before noon. Judges don\'t wait."',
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
                    '"GLADYS! Did you hear that, Gladys?"',
                    '"Keep the ribbon. It\'s lucky. Everything you grow will know it."',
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
                    '"It\'s fine. It\'s FINE. Next Saturday we do it again."',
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
          '"Dad\u2061! The science fair is coming up. I want to do \'How Fish Breathe.\'"',
          '"Mom\u2063 says you know about fish now. Can you catch some so I can draw their gills?"',
          '"Real ones. Not pictures."',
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
        bringLine: '"We need the poster kit from Boone\'s first."',
        when: () => hr() >= 18 && hr() < 22,
        notNow: '"After dinner! That\'s when science happens."',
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
                  ? ['"It\'s PERFECT. Look at the gills!"', '"The fair is Saturday. You\'ll come, right?"']
                  : [
                      '"It\'s a little crooked..."',
                      '"That\'s okay. Real scientists make mistakes. Saturday, okay?"',
                    ],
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
        notNow: '"The fair\'s Saturday morning! Don\'t forget."',
        lines: [
          'The gym smells like floor wax and baking soda volcanoes.',
          "Nathan explains gills to a judge for six straight minutes. He doesn't breathe once.",
          '"SECOND PLACE! Dad\u2061, I got SECOND PLACE!"',
          'He pins the ribbon on your jacket. "You helped, so you keep it. That\'s the rule."',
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
