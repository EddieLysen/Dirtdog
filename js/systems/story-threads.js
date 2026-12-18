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
  if (S.heat >= 70) caseAdd(4);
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
      'A gray sedan is parked across from your corner. It was there yesterday too.',
      'A woman in the driver seat holds a paper cup with both hands. Nice suit. Cheap shoes up on the dash.',
      'She looks right at you, writes something down, and pulls away without hurrying.',
    ],
    fx: () => caseAdd(5),
  },
  {
    id: 'w2',
    ch: 3,
    who: 'w',
    title: 'Coffee',
    pages: [
      'You are in line at the cart by the docks when somebody steps in behind you.',
      '"Nice sneakers." The woman from the sedan. "You pay cash for those?"',
      'She takes her coffee black, leaves a dollar in the jar, and walks off before you think of anything to say.',
    ],
  },
  {
    id: 'w3',
    ch: 4,
    who: 'w',
    title: 'Asking around',
    pages: [
      'Across the street, the woman in the suit is talking to one of your regulars.',
      () =>
        caseFile() >= 40
          ? 'He points down the block. Toward you. She nods like she already knew.'
          : 'He shrugs and keeps walking. She watches him go, then writes for a long time.',
      'She never looks your way. Driving off, she waves.',
    ],
  },
  {
    id: 'w4',
    ch: 5,
    who: 'w',
    title: 'A card',
    pages: [
      'There is a card tucked in your door when you wake up. No name on it. Just a phone number, handwritten.',
      'On the back: "When it falls apart, call me first."',
      () =>
        caseFile() >= 50
          ? 'Under that, smaller: "It is going to. I have most of it already."'
          : 'You turn it over twice. It goes in your jacket. Not the side with the drawing.',
    ],
  },
  {
    id: 'w5',
    ch: 7,
    who: 'w',
    title: 'The photo',
    pages: [
      'Your phone buzzes. Unknown number. A photo, nothing else.',
      'It is your family on the front steps. Nathan mid-laugh. Taken from across the street, through a windshield.',
      'A second message: "He lost a tooth. Left side." Then the number goes dead.',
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
      'Last night, at home. Nathan comes out of the laundry room holding a twenty he found in your jacket.',
      '"Are we rich now?"',
      () =>
        tone3(
          'You tell him it is for pizza Friday. He salutes and puts it on the fridge under his best magnet.',
          'You tell him to put it back. He does, slowly, looking at it the whole way.',
          'Jenn takes it out of his hand without a word and puts it in her\u2063 pocket. Nobody mentions it at dinner.',
        ),
    ],
  },
  {
    id: 'f2',
    ch: 2,
    who: 'jenn',
    title: 'Mud',
    pages: [
      'Last night, at home. Jenn is holding your shoes by the laces over the sink.',
      '"This is lot dirt. Flats dirt. What were you doing out by the vacant lots?"',
      () =>
        tone3(
          'You say you were helping a guy with his garden, which is almost true. She\u2063 laughs. "You? A garden?" She\u2063 rinses them anyway.',
          'You say work. She\u2063 waits for more. There is not any more. She\u2063 sets the shoes by the door.',
          '"Do not answer. I would rather not hear the version you have ready." She\u2063 leaves them in the sink.',
        ),
    ],
  },
  {
    id: 'f3',
    ch: 3,
    who: 'nathan',
    title: 'Cranes',
    pages: [
      'Last night, at home. Nathan has drawn the harbor: four cranes, a boat, and a stick figure with your hair.',
      '"That is you at work. Do you drive the big crane or the little one?"',
      () =>
        tone3(
          '"The biggest one." He adds a hat to the stick figure so everybody knows who is in charge.',
          '"I mostly carry things." He thinks about it and draws you a box.',
          'Jenn answers before you can. "Dad\u2061 does lots of jobs, baby." She\u2063 does not look at you when she\u2063 says it.',
        ),
    ],
  },
  {
    id: 'f4',
    ch: 4,
    who: 'jenn',
    title: 'The canyon',
    pages: [
      'Last night, at home. Jenn has a Pinewood Canyon brochure open on the counter.',
      '"One weekend. A cabin, a fire, no phone. Like normal people."',
      () =>
        tone3(
          'You say pick the weekend. She\u2063 circles one before you finish the sentence.',
          'You say soon. "Soon," she\u2063 repeats, and folds the brochure in half.',
          '"Forget it. You would spend the whole time looking at the road." The brochure goes in the junk drawer.',
        ),
    ],
  },
  {
    id: 'f5',
    ch: 5,
    who: 'nathan',
    title: 'A kid at school',
    pages: [
      'Last night, at home. Nathan is pushing peas around his plate.',
      '"There is a kid in my class from Hillcrest. He says his dad knows you. He said it like it was a secret."',
      () =>
        tone3(
          '"Lots of people know me. I am very popular." He rolls his eyes so hard he almost falls off the chair.',
          '"Small town." He nods, but he is still watching you when you look up.',
          'Jenn puts her\u2063 fork down. "Which dad, Nathan?" Nathan\'s peas stop moving.',
        ),
    ],
  },
  {
    id: 'f6',
    ch: 6,
    who: 'jenn',
    title: 'The old kitchen',
    pages: [
      'Last night, at home. Jenn is standing in the kitchen with a tape measure, not measuring anything.',
      '"I painted these cabinets when I was pregnant. You held the ladder and complained the whole time."',
      () =>
        tone3(
          '"I will hold the ladder at the new place too." She\u2063 smiles. "You will complain there too."',
          'You say the new place has a bigger kitchen. "I know it does," she\u2063 says. That is all she\u2063 says.',
          '"I am not sure I want what paid for the next one." The tape measure snaps shut.',
        ),
    ],
  },
  {
    id: 'f7',
    ch: 7,
    who: 'nathan',
    title: 'Too many rooms',
    pages: [
      'Last night, in the new house. You find Nathan asleep in the hallway outside your door with his blanket.',
      '"I could hear you through the wall at the old house. I can not hear anything here."',
      () =>
        tone3(
          'You carry him back and leave both doors open. In the morning his blanket is on your floor anyway.',
          'You walk him back to bed. He asks you to stay until he falls asleep. You stay most of it.',
          'Jenn is already there, lifting him up. "I have him." She\u2063 has had him for a while now.',
        ),
    ],
  },
  {
    id: 'f8',
    ch: 8,
    who: 'jenn',
    title: 'The car outside',
    pages: [
      'Last night, at home. Jenn is at the front window with the lights off.',
      '"That gray car has been on our street three nights this week. Tell me I am imagining it."',
      () =>
        tone3(
          'You tell her\u2062 the truth: you have seen it too, and you are handling it. She\u2063 takes your hand and keeps watching.',
          'You tell her\u2062 she\u2063 is imagining it. She\u2063 lets the curtain fall, then checks the deadbolt.',
          '"Do not bother. I already wrote down the plate." She\u2063 has. It is on the fridge, under Nathan\'s magnet.',
        ),
    ],
  },
  {
    id: 'f9',
    ch: 9,
    who: 'nathan',
    title: 'The Ferris wheel',
    pages: [
      'Yesterday, on the Boardwalk. Nathan wants the Ferris wheel. The man at the gate waves you both through.',
      '"Why did we not pay? And why does everybody here nod at you?"',
      () =>
        tone3(
          '"Because I tip well." At the top he decides he is going to tip well too, when he is big.',
          '"They are just being friendly." He counts the nods on the way back down. Eleven.',
          'He goes quiet at the top. "Mom\u2063 says not to ask you stuff like that." The wheel takes a long time to come around.',
        ),
    ],
  },
  {
    id: 'f10',
    ch: 10,
    who: 'jenn',
    title: 'Island lights',
    pages: [
      'Last night, on the back deck. Jenn is looking at the lights on Bayside across the water.',
      '"First it was the alley. Then the docks. Now you are out there. How far does this go?"',
      () =>
        tone3(
          '"Until we do not need it." She\u2063 leans on you. "Then pick the day. I mean an actual day."',
          '"Not much further." She\u2063 nods at the water like it said it instead of you.',
          '"That was not really a question." She\u2063 goes inside. The lights stay on over there all night.',
        ),
    ],
  },
  {
    id: 'f11',
    ch: 11,
    who: 'nathan',
    title: 'Before the big game',
    pages: [
      'Last night, at home. Nathan is in full uniform at nine at night, glove on, sitting on his bed.',
      '"What if I strike out and everybody is looking?"',
      () =>
        tone3(
          '"Then I will be the loudest one clapping." He makes you promise. You promise. He sleeps in the glove.',
          '"Everybody strikes out." He asks if you will be there this time. You say yes. He writes it on his hand.',
          '"You can sit in the car if you want. I will wave at the car."',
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
          'Big Mo is not counting anything today. That alone is strange.',
          '"My sister\'s boy, Darnell. Seventeen. Smart. He owes a man in the Flats fifteen hundred and he is too proud to tell his mother."',
          '"I can not be seen paying it. You can. Bring me the fifteen hundred and I will see it gets where it is going."',
        ],
      },
      {
        t: "Darnell's debt",
        need: { cash: 1500, talk: 'mo' },
        d: 'Bring Big Mo $1,500 (any cash).',
        give: { cash: 1500 },
        ask: '"Fifteen hundred. When you have it."',
        lines: [
          'Mo folds the money once and it disappears.',
          '"Paid by tonight. Now the harder part. Come back tomorrow."',
        ],
      },
      {
        t: 'What happens to Darnell',
        need: { talk: 'mo', choose: 'darnell' },
        d: 'Talk to Big Mo about his nephew.',
        ask: '"The kid wants to work for you now. Says he owes you. I told him it is your call."',
        pick: [
          {
            l: 'Send him back to school',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"He will hate you for a year." Mo almost smiles. "Then he will send you a graduation card. Good."',
          },
          {
            l: 'Put him on a corner',
            fx: [
              ['Karma −2', 'dn'],
              ['+$400', 'up'],
            ],
            k: -2,
            cash: 400,
            line: 'Mo looks at you for a long moment. "He is good at it. That is what scares me." He hands you the kid\'s first week.',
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
          '"Thirty years I grow tomatoes on that lot. Now a man in a tie says it is a parking structure by spring."',
          '"He says the soil is dead. Bring me six bags of fertilizer. I will show him dead."',
        ],
      },
      {
        t: 'Feed the lot',
        need: { carry: ['fert', 6], talk: 'rosa' },
        d: 'Bring Rosa 6 fertilizer.',
        give: { id: 'fert', n: 6 },
        ask: '"Six bags. The good kind from Boone\'s."',
        lines: [
          'Rosa works it into the beds with her bare hands.',
          '"Two weeks. Then we invite the man in the tie to lunch."',
        ],
      },
      {
        t: 'The man in the tie',
        need: { talk: 'rosa', choose: 'lot' },
        d: 'Talk to Rosa about the lot.',
        ask: '"He came. He ate two plates. He still wants the lot, but he will sell it. Twelve hundred. I have four."',
        pick: [
          {
            l: 'Cover the rest ($800)',
            fx: [
              ['Karma +2', 'up'],
              ['−$800', 'dn'],
            ],
            k: 2,
            cost: 800,
            line: 'She does not thank you. She hands you a tomato the size of a softball and goes back to weeding.',
          },
          {
            l: 'Have a word with him yourself',
            fx: [
              ['Karma −1', 'dn'],
              ['Heat +8', 'dn'],
            ],
            k: -1,
            heat: 8,
            line: 'The man in the tie decides parking is a bad investment. Rosa does not ask how. She plants garlic along the fence.',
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
          '"My sister Tasha got into the nursing program across the bay. First one of us to get into anything."',
          '"Deposit is two thousand and it has to be clean. A check. I have never written a check in my life."',
        ],
      },
      {
        t: 'The deposit',
        need: { clean: 2000, talk: 'dre' },
        d: 'Bring Dre $2,000 clean.',
        give: { cash: 2000, clean: true },
        ask: '"Two thousand, clean. Due Friday."',
        lines: [
          'Dre holds the envelope like it might go off.',
          '"She thinks I won it at the Tidewater. Let her think it."',
        ],
      },
      {
        t: 'Tasha knows',
        need: { talk: 'dre', choose: 'tasha' },
        d: 'Talk to Dre.',
        ask: '"She found out where it came from. She says she will give it back unless I walk away from the corner. All the way."',
        pick: [
          {
            l: 'Tell him to walk away',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"Then who runs the Flats for you?" He already knows you will figure it out. He takes the bus to orientation with her.',
          },
          {
            l: 'Tell him she will get over it',
            fx: [
              ['Karma −2', 'dn'],
              ['+$500', 'up'],
            ],
            k: -2,
            cash: 500,
            line: 'Dre nods slowly. "Yeah. She will." He hands you the week early. Tasha keeps the deposit and stops answering his calls.',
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
          '"Man named Whitlock. We ran a pawn shop in the nineties until he ran it without me. He is back and he wants my book of buyers."',
          '"I need him to think I am still small time. Bring me three phones. Junk phones. I will fill the window with garbage."',
        ],
      },
      {
        t: 'Fill the window',
        need: { carry: ['l_phone', 3], talk: 'sly' },
        d: 'Bring Sly 3 Smartphones (pickpocket locals and tourists).',
        give: { id: 'l_phone', n: 3 },
        ask: '"Three phones. The more cracked the better."',
        lines: [
          'Sly arranges them in the window like jewelry.',
          '"Now I look like a man with nothing worth stealing. Come back tomorrow."',
        ],
      },
      {
        t: 'Whitlock',
        need: { talk: 'sly', choose: 'whitlock' },
        d: 'Talk to Sly.',
        ask: '"He bought it. He is leaving town Friday with what he thinks is my book. It is a phone directory from 1998. Question is what I do when he finds out."',
        pick: [
          {
            l: 'Let him go and be done',
            fx: [['Karma +1', 'up']],
            k: 1,
            line: '"Thirty years I wanted to ruin him." Sly pulls the shutter up. "Turns out watching him drive off is enough."',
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
          'Victoria is holding a seating chart and a grudge.',
          '"The Hillcrest Children\'s Fund gala is Saturday. My supplier for the after-party has been arrested. Very inconsiderate."',
          '"Six bags of Velvet Violet. Discreet. And do not come dressed like that."',
        ],
      },
      {
        t: 'The after-party',
        need: { carry: ['bag_violet', 6], talk: 'vic' },
        d: 'Bring Victoria 6 Velvet Violet.',
        give: { id: 'bag_violet', n: 6 },
        ask: '"Six of the Violet. Before Saturday."',
        lines: [
          'Victoria puts them in a handbag that costs more than your first apartment.',
          '"You have saved the evening. Come by after. I may have something for you."',
        ],
      },
      {
        t: 'What the gala raised',
        need: { talk: 'vic', choose: 'gala' },
        d: 'Talk to Victoria.',
        ask: '"We raised ninety thousand for the children. The board would like to thank our anonymous sponsor. That is you, darling. Do you want the plaque or the cash equivalent?"',
        pick: [
          {
            l: 'Leave it with the fund',
            fx: [['Karma +2', 'up']],
            k: 2,
            line: '"How novel." She looks at you differently. "I will tell people you are in imports. They adore imports."',
          },
          {
            l: 'Take the cash',
            fx: [
              ['Karma −1', 'dn'],
              ['+$2,500 clean', 'up'],
            ],
            k: -1,
            cleanCash: 2500,
            line: '"Naturally." She writes a check from the fund with a gold pen and does not blink. Neither do you.',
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
