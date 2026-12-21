'use strict';
// ---------- shop cards ----------
// Shops lay out what they sell as a grid of cards: icon, name, a short line, price and how many you carry.
// A card is { id, name, desc, price, cred, qty, dis, lock, owned, f }:
//   id     item id (icon and "in bag" count); leave out for things that aren't items, like an alley pot
//   price  cash price (number); cred: Cred price; qty: pack size like 10
//   clean  only clean money counts (the Boutique)
//   lock   why it can't be bought yet (shown instead of the price); owned: true or a short label
// { h: 'Heading' } starts a new group. Number keys 1-9 buy the first nine cards (see pressFoot).
function shopGrid(cards, acts) {
  let n = 0,
    out = '',
    open = false;
  const close = () => (open ? '</div>' : '');
  for (const c of cards) {
    if (c.h) {
      out += close() + `<div class="shop-h">${c.h}</div>`;
      open = false;
      continue;
    }
    if (!open) {
      out += '<div class="shop">';
      open = true;
    }
    const it = c.id && ITEMS[c.id];
    const name = c.name || (it ? it.name : '');
    const desc = c.desc != null ? c.desc : it ? it.desc : '';
    const cash = c.clean ? S.clean : S.dirty + S.clean;
    const broke = !c.lock && !c.owned && ((c.price && cash < c.price) || (c.cred && S.cred < c.cred));
    const dis = !!(c.lock || c.owned || c.dis || broke);
    let tag;
    if (c.owned) tag = `<span class="sc-own">${c.owned === true ? 'Owned' : c.owned}</span>`;
    else if (c.lock) tag = `<span class="sc-lock">${c.lock}</span>`;
    else
      tag = `<span class="sc-p${broke ? ' broke' : ''}">${[
        c.price ? fmt(c.price) : '',
        c.cred ? c.cred + ' Cred' : '',
      ]
        .filter(Boolean)
        .join(' + ')}</span>`;
    const pic =
      it || c.icon ? `<img class="ic" src="${c.icon || icon(c.id)}" alt="">` : '<span class="ic"></span>';
    const num = n < 9 && !TOUCH ? `<kbd class="sc-k">${n + 1}</kbd>` : '';
    acts.push(c.f);
    // the card cuts its text to two lines: the whole of it shows on hover, or on a press and hold on touch
    const full = desc ? ` data-tipt="${esc(`<b>${name}</b><p>${tw(desc)}</p>`)}"` : '';
    out += `<button class="sc${c.lock ? ' locked' : ''}${c.owned ? ' owned' : ''}" data-a="${acts.length - 1}"${full} ${dis ? 'disabled' : ''}><span class="sc-pic">${pic}${c.qty ? `<i>×${c.qty}</i>` : ''}</span><span class="sc-t"><b>${name}</b>${desc ? `<small>${desc}</small>` : ''}<span class="sc-f">${tag}${c.id && !c.lock && !c.noHave ? haveTag(c.id) : ''}${num}</span></span></button>`;
    n++;
  }
  return out + close();
}
// Cash line at the top of a shop, so phones (where the HUD is small) still show what you can spend.
function shopWallet(clean) {
  const hold = TOUCH ? '<span class="k"> · Hold an item to read all of it</span>' : '';
  return clean
    ? `<div class="shop-cash">Clean <b>${fmt(S.clean)}</b>${hold}</div>`
    : `<div class="shop-cash">Dirty <b class="d">${fmt(S.dirty)}</b> · Clean <b>${fmt(S.clean)}</b>${hold}</div>`;
}
// A terracotta pot with a sprout, for Boone's alley pots (they aren't an item, so they have no icon of their own)
function potIcon() {
  if (iconURL._pot) return iconURL._pot;
  const [c, g] = mk(16, 16),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  R(7, 3, 2, 5, '#3f8a2c');
  R(4, 4, 3, 2, '#5cb83a');
  R(9, 2, 3, 2, '#5cb83a');
  R(3, 8, 10, 2, '#c2622e');
  R(3, 8, 10, 1, '#e08850');
  R(4, 10, 8, 4, '#a8521f');
  R(5, 14, 6, 1, '#7a3a14');
  R(4, 10, 1, 4, '#c2622e');
  iconURL._pot = c.toDataURL();
  return iconURL._pot;
}
// Small pictures for Logan's upgrades that aren't backpack items
function gearIcon(id) {
  if (id === 'can') return icon('can');
  if (id === 'pots') return potIcon();
  const key = '_gear_' + id;
  if (iconURL[key]) return iconURL[key];
  const [c, g] = mk(16, 16),
    R = (x, y, w, h, col) => {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    };
  if (id === 'lights') {
    R(7, 1, 2, 4, '#3a3440');
    R(3, 5, 10, 3, '#5a5260');
    R(4, 8, 8, 1, '#fff2a8');
    R(5, 9, 6, 2, '#ffe36a55');
    R(4, 11, 8, 3, '#ffe36a22');
  } else if (id === 'bag') {
    R(5, 2, 6, 2, '#4a3020');
    R(3, 4, 10, 10, '#7a5030');
    R(3, 4, 10, 1, '#9a6a40');
    R(5, 8, 6, 4, '#5a3820');
    R(7, 9, 2, 1, '#c8a040');
  } else if (id === 'shoes') {
    R(3, 6, 5, 5, '#e8e8f0');
    R(3, 9, 11, 3, '#e8e8f0');
    R(2, 12, 13, 2, '#3a3440');
    R(4, 7, 3, 1, '#ff4fae');
    R(8, 10, 5, 1, '#4ad6ff');
  } else if (id === 'phone') {
    R(5, 1, 7, 14, '#1a1626');
    R(6, 2, 5, 10, '#4ad6ff');
    R(6, 2, 5, 2, '#a8ecff');
    R(8, 13, 1, 1, '#8a8aa0');
  } else if (id === 'tent') {
    for (let i = 0; i < 7; i++) R(7 - i, 4 + i * 1.4, 2 + i * 2, 2, i % 2 ? '#3f7a4a' : '#4f8a5a');
    R(7, 8, 2, 6, '#1a2a1e');
    R(1, 14, 14, 1, '#5a4a30');
  }
  iconURL[key] = c.toDataURL();
  return iconURL[key];
}
