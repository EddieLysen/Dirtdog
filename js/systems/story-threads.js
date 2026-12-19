'use strict';
// ---------- STORY THREADS ----------
// Three light layers on top of the main story. None of them add chores.
//  1. The watcher: a woman in a gray sedan shows up from Chapter 3 in short scenes, and a "case file"
//     grows when you play sloppy. Teal puts a name to her in Chapter 8.
//  2. Family scenes: one short moment with Jenn or Nathan per chapter that reflects how home is going.
//  3. Contact stories: three-step stories for Big Mo, Dre, Sly, Rosa and Victoria, one at a time.
// Save: S.beats { id: day played }, S.caseFile 0..100, S.cst { active, st: { key: step } }.

// ---- the case file ----
const caseFile = () => (S && S.caseFile) || 0;
function caseAdd(n) {
  if (!S || S.story.ch < 2) return;
  const b = caseFile();
  S.caseFile = clamp(b + n, 0, 100);
  for (const th of [25, 50, 75])
    if (b < th && S.caseFile >= th)
      toast(
        th === 25
          ? 'You get the feeling somebody is keeping notes on you.'
          : th === 50
            ? "Somebody's file on you is getting thick. Heat won't drop below 10."
            : "You're being watched every day now. Heat won't drop below 20.",
        'bad',
      );
}
const caseFloor = () => (caseFile() >= 75 ? 20 : caseFile() >= 50 ? 10 : 0);
const caseName = () => {
  const c = caseFile();
  return c >= 75 ? 'Thick' : c >= 50 ? 'Growing' : c >= 25 ? 'A few pages' : c > 0 ? 'Thin' : 'Nothing yet';
};
function caseLine() {
  if (S.story.ch < 2 && !caseFile()) return '';
  const who = S.story.ch >= 8 ? "Agent Hollis's file on you" : "Somebody's file on you";
  return `<div class="item"><div style="flex:1"><b>${who}</b> <span class="k">· ${caseName()}. Busts, overdoses and ending a day with high heat add pages. Quiet days take them out. At half full, heat stops dropping below 10; at three quarters, 20.</span>${bar(caseFile(), 'linear-gradient(#ff9a8a,#c03a3a)')}</div></div>`;
}
// Each night: sloppy days add pages, quiet days remove one.
function caseDay() {
  if (S.story.ch < 2) return;
  if (S.heat >= BAL.heatAt.caseUp) caseAdd(4);
  else if (S.heat < 25) caseAdd(-1);
  S.heat = Math.max(S.heat, caseFloor());
}

