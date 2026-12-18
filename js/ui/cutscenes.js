'use strict';
// =================== CUTSCENES ===================
const CS_W = 320,
  CS_H = 180;
let CS = null;
const csQ = [];
const CS_LIST = [
  ['intro', 'Port Paloma'],
  ['dinner1', 'Home for dinner'],
  ['ch1', 'Corner Kid'],
  ['ch2', 'The Flats'],
  ['ch3', 'The Harbor'],
  ['ch4', 'Pinewood'],
  ['ch5', 'Hillcrest'],
  ['ch6', 'Home'],
  ['ch7', 'New Money'],
  ['ch8', 'The Task Force'],
  ['ch9', 'The Boardwalk'],
  ['ch10', 'Across the Bay'],
  ['ch11', 'Family Ties'],
  ['ch12', 'Glory'],
  ['end', 'The End'],
  ['bust', 'Cuffed'],
  ['car', 'First wheels'],
  ['exotic', 'Dream garage'],
  ['prop', 'Keys to the door'],
  ['heist', 'The Tidewater Job'],
  ['duke', 'Nicky Snorlax'],
];
const csAt = (id) => {
  const c = CONTACTS[id];
  return [c.x, c.y];
};
const csMe = () => [S.px / T, S.py / T];
const CUTS = {
  intro: () => [
    { card: ['PORT PALOMA', '4:12 AM'], dur: 3.2 },
    {
      bg: [7, 8.5],
      night: 0.85,
      fx: ['rain'],
      pan: [-2, 0],
      actors: [{ L: 'player', x: 3.2, y: 8.6, dir: 'down' }],
      lines: [
        ['', 'In February the construction site let you go. By April the mortgage check had bounced twice.'],
        [
          '',
          "Jenn said come back when you can carry your half. She\u2063 wasn't mean about it. That made it much worse.",
        ],
      ],
    },
    {
      bg: [5, 8.8],
      night: 0.8,
      fx: ['rain'],
      actors: [
        { L: 'player', x: 3.2, y: 8.6, dir: 'side' },
        { pet: true, x: 9.5, y: 9, to: [4.6, 8.9], t1: 4.5, face: -1 },
      ],
      lines: [
        [
          '',
          'Something behind the dumpster is deciding whether you are worth the trouble. Ribs like a washboard. One ear that does not stand up.',
        ],
        ['', 'It lies down facing the street. Apparently you are.'],
      ],
    },
    {
      bg: [56, 39],
      night: 0.7,
      glow: true,
      actors: [
        { L: 'jenn', x: 56, y: 38.6, dir: 'down' },
        { L: 'nathan', x: 57.2, y: 38.8, dir: 'side', face: -1 },
      ],
      lines: [
        [
          '',
          'Six blocks south, the porch light is on. Dinner is at six and you are still welcome at it. Nathan made sure of it.',
        ],
        ['Nathan', '"Will Dad\u2061 be here tonight?"'],
        ['Jenn', '"Not tonight, baby. Maybe tomorrow."'],
        ['', 'She\u2063 sets a third plate anyway, then puts it back in the cupboard.'],
      ],
    },
    {
      bg: [22, 12.5],
      night: 0.75,
      cars: [{ x: 8, y: 13, to: [33, 13], c: '#1a1a22', t1: 5 }],
      lines: [
        ['', 'A black car takes Fifth Street slow with its lights off, like it is counting doors.'],
        ['', 'Nicky Snorlax owns this street. Everybody on it pays him.'],
        ['', 'He has never heard of you. Enjoy it while it lasts.'],
      ],
    },
    {
      bg: [7, 8.5],
      night: 0,
      pan: [1, 0],
      actors: [{ L: 'player', x: 3.2, y: 8.6, to: [8.5, 8.8], dir: 'side', t1: 3 }],
      lines: [
        ['', "Morning. Forty dollars, two seeds and a plant. It's a start. I've got to get back home."],
      ],
    },
    { card: ['DIRTDOGS', ''], dur: 2.6 },
  ],
  dinner1: () => [
    { card: ['FIFTH STREET', 'dinner time'], dur: 2.4 },
    {
      bg: [56, 39],
      night: 0.45,
      glow: true,
      actors: [
        { L: 'jenn', x: 55.2, y: 38.6, dir: 'side' },
        { L: 'nathan', x: 58.5, y: 38.7, to: [56.6, 38.7], dir: 'side', face: -1, t1: 2, hop: true },
        { L: 'player', x: 53.6, y: 38.7, dir: 'side' },
      ],
      lines: [
        ['', 'Spaghetti. The good bowls. A third chair that has been waiting a while.'],
        ['Nathan', '"I made you something. Do not look yet. Okay, look."'],
        ['', 'It is a drawing. Three stick people and a dog in front of a house with about forty windows.'],
        ['Nathan', '"That is our house. The big one on the hill. You said. Remember? You said."'],
        [
          'Jenn',
          '"He has been working on the windows all week." She\u2063 does not say anything else. She\u2063 does not have to.',
        ],
        ['', 'You fold it once and put it in your jacket, on the side nothing else goes.'],
      ],
    },
    { card: ['BUILD THE EMPIRE.', 'Just make it home for dinner.'], dur: 3.4 },
  ],
  ch1: () => [
    { card: ['CHAPTER 2', 'Corner Kid'], dur: 2.6 },
    {
      bg: [22, 21],
      night: 0,
      pan: [2, 0],
      actors: [
        { L: 'player', x: 16, y: 21.6, to: [22.5, 21.6], dir: 'side', t1: 3.2 },
        { L: CONTACTS.dee.look, x: 24.5, y: 21.5, dir: 'side', face: -1 },
      ],
      lines: [
        ['', STORY[1].intro],
        ['Lil Dee', '"You\'re that alley kid. Heard your stuff is clean. Heard you\'re hungry."'],
      ],
    },
  ],
  ch2: () => [
    { card: ['CHAPTER 3', 'The Flats'], dur: 2.6 },
    {
      bg: [80, 11],
      night: 0.45,
      glow: true,
      pan: [2, -1],
      actors: [
        { L: 'player', x: 74, y: 12, to: [82.5, 10.6], dir: 'side', t1: 3.5 },
        { L: CONTACTS.sly.look, x: 84.5, y: 9.6, dir: 'down' },
      ],
      lines: [
        ['', STORY[2].intro],
        ['Sly', '"New face in the Flats. Everybody pays rent out here, kid. Even me."'],
      ],
    },
  ],
  ch3: () => [
    { card: ['CHAPTER 4', 'The Harbor'], dur: 2.6 },
    {
      bg: [72, 47],
      night: 0.25,
      pan: [-3, 0],
      actors: [
        { L: 'player', x: 76, y: 48.5, to: [70.5, 47.8], dir: 'side', face: -1, t1: 3.5 },
        { L: CONTACTS.ines.look, x: 68.5, y: 47.6, dir: 'side' },
      ],
      lines: [
        ['', STORY[3].intro],
        [
          'Captain Ines',
          '"Everything that comes into this county comes through my cranes. Some of it can be yours."',
        ],
      ],
    },
  ],
  ch4: () => [
    { card: ['CHAPTER 5', 'Pinewood'], dur: 2.6 },
    {
      bg: [136, 24],
      night: 0.55,
      fx: ['fog'],
      pan: [0, -1],
      actors: [
        { L: 'player', x: 133, y: 26, to: [135.5, 24], dir: 'side', t1: 3 },
        { L: CONTACTS.cole.look, x: 137, y: 23.6, dir: 'side', face: -1 },
      ],
      lines: [
        ['', STORY[4].intro],
        ['', 'Out here the only law is a tired park ranger and the river.'],
      ],
    },
  ],
  ch5: () => [
    { card: ['CHAPTER 6', 'Hillcrest'], dur: 2.6 },
    {
      bg: [120, 24],
      night: 0.15,
      fx: ['gold'],
      pan: [3, 0],
      actors: [
        { L: 'player', x: 115, y: 25.5, to: [120.5, 25], dir: 'side', t1: 3.5 },
        { L: CONTACTS.vic.look, x: 122, y: 24.6, dir: 'side', face: -1 },
      ],
      lines: [
        ['', STORY[5].intro],
        ['Victoria', '"Darling, you look like money that hasn\'t been washed yet. We can fix that."'],
      ],
    },
  ],
  ch6: () => [
    { card: ['CHAPTER 7', 'Home'], dur: 2.6 },
    {
      bg: [56, 39],
      night: 0.4,
      glow: true,
      actors: [
        { L: 'player', x: 50, y: 40, to: [55.4, 39.4], dir: 'side', t1: 3.6 },
        { L: 'jenn', x: 56.4, y: 38.8, dir: 'down' },
        { L: 'nathan', x: 57.6, y: 39.2, dir: 'down', hop: true },
      ],
      lines: [
        ['', STORY[6].intro],
        ['Nathan', '"Dad\u2061! You came! You actually came!"'],
        ['Jenn', '"Whatever you\'ve been doing out there... it was for this, right? Then stay."'],
      ],
    },
  ],
  end: () => [
    {
      bg: [33, 46],
      night: 0.1,
      fx: ['sunset'],
      pan: [2, 0],
      actors: [
        { L: 'player', x: 31, y: 46.5, dir: 'down' },
        { L: 'jenn', x: 32.2, y: 46.5, dir: 'down' },
        { L: 'nathan', x: 33.4, y: 46.7, dir: 'down', hop: true },
        ...(S.pets && S.pets.some((p) => p.kind === 'dog') ? [{ pet: true, x: 34.6, y: 46.9 }] : []),
      ],
      lines: [
        ['', 'The money, the houses, the Tidewater, Nicky Snorlax. None of it is what you remember.'],
        ['', 'You remember the pier, and Nathan yelling that he caught one.'],
        ...(S.pets && S.pets.some((p) => p.kind === 'dog')
          ? [
              [
                '',
                `And ${S.pets.find((p) => p.kind === 'dog').name}, who found you in an alley with half a sandwich and never once left.`,
              ],
            ]
          : []),
      ],
    },
    { card: ['FROM THE GUTTER', 'TO GLORY'], dur: 3.6 },
  ],
  bust: () => {
    const [x, y] = csMe();
    return [
      {
        bg: [x, y],
        night: Math.max(0.35, darkness()),
        fx: ['police'],
        actors: [
          { L: 'player', x, y, dir: 'down' },
          { L: 'cop', x: x - 1.6, y: y - 0.4, to: [x - 0.9, y], dir: 'side', t1: 1.2 },
          { L: 'cop2', x: x + 1.8, y: y + 0.3, to: [x + 1, y], dir: 'side', face: -1, t1: 1.2 },
        ],
        lines: [
          ['Officer', '"Hands where I can see \'em! On the ground!"'],
          ['', 'The cuffs are cold. The back seat smells like old coffee and bad decisions.'],
          ['', 'A court date is coming. Better call somebody.'],
        ],
      },
    ];
  },
  car: () => {
    const [x, y] = csMe(),
      c = myCar() || CARS[0];
    return [
      {
        bg: [x, y],
        night: darkness(),
        actors: [{ L: 'player', x, y, dir: 'side' }],
        cars: [{ c, x: x - 14, y: y + 1.5, to: [x + 2, y + 1.5], t1: 2.2, dir: 'side' }],
        lines: [
          [
            '',
            "A guy from Coastline Motors drops the keys in your hand and doesn't ask where the cash came from.",
          ],
          ['', `${c.name}. Yours. Your legs thank you.`],
        ],
      },
    ];
  },
  exotic: () => {
    const [x, y] = csMe(),
      c = myCar() || CARS[0];
    return [
      {
        bg: [x, y],
        night: Math.max(0.5, darkness()),
        fx: ['gold', 'glow'],
        actors: [{ L: 'player', x: x - 1.5, y, dir: 'side' }],
        cars: [{ c, x: x + 12, y: y + 1.4, to: [x + 1.5, y + 1.4], t1: 2.6, dir: 'side', face: -1 }],
        lines: [
          ['', 'It rolls off the trailer like it owns the street.'],
          ['', `The ${c.name}. A kid who slept in an alley is holding the keys.`],
        ],
      },
    ];
  },
  prop: () => {
    const [x, y] = csMe();
    return [
      {
        bg: [x, y - 1],
        night: darkness(),
        fx: ['gold'],
        actors: [{ L: 'player', x, y, dir: 'up' }],
        lines: [
          ['', 'A set of keys and a deed with your name on it.'],
          ['', 'Nobody can kick you out of this one.'],
        ],
      },
    ];
  },
  heist: () => [
    {
      bg: [52, 27],
      night: 0.8,
      fx: ['money'],
      cars: [{ c: CARS[1], x: 40, y: 27.5, to: [62, 27.5], t0: 2.5, t1: 5, dir: 'side' }],
      actors: [{ L: 'player', x: 52, y: 25.5, to: [52, 27], dir: 'down', t1: 1.5 }],
      lines: [
        ['', 'Midnight. The alarm never even rings.'],
        [
          '',
          "By the time the count room notices, you're three districts away and twenty-five grand heavier.",
        ],
      ],
    },
  ],
  duke: () => {
    const p = (S.side.duke || {}).path;
    return [
      {
        bg: [121, 25],
        night: 0.75,
        fx: ['gold'],
        actors: [
          { L: 'player', x: 119, y: 25.4, dir: 'side' },
          { L: LK.duke, x: 122.4, y: 25.2, dir: 'side', face: -1 },
        ],
        lines: [
          ['Nicky Snorlax', '"Thirty years I built this town. You think you can just take it?"'],
          [
            '',
            p === 'leak' || p === 'peace' || p === 'expose'
              ? 'The flashbulbs start before the handcuffs do.'
              : 'The champagne tower comes down with him.',
          ],
          ['', 'By morning, Nicky Snorlax is a headline. By the weekend, nobody says his name.'],
        ],
      },
    ];
  },
};
// Cutscene setting (Esc menu): 'all', 'story' (chapter scenes only) or 'off'. Skipped scenes are
// still marked seen and can be rewatched from the Memories app.
const CS_STORY = (id) => id === 'intro' || id === 'dinner1' || id === 'end' || /^ch\d+$/.test(id);
const csMode = () => (AU.set.cutscenes === 'story' || AU.set.cutscenes === 'off' ? AU.set.cutscenes : 'all');
const csAllowed = (id) => csMode() === 'all' || (csMode() === 'story' && CS_STORY(id));
function csWant(id) {
  S.cs = S.cs || {};
  if (S.cs[id] || !CUTS[id]) return;
  if (!csAllowed(id)) {
    S.cs[id] = true;
    return;
  }
  if (!csQ.includes(id)) csQ.push(id);
}
function csTick() {
  if (!CS && csQ.length && !modalOpen && running && $('tbl').style.display !== 'flex' && !fishing)
    csPlay(csQ.shift());
}
function csPlay(id, done, replay) {
  if (!CUTS[id] || (!replay && !csAllowed(id))) {
    if (CUTS[id]) (S.cs = S.cs || {})[id] = true;
    if (done) done();
    return;
  }
  S.cs = S.cs || {};
  S.cs[id] = true;
  CS = {
    id,
    shots: CUTS[id]().map((sh) => (sh.lines ? { ...sh, lines: sh.lines.map((l) => [l[0], gx(l[1])]) } : sh)),
    si: -1,
    done,
    lt: performance.now(),
    wasModal: $('modal').style.display === 'flex',
  };
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  $('cs').style.display = 'flex';
  csShot(0);
  requestAnimationFrame(csFrame);
}
function csShot(i) {
  CS.si = i;
  CS.st = 0;
  CS.li = 0;
  CS.lt0 = 0;
  CS.typed = 0;
  const sh = CS.shots[i];
  if (!sh) return csEnd();
  const card = $('csCard');
  if (sh.card) {
    card.innerHTML = `<h1>${sh.card[0]}</h1>${sh.card[1] ? `<p>${sh.card[1]}</p>` : ''}`;
    card.className = 'on';
  } else card.className = '';
  csLine();
}
function csLine() {
  const sh = CS.shots[CS.si];
  const L = sh.lines && sh.lines[CS.li];
  CS.typed = 0;
  CS.lt0 = CS.st;
  $('csSub').style.opacity = L ? 1 : 0;
  if (L) {
    $('csWho').textContent = L[0];
    $('csTxt').textContent = '';
  }
}
function csNext() {
  if (!CS) return;
  const sh = CS.shots[CS.si];
  if (sh.card) {
    return csShot(CS.si + 1);
  }
  const L = sh.lines[CS.li];
  if (L && CS.typed < L[1].length) {
    CS.typed = L[1].length;
    $('csTxt').textContent = L[1];
    return;
  }
  CS.li++;
  if (CS.li >= sh.lines.length) return csShot(CS.si + 1);
  csLine();
}
function csEnd() {
  if (!CS) return;
  const d = CS.done,
    wm = CS.wasModal;
  CS = null;
  $('cs').style.display = 'none';
  $('csCard').className = '';
  modalOpen = wm || phoneOn;
  save();
  if (d) d();
}
function csLook(L) {
  if (L === 'player') return playerLook();
  if (L === 'jenn') return JENN;
  if (L === 'nathan') return nathanLook();
  if (L === 'cop')
    return {
      id: 'cscop',
      skin: '#d8a880',
      hair: '#1a1210',
      style: 'short',
      hat: 'cap',
      hatc: '#1a2a5a',
      top: '#2a3a6a',
      ts: 'jacket',
      inner: '#c0c8d0',
      pants: '#1a2a4a',
      shoes: '#1a1418',
    };
  if (L === 'cop2')
    return {
      id: 'cscop2',
      skin: '#8a5a3a',
      hair: '#1a1210',
      style: 'buzz',
      hat: 'cap',
      hatc: '#1a2a5a',
      top: '#2a3a6a',
      ts: 'jacket',
      inner: '#c0c8d0',
      pants: '#1a2a4a',
      shoes: '#1a1418',
    };
  return L;
}
// Cutscenes wait for you: a line or a title card stays until you click or press Space. (Automated tests
// still let them run on their own unless they ask for the real behaviour.)
const csAuto = () => typeof navigator !== 'undefined' && navigator.webdriver && !window.__beatsOn;
function csFrame(now) {
  if (!CS) return;
  const dt = Math.min(0.05, (now - CS.lt) / 1000);
  CS.lt = now;
  CS.st += dt;
  const sh = CS.shots[CS.si];
  if (!sh) return;
  const g = $('csc').getContext('2d');
  g.imageSmoothingEnabled = false;
  g.fillStyle = '#000';
  g.fillRect(0, 0, CS_W, CS_H);
  if (sh.card) {
    if (csAuto() && CS.st > sh.dur) csShot(CS.si + 1);
    $('csHint').classList.toggle('go', CS.st > 0.8);
  } else {
    const L = sh.lines[CS.li];
    if (L) {
      const n = Math.min(L[1].length, Math.floor((CS.st - CS.lt0) * 38));
      if (n > CS.typed) {
        CS.typed = n;
        $('csTxt').textContent = L[1].slice(0, n);
      }
      const full = CS.typed >= L[1].length;
      $('csHint').classList.toggle('go', full);
      if (csAuto() && full && CS.st - CS.lt0 > L[1].length / 38 + 2.8) csNext();
    }
    if (!CS) return;
    const sh2 = CS.shots[CS.si];
    if (sh2 !== sh) return requestAnimationFrame(csFrame);
    const e = (t) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
    const pk = e(CS.st / 7),
      pan = sh.pan || [0, 0];
    const cx = (sh.bg[0] + pan[0] * pk) * T,
      cy = (sh.bg[1] + pan[1] * pk) * T;
    const ox = Math.round(clamp(cx - CS_W / 2, 0, WW - CS_W)),
      oy = Math.round(clamp(cy - CS_H / 2, 0, WH - CS_H));
    g.drawImage(base, ox, oy, CS_W, CS_H, 0, 0, CS_W, CS_H);
    const ents = [];
    for (const a of sh.actors || []) {
      const t0 = a.t0 || 0,
        t1 = a.t1 || 3,
        k = a.to ? clamp((CS.st - t0) / (t1 - t0), 0, 1) : 0;
      const x = (a.x + (a.to ? (a.to[0] - a.x) * k : 0)) * T,
        y = (a.y + (a.to ? (a.to[1] - a.y) * k : 0)) * T;
      const mv = a.to && k > 0 && k < 1;
      ents.push({
        y,
        f: () => {
          const ph = mv ? Math.floor(CS.st * 8) % 4 : 0,
            fr = mv ? [1, 0, 2, 0][ph] : 0,
            bob = (mv && ph % 2) || (a.hop && Math.floor(CS.st * 3) % 2) ? -1 : 0;
          if (a.pet) {
            // a dog (the stray, or yours once you have one)
            const dog = petSprite(
              (S && S.pets && S.pets.find((p) => p.kind === 'dog')) || STRAY_P,
              mv ? fr : Math.floor(CS.st * 1.5) % 5 === 0 ? 1 : 0,
            );
            g.save();
            g.translate(Math.round(x - ox), Math.round(y - oy - 8 + bob));
            if ((a.face || 1) < 0) g.scale(-1, 1);
            g.drawImage(dog, -8, 0);
            g.restore();
            return;
          }
          const spr = charSprite(csLook(a.L), a.dir || 'down', fr);
          g.fillStyle = 'rgba(10,5,15,.3)';
          g.beginPath();
          g.ellipse(Math.round(x - ox), Math.round(y - oy + 5), 6, 2, 0, 0, 7);
          g.fill();
          g.save();
          g.translate(Math.round(x - ox), Math.round(y - oy - 21 + bob));
          if (a.dir === 'side' && (a.face || 1) < 0) g.scale(-1, 1);
          g.drawImage(spr, -9, 0);
          g.restore();
        },
      });
    }
    for (const c of sh.cars || []) {
      const t0 = c.t0 || 0,
        t1 = c.t1 || 3,
        k = clamp((CS.st - t0) / (t1 - t0), 0, 1),
        ee = 1 - (1 - k) * (1 - k);
      const x = (c.x + (c.to[0] - c.x) * ee) * T,
        y = (c.y + (c.to[1] - c.y) * ee) * T;
      const car = typeof c.c === 'string' ? { col: c.c, shape: 'sedan' } : c.c;
      ents.push({ y, f: () => drawAuto(g, x - ox, y - oy - 4, car, c.dir || 'side', c.face || 1) });
    }
    ents.sort((a, b) => a.y - b.y).forEach((o) => o.f());
    g.drawImage(canopy, ox, oy, CS_W, CS_H, 0, 0, CS_W, CS_H);
    const fx = sh.fx || [];
    if (sh.night) {
      g.fillStyle = `rgba(12,10,40,${sh.night * 0.72})`;
      g.fillRect(0, 0, CS_W, CS_H);
      if (sh.glow) {
        const rg = g.createRadialGradient(CS_W / 2, CS_H / 2, 5, CS_W / 2, CS_H / 2, 120);
        rg.addColorStop(0, `rgba(255,200,110,${0.28 * sh.night})`);
        rg.addColorStop(1, 'rgba(255,200,110,0)');
        g.fillStyle = rg;
        g.fillRect(0, 0, CS_W, CS_H);
      }
    }
    if (fx.includes('sunset')) {
      const lg = g.createLinearGradient(0, 0, 0, CS_H);
      lg.addColorStop(0, 'rgba(255,120,80,.38)');
      lg.addColorStop(1, 'rgba(120,40,120,.25)');
      g.fillStyle = lg;
      g.fillRect(0, 0, CS_W, CS_H);
    }
    if (fx.includes('gold')) {
      g.fillStyle = 'rgba(255,210,120,.08)';
      g.fillRect(0, 0, CS_W, CS_H);
      for (let i = 0; i < 14; i++) {
        const px = (i * 53 + CS.st * 12) % CS_W,
          py = (i * 37 + Math.sin(CS.st + i) * 8 + CS_H) % CS_H;
        g.fillStyle = `rgba(255,230,160,${0.4 + 0.3 * Math.sin(CS.st * 3 + i)})`;
        g.fillRect(px, py, 1, 1);
      }
    }
    if (fx.includes('fog')) {
      for (let i = 0; i < 5; i++) {
        g.fillStyle = 'rgba(220,230,240,.07)';
        g.fillRect(((i * 90 + CS.st * 6) % (CS_W + 120)) - 120, 30 + i * 28, 140, 18);
      }
    }
    if (fx.includes('rain')) {
      g.strokeStyle = 'rgba(180,200,255,.45)';
      g.lineWidth = 1;
      g.beginPath();
      for (let i = 0; i < 70; i++) {
        const px = (i * 47 + CS.st * 60) % CS_W,
          py = (i * 91 + CS.st * 260) % CS_H;
        g.moveTo(px, py);
        g.lineTo(px - 2, py + 6);
      }
      g.stroke();
    }
    if (fx.includes('money')) {
      for (let i = 0; i < 26; i++) {
        const px = (i * 61 + Math.sin(CS.st * 2 + i) * 10) % CS_W,
          py = ((i * 43 + CS.st * 40) % (CS_H + 20)) - 10;
        g.fillStyle = '#2a5a2a';
        g.fillRect(px, py, 6, 3);
        g.fillStyle = '#7ad06a';
        g.fillRect(px + 1, py + 1, 4, 1);
      }
    }
    if (fx.includes('police')) {
      const on = Math.floor(CS.st * 4) % 2;
      const rg = g.createRadialGradient(on ? 30 : CS_W - 30, 30, 5, on ? 30 : CS_W - 30, 30, 170);
      rg.addColorStop(0, on ? 'rgba(255,40,40,.42)' : 'rgba(40,90,255,.42)');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = rg;
      g.fillRect(0, 0, CS_W, CS_H);
    }
    const vg = g.createRadialGradient(CS_W / 2, CS_H / 2, CS_H * 0.35, CS_W / 2, CS_H / 2, CS_W * 0.62);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,.55)');
    g.fillStyle = vg;
    g.fillRect(0, 0, CS_W, CS_H);
    const fade = clamp(1 - CS.st / 0.6, 0, 1);
    if (fade > 0) {
      g.fillStyle = `rgba(0,0,0,${fade})`;
      g.fillRect(0, 0, CS_W, CS_H);
    }
    const bar = Math.round(20 * clamp(CS.st / 0.5, 0, 1));
    g.fillStyle = '#000';
    g.fillRect(0, 0, CS_W, bar);
    g.fillRect(0, CS_H - bar, CS_W, bar);
  }
  requestAnimationFrame(csFrame);
}
