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
  setTimeout(() => toast('The old pot cracks apart in your hands.'), 400);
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
      'A woman in gardening gloves watches from the end of the alley.',
      "\"That was Earl's. Haven't seen him since March. I suppose it's yours now.\"",
      '"I\'m Rosa. Here, try this next time." She hands you fertilizer. "Before the seed goes in. And don\'t drown it."',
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
      'A kid, maybe sixteen, walks up beside you.',
      '"I\'m Dee. Look, I got a favor to ask. Two bags on credit. I\'ll pay you double tomorrow."',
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
          return '"Seriously? Alright. Tomorrow then." He takes off.';
        },
      },
      {
        l: 'Cash only',
        fx: [['Rep +2', 'up']],
        f: () => {
          S.flags.opFront = -1;
          addRep(2);
          return '"Alright, damn. Had to ask." He grins and walks off. Word gets around.';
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
onTick(() => openingTick(), 120);
// About twice a second (a tick hook, see DAY HOOKS in js/core/helpers.js).
function openingTick() {
  if (++openT % 3 || S.day > 4) return;
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  if (modalOpen || CS || S.scene !== 'town' || fishing || (typeof RUN !== 'undefined' && RUN)) return;
  const b = OPENING.find((o) => !S.flags[o.id] && o.ok());
  if (!b) return;
  S.flags[b.id] = S.day;
  openingPlay(b);
}
onMorning(() => openingDay(), 40);
// Each morning: Dee settles up, one way or the other.
function openingDay() {
  const f = S.flags.opFront;
  if (!(f > 0) || S.day <= f) return;
  S.flags.opFront = 0;
  const pay = Math.round(2 * STRAINS.kush.base * 2);
  S.dirty += pay;
  led('sales', pay);
  addRep(3);
  sms('Lil Dee', `told you lol. ${fmt(pay)} under your tarp. my cousins wanna meet you`, 'good');
}
// The first dinner at home plays a scene (not during automated tests unless asked).
function openingDinner() {
  if (S.flags.opDinner) return;
  S.flags.opDinner = S.day;
  drawingGive();
  // something to come back for
  setTimeout(
    () =>
      sms(
        'Unknown number',
        'that was earls corner for 2 years. never paid nicky. ask rosa about him sometime',
        'bad',
      ),
    navigator.webdriver ? 0 : 9000,
  );
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  csWant('dinner1');
}

// A save that is owed Nathan's drawing (see migrate() in js/state/migrate.js) gets it on the next tick.
onTick(() => {
  if (S.flags.drawing === 'owed') {
    S.flags.drawing = '';
    drawingGive();
  }
}, 70);
// ---- Nathan's drawing ----
// S.flags.drawing: 'kept' (in your jacket) then 'framed' (over the fireplace at Hillcrest).
function drawingGive() {
  if (S.flags.drawing) return;
  S.flags.drawing = 'kept';
  giveItem('nathan_drawing', 1);
  setTimeout(() => toast("Nathan's drawing is in your backpack.", 'lvl'), 2500);
}
const drawingCanHang = () => S.scene === 'mansion' && S.flags.drawing === 'kept';
function drawingHang() {
  S.flags.drawing = 'framed';
  // wherever it ended up, it comes out of storage and goes on the wall
  if (countItem('nathan_drawing')) removeItem('nathan_drawing', countItem('nathan_drawing'));
  for (const k in S.chests)
    (S.chests[k] || []).forEach((s, i) => s && s.id === 'nathan_drawing' && (S.chests[k][i] = null));
  loveUp(10);
  talk({
    style: 'scene',
    look: NATHAN,
    name: 'Nathan',
    tag: 'THE HOUSE ON THE HILL',
    title: 'Over the fireplace',
    text: `<p>You frame the drawing and hang it over the fireplace.</p><p>Nathan looks up at it. "Okay, now we gotta get the pool."</p><p class="k">Family bond up.</p>`,
    choices: [{ l: 'Get him a pool someday', f: closeModal }],
  });
}
function drawingLook() {
  toast("Nathan's drawing of the family, the dog and the house on the hill.");
}
// the frame on the wall (interior pixels)
function drawingFrame(g, ox, oy) {
  if (S.scene !== 'mansion' || S.flags.drawing !== 'framed') return;
  const x = 15 * T + 8 - ox,
    y = 2 * T - 30 - oy,
    R = (a, b, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x + a, y + b, w, h);
    };
  R(0, 0, 16, 14, '#140c14');
  R(1, 1, 14, 12, '#c9a54a');
  R(2, 2, 12, 10, '#f3ead8');
  R(3, 8, 10, 3, '#6ab04a'); // grass
  R(6, 4, 6, 5, '#e86a5a'); // the house
  R(7, 3, 4, 1, '#8a3a2a');
  R(3, 6, 1, 3, '#3a4a8a'); // three of you
  R(4, 7, 1, 2, '#c95a8a');
  R(5, 8, 1, 1, '#3a8a5a');
  R(12, 9, 2, 1, '#4aa0e0'); // the pool
}