// ---- scenes that just happen ----
const WATCHER = {
  id: 'hollis',
  skin: '#e0a982',
  hair: '#3a2a22',
  style: 'bun',
  top: '#3a3a4a',
  ts: 'jacket',
  inner: '#f3ead8',
  pants: '#2a2a3a',
  shoes: '#6a4a2a',
};
const famTone = () => {
  const love = S.home ? S.home.love : 50,
    sus = S.fl ? S.fl.sus : 0;
  return love < 35 || sus >= 60 ? 'cold' : love >= 60 && sus < 40 ? 'warm' : 'mid';
};
// tone lines: [warm, mid, cold]
const tone3 = (w, m, c) => ({ warm: w, mid: m, cold: c })[famTone()];
const BEATS = [
  // --- the watcher ---
  {
    id: 'w1',
    ch: 2,
    who: 'w',
    title: 'A gray sedan',
    pages: [
      'The same gray sedan is parked across the street.',
      'The woman inside is drinking coffee and looking at her phone.',
      'She looks up as you pass.',
    ],
    fx: () => caseAdd(5),
  },
  {
    id: 'w2',
    ch: 3,
    who: 'w',
    title: 'Coffee',
    pages: [
      "You're waiting for coffee at the docks. The woman from the sedan joins the line.",
      '"Morning. You work around here?"',
      'She takes her coffee and leaves.',
    ],
  },
  {
    id: 'w3',
    ch: 4,
    who: 'w',
    title: 'Asking around',
    pages: [
      'Across the street, the woman stops to talk to one of your regulars.',
      () =>
        caseFile() >= 40
          ? 'He points in your direction. She thanks him.'
          : 'He shakes his head and walks off. She makes a note.',
      'She gets back into the sedan without looking your way.',
    ],
  },
  {
    id: 'w4',
    ch: 5,
    who: 'w',
    title: 'A card',
    pages: [
      'You find a card tucked in your door. A phone number is written on the back.',
      '"I\'d like to talk. Call me."',
      () => (caseFile() >= 50 ? '"Agent Hollis."' : 'You put the card in your jacket.'),
    ],
  },
  {
    id: 'w5',
    ch: 7,
    who: 'w',
    title: 'The photo',
    pages: [
      'Your phone buzzes. Unknown number.',
      "It's a photo of Jenn and Nathan on the front steps.",
      'A second message: "I\'d like you to think about who else this affects."',
    ],
    fx: () => caseAdd(5),
  },
  // --- family, one per chapter ---
  {
    id: 'f1',
    ch: 1,
    who: 'nathan',
    title: 'Twenty dollars',
    pages: [
      'Nathan finds a twenty in your jacket.',
      '"Are we rich now?"',
      () =>
        tone3(
          "You tell him it's for pizza Friday. He sticks it on the fridge.",
          'He puts it back. "Okay."',
          'Jenn takes the bill from him. "I\'ll hold on to that."',
        ),
    ],
  },
  {
    id: 'f2',
    ch: 2,
    who: 'jenn',
    title: 'Mud',
    pages: [
      'Jenn holds up your muddy shoes.',
      '"What were you doing in the Flats?"',
      () =>
        tone3(
          '"Helping somebody with their garden." She\u2063 laughs. "You? Seriously?"',
          '"Work." She\u2063 waits for you to explain.',
          '"Never mind. Leave them outside next time."',
        ),
    ],
  },
  {
    id: 'f3',
    ch: 3,
    who: 'nathan',
    title: 'Cranes',
    pages: [
      'Nathan shows you his drawing of the Harbor.',
      '"Do you drive the little crane or the HUGE one?"',
      () =>
        tone3(
          '"The huge one." He draws a hard hat on you.',
          '"I mostly carry things." He adds a box to the drawing.',
          '"Dad\u2061 does lots of jobs, bud," Jenn says.',
        ),
    ],
  },
  {
    id: 'f4',
    ch: 4,
    who: 'jenn',
    title: 'The canyon',
    pages: [
      'Jenn shows you a brochure for Pinewood Canyon.',
      '"Can we get away for a weekend? Just us and Nathan."',
      () =>
        tone3(
          '"Pick a weekend." She\u2063 grabs a pen.',
          '"Soon." She\u2063 folds the brochure. "Okay."',
          '"Forget it. We\'ll go another time."',
        ),
    ],
  },
  {
    id: 'f5',
    ch: 5,
    who: 'nathan',
    title: 'A kid at school',
    pages: [
      'Nathan pushes his peas around.',
      '"This kid at school says his dad knows you. He\'s from Hillcrest."',
      () =>
        tone3(
          '"I\'m very popular." Nathan rolls his eyes.',
          '"Small town." He goes back to eating.',
          'Jenn puts her\u2063 fork down. "What\'s his dad\'s name?"',
        ),
    ],
  },
  {
    id: 'f6',
    ch: 6,
    who: 'jenn',
    title: 'The old kitchen',
    pages: [
      'Jenn looks around the old kitchen.',
      '"Remember painting these cabinets? You complained about holding the ladder for two hours."',
      () =>
        tone3(
          '"I\'ll complain in the new house too." She\u2063 laughs.',
          '"The new kitchen\'s bigger." "I know."',
          '"I like the new house. I just don\'t like how we got it."',
        ),
    ],
  },
  {
    id: 'f7',
    ch: 7,
    who: 'nathan',
    title: 'Too many rooms',
    pages: [
      'Nathan has fallen asleep outside your bedroom with his blanket.',
      '"I can hear you in the old house. It\'s too quiet here."',
      () =>
        tone3(
          'You carry him back to bed and leave the doors open.',
          'He asks you to stay until he falls asleep. You do.',
          'Jenn picks him up. "I\'ve got him. Go on."',
        ),
    ],
  },
  {
    id: 'f8',
    ch: 8,
    who: 'jenn',
    title: 'The car outside',
    pages: [
      'Jenn stands at the front window.',
      '"That same car\'s out there again. Do you know who\'s in it?"',
      () =>
        tone3(
          '"I\'ve seen it too." She\u2063 takes your hand.',
          '"It\'s probably nothing." She\u2063 closes the curtains.',
          '"I wrote the plate down. It\'s on the fridge."',
        ),
    ],
  },
  {
    id: 'f9',
    ch: 9,
    who: 'nathan',
    title: 'The Ferris wheel',
    pages: [
      'The Ferris wheel attendant waves you and Nathan through.',
      '"Why didn\'t we have to pay?"',
      () =>
        tone3(
          '"They know me." Nathan waves back at the attendant.',
          '"They\'re being nice." He grins.',
          '"Mom\u2063 says I\'m not supposed to ask about that stuff."',
        ),
    ],
  },
  {
    id: 'f10',
    ch: 10,
    who: 'jenn',
    title: 'Island lights',
    pages: [
      'Jenn joins you on the deck overlooking Bayside.',
      '"So what\'s next? Another business? Another house?"',
      () =>
        tone3(
          '"Until we have enough." "How much is enough?"',
          '"Not much more." She\u2063 looks out at the bay.',
          '"I wasn\'t asking about the money."',
        ),
    ],
  },
  {
    id: 'f11',
    ch: 11,
    who: 'nathan',
    title: 'Before the big game',
    pages: [
      "Nathan sits on his bed in tomorrow's uniform.",
      '"What if I miss the ball? In front of everybody?"',
      () =>
        tone3(
          '"Then I\'ll clap anyway." He holds out his pinky.',
          '"Everyone misses." "You\'ll be there though, right?"',
          '"You could watch from the car if you have to work."',
        ),
    ],
  },
];
const beatWho = (b) =>
  b.who === 'w'
    ? {
        look: WATCHER,
        name: S.story.ch >= 8 ? 'Agent Hollis' : 'The woman in the suit',
        tag: 'SOMEBODY IS WATCHING',
      }
    : b.who === 'nathan'
      ? { look: NATHAN, name: 'Nathan', tag: 'FAMILY' }
      : { look: JENN, name: 'Jenn', tag: 'FAMILY' };
