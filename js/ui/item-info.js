'use strict';
// ---------- ITEM INFO (tooltips + new-item cards) ----------
const CAT = {
  seed: ['Seed', '#4fa832'],
  product: ['Product', '#3a9a3a'],
  hard: ['Hard product', '#a83a8a'],
  raw: ['Ingredient', '#a8703a'],
  fish: ['Fish', '#3a8ac0'],
  trash: ['Junk', '#8a8a8a'],
  loot: ['Stolen goods', '#c03a3a'],
  weapon: ['Weapon', '#7a2a2a'],
  tool: ['Tool', '#7a5a3a'],
  food: ['Food', '#e0903a'],
  trinket: ['Trinket', '#a8307a'],
  keepsake: ['Keepsake', '#c9a54a'],
  wear: ['Clothing', '#ff6fd8'],
  furn: ['Furniture', '#5a8a7a'],
  safety: ['Safety', '#2a8a7a'],
  fert: ['Grow supply', '#6a8a3a'],
  bait: ['Fishing supply', '#3a6a9a'],
  quest: ['Quest item', '#e8a040'],
};
function itemInfo(id) {
  const it = ITEMS[id];
  if (!it) return null;
  const t = it.hard ? 'hard' : it.type;
  const I = { cat: CAT[t] || ['Item', '#7a5a3a'], what: it.desc || '', help: '', where: '', value: '' };
  const tool = {
    can: [
      'Water your plants every day. Plants only grow on days they get water.',
      "Better cans at Logan's water more pots at once.",
    ],
    rod: [
      'Cast into water to fish. Fish sell for clean money and restore energy.',
      'Better rods let you hook bigger fish: Bamboo ★3, Fiberglass ★4, Carbon ★5, Kingfisher ★6, Tournament Pro ★7. Bigger fish fight harder.',
    ],
    lockpick: [
      'Opens parked cars at night for loot and cash. Also needed for the Tidewater Job.',
      "Use it on cars downtown after dark (they glow with a prompt when you're close).",
    ],
    crowbar: [
      'Opens the back doors of Hillcrest mansions late at night (10pm to 2am).',
      'Walk to the side of the big Hillcrest houses.',
    ],
    uniform: [
      'Gets you past the casino floor staff during the Tidewater Job.',
      "Keep it. Sal's plan needs it.",
    ],
    parts: ["Fixes the engine on Sterling's boat.", 'Bring it to Sterling at the end of the pier.'],
    poster: ["For Nathan's science fair project.", 'Help Nathan build it at home in the evening.'],
    crabpot: [
      'Passive income: each baited pot catches crabs (ocean), lobsters (more in the harbor) or crayfish (river) overnight.',
      'Hold it next to water and press E. Check pots each morning; they re-bait themselves if you carry bait. Up to 6.',
    ],
  };
  switch (t) {
    case 'seed': {
      const k = id.slice(5);
      const st = STRAINS[k];
      I.help = `Plant it in a pot or plot. Ready in about ${growDays(k)} watered days${st && st.hard ? '. The harvest needs a lab bench to process.' : '.'}`;
      I.where =
        'Hold it and press E on an empty pot (your alley, a property, the Flats lot, the Pinewood clearing).';
      break;
    }
    case 'product': {
      const k = id.slice(4);
      I.help = `Your main income. Buyers pay around ${fmt(STRAINS[k] ? STRAINS[k].base : it.p || 0)} a bag, more with Hustler levels and haggling.`;
      I.where =
        'Sell to buyers with a green $ bubble, afternoons and evenings. Spread sales across districts. A flooded block pays less.';
      I.value = `Street value about ${fmt(STRAINS[k] ? STRAINS[k].base : 0)} each`;
      break;
    }
    case 'hard':
      I.help = 'Pays far more than weed but brings more heat, and a buyer can overdose.';
      I.where =
        'Sell to buyers with a purple $ bubble, mostly in the Flats and the Harbor. Carry Narcan and test strips. Cops treat it much harder.';
      break;
    case 'raw':
      I.help =
        id === 'labkit'
          ? 'One of the ingredients for Blue Glass and Pink Lace.'
          : 'Worthless on its own. Process it on a bench.';
      I.where =
        "Use a lab bench: Sly's back room (he keeps a cut) or your own lab gear in the Trap House or Warehouse.";
      break;
    case 'fish': {
      I.help = `Eat it for +${it.energy || 0} energy, or sell it. Fish money is clean money.`;
      I.where =
        "Sell to Sterling at the end of the pier. Check Sterling's daily pick: he pays triple for one species. Aquarium furniture shows off your catches.";
      I.value = `Sterling pays ${fmt(it.p)} clean`;
      break;
    }
    case 'trash':
      I.help = 'Junk off the line. Worth a few bucks.';
      I.where = 'Sterling takes it with your fish.';
      I.value = it.p ? `${fmt(it.p)}` : '';
      break;
    case 'loot':
      I.help = 'Stolen. Turn it into cash fast. The cops take it if you get busted.';
      I.where = `Sly's in the Flats pays 70% in dirty cash. Logan's pays 40% but in clean money, no questions asked.`;
      I.value = `Worth about ${fmt(it.p)}`;
      break;
    case 'weapon': {
      const W = WEAPONS[id];
      I.help = `Used automatically in fights (muggers, Viper crews, Rex, Kane). Fight power ${W.power}; your best weapon counts.`;
      I.where = W.illegal
        ? "Just keep it in your backpack. Illegal: confiscated if you're busted."
        : 'Just keep it in your backpack. Legal to carry.';
      break;
    }
    case 'tool': {
      const x = tool[id];
      if (x) {
        I.help = x[0];
        I.where = x[1];
      }
      break;
    }
    case 'food':
      I.help = `Restores ${it.energy || 0} energy.`;
      I.where = 'Hold it and press E to eat or drink.';
      break;
    case 'trinket': {
      const T = TRINKETS[id];
      I.what = T ? T.d : I.what;
      I.help = `${T && T.rar ? `${RAR[T.rar].n} loot from crates. ` : ''}Works while equipped. You have 3 trinket slots.`;
      I.where = `Press C (wardrobe) to equip it.${T && T.src ? ` Source: ${T.src}.` : ''}${T && T.cred ? ` Sly sells these for ${T.cred} Cred.` : ''}`;
      break;
    }
    case 'wear':
      I.help =
        (wearPerkTxt(id)
          ? `${RAR[WEAR[id].crate].n} crate piece: ${wearPerkTxt(id)}, on top of its drip. `
          : WEAR[id] && WEAR[id].crate
            ? `${RAR[WEAR[id].crate].n} crate piece. `
            : '') +
        'Changes your look and adds drip. 6+ drip gets you through the Hillcrest gate, and buyers there pay more to people who look the part.';
      I.where = "Press C (wardrobe) to wear it. Megan's and the Hillcrest Boutique sell more.";
      break;
    case 'furn':
      I.help = `Comfort +${FURN[id].cf}. Comfort at home raises your family bond on days you come home; 10+ comfort where you sleep leaves you Rested the next day (+10% XP, 15% lower energy costs).`;
      I.where =
        'Hold it inside the family house, your motel room or a property you own, face open floor and press E.';
      break;
    case 'safety':
      I.help =
        id === 'narcan'
          ? 'Lets you save a buyer who overdoses. Saving a life keeps heat way down.'
          : id === 'strips'
            ? 'Lowers the overdose risk on hard product sales.'
            : 'Kills bugs on a plant instantly.';
      I.where =
        id === 'spray'
          ? 'Press E on a plant with bugs.'
          : "Just carry it. It's used automatically when needed.";
      break;
    case 'fert':
      I.help = 'Plants grow faster.';
      I.where = "Hold seeds and press E on a pot while you carry fertilizer. It's added automatically.";
      break;
    case 'bait':
      I.help =
        id === 'bait'
          ? 'Bites come twice as fast. Small and river fish love worms.'
          : id === 'bait_shrimp'
            ? 'Bites come twice as fast. Mid-size fish go for shrimp.'
            : 'Bites come twice as fast. Big fish and legends go for squid.';
      I.where =
        "Carry it while fishing; one is used per cast. Choose which bait goes on the hook at Sterling's.";
      break;
    case 'quest':
      I.help = 'Someone is waiting for this.';
      I.where = 'Check your goals on the right side of the screen.';
      break;
  }
  return I;
}
// "Also stashed: 12 at Trap House, 4 in the trunk", so you know where the rest of it is
function stashLine(id) {
  if (typeof S === 'undefined' || !S || !S.chests) return '';
  const w = stashWhereText(id);
  return w ? `<p class="tips"><b>Also stashed:</b> ${w}</p>` : '';
}
function itemInfoHTML(id, n) {
  return tw(itemInfoText(id, n));
}
function itemInfoText(id, n) {
  const it = ITEMS[id],
    I = itemInfo(id);
  if (!I) return '';
  return `<div class="tiph"><img src="${icon(id)}" alt=""><div><b>${it.name}${n > 1 ? ` ×${n}` : ''}</b><span class="tipc" style="background:${I.cat[1]}">${I.cat[0]}</span></div></div>
  ${I.what ? `<p>${I.what}</p>` : ''}${I.help ? `<p><b>Helps:</b> ${I.help}</p>` : ''}${I.where ? `<p><b>Where:</b> ${I.where}</p>` : ''}${I.value ? `<p class="tipv">${I.value}</p>` : ''}${stashLine(id)}`;
}
(function () {
  const tip = document.createElement('div');
  tip.id = 'tip';
  tip.className = 'pnl';
  document.body.appendChild(tip);
  const show = (el, e) => {
    const id = el.dataset.id;
    // a card with text of its own (a shop card's whole description) instead of an item
    if (el.dataset.tipt) {
      if (tip.dataset.k !== el.dataset.tipt) {
        tip.dataset.k = el.dataset.tipt;
        tip.innerHTML = el.dataset.tipt;
      }
    } else if (!id || !ITEMS[id]) {
      tip.style.display = 'none';
      return;
    } else {
      const k = id + '|' + (el.dataset.n || 1) + '|' + stashLine(id);
      if (tip.dataset.k !== k) {
        tip.dataset.k = k;
        tip.innerHTML = itemInfoHTML(id, +el.dataset.n || 1);
      }
    }
    tip.style.display = 'block';
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 18,
      y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = innerHeight - r.height - 8;
    x = Math.max(8, x);
    y = Math.max(8, y);
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  };
  document.addEventListener('mousemove', (e) => {
    const el = e.target.closest && e.target.closest('[data-id], [data-tipt]');
    if (el) show(el, e);
    else if (tip.style.display === 'block') tip.style.display = 'none';
  });
  document.addEventListener('mousedown', () => {
    tip.style.display = 'none';
  });
  // Touch: press and hold an item to see its card. The hold doesn't also tap it.
  let lp = null,
    lpShown = false;
  document.addEventListener(
    'touchstart',
    (e) => {
      clearTimeout(lp);
      lpShown = false;
      tip.style.display = 'none';
      const el = e.target.closest && e.target.closest('[data-id], [data-tipt]');
      if (!el || e.touches.length > 1) return;
      const t = e.touches[0],
        pt = { clientX: t.clientX, clientY: t.clientY };
      lp = setTimeout(() => {
        lpShown = true;
        show(el, pt);
      }, 450);
    },
    { passive: true },
  );
  document.addEventListener('touchmove', () => clearTimeout(lp), { passive: true });
  document.addEventListener('touchend', (e) => {
    clearTimeout(lp);
    if (lpShown && e.cancelable) e.preventDefault();
  });
})();
let newQ = [],
  newShowing = false;
