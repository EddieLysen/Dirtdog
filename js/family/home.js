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
    heat = S.heat > BAL.heatAt.homeHot;
  if (who === 'jenn') {
    if (heat) return pick(['"Wash your hands and come eat."', '"Food\'s ready. Sit down, we\'ll talk."']);
    if (H.love >= 80)
      return pick([
        '"Nathan set your spot. He\'s very proud of himself."',
        '"Apparently you\'re the best fisherman in the whole city. That\'s what Nathan told his teacher."',
        '"Oh, you\'re early. Give me ten minutes."',
      ]);
    if (H.love >= 40)
      return pick([
        '"He\'s been waiting for you since four."',
        '"I made extra. Go get a plate."',
        '"Rent\'s covered this month. Feels good."',
      ]);
    return pick([
      '"He\'s been asking about you at bedtime."',
      '"Dinner\'s at six. Just text me if you\'re late."',
    ]);
  }
  return pick([
    '"DAD\u2061! Did you catch a shark?"',
    '"Can we go fishing? Like, right now?"',
    "\"That's you. That's a shark. That's your boat.\"",
    '"I finished my homework. Can we play catch?"',
    '"Dad\u2061! Watch!" Nathan attempts a cartwheel.',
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
        loveUp((S.heat > BAL.heatAt.homeHot ? 3 : 7) * (H.feast === S.day ? 2 : 1));
        earnRep('home', 1, 4);
        const brought = dinnerMeal();
        closeModal();
        openModal(
          'Dinner',
          `<p style="font-size:18px">${pick(['Spaghetti. Nathan tells you about a lizard he found at school. It takes twenty minutes.', "Nathan's taco falls apart. He declares it a taco salad.", "Nathan insists the chili isn't spicy, then asks for another glass of milk.", 'Nathan requested fish-shaped pancakes. The results are debatable.'])}</p><p class="k">Energy fully restored. Heat -6. Family bond up.</p>${brought ? `<p>${brought.trim()}</p>` : ''}`,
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
            'Nathan catches nine in a row. "NINE!"',
            'You throw the ball over the fence. Nathan is delighted.',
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
          `<p style="font-size:18px">${pick(['Nathan gets a hit. You nearly lose your voice cheering.', 'Nathan spends most of the game watching a butterfly, then catches a fly ball.'])}</p><p class="k">Family bond up a lot. Saturdays 9am-2pm.</p>`,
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
    meter: { label: 'Family bond', v: H.love },
    text: `<p>${homeLines(who)}</p><p class="k">${who === 'jenn' ? 'Dinner is 5pm-9pm. Coming home often keeps the bond strong.' : 'Catch every day, fishing every other day (you need a rod), little league on Saturdays, the beach on Sundays.'}</p>`,
    choices: btns,
  });
}
function epilogue() {
  if (performance.now() < devQuietUntil) return;
  openModal(
    'Dirtdogs',
    `<p style="font-size:19px;line-height:1.55">A year ago you were sleeping behind a dumpster on Fifth Street.</p><p style="font-size:19px;line-height:1.55">Tonight Jenn is laughing in a kitchen with too many cabinets, and Nathan is in the yard trying to teach a sprinkler to play catch.</p><p style="font-size:19px;line-height:1.55">The drawing came with you. He still wants the pool.</p><p class="k">Story complete. Your family lives with you in the Hillcrest Mansion now. Keep playing as long as you like.</p>`,
    [{ l: 'Home', f: closeModal }],
  );
}
onMorning(() => homeDay(), 110);
// Overnight: a comfortable home lifts the bond on days you were there; staying away wears it down.
// Nothing moves while Jenn and Nathan are at her\u2063 mom's.
function homeDay() {
  const H = S.home;
  if (flAway()) return;
  if (H.lastSeen < S.day - 1) H.love = Math.max(0, H.love - 2);
  else {
    const cf = comfortOf(homeScene());
    if (cf >= 4) H.love = Math.min(100, H.love + Math.min(4, Math.floor(cf / 4)));
  }
}