function beatDue() {
  S.beats = S.beats || {};
  // one a day at most, the day after a chapter starts at the earliest
  if (Object.values(S.beats).includes(S.day)) return null;
  return (
    BEATS.find(
      (b) =>
        !S.beats[b.id] &&
        S.story.ch >= b.ch &&
        (b.who === 'w' || (!flAway() && S.flags.metFamily)) &&
        // a watcher scene makes no sense once Teal has named her and the task force is on you
        !(b.who === 'w' && S.story.ch >= 9),
    ) || null
  );
}
function beatPlay(b, i = 0) {
  // what they remember about your last promise comes first
  if (i === 0 && !b.mem && b.who !== 'w') {
    const m = promMemory(b.who);
    if (m) b = { ...b, mem: true, pages: [m, ...b.pages] };
  }
  const w = beatWho(b),
    last = i === b.pages.length - 1,
    pg = b.pages[i];
  talk({
    style: 'scene',
    look: w.look,
    name: w.name,
    tag: w.tag,
    title: b.title,
    text: `<p>${typeof pg === 'function' ? pg() : pg}</p>`,
    choices: [
      {
        l: last ? 'Keep moving' : 'Next',
        f: () => {
          if (!last) return beatPlay(b, i + 1);
          closeModal();
          if (b.fx) b.fx();
        },
      },
    ],
  });
}
let beatT = 0;
// Called about twice a second from hookTick(): plays a due scene when you're just walking around in daylight.
function beatTick() {
  if (++beatT % 4) return;
  // automated tests drive scenes themselves
  if (typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn) return;
  if (modalOpen || CS || S.scene !== 'town' || fishing || (typeof RUN !== 'undefined' && RUN)) return;
  if (S.day < 2) return;
  const h = S.min / 60;
  if (h < 8 || h > 20 || (S.car && S.car.px == null)) return;
  const b = beatDue();
  if (!b) return;
  S.beats[b.id] = S.day;
  beatPlay(b);
}

