'use strict';
// ---------- HOME: JENN & NATHAN ----------
const JENN = {
  id: 'jenn',
  skin: '#e8b890',
  hair: '#6a3a22',
  style: 'long',
  top: '#3a9a8a',
  ts: 'jacket',
  inner: '#f3ead8',
  pants: '#3a4a6a',
  shoes: '#f3ead8',
};
const NATHAN = {
  id: 'nathan',
  skin: '#e8b890',
  hair: '#c8a060',
  style: 'short',
  top: '#2a6ac0',
  ts: 'tee',
  pants: '#3a3a4a',
  shoes: '#e83a3a',
};
const peopleIn = (sc) => (flAway() ? [] : peopleIn0(sc));
const peopleIn0 = (sc) =>
  famOut && S.fam && (S.fam.jenn || S.fam.nathan)
    ? (sc === 'home' && !S.flags.movedIn
        ? INTERIORS.home.people
        : sc === 'mansion' && S.flags.movedIn
          ? [
              ['jenn', 8, 9.4],
              ['nathan', 4, 11],
            ]
          : []
      ).filter((p) => !S.fam[p[0]])
    : sc === 'home' && !S.flags.movedIn
      ? INTERIORS.home.people
      : sc === 'mansion' && S.flags.movedIn
        ? [
            ['jenn', 8, 9.4],
            ['nathan', 4, 11],
          ]
        : [];
