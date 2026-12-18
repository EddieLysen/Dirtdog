'use strict';
// ---------- rival: Nicky Snorlax ----------
LK.duke = {
  id: 'duke',
  skin: '#d8a880',
  hair: '#c8c8c8',
  style: 'short',
  top: '#e8e0d0',
  ts: 'jacket',
  inner: '#1a1418',
  pants: '#e8e0d0',
  shoes: '#5a3a2a',
  acc: 'shades',
};
TRINKETS.t_signet = {
  name: "Snorlax's Signet",
  d: 'All product sells for 10% more.',
  src: 'Side story: Nicky Snorlax',
};
ITEMS.t_signet = {
  name: "Snorlax's Signet",
  type: 'trinket',
  desc: TRINKETS.t_signet.d + ' Equip it in your wardrobe (C).',
  p: 0,
};
const DUKE_SPOTS = [
  { x: 110, y: 50, n: 'a container behind the Harbor office' },
  { x: 80, y: 6, n: 'a boarded garage in the Flats' },
  { x: 118, y: 30, n: 'a pool house in Hillcrest' },
];
Object.assign(SIDE, {
  duke: {
    gen: true,
    t: 'Nicky Snorlax',
    need: 'Reach Chapter 4.',
    avail: () => S.story.ch >= 3,
    rw: "Snorlax's Signet (+10% product prices)",
    steps: [
      {
        t: 'A warning',
        need: { talk: 'sly' },
        d: 'Someone is sending you threats. Ask Sly who it is.',
        talk: 'sly',
        lines: [
          '"Nicky Snorlax. Big as a parked truck, never seems to get up, and somehow he\'s everywhere."',
          '"Owns Golden Coast Resorts on paper. Owns half the product in this county off paper."',
          '"You\'re cutting into his money. He doesn\'t send a second warning."',
          '"He keeps stash spots all over town. Find them and you find his weak spot."',
        ],
        onDone: (q) => {
          q.found = [];
        },
      },
      {
        t: 'Find his stash spots',
        need: 'manual',
        d: "Search three of Snorlax's spots at night: the Harbor, the Flats and Hillcrest (look for a ! marker).",
        chk: (q) => (q.found || []).length >= 3,
      },
      {
        t: 'Make your move',
        need: { talk: 'sly', choose: 'duke' },
        d: 'Tell Sly what you found and decide how to deal with Nicky Snorlax.',
        talk: 'sly',
        fn: (done) => {
          openModal(
            'Make your move',
            `<p style="font-size:18px">"Three spots, a ledger, and a phone number. What do you want to do with it?"</p><p class="k">Burn his product (a fight with his guards, heat +20). Leak the ledger (needs Player Lv 3: his Golden Coast Resorts stock crashes; short it first if you're clever). Or make peace ($10,000 and he backs off for good).</p>`,
            [
              {
                l: 'Burn it',
                f: () => {
                  fight(
                    {
                      name: "Snorlax's guards",
                      look: LK.kane,
                      diff: 0.38,
                      leave: true,
                      run: false,
                      line: '"Wrong warehouse, kid."',
                    },
                    (r) => {
                      if (r === 'win') {
                        S.heat = clamp(S.heat + 20, 0, 100);
                        sq('duke').path = 'burn';
                        toast("You torch a fortune in Snorlax's product.", 'lvl');
                        done();
                      }
                    },
                  );
                },
              },
              {
                l: 'Leak the ledger',
                dis: lvl('player') < 3,
                f: () => {
                  closeModal();
                  stockEvent('GCR', -0.3, 'faces a federal money-laundering probe');
                  sq('duke').path = 'leak';
                  toast("The ledger hits a reporter's inbox. Watch Golden Coast Resorts tomorrow.", 'lvl');
                  done();
                },
              },
              {
                l: 'Make peace ($10,000)',
                dis: S.dirty + S.clean < 10000,
                f: () => {
                  closeModal();
                  pay(10000);
                  sq('duke').path = 'peace';
                  giveItem('t_signet', 1);
                  sms('Nicky Snorlax', "Smart. We're partners now. My buyers are your buyers.", 'good');
                  sideAdvance('duke', SIDE.duke.steps.length);
                },
              },
              { l: 'Not yet', f: closeModal },
            ],
          );
        },
      },
      {
        t: 'The gala',
        need: { talk: 'vic' },
        d: 'Nicky Snorlax will be at the Hillcrest charity gala. Find Victoria outside the Boutique in the evening (6pm to midnight). Requires Chapter 6.',
        talk: 'vic',
        when: () => (hr() >= 18 || hr() < 0.1) && S.story.ch >= 5,
        notNow: '"The gala is in the evening, darling. And you\'re not on the list yet."',
        fn: (done) => {
          dialog(
            'Nicky Snorlax',
            [
              "A huge man in a white suit is sunk into a velvet chair like he grew there. He doesn't get up. He never gets up.",
              '"So you\'re the little problem. You know what I see when I look at you? Me, thirty years ago."',
              '"I\'m going to give you one chance to walk away."',
            ],
            0,
            () => {
              openModal('Nicky Snorlax', `<p style="font-size:18px">The whole gala is watching.</p>`, [
                {
                  l: 'Fight him',
                  f: () => {
                    fight(
                      {
                        name: 'Nicky Snorlax',
                        look: LK.duke,
                        diff: 0.5,
                        leave: true,
                        run: false,
                        line: '"I was hoping you\'d say that."',
                      },
                      (r) => {
                        if (r === 'win') {
                          S.heat = clamp(S.heat + 25, 0, 100);
                          giveItem('t_signet', 1);
                          S.cred += 8;
                          addRep(20);
                          done();
                          toast('Nicky Snorlax is finished in this town.', 'lvl');
                          csWant('duke');
                        }
                      },
                    );
                  },
                },
                {
                  l: 'Expose him (Player 6)',
                  dis: lvl('player') < 6,
                  f: () => {
                    closeModal();
                    sq('duke').path = 'expose';
                    csWant('duke');
                    stockEvent('GCR', -0.4, 'chairman arrested at charity gala');
                    giveItem('t_signet', 1);
                    S.cred += 8;
                    addRep(15);
                    done();
                    toast(
                      "Federal agents walk Nicky Snorlax out in handcuffs. You don't even spill your drink.",
                      'lvl',
                    );
                  },
                },
                { l: 'Walk away for now', f: closeModal },
              ]);
            },
          );
        },
      },
    ],
  },
});
SKEYS2.push('duke');
function dukeNight() {
  const q = S.side && S.side.duke;
  if (!q || q.st < 0 || sideDoneK('duke') || q.path === 'peace') return;
  if (q.st === 0 && !q.warned) {
    q.warned = 1;
    sms('Unknown', 'Nice little operation. Be a shame if something happened to it.', 'bad');
    return;
  }
  if (rnd() < 0.15 * petGuard()) {
    const r = rnd();
    if (r < 0.5) {
      for (const loc of ['lot', 'alley', 'clear']) {
        const arr = S.plants[loc];
        const i = arr ? arr.findIndex((p) => p) : -1;
        if (i >= 0) {
          arr[i] = null;
          sms(
            'Unknown',
            `Your plants in ${loc === 'alley' ? 'the alley' : loc === 'lot' ? 'the Flats lot' : 'the clearing'} had an accident.`,
            'bad',
          );
          break;
        }
      }
    } else if (r < 0.8) {
      S.heat = clamp(S.heat + 10, 0, 100);
      sms('Unknown', 'Somebody called in a tip about you. Heat +10.', 'bad');
    } else if (S.crew && S.crew.length) {
      const c = pick(S.crew);
      c.loyal -= 20;
      sms(c.name, 'Some guy in a white suit offered me double. Just saying.', 'bad');
    }
  }
}
function dukeSpotsInteract(consider) {
  const q = S.side && S.side.duke;
  if (!q || q.st !== 1 || S.scene !== 'town') return;
  const h = hr();
  if (!(h >= 20 || h < 2)) return;
  DUKE_SPOTS.forEach((sp, i) => {
    if ((q.found || []).includes(i)) return;
    consider(
      sp.x * T + 8,
      sp.y * T + 8,
      "Search Snorlax's stash spot",
      () => {
        lockGame(
          {
            title: 'Stash spot',
            text: `You slip into ${sp.n}. Pick the padlock before the guard comes back.`,
            pins: 3,
            speed: 1.0,
            zone: 0.15,
            misses: 1,
          },
          (ok) => {
            if (ok) {
              (q.found = q.found || []).push(i);
              gainXP('thief', 15);
              toast(`Found a ledger page and a burner phone. ${q.found.length}/3.`, 'good');
            } else raiseAlarm(12, 'A guard spots you. Heat +12.');
          },
        );
      },
      22,
    );
  });
}
function dukeSpotsDraw(ox, oy) {
  const q = S.side && S.side.duke;
  if (!q || q.st !== 1 || S.scene !== 'town') return;
  const h = hr();
  if (!(h >= 20 || h < 2)) return;
  DUKE_SPOTS.forEach((sp, i) => {
    if ((q.found || []).includes(i)) return;
    bubble(sp.x * T + 8 - ox, sp.y * T - oy - 12 + Math.sin(anim * 3), '!', '#c03a3a');
  });
}
