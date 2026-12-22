'use strict';
// ---------- CRATES: one per rarity. Opening one gives an item or cash by that rarity's odds. ----------
// Odds (CRATE_ODDS) and rarities (RAR) live in hooks.js. Everything here uses in-game money and progress only.
// Save fields: S.crates {rarity: how many}, S.cfound {item id: 1} (the loot you have found).
const CR_KS = ['common', 'rare', 'epic', 'legendary'];
// By crate tier, read live from BAL (so tuning overrides apply): an item you already have pays CRED_DUPE Cred
// instead, and Sly sells the exact piece you are missing for LOOT_CRED.
const crTier = (key) => {
  const o = {};
  CR_KS.forEach((k, i) => Object.defineProperty(o, k, { get: () => BAL[key][i], enumerable: true }));
  return o;
};
const CRED_DUPE = crTier('crateDupeCred');
const LOOT_CRED = crTier('slyLootCred');
// Every item a crate can drop, by rarity: crate-only clothes and the loot trinkets.
const CR_POOL = (() => {
  const P = { common: [], rare: [], epic: [], legendary: [] };
  for (const k in WEAR) if (WEAR[k].crate) P[WEAR[k].crate].push(k);
  for (const k in NEWT) P[NEWT[k].rar].push(k);
  return P;
})();
const CR_ITEM_CHANCE = crTier('crateItemChance');
// What an item does, in a line: slot, drip and any worn perk for clothes, the effect for a trinket.
const crFxTxt = (id, hl) => {
  if (!WEAR[id]) return NEWT[id].d;
  const p = wearPerkTxt(id);
  return `${SLOT_NAMES[WEAR[id].slot]} · +${WEAR[id].style} drip${p ? ` · ${hl ? `<b class="crt-perk">${p}</b>` : p}` : ''}`;
};
const crRar = (id) => (WEAR[id] ? WEAR[id].crate : NEWT[id] && NEWT[id].rar);
const crFound = (id) => !!(S.cfound && S.cfound[id]);
const crState = () => {
  // trinkets earned some other way still count as found
  for (const k in NEWT) if (!S.cfound[k] && (hasT(k) || countItem(k) > 0)) S.cfound[k] = 1;
};
// Crates you could open right now.
function cratesOpenable() {
  return CR_KS.reduce((a, k) => a + (S.crates[k] || 0), 0);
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
  return out;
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
// Hand over an item. One you already have pays Cred instead.
function crGrant(id) {
  const r = crRar(id);
  const res = { r, id, name: ITEMS[id].name, sub: crFxTxt(id, true) };
  // a new piece with nowhere to put it (backpack and nearby chest full) pays like a pull you already have,
  // rather than vanishing while counting as found. Opening a crate and Sly both check for room first.
  if (crFound(id) || !roomFor(id)) {
    res.dupe = true;
    res.cred = CRED_DUPE[r];
    S.cred += res.cred;
  } else {
    S.cfound[id] = 1;
    giveItem(id, 1);
    res.isNew = true;
  }
  return res;
}
function crRollLoot(crate) {
  const r = crRollRarity(crate);
  S.stats.crates = (S.stats.crates || 0) + 1;
  if (CR_POOL[r].length && rnd('loot') < CR_ITEM_CHANCE[r]) {
    const id = pick(CR_POOL[r]);
    return crGrant(id);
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
  `<div class="crt-t" style="--c:${RAR[t.r].c}">${t.id || t.icon ? `<img class="ic" src="${icon(t.id || t.icon)}" alt="">` : '<i>$</i>'}<span>${t.name}</span></div>`;
// ----- opening -----
let CRT = null;
// A crate needs an empty slot in the backpack or the nearby chest, so a new piece is never lost.
function crCanOpen(c) {
  crState();
  return S.crates[c] > 0 && roomFor();
}
const crFullMsg = () =>
  toast('Backpack full. Make room (or stand by a stash) before opening a crate.', 'bad');
function crTake(c) {
  S.crates[c]--;
  return crRollLoot(c);
}
function openCrate(c) {
  if (S.crates[c] > 0 && !roomFor()) return crFullMsg();
  if (!crCanOpen(c)) return;
  closeModal();
  crReel([{ c, res: crTake(c) }], false);
}
function openAllCrates() {
  crState();
  const list = [];
  for (const c of CR_KS) while (crCanOpen(c) && list.length < 30) list.push({ c, res: crTake(c) });
  if (!list.length) return cratesOpenable() ? crFullMsg() : undefined;
  if (cratesOpenable() && !roomFor()) setTimeout(crFullMsg, 400);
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
  return `<b>${res.name}</b>${res.sub ? ` <span class="k">· ${res.sub}</span>` : ''}${res.isNew && !res.cash ? ' <span class="crt-new">NEW</span>' : ''}${res.dupe ? ` <span class="k">· you have this already, +${res.cred} Cred</span>` : ''}`;
}
function crDone() {
  const list = CRT.list;
  removeEventListener('keydown', CRT.kd, true);
  clearTimeout(CRT.t);
  cancelAnimationFrame(CRT.raf);
  CRT = null;
  $('crt').style.display = 'none';
  modalOpen = false;
  const left = cratesOpenable();
  const btns = [{ l: 'Nice', f: () => journal('rewards') }];
  if (left) btns.push({ l: `Open another (${left} left)`, f: () => journal('rewards') });
  if (list.length === 1) {
    const { res } = list[0];
    openModal(
      `${RAR[res.r].n} pull`,
      `<div class="crt-res" style="--c:${RAR[res.r].c}">${crTile(res)}<div><div class="crt-rr">${RAR[res.r].n.toUpperCase()}</div><p style="font-size:19px;margin:4px 0">${crResLine(res)}</p>${res.id && WEAR[res.id] ? '<p class="k">It\'s in your backpack. Put it on from your wardrobe (C).</p>' : res.id && res.isNew ? '<p class="k">Equip it in a trinket slot from your wardrobe (C).</p>' : ''}</div></div>`,
      btns,
    );
  } else {
    const order = [...list].sort((a, b) => CR_KS.indexOf(b.res.r) - CR_KS.indexOf(a.res.r));
    const cred = list.reduce((a, x) => a + (x.res.dupe ? x.res.cred : 0), 0);
    openModal(
      `Opened ${list.length} crates`,
      `<div class="crt-sum">${order.map(({ res }) => `<div class="crt-row" style="--c:${RAR[res.r].c}">${crTile(res)}<div><span class="crt-rr">${RAR[res.r].n.toUpperCase()}</span><br>${crResLine(res)}</div></div>`).join('')}</div>${cred ? `<p class="k">Items you already had paid ${cred} Cred. Spend it at Sly's.</p>` : ''}`,
      btns,
    );
  }
}
// ----- the loot you have found -----
function lootList() {
  crState();
  const total = CR_KS.reduce((a, r) => a + CR_POOL[r].length, 0),
    got = CR_KS.reduce((a, r) => a + CR_POOL[r].filter(crFound).length, 0);
  return (
    `<div class="lbl" style="margin-top:14px">Loot found · ${got} of ${total}</div><p class="k">Everything a crate can drop. Sly sells the pieces you are missing for Cred.</p>` +
    CR_KS.map((r) => {
      const pool = CR_POOL[r];
      return `<div class="lbl" style="color:${rarText(r)};margin-top:12px">${RAR[r].n} · ${pool.filter(crFound).length} / ${pool.length}</div><div class="crt-case">${pool
        .map((id) => {
          const f = crFound(id);
          return `<div class="crt-t${f ? '' : ' miss'}" style="--c:${RAR[r].c}" title="${f ? ITEMS[id].desc.replace(/"/g, '') : 'Not found yet'}"><img class="ic" src="${icon(id)}" alt=""><span>${f ? ITEMS[id].name : '???'}</span></div>`;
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
  const lists = CR_KS.map((r, i) =>
    o[i]
      ? `<div class="lbl" style="color:${rarText(r)};margin-top:10px">${RAR[r].n} · ${o[i]}% <span class="k">· ${Math.round(CR_ITEM_CHANCE[r] * 100)}% of these are an item, the rest cash</span></div><div class="crt-list" style="--c:${RAR[r].c}">${CR_POOL[r].map((id) => `<div class="crt-li${crFound(id) ? ' own' : ''}"><img class="ic" src="${icon(id)}" alt=""><div><b>${ITEMS[id].name}</b><small>${crFxTxt(id, true)}</small></div></div>`).join('')}</div>`
      : '',
  ).join('');
  const all = cratesOpenable();
  openModal(
    `${RAR[c].n} crate`,
    `<p>You have <b>${n}</b>.</p><p class="k">The rarer the tier, the more it does: Epic clothes lift your sale prices while worn, and every Legendary piece has a perk of its own.</p>${lists}<p class="k">A tick marks what you already have. Pull one of those again and it pays Cred instead.</p>`,
    [
      { l: roomFor() || !n ? 'Open' : 'Open (backpack full)', dis: !crCanOpen(c), f: () => openCrate(c) },
      { l: `Open all (${all})`, dis: all < 2, f: openAllCrates },
      { l: 'Back', f: () => journal('rewards') },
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
    wood = { common: '#a87a48', rare: '#5a7aa8', epic: '#7a4aa8', legendary: '#b8862a' }[r],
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
// Journal → Rewards, at the top: the crates you have. Tap one to see what is inside and open it.
function cratesHtml() {
  crState();
  const all = cratesOpenable();
  setTimeout(() => {
    document.querySelectorAll('[data-crate]').forEach((b) => (b.onclick = () => crateInfo(b.dataset.crate)));
    const oa = $('crAll');
    if (oa) oa.onclick = openAllCrates;
  }, 0);
  const tile = (r) => {
    const n = S.crates[r] || 0;
    return `<button class="crtile ${n ? '' : 'none'}" data-crate="${r}" style="--rc:${RAR[r].c}"><b>${RAR[r].n}</b><img alt="" src="${crateArt(r)}"><span class="crn">×${n}</span><small>${n ? 'ready to open' : 'none yet'}</small></button>`;
  };
  return `<div class="lbl">Crates</div><p class="k">Crates hold cash, trinkets and outfits. They come from achievements, the featured job on the quest board and the arcade prize counter. Tap one to see what is inside and open it.</p>
  <div class="crgrid">${CR_KS.map(tile).join('')}</div>
  <p><button class="mini" id="crAll" ${all < 2 ? 'disabled' : ''}>Open all (${all})</button></p>`;
}
// ----- Sly sells the exact crate item you are missing, for Cred -----
function slyLootMenu() {
  crState();
  const acts = [];
  const cards = CR_KS.flatMap((r) => {
    const miss = CR_POOL[r].filter((id) => !crFound(id));
    return miss.length
      ? [
          { h: `<span style="color:${rarText(r)}">${RAR[r].n}</span>` },
          ...miss.map((id) => ({
            id,
            desc: crFxTxt(id),
            cred: LOOT_CRED[r],
            noHave: true,
            f: () => {
              if (S.cred < LOOT_CRED[r]) return;
              if (!roomFor(id)) return toast('Backpack full. Make room first.', 'bad');
              S.cred -= LOOT_CRED[r];
              crGrant(id);
              toast(`Sly slides the ${ITEMS[id].name} across the table.`, 'lvl');
              slyLootMenu();
            },
          })),
        ]
      : [];
  });
  openModal(
    "Sly's · Crate items",
    `<p>"Didn't get the one you wanted? I know a guy."</p><span class="shop-cash">Cred <b class="c">${S.cred}</b></span><p class="k">Every crate item you have not found yet. Items you pull twice pay Cred.</p>${cards.length ? shopGrid(cards, acts) : '<p class="k">You\'ve found everything. Respect.</p>'}`,
    [{ l: 'Back', f: slyMenu }, closeBtn],
    acts,
  );
}
