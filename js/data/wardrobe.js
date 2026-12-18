'use strict';
// ---------- WARDROBE ----------
const WEAR = {
  top_red_hoodie: { slot: 'top', name: 'Red hoodie', top: '#c8504a', ts: 'hoodie', p: 0, style: 0 },
  top_black_hoodie: { slot: 'top', name: 'Black hoodie', top: '#2a2a32', ts: 'hoodie', p: 45, style: 1 },
  top_gray_hoodie: {
    slot: 'top',
    name: 'Heather gray hoodie',
    top: '#8a8a96',
    ts: 'hoodie',
    p: 40,
    style: 1,
  },
  top_white_tee: { slot: 'top', name: 'White tee', top: '#e8e4dc', ts: 'tee', p: 15, style: 0 },
  top_green_tee: { slot: 'top', name: 'Olive tee', top: '#5a7a4a', ts: 'tee', p: 15, style: 0 },
  top_track: {
    slot: 'top',
    name: 'Track jacket',
    top: '#3a5ab8',
    ts: 'jacket',
    inner: '#f3ead8',
    p: 90,
    style: 2,
  },
  top_varsity: {
    slot: 'top',
    name: 'Varsity jacket',
    top: '#a8283a',
    ts: 'jacket',
    inner: '#f3ead8',
    p: 140,
    style: 3,
  },
  top_leather: {
    slot: 'top',
    name: 'Leather jacket',
    top: '#4a3024',
    ts: 'jacket',
    inner: '#2a2a2a',
    p: 220,
    style: 4,
  },
  top_suit: {
    slot: 'top',
    name: 'Black suit',
    top: '#22222c',
    ts: 'jacket',
    inner: '#f3ead8',
    tie: true,
    p: 650,
    style: 7,
  },
  pants_jeans: { slot: 'pants', name: 'Blue jeans', pants: '#3d4a6b', p: 0, style: 0 },
  pants_black: { slot: 'pants', name: 'Black jeans', pants: '#1e1e26', p: 40, style: 1 },
  pants_cargo: { slot: 'pants', name: 'Cargo pants', pants: '#5a6a3a', p: 50, style: 1 },
  pants_sweats: { slot: 'pants', name: 'Gray sweats', pants: '#8a8a96', p: 30, style: 0 },
  pants_khaki: { slot: 'pants', name: 'Khakis', pants: '#b89a6a', p: 45, style: 1 },
  shoes_white: { slot: 'shoes', name: 'White sneakers', shoes: '#e8e0d0', p: 0, style: 0 },
  shoes_red: { slot: 'shoes', name: 'Red high-tops', shoes: '#c03a3a', p: 80, style: 2 },
  shoes_blue: { slot: 'shoes', name: 'Blue runners', shoes: '#3a6ac0', p: 60, style: 1 },
  shoes_boots: { slot: 'shoes', name: 'Work boots', shoes: '#6a4a28', p: 70, style: 1 },
  shoes_gold: { slot: 'shoes', name: 'Gold kicks', shoes: '#e8c040', p: 400, style: 5 },
  hat_red_cap: { slot: 'hat', name: 'Red cap', hat: 'cap', hatc: '#c03a3a', p: 25, style: 1 },
  hat_black_cap: { slot: 'hat', name: 'Black cap', hat: 'cap', hatc: '#22222a', p: 25, style: 1 },
  hat_beanie: { slot: 'hat', name: 'Green beanie', hat: 'beanie', hatc: '#4a8a5a', p: 20, style: 1 },
  hat_bucket: { slot: 'hat', name: 'Bucket hat', hat: 'bucket', hatc: '#d8c8a0', p: 45, style: 2 },
  acc_shades: { slot: 'acc', name: 'Sunglasses', acc: 'shades', p: 60, style: 2 },
  top_designer: {
    slot: 'top',
    name: 'Designer blazer',
    top: '#e8e0f0',
    ts: 'jacket',
    inner: '#1a1a22',
    p: 1500,
    style: 9,
    lux: true,
  },
  pants_designer: { slot: 'pants', name: 'Tailored slacks', pants: '#2a2a3a', p: 700, style: 4, lux: true },
  shoes_designer: { slot: 'shoes', name: 'Italian loafers', shoes: '#5a2a1a', p: 1200, style: 7, lux: true },
  hat_white_cap: { slot: 'hat', name: 'Club cap', hat: 'cap', hatc: '#f3ead8', p: 300, style: 3, lux: true },
  acc_chain: { slot: 'acc', name: 'Gold chain', acc: 'chain', p: 300, style: 4 },
  // crate-only clothes (p: 0 keeps them out of the shops; `crate` is the rarity they drop at).
  // `perk` is a bonus that works only while the piece is worn: Epic pieces lift sale prices a little, and each
  // Legendary piece does one thing of its own. wearFx() adds them up.
  hat_teal_cap: {
    slot: 'hat',
    name: 'Teal cap',
    hat: 'cap',
    hatc: '#2aa8a0',
    p: 0,
    style: 2,
    crate: 'common',
  },
  top_orange_tee: {
    slot: 'top',
    name: 'Sunset tee',
    top: '#f08a3a',
    ts: 'tee',
    p: 0,
    style: 1,
    crate: 'common',
  },
  shoes_green: { slot: 'shoes', name: 'Lime runners', shoes: '#7ad84a', p: 0, style: 2, crate: 'common' },
  pants_camo: { slot: 'pants', name: 'Olive cargos', pants: '#5a6a3a', p: 0, style: 2, crate: 'common' },
  top_teal_bomber: {
    slot: 'top',
    name: 'Teal bomber',
    top: '#1f8a8a',
    ts: 'jacket',
    inner: '#f0a030',
    p: 0,
    style: 4,
    crate: 'rare',
  },
  hat_pink_beanie: {
    slot: 'hat',
    name: 'Hot pink beanie',
    hat: 'beanie',
    hatc: '#ff4fae',
    p: 0,
    style: 3,
    crate: 'rare',
  },
  shoes_purple: { slot: 'shoes', name: 'Violet high-tops', shoes: '#8a4ad8', p: 0, style: 3, crate: 'rare' },
  top_neon_hoodie: {
    slot: 'top',
    name: 'Neon hoodie',
    top: '#4ad6ff',
    ts: 'hoodie',
    p: 0,
    style: 3,
    crate: 'rare',
  },
  top_snake: {
    slot: 'top',
    name: 'Midnight snake jacket',
    top: '#3a1a5a',
    ts: 'jacket',
    inner: '#ffd56a',
    p: 0,
    style: 6,
    crate: 'epic',
    perk: { price: 0.02 },
  },
  shoes_chrome: {
    slot: 'shoes',
    name: 'Chrome kicks',
    shoes: '#d8e0f0',
    p: 0,
    style: 6,
    crate: 'epic',
    perk: { price: 0.02 },
  },
  hat_gold_bucket: {
    slot: 'hat',
    name: 'Gold bucket hat',
    hat: 'bucket',
    hatc: '#e8c040',
    p: 0,
    style: 5,
    crate: 'epic',
    perk: { price: 0.02 },
  },
  pants_white: {
    slot: 'pants',
    name: 'All-white slacks',
    pants: '#f0ece4',
    p: 0,
    style: 5,
    crate: 'epic',
    perk: { price: 0.02 },
  },
  top_dogfather: {
    slot: 'top',
    name: 'The Dogfather coat',
    top: '#f6f0e0',
    ts: 'jacket',
    inner: '#c8902a',
    p: 0,
    style: 11,
    crate: 'legendary',
    perk: { wage: 0.1 },
  },
  shoes_diamond: {
    slot: 'shoes',
    name: 'Diamond-sole kicks',
    shoes: '#b8f0ff',
    p: 0,
    style: 9,
    crate: 'legendary',
    perk: { run: 0.2 },
  },
  hat_crown_cap: {
    slot: 'hat',
    name: 'Kingpin cap',
    hat: 'cap',
    hatc: '#ffb020',
    p: 0,
    style: 8,
    crate: 'legendary',
    perk: { heat: 0.15 },
  },
};
// What a worn perk does, in words. Used by item cards, the wardrobe, crate contents and crate results.
const WEAR_PERK = {
  price: (v) => `+${Math.round(v * 100)}% sale prices`,
  wage: (v) => `crew wages cost ${Math.round(v * 100)}% less`,
  run: (v) => `running drains ${Math.round(v * 100)}% less energy`,
  heat: (v) => `heat cools ${Math.round(v * 100)}% faster`,
};
const wearPerkTxt = (id) => {
  const P = WEAR[id] && WEAR[id].perk;
  return P
    ? Object.keys(P)
        .map((k) => WEAR_PERK[k](P[k]))
        .join(', ') + ' while worn'
    : '';
};
// Total of one perk across everything you have on right now.
function wearFx(k) {
  let v = 0;
  if (typeof S === 'undefined' || !S || !S.wear) return 0;
  for (const sl in S.wear) {
    const W = WEAR[S.wear[sl]];
    if (W && W.perk && W.perk[k]) v += W.perk[k];
  }
  return v;
}
// "Legendary" in its colour, for a crate-only piece or a loot trinket ('' for anything else).
const rarTag = (id) => {
  const r = WEAR[id] ? WEAR[id].crate : typeof NEWT !== 'undefined' && NEWT[id] && NEWT[id].rar;
  return r ? `<b class="rar" style="color:${RAR[r].c}">${RAR[r].n}</b>` : '';
};
for (const k in WEAR)
  ITEMS[k] = {
    name: WEAR[k].name,
    type: 'wear',
    desc: `Clothing (${WEAR[k].slot}). Hold and press E, or open your wardrobe (C), to put it on.${WEAR[k].style ? ` +${WEAR[k].style} drip.` : ''}${WEAR[k].perk ? ` ${wearPerkTxt(k).replace(/^./, (c) => c.toUpperCase())}.` : ''}`,
    p: Math.floor(WEAR[k].p / 3),
  };
