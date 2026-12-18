'use strict';
// ---------- SIDE STORIES ----------
const SIDE = {
  candy: {
    t: "Candy's Way Out",
    need: 'Reach Chapter 2.',
    avail: () => S.story.ch >= 1,
    steps: [
      {
        t: 'Meet Candy',
        need: { talk: 'candy' },
        d: 'Someone works the corner outside the Seaview Motel at night, 8pm to 2am.',
      },
      {
        t: 'Deal with Rex',
        need: { talk: 'rex', choose: 'rex' },
        d: 'Rex hangs around the harbor at night. Pay off Candy\'s "debt", fight him, or tip off the police.',
      },
      {
        t: 'Wait on the tip',
        need: 'manual',
        d: 'The police are looking into Rex. Check back with Candy tomorrow night.',
      },
      { t: 'Tell Candy', need: { talk: 'candy' }, d: "Let Candy know she's free. Seaview Motel, at night." },
    ],
    rw: "Candy's Pager, 3 Cred",
  },
  vipers: {
    t: 'The Vipers',
    need: 'Reach Chapter 3.',
    avail: () => S.story.ch >= 2,
    steps: [
      { t: 'Talk to Dre', need: { talk: 'dre' }, d: 'Dre on the Flats corner has a problem.' },
      {
        t: 'Push back the Vipers',
        need: { win: ['vipers', 3], in: 'flats' },
        d: 'Beat the three Viper crews in the Flats (red caps).',
      },
      {
        t: 'Find Kane',
        need: { talk: 'kane', win: ['fight', 1] },
        d: "The Vipers' boss hides in the harbor container yard, 10pm to 2am.",
      },
      { t: 'Tell Dre', need: { talk: 'dre' }, d: 'Let Dre know the Flats are clear.' },
    ],
    rw: 'Viper Fang, +10% Flats prices, 3 Cred',
  },
  heist: {
    t: 'The Tidewater Job',
    need: 'Reach Chapter 4.',
    avail: () => S.story.ch >= 3,
    steps: [
      { t: 'Hear Sal out', need: { talk: 'sal' }, d: 'Sal, outside the Tidewater, has a proposition.' },
      {
        t: 'Gear up',
        need: {
          carry: [
            ['lockpick', 1],
            ['uniform', 1],
          ],
        },
        d: 'Get a lockpick set (Sly, 2 Cred) and a staff uniform (Sal, $500).',
      },
      {
        t: 'Case the casino',
        need: 'manual',
        d: 'Walk into the Tidewater between 8pm and midnight on 3 different nights.',
      },
      {
        t: 'Hire a driver',
        need: { talk: 'coop', cash: 1000 },
        d: 'Coop, outside the motel, drives for $1,000.',
      },
      {
        t: 'The job',
        need: 'manual',
        d: 'Enter the Tidewater between midnight and 2am. Three locks stand between you and the count room.',
      },
    ],
    rw: '$25,000 dirty, Tidewater Chip, 6 Cred',
  },
};
const SKEYS2 = Object.keys(SIDE);
const sq = (k) => S.side[k];
const sideDoneK = (k) => sq(k).st >= SIDE[k].steps.length;
const sideDone = () => SKEYS2.filter(sideDoneK).length;
const vipersActive = () => SIDE.vipers.avail() && !sideDoneK('vipers');
function sideCurrent() {
  const ord = SKEYS2.slice().sort((a, b) => (sq(b).st > 0) - (sq(a).st > 0));
  for (const k of ord) {
    if (!SIDE[k].avail() || sideDoneK(k)) continue;
    const st = Math.max(0, sq(k).st);
    let s = SIDE[k].steps[st];
    if (k === 'vipers' && st === 1) s = { ...s, t: `${s.t} (${sq(k).beat.length}/3)` };
    if (k === 'heist' && st === 2) s = { ...s, t: `${s.t} (${sq(k).k}/3)` };
    return { k, q: SIDE[k], s };
  }
  return null;
}
function sideAdvance(k, to) {
  sq(k).st = to;
  if (sideDoneK(k)) {
    toast(`SIDE STORY COMPLETE: ${SIDE[k].t}`, 'lvl');
    gainXP('hustle', 120);
  } else toast(`${SIDE[k].t}: ${SIDE[k].steps[to].t}`, 'lvl');
  save();
}
const LK = {
  candy: {
    id: 'candy',
    skin: '#e0a982',
    hair: '#d8b060',
    style: 'long',
    top: '#ff6fd8',
    ts: 'jacket',
    inner: '#2a2a2a',
    pants: '#2a2a3a',
    shoes: '#c03a3a',
    acc: 'chain',
  },
  rex: {
    id: 'rex',
    skin: '#d8a880',
    hair: '#1a1210',
    style: 'short',
    top: '#c9a54a',
    ts: 'jacket',
    inner: '#2a2a2a',
    pants: '#2a2a2a',
    shoes: '#e8e0d0',
    acc: 'shades',
  },
  kane: {
    id: 'kane',
    skin: '#8a5a3a',
    hair: '#1a1210',
    style: 'buzz',
    hat: 'cap',
    hatc: '#c03a3a',
    top: '#1a1a1e',
    ts: 'hoodie',
    pants: '#2a2a2a',
    shoes: '#c03a3a',
    acc: 'chain',
  },
};
function viperLook(i) {
  return {
    id: 'viper' + i,
    skin: ['#c98a6a', '#8a5a3a', '#e0a982'][i],
    hair: '#1a1210',
    style: 'short',
    hat: 'cap',
    hatc: '#c03a3a',
    top: ['#2a2a2a', '#3a3a44', '#2a2a32'][i],
    ts: 'hoodie',
    pants: '#2a2a3a',
    shoes: '#e8e0d0',
  };
}
function findWalk(tx, ty) {
  for (let r = 0; r < 6; r++)
    for (let dy = -r; dy <= r; dy++)
      for (let dx = -r; dx <= r; dx++) {
        const px = (tx + dx) * T + 8,
          py = (ty + dy) * T + 8;
        if (townFree(px, py)) return [px, py];
      }
  return [tx * T + 8, ty * T + 8];
}
const VIPER_SPOTS = [
  [68, 11],
  [76, 27],
  [86, 21],
];
function sideWanted() {
  const h = S.min / 60,
    w = [];
  const c = sq('candy');
  if (SIDE.candy.avail() && !sideDoneK('candy') && nightH())
    w.push({ key: 'candy', tx: 41.5, ty: 10, look: LK.candy, label: 'Talk to Candy', fn: candyTalk });
  if (c.st === 1 && nightH())
    w.push({ key: 'rex', tx: 80, ty: 45, look: LK.rex, label: 'Confront Rex', fn: rexTalk });
  const v = sq('vipers');
  if (v.st === 1)
    VIPER_SPOTS.forEach(([x, y], i) => {
      if (!v.beat.includes(i))
        w.push({
          key: 'viper' + i,
          tx: x,
          ty: y,
          look: viperLook(i),
          label: 'Viper crew',
          fn: () => viperFight(i),
          red: true,
        });
    });
  if (S.car && (h >= 21 || h < 2))
    w.push({
      key: 'dez',
      tx: RACE_SPOT[0],
      ty: RACE_SPOT[1],
      look: RACERS.dez.look,
      label: 'Street race (Dez)',
      fn: () => raceMenu('dez'),
    });
  if (S.car && S.unlock.hill && (h >= 22 || h < 3))
    w.push({
      key: 'val',
      tx: 104,
      ty: 12,
      look: RACERS.val.look,
      label: 'Midnight Run (Valentina)',
      fn: () => raceMenu('val'),
    });
  if (v.st === 2 && (h >= 22 || h < 2))
    w.push({ key: 'kane', tx: 101, ty: 44, look: LK.kane, label: 'Confront Kane', fn: kaneFight, red: true });
  return w;
}
function syncSide() {
  if (S.scene !== 'town') return;
  const w = sideWanted(),
    keys = new Set(w.map((x) => x.key));
  npcs = npcs.filter((n) => n.type !== 'side' || keys.has(n.key));
  for (const x of w)
    if (!npcs.some((n) => n.type === 'side' && n.key === x.key)) {
      const [px, py] = findWalk(Math.floor(x.tx), Math.floor(x.ty));
      npcs.push({
        type: 'side',
        key: x.key,
        x: px,
        y: py,
        tx: px,
        ty: py,
        spd: 0,
        look: x.look,
        face: -1,
        dir: 'down',
        label: x.label,
        fn: x.fn,
        red: x.red,
      });
    }
}
function candyTalk() {
  const c = sq('candy');
  if (c.st <= 0)
    return dialog(
      'Candy',
      [
        '"You lost, sweetheart? Or just walking?"',
        '"Name\'s Candy. Been out on this corner five years. Since I was nineteen."',
        '"Rex says I owe him two grand. Room, food, \'protection.\' Funny how the number never goes down."',
        "\"He keeps my ID in his glovebox. Can't get on a bus, can't get a job, can't do nothing without it.\"",
        '"My sister\'s got a spare room in Fresno. If somebody made Rex go away... I\'d be on the first bus."',
        '"He\'s down at the harbor most nights. Big gold jacket. You can\'t miss him."',
      ],
      0,
      () => sideAdvance('candy', 1),
    );
  if (c.st === 1)
    return dialog(
      'Candy',
      ['"Rex is down by the harbor at night. Watch his hands. He always has something in his pocket."'],
      0,
      () => {},
    );
  if (c.st === 2) {
    if (S.day > c.tipDay) {
      if (rnd() < 0.75 || c.tipTries > 0) {
        sideAdvance('candy', 3);
        return candyTalk();
      }
      c.tipTries = 1;
      sideAdvance('candy', 1);
      return dialog(
        'Candy',
        [
          '"Somebody told Rex the cops were coming. He moved his car and laughed about it all night."',
          '"He\'s back at the harbor. I\'m sorry. I know you tried."',
        ],
        0,
        () => {},
      );
    }
    return dialog(
      'Candy',
      ['"Nothing yet. I keep looking over my shoulder."', '"Come back tomorrow night?"'],
      0,
      () => {},
    );
  }
  if (c.st === 3)
    return dialog(
      'Candy',
      [
        '"Rex is gone. I can feel it. This whole block can feel it."',
        '"I got my ID back. Bus leaves at six tomorrow morning."',
        '"Here. My old pager. Every girl on this street buzzes it when a cop rolls by. Now they\'ll buzz you."',
        '"Take care of yourself. Somebody should."',
      ],
      0,
      () => {
        giveItem('t_pager', 1);
        S.cred += 3;
        addRep(5);
        sideAdvance('candy', 4);
        npcs = npcs.filter((n) => n.key !== 'candy');
      },
    );
}
function rexTalk(n) {
  const c = sq('candy');
  openModal(
    'Rex',
    `<div class="dlg"><img class="por" alt="" src="${charSprite(LK.rex, 'down', 0).toDataURL()}"><div><p style="font-size:18px;margin:0">"You're the one asking about Candy? She's my business. Walk on, kid."</p><p class="k" style="margin-top:10px">Pay off her $2,000 debt, take it physical, or quietly tip the police. A tip takes a day.</p></div></div>`,
    [
      {
        l: 'Pay $2,000',
        dis: S.dirty + S.clean < 2000,
        f: () => {
          pay(2000);
          closeModal();
          toast("Rex counts it twice, then tosses Candy's ID on the ground.", 'good');
          sideAdvance('candy', 3);
        },
      },
      {
        l: 'Fight him',
        f: () =>
          fight(
            { name: 'Rex', look: LK.rex, diff: 0.35, leave: true, run: false, line: '"Big mistake."' },
            (r) => {
              if (r === 'win') {
                S.heat = clamp(S.heat + 8, 0, 100);
                toast("Rex limps to his car and peels out. He left Candy's ID on the dash.", 'good');
                sideAdvance('candy', 3);
              }
            },
          ),
      },
      {
        l: 'Tip the police',
        f: () => {
          closeModal();
          c.tipDay = S.day;
          sideAdvance('candy', 2);
          toast('You leave an anonymous tip about Rex at a payphone.');
        },
      },
      { l: 'Leave', f: closeModal },
    ],
  );
}
function viperFight(i) {
  const v = sq('vipers');
  fight(
    {
      name: 'Viper crew',
      look: viperLook(i),
      diff: 0.22,
      leave: true,
      line: pick([
        '"Flats belong to the Vipers now. Pay the toll or bleed."',
        '"You lost? This corner\'s ours."',
        '"Kane said we\'d meet you eventually."',
      ]),
    },
    (r) => {
      if (r === 'win') {
        v.beat.push(i);
        const g = 60 + Math.floor(rnd() * 120);
        S.dirty += g;
        toast(`The crew scatters. Picked up ${fmt(g)}.`, 'good');
        npcs = npcs.filter((n) => n.key !== 'viper' + i);
        if (v.beat.length >= 3) sideAdvance('vipers', 2);
      }
    },
  );
}
function kaneFight() {
  fight(
    {
      name: 'Kane',
      look: LK.kane,
      diff: 0.45,
      leave: true,
      run: false,
      line: '"You took my corners. Now you came to my yard? Brave."',
    },
    (r) => {
      if (r === 'win') {
        S.heat = clamp(S.heat + 10, 0, 100);
        toast('Kane goes down hard. The Vipers are done in this town.', 'good');
        sideAdvance('vipers', 3);
        npcs = npcs.filter((n) => n.key !== 'kane');
      }
    },
  );
}
function sideTalk(id) {
  if (genTalk(id)) return true;
  const v = sq('vipers'),
    hz = sq('heist'),
    h = S.min / 60;
  if (id === 'dre' && SIDE.vipers.avail()) {
    if (v.st <= 0) {
      dialog(
        'Dre',
        [
          '"You see the red caps? That\'s the Vipers. Came over from Eastside a month ago."',
          '"They jump my buyers, tax every corner, and the cops don\'t care because it\'s the Flats."',
          '"Three crews, all over the neighborhood. Their boss is Kane. Nobody sees him in daylight."',
          '"Run the crews off and I\'ll make sure the Flats remember who did it."',
        ],
        0,
        () => sideAdvance('vipers', 1),
      );
      return true;
    }
    if (v.st === 3) {
      dialog(
        'Dre',
        [
          '"Kane\'s gone? For real?"',
          "\"Word's already out. Buyers are coming back, and they're paying more now that it's safe.\"",
          '"Here. Took this off one of his boys. Figure you earned it."',
        ],
        0,
        () => {
          giveItem('t_fang', 1);
          S.cred += 3;
          S.flags.vipersGone = true;
          addRep(5);
          sideAdvance('vipers', 4);
        },
      );
      return true;
    }
  }
  if (id === 'sal' && SIDE.heist.avail()) {
    if (hz.st <= 0) {
      dialog(
        'Sal',
        [
          '"Kid. Walk with me."',
          '"The Tidewater runs a quarter million through that cage on a Saturday. The count room\'s on the second floor."',
          '"Twelve years I worked security there. They let me go two weeks before my pension vested."',
          '"I know the vent, I know the vault, I know the shift change. What I don\'t have anymore is young knees."',
          '"Get a lockpick set and a staff uniform. Then case the place. Then we talk about a driver."',
        ],
        0,
        () => sideAdvance('heist', 1),
      );
      return true;
    }
    if (hz.st === 1) {
      openModal(
        'Sal',
        `<p style="font-size:18px">"The uniform gets you past the floor staff. Don't wear it anywhere else."</p><p class="k">Lockpick set: ${countItem('lockpick') ? 'got it' : 'Sly, 2 Cred'} · Staff uniform: ${countItem('uniform') ? 'got it' : '$500'}</p>`,
        [
          {
            l: 'Buy uniform $500',
            dis: countItem('uniform') > 0 || S.dirty + S.clean < 500,
            f: () => {
              if (addItem('uniform', 1) > 0) return toast('Backpack full.', 'bad');
              pay(500);
              closeModal();
              toast('Got the staff uniform.', 'good');
            },
          },
          closeBtn,
        ],
      );
      return true;
    }
    if (hz.st === 4) {
      dialog(
        'Sal',
        [
          '"Midnight to two. The shift change is at quarter past twelve."',
          '"Vent, vault, cage. Don\'t rush the vault."',
        ],
        0,
        () => {},
      );
      return true;
    }
  }
  if (id === 'coop' && hz.st === 3) {
    openModal(
      'Coop',
      `<p style="font-size:18px">"A getaway? From the Tidewater? Ha. Okay. I'm in. A grand, up front, because I'm not dumb."</p>`,
      [
        {
          l: 'Pay $1,000',
          dis: S.dirty + S.clean < 1000,
          f: () => {
            pay(1000);
            closeModal();
            toast('Coop will be idling out back. Midnight to 2am.', 'good');
            sideAdvance('heist', 4);
          },
        },
        closeBtn,
      ],
    );
    return true;
  }
  return false;
}
const sideWants = (id) =>
  genWants(id) ||
  (id === 'dre' && SIDE.vipers.avail() && (sq('vipers').st <= 0 || sq('vipers').st === 3)) ||
  (id === 'sal' && SIDE.heist.avail() && sq('heist').st <= 1) ||
  (id === 'coop' && sq('heist').st === 3);
