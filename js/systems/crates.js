'use strict';
// ---------- CRATES: the reel, real loot, quality, scrap, keys, bad-luck protection, the trophy case ----------
// Odds (CRATE_ODDS) and rarities (RAR) live in hooks.js. Everything here uses in-game money and progress only.
// Save fields: S.crates (now with .street), S.keys, S.scrap, S.pity {e, l}, S.cfound {id: best quality + 1},
// S.csets {rarity: true}.
CRATE_ODDS.street = [45, 35, 15, 5];
RAR.street = { n: 'Street', c: '#ff4fae' };
const CR_KS = ['common', 'rare', 'epic', 'legendary'];
const CR_TYPES = ['common', 'rare', 'epic', 'legendary', 'street'];
const PITY_E = 10,
  PITY_L = 40;
const QUAL = [
  { n: 'Beat-up', w: 30, drip: 0, c: '#8a8078' },
  { n: 'Clean', w: 45, drip: 0, c: '#d8d0c0' },
  { n: 'Mint', w: 23, drip: 1, c: '#7cf0a0' },
  { n: 'Gold', w: 2, drip: 3, c: '#ffd56a' },
];
const SCRAP_DUPE = { common: 2, rare: 5, epic: 12, legendary: 40 };
const SCRAP_BUY = { common: 6, rare: 15, epic: 40, legendary: 120 };
const SCRAP_UP = { common: 10, rare: 25, epic: 60 };
const SCRAP_KEY = 8;
const SET_RW = { common: 'rare', rare: 'epic', epic: 'legendary', legendary: 'cash' };
// Every item a crate can drop, by rarity: crate-only clothes and the loot trinkets.
const CR_POOL = (() => {
  const P = { common: [], rare: [], epic: [], legendary: [] };
  for (const k in WEAR) if (WEAR[k].crate) P[WEAR[k].crate].push(k);
  for (const k in NEWT) P[NEWT[k].rar].push(k);
  return P;
})();
const CR_ITEM_CHANCE = { common: 0.45, rare: 0.5, epic: 0.6, legendary: 0.7 };
// What an item does, in a line: slot, drip and any worn perk for clothes, the effect for a trinket.
const crFxTxt = (id, hl) => {
  if (!WEAR[id]) return NEWT[id].d;
  const p = wearPerkTxt(id);
  return `${SLOT_NAMES[WEAR[id].slot]} · +${WEAR[id].style} drip${p ? ` · ${hl ? `<b class="crt-perk">${p}</b>` : p}` : ''}`;
};
const crRar = (id) => (WEAR[id] ? WEAR[id].crate : NEWT[id] && NEWT[id].rar);
const crFound = (id) => !!(S.cfound && S.cfound[id]);
const crQ = (id) => (S.cfound && S.cfound[id] ? S.cfound[id] - 1 : -1);
// Extra drip from a Mint or Gold find (used by drip() in wardrobe.js).
const crateQDrip = (id) => (WEAR[id] && WEAR[id].crate && crQ(id) >= 0 ? QUAL[crQ(id)].drip : 0);
const crState = () => {
  S.crates = S.crates || {};
  for (const k of CR_TYPES) S.crates[k] = S.crates[k] || 0;
  S.pity = S.pity || { e: 0, l: 0 };
  S.cfound = S.cfound || {};
  S.csets = S.csets || {};
  S.keys = S.keys || 0;
  S.scrap = S.scrap || 0;
  // trinkets earned before the trophy case existed still count
  for (const k in NEWT) if (!S.cfound[k] && (hasT(k) || countItem(k) > 0)) S.cfound[k] = 1;
};
// Crates you could open right now (street crates need a key each).
function cratesOpenable() {
  if (!S.crates) return 0;
  return CR_KS.reduce((a, k) => a + (S.crates[k] || 0), 0) + Math.min(S.crates.street || 0, S.keys || 0);
}
function giveKey(n, why) {
  crState();
  S.keys += n;
  toast(`Crate key${n > 1 ? 's' : ''} +${n}. ${why || ''}`, 'good');
}
function giveStreetCrate(why) {
  crState();
  S.crates.street++;
  toast(`Street crate! ${why || ''} It needs a key to open.`, 'lvl');
}
// ----- rolling -----
function crRollRarity(crate) {
  const o = CRATE_ODDS[crate];
  let r = rnd('loot') * 100,
    out = 'legendary';
  for (let i = 0; i < 4; i++) {
    r -= o[i];
    if (r < 0) {
      out = CR_KS[i];
      break;
    }
  }
  if (crate === 'legendary') return out;
  // bad-luck protection
  const P = S.pity;
  P.e++;
  P.l++;
  if (P.l >= PITY_L) out = 'legendary';
  else if (P.e >= PITY_E && CR_KS.indexOf(out) < 2) out = 'epic';
  if (out === 'legendary') P.l = 0;
  if (out === 'epic' || out === 'legendary') P.e = 0;
  return out;
}
function crRollQuality() {
  let r = rnd('loot') * 100;
  for (let i = 0; i < QUAL.length; i++) {
    r -= QUAL[i].w;
    if (r < 0) return i;
  }
  return 1;
}
function crCash(r) {
  if (r === 'common') {
    const g = crateCash('common');
    S.dirty += g;
    const fert = rnd('loot') < 0.5;
    giveItem(fert ? 'fert' : 'drink', fert ? 3 : 2);
    return {
      r,
      cash: true,
      icon: fert ? 'fert' : 'drink',
      name: `${fmt(g)} dirty`,
      sub: fert ? 'and 3 fertilizer' : 'and 2 energy drinks',
    };
  }
  if (r === 'rare') {
    const g = crateCash('rare');
    S.dirty += g;
    S.cred += 1;
    return { r, cash: true, name: `${fmt(g)} dirty`, sub: 'and 1 Cred' };
  }
  if (r === 'epic') {
    const g = crateCash('epic');
    S.dirty += g;
    S.cred += 3;
    return { r, cash: true, name: `${fmt(g)} dirty`, sub: 'and 3 Cred' };
  }
  const g = crateCash('legendary');
  S.clean += g;
  S.cred += 8;
  return { r, cash: true, name: `${fmt(g)} clean`, sub: 'and 8 Cred' };
}
// Hand over an item: new, a better copy, or a duplicate that becomes scrap.
function crGrant(id, q) {
  const r = crRar(id),
    wear = !!WEAR[id];
  const had = crFound(id),
    oldQ = crQ(id);
  const res = {
    r,
    id,
    name: ITEMS[id].name,
    sub: crFxTxt(id, true),
  };
  if (wear) {
    res.q = q;
    if (!had) {
      S.cfound[id] = q + 1;
      giveItem(id, 1);
      res.isNew = true;
    } else if (q > oldQ) {
      S.cfound[id] = q + 1;
      res.up = true;
    } else res.dupe = true;
  } else if (!had) {
    S.cfound[id] = 1;
    giveItem(id, 1);
    res.isNew = true;
  } else res.dupe = true;
  if (res.dupe) {
    res.scrap = SCRAP_DUPE[r];
    S.scrap += res.scrap;
  }
  return res;
}
function crRollLoot(crate) {
  const r = crRollRarity(crate);
  S.stats.crates = (S.stats.crates || 0) + 1;
  if (CR_POOL[r].length && rnd('loot') < CR_ITEM_CHANCE[r]) {
    const id = pick(CR_POOL[r]);
    return crGrant(id, WEAR[id] ? crRollQuality() : 0);
  }
  return crCash(r);
}
// A tile that only flies past on the reel.
function crFiller(crate) {
  const o = CRATE_ODDS[crate];
  let x = rnd('loot') * 100,
    r = 'legendary';
  for (let i = 0; i < 4; i++) {
    x -= o[i];
    if (x < 0) {
      r = CR_KS[i];
      break;
    }
  }
  if (rnd('loot') < 0.6 && CR_POOL[r].length) {
    const id = pick(CR_POOL[r]);
    return { r, id, name: ITEMS[id].name };
  }
  return {
    r,
    cash: true,
    name: { common: '$ dirty', rare: '$$ dirty', epic: '$$$ dirty', legendary: '$$$$ clean' }[r],
  };
}
const crTile = (t) =>
  `<div class="crt-t${t.q === 3 ? ' gold' : ''}" style="--c:${RAR[t.r].c}">${t.id || t.icon ? `<img class="ic" src="${icon(t.id || t.icon)}" alt="">` : '<i>$</i>'}<span>${t.name}</span></div>`;
