'use strict';
// ---------- Act II helpers: story talk, good/bad path, Pit ladder, Rook's runs, endings ----------
const NPC2 = {
  teal: 'Teal',
  dutch: 'Dutch',
  moose: 'Moose',
  rook: 'Rook',
  snorlax: 'Nicky Snorlax',
  jenn: 'Jenn',
  nathan: 'Nathan',
};
function storyTalk(who) {
  const stp = curStep();
  if (!stp || stp.talk !== who) return false;
  const nm = NPC2[who] || who;
  if (stp.when && !stp.when()) {
    dialog(nm, [stp.notNow || '"Not now."'], 0, () => {});
    return true;
  }
  if (stp.fn) {
    stp.fn(() => storyAdvance());
    return true;
  }
  dialog(nm, stp.lines, 0, () => storyAdvance());
  return true;
}
function addKarma(n) {
  S.karma = clamp((S.karma || 0) + n, -100, 100);
  if (n)
    toast(
      n > 0 ? `Your conscience feels lighter. (Good +${n})` : `Something in you gets colder. (Ruthless ${n})`,
      n > 0 ? 'good' : 'bad',
    );
}
const karmaName = () => {
  const k = S.karma || 0;
  return k >= 40
    ? 'Saint of the Streets'
    : k >= 15
      ? 'Good Heart'
      : k > -15
        ? 'Gray Area'
        : k > -40
          ? 'Cold Blooded'
          : 'Ruthless';
};
const karmaLine = () =>
  `<div class="item"><div><b>Your path: ${karmaName()}</b> <span class="k">(${S.karma > 0 ? '+' : ''}${S.karma || 0})</span><br><span class="k">Big choices in the story push you toward good or ruthless. It changes how people talk to you and which endings you can reach.</span></div></div>`;