const SLOT_NAMES = { hat: 'Hat', top: 'Top', pants: 'Pants', shoes: 'Shoes', acc: 'Accessory' };
const HAIR_STYLES = [
  'short',
  'long',
  'buzz',
  'afro',
  'bun',
  'mohawk',
  'curly',
  'dreads',
  'ponytail',
  'slick',
];
const HAIR_COLORS = [
  '#1a1210',
  '#3a2a22',
  '#6a3a1a',
  '#b8782a',
  '#d8b060',
  '#8a8a8a',
  '#a83a2a',
  '#e86aa8',
  '#3a8ac0',
];
const drip = () =>
  petFx('drip') +
  Object.values(S.wear).reduce((a, k) => a + (k && WEAR[k] ? WEAR[k].style + crateQDrip(k) : 0), 0) +
  (hasT('t_locket') ? 3 : 0) +
  (hasT('t_style') ? 6 : 0) +
  (hasT('t_nribbon') ? 3 : 0) +
  (hasT('t_watch') ? 5 : 0) +
  (hasT('t_rollie') ? 10 : 0) +
  carDrip();
const dripBonus = () => Math.min(0.15, drip() * 0.01);
let plCache = { sig: '', L: null };
function playerLook() {
  const w = S.wear,
    sig = JSON.stringify([w, S.hood, S.hair, S.skin, S.beard]);
  if (sig === plCache.sig) return plCache.L;
  const top = WEAR[w.top] || WEAR.top_red_hoodie;
  const L = {
    id: 'pl' + sig,
    skin: S.skin || '#e0a982',
    beard: S.beard || null,
    hair: S.hair.color,
    style: S.hair.style,
    top: top.top,
    ts: top.ts,
    inner: top.inner,
    tie: top.tie,
    pants: (WEAR[w.pants] || WEAR.pants_jeans).pants,
    shoes: (WEAR[w.shoes] || WEAR.shoes_white).shoes,
  };
  if (w.hat) {
    L.hat = WEAR[w.hat].hat;
    L.hatc = WEAR[w.hat].hatc;
  } else if (top.ts === 'hoodie' && S.hood) L.hat = 'hood';
  if (w.acc) L.acc = WEAR[w.acc].acc;
  plCache = { sig, L };
  return L;
}
function equip(id) {
  const slot = WEAR[id].slot,
    prev = S.wear[slot];
  if (!removeItem(id, 1)) return;
  if (prev && addItem(prev, 1) > 0) {
    addItem(id, 1);
    return toast("No room in your backpack for what you're wearing.", 'bad');
  }
  S.wear[slot] = id;
  toast('Put on ' + WEAR[id].name);
}
function unequip(slot) {
  const id = S.wear[slot];
  if (!id) return;
  if (['top', 'pants', 'shoes'].includes(slot))
    return toast("You can't walk around without that. Swap it for something else.");
  if (addItem(id, 1) > 0) return toast('Backpack is full.', 'bad');
  S.wear[slot] = null;
}
function portrait() {
  const spr = charSprite(playerLook(), 'down', 0);
  return spr.toDataURL();
}
function wardrobe() {
  const acts = [];
  const slots = Object.keys(SLOT_NAMES)
    .map((sl) => {
      const id = S.wear[sl];
      let b = '';
      if (id && ['hat', 'acc'].includes(sl)) {
        acts.push(() => {
          unequip(sl);
          wardrobe();
        });
        b = `<button class="mini" data-a="${acts.length - 1}">Take off</button>`;
      }
      return `<div class="item"><div><span class="k">${SLOT_NAMES[sl]}</span><br>${id ? `${WEAR[id].name} ${rarTag(id)}${wearPerkTxt(id) ? `<br><span class="up">${wearPerkTxt(id)}</span>` : ''}` : 'none'}</div>${b}</div>`;
    })
    .join('');
  const owned = S.inv
    .slice(0, invSize())
    .map((s, i) => (s && ITEMS[s.id].type === 'wear' ? s.id : null))
    .filter(Boolean);
  const list = [...new Set(owned)]
    .map((id) => {
      acts.push(() => {
        equip(id);
        wardrobe();
      });
      return `<div class="item"><img class="ic" src="${icon(id)}" alt=""><div>${WEAR[id].name} ${rarTag(id)} <span class="k">(${SLOT_NAMES[WEAR[id].slot]} · +${WEAR[id].style + crateQDrip(id)} drip)</span>${wearPerkTxt(id) ? `<br><span class="up">${wearPerkTxt(id)}</span>` : ''}</div><button class="mini" data-a="${acts.length - 1}">Wear</button></div>`;
    })
    .join('');
  const trs = S.trink
    .map((t, i) => {
      let b = '';
      if (t) {
        acts.push(() => {
          if (addItem(t, 1) > 0) return toast('Backpack full.', 'bad');
          S.trink[i] = null;
          wardrobe();
        });
        b = `<button class="mini" data-a="${acts.length - 1}">Take off</button>`;
      }
      return `<div class="item">${t ? `<img class="ic" src="${icon(t)}" alt="">` : ''}<div><span class="k">Trinket ${i + 1}</span><br>${t ? `<b>${TRINKETS[t].name}</b> ${rarTag(t)} <span class="k">${TRINKETS[t].d}</span>` : 'empty'}</div>${b}</div>`;
    })
    .join('');
  const ownedT = [
    ...new Set(
      S.inv
        .slice(0, invSize())
        .filter((s) => s && ITEMS[s.id].type === 'trinket')
        .map((s) => s.id),
    ),
  ];
  const tlist = ownedT
    .map((id) => {
      acts.push(() => {
        const k = S.trink.indexOf(null);
        if (k < 0) return toast('All 3 trinket slots are full. Take one off first.', 'bad');
        removeItem(id, 1);
        S.trink[k] = id;
        wardrobe();
      });
      return `<div class="item"><img class="ic" src="${icon(id)}" alt=""><div><b>${TRINKETS[id].name}</b> ${rarTag(id)} <span class="k">${TRINKETS[id].d}</span></div><button class="mini" data-a="${acts.length - 1}">Equip</button></div>`;
    })
    .join('');
  const top = WEAR[S.wear.top];
  openModal(
    'Wardrobe',
    `<div style="display:flex;gap:20px;flex-wrap:wrap;align-items:flex-start">
    <div style="text-align:center"><img src="${portrait()}" alt="Your character" style="width:108px;height:168px;image-rendering:pixelated;background:#2a1e18;border:2px solid #1a100c;border-radius:4px;padding:6px"><p class="k" style="margin-top:6px">Drip ${drip()} · +${Math.round(dripBonus() * 100)}% sale prices${wearFx('price') ? `<br>Worn perks · +${Math.round(wearFx('price') * 100)}% more` : ''}</p></div>
    <div style="flex:1;min-width:260px">${slots}</div></div>
    <p class="k" style="margin-top:10px">Clothes in your backpack</p>${list || "<p>None. Megan's, at the south end of town, sells clothes and has a barber chair.</p>"}
    <p class="k" style="margin-top:14px">Trinkets (3 slots)</p>${trs}${tlist ? '<p class="k" style="margin-top:8px">Trinkets in your backpack</p>' + tlist : ''}`,
    [
      {
        l: S.hood ? 'Hood down' : 'Hood up',
        dis: !(top && top.ts === 'hoodie') || !!S.wear.hat,
        f: () => {
          S.hood = !S.hood;
          wardrobe();
        },
      },
      { l: 'Mirror', f: () => creator(false, wardrobe) },
      { l: 'Close', f: closeModal },
    ],
    acts,
  );
  panelOpen = true;
}
function threadsMenu() {
  const acts = [];
  const cards = Object.keys(WEAR)
    .filter((k) => WEAR[k].p > 0 && !WEAR[k].lux)
    .map((id) => {
      const w = WEAR[id];
      return {
        id,
        name: w.name,
        desc: `${SLOT_NAMES[w.slot]}${w.style ? ` · +${w.style} drip` : ''}`,
        price: w.p,
        f: () => {
          if (addItem(id, 1) > 0) return toast('Backpack full.', 'bad');
          if (!pay(w.p)) {
            removeItem(id, 1);
            return toast('Not enough cash.', 'bad');
          }
          toast('Bought ' + w.name);
          threadsMenu();
        },
      };
    });
  const rows = shopWallet() + shopGrid(cards, acts);
  openModal(
    "Megan's · Clothing & Barber",
    `<p>"Look like money and people pay like you got money."</p><p class="k">Drip from your outfit raises the price buyers pay, up to +15%. Clothes go in your backpack; open your wardrobe with C to put them on.</p>${rows}`,
    [{ l: 'Barber chair ($20)', f: barberMenu }, closeBtn],
    acts,
  );
}
function barberMenu() {
  const acts = [];
  const st = HAIR_STYLES.map((h) => {
    acts.push(() => {
      if (!pay(20)) return toast('Not enough cash.', 'bad');
      S.hair.style = h;
      barberMenu();
    });
    return `<button class="mini ${S.hair.style === h ? 'on' : ''}" data-a="${acts.length - 1}">${h}</button>`;
  }).join(' ');
  const co = HAIR_COLORS.map((c) => {
    acts.push(() => {
      if (!pay(20)) return toast('Not enough cash.', 'bad');
      S.hair.color = c;
      barberMenu();
    });
    return `<button class="mini ${S.hair.color === c ? 'on' : ''}" data-a="${acts.length - 1}" style="background:${c};width:34px;height:30px" aria-label="Hair color ${c}"></button>`;
  }).join(' ');
  openModal(
    'Barber chair',
    `<div style="display:flex;gap:20px;align-items:flex-start;flex-wrap:wrap"><img src="${portrait()}" alt="Your character" style="width:108px;height:168px;image-rendering:pixelated;background:#2a1e18;border:2px solid #1a100c;border-radius:4px;padding:6px">
    <div style="flex:1"><p class="k">Cut ($20 each)</p><p>${st}</p><p class="k">Color ($20 each)</p><p>${co}</p><p class="k">Take your hood down (wardrobe) to show off the cut.</p></div></div>`,
    [{ l: 'Back', f: threadsMenu }, closeBtn],
    acts,
  );
}
