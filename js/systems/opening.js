'use strict';
// ---------- THE FIRST FIFTEEN MINUTES ----------
// A new game is built to pay off fast: the last tenant left a plant ready to pick, the stray is
// there on day one, a neighbor notices you, somebody asks for credit, your first real goal gets
// pinned, and the first dinner at home shows what all of it is for.
// Save: S.flags.op1/op2/opFront/opDinner; the leftover plant carries `left: true`.

// The leftover plant sat in a cracked pot. Harvesting it takes the pot with it, so you still start with two.
function leftoverHarvested(arr, i) {
  const last = S.potsOwned - 1;
  if (last > i) {
    arr[i] = arr[last];
    arr[last] = null;
  }
  S.potsOwned = Math.max(2, S.potsOwned - 1);
  S.flags.opPlant = true;
  setTimeout(
    () => toast("The old pot comes apart in your hands. Whoever left this isn't coming back for it."),
    400,
  );
}
const OPENING = [
  {
    id: 'op1',
    // Rosa speaks up once she has watched you water, so her first line is about something you did
    ok: () => S.flags.opPlant && S.flags.opWater && S.day <= 3,
    look: () => CONTACTS.rosa.look,
    name: 'Rosa',
    tag: 'YOUR NEIGHBOR',
    title: "Earl's plant",
    pages: [
      'A woman is watching you from the end of the alley with her arms folded. Gardening gloves. No smile.',
      '"That was Earl\'s plant. Earl has been gone since March, so I suppose it is yours now."',
      '"You water the plants like you\'re angry at them. Here." She hands you a bag of fertilizer. "Next time, put this in the pot before the seed. I am Rosa. Do not waste it."',
    ],
    done: () => {
      giveItem('fert', 1);
      toast(
        'Rosa gave you fertilizer. Next time you plant, use it on the empty pot first for 2 extra bags.',
        'good',
      );
    },
  },
  {
    id: 'op2',
    ok: () => stt('sold') >= 1 && S.day <= 3,
    look: () => CONTACTS.dee.look,
    name: 'Lil Dee',
    tag: 'A DECISION',
    title: 'On credit',
    pages: [
      'A kid about sixteen falls in beside you like you have known each other for years.',
      '"I am Dee. I saw that sale. I got a guy who wants two bags, but I get paid Friday. Front me and you get double tomorrow. Swear on my bike."',
    ],
    pick: [
      {
        l: 'Front him two bags',
        fx: [
          ['−2 bags', 'dn'],
          ['Double tomorrow?', 'wa'],
        ],
        dis: () => countItem('bag_kush') < 2,
        f: () => {
          removeItem('bag_kush', 2);
          S.flags.opFront = S.day;
          return '"Tomorrow. Right here." He is gone before you can ask where he lives.';
        },
      },
      {
        l: 'Cash only',
        fx: [['Rep +2', 'up']],
        f: () => {
          S.flags.opFront = -1;
          addRep(2);
          return '"Cold." He grins anyway. "Okay. Okay. That is how a real one talks." Word gets around that you do not get played.';
        },
      },
    ],
    done: () => {
      // your first real goal, on screen from here on
      if (!S.pin && (S.gear.bag || 0) === 0) {
        const t = goalTargets().find((x) => x.k === 'gear' && x.id === 'bag');
        if (t) goalSet(t);
      }
    },
  },
];
function openingPlay(b, i = 0) {
  const last = i === b.pages.length - 1;
  const base = { style: 'scene', look: b.look(), name: b.name, tag: b.tag, title: b.title };
  const finish = () => {
    closeModal();
    if (b.done) b.done();
  };
  if (last && b.pick)
    return talk({
      ...base,
      text: `<p>${b.pages[i]}</p>`,
      choices: b.pick.map((c) => ({
        l: c.l,
        fx: c.fx,
        dis: !!(c.dis && c.dis()),
        f: () => {
          const line = c.f();
          talk({ ...base, text: `<p>${line}</p>`, choices: [{ l: 'Keep moving', f: finish }] });
        },
      })),
    });
  talk({
    ...base,
    text: `<p>${b.pages[i]}</p>`,
    choices: [{ l: last ? 'Got it' : 'Next', f: () => (last ? finish() : openingPlay(b, i + 1)) }],
  });
}
let openT = 0;
// About twice a second, from hookTick().
function openingTick() {
  if (++openT % 3 || S.day > 4) return;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  if (modalOpen || CS || S.scene !== 'town' || fishing || (typeof RUN !== 'undefined' && RUN)) return;
  const b = OPENING.find((o) => !S.flags[o.id] && o.ok());
  if (!b) return;
  S.flags[b.id] = S.day;
  openingPlay(b);
}
// Each morning: Dee settles up, one way or the other.
function openingDay() {
  const f = S.flags.opFront;
  if (!(f > 0) || S.day <= f) return;
  S.flags.opFront = 0;
  const pay = Math.round(2 * STRAINS.kush.base * 2);
  S.dirty += pay;
  led('sales', pay);
  addRep(3);
  sms(
    'Lil Dee',
    `Told you. ${fmt(pay)} under your cardboard, double like I said. My cousins want to meet you.`,
    'good',
  );
}
// The first dinner at home plays a scene (not during automated tests unless asked).
function openingDinner() {
  if (S.flags.opDinner) return;
  S.flags.opDinner = S.day;
  // something to come back for
  setTimeout(
    () =>
      sms(
        'Unknown number',
        "Saw you picked Earl's plant. Earl grew on that corner two years and never paid Nicky a dime. Ask Rosa what happened to Earl.",
        'bad',
      ),
    navigator.webdriver ? 0 : 9000,
  );
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  csWant('dinner1');
}