// ----- opening -----
let CRT = null;
function crCanOpen(c) {
  crState();
  if (!S.crates[c]) return false;
  if (c === 'street' && S.keys < 1) return false;
  return true;
}
function crTake(c) {
  S.crates[c]--;
  if (c === 'street') S.keys--;
  return crRollLoot(c);
}
function openCrate(c) {
  if (!crCanOpen(c)) {
    if (c === 'street' && S.crates && S.crates.street)
      toast(
        'You need a crate key. Big-score streaks, a perfect trivia night and the prize counter have them.',
        'bad',
      );
    return;
  }
  closeModal();
  crReel([{ c, res: crTake(c) }], false);
}
function openAllCrates() {
  crState();
  const list = [];
  for (const c of CR_TYPES) while (crCanOpen(c) && list.length < 30) list.push({ c, res: crTake(c) });
  if (!list.length) return;
  closeModal();
  crReel(list, true);
}
// Play the reel for each crate in turn, then show what came out. The loot is already granted, so closing early
// or skipping never loses anything.
function crReel(list, fast) {
  let el = $('crt');
  if (!el) {
    el = document.createElement('div');
    el.id = 'crt';
    el.innerHTML =
      '<div class="crt-in"><div class="crt-h"><b id="crtN"></b><small id="crtK"></small></div><div class="crt-st" id="crtSt"><canvas id="crtC"></canvas><div class="crt-pin"></div><div class="crt-fade"></div><div class="crt-strip" id="crtStrip"></div></div><div class="crt-f"><button id="crtSkip" type="button">Skip (Space)</button></div></div>';
    document.body.appendChild(el);
  }
  el.style.display = 'flex';
  modalOpen = true;
  for (const k in keys) keys[k] = false;
  CRT = { list, i: 0, fast, skipAll: false };
  const quick = navigator.webdriver && !window.__crateSlow;
  CRT.kd = (e) => {
    const k = e.key.toLowerCase();
    if (k === ' ' || k === 'enter' || k === 'e' || k === 'escape') {
      e.preventDefault();
      e.stopPropagation();
      crSkip(k === 'escape');
    }
  };
  addEventListener('keydown', CRT.kd, true);
  $('crtSkip').onclick = () => crSkip(false);
  const next = () => {
    if (!CRT) return;
    if (CRT.i >= list.length || CRT.skipAll) return crDone();
    const { c, res } = list[CRT.i];
    const big = res.r === 'epic' || res.r === 'legendary';
    $('crtN').textContent = `${RAR[c].n} crate`;
    $('crtN').style.color = RAR[c].c;
    $('crtK').textContent = list.length > 1 ? `${CRT.i + 1} of ${list.length}` : '';
    const N = 44,
      at = 38,
      items = [];
    for (let k = 0; k < N; k++) items.push(k === at ? res : crFiller(c));
    // the tease: sometimes something better sits right next to where it lands
    if (rnd() < 0.45 && res.r !== 'legendary' && c !== 'legendary') {
      const up = CR_KS[Math.min(3, CR_KS.indexOf(res.r) + 1 + (rnd() < 0.3 ? 1 : 0))];
      const id = pick(CR_POOL[up]);
      items[at + (rnd() < 0.5 ? 1 : -1)] = { r: up, id, name: ITEMS[id].name };
    }
    const strip = $('crtStrip'),
      st = $('crtSt');
    strip.innerHTML = items.map(crTile).join('');
    st.className = 'crt-st';
    const W = st.clientWidth,
      step = 128;
    const end = -(at * step + 60 - W / 2) + (rnd() * 84 - 42);
    const dur = quick ? 120 : fast ? 1100 : big ? 6400 : 4600;
    const t0 = performance.now();
    let lastIdx = -1;
    CRT.finish = null;
    const land = () => {
      CRT.raf = 0;
      strip.style.transform = `translate(${end}px,-50%)`;
      strip.children[at].classList.add('win');
      if (big && !quick) {
        st.classList.add('big');
        st.style.setProperty('--c', RAR[res.r].c);
        sfx('rare');
        crBurst(RAR[res.r].c);
      } else sfx(res.dupe ? 'click' : 'coin');
      CRT.i++;
      CRT.t = setTimeout(next, quick ? 30 : fast ? (big ? 900 : 350) : big ? 1700 : 800);
    };
    CRT.finish = () => {
      cancelAnimationFrame(CRT.raf);
      land();
    };
    const frame = (now) => {
      if (!CRT) return;
      const t = Math.min(1, (now - t0) / dur),
        e = 1 - Math.pow(1 - t, big && !fast ? 5 : 4);
      const x = end * e;
      strip.style.transform = `translate(${x}px,-50%)`;
      const idx = Math.floor((-x + W / 2) / step);
      if (idx !== lastIdx) {
        lastIdx = idx;
        if (!quick) sfx('click');
      }
      if (t < 1) CRT.raf = requestAnimationFrame(frame);
      else {
        CRT.finish = null;
        land();
      }
    };
    CRT.raf = requestAnimationFrame(frame);
  };
  next();
}
function crSkip(all) {
  if (!CRT) return;
  if (all || CRT.fast) CRT.skipAll = true;
  if (CRT.finish) {
    const f = CRT.finish;
    CRT.finish = null;
    f();
  } else if (CRT.skipAll) {
    clearTimeout(CRT.t);
    crDone();
  }
}
// Confetti in the pull's color, behind the reel.
function crBurst(col) {
  const c = $('crtC'),
    st = $('crtSt');
  c.width = st.clientWidth;
  c.height = st.clientHeight;
  const g = c.getContext('2d'),
    t0 = performance.now();
  const P = Array.from({ length: 90 }, (_, i) => {
    const a = rnd() * 6.28,
      v = 120 + rnd() * 380;
    return {
      x: c.width / 2,
      y: c.height / 2,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 80,
      s: 3 + rnd() * 5,
      c: i % 3 ? col : '#fff',
    };
  });
  const step = (now) => {
    const t = (now - t0) / 1000;
    g.clearRect(0, 0, c.width, c.height);
    if (t > 1.6 || !CRT) return;
    for (const p of P) {
      p.vy += 500 / 60;
      p.x += p.vx / 60;
      p.y += p.vy / 60;
      g.globalAlpha = Math.max(0, 1 - t / 1.6);
      g.fillStyle = p.c;
      g.fillRect(p.x, p.y, p.s, p.s);
    }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
function crResLine(res) {
  const q = res.q != null ? QUAL[res.q] : null;
  return `${q ? `<span style="color:${q.c}">${q.n}</span> ` : ''}<b>${res.name}</b>${res.sub ? ` <span class="k">· ${res.sub}</span>` : ''}${res.isNew && !res.cash ? ' <span class="crt-new">NEW</span>' : ''}${res.up ? ` <span class="crt-new">BETTER COPY</span>` : ''}${res.dupe ? ` <span class="k">· duplicate, +${res.scrap} Scrap</span>` : ''}`;
}
function crDone() {
  const list = CRT.list;
  removeEventListener('keydown', CRT.kd, true);
  clearTimeout(CRT.t);
  cancelAnimationFrame(CRT.raf);
  CRT = null;
  $('crt').style.display = 'none';
  modalOpen = false;
  const sets = crCheckSets();
  const left = cratesOpenable();
  const btns = [{ l: 'Nice', f: () => journal('ach') }];
  if (left) btns.push({ l: `Open another (${left} left)`, f: () => journal('crates') });
  btns.push({ l: 'Trophy case', f: () => journal('case') });
  if (list.length === 1) {
    const { res } = list[0];
    openModal(
      `${RAR[res.r].n} pull`,
      `<div class="crt-res" style="--c:${RAR[res.r].c}">${crTile(res)}<div><div class="crt-rr">${RAR[res.r].n.toUpperCase()}</div><p style="font-size:19px;margin:4px 0">${crResLine(res)}</p>${res.id && WEAR[res.id] ? '<p class="k">It\'s in your backpack. Put it on from your wardrobe (C).</p>' : res.id && res.isNew ? '<p class="k">Equip it in a trinket slot from your wardrobe (C).</p>' : ''}${sets}</div></div>`,
      btns,
    );
  } else {
    const order = [...list].sort((a, b) => CR_KS.indexOf(b.res.r) - CR_KS.indexOf(a.res.r));
    const scrap = list.reduce((a, x) => a + (x.res.scrap || 0), 0);
    openModal(
      `Opened ${list.length} crates`,
      `<div class="crt-sum">${order.map(({ res }) => `<div class="crt-row" style="--c:${RAR[res.r].c}">${crTile(res)}<div><span class="crt-rr">${RAR[res.r].n.toUpperCase()}</span><br>${crResLine(res)}</div></div>`).join('')}</div>${scrap ? `<p class="k">Duplicates gave ${scrap} Scrap. Trade it at Logan's.</p>` : ''}${sets}`,
      btns,
    );
  }
}
// ----- sets and the trophy case -----
function crCheckSets() {
  let out = '';
  for (const r of CR_KS) {
    if (S.csets[r] || !CR_POOL[r].every(crFound)) continue;
    S.csets[r] = true;
    const rw = SET_RW[r];
    const setCash = niceCash(Math.max(10000, dayIncome() * 6));
    if (rw === 'cash') {
      S.clean += setCash;
      S.cred += 10;
    } else S.crates[rw]++;
    out += `<p class="crt-set" style="--c:${RAR[r].c}">Set complete: every ${RAR[r].n} item found! Reward: ${rw === 'cash' ? `${fmt(setCash)} clean and 10 Cred` : `a ${RAR[rw].n} crate`}.</p>`;
    sfx('level');
  }
  return out;
}
function caseTab() {
  crState();
  const total = CR_KS.reduce((a, r) => a + CR_POOL[r].length, 0),
    got = CR_KS.reduce((a, r) => a + CR_POOL[r].filter(crFound).length, 0);
  return (
    `<p>Everything a crate can drop. <b>${got} of ${total}</b> found.</p><p class="k">Clothes come in four conditions: ${QUAL.map((q) => `<span style="color:${q.c}">${q.n}</span>${q.drip ? ` (+${q.drip} drip)` : ''}`).join(', ')}. Pull the same piece again in better condition and yours is replaced. Gold is about 1 in 50.</p>` +
    CR_KS.map((r) => {
      const pool = CR_POOL[r],
        n = pool.filter(crFound).length;
      const rw = SET_RW[r];
      return `<div class="lbl" style="color:${RAR[r].c};margin-top:12px">${RAR[r].n} · ${n} / ${pool.length} ${S.csets[r] ? '· set complete ✓' : `· finish the set for ${rw === 'cash' ? '$50,000 clean and 10 Cred' : `a ${RAR[rw].n} crate`}`}</div><div class="crt-case">${pool
        .map((id) => {
          const f = crFound(id),
            q = WEAR[id] && f ? QUAL[crQ(id)] : null;
          return `<div class="crt-t${f ? '' : ' miss'}${q && crQ(id) === 3 ? ' gold' : ''}" style="--c:${RAR[r].c}" title="${f ? ITEMS[id].desc.replace(/"/g, '') : 'Not found yet'}"><img class="ic" src="${icon(id)}" alt=""><span>${f ? ITEMS[id].name : '???'}</span>${q ? `<small style="color:${q.c}">${q.n}</small>` : ''}</div>`;
        })
        .join('')}</div>`;
    }).join('')
  );
}
// ----- looking inside before you open -----
function crateInfo(c) {
  crState();
  const o = CRATE_ODDS[c],
    n = S.crates[c];
  const need =
    c === 'street'
      ? `<p>${S.keys ? `You have <b>${S.keys}</b> key${S.keys > 1 ? 's' : ''}.` : '<b style="color:var(--red)">Needs a crate key.</b>'} <span class="k">Keys come from big-score streaks of 2 days or more, a perfect trivia night at Teal's, the arcade prize counter, and Scrap at Logan's.</span></p>`
      : '';
  const pity =
    c === 'legendary'
      ? ''
      : `<p class="k">Bad-luck protection: an Epic or better within <b>${Math.max(1, PITY_E - S.pity.e)}</b> more crate${PITY_E - S.pity.e === 1 ? '' : 's'}, a Legendary within <b>${Math.max(1, PITY_L - S.pity.l)}</b>.</p>`;
  const lists = CR_KS.map((r, i) =>
    o[i]
      ? `<div class="lbl" style="color:${RAR[r].c};margin-top:10px">${RAR[r].n} · ${o[i]}% <span class="k">· ${Math.round(CR_ITEM_CHANCE[r] * 100)}% of these are an item, the rest cash</span></div><div class="crt-list" style="--c:${RAR[r].c}">${CR_POOL[r].map((id) => `<div class="crt-li${crFound(id) ? ' own' : ''}"><img class="ic" src="${icon(id)}" alt=""><div><b>${ITEMS[id].name}</b><small>${crFxTxt(id, true)}</small></div></div>`).join('')}</div>`
      : '',
  ).join('');
  const all = cratesOpenable();
  openModal(
    `${RAR[c].n} crate`,
    `<p>You have <b>${n}</b>.</p>${need}${pity}<p class="k">The rarer the tier, the more it does: Epic clothes lift your sale prices while worn, and every Legendary piece has a perk of its own.</p>${lists}<p class="k">A tick marks what you already have. Duplicates turn into Scrap.</p>`,
    [
      { l: 'Open', dis: !crCanOpen(c), f: () => openCrate(c) },
      { l: `Open all (${all})`, dis: all < 2, f: openAllCrates },
      { l: 'Back', f: () => journal('crates') },
    ],
  );
}
// A little crate picture in its tier's colour (wood for Common up to a gold-banded chest for Legendary).
const crArtURL = {};
function crateArt(r) {
  if (crArtURL[r]) return crArtURL[r];
  const [c, g] = mk(28, 26),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  const tc = RAR[r].c,
    wood = { common: '#a87a48', rare: '#5a7aa8', epic: '#7a4aa8', legendary: '#b8862a', street: '#4a4a52' }[
      r
    ],
    dk = shade(wood, -0.35),
    lt = shade(wood, 0.3),
    O = '#140c14';
  R(2, 9, 24, 15, O); // body
  R(3, 10, 22, 13, wood);
  R(3, 10, 22, 1, lt);
  R(3, 15, 22, 1, dk);
  R(3, 20, 22, 1, dk);
  R(1, 4, 26, 7, O); // lid
  R(2, 5, 24, 5, lt);
  R(2, 8, 24, 2, wood);
  for (const x of [5, 20]) {
    R(x, 4, 3, 20, O); // straps in the tier colour
    R(x + 1, 5, 1, 18, tc);
  }
  R(11, 9, 6, 7, O); // lock plate
  R(12, 10, 4, 5, tc);
  R(13, 12, 2, 2, O);
  if (r === 'epic' || r === 'legendary') {
    R(2, 5, 24, 1, shade(tc, 0.4));
    R(7, 1, 1, 2, tc);
    R(22, 2, 1, 2, tc);
  }
  if (r === 'legendary') {
    R(13, 0, 2, 3, '#fff2b0');
    R(12, 1, 4, 1, '#fff2b0');
    R(3, 23, 22, 1, tc);
  }
  return (crArtURL[r] = c.toDataURL());
}
// Journal → Crates: what you have, what opens them and where more come from.
function cratesTab() {
  crState();
  const all = cratesOpenable();
  setTimeout(() => {
    document.querySelectorAll('[data-crate]').forEach((b) => (b.onclick = () => crateInfo(b.dataset.crate)));
    const oa = $('crAll');
    if (oa) oa.onclick = openAllCrates;
  }, 0);
  const tile = (r) => {
    const n = S.crates[r] || 0,
      lock = r === 'street' && n && !S.keys;
    return `<button class="crtile ${n ? '' : 'none'}" data-crate="${r}" style="--rc:${RAR[r].c}"><b>${RAR[r].n}</b><img alt="" src="${crateArt(r)}"><span class="crn">×${n}</span><small>${!n ? 'none yet' : lock ? 'needs a key' : 'ready to open'}</small></button>`;
  };
  return `<p class="k">Crates hold cash, trinkets, outfits and gear. Tap one to see what is inside and open it.</p>
  <div class="crgrid">${CR_TYPES.map(tile).join('')}</div>
  <p><button class="mini" id="crAll" ${all < 2 ? 'disabled' : ''}>Open all (${all})</button></p>
  <div class="item"><div><b>Keys: ${S.keys}</b> <span class="k">· Street crates need a key. Every other crate opens free. Keys come from a big-score streak (2 days in a row), finishing a chapter, a perfect trivia night, the arcade prize counter, or Scrap at Logan's.</span></div></div>
  <div class="item"><div><b>Scrap: ${S.scrap}</b> <span class="k">· anything you already own turns into Scrap. Spend it at Logan's Pawn.</span></div></div>
  <div class="item"><div><b>Luck</b> <span class="k">· an Epic or better within ${Math.max(1, PITY_E - S.pity.e)} more crates, a Legendary within ${Math.max(1, PITY_L - S.pity.l)}.</span></div></div>
  <div class="item"><div><b>Where crates come from</b> <span class="k">· the daily big score, medals (Achievements) and the arcade prize counter.</span></div></div>`;
}
function cratesHtml() {
  crState();
  const btn = (r) =>
    `<button class="mini crbtn" data-crate="${r}" style="border-color:${RAR[r].c}">${RAR[r].n} ×${S.crates[r] || 0}</button>`;
  return `<div class="item"><div><b>Crates</b> <span class="k">· tap one to see what's inside and open it</span><br>${CR_TYPES.map(btn).join(' ')}<br><span class="k">Keys: <b>${S.keys}</b> · Scrap: <b>${S.scrap}</b> · An Epic or better within ${Math.max(1, PITY_E - S.pity.e)} crates, a Legendary within ${Math.max(1, PITY_L - S.pity.l)}.</span></div></div>`;
}
// ----- Scrap at Logan's -----
function scrapMenu() {
  crState();
  const acts = [];
  const row = (t, d, cost, f, dis) => {
    acts.push(() => {
      if (S.scrap < cost) return;
      S.scrap -= cost;
      f();
      scrapMenu();
    });
    return `<div class="item"><div><b>${t}</b><br><span class="k">${d}</span></div><button class="mini" data-a="${acts.length - 1}" ${dis || S.scrap < cost ? 'disabled' : ''}>${cost} Scrap</button></div>`;
  };
  const ups = ['common', 'rare', 'epic']
    .map((r, i) =>
      row(
        `${RAR[r].n} crate → ${RAR[CR_KS[i + 1]].n} crate`,
        `You have ${S.crates[r]}.`,
        SCRAP_UP[r],
        () => {
          S.crates[r]--;
          S.crates[CR_KS[i + 1]]++;
          toast(`Traded up to a ${RAR[CR_KS[i + 1]].n} crate.`, 'good');
        },
        !S.crates[r],
      ),
    )
    .join('');
  const miss = CR_KS.flatMap((r) => CR_POOL[r].filter((id) => !crFound(id)).map((id) => [r, id]));
  const buys = miss
    .map(([r, id]) =>
      row(
        `<span style="color:${RAR[r].c}">${ITEMS[id].name}</span>`,
        `${RAR[r].n}${WEAR[id] ? ' · Clean condition' : ''} · ${crFxTxt(id)}`,
        SCRAP_BUY[r],
        () => {
          crGrant(id, 1);
          crCheckSets();
          toast(`Logan slides the ${ITEMS[id].name} across the counter.`, 'lvl');
        },
      ),
    )
    .join('');
  openModal(
    "Logan's · Scrap trade",
    `<p>"One man's junk. You know the rest."</p><p>You have <b>${S.scrap}</b> Scrap. <span class="k">Duplicates from crates turn into Scrap.</span></p>${row(
      'Crate key',
      'Opens one street crate.',
      SCRAP_KEY,
      () => {
        S.keys++;
        toast('Crate key +1.', 'good');
      },
    )}<div class="lbl" style="margin-top:10px">Trade a crate up</div>${ups}<div class="lbl" style="margin-top:10px">Pick the exact item you're missing</div>${buys || '<p class="k">You\'ve found everything. Respect.</p>'}`,
    [{ l: 'Back', f: pawnMenu }, closeBtn],
    acts,
  );
}
