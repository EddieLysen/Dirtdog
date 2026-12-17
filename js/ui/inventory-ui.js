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
let chestAmt = 0;
const CHEST_AMTS = [
  [0, 'All'],
  ['half', 'Half'],
  [1, '1'],
  [5, '5'],
  [10, '10'],
  [20, '20'],
];
function chestMoveN(have) {
  if (!chestAmt) return have;
  if (chestAmt === 'half') return Math.ceil(have / 2);
  return Math.min(have, chestAmt);
}
function chestMenu(loc, title) {
  const ch = S.chests[loc],
    n = invSize();
  const custom = typeof chestAmt === 'number' && chestAmt && !CHEST_AMTS.some(([v]) => v === chestAmt);
  let html = `<p class="k">Click an item to move it across. Pick how many each click moves.</p>
    <div class="amtrow"><span class="lbl">Move</span>${CHEST_AMTS.map(
      ([v, l]) => `<button class="mini${chestAmt === v ? ' on' : ''}" data-amt="${v}">${l}</button>`,
    ).join(
      '',
    )}<input id="chestAmt" class="amtin${custom ? ' on' : ''}" type="number" min="1" max="999" placeholder="#" value="${custom ? chestAmt : ''}" aria-label="Custom amount"></div>
    <p>Backpack</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html += i < n ? slotHTML(S.inv[i], '', i) : '<div class="slot" style="opacity:.25"></div>';
  html += `</div><p>${title}</p><div class="grid">`;
  for (let i = 0; i < 36; i++)
    html += `<div class="slot" data-c="${i}" ${ch[i] ? `data-id="${ch[i].id}" data-n="${ch[i].n}"` : ''}>${ch[i] ? `<img class="ic" src="${icon(ch[i].id)}" alt="${ITEMS[ch[i].id].name}">${ch[i].n > 1 ? `<span class="n">${ch[i].n}</span>` : ''}` : ''}</div>`;
  html += '</div>';
  if (loc === 'alley') html += `<p class="k">Cash hidden behind the brick: ${fmt(S.stashCash)}</p>`;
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
        chestMenu(loc, title);
      },
    },
  ];
  if (loc === 'alley')
    btns.push(
      {
        l: 'Hide dirty cash',
        f: () => {
          S.stashCash += S.dirty;
          S.dirty = 0;
          chestMenu(loc, title);
        },
      },
      {
        l: 'Take cash',
        f: () => {
          S.dirty += S.stashCash;
          S.stashCash = 0;
          chestMenu(loc, title);
        },
      },
    );
  btns.push({ l: 'Pack for a run', f: packMenu });
  btns.push({ l: 'Close', f: closeModal });
  openModal(title, html, btns);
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
          if (left === want) return toast('Chest is full.', 'bad');
          s.n -= want - left;
          if (s.n <= 0) S.inv[i] = null;
          chestMenu(loc, title);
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
          chestMenu(loc, title);
        }),
    );
  $('body')
    .querySelectorAll('[data-amt]')
    .forEach(
      (el) =>
        (el.onclick = () => {
          const v = el.dataset.amt;
          chestAmt = v === 'half' ? 'half' : +v;
          chestMenu(loc, title);
        }),
    );
  const amtIn = $('chestAmt');
  amtIn.onchange = () => {
    const v = Math.floor(+amtIn.value);
    chestAmt = v > 0 ? Math.min(999, v) : 0;
    chestMenu(loc, title);
  };
  amtIn.onkeydown = (e) => {
    if (e.key === 'Enter') amtIn.blur();
  };
}