function ratChoice(done) {
  dialog(
    'Benny',
    [
      'Benny is sitting on a crate behind the Chop Shop, smoking with shaking hands.',
      '"I didn\'t have a choice, man. They had me on a gun charge. Three kids. What was I supposed to do?"',
    ],
    0,
    () => {
      openModal(
        'The rat',
        `<p style="font-size:18px">Benny looks at you like he already knows.</p><p class="k">How you handle this follows you.</p>`,
        [
          {
            l: 'Make an example of him',
            f: () => {
              closeModal();
              fight(
                {
                  name: 'Benny',
                  look: LK.rex,
                  diff: 0.1,
                  leave: false,
                  run: false,
                  line: '"Please. Please, man."',
                },
                (r) => {
                  addKarma(-15);
                  addRep(10);
                  S.flags.ratPath = 'example';
                  toast('Nobody on your crew will ever talk again.', 'lvl');
                  done();
                },
              );
            },
          },
          {
            l: `Feed him a fake shipment${lvl('player') < 4 && lvl('hustle') < 4 ? ' (Player or Hustler 4)' : ''}`,
            dis: lvl('player') < 4 && lvl('hustle') < 4,
            f: () => {
              closeModal();
              S.flags.ratPath = 'fake';
              S.heat = clamp(S.heat - 20, 0, 100);
              toast(
                'Hollis raids an empty warehouse on a tip from Benny. Heat −20. She looks like an idiot.',
                'lvl',
              );
              done();
            },
          },
          {
            l: 'Give him $5,000 and a bus ticket',
            dis: S.dirty + S.clean < 5000,
            f: () => {
              closeModal();
              pay(5000);
              addKarma(15);
              S.flags.ratPath = 'mercy';
              toast("Benny cries. Then he's gone. You hope his kids like Arizona.", 'good');
              done();
            },
          },
        ],
      );
      lockModal = true;
    },
  );
}
function juniorFight(done) {
  dialog(
    'Junior',
    [
      'A kid in a white tracksuit and too much gold steps into the ring. The crowd goes quiet.',
      '"My uncle says you\'re nobody. I\'m about to make it official."',
    ],
    0,
    () => {
      fight(
        {
          name: 'Junior',
          look: { ...LK.duke, id: 'junior', hair: '#1a1210', style: 'slick', top: '#f3ead8' },
          diff: 0.42,
          leave: true,
          run: false,
          line: '"Let\'s go, old man\u2061."',
        },
        (r) => {
          if (r !== 'win') {
            toast('Junior wins this one. The crowd laughs. Come back and try again.', 'bad');
            return;
          }
          openModal(
            'Junior',
            `<p style="font-size:18px">Junior is flat on the pallets. The whole Pit is waiting to see what you do.</p>`,
            [
              {
                l: 'Send him home with a message',
                f: () => {
                  closeModal();
                  addKarma(5);
                  S.flags.juniorPath = 'message';
                  toast(
                    '"Tell your uncle the Boardwalk is mine." Junior limps out. The Boardwalk pays you now.',
                    'lvl',
                  );
                  done();
                },
              },
              {
                l: 'Make sure he never comes back',
                f: () => {
                  closeModal();
                  addKarma(-15);
                  addRep(15);
                  S.flags.juniorPath = 'gone';
                  toast('Nobody sees Junior again. Nobody asks.', 'lvl');
                  done();
                },
              },
            ],
          );
          lockModal = true;
        },
      );
    },
  );
}
function rookFirst(done) {
  dialog(
    'Rook',
    [
      'Rook tips her hat back and squints at you.',
      "\"So you're the one everybody's talking about. Good. I need someone who doesn't panic.\"",
      '"I fly cargo in low, under the radar, from the border to this strip. You fund it, I fly it, you sell it."',
      '"First run\'s tonight. Ride along."',
    ],
    0,
    () => {
      S.flags.rookMet = true;
      rookRun('small', () => done());
    },
  );
}
function rookMenu() {
  const did = S.flags.rookDay === S.day;
  openModal(
    'Hangar 3',
    `<p>Rook is under the plane with a wrench. "You want to fly, or you want to stand there?"</p><p class="k">One run a day. Keep the plane low and steady under the radar: a better run pays more. A bad run brings heat and can lose the cargo. Bigger runs need a higher Hustler level.</p>`,
    [
      {
        l: did ? 'Already flew today' : 'Small run (pays up to $6,000)',
        dis: did,
        f: () => rookRun('small'),
      },
      {
        l: lvl('hustle') < 6 ? 'Heavy run (Hustler 6)' : 'Heavy run (pays up to $18,000)',
        dis: did || lvl('hustle') < 6,
        f: () => rookRun('big'),
      },
      closeBtn,
    ],
  );
}
function rookRun(size, after) {
  closeModal();
  S.flags.rookDay = S.day;
  const big = size === 'big';
  holdGame(
    {
      noChem: true,
      title: big ? 'Heavy run' : 'Small run',
      text: 'Treetop height over the desert. Too high and the radar sees you, too low and you hit the hills. Hold to climb, release to drop.',
      dur: big ? 9 : 7,
      w: big ? 0.22 : 0.3,
    },
    (sc) => {
      S.min += 120;
      if (sc < 0.35) {
        S.heat = clamp(S.heat + (big ? 30 : 15), 0, 100);
        toast(`Radar lit you up. Rook dumps the cargo over the desert. Heat +${big ? 30 : 15}.`, 'bad');
      } else {
        const pay_ = Math.round((big ? 18000 : 6000) * Math.min(1, 0.4 + sc * 0.7));
        S.dirty += pay_;
        S.stats.runs = (S.stats.runs || 0) + 1;
        gainXP('hustle', big ? 60 : 30);
        sfx('win');
        toast(`Clean landing. The cargo moves fast: ${fmt(pay_)} dirty.`, 'lvl');
        if (typeof lbSubmit === 'function') lbSubmit('runs', S.stats.runs);
      }
      if (after) after();
    },
  );
}
const PIT = [
  'Skinny Pete',
  'Big Lou',
  'The Mailman',
  'Knuckles Kowalski',
  'Iron Mike Jr.',
  'Hector "The Hammer"',
  'Twin Turbo',
  'Mama Bear',
  'The Reverend',
  'Moose',
];
function pitLadder() {
  S.pit = S.pit || { rank: 0, day: 0, n: 0 };
  if (S.pit.day !== S.day) {
    S.pit.day = S.day;
    S.pit.n = 0;
  }
  const r = S.pit.rank,
    nm = PIT[Math.min(r, PIT.length - 1)],
    entry = 50 * (r + 1),
    prize = 200 * (r + 1);
  openModal(
    'The Pit',
    `<p>Bass you can feel in your teeth. A ring of shipping pallets and a crowd waving cash.</p><p>Moose checks his clipboard. "You're rank ${r + 1} of ${PIT.length}. Tonight you get <b>${nm}</b>, ${pitCard(r).nick}."</p>${r < PIT.length && pitCard(r).head ? `<p class="k"><b style="color:var(--amber)">Headliner.</b> Fights their own way. Watch for the signature move: <b>${pitCard(r).sig}</b>.</p>` : ''}<p class="k">Entry ${fmt(entry)}, purse ${fmt(prize)}. Win to climb the ladder. ${3 - S.pit.n} fights left tonight. Rank ${PIT.length} means you beat Moose himself.</p>`,
    [
      {
        l: `Fight ${nm} (${fmt(entry)})`,
        dis: S.pit.n >= 3 || S.dirty + S.clean < entry || r >= PIT.length,
        f: () => {
          pay(entry);
          S.pit.n++;
          closeModal();
          fight(
            {
              name: nm,
              nick: pitCard(r).nick,
              style: pitCard(r).style,
              look: pitCard(r).look,
              diff: Math.min(0.62, 0.12 + r * 0.055),
              leave: false,
              run: false,
              line: pitCard(r).line,
            },
            (res) => {
              if (res === 'win') {
                S.dirty += prize;
                S.stats.pitWins = (S.stats.pitWins || 0) + 1;
                S.pit.rank = Math.min(PIT.length, r + 1);
                S.pit.best = Math.max(S.pit.best || 0, S.pit.rank);
                toast(
                  `The crowd goes wild. Purse: ${fmt(prize)}. Pit rank ${S.pit.rank}/${PIT.length}.`,
                  'lvl',
                );
                if (typeof lbSubmit === 'function') lbSubmit('pit', S.pit.rank);
              } else toast(`${nm} wins. You keep your rank. Try again.`, 'bad');
            },
          );
        },
      },
      closeBtn,
    ],
  );
}
function sitDown(done) {
  const dk = typeof sideDoneK === 'function' && sideDoneK('duke');
  dialog(
    'Nicky Snorlax',
    [
      'The private dining room at the Paloma Resort. One table. One enormous man in a white suit who does not get up.',
      dk
        ? '"You took my signet. You took my nephew. And here I am, still eating. That should tell you something."'
        : '"You took my nephew. You took my boardwalk. And here I am, still eating. That should tell you something."',
      '"This county isn\'t a prize. It\'s a job. A job that never ends."',
      '"So. How does this end, kid?"',
    ],
    0,
    () => {
      const fam = S.home.love >= 80;
      openModal(
        'How does this end?',
        `<p style="font-size:18px">Snorlax folds his napkin and waits.</p><p class="k">Your path so far: <b>${karmaName()}</b>. Each ending changes the game you keep playing.</p>`,
        [
          {
            l: `Buy him out and go legit ($250,000 clean)`,
            dis: S.clean < 250000,
            f: () => {
              closeModal();
              S.clean -= 250000;
              addKarma(10);
              endGame('legit', done);
            },
          },
          {
            l: 'Take the crown (fight him)',
            f: () => {
              closeModal();
              fight(
                {
                  name: 'Nicky Snorlax',
                  look: LK.duke,
                  diff: 0.55,
                  leave: true,
                  run: false,
                  line: 'For the first time anyone can remember, Nicky Snorlax stands up.',
                },
                (r) => {
                  if (r === 'win') {
                    addKarma(-20);
                    endGame('kingpin', done);
                  } else toast('Snorlax sits back down. "Come back when you\'re ready."', 'bad');
                },
              );
            },
          },
          {
            l: fam ? 'Walk away with your family' : 'Walk away (needs family bond 80)',
            dis: !fam,
            f: () => {
              closeModal();
              addKarma(5);
              endGame('vanish', done);
            },
          },
          { l: 'Not tonight', f: closeModal },
        ],
      );
    },
  );
}
const ENDINGS = {
  legit: {
    t: 'The Legit Ending',
    perk: 'Heat cools twice as fast for the rest of the game.',
    txt: [
      'Golden Coast Resorts gets a new chairman. The newspapers call you a local success story.',
      "Agent Hollis closes her file. She doesn't look happy about it, but she closes it.",
      'Jenn picks out the curtains for the resort lobby. Nathan gets a job at the snack bar and eats most of the inventory.',
      'The money is clean. For the first time, so are you.',
    ],
  },
  kingpin: {
    t: 'The Kingpin Ending',
    perk: 'All product sells for 15% more, forever.',
    txt: [
      'Nicky Snorlax leaves Port Paloma on a Tuesday and never comes back.',
      'Every corner, every crane, every slot machine in the county answers to you now.',
      'The house on the hill gets a gate. Then a second gate.',
      'Jenn still saves you a plate. Some nights it gets cold before you get home.',
    ],
  },
  vanish: {
    t: 'The Family Ending',
    perk: "+25% XP in every skill. You're living a life worth getting better at.",
    txt: [
      'You hand Snorlax the keys to everything and walk out of the Paloma Resort into the warm night.',
      "A week later there's a small house near the water, two towns over. No cranes, no corners.",
      'Nathan learns to surf. Jenn plants tomatoes. Rosa would be proud of them.',
      'Some mornings you drive back to Port Paloma anyway. Old habits.',
    ],
  },
};
function endGame(k, done) {
  S.flags.ending = k;
  const E = ENDINGS[k];
  done();
  setTimeout(
    () =>
      openModal(
        E.t,
        E.txt.map((t) => `<p style="font-size:18px;line-height:1.55">${t}</p>`).join('') +
          `<p class="k"><b>Ending perk:</b> ${E.perk} Your path: ${karmaName()}. The story is done, but Port Paloma isn't. Keep playing as long as you like.</p>`,
        [{ l: 'Keep playing', f: closeModal }],
      ),
    1200,
  );
}
Object.assign(CUTS, {
  ch7: () => [
    { card: ['CHAPTER 8', 'New Money'], dur: 2.6 },
    {
      bg: [175, 50],
      night: 0.35,
      glow: true,
      pan: [2, 0],
      actors: [{ L: 'player', x: 170, y: 52.6, to: [174.5, 52.2], dir: 'side', t1: 3.2 }],
      lines: [
        ['', STORY[7].intro],
        ['', 'On the Boardwalk, a teal sign hums over a bar door.'],
      ],
    },
  ],
  ch8: () => [
    { card: ['CHAPTER 9', 'The Task Force'], dur: 2.6 },
    {
      bg: [56, 20],
      night: 0.5,
      pan: [0, 1],
      actors: [{ L: 'player', x: 56, y: 20, dir: 'down' }],
      lines: [['', STORY[8].intro]],
    },
  ],
  ch9: () => [
    { card: ['CHAPTER 10', 'The Boardwalk'], dur: 2.6 },
    {
      bg: [175, 55],
      night: 0.6,
      glow: true,
      pan: [2, 0],
      actors: [{ L: 'player', x: 172, y: 55.6, to: [176, 55.6], dir: 'side', t1: 3 }],
      lines: [['', STORY[9].intro]],
    },
  ],
  ch10: () => [
    { card: ['CHAPTER 11', 'Across the Bay'], dur: 2.6 },
    {
      bg: [100, 62],
      night: 0.2,
      pan: [0, 1],
      actors: [{ L: 'player', x: 99.5, y: 57, dir: 'down' }],
      lines: [['', STORY[10].intro]],
    },
  ],
  ch11: () => [
    { card: ['CHAPTER 12', 'Family Ties'], dur: 2.6 },
    {
      bg: [56, 39],
      night: 0.4,
      glow: true,
      actors: [
        { L: 'player', x: 52, y: 40, to: [55.4, 39.4], dir: 'side', t1: 3 },
        { L: 'jenn', x: 56.4, y: 38.8, dir: 'down' },
      ],
      lines: [['', STORY[11].intro]],
    },
  ],
  ch12: () => [
    { card: ['CHAPTER 13', 'Glory'], dur: 2.6 },
    {
      bg: [118, 82],
      night: 0.65,
      glow: true,
      pan: [0, -1],
      actors: [{ L: 'player', x: 118, y: 84, to: [118, 82], dir: 'up', t1: 3 }],
      lines: [['', STORY[12].intro]],
    },
  ],
});
