'use strict';
// ---------- pets ----------
const PET_TYPES = {
  dog: {
    name: 'Dog',
    price: 250,
    follow: true,
    perk: 'Walks with you. Growls when a cop is close and sniffs out stuff people dropped or buried.',
    coats: [
      ['Mutt', '#c08a50', '#e8d0a8'],
      ['Shepherd', '#9a6a34', '#1a1418'],
      ['Husky', '#8a8a96', '#f2f2f2'],
      ['Pit', '#6a7080', '#e8e0d0'],
      ['Corgi', '#e08a3a', '#fff4e0'],
      ['Chihuahua', '#d9a566', '#f4e2c4'],
    ],
  },
  cat: {
    name: 'Cat',
    price: 150,
    perk: "Purrs you to sleep: heat cools 2 extra each night it's happy.",
    coats: [
      ['Orange tabby', '#e08a3a', '#f6c080'],
      ['Tuxedo', '#2a2228', '#f2f2f2'],
      ['Grey', '#8a8a96', '#b8b8c4'],
      ['Calico', '#f2ece0', '#d8803a'],
    ],
  },
  rabbit: {
    name: 'Rabbit',
    price: 90,
    perk: "The kids adore it: an extra +1 family bond every day it's happy.",
    coats: [
      ['Snow', '#f2ece4', '#e8a8a8'],
      ['Cocoa', '#8a6040', '#f2e0c8'],
      ['Spotted', '#f2ece4', '#3a3034'],
    ],
  },
  parrot: {
    name: 'Parrot',
    price: 800,
    perk: 'Screams bloody murder at strangers: halves the odds of night-time break-ins and sabotage.',
    coats: [
      ['Green', '#3aa84a', '#e83a3a'],
      ['Blue', '#3a7ae8', '#f0c040'],
      ['Scarlet', '#e83a3a', '#3a7ae8'],
    ],
  },
};
// Every breed has a small trait of its own, on top of what its kind of animal does.
// k: what it touches; v: how much; out: only while it's walking with you (dogs).
const PET_TRAIT = {
  Mutt: { n: 'Street smart', d: '+4% sale prices while it walks with you', k: 'price', v: 0.04, out: true },
  Shepherd: {
    n: 'On guard',
    d: 'cops get suspicious 15% slower while it walks with you',
    k: 'sus',
    v: 0.15,
    out: true,
  },
  Husky: {
    n: 'Tireless',
    d: 'running costs 30% less energy while it walks with you',
    k: 'run',
    v: 0.3,
    out: true,
  },
  Pit: {
    n: 'Backup',
    d: 'your punches hit 10% harder while it walks with you',
    k: 'fight',
    v: 0.1,
    out: true,
  },
  Corgi: { n: 'Crowd favorite', d: '+1 family bond every day', k: 'bond', v: 1 },
  Chihuahua: {
    n: 'Loud for its size',
    d: 'muggers jump you 40% less often while it walks with you',
    k: 'mug',
    v: 0.4,
    out: true,
  },
  // no longer up for adoption; anyone who already has one keeps its trait
  'Black lab': { n: 'Retriever', d: 'fish sell for 8% more', k: 'fish', v: 0.08 },
  'Orange tabby': { n: 'Lucky', d: '+8% Player XP', k: 'xp_player', v: 0.08 },
  Tuxedo: { n: 'Classy', d: '+2 drip', k: 'drip', v: 2 },
  Grey: { n: 'Mouser', d: 'bugs show up 30% less', k: 'pests', v: 0.3 },
  Calico: { n: 'Light sleeper', d: 'heat cools 2 more every night', k: 'cool', v: 2 },
  Snow: { n: 'Green paws', d: '+8% Grower XP', k: 'xp_grow', v: 0.08 },
  Cocoa: { n: 'Garden helper', d: '12% chance of an extra bag at harvest', k: 'yield', v: 0.12 },
  Spotted: { n: 'Quick feet', d: '+8% Thief XP', k: 'xp_thief', v: 0.08 },
  Green: { n: 'Gossip', d: '+8% Hustler XP', k: 'xp_hustle', v: 0.08 },
  Blue: { n: 'Sea legs', d: '+8% Angler XP', k: 'xp_fish', v: 0.08 },
  Scarlet: { n: "Chemist's canary", d: '+8% Chemist XP', k: 'xp_chem', v: 0.08 },
};
const petTrait = (p) => PET_TRAIT[p.coat] || null;
// Best friends (bond 80+) give half again as much.
const petBest = (p) => p.bond >= 80;
// Total of one kind of trait across your happy pets.
function petFx(k) {
  if (!S || !S.pets || !S.pets.length) return 0;
  let v = 0;
  S.pets.forEach((p, i) => {
    const t = petTrait(p);
    if (!t || t.k !== k || !petHappy(p) || (t.out && S.petOut !== i)) return;
    v += t.v * (petBest(p) ? 1.5 : 1);
  });
  return v;
}
const petTraitLine = (p) => {
  const t = petTrait(p);
  return t
    ? `<b>${t.n}:</b> ${t.d}${p.bond != null && petBest(p) ? ' <b style="color:var(--amber)">Best friends: half again as strong.</b>' : ''}`
    : '';
};
const PET_NAMES = [
  'Biscuit',
  'Tank',
  'Lucky',
  'Pepper',
  'Bandit',
  'Rocco',
  'Mochi',
  'Peanut',
  'Ziggy',
  'Nugget',
  'Biggie',
  'Scrap',
  'Ollie',
  'Lola',
  'Bean',
  'Taco',
];
const petSprCache = new Map();
function petSprite(p, fr) {
  const k = p.kind + (p.coat || '') + p.c1 + p.c2 + fr;
  let s = petSprCache.get(k);
  if (s) return s;
  const [c, g] = mk(16, 12),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const a = p.c1,
    b = p.c2,
    as = shade(a, -0.25),
    al = shade(a, 0.2),
    D = '#1a1210';
  if (p.kind === 'dog' && p.coat === 'Chihuahua') {
    // small body, big ears, bigger attitude
    const t = fr === 1 ? -1 : 0;
    R(3, 5 + t, 1, 2, a);
    R(4, 6, 6, 3, a);
    R(5, 6, 4, 1, al);
    R(5, 8, 4, 1, b);
    R(10, 3, 4, 4, a);
    R(10, 0, 2, 3, a);
    R(13, 0, 2, 3, a);
    R(10, 1, 1, 2, b);
    R(14, 1, 1, 2, b);
    R(13, 5, 2, 2, b);
    R(15, 5, 1, 1, D);
    R(12, 4, 1, 1, D);
    if (fr === 2) {
      R(4, 9, 1, 2, as);
      R(9, 9, 1, 2, as);
      R(6, 9, 1, 1, a);
      R(7, 9, 1, 1, a);
    } else {
      R(5, 9, 1, 2, as);
      R(8, 9, 1, 2, as);
    }
  } else if (p.kind === 'dog') {
    const t = fr === 1 ? -1 : 0;
    R(1, 2 + t, 2, 2, a);
    R(2, 3, 1, 1, as);
    R(3, 4, 9, 4, a);
    R(4, 7, 7, 1, b);
    R(4, 4, 6, 1, al);
    if (b !== a && p.coat === 'Shepherd') R(5, 4, 5, 2, b);
    R(11, 1, 4, 4, a);
    R(14, 3, 2, 2, b === a ? al : b);
    R(15, 3, 1, 1, D);
    R(12, 2, 1, 1, D);
    R(11, 0, 2, 2, as);
    if (fr === 2) {
      R(3, 8, 2, 3, as);
      R(10, 8, 2, 3, as);
      R(5, 8, 2, 2, a);
      R(8, 8, 2, 2, a);
    } else {
      R(4, 8, 2, 3, as);
      R(9, 8, 2, 3, as);
      R(5, 8, 1, 2, a);
      R(10, 8, 1, 2, a);
    }
  } else if (p.kind === 'cat') {
    const t = fr === 1 ? 1 : 0;
    R(1 + t, 0, 1, 5, a);
    R(2, 4, 1, 1, a);
    R(3, 5, 8, 3, a);
    R(4, 7, 6, 1, b);
    R(4, 5, 5, 1, al);
    R(10, 2, 4, 4, a);
    R(10, 1, 1, 1, a);
    R(13, 1, 1, 1, a);
    R(11, 4, 2, 1, b);
    R(11, 3, 1, 1, '#6ad04a');
    R(13, 3, 1, 1, '#6ad04a');
    if (fr === 2) {
      R(3, 8, 1, 3, as);
      R(10, 8, 1, 3, as);
      R(5, 8, 1, 2, a);
      R(8, 8, 1, 2, a);
    } else {
      R(4, 8, 1, 3, as);
      R(9, 8, 1, 3, as);
    }
  } else if (p.kind === 'rabbit') {
    const h = fr === 2 ? -1 : 0;
    R(3, 6 + h, 2, 2, '#fff');
    R(4, 5 + h, 7, 5, a);
    R(5, 5 + h, 4, 1, al);
    R(9, 3 + h, 4, 4, a);
    R(10, 0 + h, 1, 3, a);
    R(12, 0 + h, 1, 3, a);
    R(10, 1 + h, 1, 1, b);
    R(12, 1 + h, 1, 1, b);
    R(12, 4 + h, 1, 1, D);
    R(13, 5 + h, 1, 1, '#e88aa0');
    R(5, 10 + h, 2, 1, as);
    R(9, 10 + h, 2, 1, as);
  } else {
    R(7, 1, 4, 4, a);
    R(11, 2, 2, 2, '#f0c040');
    R(12, 3, 1, 1, '#2a2228');
    R(9, 2, 1, 1, D);
    R(6, 4, 5, 5, a);
    R(6, 5, 2, 4, b);
    R(5, 8, 2, 3, shade(b, -0.2));
    R(7, 9, 1, 1, '#7a6a5a');
    R(9, 9, 1, 2, '#7a6a5a');
    if (fr === 1) R(4, 4, 2, 2, b);
  }
  s = outline(c);
  petSprCache.set(k, s);
  return s;
}
function drawPetAt(p, x, y, face, moving, wd) {
  const fr = moving
    ? [1, 0, 2, 0][Math.floor((wd || 0) / 4) % 4]
    : Math.floor(anim * 2 + (p.seed || 0)) % 5 === 0
      ? 1
      : 0;
  vx.fillStyle = 'rgba(10,5,15,.3)';
  vx.beginPath();
  vx.ellipse(Math.round(x), Math.round(y + 5), 5, 2, 0, 0, 7);
  vx.fill();
  vx.save();
  vx.translate(Math.round(x), Math.round(y - 8));
  if (face < 0) vx.scale(-1, 1);
  vx.drawImage(petSprite(p, fr), -9, 0);
  vx.restore();
}
const petHappy = (p) => p && p.fed >= S.day - 1 && p.bond >= 30;
const petMax = () => (S.flags.movedIn ? 6 : 4);
const petOut = () => (S.pets && S.petOut >= 0 ? S.pets[S.petOut] : null);
function petPortrait(p) {
  const [c, g] = mk(54, 42);
  g.imageSmoothingEnabled = false;
  g.drawImage(petSprite(p, 0), 0, 0, 54, 42);
  return c.toDataURL();
}
function newPet(kind, coatI, name) {
  const t = PET_TYPES[kind],
    co = t.coats[coatI];
  return {
    kind,
    coat: co[0],
    c1: co[1],
    c2: co[2],
    name: name || pick(PET_NAMES),
    bond: 25,
    fed: S.day - 1,
    pet: 0,
    play: 0,
    seed: Math.floor(rnd() * 9),
    born: S.day,
  };
}
function namePet(p, done) {
  if (phoneOn) phoneExit();
  openModal(
    'Name your ' + PET_TYPES[p.kind].name.toLowerCase(),
    `<div class="dlg"><img class="por" alt="" src="${petPortrait(p)}" style="image-rendering:pixelated;width:90px;height:70px;object-fit:contain"><div><p>A ${p.coat.toLowerCase()} ${PET_TYPES[p.kind].name.toLowerCase()}. What do you call it?</p><div class="cre-names"><label>Name <input id="petNm" maxlength="14" value="${esc(p.name)}" autocomplete="off"></label></div></div></div>`,
    [
      {
        l: "That's the one",
        f: () => {
          p.name = nmClean($('petNm').value, p.name);
          closeModal();
          if (done) done();
        },
      },
    ],
  );
  const el = $('petNm');
  el.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      p.name = nmClean(el.value, p.name);
      closeModal();
      if (done) done();
    }
  });
  el.addEventListener('keyup', (e) => e.stopPropagation());
  setTimeout(() => {
    el.focus();
    el.select();
  }, 30);
}
// home positions (wander inside your home)
const PETPOS = [];
function petHomeTick(dt) {
  if (!S.pets || !S.pets.length) return;
  const sc = homeScene();
  if (S.scene !== sc) return;
  const d = INTERIORS[sc];
  S.pets.forEach((p, i) => {
    if (i === S.petOut) return;
    let q = PETPOS[i];
    if (!q || q.sc !== sc) {
      q = PETPOS[i] = {
        sc,
        x: (2 + ((i * 3) % (d.w - 4))) * T + 8,
        y: (3 + (i % (d.h - 5))) * T + 8,
        tx: 0,
        ty: 0,
        wait: rnd() * 3,
        face: 1,
        moving: false,
        wd: 0,
      };
      q.tx = q.x;
      q.ty = q.y;
    }
    if (q.wait > 0) {
      q.wait -= dt;
      q.moving = false;
      return;
    }
    const dx = q.tx - q.x,
      dy = q.ty - q.y,
      dd = Math.hypot(dx, dy);
    if (dd < 1.5) {
      q.wait = 2 + rnd() * 5;
      q.tx = (1.5 + rnd() * (d.w - 3)) * T;
      q.ty = (2.5 + rnd() * (d.h - 4)) * T;
      q.moving = false;
      return;
    }
    const sp = Math.min(dd, (p.kind === 'parrot' ? 14 : 22) * dt);
    q.x += (dx / dd) * sp;
    q.y += (dy / dd) * sp;
    q.face = dx >= 0 ? 1 : -1;
    q.moving = true;
    q.wd += sp;
  });
}
// the companion
const PFOL = { x: 0, y: 0, face: 1, moving: false, wd: 0, sc: '', trail: [] };
let petCool = { cop: 0, walk: 0, dist: 0 };
function petFollowTick(dt) {
  const p = petOut();
  if (!p) return;
  if (PFOL.sc !== S.scene) {
    PFOL.sc = S.scene;
    PFOL.x = S.px - 12;
    PFOL.y = S.py + 4;
    PFOL.trail = [];
  }
  if (S.driving) {
    PFOL.x = S.px;
    PFOL.y = S.py;
    PFOL.trail = [];
    return;
  }
  const tr = PFOL.trail,
    L = tr[tr.length - 1];
  if (!L || Math.hypot(S.px - L.x, S.py - L.y) > 3) tr.push({ x: S.px, y: S.py });
  if (tr.length > 60) tr.shift();
  const slot = famOut() ? (S.fam.jenn && S.fam.nathan ? 21 : 14) : 6;
  const tp = tr[Math.max(0, tr.length - 1 - slot)] || { x: S.px, y: S.py };
  const dx = tp.x - PFOL.x,
    dy = tp.y - PFOL.y,
    d = Math.hypot(dx, dy);
  if (d > 2) {
    const sp = Math.min(d, (d > 50 ? 150 : 70) * dt);
    PFOL.x += (dx / d) * sp;
    PFOL.y += (dy / d) * sp;
    PFOL.moving = true;
    PFOL.wd += sp;
    PFOL.face = dx >= 0 ? 1 : -1;
    if (S.scene === 'town') petCool.dist += sp;
  } else PFOL.moving = false;
  if (S.scene !== 'town') return;
  petCool.cop -= dt;
  petCool.walk += dt;
  if (petCool.walk > 120) {
    petCool.walk = 0;
    const W = S.petWalk && S.petWalk.day === S.day ? S.petWalk : (S.petWalk = { day: S.day, n: 0, f: 0 });
    if (W.n < 5) {
      W.n++;
      p.bond = Math.min(100, p.bond + 1);
      if (famOut()) loveUp(1);
    }
  }
  if (petCool.cop <= 0) {
    const c = copNearPlayer(9 + Math.floor(p.bond / 25));
    if (c && !c.chase) {
      petCool.cop = 45;
      PFOL.bark = 1.2;
      sfxAt('bark', PFOL.x || S.px, PFOL.y || S.py);
      toast(`${p.name} growls low. Cop close by.`, 'bad');
    }
  }
  if (PFOL.bark > 0) PFOL.bark -= dt;
  if (petCool.dist > 900) {
    petCool.dist = 0;
    const W = S.petWalk && S.petWalk.day === S.day ? S.petWalk : (S.petWalk = { day: S.day, n: 0, f: 0 });
    if (W.f < 6 && !modalOpen && rnd() < 0.22 + p.bond * 0.004) {
      W.f++;
      petFind(p);
    }
  }
}
function petFind(p) {
  PFOL.bark = 1.5;
  const r = rnd(),
    bb = p.bond / 100;
  if (r < 0.04 + bb * 0.03) {
    S.cred += 1;
    flashFind('LEGENDARY', `${p.name} digs up a rusted lockbox. Inside: a marker worth 1 Cred.`, '#ffb020');
  } else if (r < 0.16) {
    const pool = Object.keys(LOOT);
    const id = pick(pool);
    giveItem(id, 1);
    flashFind('RARE', `${p.name} drags a ${LOOT[id][0]} out of the bushes.`, '#a86aff');
  } else if (r < 0.34) {
    const ks = SKEYS.filter((k) => strainOK(k));
    const k = pick(ks);
    giveItem('seed_' + k, 1);
    flashFind('', `${p.name} sniffs out a dropped packet of ${STRAINS[k].name} seeds.`, '#3a9a3a');
  } else if (r < 0.52) {
    giveItem('bait', 3);
    flashFind('', `${p.name} digs up a can of worms. +3 bait.`, '#3a8ac0');
  } else {
    const g = 8 + Math.floor(rnd() * (30 + p.bond * 0.6));
    S.dirty += g;
    flashFind('', `${p.name} noses a crumpled ${fmt(g)} out of the gutter.`, '#3a9a3a');
  }
  S.stats.petFinds = (S.stats.petFinds || 0) + 1;
}
function flashFind(tier, msg, col) {
  sfx(tier ? 'rare' : 'coin');
  toast((tier ? tier + ' FIND · ' : '') + msg, tier ? 'lvl' : 'good');
  if (tier) findFlash(tier, col);
}
// The big flash waits for an open menu to close, so it never lands on top of one.
function findFlash(tier, col, tries = 0) {
  if (modalOpen && tries < 120) return setTimeout(() => findFlash(tier, col, tries + 1), 500);
  const el = document.createElement('div');
  el.className = 'findflash';
  el.style.setProperty('--fc', col);
  el.textContent = tier + ' FIND';
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}
function petDrawTown(ents, ox, oy) {
  const p = petOut();
  if (p && !S.driving)
    ents.push({
      y: PFOL.y,
      f: () => {
        drawPetAt(p, PFOL.x - ox, PFOL.y - oy, PFOL.face, PFOL.moving, PFOL.wd);
        if (PFOL.bark > 0) bubble(PFOL.x - ox, PFOL.y - oy - 16, '!', '#e0a020');
      },
    });
  if (S.scene === 'town' && strayHere())
    ents.push({ y: STRAY.y, f: () => drawPetAt(STRAY_P, STRAY.x - ox, STRAY.y - oy, -1, false, 0) });
}
function petDrawInterior(ents, ox, oy) {
  petDrawTown(ents, ox, oy);
  {
    const d = INTERIORS[S.scene];
    if (d && d.npcs)
      for (const n of d.npcs)
        ents.push({
          y: n.y * T,
          f: () => drawEnt(n.look, n.x * T - ox, n.y * T - oy, 'down', S.px < n.x * T ? -1 : 1, false, 0),
        });
  }
  if (!S.pets || S.scene !== homeScene()) return;
  S.pets.forEach((p, i) => {
    if (i === S.petOut) return;
    const q = PETPOS[i];
    if (!q) return;
    ents.push({ y: q.y, f: () => drawPetAt(p, q.x - ox, q.y - oy, q.face, q.moving, q.wd) });
  });
}
function petInteract(consider) {
  {
    const d = INTERIORS[S.scene];
    if (d && d.spots) for (const sp of d.spots) consider(sp.x * T, sp.y * T, sp.label, sp.fn, sp.r || 20);
  }
  const p = petOut();
  if (p && !S.driving) consider(PFOL.x, PFOL.y, `${p.name}`, () => petMenu(S.petOut), 12);
  if (S.scene === 'town' && strayHere()) consider(STRAY.x, STRAY.y, 'A scruffy stray dog', strayMenu, 18);
  if (S.pets && S.scene === homeScene())
    S.pets.forEach((pp, i) => {
      if (i === S.petOut) return;
      const q = PETPOS[i];
      if (q)
        consider(q.x, q.y, `${pp.name} the ${PET_TYPES[pp.kind].name.toLowerCase()}`, () => petMenu(i), 14);
    });
}
function petMenu(i) {
  const p = S.pets[i];
  if (!p) return;
  const t = PET_TYPES[p.kind],
    acts = [];
  const status =
    p.fed === S.day
      ? p.bond >= 70
        ? 'Over the moon.'
        : p.bond >= 30
          ? 'Happy and fed.'
          : 'Fed, but still warming up to you.'
      : p.fed === S.day - 1
        ? 'Getting hungry.'
        : 'Starving. Feed it.';
  const food = countItem('petfood') > 0 ? 'petfood' : p.kind === 'cat' ? fishIds()[0] : null;
  const btns = [
    {
      l: food ? (food === 'petfood' ? 'Feed (pet food)' : 'Feed it a fish') : 'Feed (needs pet food)',
      dis: !food || p.fed === S.day,
      f: () => {
        removeItem(food, 1);
        p.fed = S.day;
        p.bond = Math.min(100, p.bond + 3);
        toast(`${p.name} inhales it.`, 'good');
        petMenu(i);
      },
    },
    {
      l: 'Pet',
      dis: p.pet === S.day,
      f: () => {
        p.pet = S.day;
        p.bond = Math.min(100, p.bond + 2);
        toast(
          pick([
            `${p.name} leans into it.`,
            `${p.name} rolls over for belly rubs.`,
            `${p.name} looks at you like you hung the moon.`,
          ]),
          'good',
        );
        petMenu(i);
      },
    },
    {
      l:
        p.kind === 'dog'
          ? 'Play fetch'
          : p.kind === 'cat'
            ? 'Laser pointer'
            : p.kind === 'parrot'
              ? 'Teach it a word'
              : 'Playtime',
      dis: p.play === S.day,
      f: () => {
        closeModal();
        lockGame(
          {
            title:
              p.kind === 'dog'
                ? 'Fetch'
                : p.kind === 'cat'
                  ? 'Laser pointer'
                  : p.kind === 'parrot'
                    ? 'Teach a word'
                    : 'Playtime',
            text: `${p.name} is ready. Hit the green each time.`,
            pins: 3,
            speed: 0.9,
            zone: 0.2,
            misses: 2,
            steady: true,
          },
          (ok, ab) => {
            if (ab) return;
            p.play = S.day;
            p.bond = Math.min(100, p.bond + (ok ? 6 : 3));
            if (p.kind === 'parrot' && ok)
              p.word = pick([
                '"Cash only!"',
                '"Five-oh! Five-oh!"',
                '"Who\'s a good boy?"',
                '"Dinner\'s at seven!"',
                '"Snitches get stitches!"',
              ]);
            toast(
              ok
                ? `${p.name} had the best day ever.${p.word && p.kind === 'parrot' ? ' It now says ' + p.word : ''}`
                : `${p.name} had fun anyway.`,
              'good',
            );
          },
        );
      },
    },
  ];
  if (t.follow)
    btns.push(
      i === S.petOut
        ? {
            l: 'Head home, ' + p.name,
            f: () => {
              S.petOut = -1;
              PETPOS[i] = null;
              toast(`${p.name} trots home.`);
              closeModal();
            },
          }
        : {
            l: 'Come with me',
            dis: S.petOut >= 0,
            f: () => {
              S.petOut = i;
              PFOL.sc = '';
              closeModal();
              toast(`${p.name} falls in beside you.`, 'good');
            },
          },
    );
  btns.push({ l: 'Rename', f: () => namePet(p, () => petMenu(i)) }, { l: 'Close', f: closeModal });
  openModal(
    `${p.name}`,
    `<div class="dlg"><img class="por" alt="" src="${petPortrait(p)}" style="image-rendering:pixelated;width:90px;height:70px;object-fit:contain"><div><p style="font-size:18px;margin:0">${p.word && p.kind === 'parrot' ? p.name + ' squawks: ' + p.word : status}</p>
    <div class="lbl" style="margin-top:8px">Bond</div>${bar(p.bond, 'linear-gradient(#ffb0c8,#e05a8a)')}
    <p class="k">${p.coat} ${t.name.toLowerCase()} · ${t.perk}<br>${petTraitLine(p)}<br>${petHappy(p) ? ' <b style="color:var(--green)">Active.</b>' : ' <b style="color:var(--red)">Needs feeding and a bond of 30 to work.</b>'}<br>Feed it every day. A happy pet raises your family bond every day; a hungry one makes the kids sad.</p></div></div>`,
    btns,
  );
}
// stray dog in the alley
const STRAY = { x: 7 * T + 4, y: 11 * T + 8 };
const STRAY_P = { kind: 'dog', coat: 'Mutt', c1: '#b07a44', c2: '#e8d0a8', seed: 3 };
const strayHere = () =>
  !S.flags.strayDone && S.day >= 1 && hr() >= 7 && hr() < 20 && !(S.pets || []).some((p) => p.kind === 'dog');
