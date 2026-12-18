'use strict';
// ---------- INVENTORY & CHEST UI ----------
let pickSlot = null;
function invMenu() {
  const n = invSize();
  let html = `<p class="k">Click one slot, then another to swap. The top row is your hotbar. ${n}/36 slots unlocked (bigger bags at Logan's).</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html +=
      i < n
        ? slotHTML(
            S.inv[i],
            (pickSlot === i ? 'pick ' : '') + (i === S.hot ? 'sel' : ''),
            i,
            i < 12 ? KB[i] : '',
          )
        : '<div class="slot" style="opacity:.25;cursor:default"></div>';
  html += '</div>';
  const s = pickSlot != null ? S.inv[pickSlot] : null;
  html += s
    ? `<p><b style="color:var(--amber)">${ITEMS[s.id].name}</b> ×${s.n}<br><span class="k">${ITEMS[s.id].desc}</span>${stashWhereText(s.id) ? `<br><span class="k"><b>Also stashed:</b> ${stashWhereText(s.id)}</span>` : ''}</p>`
    : '<p class="k">Select an item to see what it does.</p>';
  openModal('Backpack', html, [
    {
      l: 'Trash selected',
      dis: !s || ITEMS[s.id].type === 'tool',
      f: () => {
        S.inv[pickSlot] = null;
        pickSlot = null;
        invMenu();
      },
    },
    {
      l: 'Stashes',
      f: () => {
        pickSlot = null;
        stashesMenu();
      },
    },
    {
      l: 'Close',
      f: () => {
        pickSlot = null;
        closeModal();
      },
    },
  ]);
  panelOpen = true;
  $('body')
    .querySelectorAll('.slot[data-s]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.s;
          if (pickSlot == null || pickSlot === i) {
            pickSlot = pickSlot === i ? null : i;
          } else {
            const a = S.inv[pickSlot];
            S.inv[pickSlot] = S.inv[i];
            S.inv[i] = a;
            pickSlot = null;
          }
          invMenu();
        }),
    );
}
// How much one click on a stash or backpack slot moves: 0 = the whole stack,
// 'half' = half of it (rounded up), or a number of items.
let chestAmt = 0,
  cashAmt = 0; // same idea for dirty cash behind the alley brick, in dollars
const CHEST_AMTS = [
  [0, 'All'],
  ['half', 'Half'],
  [1, '1'],
  [5, '5'],
  [10, '10'],
  [20, '20'],
];
const CASH_AMTS = [
  [0, 'All'],
  ['half', 'Half'],
  [100, '$100'],
  [500, '$500'],
  [1000, '$1k'],
];
function amtOf(amt, have) {
  if (!amt) return have;
  if (amt === 'half') return Math.ceil(have / 2);
  return Math.min(have, amt);
}
const chestMoveN = (have) => amtOf(chestAmt, have);
// A row of preset amount buttons plus a box for any number.
function amtRowHTML(label, presets, cur, attr, inputId, prefix = '') {
  const custom = typeof cur === 'number' && cur && !presets.some(([v]) => v === cur);
  return `<div class="amtrow"><span class="lbl">${label}</span>${presets
    .map(([v, l]) => `<button class="mini${cur === v ? ' on' : ''}" ${attr}="${v}">${l}</button>`)
    .join(
      '',
    )}<label class="amtin${custom ? ' on' : ''}">${prefix}<input id="${inputId}" type="number" min="1" placeholder="any" value="${custom ? cur : ''}" aria-label="Custom amount"></label></div>`;
}
function wireAmtRow(attr, inputId, set, redraw) {
  $('body')
    .querySelectorAll(`[${attr}]`)
    .forEach(
      (el) =>
        (el.onclick = () => {
          const v = el.getAttribute(attr);
          set(v === 'half' ? 'half' : +v);
          redraw();
        }),
    );
  const box = $(inputId);
  box.onchange = () => {
    const v = Math.floor(+box.value);
    set(v > 0 ? v : 0);
    redraw();
  };
  box.onkeydown = (e) => {
    if (e.key === 'Enter') box.blur();
  };
}
const slotsUsed = (arr, n) => arr.slice(0, n).filter(Boolean).length;
function chestGridHTML(arr, n, attr) {
  let h = '<div class="grid">';
  for (let i = 0; i < 36; i++) {
    const s = arr[i];
    if (i >= n) h += '<div class="slot" style="opacity:.25;cursor:default"></div>';
    else if (attr === 'data-s') h += slotHTML(s, '', i);
    else
      h += `<div class="slot" ${attr}="${i}" ${s ? `data-id="${s.id}" data-n="${s.n}"` : ''}>${s ? `<img class="ic" src="${icon(s.id)}" alt="${ITEMS[s.id].name}">${s.n > 1 ? `<span class="n">${s.n}</span>` : ''}` : ''}</div>`;
  }
  return h + '</div>';
}
function chestMenu(loc, title) {
  const ch = S.chests[loc],
    n = invSize();
  const redraw = () => chestMenu(loc, title);
  let html = '';
  if (loc === 'alley') {
    const hide = amtOf(cashAmt, Math.floor(S.dirty)),
      take = amtOf(cashAmt, Math.floor(S.stashCash));
    html += `<div class="ch-card ch-cash">
      <div class="ch-hd"><span class="ch-t">Dirty cash</span><span class="ch-sum">On you <b class="dirty">${fmt(S.dirty)}</b><span class="sep">·</span>Behind the brick <b class="hid">${fmt(S.stashCash)}</b></span></div>
      <p class="k">Cash behind the brick is safe from cop stops, muggings and passing out, but you can't spend it until you take it back.</p>
      ${amtRowHTML('Amount', CASH_AMTS, cashAmt, 'data-camt', 'cashAmt', '$')}
      <div class="ch-acts"><button id="cashHide" ${hide ? '' : 'disabled'}>Hide ${fmt(hide)}</button><button id="cashTake" ${take ? '' : 'disabled'}>Take ${fmt(take)}</button></div>
    </div>`;
  }
  html += `<div class="ch-card">
    <div class="ch-hd"><span class="ch-t">Items</span><span class="k">Click a stack to move it across.</span></div>
    ${amtRowHTML('Move', CHEST_AMTS, chestAmt, 'data-amt', 'chestAmt')}
    <div class="ch-sub"><span>Backpack</span><span class="k">${slotsUsed(S.inv, n)}/${n} slots</span></div>
    ${chestGridHTML(S.inv, n, 'data-s')}
    <div class="ch-sub"><span>${title}</span><span class="k">${slotsUsed(ch, 36)}/36 slots</span></div>
    ${chestGridHTML(ch, 36, 'data-c')}
  </div>`;
  const btns = [
    {
      l: 'Stash all product',
      f: () => {
        for (const id of PRODUCT_IDS.concat(['raw_leaf', 'raw_pod'])) {
          const c = countItem(id);
          if (c) {
            const left = addItem(id, c, ch, 36);
            removeItem(id, c - left);
          }
        }
        redraw();
      },
    },
    { l: 'Pack for a run', f: packMenu },
    { l: 'Close', f: closeModal },
  ];
  openModal(title, html, btns);
  $('modal').classList.add('chest');
  $('body')
    .querySelectorAll('.slot[data-s]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.s,
            s = S.inv[i];
          if (!s) return;
          const want = chestMoveN(s.n),
            left = addItem(s.id, want, ch, 36);
          if (left === want) return toast(`${title} is full.`, 'bad');
          s.n -= want - left;
          if (s.n <= 0) S.inv[i] = null;
          redraw();
        }),
    );
  $('body')
    .querySelectorAll('.slot[data-c]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const i = +el.dataset.c,
            s = ch[i];
          if (!s) return;
          const want = chestMoveN(s.n),
            left = addItem(s.id, want);
          if (left === want) return toast('Backpack is full.', 'bad');
          s.n -= want - left;
          if (s.n <= 0) ch[i] = null;
          redraw();
        }),
    );
  wireAmtRow('data-amt', 'chestAmt', (v) => (chestAmt = v), redraw);
  if (loc === 'alley') {
    wireAmtRow('data-camt', 'cashAmt', (v) => (cashAmt = v), redraw);
    $('cashHide').onclick = () => {
      const a = amtOf(cashAmt, Math.floor(S.dirty));
      S.dirty -= a;
      S.stashCash += a;
      sfx('coin');
      redraw();
    };
    $('cashTake').onclick = () => {
      const a = amtOf(cashAmt, Math.floor(S.stashCash));
      S.stashCash -= a;
      S.dirty += a;
      sfx('coin');
      redraw();
    };
  }
}