function sideCheck() {
  genCheck();
  const hz = sq('heist');
  if (hz.st === 1 && countItem('lockpick') && countItem('uniform')) sideAdvance('heist', 2);
}
function heistHook(h) {
  const hz = sq('heist');
  if (hz.st === 2 && h >= 20 && hz.last !== S.day) {
    hz.last = S.day;
    hz.k++;
    toast(`You walk the floor in your uniform and note the cameras. Cased ${hz.k}/3.`, 'good');
    if (hz.k >= 3) setTimeout(() => sideAdvance('heist', 3), 400);
    return false;
  }
  if (hz.st === 4 && h < 2) {
    if (hz.fail === S.day) {
      toast('Security is still jumpy from last time. Try another night.', 'bad');
      return false;
    }
    openModal(
      'The Tidewater Job',
      `<p style="font-size:18px">Uniform on. Coop idling out back. Sal's voice in your earpiece: "Vent first. Breathe."</p><p class="k">Three locks. Fail any one and the alarm goes off (heat +50). You can still back out.</p>`,
      [
        {
          l: 'Go',
          f: () => {
            closeModal();
            heistRun();
          },
        },
        {
          l: 'Not tonight',
          f: () => {
            closeModal();
            casinoMenu();
          },
        },
      ],
    );
    return true;
  }
  return false;
}
function heistRun() {
  const hz = sq('heist');
  const fail = () => {
    hz.fail = S.day;
    S.heat = clamp(S.heat + 50, 0, 100);
    S.stats.heistFails = (S.stats.heistFails || 0) + 1;
    openModal(
      'ALARM',
      '<p style="font-size:18px">Red lights. A siren you can feel in your teeth. You sprint for the loading dock and dive into Coop\'s car.</p><p class="k">You got away clean-handed. Heat +50. Sal says you can try again another night.</p>',
      [closeBtn],
    );
  };
  lockGame(
    {
      title: '1 · The vent grate',
      text: 'Rusted screws in the vent above the employee lounge. Quiet hands.',
      pins: 3,
      speed: 0.85,
      zone: 0.16,
      misses: 1,
    },
    (ok) => {
      if (!ok) return fail();
      lockGame(
        {
          title: '2 · The vault keypad',
          text: 'Sal reads you the old code. Two digits changed. Feel for the click.',
          pins: 4,
          speed: 1.05,
          zone: 0.13,
          misses: 1,
        },
        (ok2) => {
          if (!ok2) return fail();
          lockGame(
            {
              title: '3 · The cage',
              text: 'Last lock. Footsteps on the stairs. Steady.',
              pins: 3,
              speed: 1.25,
              zone: 0.12,
              misses: 1,
            },
            (ok3) => {
              if (!ok3) return fail();
              csWant('heist');
              S.dirty += 25000;
              S.cred += 6;
              S.heat = clamp(S.heat + 20, 0, 100);
              giveItem('t_chip', 1);
              addRep(15);
              S.news.unshift(
                `Day ${S.day}: Tidewater Casino reports overnight robbery. Police have no suspects.`,
              );
              stockEvent('TWG', -0.12, 'shares slide after a casino robbery');
              sideAdvance('heist', 5);
              openModal(
                'Clean getaway',
                `<p style="font-size:18px">Coop takes the long way around the harbor, lights off. Sal counts in the back seat and starts laughing.</p><p>"Twenty-five thousand. And they never saw a face."</p><p class="k">+$25,000 dirty, +6 Cred, Tidewater Chip trinket. Heat +20. Better wash that money slowly.</p>`,
                [closeBtn],
              );
            },
          );
        },
      );
    },
  );
}