function strayMenu() {
  S.learn.dog = true; // the first-day step about the dog is done
  // your first days: half a gas-station sandwich in your pocket is enough
  const scrap = S.day <= 2;
  const food =
    ['petfood', 'groceries'].find((id) => countItem(id) > 0) || fishIds()[0] || (scrap ? 'scrap' : null);
  openModal(
    'A stray',
    `<div class="dlg"><img class="por" alt="" src="${petPortrait(STRAY_P)}" style="image-rendering:pixelated;width:90px;height:70px;object-fit:contain"><div><p style="font-size:18px;margin:0">A scruffy dog has been hanging around your alley. Ribs showing, one ear up, tail going like crazy every time you look at it.</p><p class="k">${food ? 'You could share some food.' : "You have nothing to give it. Boone's sells pet food, or groceries and fish would do."}</p></div></div>`,
    [
      {
        l:
          food === 'scrap'
            ? 'Share the half sandwich in your pocket'
            : food
              ? `Share your ${ITEMS[food].name.toLowerCase()}`
              : 'Nothing to share',
        dis: !food,
        f: () => {
          if (food !== 'scrap') removeItem(food, 1);
          S.flags.strayDone = true;
          const p = newPet('dog', 0);
          p.c1 = STRAY_P.c1;
          p.c2 = STRAY_P.c2;
          p.bond = 35;
          p.fed = S.day;
          S.pets.push(p);
          S.petOut = S.pets.length - 1;
          PFOL.sc = '';
          dialog(
            '',
            [
              'The dog finishes eating and promptly sits on your foot.',
              "Congratulations. You've been adopted.",
            ],
            0,
            () =>
              namePet(p, () => {
                toast(
                  `${p.name} is yours. Talk to it to feed, play or send it home. It lives at home when it's not out with you.`,
                  'lvl',
                );
              }),
          );
        },
      },
      { l: 'Leave it', f: closeModal },
    ],
  );
}
// adoption (phone app)
function pawsApp() {
  const acts = [];
  if (!S.paws || S.paws.day !== S.day) {
    const ks = Object.keys(PET_TYPES);
    S.paws = {
      day: S.day,
      list: Array.from({ length: 4 }, (_, i) => {
        const k = i === 0 ? 'dog' : pick(ks);
        return { k, c: Math.floor(rnd() * PET_TYPES[k].coats.length), n: pick(PET_NAMES) };
      }),
    };
  }
  const full = S.pets.length >= petMax();
  const rows = S.paws.list
    .map((a, i) => {
      if (a.taken) return '';
      const t = PET_TYPES[a.k],
        pp = { kind: a.k, coat: t.coats[a.c][0], c1: t.coats[a.c][1], c2: t.coats[a.c][2] };
      acts.push(() => {
        if (full) return toast(`Your place is full (${petMax()} pets).`, 'bad');
        if (!pay(t.price)) return toast('Not enough cash.', 'bad');
        a.taken = true;
        const p = newPet(a.k, a.c, a.n);
        S.pets.push(p);
        namePet(p, () => {
          toast(`${p.name} is waiting for you at home.`, 'good');
        });
      });
      return `<div class="item"><img class="ic" alt="" src="${petPortrait(pp)}" style="width:54px;height:42px;image-rendering:pixelated"><div><b>${a.n}</b> <span class="k">· ${pp.coat} ${t.name.toLowerCase()}</span><br><span class="k">${t.perk}<br>${petTraitLine(pp)}</span></div><button class="mini" data-a="${acts.length - 1}" ${full || S.dirty + S.clean < t.price ? 'disabled' : ''}>Adopt ${fmt(t.price)}</button></div>`;
    })
    .join('');
  openModal(
    'Paws Rescue',
    `<p class="k">New animals every day. They're delivered to your home. You have ${S.pets.length}/${petMax()} pets.${S.flags.movedIn ? '' : ' The mansion has room for more.'}</p>${rows || '<p>Everyone found a home today. Check back tomorrow.</p>'}`,
    [{ l: 'Back', f: phoneMenu }],
    acts,
  );
}
onNight(() => petNight(), 20);
// nightly upkeep
function petNight() {
  if (!S.pets || !S.pets.length) return;
  let happy = 0,
    hungry = [];
  for (const p of S.pets) {
    if (p.fed === S.day) {
      p.bond = Math.min(100, p.bond + 1);
      if (petHappy(p)) {
        happy++;
        if (p.kind === 'rabbit') happy++;
        if (p.kind === 'cat') S.heat = clamp(S.heat - 2, 0, 100);
      }
    } else {
      p.bond = Math.max(0, p.bond - 4);
      hungry.push(p);
    }
  }
  if (happy) loveUp(Math.min(3, happy));
  if (petFx('bond')) loveUp(Math.round(petFx('bond')));
  if (petFx('cool')) S.heat = clamp(S.heat - Math.round(petFx('cool')), 0, 100);
  if (hungry.length) {
    for (const p of hungry) p.fed = S.day;
    loveUp(-2);
    setTimeout(
      () =>
        toast(
          `Nathan fed ${hungry.map((p) => p.name).join(' and ')} last night because you didn't. He's not happy about it.`,
          'bad',
        ),
      2200,
    );
  }
}
const petGuard = () => ((S.pets || []).some((p) => p.kind === 'parrot' && petHappy(p)) ? 0.5 : 1);
ITEMS.petfood = {
  name: 'Pet food',
  type: 'tool',
  desc: 'A day of kibble for one pet. Talk to your pet to feed it.',
  p: 4,
};
{
  const [c, g] = mk(16, 16),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  R(3, 3, 10, 12, '#2a2228');
  R(4, 4, 8, 10, '#e8483a');
  R(4, 4, 8, 2, '#b8241a');
  R(6, 7, 4, 4, '#f2ece0');
  R(7, 8, 1, 1, '#8a5a3a');
  R(8, 9, 1, 1, '#8a5a3a');
  R(5, 12, 6, 1, '#f5c66a');
  iconURL.petfood = c.toDataURL();
}