// ---- contact stories ----
// step kinds: talk (just a scene), give {id,n} or {cash,clean}, pick (final choice; each choice has karma and a line)
const CST = {
  mo: {
    t: "Mo's Nephew",
    open: () => S.story.ch >= 1 && stt('sold') >= 40,
    need: 'Sell 40 bags and reach Chapter 2.',
    rw: 'Board deliveries pay 15% more, 2 Cred, 1 crate key',
    perk: 'Mo vouches for you: board deliveries pay 15% more.',
    steps: [
      {
        t: 'Something on his mind',
        need: { talk: 'mo' },
        d: "Big Mo, outside Adel's Exchange, wants a word.",
        lines: [
          'Mo puts his phone down.',
          '"My nephew, Darnell. Seventeen. He\'s got himself into a fifteen-hundred-dollar mess."',
          '"I can\'t be the one paying it. Bring me fifteen hundred and I\'ll arrange it."',
        ],
      },
      {
        t: "Darnell's debt",
        need: { cash: 1500, talk: 'mo' },
        d: 'Bring Big Mo $1,500 (any cash).',
        give: { cash: 1500 },
        ask: '"Fifteen hundred. Whenever you\'ve got it."',
        lines: ['Mo puts the money away.', '"I\'ll sort it tonight. Come see me tomorrow."'],
      },
      {
        t: 'What happens to Darnell',
        need: { talk: 'mo', choose: 'darnell' },
        d: 'Talk to Big Mo about his nephew.',
        ask: '"He wants to work for you now. Thinks he owes you something."',
        pick: [
          {
            l: 'Send him back to school',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"Good. His mother\'s gonna thank you. Eventually, maybe he will too."',
          },
          {
            l: 'Put him on a corner',
            fx: [
              ['Karma −2', 'dn'],
              ['+$400', 'up'],
            ],
            k: -2,
            cash: 400,
            line: "Mo hands you the first week's money. \"He's a smart kid. That's what worries me.\"",
          },
        ],
      },
    ],
  },
  rosa: {
    t: "Rosa's Lot",
    open: () => S.story.ch >= 2 && stt('harvested') >= 20,
    need: 'Harvest 20 plants and reach Chapter 3.',
    rw: 'Seeds cost 10% less, 2 Cred, 1 crate key',
    perk: "Rosa's cuttings: seeds cost 10% less.",
    steps: [
      {
        t: 'A notice on the fence',
        need: { talk: 'rosa' },
        d: 'Rosa, at the end of your alley, is reading something.',
        lines: [
          'Rosa has a paper in one hand and her reading glasses in the other.',
          '"Thirty years I\'ve had this garden. Now some clown wants to build a car park."',
          '"Says the soil\'s no good. Bring me six bags of fertilizer. We\'ll see about that."',
        ],
      },
      {
        t: 'Feed the lot',
        need: { carry: ['fert', 6], talk: 'rosa' },
        d: 'Bring Rosa 6 fertilizer.',
        give: { id: 'fert', n: 6 },
        ask: '"Six bags from Boone\'s. That\'s all I need."',
        lines: [
          'Rosa works it into the beds with her bare hands.',
          '"Two weeks. Then he\'s coming over for lunch."',
        ],
      },
      {
        t: 'The man in the tie',
        need: { talk: 'rosa', choose: 'lot' },
        d: 'Talk to Rosa about the lot.',
        ask: '"He ate two plates and still wants the lot. Says he\'ll sell for twelve hundred. I\'ve got four hundred."',
        pick: [
          {
            l: 'Cover the rest ($800)',
            fx: [
              ['Karma +2', 'up'],
              ['−$800', 'dn'],
            ],
            k: 2,
            cost: 800,
            line: 'Rosa hands you an enormous tomato. "Take a few more home. For the kid."',
          },
          {
            l: 'Have a word with him yourself',
            fx: [
              ['Karma −1', 'dn'],
              ['Heat +8', 'dn'],
            ],
            k: -1,
            heat: 8,
            line: 'The developer backs out. Rosa gets to work planting garlic.',
          },
        ],
      },
    ],
  },
  dre: {
    t: "Dre's Sister",
    open: () => S.story.ch >= 3 && stt('sold') >= 150,
    need: 'Sell 150 bags and reach Chapter 4.',
    rw: 'Crew wages 15% lower, 2 Cred, 1 crate key',
    perk: 'Dre vouches for you: crew work for 15% less.',
    steps: [
      {
        t: 'Not about business',
        need: { talk: 'dre' },
        d: 'Dre, on the corner in the Flats, needs to ask you something.',
        lines: [
          'Dre waits until the corner is empty.',
          '"Tasha got into nursing school. My little sister. Can you believe that?"',
          '"They need a two-thousand-dollar clean deposit. I don\'t have it."',
        ],
      },
      {
        t: 'The deposit',
        need: { clean: 2000, talk: 'dre' },
        d: 'Bring Dre $2,000 clean.',
        give: { cash: 2000, clean: true },
        ask: '"Two thousand dollars. Friday."',
        lines: [
          'Dre checks the envelope, then checks it again.',
          '"She doesn\'t need to know about all this."',
        ],
      },
      {
        t: 'Tasha knows',
        need: { talk: 'dre', choose: 'tasha' },
        d: 'Talk to Dre.',
        ask: '"She found out. Won\'t take it unless I leave the corner."',
        pick: [
          {
            l: 'Tell him to walk away',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"You\'re sure? Alright." Dre heads to Tasha\'s orientation.',
          },
          {
            l: 'Tell him she will get over it',
            fx: [
              ['Karma −2', 'dn'],
              ['+$500', 'up'],
            ],
            k: -2,
            cash: 500,
            line: "Dre hands you the week's money. Tasha hasn't answered his calls.",
          },
        ],
      },
    ],
  },
  sly: {
    t: "Sly's Old Partner",
    open: () => S.story.ch >= 3 && stt('picks') + stt('cars') + stt('burgs') >= 12,
    need: 'Pull 12 thefts and reach Chapter 4.',
    rw: 'Lab kits cost 25% less, 2 Cred, 1 crate key',
    perk: 'Sly owes you: lab kits cost 25% less.',
    steps: [
      {
        t: 'A face from before',
        need: { talk: 'sly' },
        d: 'Sly, outside his shop in the Flats, keeps checking the street.',
        lines: [
          'Sly has the shutter half down in the middle of the day.',
          '"Whitlock. We had a pawn shop together in the nineties. He took everything. Now he\'s back."',
          '"Bring me three old phones. I need a few things for the window."',
        ],
      },
      {
        t: 'Fill the window',
        need: { carry: ['l_phone', 3], talk: 'sly' },
        d: 'Bring Sly 3 Smartphones (pickpocket locals and tourists).',
        give: { id: 'l_phone', n: 3 },
        ask: '"Three phones. Any condition."',
        lines: [
          'Sly puts the phones on display.',
          '"Perfect. Looks like nobody\'s bought anything since 2004."',
        ],
      },
      {
        t: 'Whitlock',
        need: { talk: 'sly', choose: 'whitlock' },
        d: 'Talk to Sly.',
        ask: "\"He's leaving Friday. Thinks he's got my book. It's a phone directory from '98.\"",
        pick: [
          {
            l: 'Let him go and be done',
            fx: [['Karma +1', 'up']],
            k: 1,
            line: '"Thirty years I waited for this. Turns out I\'m just glad he\'s gone."',
          },
          {
            l: 'Tip the cops about his trunk',
            fx: [
              ['Karma −1', 'dn'],
              ['Heat −15', 'up'],
            ],
            k: -1,
            heat: -15,
            line: 'Whitlock makes it four blocks. The police are very interested in his trunk, and for a few days nobody is interested in you.',
          },
        ],
      },
    ],
  },
  vic: {
    t: "Victoria's Gala",
    open: () => S.story.ch >= 6 && S.visited.hill,
    need: 'Reach Chapter 7 and visit Hillcrest.',
    rw: 'Hillcrest buyers pay 8% more, 2 Cred, 1 crate key',
    perk: 'Victoria talks you up: Hillcrest buyers pay 8% more.',
    steps: [
      {
        t: 'An invitation, sort of',
        need: { talk: 'vic' },
        d: 'Victoria, outside the Boutique in Hillcrest, is in a mood.',
        lines: [
          'Victoria studies a seating chart.',
          '"The Children\'s Fund gala is Saturday. The after-party\'s become a small logistical disaster."',
          '"Six Velvet Violet. And please wear something appropriate."',
        ],
      },
      {
        t: 'The after-party',
        need: { carry: ['bag_violet', 6], talk: 'vic' },
        d: 'Bring Victoria 6 Velvet Violet.',
        give: { id: 'bag_violet', n: 6 },
        ask: '"Six by Saturday, dear."',
        lines: [
          'Victoria closes her handbag.',
          '"That\'s one less thing to worry about. Come by after the gala."',
        ],
      },
      {
        t: 'What the gala raised',
        need: { talk: 'vic', choose: 'gala' },
        d: 'Talk to Victoria.',
        ask: '"Ninety thousand for the children. The board wants to thank you. Plaque or payment?"',
        pick: [
          {
            l: 'Leave it with the fund',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"A plaque. How refreshing. I\'ll tell them you\'re in imports."',
          },
          {
            l: 'Take the cash',
            fx: [
              ['Karma −1', 'dn'],
              ['+$2,500 clean', 'up'],
            ],
            k: -1,
            cleanCash: 2500,
            line: 'Victoria writes the check. "Of course."',
          },
        ],
      },
    ],
  },
};
const CST_KEYS = Object.keys(CST);
const cst = () => S.cst || (S.cst = { active: null, st: {} });
const cstStep = (k) => cst().st[k] || 0;
const cstDone = (k) => cstStep(k) >= CST[k].steps.length;
const cstPerk = (k) => !!(S && S.cst && cstDone(k));
const cstCount = () => CST_KEYS.filter(cstDone).length;
// Does this contact have a story scene for you right now?
const cstWants = (k) => {
  if (!CST[k] || cstDone(k)) return false;
  const a = cst().active;
  return a === k || (!a && CST[k].open());
};
function cstPages(name, look, title, lines, done) {
  const go = (i) =>
    talk({
      style: 'scene',
      look,
      name,
      tag: 'CONTACT STORY',
      title,
      text: `<p>${lines[i]}</p>`,
      choices: [
        {
          l: i === lines.length - 1 ? 'Got it' : 'Next',
          f: () => (i === lines.length - 1 ? (closeModal(), done && done()) : go(i + 1)),
        },
      ],
    });
  go(0);
}
function cstFinish(k) {
  const Q = CST[k];
  cst().active = null;
  S.cred += 2;
  giveKey(1);
  celebrate({
    kind: 'ch',
    kicker: 'CONTACT STORY COMPLETE',
    title: Q.t,
    col: '#4ad6ff',
    listHead: 'YOU GOT',
    list: [Q.perk, '2 Cred', '1 crate key'],
    sound: 'rare',
  });
}
// From contactMenu(): returns true when it took over the conversation.
function cstTalk(k) {
  if (!cstWants(k)) return false;
  const Q = CST[k],
    C = CONTACTS[k],
    i = cstStep(k),
    stp = Q.steps[i],
    C2 = cst();
  const adv = () => {
    C2.st[k] = i + 1;
    C2.day = S.day;
    if (cstDone(k)) cstFinish(k);
    else toast(`${Q.t}: ${Q.steps[i + 1].t}. ${Q.steps[i + 1].d}`, 'good');
  };
  if (i > 0 && C2.day === S.day && !stp.give) {
    cstPages(C.name, C.look, Q.t, ['"Not yet. Come back tomorrow."']);
    return true;
  }
  if (stp.pick) {
    talk({
      style: 'scene',
      look: C.look,
      name: C.name,
      tag: 'CONTACT STORY',
      title: Q.t,
      text: `<p>${stp.ask}</p>`,
      choices: stp.pick.map((c) => ({
        l: c.l,
        fx: c.fx,
        dis: !!(c.cost && S.dirty + S.clean < c.cost),
        f: () => {
          if (c.cost) pay(c.cost);
          if (c.cash) S.dirty += c.cash;
          if (c.cleanCash) S.clean += c.cleanCash;
          if (c.heat) S.heat = clamp(S.heat + c.heat, 0, 100);
          addKarma(c.k);
          cstPages(C.name, C.look, Q.t, [c.line], adv);
        },
      })),
    });
    return true;
  }
  if (stp.give) {
    const g = stp.give,
      have = g.cash ? (g.clean ? S.clean : S.clean + S.dirty) : countItem(g.id),
      need = g.cash || g.n,
      what = g.cash ? `${fmt(g.cash)}${g.clean ? ' clean' : ''}` : `${g.n} ${ITEMS[g.id].name}`;
    talk({
      style: 'scene',
      look: C.look,
      name: C.name,
      tag: 'CONTACT STORY',
      title: Q.t,
      text: `<p>${stp.ask}</p><p class="k">You have ${g.cash ? fmt(have) : have} of ${g.cash ? fmt(need) : need}.</p>`,
      choices: [
        {
          l: `Hand over ${what}`,
          dis: have < need,
          f: () => {
            if (g.cash) g.clean ? (S.clean -= g.cash) : pay(g.cash);
            else removeItem(g.id, g.n);
            cstPages(C.name, C.look, Q.t, stp.lines, adv);
          },
        },
        { l: 'Not yet', f: closeModal },
      ],
    });
    return true;
  }
  C2.active = k;
  cstPages(C.name, C.look, Q.t, stp.lines, adv);
  return true;
}
// Journal → Side: the contact stories under the side stories.
function cstTab() {
  const a = cst().active;
  return (
    `<div class="lbl" style="margin-top:14px">Contact stories · one at a time</div>` +
    CST_KEYS.map((k) => {
      const Q = CST[k],
        done = cstDone(k),
        open = done || a === k || Q.open(),
        i = cstStep(k);
      return `<div class="item" style="${open ? '' : 'opacity:.55'}"><div><b style="color:${done ? 'var(--wood2)' : 'var(--cyan)'}">${Q.t}</b> <span class="k">· ${CONTACTS[k].name}</span> ${done ? '<span class="up">DONE</span>' : a === k ? '<span class="up">ACTIVE</span>' : ''}<br>${
        done
          ? `<span class="k">${Q.perk}</span>`
          : !open
            ? `<span class="k">Locked. ${Q.need}</span>`
            : a && a !== k
              ? `<span class="k">Finish ${CST[a].t} first.</span>`
              : `<b>${Q.steps[i].t}</b> <span class="k">· ${Q.steps[i].d}</span>`
      }<br><span class="k">Reward: ${Q.rw}</span></div></div>`;
    }).join('')
  );
}