const homeScene = () => (S.flags.movedIn ? 'mansion' : 'home');
const KEEPSAKES = [
  [50, 't_hook'],
  [75, 't_photo'],
  [95, 't_locket'],
];
function loveUp(n, why) {
  const H = S.home;
  const b = H.love;
  H.love = clamp(H.love + n, 0, 100);
  for (const [th, id] of KEEPSAKES)
    if (b < th && H.love >= th && !H.got[id]) {
      H.got[id] = true;
      giveItem(id, 1);
      setTimeout(() => toast(`Keepsake: ${ITEMS[id].name}! ${TRINKETS[id].d}`, 'lvl'), 500);
    }
}
const hr = () => S.min / 60;
function homeLines(who) {
  const H = S.home,
    heat = S.heat > 60;
  if (who === 'jenn') {
    if (heat)
      return pick([
        '"You look wound up. Whatever it is, leave it at the door, okay?"',
        '"Sit. Breathe. You\'re home now."',
      ]);
    if (H.love >= 80)
      return pick([
        '"We\'re proud of you. You know that, right?"',
        '"Nathan told his whole class his dad\u2061 is the best fisherman in Port Paloma."',
        '"Whatever happens out there, this is where you come back to."',
      ]);
    if (H.love >= 40)
      return pick([
        '"Nathan\'s been waiting by the window since four."',
        '"I made extra. You never eat enough."',
        '"Rent\'s covered this month. One day at a time."',
      ]);
    return pick([
      '"We miss you around here. He asks about you every night."',
      '"Just come home for dinner sometimes. That\'s all I ask."',
    ]);
  }
  return pick([
    '"Dad\u2061! Did you catch anything today?"',
    '"Can we go to the pier? Please?"',
    '"I drew you a fish. It\'s a shark. A nice shark."',
    '"Mom\u2063 says if I finish my homework we can play catch."',
    '"Watch this!" Nathan does a very serious cartwheel.',
  ]);
}
function familyMenu(who) {
  const stp = curStep();
  if (storyTalk(who)) return;
  if (sideTalk(who)) return;
  const H = S.home,
    t = hr(),
    dow = (S.day - 1) % 7,
    btns = [];
  if (who === 'jenn') {
    btns.push({
      l: 'Family dinner',
      dis: H.dinner === S.day || t < 17 || t >= 21,
      f: () => {
        H.dinner = S.day;
        H.dinners = (H.dinners || 0) + 1;
        openingDinner();
        S.energy = 100;
        S.min = Math.max(S.min, 19 * 60);
        S.heat = clamp(S.heat - 6, 0, 100);
        loveUp((S.heat > 60 ? 3 : 7) * (H.feast === S.day ? 2 : 1));
        earnRep('home', 1, 4);
        const brought = dinnerMeal();
        closeModal();
        openModal(
          'Dinner',
          `<p style="font-size:18px">${pick(['Spaghetti night. Nathan tells a twenty-minute story about a lizard at recess. Jenn laughs so hard she\u2063 snorts.', 'Tacos. Nathan builds his into a tower. Jenn pretends not to notice. You pretend not to notice her\u2062 pretending.', 'Jenn\'s chili. Nathan says it\'s "spicy but in a good way" and drinks three glasses of milk.', 'Breakfast for dinner. Pancakes shaped like fish, by request.'])}</p><p class="k">Energy fully restored. Heat -6. Family bond up.</p>${brought ? `<p>${brought.trim()}</p>` : ''}`,
          [{ l: 'Good night', f: closeModal }],
        );
      },
    });
    btns.push({
      l: 'Hug',
      dis: H.hug === S.day,
      f: () => {
        H.hug = S.day;
        loveUp(2);
        toast('Jenn holds on a second longer than usual.', 'good');
        familyMenu('jenn');
      },
    });
  } else {
    btns.push({
      l: 'Play catch (30 min)',
      dis: H.play === S.day || t < 8 || t >= 20,
      f: () => {
        H.play = S.day;
        S.min += 30;
        loveUp(3);
        S.energy = Math.min(100, S.energy + 5);
        toast(
          pick([
            'Nathan catches nine in a row and does a victory dance.',
            'You throw one over the fence. Nathan never lets you forget it.',
            '"Again! Again!"',
          ]),
          'good',
        );
        familyMenu('nathan');
      },
    });
    const hasRod = countItem('rod') > 0;
    btns.push({
      l: 'Go fishing together (2 hrs)',
      dis: !hasRod || (H.fish > 0 && S.day - H.fish < 2) || t < 6 || t >= 18,
      f: () => {
        H.fish = S.day;
        S.min += 120;
        loveUp(6);
        const f = pick(FISH.filter((x) => x.pool.includes('ocean') && x.diff <= 2));
        giveItem('fish_' + f.id, 1);
        gainXP('fish', 25);
        S.stats.fished++;
        S.stats.species[f.id] = (S.stats.species[f.id] || 0) + 1;
        closeModal();
        openModal(
          'Off the pier',
          `<p style="font-size:18px">You and Nathan sit on the end of Sterling's pier with your legs dangling. He reels in a ${f.name} all by himself and holds it up like a trophy.</p><p class="k">You got a ${f.name}, +25 Angler XP. Family bond up.</p>`,
          [{ l: 'Best day', f: closeModal }],
        );
      },
    });
    btns.push({
      l: "Nathan's little league game",
      dis: dow !== 5 || H.game === S.day || t < 9 || t >= 14,
      f: () => {
        H.game = S.day;
        S.min += 120;
        loveUp(8);
        S.heat = clamp(S.heat - 4, 0, 100);
        closeModal();
        openModal(
          'Little league',
          `<p style="font-size:18px">${pick(['Nathan gets a hit in the third inning and runs to first like his shoes are on fire. You yell louder than anyone.', 'Nathan plays outfield and spends most of it watching a butterfly. Then he catches a fly ball by accident. Crowd goes wild.'])}</p><p class="k">Family bond up a lot. Saturdays 9am-2pm.</p>`,
          [{ l: 'Go team', f: closeModal }],
        );
      },
    });
    btns.push({
      l: 'Beach day (3 hrs)',
      dis: dow !== 6 || H.beach === S.day || t < 9 || t >= 17,
      f: () => {
        H.beach = S.day;
        S.min += 180;
        loveUp(9);
        S.energy = Math.min(100, S.energy + 25);
        S.heat = clamp(S.heat - 10, 0, 100);
        closeModal();
        openModal(
          'Sunday at the beach',
          `<p style="font-size:18px">Jenn reads under the umbrella. You and Nathan build a sandcastle with a moat, a drawbridge and, at his insistence, a parking garage.</p><p class="k">+25 energy, heat -10. Family bond up a lot. Sundays 9am-5pm.</p>`,
          [{ l: 'Sandy and happy', f: closeModal }],
        );
      },
    });
  }
  famMenuButtons(who, btns);
  btns.push(closeBtn);
  const spot = peopleIn(S.scene).find((p) => p[0] === who),
    fol = typeof FOL !== 'undefined' && FOL[who];
  talk({
    style: 'bubble',
    at: spot ? { x: spot[1] * T + 8, y: spot[2] * T } : fol ? { x: fol.x, y: fol.y } : null,
    name: who === 'jenn' ? 'Jenn' : 'Nathan',
    title: who === 'jenn' ? 'Jenn' : 'Nathan',
    meter:
      who === 'jenn' && S.fl.sus >= 20
        ? { label: S.fl.knows ? 'How worried she\u2063 is' : 'How much she\u2063 suspects', v: S.fl.sus }
        : { label: 'Family bond', v: H.love },
    text: `<p>${homeLines(who)}</p><p class="k">${who === 'jenn' ? 'Dinner is 5pm-9pm. Coming home often keeps the bond strong.' : 'Catch every day, fishing every other day (you need a rod), little league on Saturdays, the beach on Sundays.'}</p>`,
    choices: btns,
  });
}
function epilogue() {
  if (performance.now() < devQuietUntil) return;
  openModal(
    'Dirtdogs',
    `<p style="font-size:19px;line-height:1.55">A year ago you were sleeping behind a dumpster on Fifth Street.</p><p style="font-size:19px;line-height:1.55">Tonight Jenn is laughing in a kitchen with too many cabinets, and Nathan is in the yard trying to teach a sprinkler to play catch.</p><p style="font-size:19px;line-height:1.55">Whatever the city says about you, this is the part that counts.</p><p class="k">Story complete. Your family lives with you in the Hillcrest Mansion now. Keep playing as long as you like.</p>`,
    [{ l: 'Home', f: closeModal }],
  );
}
function homeDay() {
  const H = S.home;
  {
    const cf = comfortOf(S.flags.movedIn ? 'mansion' : 'home');
    if (cf >= 4) H.love = Math.min(100, H.love + Math.min(4, Math.floor(cf / 4)));
  }
  if (H.lastSeen < S.day - 1) {
    H.love = Math.max(0, H.love - 2);
  }
}