function newItemCard(id) {
  if (!ITEMS[id] || lsnFirstBefore(3)) return;
  newQ.push(id);
  // cards queue up on the quiet first day; lsnRelease() shows them afterwards
  if (!newShowing && !lsnQuiet()) nextNewCard();
}
function nextNewCard() {
  const el = $('newcard');
  // a level-up or medal bursting in the middle of the screen goes first; the card follows it
  if (newQ.length && typeof CEL !== 'undefined' && CEL && !CEL.done && !CEL.dock) {
    newShowing = true;
    el.style.display = 'none';
    clearTimeout(el._t);
    el._t = setTimeout(nextNewCard, 600);
    return;
  }
  const id = newQ.shift();
  if (!id) {
    newShowing = false;
    el.style.display = 'none';
    return;
  }
  newShowing = true;
  const I = itemInfo(id);
  el.innerHTML = `<div class="lbl" style="color:${I.cat[1]}">New ${I.cat[0].toLowerCase()}</div>${itemInfoHTML(id, 1)}<button id="ncx" title="Dismiss">×</button>`;
  el.style.display = 'block';
  $('ncx').onclick = () => {
    popSeen();
    clearTimeout(el._t);
    nextNewCard();
  };
  clearTimeout(el._t);
  el._t = setTimeout(nextNewCard, popLearning() ? POP_STAY : 7000);
}
